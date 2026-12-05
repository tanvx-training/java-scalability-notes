// Chặng d4 — Môi trường, cấu hình và bảo mật. d09–d12 đầy đủ.

export const sessions = [
  // ───────────────────────────── d09 ─────────────────────────────
  {
    id: "d09",
    stage: "st-d4",
    title: "SecurityContext, capabilities và Pod Security Admission",
    durationMin: 80,
    domain: "environment",
    competencies: ["en-security", "en-authz"],
    requires: ["d08"],
    status: "published",
    pieces: ["hardened"],
    goals: [
      "Đặt runAsUser, runAsGroup, runAsNonRoot, fsGroup và seccompProfile ở cấp Pod; readOnlyRootFilesystem, allowPrivilegeEscalation và capabilities ở cấp container, cho cả init container và sidecar.",
      "Bỏ hết capabilities rồi thêm đúng một cái (NET_RAW) và kiểm bằng `/proc/1/status` cùng một thao tác thật (ping).",
      "Đọc lỗi từ chối của Pod Security Admission, sửa manifest cho qua mức restricted, và đếm Pod của một namespace sẽ vi phạm trước khi bật enforce.",
    ],
    skills: [
      { skill: "k-securitycontext-pod", level: "Viết được không tra" },
      { skill: "k-securitycontext-container", level: "Viết được không tra" },
      { skill: "k-capabilities", level: "Viết được không tra" },
      { skill: "k-psa-labels", level: "Làm được có tra docs" },
    ],
    uses: [],
    foundation: null,
    mindset: `CKA s22 đã dùng \`readOnlyRootFilesystem\` và \`emptyDir\` cho \`/tmp\` của Spring Boot. Buổi này làm phần CKAD: securityContext đủ hai cấp trên chính \`deploy/hello\`, capabilities, và Pod Security Admission (PSA) góc người viết manifest.

**SecurityContext là quyền của tiến trình, do kernel thực thi.** Giống \`java -Djava.security.manager\` ngày trước, nhưng ở dưới JVM: kubelet và container runtime đặt uid/gid, capabilities, seccomp, mount rootfs chỉ đọc trước khi tiến trình đầu tiên chạy; app không tắt được. Hai cấp: \`spec.securityContext\` (cấp Pod) áp cho mọi container, kể cả init container và sidecar native; \`containers[].securityContext\` (cấp container) ghi đè cấp Pod ở các trường cả hai cùng có (\`runAsUser\`, \`runAsGroup\`, \`runAsNonRoot\`, \`seccompProfile\`…). Có trường chỉ ở một cấp: \`fsGroup\` chỉ có ở cấp Pod (nó đổi group của volume, mà volume thuộc Pod); \`readOnlyRootFilesystem\`, \`allowPrivilegeEscalation\`, \`capabilities\`, \`privileged\` chỉ có ở cấp container. \`k explain pod.spec.securityContext\` và \`k explain pod.spec.containers.securityContext\` liệt kê đúng hai danh sách đó.

**Đo trên hello trước và sau khi siết.** Image đã có \`USER 10001\` từ d01, nên trước buổi \`id\` trong container \`hello\` cho \`uid=10001 gid=0(root) groups=0(root)\` (group vẫn là root), còn sidecar \`log-shipper\` (busybox) chạy \`uid=0(root)\`. \`touch /x\` trong \`hello\` thất bại vì \`Permission denied\` (\`/\` của root, không phải vì rootfs chỉ đọc). Sau khi siết: cả \`hello\` lẫn \`log-shipper\` là \`uid=10001 gid=10001 groups=10001\`; \`touch /x\` báo \`Read-only file system\`; \`/proc/1/status\` có \`CapEff: 0000000000000000\` và \`Seccomp: 2\` (lọc theo profile RuntimeDefault). Volume \`applog\` (emptyDir) thành \`drwxrwsrwx root 10001\`: \`fsGroup\` đổi group của volume và bật setgid, tệp \`access.log\` là \`10001 10001\`. Rollout mất 6 giây.

**Rootfs chỉ đọc buộc app ghi vào volume rõ ràng.** Đo: JVM của hello chạy bình thường với rootfs chỉ đọc, không cần \`/tmp\` ghi được (log chỉ có \`Picked up JAVA_TOOL_OPTIONS: -Xmx64m\` và dòng lắng nghe; \`/tmp\` chỉ còn \`hsperfdata_root\` có sẵn trong image, JVM lặng lẽ bỏ tệp perf data \`hsperfdata_10001\`, \`touch /tmp/x\` báo \`Read-only file system\`). Đó là vì hello chỉ ghi vào \`/var/log/app\`, một emptyDir. Spring Boot thì khác: Tomcat nhúng tạo thư mục làm việc trong \`java.io.tmpdir\` (CKA s22), nên app thật cần một emptyDir ở \`/tmp\`, hay đặt \`server.tomcat.basedir\` vào một volume. Rootfs chỉ đọc biến mọi chỗ ghi ẩn thành lỗi lúc khởi động, giống cách \`final\` biến mọi phép gán ẩn thành lỗi biên dịch.

**Capabilities: chia quyền root thành từng mảnh.** Không khai gì thì containerd cho container (chạy root) bộ mặc định \`CapEff: 00000000a80425fb\` (đo), trong đó có \`NET_RAW\`, \`CHOWN\`, \`SETUID\`…; \`privileged: true\` cho tất cả: \`000001ffffffffff\` (đo). \`drop: ["ALL"]\` rồi \`add: ["NET_RAW"]\` để lại đúng bit 13: \`CapEff: 0000000000002000\`. Đo trên Calico với busybox:1.37: có \`NET_RAW\` thì \`ping\` tới Pod hello được (\`ttl=62\`), \`arping 169.254.1.1\` (gateway ảo của Calico) nhận \`ee:ee:ee:ee:ee:ee\`; drop ALL mà không add thì \`ping: permission denied (are you root?)\`, \`arping: socket: Operation not permitted\`. Kernel cho phép ping không cần quyền (containerd đặt \`net.ipv4.ping_group_range\` = \`0 2147483647\` trong Pod, đo), nhưng \`ping\` của busybox chỉ dùng raw socket, không có đường lui. Một bẫy: capability của container chỉ có hiệu lực với tiến trình root. Cùng \`add: ["NET_RAW"]\` mà thêm \`runAsUser: 1000\` thì \`CapBnd: …2000\` nhưng \`CapEff: 0000000000000000\` và ping thất bại (đo): runtime không đặt ambient capability, nên tiến trình non-root muốn dùng một capability thì chính binary phải mang file capability (\`setcap\`).

**Pod Security Admission là admission: chỉ chặn lúc tạo.** Nhãn \`pod-security.kubernetes.io/enforce=restricted\` trên namespace làm apiserver từ chối mọi Pod mới không đạt mức restricted (baseline cộng: \`runAsNonRoot\`, \`allowPrivilegeEscalation: false\`, \`capabilities.drop: [ALL]\` chỉ được add \`NET_BIND_SERVICE\`, seccomp \`RuntimeDefault\`/\`Localhost\`, loại volume giới hạn). Ba chế độ: \`enforce\` (từ chối), \`warn\` (vẫn tạo, in cảnh báo cho người gọi), \`audit\` (ghi audit log). Pod đang chạy **không bị đuổi** khi gắn nhãn: đo trên \`ckad-sec\`, Pod \`psa-web\` chạy root tạo trước khi gắn nhãn vẫn Running, \`kubectl label\` chỉ in \`Warning: existing pods in namespace "ckad-sec" violate the new PodSecurity enforce level\`. Vì vậy gắn \`enforce\` lên \`ckad\` trông vô hại hôm nay, nhưng mọi Pod tạo lại ở buổi sau (rollout, Pod tạm của verify, Job) sẽ bị từ chối với lỗi khó hiểu: verify của buổi này đỏ nếu \`ckad\` có nhãn enforce. Kiểm trước khi bật thì dùng dry-run: \`k label --dry-run=server --overwrite ns ckad pod-security.kubernetes.io/enforce=restricted\` không ghi gì mà in danh sách Pod sẽ vi phạm, gộp theo lý do (\`<pod> (and N other pods): …\`).

**Dry-run của nhãn có giới hạn thời gian.** Theo mã nguồn của PodSecurity, việc kiểm Pod đang có bị giới hạn khoảng 1 giây và tối đa 3000 Pod. Hết giờ thì nó dừng và in thêm \`Warning: new PodSecurity enforce level only checked against the first N of M existing pods\`: đo lúc cluster bận ngay sau khi VM bật, nó chỉ kiểm 1 trong 22 Pod của \`ckad\`; lúc cluster yên thì kiểm đủ (\`api-canary-… (and 21 other pods)\`, không có dòng \`only checked\`). Thấy dòng đó thì số trong cảnh báo chưa đủ. Cách chắc: tạo thử bản sao của từng Pod bằng \`create --dry-run=server\` vào một namespace đã enforce restricted và đếm lời từ chối (lời giải bước 5). PSA chấm trước khi kiểm trùng tên: \`k create --dry-run=server -f psa-web.yaml\` vẫn in lời từ chối của PodSecurity dù Pod \`psa-web\` đã có, còn bản đã sửa thì báo \`AlreadyExists\` (đo).`,
    refs: [
      { label: "CKAD Study Guide, chương 20 (Security Contexts)", href: "#/docs/ckadbook-20" },
      { label: "Bài lộ trình CKAD: SecurityContext (Pod-level vs Container-level)", href: "#/roadmap/ckad/w4-5" },
      { label: "CKA s22: rootfs chỉ đọc và emptyDir cho /tmp (buổi mượn)", href: "#/practice/cka/s22" },
      { label: "kubernetes.io: Configure a Security Context for a Pod or Container", href: "https://kubernetes.io/docs/tasks/configure-pod-container/security-context/" },
      { label: "kubernetes.io: Pod Security Standards (baseline, restricted)", href: "https://kubernetes.io/docs/concepts/security/pod-security-standards/" },
      { label: "kubernetes.io: Pod Security Admission", href: "https://kubernetes.io/docs/concepts/security/pod-security-admission/" },
      {
        label: "kubernetes.io: Enforce Pod Security Standards with Namespace Labels",
        href: "https://kubernetes.io/docs/tasks/configure-pod-container/enforce-standards-namespace-labels/",
      },
      { label: "man7.org: capabilities(7)", href: "https://man7.org/linux/man-pages/man7/capabilities.7.html" },
    ],
    stateIn: "Đầu ra d08 (`./labs/lab verify ckad d08` đạt 6/6): namespace `ckad` có object của d01–d08, trong đó `deploy/hello` (image `localhost/shop/hello:1.1` với `USER 10001`, init container `wait-catalog`, sidecar native `log-shipper`, ba probe của d08, chưa có securityContext nào) và 21 Pod khác (Deployment của d05–d08, Pod trần `hello-info`, `grpc-health`, `crashy-debug`, bốn Pod đã xong của Job d03). Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d08`. Rồi `./labs/lab begin ckad d09`: kiểm đầu vào bằng verify của d08 (sau khi bạn đã siết hello, dòng ephemeral container của d08 được bỏ qua vì Pod hello mới không mang nó, nên `begin` chạy lại được), `setup.sh` kiểm image agnhost 2.67.0 và busybox:1.37 trên cka-w1, cka-w2, chép `~/ckad/d09/psa-web.yaml` (luôn ghi đè), tạo `~/drills/d09` và xoá `~/drills/d09/answers.env` của lần trước. `setup.sh` không tạo object nào trên cluster. Đo `free -m` lúc bắt đầu: cka-w2 571 MiB available, trên ngưỡng 300 MiB, nên không thu nhỏ gì.",
    stateOut: "`deploy/hello` chạy uid/gid 10001 (cấp Pod: `runAsNonRoot`, `runAsUser`/`runAsGroup` 10001, `fsGroup` 10001, seccomp `RuntimeDefault`), cả ba container (`wait-catalog`, `log-shipper`, `hello`) có `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: [ALL]`; probe của d08 giữ nguyên, Pod mới không còn ephemeral container của d08. Namespace `ckad-sec` có nhãn `pod-security.kubernetes.io/enforce=restricted` và Pod `psa-web` (agnhost `serve-hostname` cổng 8080, uid 65534). Pod trần `cap-ping` trong `ckad` (busybox, drop ALL, add NET_RAW). `ckad` không có nhãn Pod Security nào. `~/drills/d09/answers.env` có `PSA_VIOLATIONS`; bản nháp ở `~/ckad/d09/`. Object khác của d01–d08 không đổi.",
    tasks: [
      {
        id: "t1",
        text: "Trên Mac: `./labs/lab begin ckad d09`. Trên cka-cp: `k explain pod.spec.securityContext` và `k explain pod.spec.containers.securityContext` (trường nào chỉ có ở một cấp?); `k -n ckad exec deploy/hello -c hello -- id`, `k -n ckad exec deploy/hello -c log-shipper -- id`, `k -n ckad exec deploy/hello -c hello -- touch /x`: ghi lại uid, gid và lý do `touch` thất bại để so sau khi siết. Bước đọc này không chấm.",
      },
      {
        id: "t2",
        text: "Siết `deploy/hello` (`k edit` hay `k patch --patch-file`, giữ nguyên ba probe của d08). Cấp Pod: `runAsNonRoot: true`, `runAsUser: 10001`, `runAsGroup: 10001`, `fsGroup: 10001`, `seccompProfile.type: RuntimeDefault`. Cấp container, cho **cả ba** container (`wait-catalog`, `log-shipper` trong `initContainers` và `hello`): `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: [\"ALL\"]`. `k -n ckad rollout status deploy/hello`, rồi chạy lại ba lệnh của t1, thêm `k -n ckad logs deploy/hello -c hello` (JVM có than gì về `/tmp` không?) và `k -n ckad exec deploy/hello -c hello -- ls -la /var/log/app` (group của volume là gì, vì sao?).",
      },
      {
        id: "t3",
        text: "**Tình huống hỏng.** Tạo namespace `ckad-sec` và gắn nhãn `pod-security.kubernetes.io/enforce=restricted`. `k apply -f ~/ckad/d09/psa-web.yaml`: Pod bị từ chối. Đọc từng vi phạm trong lời từ chối và sửa tệp (lưu bản sửa ở `~/ckad/d09/psa-web-fixed.yaml`, không đổi image, args hay cổng): Pod phải chạy bằng uid `65534` (image agnhost mặc định chạy root). Apply, chờ Ready, `k -n ckad-sec exec psa-web -- id`. Không gắn nhãn enforce lên `ckad`.",
      },
      {
        id: "t4",
        text: "Viết `~/ckad/d09/cap-ping.yaml`: Pod trần `cap-ping` trong `ckad`, image `busybox:1.37`, lệnh `sleep 86400`, `capabilities.drop: [\"ALL\"]` và `add: [\"NET_RAW\"]`, không `privileged`, không `runAsUser` (chạy root của image), requests 10m/16Mi, limits 50m/32Mi. Apply, rồi `k -n ckad exec cap-ping -- grep Cap /proc/1/status` và `ping -c1` tới IP Pod hello. Thử thêm một Pod tên khác chỉ có `drop: [\"ALL\"]` (ping báo gì?), rồi xoá Pod thử đó.",
      },
      {
        id: "t5",
        text: "Sau t2 và t4, đếm số Pod trong `ckad` (không tính Pod đang terminating; có tính Pod đã `Completed` của Job) mà mức restricted sẽ từ chối nếu tạo lại y nguyên. Bắt đầu bằng `k label --dry-run=server --overwrite ns ckad pod-security.kubernetes.io/enforce=restricted` và đọc cảnh báo (`(and N other pods)` nghĩa là thêm N Pod); có dòng `only checked against the first N of M existing pods` thì số đó chưa đủ: đếm bằng bản sao từng Pod (gợi ý cuối). Ghi `PSA_VIOLATIONS=<số>` vào `~/drills/d09/answers.env`.",
      },
      { id: "t6", text: "Trên Mac: `./labs/lab verify ckad d09` phải đạt 5/5." },
    ],
    hints: [
      "`fsGroup` không có trong `containers[].securityContext` (`k explain pod.spec.containers.securityContext` không liệt kê nó): nó chỉ đặt được ở `spec.securityContext`. Ngược lại `readOnlyRootFilesystem`, `allowPrivilegeEscalation`, `capabilities` chỉ có ở cấp container, nên phải lặp lại cho từng container, kể cả `wait-catalog` và `log-shipper` trong `initContainers`.",
      "Strategic merge patch trộn `initContainers` và `containers` theo `name`: patch chỉ cần `name` và khối `securityContext` của từng container, probe của d08 không bị đụng. Đừng đặt `$patch: replace` trên `securityContext` chưa có (d08: khối đó bị bỏ luôn).",
      "Lời từ chối của PodSecurity liệt kê đủ vi phạm, mỗi vi phạm kèm trường cần đặt: `allowPrivilegeEscalation != false (container \"web\" must set securityContext.allowPrivilegeEscalation=false)`, `unrestricted capabilities (… capabilities.drop=[\"ALL\"])`, `runAsNonRoot != true`, `seccompProfile`. Sửa hết một lần rồi apply lại.",
      "Chỉ `runAsNonRoot: true` mà không `runAsUser` thì Pod được nhận nhưng kẹt `CreateContainerConfigError`: `container has runAsNonRoot and image will run as root` (đo). Kubelet kiểm user của image lúc tạo container; agnhost mặc định là root, nên phải đặt `runAsUser: 65534` (user `nobody`).",
      "`CapEff` là bitmask hex, mỗi bit một capability theo số trong capabilities(7): `NET_RAW` là 13, tức `0000000000002000`; `NET_BIND_SERVICE` là 10 (`0400`).",
      "Đếm chắc cho t5 (jq có trên cka-cp): `k -n ckad get pod -o json | jq '{apiVersion: \"v1\", kind: \"List\", items: [.items[] | select(.metadata.deletionTimestamp | not) | {apiVersion: \"v1\", kind: \"Pod\", metadata: {name: (\"chk-\" + .metadata.name), namespace: \"ckad-sec\"}, spec: (.spec | .containers += [(.ephemeralContainers // [])[] | del(.targetContainerName)] | del(.ephemeralContainers, .nodeName, .priority, .preemptionPolicy, .serviceAccountName, .serviceAccount))}]}' | k create --dry-run=server -f - -o name 2>&1 | grep -c 'violates PodSecurity'`. Bản sao bỏ các trường do admission khác điền và chuyển ephemeral container thành container thường (PodSecurity chấm cả chúng, còn `create` không nhận `ephemeralContainers`).",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, containerd, Calico, sau \`begin ckad d09\`); tên Pod, IP và giờ của bạn sẽ khác. Mọi lệnh chạy trên cka-cp với \`alias k=kubectl\`, trong \`~/ckad/d09\`.

**1. Trước khi siết**

\`\`\`bash
k -n ckad exec deploy/hello -c hello -- id
# uid=10001 gid=0(root) groups=0(root)
k -n ckad exec deploy/hello -c log-shipper -- id
# uid=0(root) gid=0(root) groups=0(root),10(wheel)
k -n ckad exec deploy/hello -c hello -- touch /x
# touch: cannot touch '/x': Permission denied
\`\`\`

**2. Siết hello**

\`k -n ckad edit deploy hello\`, hay viết patch ra tệp (đây là \`~/ckad/d09/hello-secure.yaml\` của lời giải tự động):

\`\`\`yaml
# strategic merge patch: initContainers và containers trộn theo name, probe của d08 không bị đụng.
spec:
  template:
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        fsGroup: 10001
        seccompProfile:
          type: RuntimeDefault
      initContainers:
      - name: wait-catalog
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop: ["ALL"]
      - name: log-shipper
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop: ["ALL"]
      containers:
      - name: hello
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop: ["ALL"]
\`\`\`

\`\`\`bash
k -n ckad patch deploy hello --patch-file hello-secure.yaml
# deployment.apps/hello patched
k -n ckad rollout status deploy/hello
# Waiting for deployment "hello" rollout to finish: 1 old replicas are pending termination...
# deployment "hello" successfully rolled out
k -n ckad logs deploy/hello -c hello
# Picked up JAVA_TOOL_OPTIONS: -Xmx64m
# hello-shop 1.1 lắng nghe :8080, uid=10001
k -n ckad exec deploy/hello -c hello -- id
# uid=10001 gid=10001 groups=10001
k -n ckad exec deploy/hello -c log-shipper -- id
# uid=10001 gid=10001 groups=10001
k -n ckad exec deploy/hello -c hello -- touch /x
# touch: cannot touch '/x': Read-only file system
k -n ckad exec deploy/hello -c hello -- ls -la /var/log/app
# drwxrwsrwx 2 root  10001 4096 Nov 30 06:19 .
# -rw-r--r-- 1 10001 10001  252 Nov 30 06:20 access.log
k -n ckad exec deploy/hello -c hello -- grep -E 'CapEff|Seccomp:' /proc/1/status
# CapEff:	0000000000000000
# Seccomp:	2
\`\`\`

Rollout mất 6 giây. JVM không than gì: hello không ghi gì vào \`/tmp\` (\`touch /tmp/x\` cũng \`Read-only file system\`; JVM bỏ qua tệp perf data \`hsperfdata_10001\`), nó chỉ ghi \`/var/log/app/access.log\` trên emptyDir. Group \`10001\` và bit \`s\` của thư mục là việc của \`fsGroup\`. Init container \`wait-catalog\` chạy \`nslookup\` bằng uid 10001 vẫn được. Chạy lại \`patch\` trên template đã đúng in \`patched (no change)\` và không rollout (đo).

**3. ckad-sec và psa-web**

\`\`\`bash
k create ns ckad-sec
k label ns ckad-sec pod-security.kubernetes.io/enforce=restricted
k apply -f psa-web.yaml
# Error from server (Forbidden): error when creating "psa-web.yaml": pods "psa-web" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "web" must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container "web" must set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container "web" must set securityContext.runAsNonRoot=true), seccompProfile (pod or container "web" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")
\`\`\`

\`~/ckad/d09/psa-web-fixed.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: psa-web
  namespace: ckad-sec
  labels:
    app: psa-web
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 65534
    runAsGroup: 65534
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: web
    image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
    args: ["serve-hostname", "--port", "8080"]
    ports:
    - containerPort: 8080
    readinessProbe:
      httpGet:
        path: /
        port: 8080
      periodSeconds: 5
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
\`\`\`

\`\`\`bash
k apply -f psa-web-fixed.yaml
# pod/psa-web created
k -n ckad-sec wait --for=condition=Ready pod/psa-web
# pod/psa-web condition met
k -n ckad-sec exec psa-web -- id
# uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)
curl -s http://$(k -n ckad-sec get pod psa-web -o jsonpath='{.status.podIP}'):8080/; echo
# psa-web
\`\`\`

Pod Ready 3 giây sau khi tạo. Cổng 8080 lớn hơn 1024 nên uid 65534 mở được, không cần \`NET_BIND_SERVICE\`. Lần thử chỉ đặt \`runAsNonRoot: true\` (không \`runAsUser\`) cho \`CreateContainerConfigError\`: \`container has runAsNonRoot and image will run as root\`. Restricted không đòi \`readOnlyRootFilesystem\`; thêm vào cũng được.

**4. cap-ping**

\`~/ckad/d09/cap-ping.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: cap-ping
  namespace: ckad
  labels:
    app: cap-ping
spec:
  terminationGracePeriodSeconds: 5
  containers:
  - name: ping
    image: busybox:1.37
    command: ["sleep", "86400"]
    securityContext:
      capabilities:
        drop: ["ALL"]
        add: ["NET_RAW"]
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
\`\`\`

\`\`\`bash
k apply -f cap-ping.yaml
k -n ckad wait --for=condition=Ready pod/cap-ping
IP=$(k -n ckad get pod -l app=hello -o json | jq -r '[.items[] | select(.metadata.deletionTimestamp | not)][0].status.podIP')
k -n ckad exec cap-ping -- grep Cap /proc/1/status
# CapInh:	0000000000000000
# CapPrm:	0000000000002000
# CapEff:	0000000000002000
# CapBnd:	0000000000002000
# CapAmb:	0000000000000000
k -n ckad exec cap-ping -- ping -c1 -W3 $IP
# 64 bytes from 10.244.62.134: seq=0 ttl=62 time=0.497 ms
# 1 packets transmitted, 1 packets received, 0% packet loss
sed -e 's/name: cap-ping/name: cap-noraw/' -e 's/app: cap-ping/app: cap-noraw/' -e '/add: \\["NET_RAW"\\]/d' cap-ping.yaml | k apply -f -
k -n ckad exec cap-noraw -- ping -c1 -W3 $IP
# ping: permission denied (are you root?)
k -n ckad delete pod cap-noraw
\`\`\`

Không có \`NET_RAW\` thì \`CapEff\` là 0 và ping của busybox không mở được raw socket, dù \`/proc/sys/net/ipv4/ping_group_range\` trong Pod là \`0 2147483647\` (ping không cần quyền, nhưng busybox không dùng đường đó). \`cap-ping\` vi phạm restricted (add \`NET_RAW\`, chạy root, không seccomp) nên chỉ chạy được trong \`ckad\`, namespace không enforce. Lệnh lấy \`IP\` bỏ Pod có \`deletionTimestamp\`: ngay sau rollout của hello, Pod cũ còn đang kết thúc và \`items[0]\` có thể là nó.

**5. PSA_VIOLATIONS**

\`\`\`bash
k label --dry-run=server --overwrite ns ckad pod-security.kubernetes.io/enforce=restricted
# Warning: existing pods in namespace "ckad" violate the new PodSecurity enforce level "restricted:latest"
# Warning: api-canary-6c8f66fd95-5hrpx (and 21 other pods): allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile
# namespace/ckad labeled (server dry run)
\`\`\`

Không có dòng \`only checked against the first N of M existing pods\`, nên số này là đủ: 1 + 21 = 22. Đếm chắc bằng bản sao từng Pod (đây là bước 5 của lời giải tự động):

\`\`\`bash
k -n ckad get pod -o json | jq '{apiVersion: "v1", kind: "List", items: [.items[] | select(.metadata.deletionTimestamp | not)
  | {apiVersion: "v1", kind: "Pod", metadata: {name: ("chk-" + .metadata.name), namespace: "ckad-sec"},
     spec: (.spec | .containers += [(.ephemeralContainers // [])[] | del(.targetContainerName)]
            | del(.ephemeralContainers, .nodeName, .priority, .preemptionPolicy, .serviceAccountName, .serviceAccount))}]}' \\
  > psa-copies.json
k create --dry-run=server -f psa-copies.json -o name > psa-check.txt 2>&1 || true
grep -c 'violates PodSecurity' psa-check.txt
# 22
grep '^pod/' psa-check.txt
# pod/chk-hello-85fb4c5d5-t7558
echo PSA_VIOLATIONS=22 > ~/drills/d09/answers.env
\`\`\`

23 Pod, 22 bị từ chối (gồm \`cap-ping\` và bốn Pod \`Completed\` của Job), chỉ bản sao của Pod hello đã siết được nhận. Trước khi siết hello và tạo cap-ping, cùng lệnh dry-run cho \`api-canary-… (and 21 other pods)\` trên 22 Pod: Pod hello cũ cũng vi phạm.

Lời giải tự động: \`labs/ckad/sessions/d09/apply.sh\` (chạy \`setup.sh\` rồi \`files/solve.sh\`; đề ở \`labs/ckad/sessions/d09/files/psa-web.yaml\`).`,
    exam: {
      patterns: [
        "\"Deployment D trong namespace N: container C phải chạy bằng user 1000, group 3000, không leo thang quyền, rootfs chỉ đọc\" — `k -n N edit deploy D`, `spec.template.spec.securityContext` (runAsUser, runAsGroup, fsGroup) và `containers[C].securityContext` (allowPrivilegeEscalation, readOnlyRootFilesystem); `k -n N rollout status deploy/D`; kiểm bằng `k -n N exec deploy/D -- id`.",
        "\"Pod P cần thêm capability NET_ADMIN (hay NET_BIND_SERVICE), bỏ mọi capability khác\" — `capabilities: {drop: [\"ALL\"], add: [\"NET_ADMIN\"]}` ở cấp container; Pod trần: `k get pod P -o yaml > p.yaml`, sửa, `k replace --force -f p.yaml`; kiểm `grep CapEff /proc/1/status`.",
        "\"Namespace N phải chặn Pod không đạt chuẩn restricted\" / \"chỉ cảnh báo ở mức baseline\" — `k label ns N pod-security.kubernetes.io/enforce=restricted` (hay `warn=baseline`); thử bằng `k -n N run x --image=nginx` và đọc lỗi.",
        "\"Manifest F bị từ chối khi tạo trong N; sửa cho tạo được\" — `k apply -f F`, đọc từng vi phạm (`must set securityContext.…`), thêm đúng trường; image chạy root thì kèm `runAsUser` khác 0.",
        "\"Ghi vào tệp T tên các Pod trong N sẽ vi phạm restricted\" — `k label --dry-run=server --overwrite ns N pod-security.kubernetes.io/enforce=restricted 2>&1 | tee T` (xem có dòng `only checked …` không).",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 5 phút, namespace `ckad-sec`: chép `~/ckad/d09/psa-web.yaml` thành Pod `drill-web`, chỉ thêm `runAsNonRoot: true` và seccomp `RuntimeDefault` ở cấp Pod, `allowPrivilegeEscalation: false` và `drop: [ALL]` ở container (không `runAsUser`). PSA có nhận không? Pod chạy không? Đọc lý do trong `describe`, sửa cho Ready (Pod trần: `replace --force`), rồi xoá `drill-web`.",
          timeLimitMin: 5,
          solution: `\`\`\`bash
sed -e 's/name: psa-web/name: drill-web/' -e 's/app: psa-web/app: drill-web/' ~/ckad/d09/psa-web-fixed.yaml \\
  | sed -e '/runAsUser: 65534/d' -e '/runAsGroup: 65534/d' > drill-web.yaml
k apply -f drill-web.yaml
# pod/drill-web created
k -n ckad-sec get pod drill-web
# NAME        READY   STATUS                       RESTARTS   AGE
# drill-web   0/1     CreateContainerConfigError   0          2s
k -n ckad-sec describe pod drill-web | grep Error:
#   Warning  Failed     1s (x2 over 1s)  kubelet            spec.containers{web}: Error: container has runAsNonRoot and image will run as root (pod: "drill-web_ckad-sec(e48ac561-…)", container: web)
sed -i 's/runAsNonRoot: true/runAsNonRoot: true\\n    runAsUser: 65534/' drill-web.yaml
k replace --force -f drill-web.yaml && k -n ckad-sec wait --for=condition=Ready pod/drill-web
# pod "drill-web" deleted from ckad-sec namespace
# pod/drill-web replaced
# pod/drill-web condition met
k -n ckad-sec exec drill-web -- id
# uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)
k -n ckad-sec delete pod drill-web
\`\`\`
Đo trên cka-cp với đúng các lệnh này (sau \`psa-web-fixed.yaml\` của lời giải): PSA **nhận** Pod, vì restricted chỉ đòi \`runAsNonRoot: true\` chứ không đòi một uid cụ thể; kubelet mới là bên phát hiện image chạy root (\`USER\` của agnhost trống) và không chạy container: \`CreateContainerConfigError\` 2 giây sau khi tạo (lúc máy bận, 5 giây sau vẫn còn \`ContainerCreating\`: chờ rồi \`get\` lại). Thêm \`runAsUser: 65534\` (khác 0) thì chạy: Ready 3 giây sau \`replace\`, \`id\` cho \`uid=65534(nobody)\`. Hai lớp kiểm khác nhau: admission đọc manifest, kubelet đọc image. Lab không chấm drill này.`,
        },
        {
          text: "Trong 4 phút, namespace `ckad`: so `CapEff` của ba Pod busybox:1.37 `sleep 3600` (resources nhỏ): `cap-a` không securityContext, `cap-b` `privileged: true`, `cap-c` `drop: [ALL]` (không add). Trong mỗi Pod chạy `grep CapEff /proc/1/status` và `ping -c1 <IP Pod hello>`. Pod nào ping được và vì sao? Xoá ba Pod.",
          timeLimitMin: 4,
          solution: `\`\`\`bash
for p in cap-a cap-b cap-c; do
  sed -e "s/name: cap-ping/name: $p/" -e "s/app: cap-ping/app: $p/" ~/ckad/d09/cap-ping.yaml > $p.yaml
done
sed -i '/securityContext:/,/add:/d' cap-a.yaml                                  # không securityContext
sed -i 's/^    securityContext:$/    securityContext:\\n      privileged: true/' cap-b.yaml
sed -i '/add: \\["NET_RAW"\\]/d' cap-c.yaml                                       # chỉ drop ALL
for p in cap-a cap-b cap-c; do k apply -f $p.yaml; done
k -n ckad wait --for=condition=Ready pod/cap-a pod/cap-b pod/cap-c
IP=$(k -n ckad get pod -l app=hello -o json | jq -r '[.items[] | select(.metadata.deletionTimestamp | not)][0].status.podIP')
for p in cap-a cap-b cap-c; do echo "$p $(k -n ckad exec $p -- grep CapEff /proc/1/status)"; k -n ckad exec $p -- ping -c1 -W3 $IP | tail -1; done
# cap-a CapEff:	00000000a80425fb
# round-trip min/avg/max = 1.483/1.483/1.483 ms
# cap-b CapEff:	000001ffffffffff
# round-trip min/avg/max = 1.451/1.451/1.451 ms
# cap-c CapEff:	0000000000000000
# ping: permission denied (are you root?)
# command terminated with exit code 1
k -n ckad delete pod cap-a cap-b cap-c
\`\`\`
Đo trên cka-cp với đúng các lệnh này: \`cap-a\` và \`cap-b\` ping được, \`cap-c\` thì không. Bộ mặc định của containerd cho root là \`00000000a80425fb\` (14 capability, có \`NET_RAW\` là bit 13, nên ping chạy như ở \`cap-ping\`), \`privileged: true\` cho mọi capability \`000001ffffffffff\` (và mọi thiết bị của node), chỉ \`drop: [ALL]\` thì \`0\` và ping của busybox báo \`permission denied (are you root?)\`. Bài học: bộ mặc định đã rộng hơn app thường cần; \`drop: [ALL]\` rồi add đúng thứ cần là mặc định nên dùng, và \`privileged\` không bao giờ là cách "cho ping chạy". Lab không chấm drill này (verify đỏ nếu chính \`cap-ping\` thành privileged).`,
        },
      ],
    },
    tips: [
      "`k explain pod.spec.securityContext` và `k explain pod.spec.containers.securityContext` nhanh hơn tra docs khi quên trường nằm ở cấp nào; thêm `--recursive` để thấy `seccompProfile.type`, `capabilities.add`.",
      "Chép khối securityContext từ trang Pod Security Standards (kubernetes.io, bảng *Restricted*) hay từ ví dụ của trang Configure a Security Context: đủ bốn thứ restricted đòi (`runAsNonRoot`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]`, `seccompProfile: RuntimeDefault`).",
      "Kiểm kết quả bằng kernel, không bằng YAML: `id`, `touch /x`, `grep Cap /proc/1/status`. YAML đúng mà Pod chưa rollout (hay Pod trần chưa tạo lại) thì tiến trình vẫn chạy quyền cũ.",
      "Trước khi bật `enforce` cho một namespace đang có workload: `k label --dry-run=server --overwrite ns N pod-security.kubernetes.io/enforce=restricted`, hay bật `warn=restricted` vài ngày trước. Gắn nhầm thì gỡ ngay: `k label ns N pod-security.kubernetes.io/enforce-`.",
      "Pod trần không đổi securityContext tại chỗ được: `k replace --force -f pod.yaml` (xoá rồi tạo lại). Với Deployment thì sửa template, kèm `rollout status`.",
    ],
    outcome: {
      md: `\`deploy/hello\` chạy uid/gid 10001 với rootfs chỉ đọc, không capability nào, seccomp RuntimeDefault; namespace \`ckad-sec\` enforce restricted với \`psa-web\` đã sửa; \`cap-ping\` chỉ có \`NET_RAW\`; \`answers.env\` có số Pod của \`ckad\` mà restricted sẽ từ chối. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d09
\`\`\`

Verify đọc sự thật trên cluster và trong kernel của container, chạy khoảng 3 giây trên cluster đã khoẻ (đo). Dòng hello so giá trị **hiệu lực** của từng container (cấp container ghi đè cấp Pod): \`runAsNonRoot\`, \`runAsUser\`/\`runAsGroup\` 10001 và seccomp \`RuntimeDefault\` đặt ở cấp Pod hay lặp ở cả ba container đều đạt, còn \`fsGroup\` 10001 phải ở cấp Pod (chỗ duy nhất có trường đó: chỉ khai ở cấp container thì đỏ \`fsGroup chỉ có ở cấp Pod\`, đo); \`allowPrivilegeEscalation: false\`, \`readOnlyRootFilesystem: true\`, \`drop: [ALL]\`, không add, không privileged cho cả \`wait-catalog\`, \`log-shipper\` và \`hello\`; ba probe của d08 còn; rollout xong, đúng một Pod READY \`2/2\`, \`id\` trong \`hello\` cho \`uid=10001 gid=10001\`, \`touch /x\` trong \`hello\` và \`log-shipper\` báo đúng \`Read-only file system\` (lỗi \`Permission denied\` của đầu vào không tính). Dòng namespace đòi \`ckad-sec\` có \`enforce=restricted\` (\`enforce-version\` không có, \`latest\` hay bản của cluster) và \`ckad\` **không** có nhãn enforce: gắn lên \`ckad\` thì đỏ với gợi ý \`gỡ nhãn enforce của ckad: k label ns ckad pod-security.kubernetes.io/enforce-\` (dòng đỏ đã đo; câu gợi ý đứng đầu lý do). \`psa-web\` phải chạy image, args như đề, uid hiệu lực 65534, Ready, và bản sao spec của nó phải được PodSecurity nhận (\`create --dry-run=server\` vào \`ckad-sec\`): Pod root tạo trước khi gắn nhãn vẫn Running nhưng đỏ (đo). \`cap-ping\` phải là busybox:1.37 với resources nhỏ, \`drop\` có ALL, \`add\` đúng \`[NET_RAW]\`, không privileged, \`CapEff\` của PID 1 đúng \`0000000000002000\`, và \`ping -c1\` tới Pod hello thành công: \`privileged: true\` đỏ (\`CapEff 000001ffffffffff\`), thêm \`runAsUser: 1000\` đỏ (\`CapEff\` 0, ping thất bại), đều đo. \`PSA_VIOLATIONS\` so với số verify tự đếm lúc chấm bằng bản sao từng Pod (như gợi ý cuối), không theo cảnh báo của dry-run nhãn (có lúc chỉ kiểm một phần); số sai một đơn vị thì đỏ (đo). Sau \`down\` + \`up\` vẫn đạt (đo: 5/5, 2 phút 38 giây sau \`up\` vì verify chờ Pod Ready): Pod trần \`cap-ping\`, \`psa-web\` sống qua lần khởi động lại, nhãn namespace và template nằm trong etcd.

Verify không phân biệt được: bạn siết hello bằng \`edit\`, \`patch\` hay \`apply\`; đặt \`runAsUser\` ở cấp Pod hay lặp ở từng container; đếm \`PSA_VIOLATIONS\` bằng dry-run nhãn hay bằng bản sao từng Pod (cùng một số khi dry-run kiểm đủ). Số đó tính lúc chấm: tạo hay xoá Pod trong \`ckad\` sau khi ghi \`answers.env\` thì phải đếm lại.`,
      verifyOutput: `lab: kiểm d09
  (chờ apiserver, shop và Pod hello, cap-ping, psa-web, nếu đang khởi động: tối đa ~11 phút)
  ✓ hello: securityContext cấp Pod (non-root 10001, fsGroup, seccomp) và mọi container (rootfs chỉ đọc, drop ALL); probe của d08 còn; 2/2, uid 10001, touch / bị chặn
  ✓ Namespace ckad-sec có nhãn pod-security.kubernetes.io/enforce=restricted; ckad không có nhãn enforce
  ✓ Pod psa-web (ckad-sec) đã sửa: qua restricted, uid 65534, Ready
  ✓ Pod cap-ping: drop ALL, add đúng NET_RAW, không privileged; CapEff = NET_RAW; ping Pod khác được
  ✓ PSA_VIOLATIONS khớp số Pod của ckad mà restricted sẽ từ chối; gốc còn khoẻ
  → 5/5 đạt`,
      projectDelta: "Mảnh project `hardened`: container Java của shop chạy non-root với uid/gid cố định, rootfs chỉ đọc (ghi vào volume rõ ràng), không capability nào và seccomp RuntimeDefault, đạt mức restricted. Bạn có quy trình kiểm một namespace trước khi bật Pod Security Admission. Buổi d10 chuyển sang ServiceAccount, token và lỗi admission.",
    },
    review: [
      {
        q: "Một Pod khai `runAsUser: 1000` ở cấp Pod và `runAsUser: 2000` ở container `app`; container `sidecar` không khai gì. Mỗi container chạy uid nào? Còn `fsGroup` thì đặt ở đâu?",
        a: "`app` chạy 2000 (cấp container ghi đè cấp Pod), `sidecar` chạy 1000 (kế thừa cấp Pod). `fsGroup` chỉ có ở `spec.securityContext` vì nó đổi group của volume (thuộc Pod): đo trên hello, emptyDir `applog` thành `drwxrwsrwx root 10001` với bit setgid. Ngược lại `readOnlyRootFilesystem`, `allowPrivilegeEscalation`, `capabilities` chỉ có ở cấp container.",
      },
      {
        q: "Bạn gắn `pod-security.kubernetes.io/enforce=restricted` lên một namespace đang chạy 20 Pod root. Chuyện gì xảy ra ngay, và chuyện gì xảy ra tuần sau?",
        a: "Ngay lúc đó: không gì cả, PSA là admission nên chỉ chặn lúc tạo; `kubectl label` in cảnh báo `existing pods … violate` nhưng Pod vẫn chạy (đo trên `ckad-sec`). Tuần sau: mọi Pod mới bị từ chối, kể cả Pod do ReplicaSet tạo lại khi rollout, khi node chết, khi Job chạy; Deployment đứng ở số replica cũ và lỗi chỉ hiện trong events của ReplicaSet. Vì thế kiểm trước bằng `label --dry-run=server` (hay bật `warn` trước), và gỡ bằng `k label ns N pod-security.kubernetes.io/enforce-` nếu gắn nhầm.",
      },
      {
        q: "`kubectl label --dry-run=server … enforce=restricted` in `(and 21 other pods)`. Khi nào bạn tin được số đó, và khi nào không?",
        a: "Tin được khi không có dòng `new PodSecurity enforce level only checked against the first N of M existing pods`. Theo mã nguồn, PodSecurity chỉ dành khoảng 1 giây (và tối đa 3000 Pod) cho việc kiểm Pod đang có; đo lúc cluster bận nó chỉ kiểm 1 trong 22 Pod, lúc yên thì đủ. Cách chắc là tạo thử bản sao từng Pod bằng `create --dry-run=server` vào một namespace đã enforce và đếm lời từ chối; cảnh báo còn gộp Pod theo lý do nên `<pod> (and N other pods)` là N + 1 Pod.",
      },
      {
        q: "Container chạy root với `drop: [ALL]`, `add: [NET_RAW]` ping được. Thêm `runAsUser: 1000` thì ping thất bại dù `add` vẫn còn. Vì sao?",
        a: "Capability của container đi vào bounding set và, với root, vào permitted/effective. Tiến trình non-root không được effective capability nào (runtime không đặt ambient capability): đo `CapBnd: 0000000000002000` nhưng `CapEff: 0000000000000000`, ping của busybox báo `permission denied`. Non-root muốn một quyền thì binary cần file capability (`setcap`), hay dùng cơ chế không cần quyền (cổng > 1024, `ping_group_range`). Với app Java: nghe cổng 8080 thay vì 80 là đủ để khỏi cần `NET_BIND_SERVICE`.",
      },
      {
        q: "Vì sao `readOnlyRootFilesystem: true` không làm hello hỏng, nhưng có thể làm một service Spring Boot hỏng lúc khởi động? Sửa thế nào?",
        a: "Hello chỉ ghi `/var/log/app` (emptyDir) nên chạy bình thường (đo: không có cảnh báo, JVM chỉ bỏ tệp perf data trong `/tmp`). Spring Boot với Tomcat nhúng tạo thư mục làm việc trong `java.io.tmpdir` (`/tmp`) lúc khởi động, nên rootfs chỉ đọc làm nó lỗi. Sửa bằng emptyDir (có `sizeLimit`) mount vào `/tmp`, hay đặt `server.tomcat.basedir` và `java.io.tmpdir` vào một volume: mọi chỗ ghi phải là volume khai rõ trong manifest.",
      },
    ],
  },
  // ───────────────────────────── d10 ─────────────────────────────
  {
    id: "d10",
    stage: "st-d4",
    title: "ServiceAccount của app, token, auth can-i --as và đọc lỗi admission",
    durationMin: 85,
    domain: "environment",
    competencies: ["en-sa", "en-authz"],
    requires: ["d09"],
    status: "published",
    pieces: ["app-sa"],
    goals: [
      "Cho một app ServiceAccount riêng với Role tối thiểu, kiểm từng quyền bằng `kubectl auth can-i --as system:serviceaccount:<ns>:<tên>`, và cho Pod gọi API bằng token gắn tự động.",
      "Tắt automount token cho app không gọi API, đọc audience và hạn của một token do `kubectl create token` cấp.",
      "Đọc lời từ chối của admission (PodSecurity, LimitRanger, ResourceQuota), biết plugin nào đã từ chối và sửa đúng chỗ.",
    ],
    skills: [
      { skill: "k-sa-token-automount", level: "Viết được không tra" },
      { skill: "k-auth-can-i-as", level: "Gõ được không tra" },
      { skill: "k-role-minimal", level: "Viết được không tra" },
      { skill: "k-admission-errors", level: "Giải thích được" },
    ],
    uses: [],
    foundation: null,
    mindset: `CKA s35 đã dạy Role/RoleBinding cho người dùng (group \`shop-dev\`, \`shop-ops\`) và một ServiceAccount chỉ đọc ConfigMap. Buổi này chỉ làm góc app của CKAD: một Pod thật gọi API bằng token gắn tự động, tắt token cho app không cần, đọc token (audience, hạn), và đọc lỗi admission để biết ai từ chối.

**ServiceAccount là danh tính của app.** Giống service account của một job batch gọi API nội bộ: không phải người, không có mật khẩu, chỉ có token. Mỗi namespace có SA \`default\`; Pod không khai \`serviceAccountName\` thì chạy bằng nó. Đo trên \`deploy/hello\` lúc vào buổi: Pod dùng SA \`default\` và có volume \`kube-api-access-…\` (dù template chỉ khai \`applog\`): admission ServiceAccount tự thêm volume đó, gồm token, \`ca.crt\` và \`namespace\`, mount ở \`/var/run/secrets/kubernetes.io/serviceaccount\`. SA chỉ là danh tính, chưa có quyền gì: đo \`k auth can-i list configmaps -n ckad --as system:serviceaccount:ckad:cfg-reader\` trả \`no\` khi chưa có RoleBinding (SA chưa có cũng trả \`no\`: \`can-i --as\` chỉ hỏi authorizer, không kiểm SA có thật). \`--as\` là impersonation: bạn (admin) hỏi apiserver "người này có được làm việc này không", cách nhanh nhất để kiểm Role trước khi giao cho app.

**Role tối thiểu = đúng verb, đúng resource, đúng namespace.** \`k create role cfg-reader --verb=get,list,watch --resource=configmaps\` cho một rule duy nhất. \`verbs: ["*"]\` hay \`resources: ["*"]\` cũng làm app chạy, nhưng mở thêm \`delete configmaps\` hay \`get secrets\`: verify của buổi kiểm cả năm câu \`can-i\` (một được, bốn bị từ chối) nên các đường tắt đó đỏ (đo). Role và RoleBinding có namespace: cùng SA hỏi \`list configmaps -n default\` vẫn \`no\`. Trong Spring, đây là \`@PreAuthorize\` hẹp nhất trên đúng method cần, không phải \`hasRole('ADMIN')\` cho tiện.

**App gọi API bằng token gắn tự động.** Pod \`api-reader\` (curl) đọc \`token\` và \`ca.crt\` trong thư mục trên, gọi \`https://kubernetes.default.svc/api/v1/namespaces/ckad/configmaps\` mỗi 30 giây. Image \`registry.k8s.io/kubectl:v1.37.2\` có bản arm64 nhưng là distroless (chỉ có \`/bin/kubectl\`, không có shell) nên không lặp được; lab dùng \`curlimages/curl:8.23.0\` (11 MB, user \`curl_user\` uid 100). Hai chi tiết đo được: apiserver trả JSON thụt lề khi User-Agent là curl, nên lời giải thêm \`?pretty=false\` để \`grep\` một dòng; lời từ chối là một object \`Status\` có \`"reason":"Forbidden"\` và \`"code":403\`. \`api-reader\` được siết đủ mức restricted của d09 (non-root uid 100, \`allowPrivilegeEscalation: false\`, drop ALL, seccomp RuntimeDefault, rootfs chỉ đọc): Pod nào gọi API là Pod nên siết nhất, và một Pod mới vi phạm restricted trong \`ckad\` làm số \`PSA_VIOLATIONS\` của d09 sai (verify d09 đỏ). Đo: sau buổi, \`./labs/lab verify ckad d09\` vẫn 5/5.

**Automount mặc định là bật: app không gọi API thì tắt.** Token trong container là chìa khoá vào apiserver; ai chiếm được tiến trình (RCE trong một thư viện) là cầm luôn danh tính đó. hello là app Java chỉ phục vụ HTTP, không gọi API, nên dùng SA riêng \`hello\` với \`automountServiceAccountToken: false\` (đặt ở SA thì mọi Pod dùng SA đó đều không có token; đặt ở \`spec\` của Pod thì chỉ Pod đó, và cấp Pod thắng cấp SA). Đo: \`k -n ckad set serviceaccount deploy/hello hello\` là strategic merge patch chỉ đổi \`serviceAccountName\`, securityContext và probe của d08–d09 giữ nguyên; Pod mới chỉ còn volume \`applog\`, \`ls /var/run/secrets/kubernetes.io/serviceaccount\` báo \`No such file or directory\`. Chạy lại lệnh đó in \`serviceaccount updated\` nhưng không rollout (template không đổi).

**Token có audience và hạn (bound token).** \`k create token cfg-reader --duration=10m\` gọi TokenRequest API: token không lưu ở đâu cả, có \`exp - iat = 600\` giây và \`aud\` là audience của apiserver. Đo trên cluster kubeadm này: \`aud\` = \`["https://kubernetes.default.svc.cluster.local"]\`, đúng cờ \`--service-account-issuer\` của kube-apiserver (không có \`--api-audiences\` thì audience mặc định là issuer). Token gắn vào Pod cũng là bound token: kubelet xin lại trước khi hết hạn và nó mất hiệu lực khi Pod bị xoá. Kiểu cũ là Secret \`kubernetes.io/service-account-token\` sống mãi, không audience; từ 1.24 Kubernetes không tự tạo nó nữa. Token xin với \`--audience=drill\` thì apiserver từ chối \`401\` (drill 1): audience là "token này dành cho ai", giống claim \`aud\` mà Spring Security kiểm khi làm resource server JWT.

**Admission chạy sau authn và authz.** Thứ tự một request ghi: authentication (ai?) → authorization (RBAC: được làm không?) → mutating admission (LimitRanger điền resources mặc định, ServiceAccount thêm volume token) → validating admission (LimitRanger, PodSecurity, …, ResourceQuota cuối cùng) → etcd. Lời từ chối của admission là \`Error from server (Forbidden): … is forbidden: <lý do>\`, không ghi tên plugin, nên bạn nhận plugin qua lý do: \`violates PodSecurity "baseline:latest"\` là PodSecurity, \`maximum cpu usage per Container is 100m, but limit is 200m\` là LimitRanger, \`exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2\` là ResourceQuota (đo cả ba). Admission dừng ở plugin đầu tiên từ chối. Đo trong \`ckad-adm\`: Pod vừa privileged vừa limits 200m chỉ được báo lỗi LimitRanger; sửa privileged xong, dry-run lại thì gặp ResourceQuota. Biết ai từ chối là sửa đúng chỗ: PodSecurity và LimitRanger thì sửa manifest; ResourceQuota thì Pod không sai, chỗ cần sửa là quota (người giữ namespace nâng \`pods\`) hay dọn Pod thừa. Cũng vì quota chấm trước khi apiserver kiểm trùng tên, \`kubectl create\` lại một Pod đã có trong namespace đầy quota báo \`exceeded quota\` chứ không phải \`AlreadyExists\` (đo).`,
    refs: [
      { label: "CKAD Study Guide, chương 17 (Authentication, Authorization và Admission Control)", href: "#/docs/ckadbook-17" },
      { label: "Bài lộ trình CKAD: ServiceAccounts và gắn vào Pod", href: "#/roadmap/ckad/w4-6" },
      { label: "Bài lộ trình CKAD: RBAC cơ bản và kubectl auth can-i", href: "#/roadmap/ckad/w4-7" },
      { label: "CKA s35: RBAC và ServiceAccount (buổi mượn)", href: "#/practice/cka/s35" },
      { label: "kubernetes.io: Configure Service Accounts for Pods", href: "https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/" },
      { label: "kubernetes.io: Accessing the Kubernetes API from a Pod", href: "https://kubernetes.io/docs/tasks/run-application/access-api-from-pod/" },
      { label: "kubernetes.io: Using RBAC Authorization", href: "https://kubernetes.io/docs/reference/access-authn-authz/rbac/" },
      { label: "kubernetes.io: Admission Control in Kubernetes", href: "https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/" },
      { label: "kubernetes.io: Resource Quotas", href: "https://kubernetes.io/docs/concepts/policy/resource-quotas/" },
    ],
    stateIn: "Đầu ra d09 (`./labs/lab verify ckad d09` đạt 5/5): `deploy/hello` đã siết securityContext, chạy bằng SA `default` với token gắn tự động; namespace `ckad-sec` (enforce restricted) với `psa-web`; `cap-ping`; `~/drills/d09/answers.env`. Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d09`. Rồi `./labs/lab begin ckad d10`: kiểm đầu vào bằng verify của d09, `setup.sh` kiểm image `curlimages/curl:8.23.0` và busybox:1.37 trên cka-w1, cka-w2, chép ba tệp đề `~/ckad/d10/rejected/{privileged,third-pod,big-cpu}.yaml` (luôn ghi đè), tạo `~/ckad/d10/fixed/`, `~/drills/d10` và xoá `~/drills/d10/answers.env` của lần trước. Nó tạo namespace `ckad-adm` (nhãn `pod-security.kubernetes.io/enforce=baseline`, LimitRange `adm-limits` container tối đa 100m CPU) và, khi quota chưa có, hai Pod busybox `busy-1`, `busy-2` rồi ResourceQuota `adm-quota` (`pods: \"2\"`), nên quota đầy 2/2 ngay; đã có thì giữ nguyên. Lỡ làm hỏng `ckad-adm` thì `k delete ns ckad-adm` rồi `begin` lại. Đo `free -m` lúc bắt đầu: cka-w2 380 MiB available, trên ngưỡng 300 MiB, nên không thu nhỏ gì.",
    stateOut: "Trong `ckad`: ServiceAccount `cfg-reader`, Role `cfg-reader` (get/list/watch configmaps), RoleBinding `cfg-reader`; Pod trần `api-reader` (curl, SA `cfg-reader`, token gắn tự động, đạt restricted) in danh sách ConfigMap của `ckad` mỗi 30 giây; ServiceAccount `hello` (`automountServiceAccountToken: false`) và `deploy/hello` dùng nó (securityContext, probe của d08–d09 giữ nguyên, Pod không có token). Namespace `ckad-adm` (baseline, LimitRange, quota 2/2 Pod với `busy-1`, `busy-2`). `~/ckad/d10/fixed/` có ba bản sửa; `~/drills/d10/answers.env` có `TOKEN_AUD`, `ADM_PRIVILEGED`, `ADM_THIRD_POD`, `ADM_BIG_CPU`. Object khác của d01–d09 không đổi; `./labs/lab verify ckad d09` vẫn 5/5.",
    tasks: [
      {
        id: "t1",
        text: "Trên Mac: `./labs/lab begin ckad d10`. Trên cka-cp: `k -n ckad get sa`, rồi xem Pod hello đang chạy bằng SA nào và có token không: `k -n ckad get pod -l app=hello -o jsonpath='{range .items[*]}{.metadata.name} {.spec.serviceAccountName} {.spec.volumes[*].name}{\"\\n\"}{end}'` và `k -n ckad exec deploy/hello -c hello -- ls /var/run/secrets/kubernetes.io/serviceaccount`. Bước đọc này không chấm.",
      },
      {
        id: "t2",
        text: "Trong `ckad`: ServiceAccount `cfg-reader`, Role `cfg-reader` chỉ `get`, `list`, `watch` trên `configmaps` (không gì khác), RoleBinding `cfg-reader` gắn Role đó cho SA. Kiểm bằng `k auth can-i … --as system:serviceaccount:ckad:cfg-reader` từng dòng: `list configmaps -n ckad` phải `yes`; `get secrets -n ckad`, `delete configmaps -n ckad`, `list configmaps -n default`, `list pods -n ckad` phải `no`.",
      },
      {
        id: "t3",
        text: "Viết `~/ckad/d10/api-reader.yaml`: Pod trần `api-reader` trong `ckad`, `serviceAccountName: cfg-reader`, image `curlimages/curl:8.23.0`, lệnh shell lặp mỗi 30 giây gọi `https://kubernetes.default.svc/api/v1/namespaces/ckad/configmaps` bằng token và `ca.crt` trong `/var/run/secrets/kubernetes.io/serviceaccount` và in tên các ConfigMap (lời giải có một vòng lặp mẫu). Pod phải đạt mức restricted (non-root, uid 100, `allowPrivilegeEscalation: false`, drop ALL, seccomp RuntimeDefault) để d09 vẫn đúng, requests 10m/16Mi, limits 50m/32Mi. Apply, chờ Ready, `k -n ckad logs api-reader`.",
      },
      {
        id: "t4",
        text: "hello không gọi API: tạo ServiceAccount `hello` trong `ckad` với `automountServiceAccountToken: false`, cho `deploy/hello` dùng nó (`k -n ckad set serviceaccount deploy/hello hello`; giữ nguyên securityContext và probe, đừng dùng `$patch: replace`). `rollout status`, rồi chạy lại hai lệnh đọc của t1: Pod mới còn volume token không?",
      },
      {
        id: "t5",
        text: "`k -n ckad create token cfg-reader --duration=10m`, giải phần payload của JWT (phần giữa hai dấu chấm, base64url) và đọc `aud`, `sub`, `iat`, `exp`. Ghi `TOKEN_AUD=<audience>` vào `~/drills/d10/answers.env`.",
      },
      {
        id: "t6",
        text: "**Tình huống hỏng.** Namespace `ckad-adm` có ba lớp chặn. Apply từng tệp `~/ckad/d10/rejected/{privileged,third-pod,big-cpu}.yaml` (không sửa ba tệp này), đọc lời từ chối và ghi vào `answers.env` tên admission plugin đã từ chối: `ADM_PRIVILEGED=`, `ADM_THIRD_POD=`, `ADM_BIG_CPU=`, mỗi giá trị là một trong `PodSecurity`, `ResourceQuota`, `LimitRanger`. Rồi viết bản sửa ở `~/ckad/d10/fixed/` cùng tên tệp, sửa đúng chỗ đã bị từ chối: Pod (giữ tên, image) cho lỗi của manifest; còn lỗi không do Pod thì bản sửa là object thật sự cần đổi. Kiểm từng bản sửa bằng `k apply --dry-run=server -f fixed/<tệp>`, không apply thật.",
      },
      { id: "t7", text: "Trên Mac: `./labs/lab verify ckad d10` phải đạt 5/5." },
    ],
    hints: [
      "Cú pháp tên của SA khi impersonate: `system:serviceaccount:<namespace>:<tên>` (số ít `serviceaccount`; group của mọi SA là `system:serviceaccounts`). `can-i` trả `no` và mã thoát 1 khi bị từ chối, nên trong vòng lặp shell thêm `|| true`.",
      "`k create rolebinding cfg-reader --role=cfg-reader --serviceaccount=ckad:cfg-reader`: `--serviceaccount` nhận `<namespace>:<tên>`; `--user`/`--group` là cho người dùng của s35.",
      "Trong container, `curl -sS --cacert $SA/ca.crt -H \"Authorization: Bearer $(cat $SA/token)\" \"https://kubernetes.default.svc/api/v1/namespaces/ckad/configmaps?pretty=false\"` với `SA=/var/run/secrets/kubernetes.io/serviceaccount`. Thêm `?pretty=false` vì apiserver thụt lề JSON khi gặp curl (đo). Image curl có user `curl_user` không phải số: `runAsNonRoot: true` mà không `runAsUser` thì Pod kẹt `CreateContainerConfigError`: `container has runAsNonRoot and image has non-numeric user (curl_user), cannot verify user is non-root` (đo); đặt `runAsUser: 100` (uid của `curl_user`, đo bằng `id`).",
      "`automountServiceAccountToken` có ở cả ServiceAccount và `spec` của Pod; cấp Pod thắng. Pod đang chạy không đổi SA được (trường bất biến): với Deployment thì đổi template và để nó rollout.",
      "Giải payload bằng jq (có trên cka-cp): `jq -R 'split(\".\")[1] | gsub(\"-\"; \"+\") | gsub(\"_\"; \"/\") | @base64d | fromjson' token.txt`. base64url dùng `-` và `_` thay cho `+` và `/`, nên đổi lại trước khi `@base64d`.",
      "Lời từ chối của admission không ghi tên plugin. Nhận qua lý do: `violates PodSecurity` → PodSecurity; `maximum cpu usage per Container` (hay `minimum …`, `… limit to request ratio`) → LimitRanger; `exceeded quota` → ResourceQuota. `k -n ckad-adm describe quota,limitrange` và `k get ns ckad-adm --show-labels` cho thấy ba lớp chặn.",
      "Sửa privileged.yaml hay big-cpu.yaml xong, dry-run lại vẫn bị từ chối, nhưng lần này bởi ResourceQuota (quota đầy là cố ý): admission dừng ở plugin đầu tiên từ chối, nên lời mới nghĩa là PodSecurity hay LimitRanger đã nhận. Với third-pod.yaml, Pod không có gì sai.",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, containerd, Calico, sau \`begin ckad d10\`); tên Pod, UID và giờ của bạn sẽ khác. Mọi lệnh chạy trên cka-cp với \`alias k=kubectl\`, trong \`~/ckad/d10\`.

**1. Lúc vào buổi**

\`\`\`bash
k -n ckad get sa
# NAME      AGE
# default   8h
k -n ckad get pod -l app=hello -o jsonpath='{range .items[*]}{.metadata.name} {.spec.serviceAccountName} {.spec.volumes[*].name}{"\\n"}{end}'
# hello-5fbfdb689b-svqcg default applog kube-api-access-4lz8k
k auth can-i list configmaps -n ckad --as system:serviceaccount:ckad:cfg-reader
# no
\`\`\`

Template của hello chỉ khai volume \`applog\`; \`kube-api-access-4lz8k\` do admission ServiceAccount thêm vào Pod.

**2. ServiceAccount, Role, RoleBinding**

\`\`\`bash
k -n ckad create serviceaccount cfg-reader
# serviceaccount/cfg-reader created
k -n ckad create role cfg-reader --verb=get,list,watch --resource=configmaps
# role.rbac.authorization.k8s.io/cfg-reader created
k -n ckad create rolebinding cfg-reader --role=cfg-reader --serviceaccount=ckad:cfg-reader
# rolebinding.rbac.authorization.k8s.io/cfg-reader created
for q in "list configmaps -n ckad" "get secrets -n ckad" "delete configmaps -n ckad" "list configmaps -n default" "list pods -n ckad"; do
  echo "$q: $(k auth can-i $q --as system:serviceaccount:ckad:cfg-reader || true)"
done
# list configmaps -n ckad: yes
# get secrets -n ckad: no
# delete configmaps -n ckad: no
# list configmaps -n default: no
# list pods -n ckad: no
\`\`\`

Lời giải tự động dùng \`create … --dry-run=client -o yaml | k apply -f -\` để chạy lại được. Viết Role bằng YAML (\`verbs: ["watch", "list", "get"]\`, thứ tự nào cũng được) cũng đạt (đo).

**3. Pod api-reader**

\`~/ckad/d10/api-reader.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: api-reader
  namespace: ckad
  labels:
    app: api-reader
spec:
  serviceAccountName: cfg-reader
  terminationGracePeriodSeconds: 5
  securityContext:
    runAsNonRoot: true
    runAsUser: 100
    runAsGroup: 101
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: reader
    image: curlimages/curl:8.23.0
    command: ["sh", "-c"]
    args:
    - |
      SA=/var/run/secrets/kubernetes.io/serviceaccount
      while true; do
        out=$(curl -sS --max-time 10 --cacert $SA/ca.crt -H "Authorization: Bearer $(cat $SA/token)" "https://kubernetes.default.svc/api/v1/namespaces/ckad/configmaps?pretty=false" 2>&1)
        echo "$(date -u +%FT%TZ) configmaps: $(echo "$out" | grep -o '"metadata":{"name":"[^"]*"' | cut -d'"' -f6 | tr '\\n' ' ')$(echo "$out" | grep -oE '"reason":"[^"]*"|^curl: .*')"
        sleep 30
      done
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop: ["ALL"]
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
\`\`\`

\`\`\`bash
k apply -f api-reader.yaml
# pod/api-reader created
k -n ckad wait --for=condition=Ready pod/api-reader
# pod/api-reader condition met
k -n ckad get pod api-reader -o jsonpath='{.spec.serviceAccountName} {.spec.volumes[*].name}{"\\n"}'
# cfg-reader kube-api-access-grtfv
k -n ckad logs api-reader
# 2026-11-30T08:43:27Z configmaps: crashy-config dev-kz-config-ht2mt4mmcm hello-config kube-root-ca.crt
k -n ckad exec api-reader -- id
# uid=100(curl_user) gid=101(curl_group) groups=101(curl_group)
\`\`\`

Mỗi dòng log là một lần gọi API bằng token của \`cfg-reader\`. Gọi \`secrets\` bằng cùng token thì nhận \`{"kind":"Status",…,"message":"secrets is forbidden: User \\"system:serviceaccount:ckad:cfg-reader\\" cannot list resource \\"secrets\\" …","reason":"Forbidden",…,"code":403}\` (đo). \`k top\` đo Pod này 0m CPU, 8Mi.

**4. hello không token**

\`~/ckad/d10/sa-hello.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: hello
  namespace: ckad
automountServiceAccountToken: false
\`\`\`

\`\`\`bash
k apply -f sa-hello.yaml
# serviceaccount/hello created
k -n ckad set serviceaccount deploy/hello hello
# deployment.apps/hello serviceaccount updated
k -n ckad rollout status deploy/hello
# Waiting for deployment "hello" rollout to finish: 1 old replicas are pending termination...
# deployment "hello" successfully rolled out
k -n ckad get pod -l app=hello -o jsonpath='{range .items[*]}{.metadata.name} {.spec.serviceAccountName} {.spec.volumes[*].name}{"\\n"}{end}'
# hello-7778768c98-t9dzj hello applog
k -n ckad exec deploy/hello -c hello -- ls /var/run/secrets/kubernetes.io/serviceaccount
# ls: cannot access '/var/run/secrets/kubernetes.io/serviceaccount': No such file or directory
# command terminated with exit code 2
\`\`\`

\`set serviceaccount\` chỉ đổi \`serviceAccountName\` nên securityContext của d09 và probe của d08 còn nguyên (verify d09 sau buổi: 5/5).

**5. Token**

\`\`\`bash
k -n ckad create token cfg-reader --duration=10m > token.txt
jq -R 'split(".")[1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson | {aud, sub, iat, exp}' token.txt
# {
#   "aud": [
#     "https://kubernetes.default.svc.cluster.local"
#   ],
#   "sub": "system:serviceaccount:ckad:cfg-reader",
#   "iat": 1796028156,
#   "exp": 1796028756
# }
echo TOKEN_AUD=https://kubernetes.default.svc.cluster.local >> ~/drills/d10/answers.env
\`\`\`

\`exp - iat = 600\` giây, đúng \`--duration=10m\`. Audience khớp cờ \`--service-account-issuer=https://kubernetes.default.svc.cluster.local\` của Pod kube-apiserver (\`k -n kube-system get pod -l component=kube-apiserver -o yaml | grep -E 'issuer|audiences'\`; cluster này không đặt \`--api-audiences\`).

**6. Ba lỗi admission**

\`\`\`bash
for f in privileged third-pod big-cpu; do k apply --dry-run=server -f rejected/$f.yaml; done
# Error from server (Forbidden): error when creating "rejected/privileged.yaml": pods "privileged" is forbidden: violates PodSecurity "baseline:latest": privileged (container "tools" must not set securityContext.privileged=true)
# Error from server (Forbidden): error when creating "rejected/third-pod.yaml": pods "third-pod" is forbidden: exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2
# Error from server (Forbidden): error when creating "rejected/big-cpu.yaml": pods "big-cpu" is forbidden: maximum cpu usage per Container is 100m, but limit is 200m
cat >> ~/drills/d10/answers.env <<'EOF'
ADM_PRIVILEGED=PodSecurity
ADM_THIRD_POD=ResourceQuota
ADM_BIG_CPU=LimitRanger
EOF
\`\`\`

Dry-run không đổi \`used\` của quota (vẫn \`pods: 2/2\` sau ba lệnh, đo). Bản sửa: \`fixed/privileged.yaml\` bỏ \`securityContext.privileged\` (baseline cho phép busybox chạy root, chỉ cấm privileged):

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: privileged
  namespace: ckad-adm
  labels:
    app: privileged
spec:
  containers:
  - name: tools
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
\`\`\`

\`fixed/big-cpu.yaml\` hạ \`limits.cpu\` xuống dưới max 100m của LimitRange:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: big-cpu
  namespace: ckad-adm
  labels:
    app: big-cpu
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources:
      requests:
        cpu: 50m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
\`\`\`

\`third-pod.yaml\` không sai gì: chỗ cần sửa là quota, nên \`fixed/third-pod.yaml\` là ResourceQuota với \`pods\` lớn hơn số Pod đang dùng:

\`\`\`yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: adm-quota
  namespace: ckad-adm
spec:
  hard:
    pods: "3"
\`\`\`

\`\`\`bash
for f in privileged big-cpu third-pod; do k apply --dry-run=server -f fixed/$f.yaml; done
# Error from server (Forbidden): error when creating "fixed/privileged.yaml": pods "privileged" is forbidden: exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2
# Error from server (Forbidden): error when creating "fixed/big-cpu.yaml": pods "big-cpu" is forbidden: exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2
# resourcequota/adm-quota configured (server dry run)
\`\`\`

Hai Pod đã sửa giờ chỉ còn vướng ResourceQuota, plugin chạy cuối: PodSecurity và LimitRanger đã nhận. Đó là đích của buổi (verify chấp nhận đúng lời đó cho hai tệp này). Đừng apply bản sửa quota thật: quota thành 3 thì \`third-pod.yaml\` gốc được nhận, và verify (suy đáp án từ lời từ chối thật của ba tệp gốc) đỏ \`rejected/third-pod.yaml gốc được nhận\` (đo); trả lại bằng \`k -n ckad-adm patch resourcequota adm-quota -p '{"spec":{"hard":{"pods":"2"}}}'\`.

Lời giải tự động: \`labs/ckad/sessions/d10/apply.sh\` (chạy \`setup.sh\` rồi \`files/solve.sh\`; tệp đề ở \`labs/ckad/sessions/d10/files/rejected/\`).`,
    exam: {
      patterns: [
        "\"Tạo ServiceAccount S trong N; Deployment D phải chạy bằng S\" — `k -n N create sa S`, `k -n N set serviceaccount deploy/D S` (hay sửa `spec.template.spec.serviceAccountName`), `k -n N rollout status deploy/D`.",
        "\"Pod P không được mount token của ServiceAccount\" — `automountServiceAccountToken: false` ở `spec` của Pod (hay ở SA); Pod trần: `k get pod P -o yaml > p.yaml`, sửa, `k replace --force -f p.yaml`; kiểm `ls /var/run/secrets/kubernetes.io/serviceaccount`.",
        "\"S chỉ được đọc (get/list/watch) ConfigMap trong N\" — `k -n N create role R --verb=get,list,watch --resource=configmaps`, `k -n N create rolebinding R --role=R --serviceaccount=N:S`; kiểm `k auth can-i list configmaps -n N --as system:serviceaccount:N:S`.",
        "\"Ghi vào tệp T kết quả: S có được xoá Pod trong N không?\" — `k auth can-i delete pods -n N --as system:serviceaccount:N:S > T` (in `yes`/`no`).",
        "\"Pod trong F không tạo được trong N; sửa cho tạo được\" — `k apply -f F`, đọc lý do: `violates PodSecurity` → sửa securityContext; `maximum cpu usage per Container` → sửa resources theo LimitRange (`k -n N describe limitrange`); `exceeded quota` → `k -n N describe quota`, giảm requests hay dọn Pod, quota là việc của người giữ namespace.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 6 phút, namespace `ckad`: SA `drill-sa` chỉ được `get` Pod (Role `drill-get`). Kiểm bằng `can-i` `get`/`list`/`delete pods`. Rồi từ cka-cp gọi thẳng apiserver bằng curl với token của `drill-sa` (`create token`): `GET` một Pod hello theo tên, `GET` danh sách Pod, và `GET` lại Pod đó bằng token xin với `--audience=drill`. Ghi ba mã HTTP, giải thích, xoá ba object.",
          timeLimitMin: 6,
          solution: `\`\`\`bash
k -n ckad create sa drill-sa
k -n ckad create role drill-get --verb=get --resource=pods
k -n ckad create rolebinding drill-get --role=drill-get --serviceaccount=ckad:drill-sa
for q in "get pods" "list pods" "delete pods"; do echo "$q: $(k auth can-i $q -n ckad --as system:serviceaccount:ckad:drill-sa)"; done
# get pods: yes
# list pods: no
# delete pods: no
API=$(k config view --minify -o jsonpath='{.clusters[0].cluster.server}')
P=$(k -n ckad get pod -l app=hello -o jsonpath='{.items[0].metadata.name}')
T=$(k -n ckad create token drill-sa --duration=10m)
curl -sk -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $T" $API/api/v1/namespaces/ckad/pods/$P; echo
# 200
curl -sk -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $T" $API/api/v1/namespaces/ckad/pods; echo
# 403
T2=$(k -n ckad create token drill-sa --duration=10m --audience=drill)
echo $T2 | jq -R 'split(".")[1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson | .aud'
# [
#   "drill"
# ]
curl -sk -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $T2" $API/api/v1/namespaces/ckad/pods/$P; echo
# 401
k -n ckad delete rolebinding,role drill-get
k -n ckad delete sa drill-sa
\`\`\`
Đo trên cka-cp với đúng các lệnh này: \`200\` (được \`get\` theo tên), \`403\` (danh sách là verb \`list\`, Role không có: authorization từ chối), \`401\` (token có \`aud: ["drill"]\`, apiserver chỉ nhận audience của nó: authentication từ chối, chưa tới RBAC). \`401\` là "không biết bạn là ai", \`403\` là "biết, nhưng không được". \`get\` và \`list\` là hai verb khác nhau: app chỉ đọc một ConfigMap theo tên thì \`get\` (thêm \`resourceNames\`) là đủ. Lab không chấm drill này.`,
        },
        {
          text: "Trong 4 phút, namespace `ckad-adm`: đoán trước rồi kiểm bằng `apply --dry-run=server` plugin nào từ chối (a) bản sao của `rejected/privileged.yaml` tên `drill-both` có thêm `limits.cpu: 200m`, (b) bản sao của `rejected/third-pod.yaml` tên `drill-nores` bỏ hẳn khối `resources`. Vì sao (b) không bị LimitRanger chặn? Xoá hai tệp nháp.",
          timeLimitMin: 4,
          solution: `\`\`\`bash
cd ~/ckad/d10
sed -e 's/name: privileged/name: drill-both/' -e 's/cpu: 50m/cpu: 200m/' rejected/privileged.yaml > drill-both.yaml
sed -e 's/name: third-pod/name: drill-nores/' -e '/resources:/,$d' rejected/third-pod.yaml > drill-nores.yaml
k apply --dry-run=server -f drill-both.yaml
# Error from server (Forbidden): error when creating "drill-both.yaml": pods "drill-both" is forbidden: maximum cpu usage per Container is 100m, but limit is 200m
k apply --dry-run=server -f drill-nores.yaml
# Error from server (Forbidden): error when creating "drill-nores.yaml": pods "drill-nores" is forbidden: exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2
k -n ckad-adm get limitrange adm-limits -o jsonpath='{.spec.limits[0]}'; echo
# {"default":{"cpu":"100m"},"defaultRequest":{"cpu":"100m"},"max":{"cpu":"100m"},"type":"Container"}
rm drill-both.yaml drill-nores.yaml
\`\`\`
Đo trên cka-cp với đúng các lệnh này: (a) vi phạm cả LimitRanger lẫn PodSecurity nhưng chỉ được báo LimitRanger, vì trong pha validating LimitRanger đứng trước PodSecurity, và ResourceQuota luôn cuối; sửa limits xong bạn mới thấy lỗi PodSecurity. (b) không khai resources: pha mutating của LimitRanger điền \`default\`/\`defaultRequest\`; LimitRange chỉ khai \`max\` nên apiserver lấy \`max\` làm mặc định (100m, xem jsonpath), Pod qua LimitRanger rồi gặp quota. Đọc lỗi admission là đọc lớp đầu tiên đã chặn, không phải mọi lớp. Lab không chấm drill này.`,
        },
      ],
    },
    tips: [
      "`k auth can-i --list -n N --as system:serviceaccount:N:S` in mọi quyền của SA trong namespace: nhanh hơn hỏi từng câu khi đề hỏi \"S làm được gì\".",
      "Tạo Role/RoleBinding bằng lệnh imperative rồi `-o yaml --dry-run=client > f.yaml` nếu đề cần tệp: ít gõ sai `apiGroups: [\"\"]` hơn viết tay.",
      "`k create token S --duration=10m` không tạo object nào và không cần xoá; token cũ dạng Secret chỉ còn khi ai đó tạo tay Secret `kubernetes.io/service-account-token`.",
      "Gặp `is forbidden:` thì đọc nửa sau: `User \"…\" cannot <verb> resource` là RBAC (sửa Role/RoleBinding); `violates PodSecurity`, `exceeded quota`, `maximum … usage per Container` là admission (sửa manifest hay quota). Hai loại sửa ở hai chỗ khác nhau.",
      "Không biết namespace có những lớp chặn nào: `k get ns N --show-labels` (nhãn Pod Security), `k -n N describe quota`, `k -n N describe limitrange`.",
    ],
    outcome: {
      md: `\`cfg-reader\` có đúng quyền đọc ConfigMap của \`ckad\` và \`api-reader\` dùng nó qua token gắn tự động; hello chạy bằng SA riêng không có token; \`answers.env\` có audience của token và ba plugin admission; \`fixed/\` có ba bản sửa. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d10
\`\`\`

Verify đọc sự thật trên cluster, chạy khoảng 3 giây trên cluster đã khoẻ (đo). Dòng RBAC đòi Role \`cfg-reader\` đúng một rule (\`apiGroups [""]\`, \`resources [configmaps]\`, verbs đúng \`get\`, \`list\`, \`watch\` theo thứ tự nào cũng được, không \`resourceNames\`), RoleBinding trỏ đúng Role và đúng một subject là SA, rồi tự chạy năm câu \`auth can-i --as\`: \`verbs: ["*"]\`, \`resources: ["*"]\` và một ClusterRoleBinding \`view\` thêm cho SA đều đỏ (đo). Dòng api-reader đòi image \`curlimages/curl:8.23.0\`, resources nhỏ, SA \`cfg-reader\`, volume token tự động (tắt automount ở Pod này thì đỏ, đo), Ready, bản sao spec qua restricted (\`create --dry-run=server\` vào \`ckad-sec\`), và log trong 2 phút qua có danh sách ConfigMap. Dòng hello đòi template dùng SA \`hello\`, automount hiệu lực là tắt (ở SA hay ở template), Pod hiện tại không có volume token, \`2/2\`, vẫn qua restricted. Dòng admission so ba khoá \`ADM_*\` với plugin suy từ lời từ chối thật của \`apply --dry-run=server\` trên chính ba tệp \`rejected/\` (tệp bị sửa thì đỏ): đáp án đoán theo tên tệp chỉ đúng khi khớp lời thật; đo bằng cách nâng max của LimitRange lên 500m, \`big-cpu.yaml\` thành bị ResourceQuota từ chối và \`ADM_BIG_CPU=LimitRanger\` đỏ. Với \`fixed/\`: hai Pod phải giữ tên và image, PodSecurity và LimitRanger phải nhận (chỉ ResourceQuota còn được từ chối); \`fixed/third-pod.yaml\` để nguyên Pod thì đỏ \`chưa sửa đúng chỗ: Pod của đề không sai\` (dòng đỏ đo trên VM; câu chữ hiện tại thử bằng \`labs/tests/run.sh\`). Lời đỏ của các tệp \`fixed/\` chỉ chép lời từ chối thô (đúng lời \`kubectl apply\` in cho bạn), không bao giờ nêu tên plugin verify suy ra: đó là đáp án \`ADM_*\`. Tệp YAML sai hay thiếu thì dòng này đỏ với lý do \`YAML sai: …\`. Dòng cuối so \`TOKEN_AUD\` với audience đọc từ cờ của Pod kube-apiserver. Sau \`down\` + \`up\` vẫn đạt (đo: 5/5, 2 phút 34 giây sau \`up\` vì verify chờ apiserver và Pod Ready; verify d09 cũng 5/5): Pod trần \`api-reader\`, \`busy-*\` sống qua lần khởi động lại, Role, SA, quota nằm trong etcd, verify chờ tối đa 40 giây cho lần gọi API đầu tiên sau khi VM bật.

Verify không phân biệt được: bạn tạo Role bằng lệnh hay bằng YAML; tắt automount của hello ở SA hay ở template; giải token bằng jq hay bằng \`base64 -d\`; vòng lặp của api-reader in khác mẫu (chỉ cần có \`kube-root-ca.crt\`, ConfigMap luôn có trong \`ckad\`).`,
      verifyOutput: `lab: kiểm d10
  (chờ apiserver, shop và Pod hello, api-reader, busy-*, nếu đang khởi động: tối đa ~12 phút)
  ✓ ServiceAccount, Role (get/list/watch configmaps), RoleBinding cfg-reader; can-i --as cfg-reader: list configmaps được, còn lại bị từ chối
  ✓ Pod api-reader: SA cfg-reader, token gắn tự động, đạt restricted, Ready; log 2 phút qua có danh sách ConfigMap của ckad
  ✓ deploy/hello dùng SA hello, automount tắt: Pod không có token, 2/2, vẫn qua restricted
  ✓ ADM_*: plugin đã từ chối ba tệp đề (theo lời thật của dry-run); ba bản sửa trong fixed/ qua đúng chỗ
  ✓ TOKEN_AUD khớp audience apiserver cấp cho token; gốc còn khoẻ
  → 5/5 đạt`,
      projectDelta: "Mảnh project `app-sa`: app có ServiceAccount riêng với Role chỉ đủ dùng, Pod nào không gọi API thì không mang token, và bạn đọc được token (audience, hạn) cùng lời từ chối của admission để sửa đúng chỗ. Buổi d11 chuyển sang ConfigMap, Secret, resources và quota bấm giờ.",
    },
    review: [
      {
        q: "`kubectl auth can-i list configmaps -n ckad --as system:serviceaccount:ckad:cfg-reader` trả `no` dù SA `cfg-reader` chưa tồn tại. Vì sao không báo lỗi, và điều đó nhắc bạn gì khi kiểm quyền?",
        a: "`--as` là impersonation: apiserver chỉ hỏi authorizer (RBAC) xem chuỗi tên đó có được làm việc đó không, không kiểm SA có thật. RBAC gắn quyền theo tên subject, nên RoleBinding tạo trước SA vẫn có hiệu lực khi SA ra đời, và gõ sai tên SA trong `--as` cũng chỉ ra `no` lặng lẽ. Vì vậy kiểm cả câu phải `yes` (list configmaps) chứ không chỉ các câu phải `no`.",
      },
      {
        q: "Role có `verbs: [\"*\"]` trên `configmaps` vẫn cho api-reader chạy. Vấn đề là gì, và verify bắt nó thế nào?",
        a: "App có thêm `create`, `update`, `delete` ConfigMap: một lỗi hay một kẻ chiếm được Pod có thể xoá cấu hình của mọi app trong namespace. Verify không đọc ý định, nó chạy `can-i delete configmaps -n ckad --as …` và đòi `no` (đo: đỏ `can-i delete configmaps … = yes`), cùng với kiểm Role đúng một rule có verbs đúng `get, list, watch`. `resources: [\"*\"]` thì `get secrets` thành `yes`, cũng đỏ.",
      },
      {
        q: "Bạn đặt `automountServiceAccountToken: false` trên SA `hello` nhưng một đồng nghiệp thêm `automountServiceAccountToken: true` vào template của Deployment. Pod có token không? Còn api-reader thì vì sao phải để automount bật?",
        a: "Có: cấp Pod thắng cấp SA. Verify d10 tính automount hiệu lực (template trước, rồi SA) và đỏ khi Pod hello còn volume `kube-api-access-…`. api-reader thì cần token để gọi API, nên automount bật là đúng; tắt nó thì `cat: can't open …/token` và curl báo `--cacert` không có tệp (đo). Quy tắc: chỉ Pod gọi API mới mang token, và Pod đó có Role hẹp nhất.",
      },
      {
        q: "Token do `kubectl create token cfg-reader --duration=10m` cấp khác Secret token kiểu cũ ở những điểm nào? Gọi apiserver bằng token xin với `--audience=drill` thì sao?",
        a: "Token mới là bound token: có `exp` (ở đây `exp - iat = 600` giây), có `aud` (cluster này `https://kubernetes.default.svc.cluster.local`, đúng `--service-account-issuer`), không lưu trong etcd, token gắn vào Pod còn mất hiệu lực khi Pod bị xoá. Secret `kubernetes.io/service-account-token` kiểu cũ không hết hạn, không audience, ai đọc được Secret là dùng được mãi. Token `aud: [\"drill\"]` bị apiserver trả `401` (drill 1, đo): sai audience là lỗi authentication, chưa tới RBAC (`403`).",
      },
      {
        q: "`third-pod.yaml` bị từ chối với `exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2`. Sửa ở đâu? Và vì sao `fixed/privileged.yaml` đã bỏ privileged mà dry-run vẫn bị từ chối?",
        a: "Pod không sai: ResourceQuota là giới hạn của namespace, sửa đúng chỗ là quota (người giữ namespace nâng `pods`) hay dọn một Pod không còn dùng; đổi manifest Pod không giúp gì. `fixed/privileged.yaml` vẫn bị từ chối vì admission dừng ở plugin đầu tiên từ chối: trước PodSecurity chặn, giờ PodSecurity nhận và ResourceQuota (chạy cuối) chặn tiếp. Lời từ chối đổi plugin chính là bằng chứng bản sửa đúng.",
      },
    ],
  },
  // ───────────────────────────── d11 ─────────────────────────────
  {
    id: "d11",
    stage: "st-d4",
    title: "ConfigMap, Secret, resources và quota bấm giờ",
    durationMin: 75,
    domain: "environment",
    competencies: ["en-configmap", "en-secret", "en-resources", "en-quota"],
    requires: ["d10"],
    status: "published",
    pieces: [],
    goals: [
      "Tạo ConfigMap từ file, env-file và literal (một cái `immutable`), Secret từ literal, trong vài phút và không tra.",
      "Nạp chúng vào Pod bằng `envFrom` có `prefix`, `valueFrom` và một tệp duy nhất bằng `items` + `subPath`, rồi kiểm từ bên trong container.",
      "Đặt ResourceQuota và LimitRange cho namespace mới, để LimitRange điền resources mặc định, và đọc lời từ chối của quota để biết tài nguyên nào vượt.",
    ],
    skills: [
      { skill: "k-cm-from-file", level: "Gõ được không tra" },
      { skill: "k-secret-envfrom", level: "Viết được không tra" },
      { skill: "k-subpath-immutable", level: "Viết được không tra" },
      { skill: "k-quota-new-namespace", level: "Viết được không tra" },
    ],
    uses: ["k-admission-errors"],
    foundation: null,
    mindset: `CKA s12 (ConfigMap và Secret), s17 (requests, limits, QoS và JVM) và s18 (Namespace, LimitRange, ResourceQuota) đã dạy nền. Buổi này không dạy lại: nó là bản bấm giờ theo kiểu đề CKAD, trên một namespace mới \`ckad-cfg\`, với đủ ba nguồn của ConfigMap (literal, file, env-file), \`items\`, \`subPath\`, \`immutable\`, và một quota đặt sẵn bẫy. Mục tiêu là làm đúng mà nhanh: mỗi dạng câu khoảng 6 phút.

**ConfigMap và Secret là \`application.properties\` tách khỏi image.** Cùng một image Spring Boot chạy ở dev và prod chỉ khác cấu hình: Spring đọc tệp ở \`/etc/app/\` (\`spring.config.additional-location=file:/etc/app/\`) và biến môi trường (\`DB_HOST\` khớp \`db.host\` theo relaxed binding). Ba nguồn tạo ConfigMap cho ba hình dạng khác nhau, đo trên \`ckad-cfg\`:
- \`--from-file=app.properties\`: một key tên là tên tệp, giá trị là cả tệp, giữ từng byte (verify so sha256 của tệp trong container với tệp đề).
- \`--from-env-file=db.env\`: mỗi dòng \`KHOÁ=giá-trị\` thành một key; dòng trống và dòng \`#\` bị bỏ; giá trị giữ nguyên sau dấu \`=\` đầu tiên, kể cả khoảng trắng: \`JAVA_OPTS\` là \`-Xmx64m -Dfile.encoding=UTF-8\`. Nháy cũng giữ nguyên, không bị bỏ như trong shell.
- \`--from-literal=FEATURE_X=on\`: từng cặp gõ tay.

Lỗi hay gặp khi vội: \`--from-file=db.env\` thay cho \`--from-env-file\` cho một key duy nhất \`db.env\` chứa cả tệp; \`envFrom\` khi đó không có biến \`DB_HOST\` nào (verify đỏ \`app-env có một key db.env\`, đo).

**Secret chỉ là base64, và base64 đúng một lần.** \`k create secret generic db-cred --from-literal=password=…\` tự mã base64; trong YAML, \`data:\` đòi giá trị đã mã, còn \`stringData:\` nhận chuỗi thô và apiserver mã giúp. Mã tay rồi đưa vào \`--from-literal\` (hay vào \`stringData\`) là mã hai lần: \`k get secret -o jsonpath='{.data.username}'\` ra \`YzJodmNBPT0=\` thay vì \`c2hvcA==\`, và app nhận chuỗi base64 làm mật khẩu. Verify đỏ \`username, password bị mã base64 hai lần\` (đo). \`envFrom\` với \`prefix: DB_\` ghép tiền tố vào tên key nguyên dạng: \`DB_username\`, \`DB_password\` (key viết thường giữ viết thường).

**\`items\` chọn tệp, \`subPath\` gắn đúng một tệp.** Mount cả volume ConfigMap vào \`/etc/app\` thì thư mục đó của image bị che hết (image Java thật thường có sẵn tệp ở đó), và \`app.properties\` là symlink \`..data/app.properties\` (đo: \`ls -la /etc/app\` thấy \`..data -> ..2026_11_30_…\`). \`items\` (key \`app.properties\` → path \`app.properties\`) cộng \`mountPath: /etc/app/app.properties\` với \`subPath: app.properties\` chỉ gắn một tệp thường, phần còn lại của \`/etc/app\` không đổi. Cái giá: tệp gắn bằng \`subPath\` không bao giờ nhận cập nhật. Đo ở drill 1: sửa ConfigMap thì bản mount cả thư mục đổi sau 73 giây (kubelet đồng bộ theo chu kỳ), bản \`subPath\` vẫn giá trị cũ cho tới khi Pod tạo lại; biến môi trường cũng chỉ đọc lúc container khởi động.

**\`immutable: true\` là hợp đồng "không bao giờ sửa".** apiserver từ chối mọi thay đổi \`data\` (\`The ConfigMap "app-flags" is invalid: data: Forbidden: field is immutable …\`, đo) và cả việc bỏ cờ đó. Đổi lại kubelet không phải watch ConfigMap đó nữa: cluster có hàng nghìn Pod mount ConfigMap thì đó là bớt tải thật cho apiserver. Muốn đổi cờ thì tạo ConfigMap tên mới (đúng cách hậu tố hash của Kustomize ở d06) và rollout Pod. \`k create configmap\` không có cờ \`--immutable\` (đo), nên viết YAML hay thêm \`immutable: true\` vào bản \`--dry-run=client -o yaml\`.

**LimitRange điền mặc định, ResourceQuota đếm tổng.** Quota có giới hạn CPU/bộ nhớ thì mọi Pod mới phải khai đủ các resources đó. Đo trên \`ckad-cfg\` lúc mới có quota, chưa có LimitRange: \`pods "nores" is forbidden: failed quota: cfg-quota: must specify limits.cpu for: nores; limits.memory for: nores; requests.cpu for: nores; requests.memory for: nores\`. LimitRange \`cfg-limits\` sửa chuyện đó ở pha mutating: Pod không khai resources được điền \`10m/16Mi\` – \`50m/32Mi\` và mang annotation \`kubernetes.io/limit-ranger: LimitRanger plugin set: cpu, memory request for container app; cpu, memory limit for container app\` (verify dựa vào annotation này để biết resources do LimitRange điền chứ không phải bạn khai). LimitRange chỉ áp cho Pod tạo sau nó, nên tạo nó trước \`cfg-app\`. Giống một \`@ConfigurationProperties\` có giá trị mặc định: không khai thì vẫn có số, còn quota là ngân sách cả namespace.

**Đọc lời từ chối của quota.** \`hungry.yaml\` xin \`requests.memory: 300Mi\` trong khi quota cho 256Mi: \`exceeded quota: cfg-quota, requested: requests.memory=300Mi, used: requests.memory=16Mi, limited: requests.memory=256Mi\` (đo). Tài nguyên vượt là tên đứng sau \`requested:\`; lời chỉ liệt kê tài nguyên vượt, không liệt kê cái còn chỗ (\`limits.memory\` 300Mi vẫn dưới 512Mi). Tệp đề khai cả \`limits.memory: 300Mi\` là có lý do: bỏ limits thì LimitRange điền limit mặc định 32Mi, nhỏ hơn request, và Pod bị chặn ở bước validation trước khi tới quota: \`The Pod "hungry" is invalid: spec.containers[0].resources.requests: Invalid value: "300Mi": must be less than or equal to memory limit of 32Mi\` (đo). Quota chấm trước khi apiserver kiểm trùng tên: khi Pod \`hungry\` bản 32Mi đã chạy, \`k create --dry-run=server -f hungry.yaml\` vẫn ra đúng lời quota (\`used\` thành 48Mi), còn \`k apply --dry-run=server\` thì thành lời \`pod updates may not change fields\` vì apply coi đó là sửa Pod đang có (đo). Verify dùng \`create --dry-run=server\` trên chính tệp gốc để suy đáp án.`,
    refs: [
      { label: "CKAD Study Guide, chương 19 (ConfigMaps và Secrets)", href: "#/docs/ckadbook-19" },
      { label: "CKAD Study Guide, chương 18 (Resource Requirements, Limits và Quotas)", href: "#/docs/ckadbook-18" },
      { label: "Bài lộ trình CKAD: ConfigMaps từ literal/file/env-file", href: "#/roadmap/ckad/w4-1" },
      { label: "Bài lộ trình CKAD: Secrets, base64, inject qua env và volume", href: "#/roadmap/ckad/w4-2" },
      { label: "Bài lộ trình CKAD: LimitRange và ResourceQuota theo namespace", href: "#/roadmap/ckad/w4-4" },
      { label: "CKA s12: ConfigMap và Secret (buổi mượn)", href: "#/practice/cka/s12" },
      { label: "CKA s17: requests, limits, QoS và JVM (buổi mượn)", href: "#/practice/cka/s17" },
      { label: "CKA s18: Namespace, LimitRange và ResourceQuota (buổi mượn)", href: "#/practice/cka/s18" },
      { label: "kubernetes.io: Configure a Pod to Use a ConfigMap", href: "https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/" },
      { label: "kubernetes.io: Secrets", href: "https://kubernetes.io/docs/concepts/configuration/secret/" },
      { label: "kubernetes.io: Resource Quotas", href: "https://kubernetes.io/docs/concepts/policy/resource-quotas/" },
      { label: "kubernetes.io: Limit Ranges", href: "https://kubernetes.io/docs/concepts/policy/limit-range/" },
    ],
    stateIn: "Đầu ra d10 (`./labs/lab verify ckad d10` đạt 5/5): trong `ckad` có ServiceAccount, Role `cfg-reader`, Pod `api-reader`, `deploy/hello` dùng SA `hello`; namespace `ckad-adm`, `ckad-sec`; `~/drills/d10/answers.env`. Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d10`. Rồi `./labs/lab begin ckad d11`: kiểm đầu vào bằng verify của d10, `setup.sh` kiểm image busybox:1.37 trên cka-w1, cka-w2, chép ba tệp đề `~/ckad/d11/{app.properties,db.env,hungry.yaml}` (luôn ghi đè), tạo `~/drills/d11` và xoá `~/drills/d11/answers.env` của lần trước. Lần đầu nó sinh mật khẩu DB 16 ký tự (lưu ở `/root/.lab/ckad-d11/password`, root 0600; các lần `begin` sau giữ nguyên) và in vào `~/ckad/d11/README.txt`. Namespace `ckad-cfg` được tạo trống với nhãn dấu `ckad.devprep.io/d11-setup=1`; đã có dấu thì `begin` giữ nguyên mọi thứ bạn đã làm trong đó. Muốn làm lại từ đầu: `k delete ns ckad-cfg` rồi `begin` lại. Đo `free -m` lúc bắt đầu: cka-w2 463 MiB available, trên ngưỡng 300 MiB, nên không thu nhỏ gì.",
    stateOut: "Namespace `ckad-cfg` (nhãn dấu setup, không nhãn Pod Security) có: ConfigMap `app-config` (key `app.properties`), `app-env` (bốn key của `db.env`), `app-flags` (`FEATURE_X=on`, immutable); Secret `db-cred` (`username`, `password`); ResourceQuota `cfg-quota` (requests 200m/256Mi, limits 400m/512Mi, 4 Pod) và LimitRange `cfg-limits` (mặc định 10m/16Mi – 50m/32Mi); Pod trần `cfg-app` (busybox, resources do LimitRange điền) và `hungry` (32Mi); quota dùng 20m/48Mi – 100m/64Mi, 2 Pod. `~/drills/d11/answers.env` có `QUOTA_REJECT`; bản nháp ở `~/ckad/d11/`. Không thêm gì vào `ckad`: object của d01–d10 không đổi, `./labs/lab verify ckad d09` và `d10` vẫn 5/5.",
    tasks: [
      {
        id: "t1",
        text: "Trên Mac: `./labs/lab begin ckad d11`. Trên cka-cp: `cat ~/ckad/d11/README.txt` (mật khẩu DB ở dòng `password=`), xem `~/ckad/d11/app.properties` và `db.env`, `k get ns ckad-cfg --show-labels`. Từ đây bấm giờ: mỗi câu dưới đây khoảng 6 phút. Bước đọc này không chấm.",
      },
      {
        id: "t2",
        text: "Trong `ckad-cfg`, tạo ba ConfigMap: `app-config` từ tệp `~/ckad/d11/app.properties` (key `app.properties`); `app-env` từ env-file `~/ckad/d11/db.env` (mỗi dòng một key); `app-flags` có `FEATURE_X=on` và không ai sửa được (`immutable: true`). Thử sửa `app-flags` một lần để thấy lời từ chối.",
      },
      {
        id: "t3",
        text: "Trong `ckad-cfg`, tạo Secret generic `db-cred` từ literal: `username=shop`, `password=<mật khẩu trong README.txt>`. Kiểm: giải base64 của `.data.username` phải ra `shop`.",
      },
      {
        id: "t4",
        text: "Trong `ckad-cfg`, trước khi có Pod nào: ResourceQuota `cfg-quota` với `requests.cpu: 200m`, `requests.memory: 256Mi`, `limits.cpu: 400m`, `limits.memory: 512Mi`, `pods: \"4\"`; LimitRange `cfg-limits` cho container: default request `cpu: 10m`, `memory: 16Mi`, default limit `cpu: 50m`, `memory: 32Mi`. Có quota mà chưa có LimitRange, thử `k -n ckad-cfg run nores --image=busybox:1.37 --dry-run=server -- sleep 1` để thấy vì sao cần LimitRange.",
      },
      {
        id: "t5",
        text: "Viết `~/ckad/d11/cfg-app.yaml`: Pod trần `cfg-app` trong `ckad-cfg`, một container `app` image `busybox:1.37`, lệnh `sleep 86400`, **không** khai resources (để LimitRange điền). Nạp: `envFrom` Secret `db-cred` với `prefix: DB_` và ConfigMap `app-env`; biến `FEATURE_X` lấy bằng `valueFrom.configMapKeyRef` từ `app-flags`; `app-config` mount đúng một tệp `/etc/app/app.properties` bằng `items` + `subPath`. Apply, chờ Ready, rồi `exec` kiểm `env` (`DB_username`, `DB_password`, các biến của `db.env`, `FEATURE_X`), `ls -l /etc/app` và resources của Pod.",
      },
      {
        id: "t6",
        text: "**Tình huống hỏng.** `k apply -f ~/ckad/d11/hungry.yaml` bị từ chối. Đọc lời từ chối, ghi tên tài nguyên đã vượt quota (đúng như trong lời, sau `requested:`) vào `~/drills/d11/answers.env` dạng `QUOTA_REJECT=<tài nguyên>`. Đừng sửa `hungry.yaml`: viết bản sửa ra `~/ckad/d11/hungry-32.yaml` (Pod `hungry`, requests và limits bộ nhớ 32Mi, giữ image), apply, chờ Ready, `k -n ckad-cfg describe quota cfg-quota`.",
      },
      { id: "t7", text: "Trên Mac: `./labs/lab verify ckad d11` phải đạt 5/5." },
    ],
    hints: [
      "`k create configmap app-env --from-env-file=db.env`, không phải `--from-file=db.env`: bản sau cho một key tên `db.env`. Kiểm nhanh bằng `k -n ckad-cfg get cm app-env -o jsonpath='{.data}'; echo`.",
      "`k create configmap` không có cờ `--immutable`: `k -n ckad-cfg create cm app-flags --from-literal=FEATURE_X=on --dry-run=client -o yaml > app-flags.yaml`, thêm dòng `immutable: true` ở cấp cao nhất (ngang `data:`), rồi `k apply -f`. Trong YAML viết `FEATURE_X: \"on\"` có nháy cho chắc giá trị là chuỗi.",
      "`--from-literal=password=\"$PW\"` nhận chuỗi thô, kubectl tự mã base64. Đừng `echo -n … | base64` trước. Viết YAML thì dùng `stringData:` cho chuỗi thô, hoặc `data:` với giá trị mã đúng một lần.",
      "Quota không có lệnh tạo LimitRange đi kèm: `k create quota cfg-quota --hard=requests.cpu=200m,requests.memory=256Mi,limits.cpu=400m,limits.memory=512Mi,pods=4`, còn LimitRange phải viết YAML (`k explain limitrange.spec.limits`: `default` là limit mặc định, `defaultRequest` là request mặc định).",
      "Khung Pod nhanh: `k -n ckad-cfg run cfg-app --image=busybox:1.37 --dry-run=client -o yaml -- sleep 86400 > cfg-app.yaml`, xoá dòng `resources: {}`, thêm `envFrom`, `env`, `volumeMounts`, `volumes`. Trong `envFrom`, `prefix` đứng ngang `secretRef`, không nằm trong nó.",
      "`mountPath: /etc/app/app.properties` mà thiếu `subPath` thì kubelet tạo thư mục `/etc/app/app.properties/` chứa tệp; `mountPath: /etc/app` không `subPath` thì che cả thư mục. Đúng là cả hai: đường dẫn tệp và `subPath: app.properties` khớp `path` trong `items`.",
      "Lời từ chối của quota có dạng `exceeded quota: <tên quota>, requested: <tài nguyên>=<lượng>, used: …, limited: …`. Pod sửa phải dưới phần còn lại của quota (`k -n ckad-cfg describe quota` cột Used/Hard).",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, containerd, Calico, sau \`begin ckad d11\`); mật khẩu, UID và giờ của bạn sẽ khác. Mọi lệnh chạy trên cka-cp với \`alias k=kubectl\`, trong \`~/ckad/d11\`. Thời gian ở mỗi bước là ước lượng khi gõ theo lời giải (lệnh tự chạy dưới 6 giây mỗi bước, đo).

**1. Đọc đề**

\`\`\`bash
cd ~/ckad/d11
cat db.env
# # env-file: mỗi dòng KHOÁ=giá-trị; dòng bắt đầu bằng # và dòng trống bị bỏ qua
# DB_HOST=postgres.shop.svc.cluster.local
# DB_PORT=5432
# DB_NAME=shop
#
# JAVA_OPTS=-Xmx64m -Dfile.encoding=UTF-8
k get ns ckad-cfg --show-labels
# NAME       STATUS   AGE   LABELS
# ckad-cfg   Active   12s   app.kubernetes.io/part-of=ckad,ckad.devprep.io/d11-setup=1,kubernetes.io/metadata.name=ckad-cfg
\`\`\`

**2. Ba ConfigMap (khoảng 4 phút)**

\`\`\`bash
k -n ckad-cfg create configmap app-config --from-file=app.properties
# configmap/app-config created
k -n ckad-cfg create configmap app-env --from-env-file=db.env
# configmap/app-env created
k -n ckad-cfg get configmap app-env -o jsonpath='{.data}'; echo
# {"DB_HOST":"postgres.shop.svc.cluster.local","DB_NAME":"shop","DB_PORT":"5432","JAVA_OPTS":"-Xmx64m -Dfile.encoding=UTF-8"}
\`\`\`

Dòng chú thích và dòng trống của \`db.env\` không thành key; \`JAVA_OPTS\` giữ cả khoảng trắng. \`~/ckad/d11/app-flags.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-flags
  namespace: ckad-cfg
data:
  FEATURE_X: "on"
immutable: true
\`\`\`

\`\`\`bash
k apply -f app-flags.yaml
# configmap/app-flags created
k -n ckad-cfg patch configmap app-flags -p '{"data":{"FEATURE_X":"off"}}'
# The ConfigMap "app-flags" is invalid: data: Forbidden: field is immutable when \`immutable\` is set
\`\`\`

**3. Secret (khoảng 2 phút)**

\`\`\`bash
PW=$(sed -n 's/^password=//p' README.txt)
k -n ckad-cfg create secret generic db-cred --from-literal=username=shop --from-literal=password="$PW"
# secret/db-cred created
k -n ckad-cfg get secret db-cred -o jsonpath='{.data.username}'; echo
# c2hvcA==
\`\`\`

\`c2hvcA==\` giải ra \`shop\`: mã đúng một lần. Viết bằng YAML với \`stringData: {username: shop, password: <mật khẩu>}\` cũng đạt (đo).

**4. Quota và LimitRange (khoảng 4 phút)**

\`\`\`bash
k -n ckad-cfg create quota cfg-quota --hard=requests.cpu=200m,requests.memory=256Mi,limits.cpu=400m,limits.memory=512Mi,pods=4
# resourcequota/cfg-quota created
k -n ckad-cfg run nores --image=busybox:1.37 --dry-run=server -- sleep 1
# Error from server (Forbidden): pods "nores" is forbidden: failed quota: cfg-quota: must specify limits.cpu for: nores; limits.memory for: nores; requests.cpu for: nores; requests.memory for: nores
\`\`\`

\`~/ckad/d11/cfg-limits.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: cfg-limits
  namespace: ckad-cfg
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 10m
      memory: 16Mi
    default:
      cpu: 50m
      memory: 32Mi
\`\`\`

\`\`\`bash
k apply -f cfg-limits.yaml
# limitrange/cfg-limits created
k -n ckad-cfg describe limitrange cfg-limits
# Name:       cfg-limits
# Namespace:  ckad-cfg
# Type        Resource  Min  Max  Default Request  Default Limit  Max Limit/Request Ratio
# ----        --------  ---  ---  ---------------  -------------  -----------------------
# Container   cpu       -    -    10m              50m            -
# Container   memory    -    -    16Mi             32Mi           -
\`\`\`

**5. Pod cfg-app (khoảng 8 phút)**

\`~/ckad/d11/cfg-app.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: cfg-app
  namespace: ckad-cfg
  labels:
    app: cfg-app
spec:
  terminationGracePeriodSeconds: 5
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "86400"]
    envFrom:
    - secretRef:
        name: db-cred
      prefix: DB_
    - configMapRef:
        name: app-env
    env:
    - name: FEATURE_X
      valueFrom:
        configMapKeyRef:
          name: app-flags
          key: FEATURE_X
    volumeMounts:
    - name: config
      mountPath: /etc/app/app.properties
      subPath: app.properties
  volumes:
  - name: config
    configMap:
      name: app-config
      items:
      - key: app.properties
        path: app.properties
\`\`\`

\`\`\`bash
k apply -f cfg-app.yaml
# pod/cfg-app created
k -n ckad-cfg wait --for=condition=Ready pod/cfg-app
# pod/cfg-app condition met
k -n ckad-cfg exec cfg-app -- env | grep -E '^(DB_|JAVA_OPTS|FEATURE_X)' | sort
# DB_HOST=postgres.shop.svc.cluster.local
# DB_NAME=shop
# DB_PORT=5432
# DB_password=<mật khẩu 16 ký tự của bạn>
# DB_username=shop
# FEATURE_X=on
# JAVA_OPTS=-Xmx64m -Dfile.encoding=UTF-8
k -n ckad-cfg exec cfg-app -- ls -l /etc/app
# total 4
# -rw-r--r--    1 root     root           359 Nov 30 09:38 app.properties
k -n ckad-cfg exec cfg-app -- sha256sum /etc/app/app.properties; sha256sum app.properties
# 1ad4dada0af763ce48e752e11f736a27d174dd43abaa561b7a3abe4f75c4dd33  /etc/app/app.properties
# 1ad4dada0af763ce48e752e11f736a27d174dd43abaa561b7a3abe4f75c4dd33  app.properties
k -n ckad-cfg get pod cfg-app -o jsonpath='{.spec.containers[0].resources}'; echo
# {"limits":{"cpu":"50m","memory":"32Mi"},"requests":{"cpu":"10m","memory":"16Mi"}}
k -n ckad-cfg get pod cfg-app -o jsonpath='{.metadata.annotations.kubernetes\\.io/limit-ranger}'; echo
# LimitRanger plugin set: cpu, memory request for container app; cpu, memory limit for container app
\`\`\`

\`app.properties\` là tệp thường (không phải symlink), cùng sha256 với tệp đề. Mount cả volume vào \`/etc/app\` thì \`ls -la /etc/app\` thấy \`..data\` và \`app.properties -> ..data/app.properties\`, verify đỏ \`app-config mount cả volume vào /etc/app, che cả thư mục: cần subPath\` (đo).

**6. hungry (khoảng 3 phút)**

\`\`\`bash
k apply -f hungry.yaml
# Error from server (Forbidden): error when creating "hungry.yaml": pods "hungry" is forbidden: exceeded quota: cfg-quota, requested: requests.memory=300Mi, used: requests.memory=16Mi, limited: requests.memory=256Mi
echo QUOTA_REJECT=requests.memory > ~/drills/d11/answers.env
grep -v '^#' hungry.yaml | sed 's/memory: 300Mi/memory: 32Mi/' > hungry-32.yaml
k apply -f hungry-32.yaml
# pod/hungry created
k -n ckad-cfg wait --for=condition=Ready pod/hungry
# pod/hungry condition met
k -n ckad-cfg describe quota cfg-quota
# Name:            cfg-quota
# Namespace:       ckad-cfg
# Resource         Used  Hard
# --------         ----  ----
# limits.cpu       100m  400m
# limits.memory    64Mi  512Mi
# pods             2     4
# requests.cpu     20m   200m
# requests.memory  48Mi  256Mi
\`\`\`

\`used: requests.memory=16Mi\` là phần \`cfg-app\` đang dùng (request mặc định của LimitRange). \`sed\` đổi cả request lẫn limit 300Mi thành 32Mi. \`used\` sau cùng đúng bằng tổng hai Pod: 10m + 10m, 16Mi + 32Mi, 50m + 50m, 32Mi + 32Mi.

Lời giải tự động: \`labs/ckad/sessions/d11/apply.sh\` (chạy \`setup.sh\` rồi \`files/solve.sh\`; tệp đề ở \`labs/ckad/sessions/d11/files/\`). Bản tự động dùng \`create … --dry-run=client -o yaml | k apply -f -\` để chạy lại được, và đọc \`QUOTA_REJECT\` từ lời của \`k create --dry-run=server -f hungry.yaml\`.`,
    exam: {
      patterns: [
        "\"Tạo ConfigMap C trong N từ tệp F (key là tên tệp) / từ env-file E (mỗi dòng một key)\" — `k -n N create cm C --from-file=F` / `--from-env-file=E`; kiểm `k -n N get cm C -o jsonpath='{.data}'`.",
        "\"Tạo Secret S có user/pass; Pod P nạp mọi key của S thành biến môi trường có tiền tố X_\" — `k -n N create secret generic S --from-literal=…`; trong Pod `envFrom: [{secretRef: {name: S}, prefix: X_}]`; kiểm `k exec P -- env`.",
        "\"Mount key K của ConfigMap C thành tệp /đường/dẫn/tệp mà không che thư mục\" — volume `configMap` với `items: [{key: K, path: tệp}]`, `volumeMounts` `mountPath: /đường/dẫn/tệp`, `subPath: tệp`; nhớ `subPath` không nhận cập nhật.",
        "\"ConfigMap C không được sửa sau khi tạo\" — `immutable: true` trong YAML (không có cờ cho `create`); đổi giá trị = tạo C mới và tạo lại Pod.",
        "\"Namespace N: tổng requests CPU ≤ a, bộ nhớ ≤ b, tối đa n Pod; container không khai thì mặc định x/y\" — `k -n N create quota Q --hard=requests.cpu=a,requests.memory=b,pods=n` và LimitRange YAML với `default`/`defaultRequest`, tạo trước Pod.",
        "\"Pod trong F không tạo được trong N; ghi tài nguyên vượt quota vào T rồi sửa\" — đọc `requested: <tài nguyên>=…` trong lời từ chối, hạ resources dưới phần còn lại (`k -n N describe quota`).",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 5 phút, namespace mới `ckad-drill`: ConfigMap `demo` có `level=INFO`; Pod `sub` (busybox, requests 10m/16Mi, limits 50m/32Mi) mount `demo` hai lần: cả volume ở `/cfg-dir` và key `level` bằng `subPath` ở `/cfg-sub/level`. Đổi `level` thành `DEBUG`, chờ tối đa 2 phút, đọc cả hai tệp. Giải thích, xoá namespace.",
          timeLimitMin: 5,
          solution: `\`\`\`bash
k create ns ckad-drill
k -n ckad-drill create configmap demo --from-literal=level=INFO
cat > drill-sub.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: sub
  namespace: ckad-drill
spec:
  terminationGracePeriodSeconds: 5
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources:
      requests: {cpu: 10m, memory: 16Mi}
      limits: {cpu: 50m, memory: 32Mi}
    volumeMounts:
    - name: c
      mountPath: /cfg-dir
    - name: c
      mountPath: /cfg-sub/level
      subPath: level
  volumes:
  - name: c
    configMap:
      name: demo
EOF
k apply -f drill-sub.yaml
k -n ckad-drill wait --for=condition=Ready pod/sub
k -n ckad-drill create configmap demo --from-literal=level=DEBUG --dry-run=client -o yaml | k apply -f -
t=$SECONDS; until [ "$(k -n ckad-drill exec sub -- cat /cfg-dir/level)" = DEBUG ] || [ $((SECONDS-t)) -ge 120 ]; do sleep 5; done
echo "sau $((SECONDS-t))s: dir=$(k -n ckad-drill exec sub -- cat /cfg-dir/level) sub=$(k -n ckad-drill exec sub -- cat /cfg-sub/level)"
# sau 73s: dir=DEBUG sub=INFO
k delete ns ckad-drill
rm drill-sub.yaml
\`\`\`
Đo trên cka-cp với đúng các lệnh này: bản mount cả volume đổi sau 73 giây (kubelet đồng bộ volume ConfigMap theo chu kỳ, cộng độ trễ cache, nên thường 1–2 phút), bản \`subPath\` vẫn \`INFO\`: \`subPath\` là bind mount một tệp cụ thể lúc container khởi động, kubelet cập nhật tệp mới trong \`..data\` nhưng bind mount vẫn trỏ tệp cũ. \`apply\` in thêm một Warning \`missing the kubectl.kubernetes.io/last-applied-configuration annotation\` vì \`demo\` tạo bằng \`create\`, vô hại. Muốn app thấy cấu hình mới qua \`subPath\` hay biến môi trường thì phải tạo lại Pod (với Deployment: \`rollout restart\`). Lab không chấm drill này.`,
        },
        {
          text: "Trong 4 phút, namespace mới `ckad-drill2`: quota `q` với `requests.cpu=100m,requests.memory=32Mi,limits.cpu=200m,limits.memory=128Mi`. Chạy `k run a --image=busybox:1.37 -- sleep 3600` (đoán trước kết quả), thêm LimitRange mặc định 10m/16Mi – 50m/32Mi, rồi chạy ba Pod `a`, `b`, `c`. Pod nào bị từ chối, vì tài nguyên nào? Xoá namespace.",
          timeLimitMin: 4,
          solution: `\`\`\`bash
k create ns ckad-drill2
k -n ckad-drill2 create quota q --hard=requests.cpu=100m,requests.memory=32Mi,limits.cpu=200m,limits.memory=128Mi
k -n ckad-drill2 run a --image=busybox:1.37 -- sleep 3600
# Error from server (Forbidden): pods "a" is forbidden: failed quota: q: must specify limits.cpu for: a; limits.memory for: a; requests.cpu for: a; requests.memory for: a
cat > drill-lr.yaml <<'EOF'
apiVersion: v1
kind: LimitRange
metadata:
  name: lr
  namespace: ckad-drill2
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 10m
      memory: 16Mi
    default:
      cpu: 50m
      memory: 32Mi
EOF
k apply -f drill-lr.yaml
for p in a b c; do k -n ckad-drill2 run $p --image=busybox:1.37 -- sleep 3600; done
# pod/a created
# pod/b created
# Error from server (Forbidden): pods "c" is forbidden: exceeded quota: q, requested: requests.memory=16Mi, used: requests.memory=32Mi, limited: requests.memory=32Mi
k -n ckad-drill2 get quota q
# NAME   REQUEST                                              LIMIT                                              AGE
# q      requests.cpu: 20m/100m, requests.memory: 32Mi/32Mi   limits.cpu: 100m/200m, limits.memory: 64Mi/128Mi   4s
k delete ns ckad-drill2
rm drill-lr.yaml
\`\`\`
Đo trên cka-cp với đúng các lệnh này: không có LimitRange thì Pod không khai resources bị quota từ chối ngay (\`must specify …\`), dù quota còn trống. Có LimitRange thì mỗi Pod được điền request 16Mi, nên \`a\` và \`b\` dùng hết 32Mi và \`c\` bị từ chối vì \`requests.memory\`, tài nguyên duy nhất đứng sau \`requested:\` (CPU và limits còn chỗ nên không được nêu). Lab không chấm drill này.`,
        },
      ],
    },
    tips: [
      "`--from-file=tên-key=đường-dẫn` đặt tên key khác tên tệp; `--from-literal` lặp được nhiều lần trong một lệnh.",
      "Đọc nhanh một Secret: `k get secret S -o jsonpath='{.data.password}' | base64 -d; echo`. Thấy kết quả vẫn còn dạng base64 (kết thúc bằng `=`, toàn chữ và số) là đã mã hai lần.",
      "Kiểm biến từ bên trong: `k exec P -- env | grep -E '^(X_|Y)' | sort`; kiểm tệp: `k exec P -- ls -l /đường/dẫn` (tệp `subPath` là tệp thường, mount cả volume thì thấy `..data`).",
      "Trước khi tạo Pod trong namespace lạ: `k describe quota,limitrange -n N`. Có quota CPU/bộ nhớ mà không có LimitRange thì mọi container phải khai đủ requests và limits.",
      "Tệp gắn bằng `subPath` và biến môi trường không đổi khi ConfigMap đổi; cần cấu hình tự cập nhật thì mount cả volume vào một thư mục riêng (không phải thư mục có sẵn tệp của image).",
    ],
    outcome: {
      md: `Namespace \`ckad-cfg\` có ba ConfigMap, Secret \`db-cred\`, quota và LimitRange, hai Pod \`cfg-app\`, \`hungry\`; \`answers.env\` có \`QUOTA_REJECT\`. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d11
\`\`\`

Verify đọc sự thật trên cluster, chạy khoảng 6–8 giây trên cluster đã khoẻ (đo). Dòng ConfigMap so \`app-config\` với từng byte của \`app.properties\`, \`app-env\` với các cặp \`KHOÁ=giá-trị\` của \`db.env\` theo luật env-file của kubectl, \`app-flags\` đúng \`FEATURE_X=on\` và \`immutable\`; ba tệp đề phải còn nguyên (sha256), sửa tệp đề thì đỏ \`đã bị sửa\`. Dòng Secret giải base64 một lần và so với mật khẩu \`setup.sh\` đã sinh (không bao giờ in ra); mã hai lần thì đỏ với gợi ý (đo), viết bằng \`stringData\` thì đạt (đo). Dòng quota so năm giới hạn của \`cfg-quota\` và mặc định của \`cfg-limits\`, đòi \`ckad-cfg\` đúng hai Pod \`cfg-app\`, \`hungry\` và \`status.used\` khớp tổng resources của chúng (xoá \`hungry\` thì đỏ, đo). Dòng \`cfg-app\` đòi \`envFrom\` (\`prefix: DB_\`), \`valueFrom\`, mount \`/etc/app/app.properties\` bằng \`subPath\` với \`items\`, resources do LimitRange điền (annotation \`kubernetes.io/limit-ranger\`; tự khai đúng 10m/16Mi – 50m/32Mi vẫn đỏ, đo), rồi \`exec\` đọc \`env\` và sha256 của tệp. Dòng cuối chạy \`k create --dry-run=server\` trên chính \`hungry.yaml\` gốc, lấy tài nguyên sau \`requested:\` trong lời thật làm đáp án (lời đỏ không bao giờ nêu tên đó), kiểm Pod \`hungry\` 32Mi Ready, và trạng thái gốc còn khoẻ. Mọi thứ verify đọc nằm trong etcd, Pod trần, tệp ở \`~/ckad/d11\`, \`~/drills/d11\` và \`/root/.lab/ckad-d11\`; verify chờ apiserver và Pod Ready sau khi VM bật. Đo: VM tắt khoảng 3 giờ 40 phút rồi \`up\`, \`verify ckad d11\` đạt 5/5, xong 1 phút 37 giây sau khi \`up\` xong (gồm vòng chờ); lần \`down\` + \`up\` thứ hai (trong buổi d12) cũng 5/5.

Verify không phân biệt được: bạn tạo ConfigMap, Secret bằng lệnh hay bằng YAML; Secret dùng \`data\` hay \`stringData\`; bản sửa của hungry nằm ở tệp nào (miễn \`hungry.yaml\` còn nguyên). Nó không chấm thời gian: tự bấm giờ theo \`exam.timeTargetMin\`.`,
      verifyOutput: `lab: kiểm d11
  (chờ apiserver, shop và Pod cfg-app, hungry, nếu đang khởi động: tối đa ~11 phút)
  ✓ ConfigMap app-config (--from-file), app-env (--from-env-file), app-flags (FEATURE_X=on, immutable) khớp tệp đề
  ✓ Secret db-cred: username shop, password đúng mật khẩu của đề
  ✓ ResourceQuota cfg-quota, LimitRange cfg-limits đúng giá trị; used khớp hai Pod cfg-app, hungry
  ✓ Pod cfg-app: envFrom (DB_), valueFrom, app.properties bằng items + subPath, resources do LimitRange điền
  ✓ QUOTA_REJECT khớp lời từ chối thật của hungry.yaml; Pod hungry chạy với 32Mi; gốc còn khoẻ
  → 5/5 đạt`,
      projectDelta: "Cấu hình của app tách khỏi image: tệp properties, env-file và cờ bất biến thành ConfigMap, mật khẩu thành Secret, nạp vào Pod bằng `envFrom`, `valueFrom` và `subPath`; namespace mới có quota và LimitRange nên Pod không khai resources vẫn được nhận, Pod xin quá thì bị chặn với lời bạn đọc được. Buổi d12 chuyển sang CR của cert-manager và ShopFeature.",
    },
    review: [
      {
        q: "Bạn tạo `app-env` bằng `--from-file=db.env` thay cho `--from-env-file=db.env`. Pod dùng `envFrom: configMapRef: app-env` có biến `DB_HOST` không? Vì sao?",
        a: "Không. `--from-file` cho một key duy nhất tên `db.env` với giá trị là cả tệp; `envFrom` biến mỗi key thành một biến, nên không có `DB_HOST`, `DB_PORT` hay `JAVA_OPTS`. `--from-env-file` mới tách từng dòng `KHOÁ=giá-trị` thành key, bỏ dòng trống và dòng `#`. Verify đỏ `app-env có một key db.env` (đo).",
      },
      {
        q: "`k get secret db-cred -o jsonpath='{.data.username}'` in `YzJodmNBPT0=`. Chuyện gì đã xảy ra, và app thấy gì?",
        a: "Giá trị đã bị mã base64 hai lần: `YzJodmNBPT0=` giải ra `c2hvcA==`, giải tiếp mới ra `shop`. Người tạo đã `base64` tay rồi đưa vào `--from-literal` (hay `stringData`), trong khi kubectl/apiserver tự mã. App nhận `DB_username=c2hvcA==`. `data:` trong YAML cần mã đúng một lần; `stringData:` và `--from-literal` nhận chuỗi thô. Verify đỏ `bị mã base64 hai lần` (đo).",
      },
      {
        q: "Vì sao mount `app-config` bằng `subPath` thay vì mount cả volume vào `/etc/app`, và cái giá của `subPath` là gì?",
        a: "Mount cả volume vào `/etc/app` che mọi tệp có sẵn trong thư mục đó của image, và tệp là symlink vào `..data`. `items` + `subPath` chỉ gắn đúng một tệp thường, phần còn lại của thư mục giữ nguyên. Cái giá: tệp `subPath` không nhận cập nhật khi ConfigMap đổi (drill 1: bản cả thư mục đổi sau 73 giây, bản `subPath` giữ giá trị cũ, đo) cho tới khi Pod tạo lại.",
      },
      {
        q: "`immutable: true` cho lợi gì, và muốn đổi `FEATURE_X` thì làm thế nào?",
        a: "apiserver từ chối mọi thay đổi `data` và cả việc bỏ cờ (`field is immutable when immutable is set`, đo), nên không ai lỡ tay đổi cấu hình đang chạy; kubelet cũng không phải watch ConfigMap đó, bớt tải cho apiserver khi có nhiều Pod. Muốn đổi thì tạo ConfigMap tên mới (như hậu tố hash của Kustomize), trỏ Pod sang tên mới và tạo lại Pod; ConfigMap cũ xoá khi không còn ai dùng.",
      },
      {
        q: "Trong `ckad-cfg`, nếu chỉ có quota mà không có LimitRange, Pod `cfg-app` (không khai resources) có tạo được không? Và vì sao `hungry.yaml` khai cả limits 300Mi?",
        a: "Không: quota có giới hạn CPU/bộ nhớ đòi mọi container khai đủ, lời là `failed quota: cfg-quota: must specify limits.cpu for: …` (đo). LimitRange điền mặc định ở pha mutating nên Pod qua được. `hungry.yaml` khai limits 300Mi để lời từ chối đến từ quota: bỏ limits thì LimitRange điền limit 32Mi nhỏ hơn request 300Mi, Pod bị validation chặn trước (`must be less than or equal to memory limit of 32Mi`, đo).",
      },
    ],
  },
  // ───────────────────────────── d12 ─────────────────────────────
  {
    id: "d12",
    stage: "st-d4",
    title: "Dùng CR của cert-manager và ShopFeature, đọc status và events",
    durationMin: 70,
    domain: "environment",
    competencies: ["en-crd"],
    requires: ["d11"],
    status: "published",
    pieces: [],
    goals: [
      "Dò CR có sẵn trên cluster bằng `api-resources --api-group` và `explain`, rồi viết CR đúng spec mà không đoán `apiVersion`.",
      "Tạo Issuer và Certificate của cert-manager, theo dõi tới Ready, đọc Secret TLS do controller sinh ra bằng openssl.",
      "Đọc một Certificate hỏng qua `describe`, CertificateRequest và events, sửa đúng chỗ; thấy schema của CRD (default, maximum) chạy ở apiserver với ShopFeature không có controller.",
    ],
    skills: [
      { skill: "k-cr-discover", level: "Gõ được không tra" },
      { skill: "k-cr-create-edit", level: "Viết được không tra" },
      { skill: "k-cr-status-events", level: "Gõ được không tra" },
    ],
    uses: [],
    foundation: null,
    mindset: `CKA s39 đã viết CRD ShopFeature (\`shopfeatures.shop.example.com\`: schema, \`default\`, \`minimum\`/\`maximum\`) và cài cert-manager bằng Helm; cả hai nằm sẵn trong trạng thái gốc của cluster. Buổi này không viết CRD, không cài operator. Nó đứng ở chỗ của developer trong đề CKAD: cluster đã có CR, bạn phải tìm ra chúng, viết đúng spec, và đọc được câu trả lời của controller.

**CR là đơn đặt hàng, controller là người xử lý.** Một Certificate chỉ là vài dòng YAML lưu trong etcd: "tôi muốn một cert cho \`web.ckad.local\`, 720 giờ, khoá ECDSA 256, ký bởi Issuer \`ckad-selfsigned\`". Không có gì trong apiserver biết sinh khoá hay ký cert. Controller của cert-manager (Pod trong namespace \`cert-manager\`) watch các Certificate, tạo CertificateRequest, ký, rồi ghi Secret \`ckad-web-tls\`. Đo trên lab: Certificate \`ckad-web\` tạo lúc 13:34:07 thì cũng Ready lúc 13:34:07, Secret có \`tls.crt\` với SAN \`DNS:web.ckad.local\` và khoá \`id-ecPublicKey\`, 256 bit. Bỏ controller đi thì CR vẫn được nhận, chỉ là không ai làm gì với nó.

**ShopFeature là đơn đặt hàng không có người xử lý.** s39 chỉ viết CRD, không viết controller. Bạn tạo ShopFeature \`dark-mode\` thì apiserver lưu nó, \`k get sf\` in đủ cột Enabled/Rollout (do \`additionalPrinterColumns\` của CRD), nhưng \`status\` trống và \`describe\` ghi \`Events: <none>\` (đo). Nó giống một \`@ConfigurationProperties\` không bean nào đọc: dữ liệu đúng kiểu, được kiểm, nhưng không gây ra hành vi nào. Đề CKAD hay có CR kiểu này: việc của bạn chỉ là tạo đúng object.

**\`status\` và \`conditions\` là kênh trả lời của controller, giống một \`Future\`.** Bạn ghi \`spec\` (yêu cầu), controller ghi \`status\` (kết quả). Condition \`Ready\` của Certificate là \`isDone()\` cộng lý do: \`True\` là xong, \`False\` kèm \`reason\` và \`message\` là chưa xong và vì sao. Events là log của controller gắn vào object. Muốn biết operator đã xử lý CR chưa, đọc ba chỗ theo thứ tự: \`k describe <cr>\` (Status, Events), các object con nó tạo (ở đây CertificateRequest), rồi events của object con.

**Đọc một Certificate hỏng.** \`setup.sh\` tạo \`ckad-api\` với \`issuerRef.name: ckad-selfsign\` (thiếu \`ed\`). Đo: Certificate có \`Ready=False\` sau vài giây và đứng yên ở đó (theo dõi 4 phút không đổi), message \`Issuing certificate as Secret does not exist\`. Lỗi thật không nằm ở Certificate mà ở object con: CertificateRequest \`ckad-api-1\` có \`READY False\`, cột STATUS \`Referenced "Issuer" not found: issuer.cert-manager.io "ckad-selfsign" not found\`, và năm event \`IssuerNotFound\`. Condition \`Ready\` của CertificateRequest có reason riêng (\`Pending\`), khác reason của Certificate: đề hỏi object nào thì đọc đúng object đó. Sửa \`issuerRef.name\` thì cert-manager tạo lại CertificateRequest và Certificate Ready trong khoảng 1 giây (đo: patch lúc 13:34:08, Ready lúc 13:34:08). Một chi tiết đo được: xoá \`ckad-api\` mà để Secret \`ckad-api-tls\` cũ lại rồi tạo lại bản hỏng, reason đổi thành \`IncorrectIssuer\` (Secret cũ do Issuer khác ký). Reason phụ thuộc trạng thái, nên \`setup.sh\` dọn Secret sót trước khi tạo \`ckad-api\` và ghi đúng reason nó thấy lúc đó; verify so với giá trị ghi lại này, không so với một chuỗi đoán trước.

**Schema của CRD chạy ở apiserver, trước mọi controller.** \`default\` và \`maximum\` trong \`openAPIV3Schema\` không cần controller nào: apiserver điền default khi lưu và từ chối giá trị ngoài khoảng trước khi lưu. Đo: \`beta-cart\` không khai \`rolloutPercent\` thì đọc lại thấy \`{"enabled":false,"rolloutPercent":0}\`; \`rolloutPercent: 150\` bị từ chối ngay: \`spec.rolloutPercent in body should be less than or equal to 100\`; thiếu \`enabled\` thì \`spec.enabled: Required value\`. Giống Bean Validation (\`@Max(100)\`) chạy trước khi object tới service. Có một cái bẫy: \`k explain shopfeature.spec.rolloutPercent\` chỉ in description và kiểu, **không** in \`default\` hay \`maximum\` (đo). Muốn biết giới hạn, đọc lời từ chối hay đọc CRD: \`k get crd shopfeatures.shop.example.com -o jsonpath='{.spec.versions[0].schema.openAPIV3Schema.properties.spec.properties.rolloutPercent}'\`.

**Dò trước, đừng đoán.** \`apiVersion\` của CR là \`<group>/<version>\` do CRD định nghĩa (\`cert-manager.io/v1\`, \`shop.example.com/v1\`), còn \`apiextensions.k8s.io/v1\` là apiVersion của chính CRD. \`k api-resources --api-group=cert-manager.io\` cho tên, shortName (\`cert\`, \`cr\`, \`iss\`, \`ciss\`), APIVERSION, NAMESPACED một lượt; \`k explain certificate.spec\` cho tên trường và trường bắt buộc (\`issuerRef\`, \`secretName\`). Issuer có namespace, ClusterIssuer thì không: đề nói "Issuer trong namespace X" thì ClusterIssuer là sai đề, dù cert vẫn ra.`,
    refs: [
      { label: "CKAD Study Guide, chương 16 (CustomResourceDefinitions)", href: "#/docs/ckadbook-16" },
      { label: "Bài lộ trình CKAD: CRD và Operators (mức nhận biết)", href: "#/roadmap/ckad/w7-6" },
      { label: "CKA s39: CRD ShopFeature và cert-manager (buổi viết CRD và cài operator)", href: "#/practice/cka/s39" },
      { label: "kubernetes.io: Custom Resources", href: "https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/" },
      { label: "kubernetes.io: Extend the Kubernetes API with CustomResourceDefinitions (validation, defaulting)", href: "https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/" },
      { label: "cert-manager: Certificate resource", href: "https://cert-manager.io/docs/usage/certificate/" },
      { label: "cert-manager: SelfSigned issuer", href: "https://cert-manager.io/docs/configuration/selfsigned/" },
    ],
    stateIn: "Đầu ra d11 (`./labs/lab verify ckad d11` đạt 5/5); trạng thái gốc có cert-manager v1.21.3 (controller trên cka-cp) và CRD ShopFeature từ CKA s39, Issuer `shop/selfsigned` của s39 (đừng đụng). Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d11`. Rồi `./labs/lab begin ckad d12`: kiểm đầu vào bằng verify của d11, chờ cert-manager nếu VM vừa bật (tối đa 240 giây), tạo `~/ckad/d12` và `~/drills/d12`, xoá `~/drills/d12/answers.env` của lần trước, chép `~/ckad/d12/ckad-api-cert.yaml` (bản setup đã tạo). Certificate `ckad-api` (issuerRef hỏng) được tạo nếu chưa có, đã có thì giữ nguyên bản bạn đã sửa; lúc tạo, `setup.sh` chờ tới khi nó có `Ready=False` kèm reason và ghi reason đó vào `/root/.lab/ckad-d12/reason` (root 0600) để verify so. Muốn làm lại tình huống hỏng: `k -n ckad delete certificate ckad-api` rồi `begin` lại. Không có Pod hay image mới. Đo `free -m` lúc bắt đầu: cka-w2 480 MiB available, trên ngưỡng 300 MiB, nên không thu nhỏ gì.",
    stateOut: "Trong `ckad`: Issuer `ckad-selfsigned` (selfSigned); Certificate `ckad-web` (Secret `ckad-web-tls`, `web.ckad.local`, 720h/240h, ECDSA 256) và `ckad-api` (issuerRef đã sửa, Secret `ckad-api-tls`), cả hai Ready; ShopFeature `dark-mode` (true, 25, web) và `beta-cart` (false, rolloutPercent 0 do schema điền). `~/drills/d12/answers.env` có `CERT_REASON`, `CERT_RENEWAL`, `SF_MAX`; bản nháp ở `~/ckad/d12/`. Không thêm Pod nào vào `ckad` (cert-manager cấp cert tự ký không tạo Pod): `./labs/lab verify ckad d09`, `d10`, `d11` vẫn 5/5.",
    tasks: [
      {
        id: "t1",
        text: "Trên Mac: `./labs/lab begin ckad d12`. Trên cka-cp: `k api-resources --api-group=cert-manager.io`, `k api-resources --api-group=shop.example.com`, `k explain certificate.spec`, `k explain certificate.spec.privateKey`, `k -n ckad get certificate`. Bước dò này không chấm.",
      },
      {
        id: "t2",
        text: "Trong `ckad`, tạo Issuer `ckad-selfsigned` loại `selfSigned: {}`. Rồi Certificate `ckad-web`: `secretName: ckad-web-tls`, `dnsNames: [web.ckad.local]`, `duration: 720h`, `renewBefore: 240h`, khoá ECDSA 256, ký bởi Issuer đó (kind Issuer, không phải ClusterIssuer). Theo dõi `k -n ckad get certificate -w` tới Ready, rồi đọc `tls.crt` trong Secret bằng openssl: SAN và ngày hết hạn.",
      },
      {
        id: "t3",
        text: "**Tình huống hỏng.** Certificate `ckad-api` trong `ckad` không bao giờ Ready. Đọc `k -n ckad describe certificate ckad-api`, `k -n ckad get certificaterequest`, events của cả hai. Ghi `reason` của condition `Ready` **trên Certificate `ckad-api`** (lúc nó còn hỏng) vào `~/drills/d12/answers.env` dạng `CERT_REASON=<reason>`. Rồi sửa đúng `issuerRef` của chính object đó (giữ tên, `secretName`, `dnsNames`) và chờ Ready.",
      },
      {
        id: "t4",
        text: "Ghi thời điểm cert-manager sẽ gia hạn `ckad-web` (`status.renewalTime`, nguyên dạng như trong status) vào `answers.env` dạng `CERT_RENEWAL=<thời điểm>`. Kiểm bằng tay: nó cách `notBefore` bao lâu, và vì sao.",
      },
      {
        id: "t5",
        text: "`k explain shopfeature.spec`, rồi trong `ckad` tạo hai ShopFeature: `dark-mode` với `enabled: true`, `rolloutPercent: 25`, `owner: web`; `beta-cart` với `enabled: false` và **không** khai `rolloutPercent`. Đọc lại `beta-cart`. Thử `dark-mode` với `rolloutPercent: 150` (dùng `--dry-run=server`), ghi giá trị lớn nhất schema cho phép vào `answers.env` dạng `SF_MAX=<số>`. Xem `status` và events của một ShopFeature.",
      },
      { id: "t6", text: "Trên Mac: `./labs/lab verify ckad d12` phải đạt 5/5." },
    ],
    hints: [
      "Không nhớ apiVersion: `k api-resources --api-group=cert-manager.io` có cột APIVERSION. Không nhớ trường: `k explain certificate.spec.privateKey` (có enum `RSA, ECDSA, Ed25519`), `k explain certificate.spec.issuerRef`.",
      "Issuer tự ký là ba dòng spec: `spec: {selfSigned: {}}`. `issuerRef` của Certificate cần `name` và `kind: Issuer` (bỏ `kind` thì mặc định cũng là Issuer).",
      "`duration` và `renewBefore` là chuỗi thời lượng kiểu Go: `720h`, `240h` (không có đơn vị ngày `d`). `k get certificate -w` thoát bằng Ctrl-C khi cột READY thành True.",
      "Đọc cert trong Secret: `k -n ckad get secret ckad-web-tls -o jsonpath='{.data.tls\\.crt}' | base64 -d | openssl x509 -noout -ext subjectAltName -dates`. Dấu chấm trong tên key phải thoát bằng `\\.` trong jsonpath.",
      "Certificate hỏng: cột STATUS của `k get certificaterequest -o wide` (hay `describe certificaterequest`) nói thẳng lỗi. `CERT_REASON` là reason của Certificate, không phải của CertificateRequest; đọc nó trước khi sửa, vì sửa xong reason thành `Ready`.",
      "Sửa nhanh một trường: `k -n ckad patch certificate ckad-api --type merge -p '{\"spec\":{\"issuerRef\":{\"name\":\"...\"}}}'` hay `k -n ckad edit certificate ckad-api`. Đừng xoá rồi tạo bản tên khác: đề đòi sửa đúng object.",
      "`k explain` không in `maximum` hay `default` của schema. Thử giá trị sai với `k apply --dry-run=server -f -` và đọc lời từ chối, hoặc đọc CRD bằng `k get crd … -o jsonpath`.",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, cert-manager v1.21.3, sau \`begin ckad d12\`); giờ, tên Secret tạm và thời điểm của bạn sẽ khác. Mọi lệnh chạy trên cka-cp với \`alias k=kubectl\`, trong \`~/ckad/d12\`.

**1. Dò CR (khoảng 2 phút)**

\`\`\`bash
cd ~/ckad/d12
k api-resources --api-group=cert-manager.io
# NAME                  SHORTNAMES   APIVERSION           NAMESPACED   KIND
# certificaterequests   cr,crs       cert-manager.io/v1   true         CertificateRequest
# certificates          cert,certs   cert-manager.io/v1   true         Certificate
# clusterissuers        ciss         cert-manager.io/v1   false        ClusterIssuer
# issuers               iss          cert-manager.io/v1   true         Issuer
k explain certificate.spec.privateKey | sed -n '/^FIELDS:/,$p' | grep -E '^  [a-zA-Z]'
#   algorithm	<string>
#   enum: RSA, ECDSA, Ed25519
#   encoding	<string>
#   enum: PKCS1, PKCS8
#   rotationPolicy	<string>
#   enum: Never, Always
#   size	<integer>
\`\`\`

\`k explain certificate.spec\` (bản đầy đủ) đánh dấu \`issuerRef <Object> -required-\` và \`secretName <string> -required-\`.

**2. Issuer và Certificate ckad-web (khoảng 5 phút)**

\`~/ckad/d12/issuer.yaml\`:

\`\`\`yaml
apiVersion: cert-manager.io/v1
kind: Issuer
metadata:
  name: ckad-selfsigned
  namespace: ckad
spec:
  selfSigned: {}
\`\`\`

\`~/ckad/d12/ckad-web.yaml\`:

\`\`\`yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: ckad-web
  namespace: ckad
spec:
  secretName: ckad-web-tls
  dnsNames:
  - web.ckad.local
  duration: 720h
  renewBefore: 240h
  privateKey:
    algorithm: ECDSA
    size: 256
  issuerRef:
    name: ckad-selfsigned
    kind: Issuer
\`\`\`

\`\`\`bash
k apply -f issuer.yaml
# issuer.cert-manager.io/ckad-selfsigned created
k apply -f ckad-web.yaml
# certificate.cert-manager.io/ckad-web created
k -n ckad wait --for=condition=Ready certificate/ckad-web --timeout=90s
# certificate.cert-manager.io/ckad-web condition met
k -n ckad get certificate ckad-web
# NAME       READY   SECRET         AGE
# ckad-web   True    ckad-web-tls   1s
k -n ckad get secret ckad-web-tls -o jsonpath='{.data.tls\\.crt}' | base64 -d | openssl x509 -noout -ext subjectAltName -dates
# X509v3 Subject Alternative Name: critical
#     DNS:web.ckad.local
# notBefore=Nov 30 13:34:07 2026 GMT
# notAfter=Dec 30 13:34:07 2026 GMT
\`\`\`

Secret \`ckad-web-tls\` kiểu \`kubernetes.io/tls\` có ba key (\`ca.crt\`, \`tls.crt\`, \`tls.key\`); \`openssl x509 -noout -text\` thấy \`Public Key Algorithm: id-ecPublicKey\`, \`Public-Key: (256 bit)\`, \`NIST CURVE: P-256\`. Subject trống là bình thường: cert chỉ có SAN (trình duyệt và client hiện đại chỉ xét SAN).

**3. ckad-api hỏng (khoảng 5 phút)**

\`\`\`bash
k -n ckad describe certificate ckad-api | sed -n '/^Status:/,$p'
# Status:
#   Conditions:
#     Last Transition Time:        2026-11-30T13:33:25Z
#     Message:                     Issuing certificate as Secret does not exist
#     Observed Generation:         1
#     Reason:                      DoesNotExist
#     Status:                      False
#     Type:                        Ready
#     Last Transition Time:        2026-11-30T13:33:25Z
#     Message:                     Issuing certificate as Secret does not exist
#     Observed Generation:         1
#     Reason:                      DoesNotExist
#     Status:                      True
#     Type:                        Issuing
#   Next Private Key Secret Name:  ckad-api-l27r2
# Events:
#   Type    Reason     Age   From                                       Message
#   ----    ------     ----  ----                                       -------
#   Normal  Issuing    6s    cert-manager-certificates-trigger          Issuing certificate as Secret does not exist
#   Normal  Generated  6s    cert-manager-certificates-key-manager      Stored new private key in temporary Secret resource "ckad-api-l27r2"
#   Normal  Requested  5s    cert-manager-certificates-request-manager  Created new CertificateRequest resource "ckad-api-1"
k -n ckad get certificaterequest -o wide
# NAME         APPROVED   DENIED   READY   ISSUER          REQUESTER                                         STATUS                                                                            AGE
# ckad-api-1   True                False   ckad-selfsign   system:serviceaccount:cert-manager:cert-manager   Referenced "Issuer" not found: issuer.cert-manager.io "ckad-selfsign" not found   5s
k -n ckad get events --field-selector involvedObject.kind=CertificateRequest | grep IssuerNotFound | head -n 2
# 5s          Normal   IssuerNotFound       certificaterequest/ckad-api-1   Referenced "Issuer" not found: issuer.cert-manager.io "ckad-selfsign" not found
# 5s          Normal   IssuerNotFound       certificaterequest/ckad-api-1   Referenced "Issuer" not found: issuer.cert-manager.io "ckad-selfsign" not found
echo CERT_REASON=DoesNotExist > ~/drills/d12/answers.env
k -n ckad patch certificate ckad-api --type merge -p '{"spec":{"issuerRef":{"name":"ckad-selfsigned"}}}'
# certificate.cert-manager.io/ckad-api patched
k -n ckad wait --for=condition=Ready certificate/ckad-api --timeout=90s
# certificate.cert-manager.io/ckad-api condition met
k -n ckad get certificate
# NAME       READY   SECRET         AGE
# ckad-api   True    ckad-api-tls   44s
# ckad-web   True    ckad-web-tls   2s
\`\`\`

Certificate nói "chưa có Secret nên đang cấp" (\`DoesNotExist\`, đúng giá trị \`setup.sh\` đã ghi ở lần soạn này); CertificateRequest mới nói vì sao cấp không xong: Issuer \`ckad-selfsign\` không có. Năm event \`IssuerNotFound\` đến từ năm bộ ký (acme, ca, selfsigned, vault, venafi), mỗi bộ tự xem CertificateRequest có phải việc của mình không. Lúc bạn đọc, reason trên cluster của bạn mới là đáp án: verify so với giá trị \`setup.sh\` thấy, không so với chữ trên trang này.

**4. CERT_RENEWAL (khoảng 1 phút)**

\`\`\`bash
k -n ckad get certificate ckad-web -o jsonpath='{.status.notBefore} {.status.notAfter} {.status.renewalTime}'; echo
# 2026-11-30T13:34:07Z 2026-12-30T13:34:07Z 2026-12-20T13:34:07Z
echo CERT_RENEWAL=2026-12-20T13:34:07Z >> ~/drills/d12/answers.env
\`\`\`

\`renewalTime\` = \`notAfter\` − \`renewBefore\` = 13:34:07 ngày 30/12 trừ 240 giờ (10 ngày), tức 480 giờ sau \`notBefore\`. Cert cấp lại (đổi spec như \`issuerRef\`, xoá Secret) thì cả ba mốc đổi: đọc lại rồi mới ghi.

**5. ShopFeature (khoảng 4 phút)**

\`\`\`bash
k explain shopfeature.spec | sed -n '/^FIELDS:/,$p' | grep -E '^  [a-zA-Z]'
#   enabled	<boolean> -required-
#   owner	<string>
#   rolloutPercent	<integer>
\`\`\`

\`~/ckad/d12/shopfeatures.yaml\`:

\`\`\`yaml
apiVersion: shop.example.com/v1
kind: ShopFeature
metadata:
  name: dark-mode
  namespace: ckad
spec:
  enabled: true
  rolloutPercent: 25
  owner: web
---
apiVersion: shop.example.com/v1
kind: ShopFeature
metadata:
  name: beta-cart
  namespace: ckad
spec:
  enabled: false
\`\`\`

\`\`\`bash
k apply -f shopfeatures.yaml
# shopfeature.shop.example.com/dark-mode created
# shopfeature.shop.example.com/beta-cart created
k -n ckad get shopfeature
# NAME        ENABLED   ROLLOUT   AGE
# beta-cart   false     0         0s
# dark-mode   true      25        0s
k -n ckad get shopfeature beta-cart -o jsonpath='{.spec}'; echo
# {"enabled":false,"rolloutPercent":0}
sed 's/rolloutPercent: 25/rolloutPercent: 150/' shopfeatures.yaml | k apply --dry-run=server -f -
# shopfeature.shop.example.com/beta-cart unchanged (server dry run)
# The ShopFeature "dark-mode" is invalid: spec.rolloutPercent: Invalid value: 150: spec.rolloutPercent in body should be less than or equal to 100
echo SF_MAX=100 >> ~/drills/d12/answers.env
k -n ckad describe shopfeature dark-mode | tail -n 5
# Spec:
#   Enabled:          true
#   Owner:            web
#   Rollout Percent:  25
# Events:             <none>
\`\`\`

\`rolloutPercent: 0\` của \`beta-cart\` do apiserver điền từ \`default\` của schema lúc lưu. Không có \`Status:\`, không có event: không controller nào đọc ShopFeature. \`cat ~/drills/d12/answers.env\` lúc này có ba dòng \`CERT_REASON\`, \`CERT_RENEWAL\`, \`SF_MAX\`.

Lời giải tự động: \`labs/ckad/sessions/d12/apply.sh\` (chạy \`setup.sh\` rồi \`files/solve.sh\`). Bản tự động lưu reason vào \`~/ckad/d12/cert-reason.txt\` lúc \`ckad-api\` còn hỏng để chạy lại được sau khi đã sửa, thử lại \`apply\` khi webhook của cert-manager chưa nhận (ngay sau khi VM bật), chờ \`ckad-web\` cấp xong rồi mới đọc \`renewalTime\`, và đọc \`SF_MAX\` từ lời từ chối của \`--dry-run=server\`.`,
    exam: {
      patterns: [
        "\"Cluster có CRD của operator X; liệt kê kind và shortName của nhóm G\" — `k api-resources --api-group=G`; `k get crd | grep G`.",
        "\"Tạo CR loại K trong N với các trường …\" — lấy `apiVersion` từ `api-resources`, tên trường từ `k explain k.spec` (đi sâu: `k explain k.spec.<trường>`), viết YAML, `k apply -f`.",
        "\"Tạo Issuer tự ký và Certificate C (secret S, dnsNames D, duration, khoá ECDSA) trong N\" — `spec.selfSigned: {}`; Certificate `secretName`, `dnsNames`, `duration`, `privateKey.algorithm`, `issuerRef {name, kind: Issuer}`; `k -n N wait --for=condition=Ready certificate/C`.",
        "\"CR C không bao giờ Ready; tìm lý do, ghi vào T, sửa\" — `k describe` (Status.Conditions, Events), object con (CertificateRequest với `-o wide`), events của object con; sửa đúng trường trên chính object.",
        "\"Ghi giá trị status.X của CR vào T\" — `k get <cr> C -o jsonpath='{.status.X}'`, chép nguyên dạng.",
        "\"Tạo CR với trường F bỏ trống / giá trị ngoài khoảng; ghi giá trị mặc định / lớn nhất\" — đọc lại object (default do apiserver điền), `--dry-run=server` với giá trị sai để đọc lời từ chối; `explain` không in default hay maximum.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 4 phút, namespace mới `ckad-drill12`: Issuer tự ký `d` và Certificate `quick` (Secret `quick-tls`, `quick.local`, `duration: 24h`, `renewBefore: 8h`). Chờ Ready, in `revision`, `notAfter`, `renewalTime`. Xoá Secret `quick-tls`, đoán trước chuyện gì xảy ra, rồi kiểm. Xoá namespace.",
          timeLimitMin: 4,
          solution: `\`\`\`bash
k create ns ckad-drill12
cat > drill-quick.yaml <<'YAML'
apiVersion: cert-manager.io/v1
kind: Issuer
metadata:
  name: d
  namespace: ckad-drill12
spec:
  selfSigned: {}
---
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: quick
  namespace: ckad-drill12
spec:
  secretName: quick-tls
  dnsNames: [quick.local]
  duration: 24h
  renewBefore: 8h
  issuerRef: {name: d, kind: Issuer}
YAML
k apply -f drill-quick.yaml
k -n ckad-drill12 wait --for=condition=Ready certificate/quick
k -n ckad-drill12 get certificate quick -o jsonpath='{.status.revision} {.status.notAfter} {.status.renewalTime}{"\\n"}'
# 1 2026-12-01T13:37:48Z 2026-12-01T05:37:48Z
k -n ckad-drill12 delete secret quick-tls
t=$SECONDS; until k -n ckad-drill12 get secret quick-tls >/dev/null 2>&1 || [ $((SECONDS-t)) -ge 60 ]; do sleep 1; done
echo "Secret có lại sau $((SECONDS-t))s"
# Secret có lại sau 1s
k -n ckad-drill12 wait --for=condition=Ready certificate/quick
k -n ckad-drill12 get certificate quick -o jsonpath='{.status.revision} {.status.notAfter} {.status.renewalTime}{"\\n"}'
# 2 2026-12-01T13:37:48Z 2026-12-01T05:37:48Z
k -n ckad-drill12 get events --field-selector involvedObject.name=quick --sort-by=.lastTimestamp | tail -n 4
# 1s          Normal   Requested   certificate/quick   Created new CertificateRequest resource "quick-1"
# 1s          Normal   Issuing     certificate/quick   The certificate has been successfully issued
# 1s          Normal   Generated   certificate/quick   Stored new private key in temporary Secret resource "quick-k74wm"
# 1s          Normal   Requested   certificate/quick   Created new CertificateRequest resource "quick-2"
k delete ns ckad-drill12
rm drill-quick.yaml
\`\`\`
Đo trên cka-cp với đúng các lệnh này: Secret mất thì controller thấy "trạng thái thật khác spec" và cấp lại trong khoảng 1 giây (\`revision\` 1 → 2, CertificateRequest \`quick-2\`, khoá mới); \`notAfter\` trùng giây vì hai lần cấp cùng một giây. Đó là vòng reconcile: bạn không ra lệnh "cấp lại", bạn chỉ làm lệch trạng thái. \`renewalTime\` = \`notAfter\` − 8h. Lab không chấm drill này.`,
        },
        {
          text: "Trong 4 phút: tìm kind và shortName của nhóm `shop.example.com`. Namespace mới `ckad-drill12b`: tạo ShopFeature `promo` với `owner: growth`, `rolloutPercent: -5` (thiếu `enabled`) và đọc lời từ chối; sửa thành `enabled: true` bỏ `rolloutPercent`, tạo lại, đọc `spec` và `status`. Xoá namespace.",
          timeLimitMin: 4,
          solution: `\`\`\`bash
k api-resources --api-group=shop.example.com
# NAME           SHORTNAMES   APIVERSION            NAMESPACED   KIND
# shopfeatures   sf           shop.example.com/v1   true         ShopFeature
k create ns ckad-drill12b
cat > drill-sf.yaml <<'YAML'
apiVersion: shop.example.com/v1
kind: ShopFeature
metadata:
  name: promo
  namespace: ckad-drill12b
spec:
  owner: growth
  rolloutPercent: -5
YAML
k apply -f drill-sf.yaml
# The ShopFeature "promo" is invalid:
# * spec.rolloutPercent: Invalid value: -5: spec.rolloutPercent in body should be greater than or equal to 0
# * spec.enabled: Required value
sed -i 's/rolloutPercent: -5/enabled: true/' drill-sf.yaml
k apply -f drill-sf.yaml
# shopfeature.shop.example.com/promo created
k -n ckad-drill12b get sf
# NAME    ENABLED   ROLLOUT   AGE
# promo   true      0         0s
k -n ckad-drill12b get sf promo -o jsonpath='{.spec}{" status="}{.status}{"\\n"}'
# {"enabled":true,"owner":"growth","rolloutPercent":0} status=
k -n ckad-drill12b describe sf promo | tail -n 3
#   Owner:            growth
#   Rollout Percent:  0
# Events:             <none>
k delete ns ckad-drill12b
rm drill-sf.yaml
\`\`\`
Đo trên cka-cp với đúng các lệnh này: apiserver gom mọi lỗi schema vào một lời (\`minimum\` và \`required\` cùng lúc) và không lưu gì; bản sửa được điền \`rolloutPercent: 0\` từ \`default\`; \`status\` rỗng và không event vì không có controller. Tất cả xảy ra trước khi có bất kỳ controller nào, nên CR của operator chưa cài cũng bị kiểm y như vậy. Lab không chấm drill này.`,
        },
      ],
    },
    tips: [
      "`k get <cr> -A` khi \"không thấy\" CR: CRD là cluster-scoped nhưng CR thường có namespace.",
      "`k describe` một CR luôn kết thúc bằng Events; với operator, đọc cả object con nó tạo (`k get certificaterequest -o wide` có cột STATUS nói thẳng lỗi).",
      "`k -n N wait --for=condition=Ready certificate/C --timeout=90s` thay cho `get -w` khi viết script hay cần biết chắc đã xong.",
      "Đề hỏi giá trị trong status (`renewalTime`, `revision`, reason): `-o jsonpath='{.status…}'` rồi chép nguyên dạng, đừng gõ lại tay.",
      "ShortName tiết kiệm thời gian thi: `cert`, `cr`, `iss`, `ciss`, `sf` (đều đọc được ở cột SHORTNAMES của `api-resources`).",
    ],
    outcome: {
      md: `Trong \`ckad\` có Issuer \`ckad-selfsigned\`, hai Certificate Ready, hai ShopFeature; \`answers.env\` có ba đáp án. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d12
\`\`\`

Verify đọc sự thật trên cluster, chạy khoảng 3 giây trên cluster đã khoẻ (đo). Dòng Issuer đòi đúng Issuer \`ckad-selfsigned\` trong \`ckad\` với \`selfSigned\` và Ready; ClusterIssuer cùng tên thì đỏ có gợi ý (đo). Dòng \`ckad-web\` so spec (issuerRef kind Issuer, Secret, \`dnsNames\`, 720h/240h, ECDSA 256), đòi Ready, rồi đọc \`tls.crt\` trong \`ckad-web-tls\` bằng openssl: SAN \`web.ckad.local\`, khoá EC 256 bit, hạn đúng 720 giờ. Dòng \`ckad-api\` đòi issuerRef đã sửa trên chính object \`setup.sh\` tạo (xoá rồi tạo bản tên khác thì đỏ, đo), Ready, Secret có SAN \`api.ckad.local\`, và \`CERT_REASON\` khớp reason \`setup.sh\` đã ghi lúc nó hỏng. Dòng \`CERT_RENEWAL\` so với \`status.renewalTime\` hiện tại của \`ckad-web\` (cert cấp lại thì phải đọc lại). cert-manager tự gia hạn \`ckad-web\` khoảng 20 ngày sau khi cấp; nếu sau đó \`verify\` hay \`begin ckad d13\` báo dòng \`CERT_RENEWAL\` đỏ, đọc lại \`renewalTime\` rồi sửa \`answers.env\`. Dòng cuối đọc \`default\` và \`maximum\` của \`rolloutPercent\` từ chính CRD, so \`beta-cart\` và \`SF_MAX\`, kiểm \`dark-mode\`, và trạng thái gốc còn khoẻ. Lời đỏ không bao giờ in reason đã ghi, \`renewalTime\` của cluster, \`maximum\` hay \`default\` của schema. Mọi thứ verify đọc nằm trong etcd và \`/root/.lab/ckad-d12\`; sau \`down\` + \`up\` verify chờ apiserver, cert-manager và các Certificate Ready rồi mới chấm. Đo: sau \`down\` + \`up\`, \`apply.sh\` chạy ngay khi \`/readyz\` ok (lúc ba Pod cert-manager còn \`Unknown\`) chờ được cert-manager, không lỗi webhook, xong sau 1 phút 43 giây; trước khi nó sửa gì, \`ckad-api\` đã \`Ready\`, Issuer và ShopFeature \`unchanged\`, \`renewalTime\` của \`ckad-web\` không đổi (VM bật lại không làm cert cấp lại); verify d12, d11, d10, d09 đều 5/5.

Verify không phân biệt được: bạn sửa \`ckad-api\` bằng \`patch\`, \`edit\` hay \`apply\`; \`beta-cart\` để trống \`rolloutPercent\` hay tự khai đúng bằng default (chỉ chấm giá trị); Certificate có thêm \`privateKey.rotationPolicy: Always\` (vẫn 5/5, đo). Nó không chấm thời gian: tự bấm giờ theo \`exam.timeTargetMin\`.`,
      verifyOutput: `lab: kiểm d12
  (chờ apiserver, shop, cert-manager và Certificate của ckad, nếu đang khởi động: tối đa ~13 phút)
  ✓ Issuer ckad-selfsigned (selfSigned) trong ckad, Ready
  ✓ Certificate ckad-web: Issuer ckad-selfsigned, 720h/240h, ECDSA 256, Ready; Secret ckad-web-tls có SAN web.ckad.local
  ✓ Certificate ckad-api: issuerRef đã sửa, Ready; CERT_REASON khớp reason lúc hỏng
  ✓ CERT_RENEWAL khớp status.renewalTime của ckad-web
  ✓ ShopFeature dark-mode, beta-cart (default của schema); SF_MAX khớp schema; gốc còn khoẻ
  → 5/5 đạt`,
      projectDelta: "Namespace `ckad` có cert TLS do operator cấp và tự gia hạn (Issuer tự ký, hai Certificate, Secret `kubernetes.io/tls`), và cờ tính năng dạng ShopFeature được apiserver kiểm schema. Bạn dò, viết và sửa CR của operator có sẵn, đọc status, CertificateRequest và events để biết operator đã làm gì. Buổi d13 chuyển sang Service, Ingress và NetworkPolicy nhiều namespace.",
    },
    review: [
      {
        q: "Bạn tạo một ShopFeature với `rolloutPercent: 150`. Ai từ chối nó, và vì sao không cần controller?",
        a: "apiserver, theo `maximum: 100` trong `openAPIV3Schema` của CRD: `spec.rolloutPercent in body should be less than or equal to 100` (đo). Kiểm schema và điền `default` chạy lúc apiserver nhận và lưu object, trước mọi controller, giống Bean Validation chạy trước service. ShopFeature không có controller nào mà vẫn bị kiểm.",
      },
      {
        q: "Certificate `ckad-api` đứng ở `Ready=False` mãi. `describe certificate` chỉ nói `Issuing certificate as Secret does not exist`. Bạn tìm lỗi thật ở đâu?",
        a: "Ở object con: `k get certificaterequest -o wide` (cột STATUS) hay `describe certificaterequest` và events của nó: `Referenced \"Issuer\" not found: issuer.cert-manager.io \"ckad-selfsign\" not found`, kèm event `IssuerNotFound`. Certificate chỉ biết \"chưa có Secret nên đang cấp\"; CertificateRequest mới biết vì sao cấp không xong. Sửa `issuerRef.name` trên Certificate, cert-manager tạo CertificateRequest mới và Ready trong khoảng 1 giây (đo).",
      },
      {
        q: "Vì sao đề nói \"Issuer trong namespace ckad\" mà bạn dùng ClusterIssuer thì sai, dù cert vẫn ra?",
        a: "Issuer có namespace, chỉ Certificate cùng namespace dùng được; ClusterIssuer là cluster-scoped, mọi namespace dùng được, nên quyền và phạm vi khác hẳn (ai sửa được nó, ai ký được bằng nó). Đề đòi một object cụ thể. Verify kiểm Issuer `ckad-selfsigned` trong `ckad` và `issuerRef.kind: Issuer`: dùng ClusterIssuer thì hai dòng đỏ (đo).",
      },
      {
        q: "`renewalTime` của `ckad-web` là gì, tính từ đâu, và khi nào nó đổi?",
        a: "Thời điểm cert-manager sẽ cấp lại cert: `notAfter` − `renewBefore`, ở đây 720h − 240h = 480 giờ sau `notBefore`. Nó đổi mỗi lần cert được cấp lại: đổi spec làm cert khác đi (vd. `issuerRef`), xoá Secret (drill 1: `revision` 1 → 2), hay tới hạn gia hạn. `privateKey.rotationPolicy: Always` chỉ quyết định có sinh khoá mới khi cấp lại; tự nó không làm cert cấp lại (đo: thêm vào thì `revision` và `renewalTime` giữ nguyên).",
      },
      {
        q: "ShopFeature `dark-mode` có `status` không, và điều đó nói gì về nó?",
        a: "Không: `status` trống, `describe` ghi `Events: <none>` (đo), vì s39 chỉ viết CRD, không viết controller. CR khi đó chỉ là dữ liệu có kiểu và được kiểm, giống một `@ConfigurationProperties` không bean nào đọc. Một operator thật sẽ watch ShopFeature và ghi `status`/conditions để trả lời, như cert-manager với Certificate.",
      },
    ],
  },
];
