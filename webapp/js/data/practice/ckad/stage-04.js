// Chặng d4 — Môi trường, cấu hình và bảo mật. d09 đầy đủ, d10–d12 khung.
import { skeleton } from "./skeleton.js";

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
IP=$(k -n ckad get pod -l app=hello -o jsonpath='{.items[0].status.podIP}')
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

Không có \`NET_RAW\` thì \`CapEff\` là 0 và ping của busybox không mở được raw socket, dù \`/proc/sys/net/ipv4/ping_group_range\` trong Pod là \`0 2147483647\` (ping không cần quyền, nhưng busybox không dùng đường đó). \`cap-ping\` vi phạm restricted (add \`NET_RAW\`, chạy root, không seccomp) nên chỉ chạy được trong \`ckad\`, namespace không enforce.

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
IP=$(k -n ckad get pod -l app=hello -o jsonpath='{.items[0].status.podIP}')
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
  skeleton({
    id: "d10", stage: "st-d4", domain: "environment", competencies: ["en-sa", "en-authz"], requires: "d09", pieces: ["app-sa"],
    title: "ServiceAccount của app và authn, authz, admission góc developer",
    goals: [
      "Tạo ServiceAccount cho app, tắt automount khi không cần và đọc token được cấp.",
      "Kiểm quyền bằng `auth can-i --as system:serviceaccount:<ns>:<tên>` và viết Role tối thiểu.",
      "Đọc lỗi admission (PSA, quota, LimitRange) và biết ai đã từ chối.",
    ],
    skills: [["k-sa-token-automount", "v"], ["k-auth-can-i-as", "g"], ["k-role-minimal", "v"], ["k-admission-errors", "e"]],
    docs: [["CKAD Study Guide, chương 17 (Authentication, Authorization và Admission Control)", "17"]],
    stateIn: "Đầu ra d09.",
    stateOut: "App có ServiceAccount riêng với Role chỉ đủ dùng.",
  }),
  skeleton({
    id: "d11", stage: "st-d4", domain: "environment", competencies: ["en-configmap", "en-secret", "en-resources", "en-quota"], requires: "d10",
    title: "ConfigMap, Secret, resources và quota bấm giờ",
    goals: [
      "Tạo ConfigMap và Secret từ literal, file và env-file, nạp bằng envFrom, items và subPath, đặt immutable.",
      "Đặt requests và limits, tạo ResourceQuota và LimitRange ở namespace mới.",
      "Làm mỗi câu trong thời gian đề cho.",
    ],
    skills: [["k-cm-from-file", "g"], ["k-secret-envfrom", "v"], ["k-subpath-immutable", "v"], ["k-quota-new-namespace", "v"]],
    docs: [["CKAD Study Guide, chương 19 (ConfigMaps và Secrets)", "19"], ["CKAD Study Guide, chương 18 (Resource Requirements, Limits và Quotas)", "18"]],
    stateIn: "Đầu ra d10.",
    stateOut: "Namespace thử có quota và LimitRange; cấu hình shop tạo lại được từ file trong vài phút.",
  }),
  skeleton({
    id: "d12", stage: "st-d4", domain: "environment", competencies: ["en-crd"], requires: "d11",
    title: "CRD và operator góc developer",
    goals: [
      "Dò CR có sẵn bằng `api-resources` và `explain` trên cluster có cert-manager và ShopFeature.",
      "Tạo và sửa một CR của operator đã cài (Certificate, ShopFeature).",
      "Đọc status và events của CR để biết operator đã xử lý chưa.",
    ],
    skills: [["k-cr-discover", "g"], ["k-cr-create-edit", "v"], ["k-cr-status-events", "g"]],
    docs: [["CKAD Study Guide, chương 16 (CustomResourceDefinitions)", "16"]],
    stateIn: "Đầu ra d11; trạng thái gốc có cert-manager và CRD ShopFeature từ s39.",
    stateOut: "Bạn tạo và sửa CR của hai operator có sẵn mà không cần tra.",
  }),
];
