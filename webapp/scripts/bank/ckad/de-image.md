@@@ ckad-de-image-01
comp: de-image
level: 1
minutes: 4
title: Build image từ Dockerfile có sẵn và xuất ra tệp tar
context: máy làm việc có `podman`, thư mục `/opt/course/31`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: ckadbook-04
@@task
Thư mục `/opt/course/31/image` đã có sẵn một `Dockerfile` cùng tệp nguồn của dịch vụ kho hàng. Dùng `podman`.

1. Build image từ thư mục đó với tên `inventory-api:2.0`.
2. Gắn thêm cho chính image này tag `inventory-api:stable`.
3. Xuất image `inventory-api:2.0` ra tệp `/opt/course/31/inventory-api.tar`.

Không sửa `Dockerfile`.
@@setup
```bash
sudo mkdir -p /opt/course/31 && sudo chown "$USER" /opt/course/31
mkdir -p /opt/course/31/image
echo 'inventory service' > /opt/course/31/image/info.txt
cat > /opt/course/31/image/Dockerfile <<'EOF'
FROM docker.io/library/alpine:3.20
COPY info.txt /srv/info.txt
CMD ["cat", "/srv/info.txt"]
EOF
```
@@solution
Build với `-t`, rồi dùng `tag` để thêm tên thứ hai mà không phải build lại. `save` ghi image ra tệp tar.

```bash
cd /opt/course/31/image
podman build -t inventory-api:2.0 .
podman tag inventory-api:2.0 inventory-api:stable
podman save -o /opt/course/31/inventory-api.tar inventory-api:2.0
```
@@check
```bash
podman images inventory-api                  # có hai tag 2.0 và stable, cùng IMAGE ID
podman run --rm inventory-api:2.0            # inventory service
tar -tf /opt/course/31/inventory-api.tar     # liệt kê được manifest.json và các layer
```
@@traps
- `podman export` xuất filesystem của một container, không phải image; dùng nó thay cho `podman save` thì tệp mất toàn bộ metadata như `CMD` và tag.
- Xuất theo IMAGE ID thay vì tên (`podman save -o tệp.tar <ID>`) thì tệp không mang tag, người nạp lại chỉ thấy một image không tên.

@@@ ckad-de-image-02
comp: de-image
level: 1
minutes: 5
title: Nạp image từ tệp tar và ghi lại cấu hình khởi chạy của nó
context: máy làm việc có `podman`, thư mục `/opt/course/32`
docs: Define a Command and Arguments for a Container | https://kubernetes.io/docs/tasks/inject-data-application/define-command-argument-container/
refs: ckadbook-04
@@task
Một nhà cung cấp gửi image dưới dạng tệp `/opt/course/32/vendor.tar` (image bên trong tên `acme-exporter:1.4`). Dùng `podman`.

1. Nạp image từ tệp tar vào máy.
2. Ghi vào `/opt/course/32/config.txt` đúng bốn dòng theo mẫu sau, giá trị lấy từ cấu hình của image (mỗi trường chỉ có một phần tử):

```text
entrypoint=<giá trị ENTRYPOINT>
cmd=<giá trị CMD>
workdir=<thư mục làm việc>
port=<cổng khai báo, dạng số/giao-thức>
```
@@setup
```bash
sudo mkdir -p /opt/course/32 && sudo chown "$USER" /opt/course/32
mkdir -p /tmp/bank-32 && cd /tmp/bank-32
cat > Dockerfile <<'EOF'
FROM docker.io/library/alpine:3.20
WORKDIR /srv/exporter
EXPOSE 9100
ENTRYPOINT ["sleep"]
CMD ["3600"]
EOF
podman build -t acme-exporter:1.4 .
podman save -o /opt/course/32/vendor.tar acme-exporter:1.4
podman rmi acme-exporter:1.4
```
@@solution
`load` đưa image trở lại kho cục bộ, giữ nguyên tên và metadata. `image inspect` với `--format` lấy đúng từng trường, khỏi phải dò trong JSON dài.

```bash
podman load -i /opt/course/32/vendor.tar
podman image inspect acme-exporter:1.4 --format \
'entrypoint={{index .Config.Entrypoint 0}}
cmd={{index .Config.Cmd 0}}
workdir={{.Config.WorkingDir}}
port={{range $p, $v := .Config.ExposedPorts}}{{$p}}{{end}}' > /opt/course/32/config.txt
```

Không nhớ tên trường thì chạy `podman image inspect acme-exporter:1.4`, đọc khối `Config` rồi tự gõ bốn dòng.
@@check
```bash
cat /opt/course/32/config.txt
# entrypoint=sleep
# cmd=3600
# workdir=/srv/exporter
# port=9100/tcp
```
@@traps
- `podman import` cũng nhận tệp tar nhưng tạo image mới từ một filesystem, mất `ENTRYPOINT`, `CMD` và `WORKDIR`; tệp do `save` tạo phải nạp bằng `load`.
- Đọc nhầm `ENTRYPOINT` thành `CMD`: khi đưa sang Pod, `command` thay `ENTRYPOINT` còn `args` thay `CMD`, nhầm hai thứ này là container chạy sai lệnh.

@@@ ckad-de-image-03
comp: de-image
level: 2
minutes: 6
title: Đưa phiên bản và vùng triển khai vào image rồi chạy thử
context: máy làm việc có `podman`, thư mục `/opt/course/33`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: ckadbook-04
@@task
`Dockerfile` trong `/opt/course/33/app` nhận build argument `APP_VERSION`. Dùng `podman`.

1. Sửa `Dockerfile` để image có thêm biến môi trường `REGION` với giá trị mặc định `eu-west`, và label `org.opencontainers.image.version` bằng đúng giá trị của `APP_VERSION`.
2. Build image `ledger:3.4.1` với `APP_VERSION` là `3.4.1`.
3. Chạy container tên `ledger-once` từ image đó, ghi đè `REGION` thành `ap-southeast`. Giữ lại container sau khi nó kết thúc.
4. Ghi log của container vào `/opt/course/33/run.log`.
@@setup
```bash
sudo mkdir -p /opt/course/33 && sudo chown "$USER" /opt/course/33
mkdir -p /opt/course/33/app
cat > /opt/course/33/app/Dockerfile <<'EOF'
FROM docker.io/library/alpine:3.20
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION}
CMD ["sh", "-c", "echo version=$APP_VERSION; echo region=$REGION"]
EOF
```
@@solution
`ARG` chỉ tồn tại lúc build, `ENV` đi theo image vào container. Thêm `ENV` và `LABEL` sau dòng `ARG` để label đọc được giá trị truyền vào.

```bash
cd /opt/course/33/app
cat > Dockerfile <<'EOF'
FROM docker.io/library/alpine:3.20
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION}
ENV REGION=eu-west
LABEL org.opencontainers.image.version=${APP_VERSION}
CMD ["sh", "-c", "echo version=$APP_VERSION; echo region=$REGION"]
EOF
podman build --build-arg APP_VERSION=3.4.1 -t ledger:3.4.1 .
podman run --name ledger-once -e REGION=ap-southeast ledger:3.4.1
podman logs ledger-once > /opt/course/33/run.log
```
@@check
```bash
cat /opt/course/33/run.log
# version=3.4.1
# region=ap-southeast
podman image inspect ledger:3.4.1 --format '{{index .Config.Labels "org.opencontainers.image.version"}}'   # 3.4.1
podman image inspect ledger:3.4.1 --format '{{.Config.Env}}'   # có REGION=eu-west
podman ps -a --filter name=ledger-once                         # container ở trạng thái Exited (0)
```
@@traps
- Đặt `-e REGION=...` sau tên image thì nó trở thành lệnh của container chứ không phải cờ của `podman run`, và container lỗi ngay khi khởi động.
- `ARG` khai báo trước `FROM` không còn giá trị trong stage; chuyển dòng `ARG` lên đầu tệp sẽ làm `APP_VERSION` và label bị rỗng.
- Chạy với `--rm` thì container bị xoá ngay, không còn để lấy log hay chấm điểm.

@@@ ckad-de-image-04
comp: de-image
level: 2
minutes: 8
title: Build image cổng thông tin đang thất bại
context: máy làm việc có `podman`, thư mục `/opt/course/34/portal`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: ckadbook-04
@@task
Đồng nghiệp chạy `podman build .` bên trong `/opt/course/34/portal/docker` và thất bại. Dự án có `Dockerfile` ở `docker/`, cấu hình ở `conf/`, trang tĩnh ở `html/`.

1. Build được image `portal:1.0`. Không di chuyển hay sao chép tệp, không đổi base image; image phải có lệnh `jq`.
2. Chạy container tên `portal-test` từ image này, ánh xạ cổng `8088` của máy vào cổng `80` của container, chạy nền.
3. Ghi nội dung trả về của `http://localhost:8088/healthz` vào `/opt/course/34/health.txt`.
@@setup
```bash
sudo mkdir -p /opt/course/34 && sudo chown "$USER" /opt/course/34
mkdir -p /opt/course/34/portal/docker /opt/course/34/portal/conf /opt/course/34/portal/html
cd /opt/course/34/portal
cat > conf/default.conf <<'EOF'
server {
  listen 80;
  location / { root /usr/share/nginx/html; }
  location /healthz { return 200 "portal-ok\n"; }
}
EOF
echo '<h1>portal</h1>' > html/index.html
cat > docker/Dockerfile <<'EOF'
FROM docker.io/library/nginx:1.27-alpine
RUN apt-get update && apt-get install -y jq
COPY conf/default.conf /etc/nginx/conf.d/default.conf
COPY html/ /usr/share/nginx/html/
EOF
```
@@solution
Đọc `Dockerfile` trước: đường dẫn trong `COPY` được tính từ build context, không phải từ chỗ đặt `Dockerfile`, nên context phải là thư mục `portal`. Ngoài ra base image là Alpine, không có `apt-get` mà dùng `apk`.

Trong `docker/Dockerfile`, thay dòng `RUN apt-get ...` bằng:

```text
RUN apk add --no-cache jq
```

```bash
cd /opt/course/34/portal
vim docker/Dockerfile
podman build -f docker/Dockerfile -t portal:1.0 .
podman run -d --name portal-test -p 8088:80 portal:1.0
sleep 2
curl -s http://localhost:8088/healthz > /opt/course/34/health.txt
```
@@check
```bash
cat /opt/course/34/health.txt                 # portal-ok
podman run --rm portal:1.0 which jq           # /usr/bin/jq
podman port portal-test                       # 80/tcp -> 0.0.0.0:8088
```
@@traps
- Sửa `COPY` thành `../conf/...` không giải quyết được gì: tệp nằm ngoài build context thì không copy được; phải đổi context và chỉ `Dockerfile` bằng `-f`.
- Viết ngược `-p 80:8088` là mở cổng 80 của máy vào cổng 8088 của container, nơi không có gì đang nghe.

@@@ ckad-de-image-05
comp: de-image
level: 2
minutes: 6
title: Gắn tag và đẩy image lên registry nội bộ
context: máy làm việc có `podman`, registry tại `localhost:5050` (HTTP, không TLS)
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: ckadbook-04
@@task
Registry nội bộ đang chạy tại `localhost:5050`, dùng HTTP không TLS và không cần đăng nhập. Thư mục `/opt/course/35/report` chứa mã nguồn image báo cáo cước. Dùng `podman`.

1. Build image từ thư mục đó và đẩy lên registry này, repository `billing/report`, với hai tag `1.8.0` và `stable`.
2. Ghi phản hồi của registry cho danh sách tag của repository `billing/report` vào `/opt/course/35/tags.json`.
@@setup
```bash
sudo mkdir -p /opt/course/35 && sudo chown "$USER" /opt/course/35
mkdir -p /opt/course/35/report
cat > /opt/course/35/report/Dockerfile <<'EOF'
FROM docker.io/library/busybox:1.36
CMD ["echo", "billing report"]
EOF
podman run -d --name bank-registry -p 5050:5000 docker.io/library/registry:2
```
@@solution
Tên image quyết định nơi `push` gửi tới, nên tag phải gồm cả địa chỉ registry. Vì registry chạy HTTP, `podman` cần `--tls-verify=false`. Danh sách tag lấy qua API `/v2/<repository>/tags/list`.

```bash
cd /opt/course/35/report
podman build -t localhost:5050/billing/report:1.8.0 .
podman tag localhost:5050/billing/report:1.8.0 localhost:5050/billing/report:stable
podman push --tls-verify=false localhost:5050/billing/report:1.8.0
podman push --tls-verify=false localhost:5050/billing/report:stable
curl -s http://localhost:5050/v2/billing/report/tags/list > /opt/course/35/tags.json
```
@@check
```bash
cat /opt/course/35/tags.json
# {"name":"billing/report","tags":["1.8.0","stable"]}   (thứ tự tag có thể khác)
podman pull --tls-verify=false localhost:5050/billing/report:stable   # tải được
```
@@traps
- Tag thiếu địa chỉ registry (`billing/report:1.8.0`) thì `push` không đi tới `localhost:5050`.
- Mỗi tag phải được đẩy riêng; chỉ đẩy `1.8.0` thì registry không có `stable` dù máy cục bộ đã gắn tag đó.

@@@ ckad-de-image-06
comp: de-image
level: 2
minutes: 8
title: Image không nhận tham số truyền vào lúc chạy
context: máy làm việc có `podman` và `kubectl`, thư mục `/opt/course/36`
docs: Define a Command and Arguments for a Container | https://kubernetes.io/docs/tasks/inject-data-application/define-command-argument-container/
refs: ckadbook-04
@@task
Image build từ `/opt/course/36/tool` luôn triển khai vào `staging`, kể cả khi chạy `podman run <image> production`.

1. Sửa `Dockerfile` sao cho script luôn được gọi với `--target`, theo sau là `staging` nếu không truyền gì, hoặc là tham số truyền vào lúc chạy. Build image `deployer:2.0`.
2. Viết manifest Pod vào `/opt/course/36/pod.yaml` (không cần apply): tên `deployer-canary`, image `localhost/deployer:2.0`, `restartPolicy: Never`, giữ nguyên điểm vào của image và chạy với đích `canary`.
@@setup
```bash
sudo mkdir -p /opt/course/36 && sudo chown "$USER" /opt/course/36
mkdir -p /opt/course/36/tool
cat > /opt/course/36/tool/deploy.sh <<'EOF'
#!/bin/sh
echo "deploy $*"
EOF
cat > /opt/course/36/tool/Dockerfile <<'EOF'
FROM docker.io/library/alpine:3.20
COPY --chmod=0755 deploy.sh /usr/local/bin/deploy.sh
ENTRYPOINT /usr/local/bin/deploy.sh --target staging
EOF
```
@@solution
`ENTRYPOINT` dạng shell chạy qua `/bin/sh -c` và bỏ qua mọi tham số của `podman run`. Chuyển sang dạng exec: phần cố định nằm ở `ENTRYPOINT`, phần mặc định thay được nằm ở `CMD`.

```bash
cd /opt/course/36/tool
cat > Dockerfile <<'EOF'
FROM docker.io/library/alpine:3.20
COPY --chmod=0755 deploy.sh /usr/local/bin/deploy.sh
ENTRYPOINT ["/usr/local/bin/deploy.sh", "--target"]
CMD ["staging"]
EOF
podman build -t deployer:2.0 .
```

Trong Pod, `args` thay cho `CMD` còn `ENTRYPOINT` được giữ khi không khai `command`.

```bash
kubectl run deployer-canary --image=localhost/deployer:2.0 --restart=Never \
  --dry-run=client -o yaml -- canary > /opt/course/36/pod.yaml
```
@@check
```bash
podman run --rm deployer:2.0              # deploy --target staging
podman run --rm deployer:2.0 production   # deploy --target production
grep -A2 'args:' /opt/course/36/pod.yaml  # args có đúng một phần tử canary
grep 'command:' /opt/course/36/pod.yaml   # không in gì
```
@@traps
- Dùng `kubectl run ... --command -- canary` sẽ sinh `command: [canary]`, thay luôn `ENTRYPOINT` và Pod lỗi vì không có chương trình tên `canary`.
- Viết `ENTRYPOINT` dạng exec nhưng dùng nháy đơn `['...']` thì không phải JSON hợp lệ, bị hiểu là dạng shell.

@@@ ckad-de-image-07
comp: de-image
level: 3
minutes: 10
title: Tách image trang tài liệu để bỏ mã nguồn khỏi bản phát hành
context: máy làm việc có `podman`, thư mục `/opt/course/37/site`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: ckadbook-04
@@task
`Dockerfile` trong `/opt/course/37/site` đang tạo một image chứa cả mã nguồn ở `/src`. Script `build.sh` đọc `/src` và sinh trang vào `/out`. Dùng `podman`.

1. Viết lại `Dockerfile` thành multi-stage: stage đầu tên `builder`, dựa trên `docker.io/library/alpine:3.20`, chạy `build.sh`; stage cuối dựa trên `docker.io/library/nginx:1.27-alpine`, chỉ lấy nội dung `/out` vào `/usr/share/nginx/html`.
2. Build image phát hành `docs-site:2.0`.
3. Build thêm image `docs-site:debug` chỉ gồm tới hết stage `builder`.
@@setup
```bash
sudo mkdir -p /opt/course/37 && sudo chown "$USER" /opt/course/37
mkdir -p /opt/course/37/site/src
cd /opt/course/37/site
echo 'Tai lieu van hanh' > src/title.txt
cat > build.sh <<'EOF'
#!/bin/sh
set -e
mkdir -p /out
printf '<h1>%s</h1>\n' "$(cat /src/title.txt)" > /out/index.html
EOF
cat > Dockerfile <<'EOF'
FROM docker.io/library/nginx:1.27-alpine
COPY src/ /src/
COPY build.sh /build.sh
RUN sh /build.sh && cp /out/index.html /usr/share/nginx/html/
EOF
```
@@solution
Đặt tên stage bằng `AS` để `COPY --from` lấy đúng kết quả build; những gì không được copy sang stage cuối sẽ không nằm trong image phát hành. `--target` dừng build ở stage chỉ định.

```bash
cd /opt/course/37/site
cat > Dockerfile <<'EOF'
FROM docker.io/library/alpine:3.20 AS builder
COPY src/ /src/
COPY build.sh /build.sh
RUN sh /build.sh

FROM docker.io/library/nginx:1.27-alpine
COPY --from=builder /out/ /usr/share/nginx/html/
EOF
podman build -t docs-site:2.0 .
podman build --target builder -t docs-site:debug .
```
@@check
```bash
podman run --rm docs-site:2.0 cat /usr/share/nginx/html/index.html   # <h1>Tai lieu van hanh</h1>
podman run --rm docs-site:2.0 ls /src /build.sh                      # lỗi: không tồn tại
podman run --rm docs-site:debug cat /src/title.txt                   # Tai lieu van hanh
```
@@traps
- Thiếu `--from=builder` thì `COPY /out/` tìm trong build context của máy chứ không phải trong stage trước, và build thất bại.
- Xoá mã nguồn bằng `RUN rm -rf /src` trong một stage không làm image sạch: tệp vẫn còn trong layer đã tạo bởi `COPY`.

@@@ ckad-de-image-08
comp: de-image
level: 3
minutes: 10
title: Chuyển image web sang chạy bằng user không phải root
context: máy làm việc có `podman`, thư mục `/opt/course/38/web`
docs: Configure a Security Context for a Pod or Container | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: ckadbook-04, ckadbook-20
@@task
Quy định mới yêu cầu image web trong `/opt/course/38/web` không chạy bằng root. Dùng `podman`.

1. Sửa `Dockerfile` để tiến trình chạy bằng UID và GID `10001` (khai bằng số), web server nghe cổng `8080` thay vì `80`. Lúc khởi động container vẫn phải ghi được tệp `/data/started`.
2. Build image `web-secure:1.1`.
3. Chạy nền container `web-secure` từ image này, cổng `8089` của máy vào cổng `8080` của container.
4. Xuất image ở định dạng OCI archive ra `/opt/course/38/web-secure.tar`.
@@setup
```bash
sudo mkdir -p /opt/course/38 && sudo chown "$USER" /opt/course/38
mkdir -p /opt/course/38/web
cd /opt/course/38/web
echo 'secure web' > index.html
cat > Dockerfile <<'EOF'
FROM docker.io/library/busybox:1.36
COPY index.html /www/index.html
CMD ["sh", "-c", "mkdir -p /data && date > /data/started && exec httpd -f -p 80 -h /www"]
EOF
```
@@solution
Thư mục `/data` phải được tạo và đổi chủ khi build còn là root, trước dòng `USER`; sau đó user `10001` không tạo được thư mục mới ngay dưới `/`. Khai `USER` bằng số để `runAsNonRoot` của Kubernetes kiểm được.

```bash
cd /opt/course/38/web
cat > Dockerfile <<'EOF'
FROM docker.io/library/busybox:1.36
COPY index.html /www/index.html
RUN mkdir -p /data && chown 10001:10001 /data
USER 10001:10001
CMD ["sh", "-c", "date > /data/started && exec httpd -f -p 8080 -h /www"]
EOF
podman build -t web-secure:1.1 .
podman run -d --name web-secure -p 8089:8080 web-secure:1.1
podman save --format oci-archive -o /opt/course/38/web-secure.tar web-secure:1.1
```
@@check
```bash
podman exec web-secure id                      # uid=10001 gid=10001
podman exec web-secure cat /data/started       # in ra thời điểm khởi động
curl -s http://localhost:8089/                 # secure web
tar -tf /opt/course/38/web-secure.tar          # có oci-layout và index.json
```
@@traps
- Đặt `USER` trước `RUN mkdir ... && chown` làm bước build lỗi vì user thường không có quyền tạo và đổi chủ thư mục.
- `EXPOSE 8080` không đổi cổng server nghe; phải sửa tham số `-p` của `httpd`.
- `podman save` mặc định tạo docker-archive; thiếu `--format oci-archive` thì tệp sai định dạng đề yêu cầu.
