// Chặng d1 — Build và thiết kế ứng dụng. d01–d04 đầy đủ (lab ở labs/ckad/sessions/d01/ … d04/).

export const sessions = [
  // ───────────────────────────── d01 ─────────────────────────────
  {
    id: "d01",
    stage: "st-d1",
    title: "Container image: Dockerfile, build, nạp vào containerd, sửa image",
    durationMin: 80,
    domain: "design",
    competencies: ["de-image"],
    requires: ["cka-s39"],
    status: "published",
    pieces: ["image"],
    goals: [
      "Viết Dockerfile cho app mẫu `hello` của shop, build và tag bằng podman trên cka-cp, chạy thử bằng `podman run`, rồi `podman save` ra tệp oci-archive.",
      "Sửa image theo yêu cầu đề: viết lại thành multi-stage (biên dịch trên JDK, chạy trên JRE) để giảm kích thước, và đổi sang user non-root `10001`.",
      "Nạp image vào containerd (`ctr -n k8s.io images import`) của hai worker cka-w1, cka-w2 rồi chạy nó trên cluster bằng Deployment với `imagePullPolicy: Never`.",
      "Đọc lỗi `ErrImageNeverPull` khi tag sai (1.2 không có trên node) và trả Deployment về tag đúng.",
    ],
    skills: [
      { skill: "ct-dockerfile-write", level: "Viết được không tra" },
      { skill: "ct-podman-build-save", level: "Gõ được không tra" },
      { skill: "ct-ctr-import", level: "Gõ được không tra" },
      { skill: "ct-multistage-build", level: "Viết được không tra" },
      { skill: "ct-nonroot-user", level: "Sửa được trong 2 phút" },
    ],
    uses: [],
    foundation: null,
    mindset: `**Image là gì, nhìn từ Java.** Một image là một chồng **layer** chỉ đọc cộng một tệp **config** (lệnh chạy, biến môi trường, user, cổng). Mỗi lệnh \`FROM\`, \`COPY\`, \`RUN\` trong Dockerfile sinh ra một layer; \`ENV\`, \`USER\`, \`CMD\`, \`EXPOSE\` chỉ ghi vào config. Image ID mà \`podman images\` in là digest của tệp config đó: hai lần build ra cùng layer và cùng config thì cùng ID, và Kubernetes báo đúng ID này trong \`status.containerStatuses[].imageID\`.

**Layer và cache.** Builder xét từng lệnh theo thứ tự: lệnh và đầu vào (tệp được \`COPY\`) không đổi thì lấy lại layer cũ. Một tệp đổi thì layer đó **và mọi layer sau nó** build lại. Đây là lý do Dockerfile của service Spring Boot thật chép \`pom.xml\` và tải dependency *trước*, chép \`src/\` *sau*: sửa một dòng code không phải tải lại cả kho Maven. Ở buổi này, build lại \`:1.1\` lần hai cho ra đúng image ID cũ (đo trên lab: \`4c9ffb7b8985\` cả hai lần), nên \`apply.sh\` thấy worker "đã có" và không nạp lại.

**JDK so với JRE, như \`mvn package\` so với \`java -jar\`.** JDK có \`javac\`, \`jshell\`, \`jlink\`: đồ nghề để *build*. Chạy một ứng dụng đã biên dịch chỉ cần JRE. Image một stage chạy \`java HelloShop.java\` (source-launch, Java 11+) phải mang cả JDK lên production: trên lab \`localhost/shop/hello:1.0\` nặng **370 MB**. Multi-stage tách hai việc: stage \`build\` (JDK) chạy \`javac\`, stage cuối (JRE) chỉ \`COPY --from=build\` các tệp \`.class\`. Mọi thứ của stage build bị bỏ lại; \`:1.1\` còn **210 MB**, và không còn \`javac\` trong image để kẻ tấn công dùng. Đây cũng chính là CI build jar rồi deploy jar, chỉ gói gọn trong một Dockerfile.

| Ở thế giới Java | Ở Dockerfile |
|---|---|
| \`mvn package\` trên máy CI (cần JDK, Maven) | stage \`FROM …-jdk… AS build\` + \`RUN javac\` / \`RUN mvn package\` |
| Chép jar lên server chỉ có JRE | stage cuối \`FROM …-jre…\` + \`COPY --from=build\` |
| \`java -jar app.jar\` | \`CMD ["java", "-cp", "/app", "HelloShop"]\` (hay \`["java","-jar","/app/app.jar"]\`) |
| \`-Dspring.profiles.active=…\` | \`ENV\` trong image, hoặc \`env\` của Pod (ghi đè image) |

**Non-root.** Không có \`USER\`, tiến trình trong container chạy bằng uid 0: lỗ hổng trong app (hay một thư viện) là root trong container, và một lỗi cấu hình hostPath hay capability là root trên node. \`USER 10001\` ghi uid vào config của image; dùng **số**, không dùng tên, vì Kubernetes chỉ kiểm được \`runAsNonRoot: true\` khi user là số (tên phải tra \`/etc/passwd\` trong image, kubelet không làm). Uid không cần tồn tại trong \`/etc/passwd\`: \`id -u\` vẫn in \`10001\`. App mẫu đọc uid thật từ \`/proc/self/status\`, nên \`GET /\` cho bạn thấy ngay image có chạy non-root không. SecurityContext ở mức Pod (\`runAsUser\`, \`runAsNonRoot\`, \`readOnlyRootFilesystem\`) là buổi d09; ở đây là phần của image.

**Không có registry: \`imagePullPolicy\`.** Lab không có registry. podman lưu image trong kho riêng của user \`ubuntu\` (\`~/.local/share/containers\`), còn kubelet chỉ thấy image trong containerd, namespace \`k8s.io\`. Đường đi: \`podman save\` → tệp tar → chép sang worker → \`ctr -n k8s.io images import\`. Tên \`localhost/shop/hello\` có phần đầu \`localhost\` là *tên registry*: podman tự thêm nó cho tên ngắn, và containerd không thêm \`docker.io/library/\` trước tên đã có registry. Với tag khác \`latest\`, mặc định là \`IfNotPresent\`: image có trên node thì dùng, không có thì kéo từ registry \`localhost\` → \`ErrImagePull\` rồi \`ImagePullBackOff\` (đo: \`dial tcp [::1]:443: connect: connection refused\`). \`Never\` nói rõ "không bao giờ kéo": thiếu image thì kubelet dừng ngay với \`ErrImageNeverPull\` (\`Container image "localhost/shop/hello:1.2" is not present with pull policy of Never\`), không thử lại mạng. Image chỉ có trên cka-w1 và cka-w2; cka-cp có taint control-plane nên Pod không bao giờ được xếp lên đó.

**Vì sao đề CKAD hay bắt \`save\` ra tệp.** Phòng thi không cho bạn registry để push, nên cách duy nhất để người chấm thấy image bạn build là một tệp: "build image tên X tag Y từ Dockerfile ở /opt/…, rồi lưu ra /opt/…/x.tar". Đọc kỹ đề định dạng nào: \`podman save\` mặc định là \`docker-archive\`; \`--format oci-archive\` ra layout OCI (\`oci-layout\`, \`index.json\`, \`blobs/\`). Và \`save\` (image: đủ layer, config, tên) khác \`export\` (filesystem của một container, mất config và tên).

**Tình huống hỏng của buổi:** đổi Deployment sang tag \`1.2\` không có trên node. Deployment vẫn \`1/1 AVAILABLE\` vì rolling update giữ Pod cũ (\`maxUnavailable\` 25% của 1 replica làm tròn xuống 0): lỗi nằm ở Pod mới, đọc ở cột STATUS và Events, không ở Deployment.`,
    refs: [
      { label: "CKAD Study Guide, chương 4 (Containers)", href: "#/docs/ckadbook-04" },
      { label: "Bài lộ trình CKAD: build image bằng Docker/Podman, export image (save)", href: "#/roadmap/ckad/w7-5" },
      { label: "Bài lộ trình CKAD: ôn Docker — build image, Dockerfile, registry", href: "#/roadmap/ckad/w1-1" },
      { label: "kubernetes.io: Images (imagePullPolicy, tên image, ErrImageNeverPull)", href: "https://kubernetes.io/docs/concepts/containers/images/" },
      { label: "kubernetes.io: Configure a Security Context (runAsUser, runAsNonRoot)", href: "https://kubernetes.io/docs/tasks/configure-pod-container/security-context/" },
      { label: "Docker docs: Multi-stage builds", href: "https://docs.docker.com/build/building/multi-stage/" },
      { label: "podman-save(1): --format oci-archive | docker-archive", href: "https://docs.podman.io/en/latest/markdown/podman-save.1.html" },
    ],
    stateIn: "Trạng thái gốc của chương trình CKAD: cluster 1.37 của CKA ở cuối buổi s42 (ba node Ready ở v1.37.2, release `shop` cài bằng Helm, CRD `ShopFeature` và cert-manager của s39). Lab đang ở chỗ khác (ví dụ còn ở các buổi mượn của CKA) thì trước hết chạy trên Mac `./labs/lab restore cka s42` (khôi phục mốc `st8-upgraded`, vài phút; trạng thái lab CKA hiện tại bị ghi đè). Rồi `./labs/lab begin ckad d01`: `check.sh` kiểm trạng thái gốc, `setup.sh` cài podman trên cka-cp (apt, khoảng 1 phút lần đầu; bạn không phải tự cài), đặt nguồn app mẫu `~/ckad/d01/HelloShop.java` và xoá `~/drills/d01/answers.env` của lần trước. Image nền `eclipse-temurin` kéo từ Docker Hub lần đầu (~255 MB nén).",
    stateOut: "podman trên cka-cp có `localhost/shop/hello:1.0` (một stage, JDK, 370 MB) và `:1.1` (multi-stage, JRE, `USER 10001`, 210 MB); `~/ckad/d01/hello-1.1.tar` (oci-archive); `:1.1` nằm trong containerd `k8s.io` của hai worker cka-w1, cka-w2; namespace `ckad` có Deployment `hello` (1 replica, `:1.1`, `imagePullPolicy: Never`, chạy uid 10001) và Service ClusterIP `hello:8080`; `~/drills/d01/answers.env` ghi reason của tag 1.2.",
    tasks: [
      { id: "t1", text: "Trên Mac: `./labs/lab restore cka s42` nếu lab chưa ở trạng thái gốc, rồi `./labs/lab begin ckad d01` (ba dòng gốc phải đạt). `multipass shell cka-cp`, `podman --version`, `cd ~/ckad/d01` và đọc `HelloShop.java`: cổng nào, `GET /` trả gì, biến môi trường nào đổi được phiên bản?" },
      { id: "t2", text: "Viết `~/ckad/d01/Dockerfile.single` **một stage**: `FROM docker.io/library/eclipse-temurin:21.0.13_9-jdk-alpine-3.24`, chép `HelloShop.java`, `ENV APP_VERSION=1.0`, `EXPOSE 8080`, chạy thẳng nguồn bằng `java HelloShop.java`. Build: `podman build -t localhost/shop/hello:1.0 -f Dockerfile.single .`. Thử: `podman run --rm -d --name h -p 18080:8080 localhost/shop/hello:1.0`, `curl -s localhost:18080/` — uid bao nhiêu? `podman stop h`. `podman images`: image nặng bao nhiêu?" },
      { id: "t3", text: "Viết lại `~/ckad/d01/Dockerfile` thành **multi-stage**: stage `build` (cùng image JDK) chạy `javac -d /out HelloShop.java`; stage cuối `FROM docker.io/library/eclipse-temurin:21.0.13_9-jre-alpine-3.24`, `COPY --from=build /out/ /app/`, `ENV APP_VERSION=1.1`, `USER 10001`, `CMD [\"java\",\"-cp\",\"/app\",\"HelloShop\"]`. Build `localhost/shop/hello:1.1`, so kích thước với `:1.0`, `podman image inspect localhost/shop/hello:1.1 --format '{{.Config.User}}'`, chạy thử như t2 (cổng 18080) rồi dừng. Trong `:1.1` còn `javac` không?" },
      { id: "t4", text: "Lưu ra tệp: `podman save --format oci-archive -o ~/ckad/d01/hello-1.1.tar localhost/shop/hello:1.1`, `tar -tf ~/ckad/d01/hello-1.1.tar | head`. Nạp vào hai worker: `scp ~/ckad/d01/hello-1.1.tar cka-w1:/tmp/` rồi `ssh cka-w1 sudo ctr -n k8s.io images import /tmp/hello-1.1.tar`; làm y hệt với cka-w2. Kiểm: `ssh cka-w1 sudo crictl images | grep hello` — IMAGE ID có khớp `podman images` không?" },
      { id: "t5", text: "`k create ns ckad` và `k label ns ckad app.kubernetes.io/part-of=ckad`. Sinh khung `k -n ckad create deploy hello --image=localhost/shop/hello:1.1 --port=8080 $do > ~/ckad/d01/hello.yaml`, rồi thêm `imagePullPolicy: Never`, env `JAVA_TOOL_OPTIONS=-Xmx64m`, `resources` requests `50m`/`128Mi`, limits `100m`/`192Mi`. Apply, thêm Service ClusterIP `hello` cổng 8080 (`k -n ckad expose deploy hello --port=8080`, rồi lưu nó vào cuối `hello.yaml`). Kiểm: `k -n ckad exec deploy/hello -- id -u` và `k get --raw /api/v1/namespaces/ckad/services/hello:8080/proxy/`." },
      { id: "t6", text: "Tình huống hỏng: `k -n ckad set image deploy/hello hello=localhost/shop/hello:1.2` (tag không có trên node). `k -n ckad get pod -l app=hello`, `k -n ckad describe pod <Pod mới>` — STATUS và Events nói gì? Vì sao `k -n ckad get deploy hello` vẫn `1/1`? Ghi `BROKEN_IMAGE_REASON=<reason>` vào `~/drills/d01/answers.env`, rồi trả về 1.1 (`k -n ckad apply -f ~/ckad/d01/hello.yaml`, hay `rollout undo`) và chắc chắn không còn Pod nào dùng `:1.2`. `k -n ckad get rs -o wide`: ReplicaSet của tag 1.2 vẫn còn, 0 replica — verify dựa vào nó để biết bạn đã làm bước này thật, nên đừng xoá nó hay xoá rồi tạo lại Deployment." },
      { id: "t7", text: "Trên Mac: `./labs/lab verify ckad d01` phải đạt 8/8." },
    ],
    hints: [
      "Mọi lệnh `podman` chạy bằng user `ubuntu`, **không** `sudo`: `sudo podman` dùng kho image của root, và verify đọc kho của `ubuntu`. `podman images` trống sau khi build là bạn đã lẫn hai kho.",
      "Ghi tên image đầy đủ `docker.io/library/eclipse-temurin:…` trong `FROM`: podman trên Ubuntu không khai `unqualified-search-registries`, nên tên ngắn chưa có trong kho và không có trong bảng alias (`/etc/containers/registries.conf.d/shortnames.conf`) bị từ chối. Đo trên cka-cp với `FROM eclipse-temurin:21-jre-alpine` (tag chưa kéo): `Error: creating build container: short-name \"eclipse-temurin:21-jre-alpine\" did not resolve to an alias and no unqualified-search registries are defined in \"/etc/containers/registries.conf\"`. Tên ngắn trùng image đã có trong kho thì vẫn chạy, nên lỗi chỉ hiện ở máy sạch.",
      "Image JRE không có `javac`: stage cuối chỉ chạy được tệp `.class` đã biên dịch (`java -cp /app HelloShop`), không chạy được `java HelloShop.java` (source-launch cần trình biên dịch của JDK).",
      "Pod `ErrImageNeverPull` mà bạn chắc đã import: so tên trong `crictl images` với `image:` của Pod (thiếu `localhost/`? sai tag?), và xem Pod nằm trên node nào (`-o wide`) — image phải có trên **đúng node đó**.",
      "`ctr` không có `-n k8s.io` thì image vào namespace `default` của containerd: `ctr images ls` thấy, `crictl images` và kubelet không thấy.",
      "`podman save` báo tệp đã có, hay bạn muốn chắc tar mới: xoá tệp cũ trước. Không có `--format oci-archive` thì ra `docker-archive` (có `manifest.json`, không có `oci-layout`).",
    ],
    solution: `Output là của máy soạn bài (2026-11-29, Kubernetes 1.37.2, podman 4.9.3, containerd 2.2.1, sau \`restore cka s42\` rồi \`begin ckad d01\`); ID, tên Pod và thời gian của bạn sẽ khác. Mọi lệnh chạy trên cka-cp bằng user \`ubuntu\`.

**1. App mẫu và podman**

\`\`\`bash
podman --version
# podman version 4.9.3
cd ~/ckad/d01 && grep -n 'createContext\\|getenv' HelloShop.java
\`\`\`

\`HelloShop.java\` chỉ dùng JDK (\`com.sun.net.httpserver\`): cổng 8080, \`GET /\` trả \`hello-shop <APP_VERSION> uid=<uid>\`, \`GET /healthz\` trả \`ok\`. Không cần Maven: chạy thẳng nguồn được (\`java HelloShop.java\`), hay biên dịch bằng \`javac\` rồi chạy \`.class\`.

**2. Một stage: \`:1.0\`**

\`\`\`dockerfile
# ~/ckad/d01/Dockerfile.single
FROM docker.io/library/eclipse-temurin:21.0.13_9-jdk-alpine-3.24
WORKDIR /app
COPY HelloShop.java .
ENV APP_VERSION=1.0
EXPOSE 8080
CMD ["java", "HelloShop.java"]
\`\`\`

\`\`\`bash
podman build -t localhost/shop/hello:1.0 -f Dockerfile.single .
podman run --rm -d --name h -p 18080:8080 localhost/shop/hello:1.0
curl -s localhost:18080/
# hello-shop 1.0 uid=0
podman stop h
\`\`\`

Không có \`USER\` thì tiến trình là root (uid 0). \`-p 18080:8080\` mở cổng trên cka-cp; podman chạy rootless nên cổng host phải ≥ 1024. Lần build đầu kéo hai image nền từ Docker Hub (bản arm64: JDK 182 MB nén, JRE 74 MB nén).

**3. Multi-stage và non-root: \`:1.1\`**

\`\`\`dockerfile
# ~/ckad/d01/Dockerfile
FROM docker.io/library/eclipse-temurin:21.0.13_9-jdk-alpine-3.24 AS build
WORKDIR /src
COPY HelloShop.java .
RUN javac -d /out HelloShop.java

FROM docker.io/library/eclipse-temurin:21.0.13_9-jre-alpine-3.24
WORKDIR /app
COPY --from=build /out/ /app/
ENV APP_VERSION=1.1
USER 10001
EXPOSE 8080
CMD ["java", "-cp", "/app", "HelloShop"]
\`\`\`

\`\`\`bash
podman build -t localhost/shop/hello:1.1 .        # tệp tên Dockerfile: không cần -f
podman images
# REPOSITORY                         TAG                        IMAGE ID      CREATED        SIZE
# localhost/shop/hello               1.1                        4c9ffb7b8985  …              210 MB
# <none>                             <none>                     d009fe86416e  …              370 MB
# localhost/shop/hello               1.0                        8042b32aa318  …              370 MB
# docker.io/library/eclipse-temurin  21.0.13_9-jdk-alpine-3.24  3bf775aa3a49  3 weeks ago    370 MB
# docker.io/library/eclipse-temurin  21.0.13_9-jre-alpine-3.24  cdcbc522344e  3 weeks ago    210 MB
podman image inspect localhost/shop/hello:1.1 --format '{{.Config.User}}'
# 10001
podman run --rm -d --name h -p 18080:8080 localhost/shop/hello:1.1 && sleep 2 && curl -s localhost:18080/ && podman stop h
# hello-shop 1.1 uid=10001
podman run --rm --entrypoint sh localhost/shop/hello:1.1 -c 'command -v javac || echo không có javac'
# không có javac
\`\`\`

Image \`<none>\` 370 MB là stage \`build\`: podman giữ nó làm cache, nó không thuộc \`:1.1\`. \`:1.1\` nặng đúng bằng image JRE cộng vài KB \`.class\`: cả JDK ở lại stage build. Trong \`:1.0\`, \`javac\` nằm ở \`/opt/java/openjdk/bin/javac\`.

**4. save ra oci-archive, nạp vào containerd của hai worker**

\`\`\`bash
podman save --format oci-archive -o ~/ckad/d01/hello-1.1.tar localhost/shop/hello:1.1
ls -lh ~/ckad/d01/hello-1.1.tar          # 73M: layer nén, ít hơn 210 MB trên đĩa
tar -xOf ~/ckad/d01/hello-1.1.tar index.json
# {"schemaVersion":2,"manifests":[{"mediaType":"application/vnd.oci.image.manifest.v1+json",
#   "digest":"sha256:a1d4a3f1…","size":1882,"annotations":{"org.opencontainers.image.ref.name":"localhost/shop/hello:1.1"}}]}
for w in cka-w1 cka-w2; do
  scp ~/ckad/d01/hello-1.1.tar $w:/tmp/hello-1.1.tar
  ssh $w 'sudo ctr -n k8s.io images import /tmp/hello-1.1.tar && rm /tmp/hello-1.1.tar'
done
ssh cka-w1 'sudo crictl images | grep hello'
# localhost/shop/hello                                 1.1                 4c9ffb7b89856       76MB
\`\`\`

Tên \`localhost/shop/hello:1.1\` đi theo tar (annotation \`ref.name\`), nên \`ctr import\` gắn đúng tên đó. IMAGE ID của \`crictl\` (\`4c9ffb7b89856\`) trùng \`podman images\`: cùng một tệp config. ssh từ cka-cp sang worker không mật khẩu là khoá bạn phát ở CKA s01; chép bằng \`multipass transfer\` qua Mac cũng được, verify chỉ chấm image trong containerd.

**5. Namespace, Deployment, Service**

\`\`\`bash
k create ns ckad && k label ns ckad app.kubernetes.io/part-of=ckad
k -n ckad create deploy hello --image=localhost/shop/hello:1.1 --port=8080 $do > ~/ckad/d01/hello.yaml
vim ~/ckad/d01/hello.yaml
\`\`\`

\`\`\`yaml
    spec:
      containers:
      - name: hello
        image: localhost/shop/hello:1.1
        imagePullPolicy: Never
        ports:
        - containerPort: 8080
        env:
        - name: JAVA_TOOL_OPTIONS
          value: -Xmx64m
        resources:
          requests:
            cpu: 50m
            memory: 128Mi
          limits:
            cpu: 100m
            memory: 192Mi
---
apiVersion: v1
kind: Service
metadata:
  name: hello
  namespace: ckad
spec:
  selector:
    app: hello
  ports:
  - port: 8080
    targetPort: 8080
\`\`\`

\`\`\`bash
k apply -f ~/ckad/d01/hello.yaml
k -n ckad rollout status deploy/hello
k -n ckad exec deploy/hello -- id -u
# 10001
k get --raw /api/v1/namespaces/ckad/services/hello:8080/proxy/
# hello-shop 1.1 uid=10001
k -n ckad describe pod -l app=hello | grep Pulled
#   Normal  Pulled  …  kubelet  spec.containers{hello}: Container image "localhost/shop/hello:1.1" already present on machine and can be accessed by the pod
k -n ckad top pod
# hello-5b6d98c6f8-2mm59   4m   34Mi
\`\`\`

\`-Xmx64m\` qua \`JAVA_TOOL_OPTIONS\` giữ heap nhỏ trên worker 2 GB; JVM đọc biến này trước mọi tham số khác (log Pod có dòng \`Picked up JAVA_TOOL_OPTIONS: -Xmx64m\`). Deployment trong lời giải tự động còn có readinessProbe \`/healthz\` (probe là buổi d08, không bắt buộc ở đây).

**6. Tình huống hỏng: tag 1.2**

\`\`\`bash
k -n ckad set image deploy/hello hello=localhost/shop/hello:1.2
k -n ckad get pod -l app=hello
# NAME                     READY   STATUS              RESTARTS   AGE
# hello-5b6d98c6f8-2mm59   1/1     Running             0          50s
# hello-77bd76d4dc-9wzpr   0/1     ErrImageNeverPull   0          8s
k -n ckad get deploy hello
# NAME    READY   UP-TO-DATE   AVAILABLE   AGE
# hello   1/1     1            1           5m
k -n ckad describe pod hello-77bd76d4dc-9wzpr | sed -n '/Events/,$p'
#   Warning  ErrImageNeverPull  11s (x3 over 12s)  kubelet  spec.containers{hello}: Container image "localhost/shop/hello:1.2" is not present with pull policy of Never
#   Warning  Failed             11s (x3 over 12s)  kubelet  spec.containers{hello}: Error: ErrImageNeverPull
echo BROKEN_IMAGE_REASON=ErrImageNeverPull > ~/drills/d01/answers.env
k -n ckad apply -f ~/ckad/d01/hello.yaml     # hay: k -n ckad rollout undo deploy/hello
k -n ckad rollout status deploy/hello
k -n ckad get pod -l app=hello               # Pod 1.2 Terminating rồi biến mất
k -n ckad get rs -o wide
# NAME               DESIRED   CURRENT   READY   AGE   CONTAINERS   IMAGES                     SELECTOR
# hello-5b6d98c6f8   1         1         1       12s   hello        localhost/shop/hello:1.1   app=hello,pod-template-hash=5b6d98c6f8
# hello-77bd76d4dc   0         0         0       8s    hello        localhost/shop/hello:1.2   app=hello,pod-template-hash=77bd76d4dc
\`\`\`

Rolling update tạo Pod mới trước, chỉ xoá Pod cũ khi Pod mới Ready; Pod mới không bao giờ lên nên Pod 1.1 vẫn phục vụ và Deployment vẫn \`AVAILABLE 1\`: \`rollout status\` treo ở "1 old replicas are pending termination". Cùng tag 1.2 với \`imagePullPolicy: IfNotPresent\` (đo bằng một Pod thử): \`ErrImagePull\` rồi \`ImagePullBackOff\`, message \`failed to resolve image … Head "https://localhost/v2/shop/hello/manifests/1.2": dial tcp [::1]:443: connect: connection refused\`, tức kubelet đã thử kéo từ registry \`localhost\`. \`rollout undo\` cũng trả về 1.1 nhưng in cảnh báo \`last-applied-configuration\`; apply lại tệp giữ tệp và cluster khớp nhau. Cả hai cách đều để lại ReplicaSet của tag 1.2 với 0 replica (Deployment giữ tới \`revisionHistoryLimit\`, mặc định 10, ReplicaSet cũ để rollback): verify dựa vào nó để biết bạn đã đổi tag thật. Ghi \`answers.env\` bằng tay mà không làm bước này thì dòng đó đỏ \`chưa thấy ReplicaSet :1.2 của deploy/hello\`.

Lời giải tự động: \`labs/ckad/sessions/d01/apply.sh\` (\`files/solve.sh\`, Dockerfile và manifest trong \`labs/ckad/sessions/d01/files/\`).`,
    exam: {
      patterns: [
        "\"Build image từ Dockerfile ở /opt/…, tag `x:1.0`, rồi lưu ra /opt/…/x.tar\" — `podman build -t x:1.0 /opt/…` (hay `-f <tệp>`), `podman save -o /opt/…/x.tar x:1.0`; đề nói OCI thì thêm `--format oci-archive`.",
        "\"Sửa Dockerfile để image chạy bằng user không phải root / nhỏ hơn\" — thêm `USER <uid số>`; tách stage build (`AS build`) và stage chạy (`COPY --from=build`) trên image nền nhỏ hơn (JRE, alpine, distroless).",
        "\"Chạy image vừa build bằng Deployment, không có registry\" — nạp vào containerd của node (`ctr -n k8s.io images import`), `imagePullPolicy: Never` hoặc `IfNotPresent`.",
        "\"Pod không lên, sửa lại\" với STATUS `ErrImagePull`/`ImagePullBackOff`/`ErrImageNeverPull` — đọc Events, so tên/tag với `crictl images` trên đúng node, sửa `image:`.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 5 phút, trên cka-cp: trong `/tmp/drill-d01` viết Dockerfile `FROM docker.io/library/busybox:1.37`, `USER 10001`, `CMD [\"sh\",\"-c\",\"id -u; sleep 3600\"]`; build tag `localhost/drill/idcheck:1.0`, kiểm `Config.User`, rồi lưu dạng docker-archive ra `/tmp/drill-d01/idcheck.tar` và dạng OCI ra `/tmp/drill-d01/idcheck-oci.tar`. Hai tệp khác nhau ở đâu?",
          timeLimitMin: 5,
          solution: "```bash\nmkdir -p /tmp/drill-d01 && cd /tmp/drill-d01\nprintf 'FROM docker.io/library/busybox:1.37\\nUSER 10001\\nCMD [\"sh\",\"-c\",\"id -u; sleep 3600\"]\\n' > Dockerfile\npodman build -t localhost/drill/idcheck:1.0 .\npodman image inspect localhost/drill/idcheck:1.0 --format '{{.Config.User}}'   # 10001\npodman save -o idcheck.tar localhost/drill/idcheck:1.0                          # mặc định docker-archive\npodman save --format oci-archive -o idcheck-oci.tar localhost/drill/idcheck:1.0\ntar -tf idcheck.tar | head -3; tar -tf idcheck-oci.tar | head -3\n```\ndocker-archive có `manifest.json` (với `RepoTags`) và layer theo thư mục; oci-archive có `oci-layout`, `index.json` và `blobs/sha256/…`. Dọn: `podman rmi localhost/drill/idcheck:1.0; rm -rf /tmp/drill-d01`.",
        },
        {
          text: "Trong 3 phút: Pod `hello-bad` trong namespace `ckad` dùng image `localhost/shop/hello:1.1` và `imagePullPolicy: Never` nhưng bạn ép nó lên node `cka-cp` (`nodeName: cka-cp`). Dự đoán STATUS, kiểm, giải thích, rồi xoá Pod.",
          timeLimitMin: 3,
          solution: "```bash\nk -n ckad run hello-bad --image=localhost/shop/hello:1.1 --image-pull-policy=Never \\\n  --override-type=strategic --overrides='{\"spec\":{\"nodeName\":\"cka-cp\",\"containers\":[{\"name\":\"hello-bad\",\n  \"resources\":{\"requests\":{\"cpu\":\"50m\",\"memory\":\"128Mi\"},\"limits\":{\"cpu\":\"100m\",\"memory\":\"192Mi\"}}}]}}'\nk -n ckad get pod hello-bad      # ErrImageNeverPull\nk -n ckad describe pod hello-bad | tail -3\nk -n ckad delete pod hello-bad\n```\n`nodeName` bỏ qua scheduler (và taint `NoSchedule` của control plane), nhưng image chỉ có trong containerd của cka-w1, cka-w2; kho podman trên cka-cp là kho khác, kubelet không đọc. Image là thứ của từng node. `--override-type=strategic` trộn `containers` theo `name` (kiểu mặc định `merge` thay cả danh sách), nên Pod giữ image và có requests/limits như mọi Pod trong `ckad` (`kubectl run` không còn cờ `--limits`).",
        },
      ],
    },
    tips: [
      "Đề cho sẵn Dockerfile ở thư mục khác: `podman build -t <tên> -f /đường/dẫn/Dockerfile /đường/dẫn/context`. Dấu `.` cuối lệnh là build context, không phải tên tệp.",
      "`podman save -o` (output), `podman load -i` (input); đừng nhầm `save` (image) với `export` (filesystem một container). Kiểm ngay `ls -lh` và `tar -tf … | head`.",
      "Docker và podman cùng cú pháp: đề ghi `docker` mà máy chỉ có `podman` thì đổi chữ đầu là chạy.",
      "`k set image deploy/<d> <container>=<image>` cần đúng **tên container**, không phải tên Deployment (`k get deploy <d> -o jsonpath='{..containers[*].name}'`).",
      "Dùng uid số trong `USER` (`10001`, không phải `app`): `runAsNonRoot: true` ở Pod chỉ kiểm được user là số.",
    ],
    outcome: {
      md: `shop có image tự build đầu tiên: \`localhost/shop/hello:1.1\` (multi-stage, JRE, non-root) chạy trên cluster mà không cần registry. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d01
\`\`\`

Verify so kích thước \`:1.1\` với \`:1.0\`, đọc \`User\` trong config và tìm \`javac\` trong filesystem của \`:1.1\` (đặt \`USER 10001\` mà vẫn một stage JDK thì đỏ), mở tar đọc \`index.json\`, so image ID trên cka-w1, cka-w2 và của Pod với image ID của podman, chạy \`id -u\` trong Pod, gọi \`GET /\` qua Service, tìm ReplicaSet \`:1.2\` (0 replica) do \`deploy/hello\` sở hữu — bằng chứng bền rằng bạn đã đổi sang tag hỏng rồi trả về, chép đáp án vào \`answers.env\` mà không làm t6 thì đỏ — và kiểm lại trạng thái gốc (node, shop, CRD) vẫn khoẻ.`,
      verifyOutput: "lab: kiểm d01\n  (chờ apiserver, shop và Deployment hello, nếu đang khởi động: tối đa ~20 phút)\n  ✓ podman trên cka-cp có localhost/shop/hello:1.0 và :1.1; :1.1 nhỏ hơn :1.0\n  ✓ :1.1 chạy bằng User 10001, không có javac trong image (multi-stage: chạy trên JRE)\n  ✓ ~/ckad/d01/hello-1.1.tar: oci-archive mang tên :1.1, đúng image :1.1 của podman\n  ✓ containerd k8s.io của cka-w1 và cka-w2 có localhost/shop/hello:1.1, cùng image ID với podman\n  ✓ Deployment ckad/hello: 1 replica Available, image :1.1, imagePullPolicy Never, limits ≤ 100m/192Mi, exec id -u = 10001\n  ✓ Service ckad/hello (ClusterIP, 8080): GET / trả 'hello-shop 1.1 uid=10001'\n  ✓ Tag 1.2 đã thử thật (ReplicaSet :1.2 của hello, nay 0 replica); BROKEN_IMAGE_REASON khớp reason thật; không còn Pod :1.2\n  ✓ Namespace ckad có nhãn app.kubernetes.io/part-of=ckad; trạng thái gốc còn khoẻ (node 1.37, shop, CRD s39)\n  → 8/8 đạt",
      projectDelta: "Hoàn thành mảnh \"Image shop tự build\": `localhost/shop/hello:1.1` nằm trong containerd của hai worker và chạy trong namespace `ckad`. Buổi d02 thêm init container và sidecar ghi log vào chính Deployment `hello` này.",
    },
    review: [
      { q: "Vì sao `:1.1` multi-stage nhỏ hơn `:1.0` gần 160 MB, dù cùng một app?", a: "Stage cuối chỉ là image JRE cộng các tệp `.class` chép bằng `COPY --from=build`; JDK (javac, jshell, jlink, header…) nằm ở stage build và không vào image cuối. `:1.0` chạy source-launch nên phải mang cả JDK." },
      { q: "Đã `ctr images import` mà Pod vẫn `ErrImageNeverPull`. Ba nguyên nhân hay gặp?", a: "Import thiếu `-n k8s.io` (vào namespace `default`, kubelet không thấy); Pod nằm trên node chưa có image (mỗi node có kho riêng); tên/tag trong `image:` khác tên đã import (thiếu `localhost/`, sai tag)." },
      { q: "`IfNotPresent` và `Never` khác nhau thế nào khi image không có trên node?", a: "`IfNotPresent` thử kéo từ registry trong tên image → `ErrImagePull` rồi `ImagePullBackOff` (trên lab: connection refused tới `localhost:443`). `Never` không kéo, kubelet báo ngay `ErrImageNeverPull`." },
      { q: "Đổi Deployment sang tag hỏng mà `k get deploy` vẫn `1/1 AVAILABLE`. Vì sao, và đọc lỗi ở đâu?", a: "Rolling update giữ Pod cũ cho tới khi Pod mới Ready (`maxUnavailable` 25% của 1 làm tròn xuống 0), nên Pod cũ vẫn phục vụ. Lỗi nằm ở Pod mới: cột STATUS của `k get pod` và Events của `k describe pod`; `rollout status` treo." },
      { q: "Vì sao viết `USER 10001` mà không `USER app`?", a: "Kubelet chỉ kiểm được `runAsNonRoot: true` khi user trong image là số; tên phải tra `/etc/passwd` trong image. Uid số cũng không cần có trong `/etc/passwd`." },
    ],
  },
  // ───────────────────────────── d02 ─────────────────────────────
  {
    id: "d02",
    stage: "st-d1",
    title: "Multi-container Pod: init container, sidecar native, emptyDir chung; adapter và ambassador",
    durationMin: 75,
    domain: "design",
    competencies: ["de-multi"],
    requires: ["d01"],
    status: "published",
    pieces: ["sidecar"],
    goals: [
      "Thêm vào Deployment `hello` của d01 một init container `wait-catalog` chờ DNS của Service `catalog.shop` rồi mới cho app khởi động.",
      "Thêm sidecar native `log-shipper` (`initContainers[].restartPolicy: Always`) đọc access log của app qua `emptyDir` gắn chung, rồi đọc log từng container bằng `k logs -c`.",
      "Đọc STATUS `Init:x/y` và log của init container khi Pod kẹt ở bước chờ, rồi sửa.",
      "Phân biệt sidecar, adapter và ambassador, và chọn đúng mẫu cho một đề bài.",
    ],
    skills: [
      { skill: "k-init-container", level: "Viết được không tra" },
      { skill: "k-sidecar-native", level: "Viết được không tra" },
      { skill: "k-shared-emptydir", level: "Viết được không tra" },
      { skill: "k-adapter-ambassador", level: "Giải thích được" },
    ],
    uses: [],
    foundation: null,
    mindset: `**Pod là một "máy" nhỏ, container là các tiến trình trên máy đó.** Mọi container của một Pod chạy trên cùng node, chung network namespace (gọi nhau qua \`localhost\`, chung một IP Pod) và chỉ chung tệp khi cùng mount một volume. Kubernetes xếp lịch, khởi động lại và xoá cả Pod như một khối. Vì thế chỉ đặt hai container vào một Pod khi chúng *phải* sống chết cùng nhau: một trợ thủ đọc tệp của app, một proxy app gọi qua \`localhost\`. Hai service độc lập (hello và catalog) thì là hai Deployment.

**Init container giống \`@PostConstruct\`, nhưng nằm ngoài JVM.** Trong Spring, bean có \`@PostConstruct\` (hay \`ApplicationRunner\`) chạy xong thì context mới sẵn sàng; nó ném lỗi thì app không lên. \`spec.initContainers\` làm việc đó ở mức Pod:
- chạy **lần lượt** theo thứ tự khai báo, mỗi cái phải thoát \`0\` thì cái sau (và container chính) mới bắt đầu;
- thoát khác 0 thì kubelet chạy lại nó (Pod của Deployment có \`restartPolicy: Always\`), STATUS thành \`Init:Error\` rồi \`Init:CrashLoopBackOff\`;
- chạy mãi không thoát (vòng \`until … do sleep\`) thì Pod đứng ở \`Init:<số đã xong>/<tổng>\` và không có container chính nào chạy.

Khác \`@PostConstruct\` ở chỗ nó là một image riêng: \`busybox:1.37\` có \`nslookup\`, \`wget\`, \`sh\`, còn image \`hello\` (JRE alpine, uid 10001) không cần mang những thứ đó hay quyền để chạy chúng. Ở buổi này \`wait-catalog\` chờ DNS \`catalog.shop.svc.cluster.local\` phân giải được. Chỉ cần DNS: NetworkPolicy của namespace \`shop\` chặn ingress vào Pod của shop, không chặn truy vấn tới CoreDNS. Init container chỉ chạy một lần mỗi Pod (khi Pod được tạo lại, chẳng hạn rollout); nó không thay readinessProbe, thứ điều tiết traffic suốt đời Pod (buổi d08).

**Sidecar native so với container thường thứ hai.** Từ Kubernetes 1.29 (GA ở 1.33), một phần tử của \`initContainers\` có \`restartPolicy: Always\` là **sidecar native**:

| | Sidecar native (\`initContainers\` + \`restartPolicy: Always\`) | Container thứ hai trong \`containers\` |
|---|---|---|
| Khởi động | theo thứ tự \`initContainers\`: kubelet chờ nó *started* (hay startupProbe đạt) rồi mới chạy init kế tiếp và container chính | cùng lúc với container chính, không thứ tự |
| Dòng log đầu của app | sidecar đã chạy trước, không mất dòng nào | có thể lỡ những gì app ghi lúc khởi động |
| Dừng Pod | dừng **sau** mọi container chính, theo thứ tự ngược | dừng cùng lúc, có thể chết trước app |
| Trong Job | không giữ Job chạy mãi: container chính xong là Job xong | Job không bao giờ Complete vì sidecar không thoát |
| Chết giữa chừng | kubelet khởi động lại riêng nó, kể cả khi Pod \`restartPolicy: Never\` | theo \`restartPolicy\` của Pod |
| \`kubectl get pod\` | READY tính cả sidecar (ở buổi này \`2/2\`); STATUS \`Init:x/y\` đếm cả nó | READY \`2/2\` cũng vậy |

Thứ tự trong \`initContainers\` là thứ tự khởi động: \`wait-catalog\` đứng trước \`log-shipper\`, nên sidecar chỉ chạy khi catalog phân giải được. Đặt ngược lại thì sidecar chạy cả khi Pod còn kẹt ở bước chờ.

**\`emptyDir\`: thư mục tạm sống theo Pod.** Tạo trống khi Pod được xếp lên node, sống qua container restart, mất khi Pod bị xoá (rollout tạo Pod mới là tạo \`emptyDir\` mới). Thư mục có quyền \`0777\` nên \`hello\` chạy uid 10001 vẫn ghi được, còn \`log-shipper\` (busybox, root) đọc được. Mỗi container mount nó ở đường dẫn riêng cũng được; tên volume mới là thứ nối hai container. App ghi access log vào \`LOG_FILE=/var/log/app/access.log\`, sidecar \`tail -F\` tệp đó ra stdout của nó, và \`kubectl logs -c log-shipper\` (hay agent log của node) đọc được mà không phải sửa app. \`-F\` (không phải \`-f\`) chờ tệp xuất hiện và theo tệp mới khi bị xoay vòng: lúc sidecar khởi động, \`hello\` chưa chạy nên tệp chưa có.

**Ba mẫu kinh điển, nhìn từ Java.**
- **Sidecar**: bổ sung chức năng cho app mà không sửa app (gửi log, nạp lại config, đồng bộ tệp). Giống một aspect (AOP) nhưng ở ngoài tiến trình. \`log-shipper\` của buổi này là sidecar.
- **Adapter**: *chuẩn hoá đầu ra* của app cho thế giới bên ngoài. App legacy in log hay metrics theo định dạng riêng; adapter đọc rồi in lại theo định dạng chung (JSON, Prometheus). Đúng như Adapter pattern của GoF: đổi interface, không đổi logic. Ví dụ thật: các Prometheus exporter đứng cạnh một tiến trình không biết \`/metrics\`.
- **Ambassador**: *đại diện kết nối ra ngoài*. App chỉ gọi \`localhost:<cổng>\`; ambassador lo phần còn lại: tìm đúng shard hay replica, TLS/mTLS, xác thực, retry. Ví dụ thật: Cloud SQL Auth Proxy, Envoy ở chế độ egress. Gần với \`RestTemplate\`/\`WebClient\` có interceptor cấu hình sẵn, nhưng tách khỏi JVM: đổi đích hay chứng chỉ không phải build lại app.

Mẹo phân biệt trong đề: dữ liệu **đi ra khỏi app để người khác đọc** (log, metrics) cần đổi dạng → adapter; **app gọi ra** một dịch vụ bên ngoài qua \`localhost\` → ambassador; còn lại (bổ sung, không đổi dạng) → sidecar. Về YAML, cả ba đều là sidecar native (hay container thứ hai): khác nhau ở *vai trò*, không ở trường nào.

**Tình huống hỏng của buổi:** \`wait-catalog\` chờ \`catalog.shop.svc.cluster.loca\` (thiếu chữ \`l\`). Tên không bao giờ phân giải được, vòng \`until\` không thoát, Pod mới đứng mãi ở STATUS \`Init:<số đã xong>/<tổng số initContainers>\`, còn Pod cũ vẫn phục vụ. Lỗi không nằm ở Events (image kéo được, container chạy bình thường) mà ở log của chính init container: \`k logs <pod> -c wait-catalog\`.`,
    refs: [
      { label: "CKAD Study Guide, chương 8 (Multi-container Pods)", href: "#/docs/ckadbook-08" },
      { label: "Bài lộ trình CKAD: Multi-container Pods — sidecar, init containers, adapter, ambassador", href: "#/roadmap/ckad/w2-2" },
      { label: "Lab CKAD: sidecar ghi log chung volume", href: "#/labs/lab02" },
      { label: "kubernetes.io: Init Containers", href: "https://kubernetes.io/docs/concepts/workloads/pods/init-containers/" },
      { label: "kubernetes.io: Sidecar Containers (restartPolicy: Always, thứ tự khởi động và dừng)", href: "https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/" },
      { label: "kubernetes.io: Volumes — emptyDir", href: "https://kubernetes.io/docs/concepts/storage/volumes/#emptydir" },
      { label: "kubernetes.io: Debug Init Containers (STATUS Init:…)", href: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-init-containers/" },
    ],
    stateIn: "Đầu ra d01 (`./labs/lab verify ckad d01` đạt 8/8): Deployment `hello` trong `ckad` (1 replica, `localhost/shop/hello:1.1`, một container) và Service `hello:8080`, ReplicaSet `:1.2` của tình huống hỏng còn 0 replica. Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d01` (đưa VM về trạng thái gốc `cka s42` rồi áp lại d01, khoảng 4–8 phút). Rồi `./labs/lab begin ckad d02`: verify d01 kiểm đầu vào, `setup.sh` tạo `~/ckad/d02` và xoá `~/drills/d02/answers.env` của lần trước. Image `busybox:1.37` kéo từ Docker Hub lần đầu (1.9 MB nén).",
    stateOut: "Deployment `hello` trong `ckad` có init container `wait-catalog` (chờ DNS `catalog.shop.svc.cluster.local`), sidecar native `log-shipper` (`tail -F` access log) và container `hello` ghi `LOG_FILE=/var/log/app/access.log` trên `emptyDir` `applog` chung; Pod READY 2/2; `~/ckad/d02/hello-multi.yaml` khớp cluster; ReplicaSet của tên DNS sai còn 0 replica và `~/drills/d02/answers.env` ghi STATUS của Pod kẹt.",
    tasks: [
      { id: "t1", text: "Trên Mac: `./labs/lab begin ckad d02` (verify d01 phải đạt 8/8). Trên cka-cp: `cp ~/ckad/d01/hello.yaml ~/ckad/d02/hello-multi.yaml`. Tìm tên DNS đầy đủ của Service `catalog` trong namespace `shop` (`k -n shop get svc`) và thử nó từ chính Pod `hello`: `k -n ckad exec deploy/hello -- nslookup <tên>`." },
      { id: "t2", text: "Trong `~/ckad/d02/hello-multi.yaml`, thêm init container `wait-catalog` (image `busybox:1.37`) chạy `until nslookup catalog.shop.svc.cluster.local; do echo chờ catalog; sleep 2; done`, requests `10m`/`16Mi`, limits `50m`/`32Mi`. Đừng apply vội: làm tiếp t3 rồi apply một lần (mỗi lần đổi template là một ReplicaSet mới)." },
      { id: "t3", text: "Thêm volume `emptyDir` tên `applog`; container `hello` gắn nó ở `/var/log/app` và có thêm env `LOG_FILE=/var/log/app/access.log`. Thêm sidecar **native** `log-shipper` (image `busybox:1.37`, đứng *sau* `wait-catalog` trong `initContainers`, `restartPolicy: Always`) chạy `tail -F /var/log/app/access.log`, gắn cùng `applog`, resources như `wait-catalog`. `k apply -f ~/ckad/d02/hello-multi.yaml`, `k -n ckad rollout status deploy/hello`. `k -n ckad get pod -l app=hello`: cột READY là bao nhiêu, và vì sao?" },
      { id: "t4", text: "Gọi app vài lần: `k get --raw /api/v1/namespaces/ckad/services/hello:8080/proxy/`. Đọc `k -n ckad logs deploy/hello -c log-shipper` — hai dòng đầu nói gì về thứ tự khởi động? Xem `k -n ckad exec deploy/hello -c log-shipper -- ls -ln /var/log/app`: tệp thuộc uid nào? So `startedAt` trong `initContainerStatuses` và `containerStatuses` (`k -n ckad get pod -l app=hello -o yaml`)." },
      { id: "t5", text: "Tình huống hỏng: đổi tên trong `wait-catalog` thành `catalog.shop.svc.cluster.loca` (thiếu chữ `l`) trong tệp rồi apply. `k -n ckad get pod -l app=hello`: STATUS của Pod mới là gì? `k -n ckad logs <Pod mới> -c wait-catalog` và `describe` — lỗi hiện ở đâu, không hiện ở đâu? Ghi `INIT_STUCK_STATUS=<STATUS đúng như cột STATUS in>` vào `~/drills/d02/answers.env`, sửa lại tên đúng trong tệp, apply, chờ rollout xong. `k -n ckad get rs -l app=hello`: ReplicaSet của tên sai còn đó với 0 replica — verify dựa vào nó, nên đừng xoá nó hay xoá rồi tạo lại Deployment (ReplicaSet `:1.2` của d01 cũng cần còn)." },
      { id: "t6", text: "Kiểm **nội dung tệp** mô tả đủ Deployment đang chạy: `diff <(k -n ckad get deploy hello -o jsonpath='{.spec.template}') <(k -n ckad replace --dry-run=server -f ~/ckad/d02/hello-multi.yaml -o jsonpath='{.spec.template}') && echo khớp`. `k diff -f` không đủ cho việc này nếu bạn từng sửa bằng `k edit`/`k patch`/`k set`: apply trộn với last-applied-configuration nên trường bạn thêm ngoài tệp không bị coi là lệch. Sửa ngoài tệp thì lưu lại: `k -n ckad get deploy hello -o yaml > ~/ckad/d02/hello-multi.yaml`. Rồi trả lời cho chính mình: ba yêu cầu \"đổi log sang JSON cho hệ thống log chung\", \"app gọi Redis cluster qua localhost:6379, proxy lo chọn shard\", \"đẩy log ra ngoài\" là sidecar, adapter hay ambassador?" },
      { id: "t7", text: "Trên Mac: `./labs/lab verify ckad d02` phải đạt 7/7." },
    ],
    hints: [
      "`restartPolicy: Always` đặt ở **từng phần tử** của `initContainers` (cùng cấp với `name`, `image`), không phải `spec.restartPolicy` của Pod. Thiếu nó thì `log-shipper` là init thường: `tail -F` không bao giờ thoát và Pod kẹt ở `Init:1/2` mãi, container `hello` không chạy.",
      "Thứ tự trong `initContainers` là thứ tự khởi động. `log-shipper` đứng trước `wait-catalog` vẫn chạy được, nhưng sidecar sẽ chạy cả khi Pod còn kẹt ở bước chờ catalog; đề và verify muốn `wait-catalog` trước.",
      "`k logs <pod>` không có `-c` lấy container chính đầu tiên (`hello`); log của init container và sidecar phải gọi tên: `-c wait-catalog`, `-c log-shipper`. `k logs deploy/hello -c …` tự chọn một Pod của Deployment, khi đang rollout có thể không phải Pod bạn muốn: dùng tên Pod.",
      "Hai container phải gắn **cùng tên volume** (`applog`); đường dẫn mount ở mỗi container khác nhau cũng được. Mỗi bên một `emptyDir` riêng thì app ghi một thư mục, sidecar đọc thư mục khác: sidecar in `tail: can't open '/var/log/app/access.log': No such file or directory` mãi.",
      "Pod mới đứng ở `Init:…` mà `describe` không có Event lỗi nào: init container *đang chạy* (vòng `until`), không phải lỗi. Đọc log của chính nó (`-c wait-catalog`). `Init:Error`/`Init:CrashLoopBackOff` mới là init container thoát mã khác 0.",
      "Pod tên sai đứng `Terminating` khoảng 30 giây sau khi bạn sửa: `sh` là PID 1 và không bắt SIGTERM, kubelet chờ hết grace period. Không cần `--force`; chờ rồi chạy verify.",
    ],
    solution: `Output là của máy soạn bài (2026-11-29, Kubernetes 1.37.2, containerd 2.2.1, sau \`restore ckad d01\` rồi \`begin ckad d02\`); tên Pod, hash và thời gian của bạn sẽ khác. Mọi lệnh chạy trên cka-cp.

**1. Điểm xuất phát và tên DNS cần chờ**

\`\`\`bash
cp ~/ckad/d01/hello.yaml ~/ckad/d02/hello-multi.yaml   # rồi xoá phần Service ở cuối (không bắt buộc)
k -n shop get svc catalog
# NAME      TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
# catalog   ClusterIP   10.101.94.107   <none>        8080/TCP   14d
k -n ckad exec deploy/hello -- nslookup catalog.shop.svc.cluster.local
# Server:		10.96.0.10
# Name:	catalog.shop.svc.cluster.local
# Address: 10.101.94.107
\`\`\`

Image \`hello\` dựa trên alpine nên có \`nslookup\` của busybox; dùng nó để thử tên trước khi viết init container. Tên đầy đủ \`<service>.<namespace>.svc.cluster.local\` đúng từ mọi namespace; tên ngắn \`catalog\` chỉ phân giải được bên trong namespace \`shop\`.

**2. Init container, sidecar native, emptyDir chung**

Phần \`template.spec\` của \`~/ckad/d02/hello-multi.yaml\` (phần đầu tệp giữ như d01):

\`\`\`yaml
    spec:
      initContainers:
      - name: wait-catalog
        image: busybox:1.37
        command: ["sh", "-c", "until nslookup catalog.shop.svc.cluster.local; do echo chờ catalog; sleep 2; done"]
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 32Mi}
      - name: log-shipper
        image: busybox:1.37
        restartPolicy: Always              # dòng này biến init container thành sidecar native
        command: ["sh", "-c", "tail -F /var/log/app/access.log"]
        volumeMounts:
        - name: applog
          mountPath: /var/log/app
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 32Mi}
      containers:
      - name: hello
        image: localhost/shop/hello:1.1
        imagePullPolicy: Never
        ports:
        - containerPort: 8080
        env:
        - name: JAVA_TOOL_OPTIONS
          value: -Xmx64m
        - name: LOG_FILE
          value: /var/log/app/access.log
        volumeMounts:
        - name: applog
          mountPath: /var/log/app
        resources:
          requests: {cpu: 50m, memory: 128Mi}
          limits: {cpu: 100m, memory: 192Mi}
      volumes:
      - name: applog
        emptyDir: {}
\`\`\`

\`\`\`bash
k apply -f ~/ckad/d02/hello-multi.yaml
k -n ckad rollout status deploy/hello
k -n ckad get pod -l app=hello
# NAME                     READY   STATUS    RESTARTS   AGE
# hello-6b64fb9658-pd9r5   2/2     Running   0          20s
k -n ckad get pod -l app=hello -o jsonpath='{range .items[0].status.initContainerStatuses[*]}{.name} {.state}{"\\n"}{end}'
k -n ckad logs deploy/hello -c wait-catalog
# Name:	catalog.shop.svc.cluster.local
# Address: 10.101.94.107
\`\`\`

\`READY 2/2\` đếm \`hello\` và sidecar \`log-shipper\`; \`wait-catalog\` đã \`Terminated\`, \`Reason: Completed\`, \`Exit Code: 0\` (xem \`k -n ckad describe pod -l app=hello\`, mục \`Init Containers\`). Thời điểm đo trên lab: \`wait-catalog\` chạy và xong lúc 20:53:13, \`log-shipper\` và \`hello\` cùng bắt đầu lúc 20:53:14 — sidecar luôn *trước hoặc cùng* giây với container chính, không bao giờ sau. Apply tệp lên Deployment có sẵn là sửa tại chỗ: một ReplicaSet mới, ReplicaSet \`:1.2\` của d01 vẫn còn. Sửa bằng \`k -n ckad edit deploy hello\` cũng được, nhưng sau đó lưu lại tệp (\`k -n ckad get deploy hello -o yaml > ~/ckad/d02/hello-multi.yaml\`): verify chấm tệp phải khớp cluster.

**3. Log đi qua emptyDir**

\`\`\`bash
for i in 1 2 3; do k get --raw /api/v1/namespaces/ckad/services/hello:8080/proxy/; done
k -n ckad logs deploy/hello -c log-shipper | head -3
# tail: can't open '/var/log/app/access.log': No such file or directory
# tail: /var/log/app/access.log has appeared; following end of new file
# 2026-11-28T20:56:22.018331946Z 192.168.252.37 GET /healthz 200
k -n ckad logs deploy/hello -c log-shipper --tail=3
# 2026-11-28T20:53:16.853679840Z 10.244.160.0 GET /?timeout=15s 200
# 2026-11-28T20:53:16.945196497Z 10.244.160.0 GET /?timeout=15s 200
# 2026-11-28T20:53:16.994796524Z 10.244.160.0 GET /?timeout=15s 200
k -n ckad exec deploy/hello -c log-shipper -- ls -ln /var/log/app
# -rw-r--r--    1 10001    0             2028 Nov 28 20:53 access.log
k -n ckad exec deploy/hello -c log-shipper -- ls -ld /var/log/app
# drwxrwxrwx    2 root     root          4096 Nov 28 20:53 /var/log/app
\`\`\`

Hai dòng đầu cho thấy đúng thứ tự của sidecar native: \`log-shipper\` chạy trước \`hello\`, lúc đó tệp chưa có, \`tail -F\` chờ rồi theo tệp khi \`hello\` tạo nó. Tệp thuộc uid 10001 (tiến trình \`hello\`) trong thư mục \`0777\` của \`emptyDir\`. readinessProbe \`/healthz\` của kubelet (mỗi 5 giây) cũng là request nên cũng có dòng log; \`?timeout=15s\` là tham số \`--request-timeout\` của \`kubectl\` mà apiserver proxy chuyển tiếp. \`kubectl logs\` không có \`-c\` thì lấy container chính \`hello\` (\`Defaulted container "hello" out of: hello, wait-catalog (init), log-shipper (init)\`).

**4. Tình huống hỏng: tên DNS sai**

\`\`\`bash
sed -i 's/cluster\\.local/cluster.loca/' ~/ckad/d02/hello-multi.yaml && k apply -f ~/ckad/d02/hello-multi.yaml
k -n ckad get pod -l app=hello
# NAME                     READY   STATUS     RESTARTS   AGE
# hello-68946d7956-kgqkz   0/2     Init:0/2   0          2s
# hello-6b64fb9658-pd9r5   2/2     Running    0          9s
k -n ckad logs hello-68946d7956-kgqkz -c wait-catalog
# ** server can't find catalog.shop.svc.cluster.loca: NXDOMAIN
# chờ catalog
echo INIT_STUCK_STATUS=Init:0/2 > ~/drills/d02/answers.env
sed -i 's/cluster\\.loca\\b/cluster.local/' ~/ckad/d02/hello-multi.yaml && k apply -f ~/ckad/d02/hello-multi.yaml
k -n ckad rollout status deploy/hello
k -n ckad get rs -l app=hello
# NAME               DESIRED   CURRENT   READY   AGE
# hello-5b6d98c6f8   0         0         0       85s     ← d01, :1.1 không sidecar
# hello-68946d7956   0         0         0       2s      ← tên sai, nay 0 replica
# hello-6b64fb9658   1         1         1       9s      ← bản đúng của d02
# hello-77bd76d4dc   0         0         0       82s     ← d01, tag 1.2
\`\`\`

\`Init:0/2\`: Pod có hai init container (sidecar cũng là một phần tử của \`initContainers\`), chưa cái nào xong; \`wait-catalog\` đang chạy vòng \`until\` nên không có restart, không có Event lỗi (\`describe\` chỉ có \`Pulled\`, \`Created\`, \`Started\`). Pod cũ vẫn \`2/2 Running\` và Deployment vẫn \`1/1 AVAILABLE\` như tình huống tag 1.2 của d01. Số sau dấu \`/\` là số phần tử \`initContainers\` của *template tên sai*: làm bước hỏng trước khi thêm sidecar thì Pod kẹt ở \`Init:0/1\` (cũng đo trên lab), và verify chấm theo đúng template đó. Init container *thoát lỗi* (ví dụ \`nslookup\` một lần, không có vòng lặp) thì STATUS khác: \`Init:Error\`, rồi \`Init:CrashLoopBackOff\` khi kubelet chạy lại với back-off. Apply lại bản đúng trùng template của ReplicaSet \`hello-6b64fb9658\` nên Deployment dùng lại nó (không sinh ReplicaSet mới). Pod tên sai đứng \`Terminating\` khoảng 30 giây: \`sh\` là PID 1 của container và không xử lý SIGTERM, kubelet chờ hết \`terminationGracePeriodSeconds\` rồi mới kill. Verify dựa vào ReplicaSet tên sai (0 replica) để biết bạn đã làm bước này thật, nên đừng xoá nó, đừng xoá rồi tạo lại Deployment.

**5. Kiểm tệp khớp cluster**

\`\`\`bash
diff <(k -n ckad get deploy hello -o jsonpath='{.spec.template}') \\
     <(k -n ckad replace --dry-run=server -f ~/ckad/d02/hello-multi.yaml -o jsonpath='{.spec.template}') && echo khớp
# khớp
\`\`\`

\`replace --dry-run=server\` gửi *nguyên nội dung tệp* như một PUT thử: apiserver điền giá trị mặc định nhưng không trộn với object đang có, nên kết quả chỉ giống cluster khi tệp mô tả đủ Deployment. \`k diff -f\` (và \`apply --dry-run\`) không làm được việc này: apply trộn ba bên với annotation \`last-applied-configuration\`, nên trường thêm bằng \`k patch\`/\`k edit\`/\`k set env\` không có trong annotation và tệp thiếu nó không bị coi là lệch. Đo trên lab: tệp d01 chép sang (không có \`initContainers\`) cộng một \`k patch\` thêm init container, sidecar, volume cho \`k diff -f\` mã 0, còn lệnh trên in bản khác nhau. Verify làm đúng việc của lệnh trên (bỏ \`resourceVersion\` của tệp trước khi gửi, nên tệp lưu bằng \`get -o yaml\` từ trước vẫn dùng được; chạy lệnh trên với tệp như vậy mà Deployment đã đổi sau đó thì nó báo conflict của \`resourceVersion\`: lưu lại tệp).

Lời giải tự động: \`labs/ckad/sessions/d02/apply.sh\` (\`files/solve.sh\`, manifest ở \`labs/ckad/sessions/d02/files/hello-multi.yaml\`).`,
    exam: {
      patterns: [
        "\"Thêm init container tên X dùng busybox chờ Service Y phân giải được rồi app mới chạy\" — `initContainers` với `until nslookup Y.<ns>.svc.cluster.local; do sleep 2; done`; kiểm `Init:0/1` → `Running`.",
        "\"Thêm sidecar tên X đọc tệp log của app và in ra stdout\" — volume `emptyDir` gắn chung, sidecar `tail -F <tệp>`; native: trong `initContainers` với `restartPolicy: Always`. Kiểm bằng `k logs <pod> -c X`.",
        "\"Pod kẹt ở Init, sửa\" — `k get pod` (STATUS `Init:x/y`, `Init:Error`, `Init:CrashLoopBackOff`), `k logs <pod> -c <init>`, sửa tên/lệnh trong manifest, apply (Pod trần: `replace --force`).",
        "\"Thêm adapter chuyển log sang định dạng chung\" hoặc \"thêm ambassador để app gọi DB qua localhost\" — cùng một cấu trúc Pod nhiều container; khác ở lệnh của container phụ.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 5 phút, namespace `ckad`: Pod `web-init` có init container `fetch` (`busybox:1.37`) ghi chữ `ready` vào `/work/index.html`, container `web` (`busybox:1.37`) chạy `httpd -f -p 8080 -h /www` phục vụ cùng volume đó (`emptyDir` tên `work`). Mọi container requests `10m`/`16Mi`, limits `50m`/`32Mi`. Kiểm `wget -qO- localhost:8080` từ trong `web`, rồi xoá Pod.",
          timeLimitMin: 5,
          solution: "```yaml\napiVersion: v1\nkind: Pod\nmetadata:\n  name: web-init\n  namespace: ckad\nspec:\n  initContainers:\n  - name: fetch\n    image: busybox:1.37\n    command: [\"sh\", \"-c\", \"echo ready > /work/index.html\"]\n    volumeMounts:\n    - {name: work, mountPath: /work}\n    resources:\n      requests: {cpu: 10m, memory: 16Mi}\n      limits: {cpu: 50m, memory: 32Mi}\n  containers:\n  - name: web\n    image: busybox:1.37\n    command: [\"httpd\", \"-f\", \"-p\", \"8080\", \"-h\", \"/www\"]\n    volumeMounts:\n    - {name: work, mountPath: /www}\n    resources:\n      requests: {cpu: 10m, memory: 16Mi}\n      limits: {cpu: 50m, memory: 32Mi}\n  volumes:\n  - name: work\n    emptyDir: {}\n```\n```bash\nk apply -f web-init.yaml && k -n ckad wait --for=condition=Ready pod/web-init\nk -n ckad get pod web-init                 # 1/1 Running: init container đã xong, không tính vào READY\nk -n ckad exec web-init -c web -- wget -qO- localhost:8080\n# ready\nk -n ckad delete pod web-init\n```\nHai container mount cùng volume ở hai đường dẫn khác nhau (`/work`, `/www`). Init container thường (không `restartPolicy: Always`) không được tính vào READY: `1/1`.",
        },
        {
          text: "Trong 6 phút, mẫu **adapter**, namespace `ckad`: Pod `legacy` có container `app` (`busybox:1.37`) mỗi 3 giây ghi một dòng `<epoch> qty=<số>` vào `/var/log/legacy/app.log`. Thêm adapter native `fmt` (`busybox:1.37`) đọc tệp đó và in mỗi dòng ra stdout dạng `{\"ts\":<epoch>,\"qty\":<số>}`. Requests/limits như drill 1. Kiểm `k -n ckad logs legacy -c fmt`, rồi xoá Pod.",
          timeLimitMin: 6,
          solution: "```yaml\napiVersion: v1\nkind: Pod\nmetadata:\n  name: legacy\n  namespace: ckad\nspec:\n  initContainers:\n  - name: fmt\n    image: busybox:1.37\n    restartPolicy: Always\n    command:\n    - sh\n    - -c\n    - |\n      tail -F /var/log/legacy/app.log | awk '{ sub(\"qty=\", \"\", $2); printf \"{\\\"ts\\\":%s,\\\"qty\\\":%s}\\n\", $1, $2; fflush() }'\n    volumeMounts:\n    - {name: logs, mountPath: /var/log/legacy}\n    resources:\n      requests: {cpu: 10m, memory: 16Mi}\n      limits: {cpu: 50m, memory: 32Mi}\n  containers:\n  - name: app\n    image: busybox:1.37\n    command: [\"sh\", \"-c\", \"while true; do echo \\\"$(date +%s) qty=$((RANDOM % 9 + 1))\\\" >> /var/log/legacy/app.log; sleep 3; done\"]\n    volumeMounts:\n    - {name: logs, mountPath: /var/log/legacy}\n    resources:\n      requests: {cpu: 10m, memory: 16Mi}\n      limits: {cpu: 50m, memory: 32Mi}\n  volumes:\n  - name: logs\n    emptyDir: {}\n```\n```bash\nk apply -f legacy.yaml && k -n ckad wait --for=condition=Ready pod/legacy\nk -n ckad logs legacy -c fmt\n# tail: can't open '/var/log/legacy/app.log': No such file or directory\n# tail: /var/log/legacy/app.log has appeared; following end of new file\n# {\"ts\":1795899522,\"qty\":5}\n# {\"ts\":1795899525,\"qty\":1}\nk -n ckad delete pod legacy\n```\nApp không đổi một dòng; adapter đổi *định dạng đầu ra* cho hệ thống log chung. `fflush()` cần vì awk ghi vào pipe (stdout của container) có đệm: thiếu nó, log hiện thành từng cục lớn rất trễ. Block scalar `|` của YAML tránh phải escape dấu nháy lồng nhau. Ambassador có cùng cấu trúc, chỉ khác vai trò: container phụ nghe ở `localhost:<cổng>` và chuyển kết nối của app ra dịch vụ thật.",
        },
      ],
    },
    tips: [
      "Sinh khung nhanh: `k -n ckad get deploy hello -o yaml > f.yaml` hay `k run x --image=busybox:1.37 $do -- sh -c '…'` rồi chép khối `containers` sang `initContainers`. `k explain pod.spec.initContainers.restartPolicy` xác nhận tên trường trong phòng thi.",
      "Đề cho sẵn Pod (không phải Deployment) cần thêm container: Pod không sửa được `initContainers`/`containers` tại chỗ. `k get pod p -o yaml > p.yaml`, sửa, `k replace --force -f p.yaml` (xoá rồi tạo lại).",
      "Đề nói \"sidecar\" mà không nói native: trên cluster 1.29+ cả hai cách đều chạy; viết native (`initContainers` + `restartPolicy: Always`) trừ khi đề ghi rõ \"thêm container thứ hai vào `containers`\". Đọc kỹ tên container đề cho: verify của đề chấm theo tên.",
      "Kiểm nhanh một Pod nhiều container: `k get pod p -o jsonpath='{.spec.initContainers[*].name} | {.spec.containers[*].name}'`.",
    ],
    outcome: {
      md: `Deployment \`hello\` giờ là một Pod ba container: \`wait-catalog\` chặn khởi động tới khi DNS của \`catalog.shop\` phân giải được, sidecar native \`log-shipper\` đưa access log của app ra stdout qua \`emptyDir\` chung, và \`hello\` không đổi một dòng code. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d02
\`\`\`

Verify đọc thứ tự và \`restartPolicy\` của \`initContainers\` (sidecar để trong \`containers\` thì đỏ), kiểm \`wait-catalog\` thật sự lặp tra DNS (\`until\`/\`while\` với \`nslookup\`/\`getent\`/\`dig\`/\`nc\`; \`echo <tên>\` thì đỏ) và đã thoát 0 trong Pod hiện tại, kiểm hai container gắn cùng volume \`applog\` (mỗi bên một \`emptyDir\` thì đỏ), tự gọi \`GET /verify-<token>\` qua Service rồi tìm đúng dòng đó trong \`logs -c log-shipper\`, gửi nội dung \`~/ckad/d02/hello-multi.yaml\` qua \`replace --dry-run=server\` và so \`spec.template\` với cluster (tệp cũ của d01 cộng \`k patch\` thì đỏ), tìm ReplicaSet tên sai (\`cluster.loca\`, 0 replica) do \`deploy/hello\` sở hữu — bằng chứng bền rằng bạn đã làm tình huống hỏng, ghi \`answers.env\` bằng tay thì đỏ —, đọc cột READY \`2/2\`, requests/limits của cả ba container, và kiểm lại trạng thái gốc (node, shop, CRD). \`./labs/lab verify ckad d01\` vẫn đạt 8/8 sau buổi này.`,
      verifyOutput: "lab: kiểm d02\n  (chờ apiserver, shop và Deployment hello, nếu đang khởi động: tối đa ~18 phút)\n  ✓ Init container wait-catalog (busybox:1.37) đứng đầu, lặp tra DNS catalog.shop.svc.cluster.local tới khi được, đã chạy xong exit 0\n  ✓ Sidecar native log-shipper: trong initContainers sau wait-catalog, restartPolicy Always, không nằm trong containers, đang chạy\n  ✓ emptyDir applog gắn chung cho hello (LOG_FILE=/var/log/app/access.log) và log-shipper (tail access.log)\n  ✓ GET /verify-<token> qua Service hello hiện trong k logs -c log-shipper\n  ✓ ~/ckad/d02/hello-multi.yaml tự mô tả đủ deploy/hello: replace --dry-run=server của tệp ra đúng template trên cluster\n  ✓ Tên DNS sai đã thử thật (ReplicaSet cluster.loca của hello, nay 0 replica); INIT_STUCK_STATUS khớp STATUS thật\n  ✓ Pod hello READY 2/2, requests/limits nhỏ cho cả ba container; trạng thái gốc còn khoẻ (node 1.37, shop, CRD s39)\n  → 7/7 đạt",
      projectDelta: "Hoàn thành mảnh \"Sidecar\": Pod `hello` của shop có init container chờ phụ thuộc và sidecar native gửi log, chung một `emptyDir`. Buổi d03 thêm Job và CronJob trong cùng namespace `ckad`.",
    },
    review: [
      { q: "Pod có `initContainers: [wait-catalog, log-shipper(restartPolicy: Always)]` và `containers: [hello]`. Kể thứ tự khởi động và thứ tự dừng.", a: "Khởi động: `wait-catalog` chạy tới khi thoát 0; rồi `log-shipper` khởi động và kubelet chỉ chờ nó *started* (không chờ thoát); rồi `hello`. Dừng: `hello` nhận SIGTERM trước, sidecar `log-shipper` dừng sau khi mọi container chính đã dừng (thứ tự ngược của khởi động). `wait-catalog` đã xong từ đầu nên không liên quan." },
      { q: "Vì sao sidecar native tốt hơn đặt `log-shipper` làm container thứ hai trong `containers`, nhất là với Job?", a: "Container thường thứ hai khởi động cùng lúc với app (có thể lỡ log đầu), có thể dừng trước app, và với Job thì sidecar `tail -F` không bao giờ thoát nên Job không bao giờ Complete. Sidecar native khởi động trước, dừng sau, không chặn Job hoàn thành, và được khởi động lại riêng khi chết." },
      { q: "Pod mới đứng `Init:0/2`, `describe` không có Event lỗi, Pod cũ vẫn `Running`. Bạn nhìn ở đâu, và `Init:0/2` nghĩa là gì?", a: "Init container đang chạy chứ không lỗi: đọc log của nó, `k logs <pod> -c wait-catalog` (ở buổi này: `** server can't find catalog.shop.svc.cluster.loca: NXDOMAIN`). `0/2`: Pod có hai phần tử trong `initContainers` (sidecar native cũng tính), chưa phần tử nào xong. Init container thoát lỗi thì là `Init:Error`/`Init:CrashLoopBackOff`." },
      { q: "Ba yêu cầu: (a) đổi log text của app cũ sang JSON cho Loki; (b) app gọi Redis cluster qua `localhost:6379`, một proxy lo chọn shard và TLS; (c) đẩy tệp log của app lên S3 mỗi phút. Mẫu nào cho từng cái?", a: "(a) adapter: chuẩn hoá *đầu ra* của app cho hệ thống bên ngoài. (b) ambassador: đại diện *kết nối ra ngoài* của app, app chỉ biết `localhost`. (c) sidecar: bổ sung chức năng, không đổi định dạng hay đường kết nối của app. Cả ba đều là container phụ trong Pod (native sidecar hay container thứ hai); khác ở vai trò." },
      { q: "`emptyDir` `applog` sống bao lâu? Dòng log cũ còn không sau `kubectl rollout restart deploy/hello`, và sau khi container `hello` bị OOMKill rồi khởi động lại?", a: "`emptyDir` sống theo Pod: tạo khi Pod được xếp lên node, mất khi Pod bị xoá. `rollout restart` tạo Pod mới nên log cũ mất. Container restart trong cùng Pod (OOMKill) giữ `emptyDir`, log cũ còn." },
    ],
  },
  // ───────────────────────────── d03 ─────────────────────────────
  {
    id: "d03",
    stage: "st-d1",
    title: "Chọn đúng workload; Job Indexed, TTL, activeDeadlineSeconds và CronJob",
    durationMin: 80,
    domain: "design",
    competencies: ["de-workload"],
    requires: ["d02"],
    status: "published",
    pieces: [],
    goals: [
      "Chọn đúng giữa Deployment, StatefulSet, DaemonSet, Job và CronJob cho một mô tả bài toán.",
      "Viết Job Indexed (`completionMode: Indexed`, `completions`, `parallelism`) và đọc log theo từng chỉ số `JOB_COMPLETION_INDEX`.",
      "Dùng `ttlSecondsAfterFinished` để Job tự dọn và lưu bằng chứng trước khi nó bị xoá; phân biệt `activeDeadlineSeconds` với `backoffLimit` qua một Job chạm hạn.",
      "Đặt `concurrencyPolicy`, `suspend` và history cho CronJob rồi chạy thử một lần bằng `create job --from`.",
    ],
    skills: [
      { skill: "k-pick-workload", level: "Giải thích được" },
      { skill: "k-job-completions", level: "Viết được không tra" },
      { skill: "k-job-indexed", level: "Làm được có tra docs" },
      { skill: "k-job-deadline-ttl", level: "Viết được không tra" },
      { skill: "k-cronjob-policy", level: "Viết được không tra" },
    ],
    uses: [],
    foundation: null,
    mindset: `**Chọn workload theo hai câu hỏi: tiến trình có chạy mãi không, và mỗi bản sao có danh tính riêng không.**

| Workload | Tiến trình | Bản sao | Nhìn từ Java/Spring |
|---|---|---|---|
| Deployment | chạy mãi, chết thì thay | giống hệt nhau, tên Pod ngẫu nhiên, thay được cho nhau | một Spring Boot REST service chạy N instance sau load balancer |
| StatefulSet | chạy mãi | tên ổn định (\`pg-0\`, \`pg-1\`), mỗi Pod một PVC riêng đi theo nó, lên và xuống theo thứ tự | một cụm Postgres/Kafka có replication: node nào là leader, dữ liệu nằm ở đâu đều quan trọng |
| DaemonSet | chạy mãi | đúng một Pod trên mỗi node (hay mỗi node khớp selector); node mới có Pod mới | agent của node: thu log, metrics, CNI — không phải phần của app |
| Job | chạy **tới khi xong** rồi thoát \`0\` | số lần hoàn thành (\`completions\`) và số Pod song song (\`parallelism\`) | một Spring Batch job chạy một lần: xuất báo cáo, migrate dữ liệu |
| CronJob | tạo một Job **theo lịch** | mỗi lần chạy là một Job mới | \`@Scheduled(cron = …)\`, nhưng chạy ở mức cluster: không cần một instance app nào sống để giữ lịch |

Mẹo đọc đề: "mỗi node" → DaemonSet; "tên ổn định", "ổ đĩa riêng theo từng bản sao", "thứ tự" → StatefulSet; "chạy xong rồi dừng", "một lần" → Job; "mỗi đêm", "mỗi 10 phút" → CronJob; còn lại (phục vụ request, scale ngang) → Deployment.

**Job: \`completions\`, \`parallelism\` và hai chế độ hoàn thành.** \`completions\` là số Pod phải thoát \`0\`; \`parallelism\` là số Pod chạy cùng lúc. Mặc định cả hai là 1. Pod của Job phải có \`restartPolicy: Never\` (Pod lỗi được thay bằng Pod mới) hoặc \`OnFailure\` (kubelet chạy lại container trong cùng Pod); \`Always\` bị apiserver từ chối.
- **NonIndexed** (mặc định): mọi Pod như nhau, Job xong khi đủ \`completions\` Pod thành công. Hợp với hàng đợi việc: mỗi Pod tự lấy việc từ một queue.
- **Indexed** (\`completionMode: Indexed\`): mỗi Pod nhận một chỉ số \`0 … completions-1\` qua biến \`JOB_COMPLETION_INDEX\` (cũng có ở annotation và nhãn \`batch.kubernetes.io/job-completion-index\`, và trong hostname \`<job>-<chỉ số>\`); Job xong khi **mỗi chỉ số** có một Pod thành công. \`status.completedIndexes\` ghi các chỉ số đã xong (\`0-2\`).

Indexed Job giống chia việc theo partition của Spring Batch: một \`Partitioner\` chia dữ liệu thành N phần và mỗi worker step nhận khoá partition của nó. Ở đây Kubernetes chỉ phát số \`0 … N-1\`; app tự ánh xạ chỉ số ra phần dữ liệu (\`WHERE id % 3 = $JOB_COMPLETION_INDEX\`, tệp thứ i, tháng thứ i). Không cần queue, không cần điều phối: Pod chỉ số 1 lỗi thì Job tạo lại Pod chỉ số 1, không đụng phần đã xong.

**\`backoffLimit\` và \`activeDeadlineSeconds\` chặn hai thứ khác nhau.**
- \`backoffLimit\` (mặc định 6) đếm số **lần thử thất bại** (Pod hay container thoát khác 0), giữa các lần có back-off tăng dần. Hết lượt thì Job \`Failed\` với reason \`BackoffLimitExceeded\`. Nó không chặn một Pod chạy mãi không lỗi.
- \`activeDeadlineSeconds\` chặn **thời gian** của cả Job, tính từ \`startTime\`, bất kể còn bao nhiêu lượt thử. Hết hạn thì Job controller xoá các Pod đang chạy và Job \`Failed\`. Nó thắng \`backoffLimit\`.

Một app Java treo vì chờ một kết nối DB không bao giờ trả lời thì không bao giờ thoát lỗi: \`backoffLimit\` không cứu được, chỉ \`activeDeadlineSeconds\` dừng nó. Đó là tình huống hỏng của buổi: Job \`slow\` cần 60 giây nhưng chỉ được 20. Đọc condition của Job (\`k describe job slow\`, hay \`-o jsonpath\` vào \`status.conditions\`): condition \`Failed\` có \`reason\` và \`message\` cho biết vì sao. Trên cluster 1.37 của lab còn có condition \`FailureTarget\`, xuất hiện ngay lúc controller quyết định Job hỏng; \`Failed\` chỉ đặt khi mọi Pod đã thật sự dừng, nên giữa hai condition có thể là cả \`terminationGracePeriodSeconds\` (30 giây) nếu tiến trình trong container không xử lý SIGTERM.

**\`ttlSecondsAfterFinished\`: dọn rác sau khi xong.** Job và Pod đã xong không tự mất: chúng giữ lại để bạn đọc log và trạng thái, và chất đống nếu không ai dọn. \`ttlSecondsAfterFinished: 60\` cho TTL controller xoá Job (kèm Pod của nó) 60 giây sau khi Job \`Complete\` hay \`Failed\`. Giống bảng \`BATCH_JOB_EXECUTION\` của Spring Batch: không có job dọn thì lịch sử lớn mãi; có TTL thì lịch sử biến mất đúng hẹn, kèm log. Thứ gì cần giữ (kết quả, log) phải đưa ra ngoài trước khi TTL chạy: ở buổi này, bạn lưu \`k get job export-once -o yaml\` vào \`~/drills/d03/\` ngay khi Job xong.

**CronJob: năm trường đáng nhớ.**
- \`schedule\`: cú pháp cron năm trường (phút giờ ngày tháng thứ), giờ theo múi giờ của \`kube-controller-manager\` (trên lab là UTC, dù VM để giờ +07) trừ khi đặt \`timeZone\`. \`*/10 * * * *\` là phút 0, 10, 20…
- \`concurrencyPolicy\`: lần chạy trước chưa xong khi tới giờ thì \`Allow\` (mặc định) chạy song song, \`Forbid\` bỏ lần mới, \`Replace\` xoá Job cũ rồi chạy Job mới.
- \`suspend: true\`: không tạo Job mới theo lịch (Job đang chạy không bị dừng). Dùng khi bảo trì hay khi chưa muốn chạy thật.
- \`successfulJobsHistoryLimit\` (mặc định 3) và \`failedJobsHistoryLimit\` (mặc định 1): CronJob giữ bao nhiêu Job đã xong của nó, cũ hơn thì xoá.
- \`startingDeadlineSeconds\`: lỡ giờ (controller ngừng, CronJob đang suspend) quá bao lâu thì bỏ lần đó.

Muốn chạy thử ngay mà không đợi lịch hay bỏ \`suspend\`: \`k create job <tên> --from=cronjob/<cronjob>\`. Job mới chép \`jobTemplate\` của CronJob, mang annotation \`cronjob.kubernetes.io/instantiate: manual\` và ownerReference tới CronJob: xoá CronJob là xoá luôn Job đó.`,
    refs: [
      { label: "CKAD Study Guide, chương 6 (Jobs và CronJobs)", href: "#/docs/ckadbook-06" },
      { label: "Bài lộ trình CKAD: Jobs — completions, parallelism, backoffLimit, activeDeadlineSeconds", href: "#/roadmap/ckad/w3-6" },
      { label: "Bài lộ trình CKAD: CronJobs — cron syntax, concurrencyPolicy, history", href: "#/roadmap/ckad/w3-7" },
      { label: "Lab CKAD: Job với completions, parallelism và backoffLimit", href: "#/labs/lab03" },
      { label: "Lab CKAD: CronJob backup với concurrencyPolicy", href: "#/labs/lab04" },
      { label: "kubernetes.io: Workload Management (chọn loại workload)", href: "https://kubernetes.io/docs/concepts/workloads/controllers/" },
      { label: "kubernetes.io: Jobs (completion mode, backoffLimit, activeDeadlineSeconds, điều kiện FailureTarget)", href: "https://kubernetes.io/docs/concepts/workloads/controllers/job/" },
      { label: "kubernetes.io: Indexed Job for Parallel Processing with Static Work Assignment", href: "https://kubernetes.io/docs/tasks/job/indexed-parallel-processing-static/" },
      { label: "kubernetes.io: Automatic Cleanup for Finished Jobs (ttlSecondsAfterFinished)", href: "https://kubernetes.io/docs/concepts/workloads/controllers/ttlafterfinished/" },
      { label: "kubernetes.io: CronJob (schedule, concurrencyPolicy, suspend, history)", href: "https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/" },
    ],
    stateIn: "Đầu ra d02 (`./labs/lab verify ckad d02` đạt 7/7): namespace `ckad` có Deployment `hello` (init container, sidecar native) của d01, d02. Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d02` (đưa VM về trạng thái gốc `cka s42` rồi áp lại d01, d02, khoảng 5–9 phút). Rồi `./labs/lab begin ckad d03`: verify d02 kiểm đầu vào, `setup.sh` tạo `~/ckad/d03` và xoá `~/drills/d03/answers.env` của lần trước. Buổi này chỉ dùng image `busybox:1.37` (đã có từ d02).",
    stateOut: "Namespace `ckad` có thêm Job Indexed `report-indexed` (Complete 3/3), Job `slow` Failed vì hết `activeDeadlineSeconds`, CronJob `ckad-cleanup` (suspend, Replace, history 1/1) và Job `cleanup-manual` tạo từ nó; Job `export-once` đã bị TTL dọn, bằng chứng ở `~/drills/d03/export-once.yaml`; `~/drills/d03/answers.env` có `DEADLINE_REASON` và `PICK_1..3`. Deployment `hello` không đổi.",
    tasks: [
      { id: "t1", text: "Trên Mac: `./labs/lab begin ckad d03` (verify d02 phải đạt 7/7). Chọn workload (Deployment, StatefulSet, DaemonSet, Job hay CronJob) cho ba bài toán và ghi `PICK_1=…`, `PICK_2=…`, `PICK_3=…` vào `~/drills/d03/answers.env` trên cka-cp. (1) Agent thu log phải chạy đúng một bản trên mỗi node của cluster và đọc `/var/log` của chính node đó; thêm node mới thì agent tự có mặt trên node mới. (2) Cụm PostgreSQL ba bản sao có replication: mỗi bản sao cần tên mạng ổn định (`pg-0`, `pg-1`, `pg-2`) và ổ đĩa riêng vẫn gắn đúng bản sao đó khi Pod được tạo lại; các bản sao khởi động lần lượt. (3) Chuyển 2 triệu bản ghi đơn hàng sang schema mới: chạy đúng một lần cho tới khi xong, lỗi thì thử lại tối đa 3 lần, không có lịch chạy lại." },
      { id: "t2", text: "Job Indexed `report-indexed` trong `ckad`: sinh khung bằng `k -n ckad create job report-indexed --image=busybox:1.37 $do -- sh -c 'echo \"báo cáo phần $JOB_COMPLETION_INDEX trên $(hostname)\"; sleep 5' > ~/ckad/d03/report-indexed.yaml`, thêm `completionMode: Indexed`, `completions: 3`, `parallelism: 2`, `backoffLimit: 2` và resources requests `10m`/`16Mi`, limits `50m`/`32Mi`. Apply, xem `k -n ckad get pod -l batch.kubernetes.io/job-name=report-indexed -w`: lúc nào có mấy Pod chạy? Khi Job `Complete 3/3`, đọc log của từng chỉ số bằng nhãn `batch.kubernetes.io/job-completion-index` và xem `status.completedIndexes`. Verify cần log của Pod chỉ số i có `phần i`, in từ `$JOB_COMPLETION_INDEX` (số trong hostname không tính)." },
      { id: "t3", text: "Job `export-once` (busybox, `echo xuất đơn hàng; sleep 5; echo xong`, resources như t2) có `ttlSecondsAfterFinished: 60`. Apply và lưu bằng chứng **sau khi Job Complete, trước khi TTL xoá nó**: `k -n ckad wait --for=condition=complete job/export-once && k -n ckad get job export-once -o yaml > ~/drills/d03/export-once.yaml`. Theo dõi `k -n ckad get job export-once -w`: bao lâu sau `completionTime` thì Job biến mất, và Pod của nó đi đâu? Giữ cluster chạy (không `./labs/lab down ckad`, không để Mac ngủ) khoảng 2 phút sau khi Job Complete, tới khi Job đã biến mất: verify đọc trong journal của node lúc Pod bị dọn, và dọn trễ vì VM dừng thì dòng này đỏ (chạy lại Job là được)." },
      { id: "t4", text: "Tình huống hỏng: Job `slow` (busybox, `echo bắt đầu; sleep 60; echo xong`, resources như t2) có `activeDeadlineSeconds: 20` và `backoffLimit: 2`, không có TTL. Apply, theo dõi Job và Pod. Khi `k -n ckad wait --for=condition=failed job/slow --timeout=120s` xong, đọc `status.conditions` (`type`, `reason`, `lastTransitionTime`) và Event của Job. Thêm `DEADLINE_REASON=<reason của condition Failed>` vào `~/drills/d03/answers.env`. Vì sao `backoffLimit: 2` không giúp gì, và vì sao `Failed` đến muộn hơn 20 giây?" },
      { id: "t5", text: "CronJob `ckad-cleanup`: `k -n ckad create cronjob ckad-cleanup --image=busybox:1.37 --schedule='*/10 * * * *' $do -- sh -c 'echo dọn tệp tạm cũ hơn 7 ngày; date' > ~/ckad/d03/ckad-cleanup.yaml`, thêm `concurrencyPolicy: Replace`, `suspend: true`, `successfulJobsHistoryLimit: 1`, `failedJobsHistoryLimit: 1` và resources như t2. Apply rồi chạy thử một lần: `k -n ckad create job cleanup-manual --from=cronjob/ckad-cleanup`. Khi nó Complete, xem annotation và ownerReferences của Job. Đừng tạo Job tay thứ hai từ CronJob này: history 1 sẽ xoá `cleanup-manual`, mà verify cần nó còn trên cluster." },
      { id: "t6", text: "Trên Mac: `./labs/lab verify ckad d03` phải đạt 7/7." },
    ],
    hints: [
      "`k create job` không có cờ cho `completions`, `parallelism`, `completionMode`, `ttlSecondsAfterFinished`, `activeDeadlineSeconds`: thêm chúng vào `spec` **của Job** (cùng cấp `template`), không phải `spec` của Pod trong `template`. Pod spec cũng có một trường `activeDeadlineSeconds` riêng, nhưng nó chặn từng Pod, không phải cả Job.",
      "Spec Pod template của Job là bất biến: sửa tệp rồi `k apply` một Job đã có thì apiserver báo `field is immutable`. Xoá Job (`k -n ckad delete job <tên>`, Pod đi theo) rồi apply lại.",
      "Lỡ 60 giây của `export-once` thì không cứu được: Job và Pod đã mất. Apply lại tệp (một Job mới, uid mới) và lần này nối `wait` với `get -o yaml` bằng `&&`. Đừng tự viết hay sửa tệp bằng chứng: verify tìm Pod `export-once-xxxxx` trong journal của node (chạy đúng lúc tệp ghi, bị dọn khoảng 60 giây sau khi xong) và, khi Event của Job còn (một giờ), so uid với Event. Tệp cho một lần chạy không có thật thì đỏ; Job không TTL rồi `k delete job` tay thì đỏ khi lúc xoá cách lúc Job xong xa khoảng 60 giây (đo: xoá sau 20 giây là đỏ), còn xoá tay đúng khoảng 60 giây thì verify không phân biệt được với TTL.",
      "`k logs job/report-indexed` chỉ lấy một Pod. Đọc từng chỉ số: `k -n ckad logs -l batch.kubernetes.io/job-name=report-indexed,batch.kubernetes.io/job-completion-index=1`. Lệnh trong `sh -c '…'` phải dùng nháy đơn để `$JOB_COMPLETION_INDEX` được thay *trong container*; nháy kép thì shell của bạn thay nó bằng chuỗi rỗng lúc tạo tệp.",
      "Job `slow` đứng `Running` gần một phút dù hạn là 20 giây: controller đã quyết định (condition `FailureTarget`) và xoá Pod, nhưng `Failed` chỉ đặt khi Pod thật sự dừng, mà `sh` (PID 1) không xử lý SIGTERM nên kubelet chờ hết 30 giây grace. Chờ bằng `k wait --for=condition=failed`, đừng `--force` xoá Pod.",
      "`concurrencyPolicy`, `suspend` và hai trường history nằm ở `spec` **của CronJob** (cùng cấp `schedule`), không ở `jobTemplate`. Đo trên lab: tạo thêm một Job tay thứ hai từ CronJob là CronJob xoá ngay Job tay cũ (history 1; Event `SuccessfulDelete`, kể cả khi CronJob đang suspend). Verify cần `cleanup-manual` còn trên cluster: lỡ tạo Job tay thứ hai thì xoá nó rồi tạo lại `cleanup-manual` bằng `--from`.",
    ],
    solution: `Output là của máy soạn bài (2026-11-29, Kubernetes 1.37.2, sau \`restore ckad d02\` rồi \`begin ckad d03\`); tên Pod, uid và thời gian của bạn sẽ khác. Mọi lệnh chạy trên cka-cp, trong \`~/ckad/d03\`.

**1. Ba câu chọn workload**

\`\`\`bash
cat > ~/drills/d03/answers.env <<'EOF'
PICK_1=DaemonSet
PICK_2=StatefulSet
PICK_3=Job
EOF
\`\`\`

(1) "mỗi node đúng một Pod, node mới tự có" là định nghĩa của DaemonSet. (2) tên ổn định \`pg-0…\`, ổ đĩa riêng đi theo đúng Pod, lên lần lượt: StatefulSet; Deployment cho tên ngẫu nhiên và mọi Pod chung một PVC. (3) chạy một lần tới khi xong, thử lại khi lỗi, không có lịch: Job; CronJob chỉ đúng khi có lịch. \`DEADLINE_REASON\` thêm vào tệp này ở bước 4.

**2. Job Indexed \`report-indexed\`**

\`\`\`bash
k -n ckad create job report-indexed --image=busybox:1.37 $do \\
  -- sh -c 'echo "báo cáo phần $JOB_COMPLETION_INDEX trên $(hostname)"; sleep 5' > report-indexed.yaml
\`\`\`

Sửa tệp: thêm dưới \`spec:\` của Job \`completionMode: Indexed\`, \`completions: 3\`, \`parallelism: 2\`, \`backoffLimit: 2\`; thêm \`resources\` cho container; xoá \`status: {}\`, \`metadata: {}\` trống của template và \`resources: {}\`. Phần \`spec\` sau khi sửa:

\`\`\`yaml
spec:
  completionMode: Indexed
  completions: 3
  parallelism: 2
  backoffLimit: 2
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: report-indexed
        image: busybox:1.37
        command: ["sh", "-c", "echo \\"báo cáo phần $JOB_COMPLETION_INDEX trên $(hostname)\\"; sleep 5"]
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 32Mi}
\`\`\`

\`\`\`bash
k apply -f report-indexed.yaml
k -n ckad get pod -l batch.kubernetes.io/job-name=report-indexed -w      # hai Pod chạy trước, Pod thứ ba khi một cái xong
k -n ckad wait --for=condition=complete job/report-indexed --timeout=120s
k -n ckad get job report-indexed
# NAME             STATUS     COMPLETIONS   DURATION   AGE
# report-indexed   Complete   3/3           18s        18s
k -n ckad get job report-indexed -o jsonpath='{.status.completedIndexes}{"\\n"}'
# 0-2
for i in 0 1 2; do k -n ckad logs -l batch.kubernetes.io/job-name=report-indexed,batch.kubernetes.io/job-completion-index=$i; done
# báo cáo phần 0 trên report-indexed-0
# báo cáo phần 1 trên report-indexed-1
# báo cáo phần 2 trên report-indexed-2
\`\`\`

\`sh -c '…'\` trong nháy đơn: \`$JOB_COMPLETION_INDEX\` được shell *trong container* thay, không phải shell của bạn lúc gõ lệnh. Hostname của Pod Indexed là \`<job>-<chỉ số>\`. \`DURATION 18s\` với ba phần mỗi phần 5 giây: hai lượt song song (phần 0 và 1, rồi phần 2) cộng thời gian tạo Pod. \`k logs job/report-indexed\` chỉ lấy một Pod; đọc theo chỉ số thì dùng nhãn \`batch.kubernetes.io/job-completion-index\`.

**3. Job \`export-once\` có TTL, và bằng chứng**

\`\`\`bash
k -n ckad create job export-once --image=busybox:1.37 $do -- sh -c 'echo xuất đơn hàng; sleep 5; echo xong' > export-once.yaml
# sửa: thêm ttlSecondsAfterFinished: 60 và backoffLimit: 1 dưới spec của Job, resources như bước 2
k apply -f export-once.yaml
k -n ckad wait --for=condition=complete job/export-once --timeout=120s && \\
  k -n ckad get job export-once -o yaml > ~/drills/d03/export-once.yaml
grep -E '^  (uid|creationTimestamp|ttlSecondsAfterFinished|completionTime):' ~/drills/d03/export-once.yaml
#   creationTimestamp: "2026-11-28T22:02:56Z"
#   uid: fd0df044-7917-4645-9912-5fd99b832e81
#   ttlSecondsAfterFinished: 60
#   completionTime: "2026-11-28T22:03:04Z"
k -n ckad get job export-once -w          # khoảng 61–62 giây sau completionTime: dòng cuối rồi lệnh báo NotFound
k -n ckad get job export-once
# Error from server (NotFound): jobs.batch "export-once" not found
\`\`\`

Lưu ngay sau \`wait\` trong cùng một dòng \`&&\`: bạn có 60 giây, và tệp phải chụp lúc Job đã \`Complete\` (có \`completionTime\` và condition \`Complete\`). TTL xoá cả Pod nên \`k logs\` cũng mất theo. Verify kiểm tệp có phải Job thật không: uid khớp nhãn \`batch.kubernetes.io/controller-uid\` ở selector và template, thời gian theo thứ tự; khi Event của Job còn (một giờ), uid khớp Event; và journal của node (bền qua khởi động lại) có một Pod \`export-once-xxxxx\` chạy đúng khoảng thời gian tệp ghi rồi bị xoá 55–90 giây sau khi chạy xong, tức đúng lúc TTL 60 dọn. Đo trên lab: tệp sửa uid một chỗ đỏ; uid sửa đồng bộ đỏ khi Event còn; tệp tự viết cho một lần chạy không có thật đỏ; Job chạy không TTL, thêm TTL vào tệp rồi \`k delete job\` 20 giây sau khi xong thì đỏ. Giới hạn: không có audit log, kube-controller-manager không ghi gì khi TTL xoá Job, nên một Job xoá tay đúng khoảng 60 giây sau khi xong, hay uid sửa đồng bộ sau khi Event hết hạn, verify không phân biệt được.

**4. Tình huống hỏng: Job \`slow\` chạm \`activeDeadlineSeconds\`**

\`\`\`bash
k -n ckad create job slow --image=busybox:1.37 $do -- sh -c 'echo bắt đầu; sleep 60; echo xong' > slow.yaml
# sửa: activeDeadlineSeconds: 20, backoffLimit: 2 dưới spec của Job, resources như bước 2
k apply -f slow.yaml
k -n ckad get job,pod -l batch.kubernetes.io/job-name=slow -w
k -n ckad wait --for=condition=failed job/slow --timeout=120s
k -n ckad get job slow -o jsonpath='{.status.startTime}{"\\n"}{range .status.conditions[*]}{.type} {.reason} {.lastTransitionTime}: {.message}{"\\n"}{end}'
# 2026-11-28T22:04:06Z
# FailureTarget DeadlineExceeded 2026-11-28T22:04:26Z: Job was active longer than specified deadline
# Failed DeadlineExceeded 2026-11-28T22:04:57Z: Job was active longer than specified deadline
k -n ckad get events --field-selector involvedObject.name=slow
# SuccessfulCreate   Created pod: slow-xmgql
# SuccessfulDelete   Deleted pod: slow-xmgql
# DeadlineExceeded   Job was active longer than specified deadline
echo DEADLINE_REASON=DeadlineExceeded >> ~/drills/d03/answers.env
\`\`\`

20 giây sau \`startTime\` controller đặt \`FailureTarget\` và xoá Pod đang chạy; \`Failed\` đến 31 giây sau đó, khi Pod đã thật sự dừng: \`sh\` là PID 1 trong container và không xử lý SIGTERM, nên kubelet chờ hết \`terminationGracePeriodSeconds\` (30 giây) rồi mới kill. \`backoffLimit: 2\` không được dùng tới: không lần thử nào *thất bại*, chỉ có hết giờ. Job hỏng vì hết lượt thử thì reason là \`BackoffLimitExceeded\`. Đừng thêm TTL cho \`slow\`: verify cần Job Failed còn trên cluster.

**5. CronJob \`ckad-cleanup\` và lần chạy tay**

\`\`\`bash
k -n ckad create cronjob ckad-cleanup --image=busybox:1.37 --schedule='*/10 * * * *' $do \\
  -- sh -c 'echo dọn tệp tạm cũ hơn 7 ngày; date' > ckad-cleanup.yaml
\`\`\`

Thêm dưới \`spec:\` của CronJob (cùng cấp \`schedule\`):

\`\`\`yaml
  concurrencyPolicy: Replace
  suspend: true
  successfulJobsHistoryLimit: 1
  failedJobsHistoryLimit: 1
\`\`\`

và \`resources\` cho container trong \`jobTemplate.spec.template.spec.containers\`.

\`\`\`bash
k apply -f ckad-cleanup.yaml
k -n ckad get cronjob ckad-cleanup
# NAME           SCHEDULE       TIMEZONE   SUSPEND   ACTIVE   LAST SCHEDULE   AGE
# ckad-cleanup   */10 * * * *   <none>     True      0        <none>          3s
k -n ckad create job cleanup-manual --from=cronjob/ckad-cleanup
k -n ckad wait --for=condition=complete job/cleanup-manual && k -n ckad logs job/cleanup-manual
# dọn tệp tạm cũ hơn 7 ngày
# Sat Nov 28 22:04:58 UTC 2026
k -n ckad get job cleanup-manual -o jsonpath='{.metadata.annotations}{"\\n"}{.metadata.ownerReferences[0].kind}/{.metadata.ownerReferences[0].name}{"\\n"}'
# {"cronjob.kubernetes.io/instantiate":"manual"}
# CronJob/ckad-cleanup
\`\`\`

\`create cronjob\` không có cờ cho \`concurrencyPolicy\`, \`suspend\` hay history: sửa YAML. \`LAST SCHEDULE <none>\`: CronJob đang suspend chưa tự chạy lần nào; Job tay không tính là một lần chạy theo lịch. \`date\` in giờ UTC. Đừng tạo thêm Job tay thứ hai từ CronJob: với \`successfulJobsHistoryLimit: 1\`, CronJob xoá \`cleanup-manual\` ngay khi Job tay mới hơn thành công (đo trên lab: Event \`SuccessfulDelete Deleted job cleanup-manual\`, kể cả khi đang suspend), mà verify cần \`cleanup-manual\` còn trên cluster. Lỡ rồi thì xoá Job thừa và tạo lại \`cleanup-manual\` bằng \`--from\`.

Lời giải tự động: \`labs/ckad/sessions/d03/apply.sh\` (\`files/solve.sh\`, manifest ở \`labs/ckad/sessions/d03/files/\`).`,
    exam: {
      patterns: [
        "\"Tạo Job tên X chạy lệnh Y, cần N lần hoàn thành, M Pod song song, thử lại tối đa K lần\" — `k create job X --image=… $do -- sh -c 'Y'`, thêm `completions`, `parallelism`, `backoffLimit`; kiểm `k get job X` (`COMPLETIONS N/N`).",
        "\"Job phải tự xoá sau T giây khi xong\" / \"Job không được chạy quá T giây\" — `ttlSecondsAfterFinished: T` / `activeDeadlineSeconds: T` ở `spec` của Job; đọc `status.conditions` để biết vì sao Failed.",
        "\"Mỗi Pod xử lý một phần theo chỉ số\" — `completionMode: Indexed` và biến `JOB_COMPLETION_INDEX`; log theo nhãn `batch.kubernetes.io/job-completion-index`.",
        "\"Tạo CronJob chạy mỗi …, không cho chạy chồng, giữ lại N lần thành công\" — `k create cronjob X --schedule='…' $do`, thêm `concurrencyPolicy: Forbid`, `successfulJobsHistoryLimit: N`; \"chạy thử ngay một lần\" — `k create job tên --from=cronjob/X`.",
        "\"Chọn loại workload thích hợp cho …\" — mỗi node → DaemonSet; danh tính và ổ đĩa riêng → StatefulSet; chạy xong → Job; theo lịch → CronJob; còn lại → Deployment.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 5 phút, namespace `ckad`: Job `square` (`busybox:1.37`, lệnh `echo một phần trên $(hostname); sleep 3`) cần 4 lần hoàn thành, tối đa 2 Pod cùng lúc, `backoffLimit: 1`, tự xoá 120 giây sau khi xong. Requests `10m`/`16Mi`, limits `50m`/`32Mi`. Kiểm `COMPLETIONS 4/4` và thời điểm bắt đầu của bốn Pod, rồi xoá Job.",
          timeLimitMin: 5,
          solution: "```bash\nk -n ckad create job square --image=busybox:1.37 $do -- sh -c 'echo một phần trên $(hostname); sleep 3' > square.yaml\n# sửa: thêm dưới spec của Job: completions: 4, parallelism: 2, backoffLimit: 1, ttlSecondsAfterFinished: 120; thêm resources\nk apply -f square.yaml && k -n ckad wait --for=condition=complete job/square --timeout=120s\nk -n ckad get job square\n# NAME     STATUS     COMPLETIONS   DURATION   AGE\n# square   Complete   4/4           14s        14s\nk -n ckad get pod -l batch.kubernetes.io/job-name=square -o custom-columns=POD:.metadata.name,START:.status.startTime\n# square-52xf6   2026-11-28T22:31:52Z\n# square-5wd89   2026-11-28T22:31:52Z\n# square-qld79   2026-11-28T22:31:59Z\n# square-shxw8   2026-11-28T22:31:59Z\nk -n ckad delete job square\n```\nHai lượt, mỗi lượt hai Pod: `parallelism` là trần số Pod chạy cùng lúc, `completions` là tổng số lần thành công. Không có `completionMode` nên là NonIndexed: tên Pod ngẫu nhiên, không có `JOB_COMPLETION_INDEX`. Xoá Job là xoá luôn Pod của nó.",
        },
        {
          text: "Trong 6 phút, namespace `ckad`: CronJob `ping-hello` chạy đầu mỗi giờ, không cho hai lần chạy chồng nhau, bỏ lần chạy nếu trễ quá 300 giây, giữ 2 Job thành công và 1 Job lỗi. Container `busybox:1.37` chạy `wget -qO- -T 3 http://hello.ckad.svc.cluster.local:8080/`, `restartPolicy: Never`, `backoffLimit: 1`, resources như drill 1. Chạy thử ngay một lần với tên `ping-now`, đọc log, rồi xoá CronJob.",
          timeLimitMin: 6,
          solution: "```bash\nk -n ckad create cronjob ping-hello --image=busybox:1.37 --schedule='0 * * * *' --restart=Never $do \\\n  -- wget -qO- -T 3 http://hello.ckad.svc.cluster.local:8080/ > ping.yaml\n```\n```yaml\nspec:\n  schedule: \"0 * * * *\"\n  concurrencyPolicy: Forbid\n  startingDeadlineSeconds: 300\n  successfulJobsHistoryLimit: 2\n  failedJobsHistoryLimit: 1\n  jobTemplate:\n    spec:\n      backoffLimit: 1\n      template:\n        spec:\n          restartPolicy: Never\n          containers:\n          - name: ping-hello\n            image: busybox:1.37\n            command: [\"wget\", \"-qO-\", \"-T\", \"3\", \"http://hello.ckad.svc.cluster.local:8080/\"]\n            resources:\n              requests: {cpu: 10m, memory: 16Mi}\n              limits: {cpu: 50m, memory: 32Mi}\n```\n```bash\nk apply -f ping.yaml\nk -n ckad create job ping-now --from=cronjob/ping-hello\nk -n ckad wait --for=condition=complete job/ping-now && k -n ckad logs job/ping-now\n# hello-shop 1.1 uid=10001\nk -n ckad delete cronjob ping-hello\nk -n ckad get job ping-now\n# Error from server (NotFound): jobs.batch \"ping-now\" not found\n```\n`Forbid` bỏ lần mới khi lần trước còn chạy; `Replace` thì xoá lần cũ. Job tạo bằng `--from` có ownerReference tới CronJob, nên xoá CronJob là xoá luôn `ping-now` (đo trên lab). Lệnh gọi Deployment `hello` của d01 qua tên DNS đầy đủ của Service.",
        },
      ],
    },
    tips: [
      "Trong phòng thi, `k create job … $do` và `k create cronjob … $do` cho khung đúng `apiVersion`, `restartPolicy` (Job: `Never`, CronJob: `OnFailure`) và `command`; chỉ cần thêm vài trường. `k explain job.spec | grep -i -A2 dead` hay `k explain cronjob.spec.concurrencyPolicy` xác nhận tên và vị trí trường.",
      "Chờ Job bằng `k wait --for=condition=complete job/X --timeout=…` (hay `condition=failed`) thay vì gõ `get` lặp lại. Đề hỏi \"vì sao Job hỏng\": `k describe job X` (mục Conditions và Events) trước `k logs`.",
      "Đề cho sẵn một CronJob và hỏi \"chạy nó ngay\": `k create job <tên> --from=cronjob/<cronjob>`, không sửa `schedule` hay bỏ `suspend`.",
      "Job cũ chiếm chỗ khi làm lại một câu: `k delete job X` rồi apply; Job không sửa template tại chỗ được. Với câu có TTL, kiểm kết quả ngay khi Job xong, trước khi nó bị dọn.",
    ],
    outcome: {
      md: `Namespace \`ckad\` giờ có đủ các kiểu việc chạy-tới-khi-xong: một Job Indexed chia ba phần cho hai Pod, một Job tự dọn sau 60 giây (và tệp bằng chứng của nó), một Job bị \`activeDeadlineSeconds\` cắt ngang, và một CronJob tạm dừng với một lần chạy tay. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d03
\`\`\`

Verify đọc \`completionMode\`, \`completions\`, \`parallelism\`, \`completedIndexes\` và log của Pod từng chỉ số (lệnh phải in \`phần $JOB_COMPLETION_INDEX\` và log có \`phần <chỉ số>\`; in chữ cố định hay chỉ dựa vào hostname thì đỏ), kiểm \`~/drills/d03/export-once.yaml\` là Job thật: uid khớp nhãn \`controller-uid\`, Complete, TTL 60, uid khớp Event của Job khi Event còn (một giờ), và journal của node có Pod \`export-once-xxxxx\` chạy đúng khoảng thời gian tệp ghi rồi bị xoá khoảng 60 giây sau khi xong. Tệp tự viết cho một lần chạy không có thật, hay Job không TTL được thêm TTL trong tệp rồi xoá tay, đều đỏ; Job xoá tay đúng khoảng 60 giây sau khi xong, hay uid sửa đồng bộ sau khi Event hết hạn, thì verify không phân biệt được (không có audit log). Nó đọc reason của condition \`Failed\` trên chính Job \`slow\` để chấm \`DEADLINE_REASON\` (ghi tay mà không có Job \`slow\` thì đỏ), năm trường của CronJob, ownerReference và annotation \`instantiate: manual\` của \`cleanup-manual\` (Job tạo bằng \`create job --image\` thì đỏ; Job phải còn trên cluster), \`PICK_1..3\`, requests/limits của mọi Pod template, và kiểm lại trạng thái gốc (node, shop, CRD). \`./labs/lab verify ckad d01\` và \`d02\` vẫn đạt sau buổi này.`,
      verifyOutput: "lab: kiểm d03\n  (chờ apiserver và shop, nếu đang khởi động: tối đa ~16 phút)\n  ✓ Job report-indexed: Indexed, completions 3, parallelism 2, Complete 3/3 (completedIndexes 0-2), busybox:1.37 với limits nhỏ\n  ✓ Log của Pod từng chỉ số 0, 1, 2 có 'phần <chỉ số>' (lệnh in phần $JOB_COMPLETION_INDEX)\n  ✓ ~/drills/d03/export-once.yaml: Job export-once thật đã Complete, ttlSecondsAfterFinished 60; bị dọn ~60 giây sau khi xong hoặc còn với TTL\n  ✓ Job slow (activeDeadlineSeconds 20, sleep 60) Failed vì hết hạn, không còn Pod chạy; DEADLINE_REASON khớp reason thật\n  ✓ CronJob ckad-cleanup: */10 * * * *, concurrencyPolicy Replace, suspend, history 1/1, busybox:1.37 với limits nhỏ\n  ✓ Job cleanup-manual còn trên cluster, tạo từ CronJob ckad-cleanup (ownerReference, instantiate=manual), Complete\n  ✓ PICK_1..3 chọn đúng workload; trạng thái gốc còn khoẻ (node 1.37, shop, CRD s39)\n  → 7/7 đạt",
      projectDelta: "Shop có việc nền đúng kiểu: báo cáo chia phần bằng Job Indexed, Job xuất dữ liệu tự dọn, và CronJob dọn dẹp tạm dừng sẵn sàng bật. Buổi d04 cho Pod của shop đọc cấu hình, secret và token từ một projected volume và tự biết tên Pod của mình.",
    },
    review: [
      { q: "Ba yêu cầu: (a) một Pod thu metrics trên mỗi node; (b) xuất báo cáo mỗi đêm 02:00, lần trước chưa xong thì bỏ lần mới; (c) API giỏ hàng không trạng thái, scale theo tải. Workload nào, và trường nào quyết định ở (b)?", a: "(a) DaemonSet: đúng một Pod mỗi node, node mới tự có. (b) CronJob `schedule: \"0 2 * * *\"` với `concurrencyPolicy: Forbid` (Replace thì xoá lần cũ, Allow thì chạy chồng). (c) Deployment (thường kèm HPA): bản sao giống nhau, thay được cho nhau." },
      { q: "Job có `backoffLimit: 6`, `activeDeadlineSeconds: 20`; container treo chờ DB không bao giờ thoát. Job kết thúc thế nào, reason là gì, và nếu container thay vào đó thoát mã 1 ngay lập tức thì sao?", a: "Treo: không lần thử nào thất bại nên `backoffLimit` không đếm; sau 20 giây controller xoá Pod và Job `Failed` với reason `DeadlineExceeded` (trên lab có `FailureTarget` trước, `Failed` khi Pod đã dừng). Thoát 1 ngay: mỗi Pod lỗi là một lần thử, với back-off 10s, 20s, 40s… nên Job thường chạm 20 giây trước khi hết 6 lượt, cũng `DeadlineExceeded`; hạn dài hơn thì là `BackoffLimitExceeded`. `activeDeadlineSeconds` thắng `backoffLimit`." },
      { q: "Indexed và NonIndexed khác gì khi `completions: 3`, `parallelism: 2`? Pod chỉ số 1 lỗi thì chuyện gì xảy ra?", a: "NonIndexed: Job xong khi có 3 Pod thành công bất kỳ; Pod không biết mình làm phần nào (hợp với work queue). Indexed: mỗi Pod có `JOB_COMPLETION_INDEX` 0, 1 hoặc 2, Job xong khi mỗi chỉ số có một Pod thành công (`completedIndexes: 0-2`), app tự chia dữ liệu theo chỉ số như Partitioner của Spring Batch. Pod chỉ số 1 lỗi thì Job tạo Pod mới cho đúng chỉ số 1 (tính vào `backoffLimit`), phần 0 và 2 không chạy lại." },
      { q: "Bạn cần log của một Job có `ttlSecondsAfterFinished: 60` một giờ sau khi nó chạy. Lấy ở đâu?", a: "Không lấy được từ cluster: 60 giây sau khi xong, TTL controller xoá Job và Pod (kèm log của Pod trên node). Muốn giữ thì đưa ra ngoài trước: agent log của node (DaemonSet) gửi log tập trung, hoặc tăng TTL, hoặc như buổi này lưu `get -o yaml`/`logs` ngay khi Job xong. Event của Job cũng chỉ sống khoảng một giờ." },
      { q: "`k create job cleanup-manual --from=cronjob/ckad-cleanup` khác gì `k create job cleanup-manual --image=busybox:1.37 -- sh -c '…'` cùng lệnh?", a: "`--from` chép đúng `jobTemplate` của CronJob (lệnh, resources, restartPolicy), thêm annotation `cronjob.kubernetes.io/instantiate: manual` và ownerReference tới CronJob: xoá CronJob thì Job đi theo, và Job tính vào history của CronJob (Job tay mới hơn đẩy Job tay cũ ra khi history là 1). `--image` tạo một Job độc lập, không liên quan CronJob; verify d03 chấm đỏ." },
    ],
  },
  // ───────────────────────────── d04 ─────────────────────────────
  {
    id: "d04",
    stage: "st-d1",
    title: "Volume tạm (emptyDir Memory, generic ephemeral), projected volume và Downward API",
    durationMin: 80,
    domain: "design",
    competencies: ["de-volumes"],
    requires: ["d03"],
    status: "published",
    pieces: [],
    goals: [
      "Dùng `emptyDir` với `medium: Memory` và `sizeLimit`, thấy nó tính vào memory limit của container, và phân biệt với `emptyDir` trên đĩa bị kubelet evict khi vượt `sizeLimit`.",
      "Gắn một generic ephemeral volume (PVC theo StorageClass mặc định, xoá cùng Pod).",
      "Gộp ConfigMap, Secret, downwardAPI và token ServiceAccount có audience và thời hạn vào một projected volume, rồi kiểm token bằng TokenReview.",
      "Đưa tên, IP và memory limit của Pod vào container bằng Downward API qua biến môi trường.",
    ],
    skills: [
      { skill: "k-emptydir-memory", level: "Viết được không tra" },
      { skill: "k-ephemeral-volume", level: "Làm được có tra docs" },
      { skill: "k-projected-volume", level: "Làm được có tra docs" },
      { skill: "k-downward-api", level: "Viết được không tra" },
    ],
    uses: [],
    foundation: null,
    mindset: `**Ba loại volume tạm, sống theo Pod.** Cả ba tạo khi Pod được xếp lên node và mất khi Pod bị xoá; khác nhau ở chỗ dữ liệu nằm đâu.

| | \`emptyDir\` (đĩa) | \`emptyDir\` \`medium: Memory\` | Generic ephemeral volume |
|---|---|---|---|
| Nằm ở | thư mục trên đĩa của node (\`/var/lib/kubelet/pods/…\`) | tmpfs, tức RAM của node | một PVC do StorageClass cấp (ở lab: local-path) |
| \`sizeLimit\` | kubelet đo định kỳ, vượt thì **evict** cả Pod | là **kích thước tmpfs**: ghi quá thì app nhận \`No space left on device\`, Pod không bị evict | dung lượng của PVC (\`resources.requests.storage\`) |
| Tính vào | ephemeral-storage của node | **memory của container ghi vào nó** (memory limit, OOM) | quota lưu trữ của StorageClass |
| Dùng khi | tệp tạm, chia tệp giữa các container (d02) | cache nhỏ cần nhanh, tệp bí mật không muốn chạm đĩa | cần một ổ "thật" (dung lượng, tính năng của driver) nhưng chỉ sống theo Pod |

**\`emptyDir\` Memory tính vào memory limit của container.** Trang tmpfs được tính cho cgroup của container ghi vào nó. Đo trên lab: \`memory.current\` của container \`hello\` là 35 MB, ghi đầy \`/cache\` 16Mi xong là 52 MB. Giống bộ nhớ off-heap của JVM (direct \`ByteBuffer\`, metaspace, thread stack): \`-Xmx64m\` chỉ chặn heap, còn RSS của tiến trình và tmpfs cùng cộng vào con số mà cgroup so với \`limits.memory\`. Một app có \`-Xmx\` hợp lý vẫn bị \`OOMKilled\` nếu cache tmpfs của nó lớn cỡ memory limit. Quy tắc: \`sizeLimit\` của emptyDir Memory + RSS lúc cao điểm < \`limits.memory\`. Ở buổi này: 16Mi + khoảng 35 MB, dưới xa 192Mi. Không đặt \`sizeLimit\` thì tmpfs lớn bằng memory limit của Pod (hoặc RAM allocatable của node nếu Pod không có limit).

**Generic ephemeral volume** (\`volumes[].ephemeral.volumeClaimTemplate\`): Kubernetes tạo một PVC tên \`<pod>-<volume>\` (ở đây \`hello-info-scratch\`) có ownerReference tới Pod, chờ nó Bound rồi mới chạy Pod; xoá Pod thì garbage collector xoá PVC, và PV bị dọn theo \`reclaimPolicy: Delete\` của StorageClass. Khác PVC bạn tự tạo (d05 sau này): PVC tự tạo sống độc lập, Pod mới gắn lại được dữ liệu cũ. StorageClass local-path có \`WaitForFirstConsumer\`, nên PV chỉ được tạo khi scheduler đã chọn node cho Pod.

**Projected volume gộp nhiều nguồn vào một thư mục.** \`projected.sources\` nhận \`configMap\`, \`secret\`, \`downwardAPI\`, \`serviceAccountToken\` (và \`clusterTrustBundle\`); mỗi khoá thành một tệp dưới cùng \`mountPath\`. Thay vì ba volume và ba mount, app đọc mọi thứ ở \`/etc/shop\`. Hai nguồn không được ghi cùng một tên tệp: khoá của ConfigMap và Secret nên khác nhau, hoặc đổi tên bằng \`items[].path\`. ConfigMap và Secret qua volume (không qua \`subPath\`) được kubelet cập nhật khi nguồn đổi, chậm cỡ một phút; qua biến môi trường thì không bao giờ.

**Token ServiceAccount có thời hạn, gắn với Pod.** Nguồn \`serviceAccountToken\` cho kubelet xin apiserver một token JWT qua TokenRequest:
- \`audience\` là \`aud\` của token: dịch vụ nhận token (ở đây một dịch vụ tên \`shop\`) chỉ chấp nhận token mang đúng audience của nó, nên token này không dùng được để gọi apiserver;
- \`expirationSeconds\` (tối thiểu 600): kubelet tự xin token mới khi token đã sống quá 80% thời hạn hay quá 24 giờ, app chỉ cần đọc lại tệp;
- token **gắn với Pod**: trong payload có tên và uid của Pod; xoá Pod là token hết hiệu lực dù chưa hết hạn.

Kiểu cũ là Secret loại \`kubernetes.io/service-account-token\`: không hết hạn, không gắn Pod, ai đọc được Secret là dùng được mãi. Giống một API key cứng trong \`application.properties\` so với một access token OAuth2 ngắn hạn mà client tự làm mới. Bên nhận kiểm token bằng TokenReview của apiserver (hay bằng khoá công khai ở \`/.well-known/openid-configuration\` của cluster) chứ không tin payload: payload chỉ là base64, ai cũng viết được.

**Downward API: Pod tự biết mình mà không gọi apiserver.** App Spring muốn ghi tên Pod vào log, hay chỉnh pool theo memory limit, không cần client Kubernetes, quyền RBAC hay token để đọc chính Pod của nó:
- qua env: \`fieldRef\` (\`metadata.name\`, \`metadata.namespace\`, \`metadata.uid\`, \`spec.nodeName\`, \`spec.serviceAccountName\`, \`status.podIP\`, \`status.hostIP\`, \`metadata.labels['<khoá>']\`) và \`resourceFieldRef\` (\`limits.memory\`, \`requests.cpu\`…, với \`divisor\` để đổi đơn vị: \`1Mi\` cho ra số MiB);
- qua tệp (volume \`downwardAPI\` hay nguồn \`downwardAPI\` của projected): thêm được \`metadata.labels\` và \`metadata.annotations\` nguyên bộ, và tệp được cập nhật khi nhãn đổi; env thì chỉ đặt một lần lúc container khởi động.

Đọc trong app như mọi biến môi trường (\`@Value("\${POD_NAME}")\`). \`MEM_LIMIT_MI\` có thể dùng để tính kích thước cache bằng một phần memory limit thay vì hằng số.

**Tình huống hỏng của buổi:** Pod nháp \`cache-hog\` ghi 32Mi vào một \`emptyDir\` sizeLimit 16Mi. Thử trước với \`/cache\` của \`hello-info\` (Memory): \`dd\` dừng ở 16Mi với \`No space left on device\`, Pod vẫn chạy. Với \`emptyDir\` trên đĩa thì không có gì chặn phép ghi; kubelet phát hiện vượt \`sizeLimit\` ở lần đo kế tiếp (đo trên lab: 10–56 giây sau) và **evict** cả Pod. Pod bị evict không tự mất: nó nằm lại ở \`Failed\`, đọc \`status.reason\` và \`status.message\` của nó, lưu lại làm bằng chứng rồi xoá.`,
    refs: [
      { label: "CKAD Study Guide, chương 7 (Volumes)", href: "#/docs/ckadbook-07" },
      { label: "Bài lộ trình CKAD: Volumes — emptyDir, hostPath, configMap, secret", href: "#/roadmap/ckad/w7-1" },
      { label: "Bài lộ trình CKAD: Environment variables trong Pod", href: "#/roadmap/ckad/w2-4" },
      { label: "Bài lộ trình CKAD: ServiceAccounts và gắn vào Pod", href: "#/roadmap/ckad/w4-6" },
      { label: "kubernetes.io: Ephemeral Volumes (generic ephemeral volume)", href: "https://kubernetes.io/docs/concepts/storage/ephemeral-volumes/" },
      { label: "kubernetes.io: Volumes — emptyDir (medium Memory, sizeLimit)", href: "https://kubernetes.io/docs/concepts/storage/volumes/#emptydir" },
      { label: "kubernetes.io: Projected Volumes (serviceAccountToken, downwardAPI)", href: "https://kubernetes.io/docs/concepts/storage/projected-volumes/" },
      { label: "kubernetes.io: Downward API (fieldRef, resourceFieldRef)", href: "https://kubernetes.io/docs/concepts/workloads/pods/downward-api/" },
      { label: "kubernetes.io: Local ephemeral storage (kubelet evict khi emptyDir vượt sizeLimit)", href: "https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/#local-ephemeral-storage" },
      { label: "kubernetes.io: TokenReview (authentication.k8s.io/v1)", href: "https://kubernetes.io/docs/reference/kubernetes-api/authentication-resources/token-review-v1/" },
    ],
    stateIn: "Đầu ra d03 (`./labs/lab verify ckad d03` đạt 7/7): namespace `ckad` có Deployment `hello` của d01, d02 và các Job, CronJob của d03. Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d03` (đưa VM về trạng thái gốc `cka s42` rồi áp lại d01–d03, khoảng 7–11 phút: Job `export-once` của d03 chờ TTL 60 giây). Rồi `./labs/lab begin ckad d04`: verify d03 kiểm đầu vào, `setup.sh` tạo `~/ckad/d04` và xoá `~/drills/d04/answers.env` của lần trước. Image `localhost/shop/hello:1.1` của d01 chỉ có trên cka-w1, cka-w2 (`imagePullPolicy: Never`); StorageClass mặc định là `local-path` (từ CKA s23).",
    stateOut: "Pod `hello-info` trong `ckad` (image `hello:1.1`) có env `POD_NAME`, `POD_IP`, `MEM_LIMIT_MI` từ Downward API, projected volume `/etc/shop` (ConfigMap `hello-config`, Secret `hello-secret`, nhãn, token audience `shop` 3600 giây), tmpfs `/cache` 16Mi và PVC ephemeral `hello-info-scratch` 64Mi tại `/scratch`; bằng chứng Pod `cache-hog` bị evict ở `~/drills/d04/cache-hog.yaml`, `EVICT_REASON` trong `~/drills/d04/answers.env`, Pod `cache-hog` đã xoá. Deployment `hello`, Job và CronJob của d03 không đổi.",
    tasks: [
      { id: "t1", text: "Trên Mac: `./labs/lab begin ckad d04` (verify d03 phải đạt 7/7). Trên cka-cp, trong `~/ckad/d04/hello-info.yaml`: ConfigMap `hello-config` (khoá `greeting=xin chào từ hello-info` và `shop.properties` hai dòng `catalog.url=http://catalog.shop.svc.cluster.local:8080`, `cache.dir=/cache`), Secret `hello-secret` (`api-key=ckad-d04-demo-key`), và khung Pod `hello-info`: `k -n ckad run hello-info --image=localhost/shop/hello:1.1 --image-pull-policy=Never --port=8080 --labels=app=hello-info,tier=demo --env=JAVA_TOOL_OPTIONS=-Xmx64m $do`. Requests `50m`/`128Mi`, limits `100m`/`192Mi`. Đừng dùng nhãn `app=hello` (của Deployment `hello`)." },
      { id: "t2", text: "Downward API qua env: thêm `POD_NAME` (`fieldRef` `metadata.name`), `POD_IP` (`fieldRef` `status.podIP`) và `MEM_LIMIT_MI` (`resourceFieldRef` `limits.memory`, `divisor: 1Mi`). Sau khi apply ở t4, kiểm bằng `k -n ckad exec hello-info -- sh -c 'echo $POD_NAME $POD_IP $MEM_LIMIT_MI'` và so với `k -n ckad get pod hello-info -o wide`." },
      { id: "t3", text: "Projected volume `shop-info` gắn ở `/etc/shop` (`readOnly: true`) với bốn nguồn: `configMap` `hello-config`, `secret` `hello-secret`, `downwardAPI` (tệp `labels` từ `metadata.labels`) và `serviceAccountToken` (`audience: shop`, `expirationSeconds: 3600`, `path: token`). Sau khi apply: `ls -la /etc/shop` trong container (vì sao toàn symlink?), đọc `labels`, giải mã phần giữa của token (`cut -d. -f2 | base64 -d`) xem `aud`, `iss`, `exp - iat` và `kubernetes.io.pod`, so `iss` với `k get --raw /.well-known/openid-configuration`, rồi hỏi apiserver bằng một TokenReview (audiences `[shop]`) xem token có được xác thực và gắn với Pod nào." },
      { id: "t4", text: "Hai volume tạm: `cache` là `emptyDir` `medium: Memory`, `sizeLimit: 16Mi`, gắn ở `/cache`; `scratch` là generic ephemeral volume (`ephemeral.volumeClaimTemplate`, `ReadWriteOnce`, `64Mi`, không ghi StorageClass), gắn ở `/scratch`. `k apply -f ~/ckad/d04/hello-info.yaml`, chờ Ready. Xem `/proc/mounts` cho `/cache`, `/scratch`, `/etc/shop`; `k -n ckad get pvc` và ownerReferences của `hello-info-scratch`. Rồi đầy `/cache`: `k -n ckad exec hello-info -- sh -c 'cat /sys/fs/cgroup/memory.current; dd if=/dev/zero of=/cache/fill bs=1M count=32; df -k /cache; cat /sys/fs/cgroup/memory.current; rm /cache/fill'`. Pod có bị evict không, và memory của container đổi thế nào?" },
      { id: "t5", text: "Tình huống hỏng: Pod nháp `cache-hog` (`busybox:1.37`, `restartPolicy: Never`, requests `10m`/`16Mi`, limits `50m`/`32Mi`) chạy `dd if=/dev/zero of=/cache/fill bs=1M count=32; ls -l /cache; sleep 3600` trên một `emptyDir` **trên đĩa** (không `medium`) `sizeLimit: 16Mi`. Apply, theo dõi `k -n ckad get pod cache-hog -w` tới khi Pod dừng (thường dưới một phút). Cột STATUS in gì, còn `k describe` (`Status`, `Reason`, `Message`) và Event nói gì? Lưu `k -n ckad get pod cache-hog -o yaml > ~/drills/d04/cache-hog.yaml`, ghi `EVICT_REASON=<status.reason của Pod>` vào `~/drills/d04/answers.env`, rồi xoá Pod." },
      { id: "t6", text: "Trên Mac: `./labs/lab verify ckad d04` phải đạt 7/7." },
    ],
    hints: [
      "`fieldRef` và `resourceFieldRef` nằm trong `env[].valueFrom`, không phải `value`. Ghi cứng `value: hello-info` thì giá trị trùng nhưng verify đỏ: tên Pod đổi (Deployment, StatefulSet) là sai. `resourceFieldRef` của env tự hiểu là container hiện tại; trong volume `downwardAPI` thì phải ghi `containerName`.",
      "Spec của Pod gần như bất biến: sửa volume, env hay mount của một Pod đang chạy thì `k apply` báo `Forbidden: pod updates may not change fields…`. Xoá rồi tạo lại: `k -n ckad delete pod hello-info` (chờ lệnh trả về; nó chờ Pod biến mất) rồi `k apply -f`. Apply trong lúc Pod còn `Terminating` thì apply sửa chính Pod đang bị xoá và cuối cùng không còn Pod nào (đo trên lab).",
      "`serviceAccountToken` cần `path`; `expirationSeconds` tối thiểu 600. `audience` là một chuỗi (không phải danh sách), còn trong JWT `aud` là danh sách `[\"shop\"]`.",
      "`base64 -d` báo `invalid input` ở cuối vì JWT bỏ dấu `=` đệm: phần JSON in trước lỗi vẫn đúng. TokenReview cần token nguyên văn, không có xuống dòng.",
      "Cột STATUS của `k get pod` với Pod bị evict in `ContainerStatusUnknown`, không phải lý do. Lý do ở `k describe pod` (`Reason:`) hay `-o jsonpath='{.status.reason}'`; đó là giá trị của `EVICT_REASON`.",
      "Thử `cache-hog` với `medium: Memory` thì Pod không bao giờ bị evict: tmpfs có kích thước đúng bằng `sizeLimit`, `dd` dừng với `No space left on device` và Pod cứ `Running` (đo trên lab, hơn 3 phút). Tình huống hỏng cần `emptyDir` trên đĩa.",
    ],
    solution: `Output là của máy soạn bài (2026-11-29, Kubernetes 1.37.2, chuỗi \`restore ckad d02\` → d03 → \`begin ckad d04\`); IP, uid và thời gian của bạn sẽ khác. Mọi lệnh chạy trên cka-cp, trong \`~/ckad/d04\`.

**1. ConfigMap, Secret và khung Pod**

\`\`\`bash
k -n ckad create configmap hello-config --from-literal=greeting='xin chào từ hello-info' \\
  --from-literal=shop.properties="$(printf 'catalog.url=http://catalog.shop.svc.cluster.local:8080\\ncache.dir=/cache\\n')" $do > hello-info.yaml
echo --- >> hello-info.yaml
k -n ckad create secret generic hello-secret --from-literal=api-key=ckad-d04-demo-key $do >> hello-info.yaml
echo --- >> hello-info.yaml
k -n ckad run hello-info --image=localhost/shop/hello:1.1 --image-pull-policy=Never --port=8080 \\
  --labels=app=hello-info,tier=demo --env=JAVA_TOOL_OPTIONS=-Xmx64m $do >> hello-info.yaml
\`\`\`

Đừng dùng nhãn \`app=hello\`: đó là selector của Deployment \`hello\` (d01, d02), Pod trần mang nhãn đó sẽ bị Service \`hello\` và verify d02 đếm nhầm.

**2. Phần \`spec\` của Pod**

\`\`\`yaml
spec:
  containers:
  - name: hello-info
    image: localhost/shop/hello:1.1
    imagePullPolicy: Never
    ports:
    - containerPort: 8080
    env:
    - name: JAVA_TOOL_OPTIONS
      value: -Xmx64m
    - name: POD_NAME
      valueFrom:
        fieldRef: {fieldPath: metadata.name}
    - name: POD_IP
      valueFrom:
        fieldRef: {fieldPath: status.podIP}
    - name: MEM_LIMIT_MI
      valueFrom:
        resourceFieldRef: {containerName: hello-info, resource: limits.memory, divisor: 1Mi}
    volumeMounts:
    - {name: shop-info, mountPath: /etc/shop, readOnly: true}
    - {name: cache, mountPath: /cache}
    - {name: scratch, mountPath: /scratch}
    resources:
      requests: {cpu: 50m, memory: 128Mi}
      limits: {cpu: 100m, memory: 192Mi}
  volumes:
  - name: shop-info
    projected:
      sources:
      - configMap: {name: hello-config}
      - secret: {name: hello-secret}
      - downwardAPI:
          items:
          - path: labels
            fieldRef: {fieldPath: metadata.labels}
      - serviceAccountToken:
          audience: shop
          expirationSeconds: 3600
          path: token
  - name: cache
    emptyDir: {medium: Memory, sizeLimit: 16Mi}
  - name: scratch
    ephemeral:
      volumeClaimTemplate:
        spec:
          accessModes: ["ReadWriteOnce"]
          resources:
            requests: {storage: 64Mi}
\`\`\`

\`containerName\` của \`resourceFieldRef\` phải là tên container thật (\`k run\` đặt tên container bằng tên Pod: \`hello-info\`). Bản trong \`labs/ckad/sessions/d04/files/hello-info.yaml\` đặt tên container là \`hello\`; verify không chấm tên container. \`volumeClaimTemplate\` không có \`storageClassName\` nên PVC dùng StorageClass mặc định.

**3. Pod biết mình là ai**

\`\`\`bash
k apply -f hello-info.yaml && k -n ckad wait --for=condition=Ready pod/hello-info --timeout=180s
k -n ckad get pod hello-info -o wide
# NAME         READY   STATUS    RESTARTS   AGE   IP              NODE     NOMINATED NODE   READINESS GATES
# hello-info   1/1     Running   0          16s   10.244.62.173   cka-w2   <none>           <none>
k -n ckad exec hello-info -- sh -c 'echo POD_NAME=$POD_NAME POD_IP=$POD_IP MEM_LIMIT_MI=$MEM_LIMIT_MI'
# POD_NAME=hello-info POD_IP=10.244.62.173 MEM_LIMIT_MI=192
k -n ckad exec hello-info -- ls -la /etc/shop
# lrwxrwxrwx 1 root root   32 Nov 28 22:27 ..data -> ..2026_11_28_22_27_55.2889606496
# lrwxrwxrwx 1 root root   14 Nov 28 22:27 api-key -> ..data/api-key
# lrwxrwxrwx 1 root root   15 Nov 28 22:27 greeting -> ..data/greeting
# lrwxrwxrwx 1 root root   13 Nov 28 22:27 labels -> ..data/labels
# lrwxrwxrwx 1 root root   22 Nov 28 22:27 shop.properties -> ..data/shop.properties
# lrwxrwxrwx 1 root root   12 Nov 28 22:27 token -> ..data/token
k -n ckad exec hello-info -- cat /etc/shop/labels
# app="hello-info"
# tier="demo"
\`\`\`

Mỗi tệp là symlink vào thư mục \`..data\`: kubelet cập nhật nguồn bằng cách viết một thư mục mới rồi đổi symlink \`..data\` một lần (nguyên tử), nên app không bao giờ đọc nửa cũ nửa mới. Sau khi VM khởi động lại, \`POD_IP\` là IP mới của Pod: env được tính lại khi container được tạo lại.

**4. Token: đọc payload, hỏi apiserver**

\`\`\`bash
k -n ckad exec hello-info -- cat /etc/shop/token | cut -d. -f2 | base64 -d 2>/dev/null; echo
# {"aud":["shop"],"exp":1795908476,"iat":1795904876,"iss":"https://kubernetes.default.svc.cluster.local",
#  "kubernetes.io":{"namespace":"ckad","node":{"name":"cka-w2",…},"pod":{"name":"hello-info","uid":"44b7bbd3-…"},
#  "serviceaccount":{"name":"default",…}},"sub":"system:serviceaccount:ckad:default",…}
k get --raw /.well-known/openid-configuration | python3 -m json.tool | grep issuer
#     "issuer": "https://kubernetes.default.svc.cluster.local",
cat > /tmp/tr.yaml <<EOF
apiVersion: authentication.k8s.io/v1
kind: TokenReview
spec:
  audiences: ["shop"]
  token: $(k -n ckad exec hello-info -- cat /etc/shop/token)
EOF
k create -f /tmp/tr.yaml -o jsonpath='{.status.authenticated} {.status.user.username} {.status.user.extra.authentication\\.kubernetes\\.io/pod-name}{"\\n"}'
# true system:serviceaccount:ckad:default ["hello-info"]
\`\`\`

\`exp - iat = 3600\`. \`base64 -d\` có thể than "invalid input" vì JWT bỏ dấu \`=\` đệm; phần in ra vẫn đọc được. Payload ai cũng viết được: thứ chứng minh token do cluster cấp là chữ ký, và TokenReview là cách hỏi apiserver kiểm chữ ký đó. Đo trên lab: một JWT tự viết (đúng \`aud\`, \`iss\`, chữ ký giả) bị TokenReview trả \`authenticated: false\` (\`invalid bearer token\`); một token thật tạo bằng \`k create token default --audience shop\` để trong ConfigMap thì được xác thực nhưng không gắn Pod nào (không có \`pod-name\` trong \`extra\`).

**5. Cache trong RAM và vùng nháp trên đĩa**

\`\`\`bash
k -n ckad exec hello-info -- sh -c 'grep -E " /(cache|scratch|etc/shop) " /proc/mounts'
# tmpfs /cache tmpfs rw,relatime,size=16384k,inode64,noswap 0 0
# /dev/sda1 /scratch ext4 rw,relatime,discard,errors=remount-ro,commit=30 0 0
# tmpfs /etc/shop tmpfs ro,relatime,size=196608k,inode64,noswap 0 0
k -n ckad get pvc
# NAME                 STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   ...
# hello-info-scratch   Bound    pvc-a88044de-75ff-482d-bd14-52c1e521f0cc   64Mi       RWO            local-path     ...
k -n ckad get pvc hello-info-scratch -o jsonpath='{.metadata.ownerReferences[0].kind}/{.metadata.ownerReferences[0].name} controller={.metadata.ownerReferences[0].controller}{"\\n"}'
# Pod/hello-info controller=true
k -n ckad exec hello-info -- sh -c 'cat /sys/fs/cgroup/memory.current; dd if=/dev/zero of=/cache/fill bs=1M count=32; df -k /cache; cat /sys/fs/cgroup/memory.current; rm /cache/fill'
# 35233792
# dd: error writing '/cache/fill': No space left on device
# tmpfs              16384 16384         0 100% /cache
# 52183040
\`\`\`

\`/cache\` là tmpfs đúng 16Mi; \`/scratch\` là thư mục local-path trên ext4 của node (dung lượng 64Mi chỉ là con số của PVC, local-path không chặn); \`/etc/shop\` cũng là tmpfs (projected volume, kích thước bằng memory limit 192Mi). Ghi đầy \`/cache\` làm \`memory.current\` của container tăng 16 MB: tmpfs tính vào memory limit. Pod vẫn \`Running\`, không bị evict.

**6. Tình huống hỏng: \`cache-hog\` bị evict**

\`\`\`bash
cat > cache-hog.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: cache-hog
  namespace: ckad
spec:
  restartPolicy: Never
  containers:
  - name: hog
    image: busybox:1.37
    command: ["sh", "-c", "dd if=/dev/zero of=/cache/fill bs=1M count=32; ls -l /cache; sleep 3600"]
    volumeMounts:
    - {name: cache, mountPath: /cache}
    resources:
      requests: {cpu: 10m, memory: 16Mi}
      limits: {cpu: 50m, memory: 32Mi}
  volumes:
  - name: cache
    emptyDir: {sizeLimit: 16Mi}
EOF
k apply -f cache-hog.yaml
k -n ckad get pod cache-hog -w
# cache-hog   1/1   Running                  0     6s
# cache-hog   0/1   ContainerStatusUnknown   1     16s
k -n ckad describe pod cache-hog | grep -E '^(Status|Reason|Message):'
# Status:           Failed
# Reason:           Evicted
# Message:          Usage of EmptyDir volume "cache" exceeds the limit "16Mi".
k -n ckad get events --field-selector involvedObject.name=cache-hog -o custom-columns=REASON:.reason,MESSAGE:.message | tail -2
# Evicted     Usage of EmptyDir volume "cache" exceeds the limit "16Mi".
# Killing     Stopping container hog
k -n ckad get pod cache-hog -o yaml > ~/drills/d04/cache-hog.yaml
echo EVICT_REASON=Evicted > ~/drills/d04/answers.env
k -n ckad delete pod cache-hog
\`\`\`

Cột STATUS của \`k get pod\` in \`ContainerStatusUnknown\` (container bị kill cùng sandbox, kubelet không còn đọc được trạng thái của nó), không phải lý do Pod hỏng: lý do nằm ở \`status.reason\` (\`Reason:\` của \`describe\`) và Event. Kubelet đo dung lượng \`emptyDir\` theo chu kỳ, nên thời điểm evict dao động: 10–56 giây sau khi Pod chạy trong các lần đo trên lab. Evict vì \`emptyDir\` không có grace period: Pod dừng ngay dù \`sh\` bỏ qua SIGTERM. Pod bị evict nằm lại ở \`Failed\` tới khi bạn xoá: lưu YAML trước. Verify kiểm tệp bằng journal của node (containerd mở sandbox cho đúng uid trong tệp, rồi kubelet ghi \`Eviction manager: pod is evicted successfully\`), nên tệp sửa uid hay YAML của một Pod khác đổi tên đều đỏ (đo trên lab); nó cũng chấm spec trong tệp: \`sizeLimit\` 16Mi, \`dd\` ghi đúng 32Mi (\`bs\` × \`count\`), container busybox với requests/limits ≤ 50m/64Mi.

Lời giải tự động: \`labs/ckad/sessions/d04/apply.sh\` (\`files/solve.sh\`, manifest ở \`labs/ckad/sessions/d04/files/\`).`,
    exam: {
      patterns: [
        "\"Thêm biến môi trường MY_POD_NAME, MY_NODE chứa tên Pod và tên node\" — `env[].valueFrom.fieldRef.fieldPath: metadata.name` / `spec.nodeName`; memory limit theo MiB — `resourceFieldRef` `limits.memory`, `divisor: 1Mi`.",
        "\"Mount ConfigMap X và Secret Y vào cùng một thư mục /etc/app\" — một `projected` volume với hai `sources`, không phải hai volume cùng `mountPath` (hai mount cùng đường dẫn thì apiserver từ chối).",
        "\"Pod cần token ServiceAccount cho audience Z, hết hạn sau 1 giờ, ở /var/run/z/token\" — nguồn `serviceAccountToken` `audience: Z`, `expirationSeconds: 3600`, `path: token` trong projected volume gắn ở `/var/run/z`.",
        "\"Dùng thư mục tạm trong RAM, tối đa 64Mi\" — `emptyDir: {medium: Memory, sizeLimit: 64Mi}`; kiểm `df -k`/`/proc/mounts` thấy tmpfs. \"Pod bị evict, tìm lý do\" — `k describe pod` (`Reason`, `Message`), `k get events`.",
        "\"Cần một volume 1Gi theo StorageClass S, xoá cùng Pod\" — `ephemeral.volumeClaimTemplate` với `storageClassName: S`; PVC tên `<pod>-<volume>`.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 5 phút, namespace `ckad`: Pod `whoami` (`busybox:1.37`, `restartPolicy: Never`) in một dòng `node=<tên node> ns=<namespace> cpu=<CPU request tính theo millicore>m` rồi thoát, lấy cả ba từ Downward API qua env `NODE_NAME`, `POD_NS`, `CPU_REQ_M`. Requests `10m`/`16Mi`, limits `50m`/`32Mi`. Đọc log rồi xoá Pod.",
          timeLimitMin: 5,
          solution: "```yaml\napiVersion: v1\nkind: Pod\nmetadata:\n  name: whoami\n  namespace: ckad\nspec:\n  restartPolicy: Never\n  containers:\n  - name: who\n    image: busybox:1.37\n    command: [\"sh\", \"-c\", \"echo node=$NODE_NAME ns=$POD_NS cpu=${CPU_REQ_M}m\"]\n    env:\n    - name: NODE_NAME\n      valueFrom: {fieldRef: {fieldPath: spec.nodeName}}\n    - name: POD_NS\n      valueFrom: {fieldRef: {fieldPath: metadata.namespace}}\n    - name: CPU_REQ_M\n      valueFrom: {resourceFieldRef: {resource: requests.cpu, divisor: 1m}}\n    resources:\n      requests: {cpu: 10m, memory: 16Mi}\n      limits: {cpu: 50m, memory: 32Mi}\n```\n```bash\nk apply -f whoami.yaml\nk -n ckad logs whoami          # chờ Pod Completed\n# node=cka-w2 ns=ckad cpu=10m\nk -n ckad delete pod whoami\n```\nBiến trong `command` được `sh` của container thay, vì env đã có sẵn khi container chạy. `divisor: 1m` cho số millicore (`10`); không có divisor thì CPU làm tròn lên số core (`1`).",
        },
        {
          text: "Trong 6 phút, namespace `ckad`: tạo ConfigMap `drill-cm` (`mode=demo`) và Pod `ann` (`busybox:1.37`, `sleep 3600`) có annotation `owner=team-a`. Một projected volume gắn ở `/etc/pod` gồm ConfigMap `drill-cm`, tệp `annotations` (mọi annotation của Pod) và tệp `cpu-limit` (CPU limit tính theo millicore); thêm `emptyDir` trong RAM tối đa `8Mi` ở `/tmp/fast`. Resources như drill 1. Đọc ba tệp, `df -k /tmp/fast`, rồi xoá Pod và ConfigMap.",
          timeLimitMin: 6,
          solution: "```yaml\napiVersion: v1\nkind: Pod\nmetadata:\n  name: ann\n  namespace: ckad\n  annotations:\n    owner: team-a\nspec:\n  containers:\n  - name: app\n    image: busybox:1.37\n    command: [\"sleep\", \"3600\"]\n    volumeMounts:\n    - {name: podinfo, mountPath: /etc/pod}\n    - {name: fast, mountPath: /tmp/fast}\n    resources:\n      requests: {cpu: 10m, memory: 16Mi}\n      limits: {cpu: 50m, memory: 32Mi}\n  volumes:\n  - name: podinfo\n    projected:\n      sources:\n      - configMap:\n          name: drill-cm\n      - downwardAPI:\n          items:\n          - path: annotations\n            fieldRef: {fieldPath: metadata.annotations}\n          - path: cpu-limit\n            resourceFieldRef: {containerName: app, resource: limits.cpu, divisor: 1m}\n  - name: fast\n    emptyDir: {medium: Memory, sizeLimit: 8Mi}\n```\n```bash\nk -n ckad create configmap drill-cm --from-literal=mode=demo\nk apply -f ann.yaml && k -n ckad wait --for=condition=Ready pod/ann\nk -n ckad exec ann -- sh -c 'cat /etc/pod/annotations; echo; cat /etc/pod/cpu-limit; echo; cat /etc/pod/mode; echo; df -k /tmp/fast'\n# cni.projectcalico.org/podIP=\"10.244.62.149/32\"\n# kubectl.kubernetes.io/last-applied-configuration=\"{…}\"\n# owner=\"team-a\"\n# …\n# 50\n# demo\n# tmpfs                     8192         0      8192   0% /tmp/fast\nk -n ckad delete pod ann && k -n ckad delete configmap drill-cm\n```\nTệp `annotations` có cả annotation do hệ thống thêm (Calico ghi IP, `kubectl apply` ghi `last-applied-configuration`), không chỉ `owner`. Trong volume, `resourceFieldRef` bắt buộc có `containerName`.",
        },
      ],
    },
    tips: [
      "Không nhớ cú pháp: `k explain pod.spec.volumes.projected.sources.serviceAccountToken`, `k explain pod.spec.volumes.ephemeral.volumeClaimTemplate.spec`, `k explain pod.spec.containers.env.valueFrom.resourceFieldRef`. Trang kubernetes.io \"Projected Volumes\" và \"Downward API\" có YAML mẫu chép được.",
      "Kiểm nhanh trong container: `env | grep POD_`, `cat /proc/mounts | grep -E ' /(cache|data) '` (tmpfs hay ext4), `ls -la <mountPath>` (projected volume là các symlink vào `..data`).",
      "Sửa một Pod trần trong đề: `k get pod p -o yaml > p.yaml`, sửa, `k replace --force -f p.yaml` (xoá rồi tạo lại, chờ Pod cũ mất). Pod có generic ephemeral volume thì PVC cũ cũng bị xoá theo: dữ liệu trong đó mất.",
      "Đề nói \"evicted\": `k get pod -A | grep -v Running` có thể chỉ thấy `ContainerStatusUnknown`/`Error`; `k get pod p -o jsonpath='{.status.reason}{\"\\n\"}{.status.message}'` cho lý do thật. Pod Failed không tự mất: đề bảo dọn thì `k delete pod`.",
    ],
    outcome: {
      md: `Pod \`hello-info\` của shop tự biết tên, IP và memory limit của nó, đọc cấu hình, secret, nhãn và một token có hạn từ một thư mục \`/etc/shop\`, có cache trong RAM và vùng nháp trên đĩa sống theo Pod; bạn đã thấy kubelet evict một Pod để \`emptyDir\` trên đĩa vượt \`sizeLimit\`. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d04
\`\`\`

Verify đọc nguồn của từng biến env (\`fieldRef\`/\`resourceFieldRef\`; ghi cứng \`value:\` thì đỏ) và so giá trị trong container với tên, IP, limit thật; đọc bốn nguồn của projected volume và so nội dung từng tệp với ConfigMap, Secret, nhãn; giải mã token (\`aud\`, \`iss\`, \`exp - iat\`) rồi gửi TokenReview: token tự viết bị apiserver từ chối, token \`k create token\` không gắn Pod này, cả hai đều đỏ. Nó kiểm \`/cache\` là tmpfs 16Mi trong \`/proc/mounts\` (\`emptyDir\` trên đĩa thì đỏ), PVC \`hello-info-scratch\` Bound theo StorageClass mặc định và thuộc Pod, kiểm \`~/drills/d04/cache-hog.yaml\`: spec đúng đề (\`sizeLimit\` 16Mi, \`dd\` ghi 32Mi, busybox với limits nhỏ) và journal của node (sandbox của đúng uid trong tệp, rồi dòng evict của kubelet: tệp sửa uid hay YAML của Pod khác đổi tên đều đỏ, đo trên lab), \`EVICT_REASON\`, không còn Pod Failed, và trạng thái gốc (node, shop, CRD). \`./labs/lab verify ckad d01\`, \`d02\`, \`d03\` vẫn đạt sau buổi này.`,
      verifyOutput: "lab: kiểm d04\n  (chờ apiserver, shop và Pod hello-info, nếu đang khởi động: tối đa ~20 phút)\n  ✓ Downward API: POD_NAME, POD_IP (fieldRef), MEM_LIMIT_MI (resourceFieldRef, divisor 1Mi) bằng tên, IP và limit thật của hello-info\n  ✓ Projected volume /etc/shop: ConfigMap hello-config, Secret hello-secret, downwardAPI labels, serviceAccountToken (shop, 3600 giây)\n  ✓ Token trong /etc/shop: aud [shop], iss của cluster, TokenReview xác nhận cluster cấp cho chính Pod hello-info\n  ✓ emptyDir cache medium Memory, sizeLimit 16Mi: /cache là tmpfs 16Mi\n  ✓ Generic ephemeral volume scratch: PVC hello-info-scratch 64Mi Bound, StorageClass mặc định, thuộc Pod hello-info\n  ✓ ~/drills/d04/cache-hog.yaml: Pod cache-hog thật (emptyDir sizeLimit 16Mi, ghi 32Mi) bị evict; EVICT_REASON khớp; Pod đã xoá\n  ✓ Pod hello-info Ready (image :1.1, Never, limits ≤ 100m/192Mi, -Xmx64m), không còn Pod Failed; trạng thái gốc còn khoẻ\n  → 7/7 đạt",
      projectDelta: "Hết chặng d1: shop có image tự build (d01), Pod nhiều container (d02), việc nền bằng Job và CronJob (d03), và Pod đọc cấu hình, secret, token, thông tin của chính nó qua volume (d04). Chặng d2 chuyển sang triển khai: rolling update, Helm, Kustomize.",
    },
    review: [
      { q: "Container có `limits.memory: 192Mi`, JVM `-Xmx64m` (RSS khoảng 35 MB) và một `emptyDir` `medium: Memory` không có `sizeLimit`. App ghi 200Mi vào cache đó. Chuyện gì xảy ra, và sửa thế nào?", a: "Không có `sizeLimit` thì tmpfs lớn bằng memory limit của Pod (192Mi), và trang tmpfs tính vào memory của container ghi nó: RSS + cache chạm 192Mi thì container bị `OOMKilled` (tmpfs không swap được). Sửa: đặt `sizeLimit` sao cho `sizeLimit` + RSS lúc cao điểm < limit (app nhận `No space left on device` thay vì bị kill), hoặc tăng limit, hoặc dùng `emptyDir` trên đĩa." },
      { q: "Cùng phép ghi 32Mi vào `emptyDir` `sizeLimit: 16Mi`: với `medium: Memory` và trên đĩa, kết quả khác nhau thế nào? Vì sao?", a: "Memory: kubelet mount tmpfs với `size=16Mi`, kernel chặn ghi ở 16Mi (`No space left on device`), Pod vẫn chạy, không bao giờ vượt nên không bị evict. Đĩa: không gì chặn phép ghi; kubelet đo dung lượng theo chu kỳ, thấy vượt thì evict cả Pod (`Failed`, reason `Evicted`, message `Usage of EmptyDir volume \"cache\" exceeds the limit \"16Mi\"`), Pod nằm lại tới khi bị xoá." },
      { q: "Vì sao token từ nguồn `serviceAccountToken` (audience `shop`, 3600 giây) an toàn hơn Secret loại `kubernetes.io/service-account-token`? Dịch vụ `shop` kiểm token thế nào?", a: "Token projected có hạn (kubelet tự làm mới trước khi hết), mang audience riêng (không dùng được để gọi apiserver hay dịch vụ khác) và gắn với Pod (xoá Pod là hết hiệu lực). Secret token cũ không hết hạn, không audience riêng, ai đọc được Secret là dùng mãi. Dịch vụ nhận gửi TokenReview với `audiences: [shop]` (hoặc kiểm chữ ký bằng khoá công khai từ `/.well-known/openid-configuration`): `authenticated: true`, user và `extra` cho biết ServiceAccount và Pod. Đọc payload base64 không phải là kiểm." },
      { q: "App cần tên Pod và namespace để ghi log, và CPU request để chọn số thread. Có cần quyền RBAC đọc Pod không? Viết các nguồn Downward API.", a: "Không: Downward API do kubelet điền, app không gọi apiserver. Env: `fieldRef.fieldPath: metadata.name`, `metadata.namespace`; `resourceFieldRef: {resource: requests.cpu, divisor: 1m}` cho số millicore. Muốn nhãn hay annotation nguyên bộ (và cập nhật khi đổi) thì dùng tệp qua volume `downwardAPI`/projected; env chỉ đặt một lần lúc container khởi động." },
      { q: "Generic ephemeral volume khác gì một PVC bạn tự tạo rồi tham chiếu bằng `persistentVolumeClaim.claimName`?", a: "Ephemeral: PVC `<pod>-<volume>` được tạo cùng Pod từ `volumeClaimTemplate`, có ownerReference controller tới Pod, nên xoá Pod là xoá PVC (và PV theo `reclaimPolicy: Delete`): dữ liệu chỉ sống theo Pod, như `emptyDir` nhưng dùng được StorageClass và dung lượng thật. PVC tự tạo sống độc lập với Pod: Pod mới gắn lại được dữ liệu cũ." },
    ],
  },
];
