@@@ cks-rt-immutable-01
comp: rt-immutable
level: 1
minutes: 5
title: Khoá root filesystem của một Pod đang chạy
context: namespace `ledger-ro`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: cks-study-guide, ckadbook-20
@@task
Pod `statement-reader` trong namespace `ledger-ro` phải trở nên bất biến lúc chạy:

- root filesystem của container chỉ đọc;
- riêng `/tmp` vẫn ghi được, dùng volume `emptyDir` tên `tmp`.

Giữ nguyên tên Pod, image và command. Được phép xoá và tạo lại Pod.
@@setup
```bash
kubectl create namespace ledger-ro
kubectl -n ledger-ro run statement-reader --image=busybox:1.36 --command -- sleep 1d
```
@@solution
`securityContext` và `volumes` của Pod đang chạy không sửa tại chỗ được, nên xuất manifest, sửa, rồi `replace --force`.

```bash
kubectl -n ledger-ro get pod statement-reader -o yaml > sr.yaml
vim sr.yaml
```

Trong container `statement-reader`, đặt `securityContext` như dưới và bổ sung một mục vào danh sách `volumeMounts` có sẵn:

```yaml
    securityContext:
      readOnlyRootFilesystem: true
    volumeMounts:
    - name: tmp
      mountPath: /tmp
```

Trong `spec.volumes` thêm:

```yaml
  - name: tmp
    emptyDir: {}
```

```bash
kubectl replace --force -f sr.yaml
```
@@check
```bash
kubectl -n ledger-ro exec statement-reader -- touch /opt/x     # lỗi Read-only file system
kubectl -n ledger-ro exec statement-reader -- touch /tmp/x     # thành công
```
@@traps
- Manifest xuất ra đã có `volumeMounts` và `volumes` cho token ServiceAccount; thêm khoá `volumeMounts` thứ hai làm YAML lỗi, phải thêm vào danh sách có sẵn.
- `kubectl edit` trên Pod đang chạy sẽ bị từ chối khi đổi `securityContext`; thay đổi chỉ nằm trong tệp tạm và Pod vẫn như cũ.

@@@ cks-rt-immutable-02
comp: rt-immutable
level: 2
minutes: 7
title: Chạy nginx với root filesystem chỉ đọc mà vẫn phục vụ được
context: namespace `web-frozen`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
docs: Volumes | https://kubernetes.io/docs/concepts/storage/volumes/
refs: cks-study-guide
@@task
Deployment `storefront` (image `nginx:1.27`) trong namespace `web-frozen` cần root filesystem chỉ đọc.

1. Đặt `readOnlyRootFilesystem: true` cho container `nginx`.
2. Deployment vẫn phải sẵn sàng 2/2 và trả lời HTTP trên cổng 80. Chỉ những thư mục nginx thật sự cần ghi mới được ghi, bằng volume `emptyDir`.
@@setup
```bash
kubectl create namespace web-frozen
kubectl -n web-frozen create deployment storefront --image=nginx:1.27 --replicas=2
```
@@solution
Image `nginx` chính thức ghi vào `/var/cache/nginx` (thư mục tạm) và `/var/run` (tệp PID). Gắn `emptyDir` vào đúng hai chỗ đó. Nếu quên thư mục nào, `kubectl logs` sẽ chỉ ra đường dẫn bị lỗi `Read-only file system`.

```bash
kubectl -n web-frozen edit deploy storefront
```

Sửa `spec.template.spec` thành:

```yaml
      containers:
      - name: nginx
        image: nginx:1.27
        securityContext:
          readOnlyRootFilesystem: true
        volumeMounts:
        - name: cache
          mountPath: /var/cache/nginx
        - name: run
          mountPath: /var/run
      volumes:
      - name: cache
        emptyDir: {}
      - name: run
        emptyDir: {}
```

```bash
kubectl -n web-frozen rollout status deploy/storefront
```
@@check
```bash
kubectl -n web-frozen get deploy storefront                              # 2/2
kubectl -n web-frozen exec deploy/storefront -- touch /etc/x             # lỗi Read-only file system
kubectl -n web-frozen exec deploy/storefront -- curl -sI localhost:80    # HTTP/1.1 200 OK
```
@@traps
- Chỉ đặt `readOnlyRootFilesystem` mà không thêm volume làm Pod mới CrashLoopBackOff; Pod cũ vẫn chạy nên nhìn lướt dễ tưởng đã xong.
- Gắn `emptyDir` lên `/etc/nginx` để hết lỗi sẽ che mất cấu hình trong image và nginx không khởi động được.

@@@ cks-rt-immutable-03
comp: rt-immutable
level: 2
minutes: 8
title: Loại bỏ các Pod không bất biến trong một namespace
context: namespace `batch-hr`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trong namespace `batch-hr`, một Pod được coi là **bất biến** khi mọi container của nó (kể cả init container) đều có `readOnlyRootFilesystem: true` và không container nào privileged.

1. Ghi tên các Pod không bất biến vào `/opt/course/323/mutable.txt`, mỗi dòng một tên.
2. Xoá đúng các Pod đó.
@@setup
```bash
kubectl create namespace batch-hr
sudo mkdir -p /opt/course/323 && sudo chown "$USER" /opt/course/323
mk() {
kubectl apply -f - <<EOF
apiVersion: v1
kind: Pod
metadata:
  name: $1
  namespace: batch-hr
spec:
  terminationGracePeriodSeconds: 1
  containers:
  - name: main
    image: busybox:1.36
    command: ["sleep", "1d"]
    securityContext: $2
$3
EOF
}
mk ingest '{readOnlyRootFilesystem: true}' ''
mk payout '{}' ''
mk tuner '{readOnlyRootFilesystem: true, privileged: true}' ''
mk export '{readOnlyRootFilesystem: true}' '  - {name: shipper, image: "busybox:1.36", command: [sleep, 1d]}'
mk digest '{readOnlyRootFilesystem: true, privileged: false}' ''
```
@@solution
Với vài Pod có thể đọc YAML bằng mắt, nhưng một lệnh `jq` tránh bỏ sót container phụ. Biểu thức chọn Pod có ít nhất một container vi phạm.

```bash
kubectl -n batch-hr get pod -o json | jq -r '
  .items[]
  | select(any((.spec.containers + (.spec.initContainers // []))[];
      .securityContext.readOnlyRootFilesystem != true
      or .securityContext.privileged == true))
  | .metadata.name' > /opt/course/323/mutable.txt
cat /opt/course/323/mutable.txt
```

Xem lại danh sách rồi xoá đúng những tên trong tệp.

```bash
kubectl -n batch-hr delete pod $(cat /opt/course/323/mutable.txt)
```
@@check
```bash
sort /opt/course/323/mutable.txt     # export, payout, tuner
kubectl -n batch-hr get pod          # chỉ còn ingest và digest
```
@@traps
- Chỉ kiểm `containers[0]` sẽ bỏ sót Pod `export`, nơi container thứ hai vẫn ghi được root filesystem.
- `readOnlyRootFilesystem: true` không đủ: Pod privileged có thể remount và can thiệp vào node, nên `tuner` vẫn phải bị xoá.

@@@ cks-rt-immutable-04
comp: rt-immutable
level: 1
minutes: 5
title: Gỡ công cụ khỏi container ngay khi nó khởi động
context: namespace `kiosk-07`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: cks-study-guide
@@task
Tạo Pod `kiosk-web` trong namespace `kiosk-07` với image `nginx:1.27`. Không được build image mới.

Dùng `startupProbe` để xoá hai tệp `/usr/bin/bash` và `/usr/bin/touch` khỏi container khi nó khởi động. Pod phải đạt trạng thái `Ready`.
@@setup
```bash
kubectl create namespace kiosk-07
```
@@solution
Sinh khung Pod bằng lệnh, rồi thêm probe kiểu `exec`. `exec` chạy thẳng binary `rm` nên không cần shell; `-f` để lần chạy lại không lỗi vì tệp đã mất.

```bash
kubectl -n kiosk-07 run kiosk-web --image=nginx:1.27 --dry-run=client -o yaml > kiosk.yaml
vim kiosk.yaml
```

Thêm vào container:

```yaml
    startupProbe:
      exec:
        command: ["rm", "-f", "/usr/bin/bash", "/usr/bin/touch"]
      periodSeconds: 5
```

```bash
kubectl apply -f kiosk.yaml
kubectl -n kiosk-07 wait --for=condition=Ready pod/kiosk-web --timeout=60s
```
@@check
```bash
kubectl -n kiosk-07 exec kiosk-web -- bash -c true     # lỗi, không tìm thấy bash
kubectl -n kiosk-07 exec kiosk-web -- touch /tmp/x     # lỗi, không tìm thấy touch
kubectl -n kiosk-07 get pod kiosk-web                  # Running 1/1
```
@@traps
- Thêm `readOnlyRootFilesystem: true` cùng lúc thì `rm` thất bại, startup probe không bao giờ đạt và container bị khởi động lại liên tục.
- Xoá luôn `/bin/sh` làm hỏng script entrypoint của image `nginx`; đề chỉ yêu cầu hai tệp đã nêu.

@@@ cks-rt-immutable-05
comp: rt-immutable
level: 2
minutes: 8
title: Deployment liên tục khởi động lại sau đợt siết bảo mật
context: namespace `invoice-09`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
docs: Volumes | https://kubernetes.io/docs/concepts/storage/volumes/
refs: cks-study-guide
@@task
Sau đợt siết bảo mật, Pod của Deployment `invoice-render` trong namespace `invoice-09` không chạy ổn định được.

Sửa Deployment để Pod chạy ổn định. Yêu cầu bất biến phải được giữ: `readOnlyRootFilesystem: true` không được bỏ, không đổi command và image. Chỗ nào ứng dụng cần ghi thì cấp volume `emptyDir`, không cấp rộng hơn thư mục cần thiết.
@@setup
```bash
kubectl create namespace invoice-09
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: invoice-render
  namespace: invoice-09
spec:
  replicas: 1
  selector:
    matchLabels:
      app: invoice-render
  template:
    metadata:
      labels:
        app: invoice-render
    spec:
      containers:
      - name: render
        image: busybox:1.36
        command:
        - sh
        - -c
        - set -e; echo lock > /tmp/render.lock; mkdir -p /var/lib/render; echo ok > /var/lib/render/state; sleep 1d
        securityContext:
          readOnlyRootFilesystem: true
EOF
```
@@solution
Xem log của lần chạy vừa chết: lỗi đầu tiên chỉ ra một đường dẫn không ghi được.

```bash
kubectl -n invoice-09 get pod
kubectl -n invoice-09 logs deploy/invoice-render --previous
```

Log báo không tạo được `/tmp/render.lock`. Đọc luôn command để thấy còn một chỗ ghi nữa là `/var/lib/render`, tránh phải sửa hai lượt.

```bash
kubectl -n invoice-09 get deploy invoice-render -o jsonpath='{.spec.template.spec.containers[0].command}'
kubectl -n invoice-09 edit deploy invoice-render
```

Thêm vào container:

```yaml
        volumeMounts:
        - name: tmp
          mountPath: /tmp
        - name: state
          mountPath: /var/lib/render
```

Thêm vào `spec.template.spec`:

```yaml
      volumes:
      - name: tmp
        emptyDir: {}
      - name: state
        emptyDir: {}
```
@@check
```bash
kubectl -n invoice-09 rollout status deploy/invoice-render                     # successfully rolled out
kubectl -n invoice-09 exec deploy/invoice-render -- cat /var/lib/render/state  # ok
kubectl -n invoice-09 exec deploy/invoice-render -- touch /etc/x               # lỗi Read-only file system
```
@@traps
- Chỉ sửa theo dòng lỗi đầu tiên rồi nộp: sau khi `/tmp` ghi được, container vẫn chết ở bước `mkdir /var/lib/render`.
- Gắn `emptyDir` lên cả `/var` cho nhanh là cấp quyền ghi rộng hơn yêu cầu và che mất nội dung `/var` của image.

@@@ cks-rt-immutable-06
comp: rt-immutable
level: 3
minutes: 11
title: Bắt buộc mọi Pod mới trong namespace phải có root filesystem chỉ đọc
context: namespace `vault-ro`, quyền cluster-admin
docs: Validating Admission Policy | https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
refs: cks-study-guide
@@task
Dùng cơ chế admission có sẵn của API server (không cài thêm gì) để namespace `vault-ro` từ chối mọi Pod được tạo hoặc cập nhật mà có container hay init container thiếu `readOnlyRootFilesystem: true`.

- ValidatingAdmissionPolicy tên `require-ro-rootfs`.
- ValidatingAdmissionPolicyBinding tên `require-ro-rootfs-vault`, chỉ áp dụng cho namespace `vault-ro`, hành động từ chối.
- Thông báo từ chối: `root filesystem phai chi doc`.
@@setup
```bash
kubectl create namespace vault-ro
```
@@solution
ValidatingAdmissionPolicy viết luật bằng CEL, không cần webhook. Mở trang tài liệu, chép khung policy và binding rồi sửa. Cần `has()` trước khi đọc trường tuỳ chọn, và `initContainers` có thể không tồn tại.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: require-ro-rootfs
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: >-
      object.spec.containers.all(c, has(c.securityContext) &&
      has(c.securityContext.readOnlyRootFilesystem) &&
      c.securityContext.readOnlyRootFilesystem) &&
      (!has(object.spec.initContainers) ||
      object.spec.initContainers.all(c, has(c.securityContext) &&
      has(c.securityContext.readOnlyRootFilesystem) &&
      c.securityContext.readOnlyRootFilesystem))
    message: root filesystem phai chi doc
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: require-ro-rootfs-vault
spec:
  policyName: require-ro-rootfs
  validationActions: ["Deny"]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: vault-ro
EOF
```
@@check
Chờ vài giây cho policy có hiệu lực, rồi thử bằng server dry-run (admission vẫn chạy).

```bash
kubectl -n vault-ro run bad --image=busybox:1.36 --dry-run=server        # bị từ chối, có "root filesystem phai chi doc"
kubectl -n vault-ro run good --image=busybox:1.36 --dry-run=server \
  --overrides='{"spec":{"containers":[{"name":"good","image":"busybox:1.36","securityContext":{"readOnlyRootFilesystem":true}}]}}'   # pod/good created (server dry run)
kubectl create namespace vault-other
kubectl -n vault-other run bad --image=busybox:1.36 --dry-run=server     # được chấp nhận
```
@@traps
- Tạo policy mà không tạo binding thì không có Pod nào bị từ chối, dù `kubectl get validatingadmissionpolicy` vẫn thấy đối tượng.
- Bỏ `namespaceSelector` trong binding sẽ áp luật lên toàn cluster, kể cả `kube-system`, khiến Pod hệ thống không tạo lại được.
- Pod Security Standards mức `restricted` không bắt buộc `readOnlyRootFilesystem`, nên gắn nhãn PSA cho namespace không giải được bài này.
