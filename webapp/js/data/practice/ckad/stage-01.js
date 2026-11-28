// Chặng d1 — Build và thiết kế ứng dụng. d01 đầy đủ (lab ở labs/ckad/sessions/d01/); d02–d04 còn là buổi khung.
import { skeleton } from "./skeleton.js";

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
  skeleton({
    id: "d02", stage: "st-d1", domain: "design", competencies: ["de-multi"], requires: "d01", pieces: ["sidecar"],
    title: "Multi-container Pod: init, sidecar native, adapter, ambassador",
    goals: [
      "Viết initContainer chờ một phụ thuộc và sidecar native (`restartPolicy: Always` trong initContainers).",
      "Chia dữ liệu giữa các container bằng `emptyDir` và phân biệt adapter với ambassador.",
      "Chọn đúng mẫu cho một đề bài và đọc log từng container trong Pod.",
    ],
    skills: [["k-init-container", "v"], ["k-sidecar-native", "v"], ["k-shared-emptydir", "v"], ["k-adapter-ambassador", "e"]],
    docs: [["CKAD Study Guide, chương 8 (Multi-container Pods)", "08"]],
    stateIn: "Đầu ra d01: image shop tự build chạy trên cluster.",
    stateOut: "Pod gateway có sidecar ghi log chạy cùng container chính.",
  }),
  skeleton({
    id: "d03", stage: "st-d1", domain: "design", competencies: ["de-workload"], requires: "d02",
    title: "Chọn đúng workload; Job nâng cao và CronJob",
    goals: [
      "Chọn đúng giữa Deployment, StatefulSet, DaemonSet, Job và CronJob cho một mô tả bài toán.",
      "Cấu hình Job với completions, parallelism, Indexed, backoffLimit, activeDeadlineSeconds và ttlSecondsAfterFinished.",
      "Đặt concurrencyPolicy, suspend và history cho CronJob rồi chạy thử một lần bằng `create job --from`.",
    ],
    skills: [["k-pick-workload", "e"], ["k-job-completions", "v"], ["k-job-indexed", "d"], ["k-job-deadline-ttl", "v"], ["k-cronjob-policy", "v"]],
    docs: [["CKAD Study Guide, chương 6 (Jobs và CronJobs)", "06"]],
    stateIn: "Đầu ra d02.",
    stateOut: "Một Job và một CronJob của shop (dọn dữ liệu) chạy đúng cấu hình.",
  }),
  skeleton({
    id: "d04", stage: "st-d1", domain: "design", competencies: ["de-volumes"], requires: "d03",
    title: "Volume tạm và projected, Downward API",
    goals: [
      "Dùng emptyDir với `medium: Memory` và `sizeLimit`, và generic ephemeral volume.",
      "Gộp ConfigMap, Secret, downwardAPI và token vào một projected volume.",
      "Đưa thông tin Pod vào container bằng Downward API qua biến môi trường.",
    ],
    skills: [["k-emptydir-memory", "v"], ["k-ephemeral-volume", "d"], ["k-projected-volume", "d"], ["k-downward-api", "v"]],
    docs: [["CKAD Study Guide, chương 7 (Volumes)", "07"]],
    stateIn: "Đầu ra d03.",
    stateOut: "Pod của shop đọc cấu hình từ projected volume và biết tên Pod của chính nó.",
  }),
];
