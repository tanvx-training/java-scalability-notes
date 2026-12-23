@@@ ckad-en-security-01
comp: en-security
level: 1
minutes: 4
title: Pod cần thêm quyền quản trị mạng và chỉnh giờ hệ thống
context: namespace `netlab-12`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: ckadbook-20
@@task
Đội hạ tầng cần một Pod chẩn đoán trong namespace `netlab-12`.

Tạo Pod `net-tool` dùng image `busybox:1.36`, chạy lệnh `sleep 3600`. Container tên `net-tool` phải được cấp thêm hai Linux capability `NET_ADMIN` và `SYS_TIME`. Không chạy Pod ở chế độ privileged.
@@setup
```bash
kubectl create namespace netlab-12
```
@@solution
`kubectl run` không có cờ cho capability, nên sinh khung YAML rồi thêm `securityContext` ở mức container.

```bash
kubectl -n netlab-12 run net-tool --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > net-tool.yaml
```

Sửa `net-tool.yaml` để được như sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: net-tool
  namespace: netlab-12
spec:
  containers:
  - name: net-tool
    image: busybox:1.36
    command: ["sleep", "3600"]
    securityContext:
      capabilities:
        add: ["NET_ADMIN", "SYS_TIME"]
```

```bash
kubectl apply -f net-tool.yaml
```
@@check
```bash
kubectl -n netlab-12 get pod net-tool   # Running
kubectl -n netlab-12 get pod net-tool -o jsonpath='{.spec.containers[0].securityContext}{"\n"}'
# có capabilities.add gồm NET_ADMIN và SYS_TIME, không có privileged
```
@@traps
- `capabilities` chỉ có trong `securityContext` của container; đặt ở `spec.securityContext` thì API server từ chối vì trường không tồn tại ở mức Pod.
- Tên capability trong manifest viết không có tiền tố `CAP_`: ghi `NET_ADMIN`, không ghi `CAP_NET_ADMIN`.

@@@ ckad-en-security-02
comp: en-security
level: 1
minutes: 4
title: Chạy tiến trình bằng UID và GID chỉ định rồi ghi lại danh tính
context: namespace `billing-07`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: ckadbook-20
@@task
Trong namespace `billing-07`, tạo Pod `invoice-worker` dùng image `busybox:1.36`, chạy lệnh `sleep 3600`. Mọi tiến trình trong Pod phải chạy với user ID `1001` và group ID `2001`.

Khi Pod đã chạy, ghi output của lệnh `id` thực thi bên trong container vào tệp `/opt/course/21/id.txt` trên máy bạn đang làm việc.
@@setup
```bash
kubectl create namespace billing-07
sudo mkdir -p /opt/course/21 && sudo chown "$USER" /opt/course/21
```
@@solution
Sinh khung YAML bằng `kubectl run`, rồi thêm `securityContext` ở mức Pod để áp cho mọi container.

```bash
kubectl -n billing-07 run invoice-worker --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > invoice.yaml
```

Sửa thành:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: invoice-worker
  namespace: billing-07
spec:
  securityContext:
    runAsUser: 1001
    runAsGroup: 2001
  containers:
  - name: invoice-worker
    image: busybox:1.36
    command: ["sleep", "3600"]
```

```bash
kubectl apply -f invoice.yaml
kubectl -n billing-07 wait --for=condition=Ready pod/invoice-worker --timeout=60s
kubectl -n billing-07 exec invoice-worker -- id > /opt/course/21/id.txt
```
@@check
```bash
cat /opt/course/21/id.txt   # bắt đầu bằng uid=1001 gid=2001
```
@@traps
- Chỉ đặt `runAsUser` mà quên `runAsGroup` thì group chính của tiến trình vẫn là group mặc định (thường là `0`), không phải `2001`.
- Chuyển hướng `>` phải nằm ngoài phần lệnh sau `--` như trên, để tệp được tạo trên máy làm bài chứ không nằm trong container.

@@@ ckad-en-security-03
comp: en-security
level: 2
minutes: 7
title: Siết quyền container ghi log mà ứng dụng vẫn hoạt động
context: namespace `audit-31`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
docs: Volumes (emptyDir) | https://kubernetes.io/docs/concepts/storage/volumes/
refs: ckadbook-20, ckadbook-07
@@task
Deployment `log-writer` trong namespace `audit-31` ghi log liên tục vào `/var/log/app/out.log`. Đội bảo mật yêu cầu siết container `writer` của Deployment này:

1. Root filesystem của container chỉ đọc.
2. Không cho phép leo thang đặc quyền (privilege escalation).
3. Bỏ toàn bộ Linux capability.

Ứng dụng vẫn phải ghi được vào `/var/log/app`; dùng một volume `emptyDir` tên `logs` cho thư mục đó.
@@setup
```bash
kubectl create namespace audit-31
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: log-writer, namespace: audit-31}
spec:
  replicas: 1
  selector: {matchLabels: {app: log-writer}}
  template:
    metadata: {labels: {app: log-writer}}
    spec:
      containers:
      - name: writer
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /var/log/app; while true; do date >> /var/log/app/out.log; sleep 5; done"]
EOF
```
@@solution
Sửa trực tiếp Deployment: ba yêu cầu đều là trường của `securityContext` mức container, còn thư mục ghi được cần thêm volume.

```bash
kubectl -n audit-31 edit deployment log-writer
```

Phần `spec.template.spec` sau khi sửa:

```yaml
containers:
- name: writer
  image: busybox:1.36
  command: ["sh", "-c", "mkdir -p /var/log/app; while true; do date >> /var/log/app/out.log; sleep 5; done"]
  securityContext:
    readOnlyRootFilesystem: true
    allowPrivilegeEscalation: false
    capabilities:
      drop: ["ALL"]
  volumeMounts:
  - name: logs
    mountPath: /var/log/app
volumes:
- name: logs
  emptyDir: {}
```

```bash
kubectl -n audit-31 rollout status deployment log-writer
```
@@check
```bash
kubectl -n audit-31 exec deploy/log-writer -- tail -n 2 /var/log/app/out.log   # có các dòng thời gian
kubectl -n audit-31 exec deploy/log-writer -- touch /etc/probe                 # lỗi Read-only file system
kubectl -n audit-31 get deploy log-writer -o jsonpath='{.spec.template.spec.containers[0].securityContext}{"\n"}'
# readOnlyRootFilesystem true, allowPrivilegeEscalation false, drop ALL
```
@@traps
- Bật `readOnlyRootFilesystem` mà không mount volume vào `/var/log/app` thì Pod vẫn `Running` nhưng mọi lần ghi log đều lỗi.
- `volumes` nằm ngang cấp `containers`, còn `volumeMounts` nằm trong container; đặt nhầm cấp thì `kubectl edit` không lưu được.

@@@ ckad-en-security-04
comp: en-security
level: 2
minutes: 8
title: Hai container khác user cùng dùng một volume theo nhóm chung
context: namespace `etl-18`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: ckadbook-20, ckadbook-08
@@task
Trong namespace `etl-18`, tạo Pod `etl` có hai container dùng image `busybox:1.36` và chung một volume `emptyDir` tên `data` mount tại `/data`:

- Container `producer` chạy `sh -c "touch /data/out.txt; sleep 3600"`.
- Container `consumer` chạy `sleep 3600`.

Yêu cầu về danh tính: mặc định cả Pod chạy với UID `1000` và GID `3000`; riêng container `consumer` chạy với UID `1500`. Tệp tạo trong volume phải thuộc group `2000`.

Ghi output của `ls -ln /data/out.txt` chạy trong container `consumer` vào `/opt/course/22/owner.txt`.
@@setup
```bash
kubectl create namespace etl-18
sudo mkdir -p /opt/course/22 && sudo chown "$USER" /opt/course/22
```
@@solution
Giá trị chung đặt ở `spec.securityContext`, giá trị riêng ghi đè ở container. Group sở hữu volume là `fsGroup`, chỉ có ở mức Pod.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: etl
  namespace: etl-18
spec:
  securityContext:
    runAsUser: 1000
    runAsGroup: 3000
    fsGroup: 2000
  volumes:
  - name: data
    emptyDir: {}
  containers:
  - name: producer
    image: busybox:1.36
    command: ["sh", "-c", "touch /data/out.txt; sleep 3600"]
    volumeMounts:
    - name: data
      mountPath: /data
  - name: consumer
    image: busybox:1.36
    command: ["sleep", "3600"]
    securityContext:
      runAsUser: 1500
    volumeMounts:
    - name: data
      mountPath: /data
```

Lưu thành `etl.yaml`, áp dụng rồi lấy kết quả từ đúng container.

```bash
kubectl apply -f etl.yaml
kubectl -n etl-18 wait --for=condition=Ready pod/etl --timeout=60s
kubectl -n etl-18 exec etl -c consumer -- ls -ln /data/out.txt > /opt/course/22/owner.txt
```
@@check
```bash
cat /opt/course/22/owner.txt                              # chủ sở hữu 1000, group 2000
kubectl -n etl-18 exec etl -c consumer -- id -u           # 1500
kubectl -n etl-18 exec etl -c producer -- id -u           # 1000
kubectl -n etl-18 exec etl -c consumer -- id -G           # có 3000 và 2000
```
@@traps
- `fsGroup` đặt trong `securityContext` của container bị từ chối; nó chỉ hợp lệ ở `spec.securityContext`.
- Quên `-c consumer` thì `exec` vào container đầu tiên, nên các kết quả về danh tính là của `producer`.

@@@ ckad-en-security-05
comp: en-security
level: 2
minutes: 6
title: Deployment báo cáo không khởi động được container
context: namespace `report-44`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: ckadbook-20, ckadbook-15
@@task
Deployment `report-gen` trong namespace `report-44` không có Pod nào sẵn sàng.

1. Ghi lý do hiển thị ở cột `STATUS` của Pod đang lỗi vào `/opt/course/23/reason.txt`.
2. Sửa Deployment để Pod chạy được. Chính sách bắt buộc container không được chạy bằng root phải được giữ nguyên; ứng dụng chạy được với UID `10001`.

Không đổi image và lệnh của container.
@@setup
```bash
kubectl create namespace report-44
sudo mkdir -p /opt/course/23 && sudo chown "$USER" /opt/course/23
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: report-gen, namespace: report-44}
spec:
  replicas: 2
  selector: {matchLabels: {app: report-gen}}
  template:
    metadata: {labels: {app: report-gen}}
    spec:
      securityContext:
        runAsNonRoot: true
      containers:
      - name: gen
        image: busybox:1.36
        command: ["sleep", "3600"]
EOF
```
@@solution
Xem trạng thái rồi xem event của Pod. `describe` cho thấy thông báo `container has runAsNonRoot and image will run as root`: chính sách cấm root, trong khi image mặc định chạy bằng root.

```bash
kubectl -n report-44 get pods
kubectl -n report-44 describe pod -l app=report-gen
echo CreateContainerConfigError > /opt/course/23/reason.txt
```

Giữ `runAsNonRoot` và chỉ định một UID khác `0`.

```bash
kubectl -n report-44 patch deployment report-gen --type=merge \
  -p '{"spec":{"template":{"spec":{"securityContext":{"runAsUser":10001}}}}}'
kubectl -n report-44 rollout status deployment report-gen
```
@@check
```bash
cat /opt/course/23/reason.txt                                  # CreateContainerConfigError
kubectl -n report-44 get deploy report-gen                     # READY 2/2
kubectl -n report-44 exec deploy/report-gen -- id -u           # 10001
kubectl -n report-44 get deploy report-gen -o jsonpath='{.spec.template.spec.securityContext}{"\n"}'
# vẫn có runAsNonRoot true
```
@@traps
- Xoá `runAsNonRoot` hoặc đặt nó thành `false` làm Pod chạy được nhưng vi phạm đúng điều đề yêu cầu giữ.
- `kubectl logs` không giúp ở lỗi này vì container chưa từng được tạo; nguyên nhân nằm trong event của `describe pod`.

@@@ ckad-en-security-06
comp: en-security
level: 3
minutes: 9
title: Deployment không sinh ra Pod nào trong namespace bị siết chính sách
context: namespace `vault-52`
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
docs: Enforce Pod Security Standards with Namespace Labels | https://kubernetes.io/docs/tasks/configure-pod-container/enforce-standards-namespace-labels/
refs: ckadbook-20, ckadbook-17
@@task
Namespace `vault-52` áp Pod Security Admission ở chế độ `enforce` với mức `restricted`. Deployment `token-sync` trong namespace này được khai báo 2 replica nhưng không có Pod nào.

Sửa Deployment để cả 2 Pod chạy. Không thay đổi label của namespace, image hay lệnh của container. Ứng dụng chạy được với UID `10001`.
@@setup
```bash
kubectl create namespace vault-52
kubectl label namespace vault-52 pod-security.kubernetes.io/enforce=restricted
kubectl -n vault-52 create deployment token-sync --image=busybox:1.36 --replicas=2 -- sleep 3600
```

Lệnh cuối in cảnh báo vi phạm PodSecurity; đó là tình huống cần sửa.
@@solution
Không có Pod nên lỗi nằm ở bước ReplicaSet tạo Pod. Event `FailedCreate` của ReplicaSet liệt kê đúng các trường còn thiếu.

```bash
kubectl -n vault-52 describe replicaset
kubectl -n vault-52 edit deployment token-sync
```

Mức `restricted` đòi `allowPrivilegeEscalation: false`, bỏ `ALL` capability, `runAsNonRoot: true` và một seccomp profile. Image chạy bằng root nên cần thêm `runAsUser`. Phần `spec.template.spec` sau khi sửa:

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  seccompProfile:
    type: RuntimeDefault
containers:
- name: busybox
  image: busybox:1.36
  command: ["sleep", "3600"]
  securityContext:
    allowPrivilegeEscalation: false
    capabilities:
      drop: ["ALL"]
```

```bash
kubectl -n vault-52 rollout status deployment token-sync
```
@@check
```bash
kubectl -n vault-52 get pods                                  # 2 Pod Running
kubectl -n vault-52 exec deploy/token-sync -- id -u           # 10001
kubectl get namespace vault-52 --show-labels                  # vẫn enforce=restricted
```
@@traps
- `allowPrivilegeEscalation` và `capabilities` chỉ đặt được ở container; viết ở mức Pod thì không lưu được.
- Chỉ thêm `runAsNonRoot: true` mà không có `runAsUser` thì Pod được tạo nhưng kẹt ở `CreateContainerConfigError` vì image chạy bằng root.
- Deployment được chấp nhận dù Pod bị từ chối, nên `get pods` trống; phải xem event của ReplicaSet mới thấy lý do.
@@@ ckad-en-security-07
comp: en-security
level: 2
minutes: 6
title: SecurityContext: runAsUser, readOnlyRootFilesystem, drop capabilities
context: namespace `saturn`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
@@task
Làm việc trong namespace `saturn` (tạo nếu chưa có). Team security yêu cầu Pod chạy non-root, filesystem gốc read-only và bỏ toàn bộ Linux capabilities — cấu hình đúng vị trí pod-level và container-level.

1. Tạo Pod `secure-app` trong namespace `saturn` dùng image `busybox:1.36` chạy `sleep 3600`.
2. SecurityContext pod-level: `runAsUser: 1000`, `fsGroup: 2000`.
3. SecurityContext container-level: `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, capabilities `drop: [ALL]`.
4. Xác nhận process trong container chạy với uid 1000 và filesystem gốc read-only (lệnh `touch /tmp/x` phải thất bại).
@@hints
- `fsGroup` CHỈ tồn tại ở pod-level; `capabilities` và `readOnlyRootFilesystem` CHỈ ở container-level.
- Tra field nhanh: `kubectl explain pod.spec.securityContext` và `kubectl explain pod.spec.containers.securityContext`.
@@solution
YAML hoàn chỉnh (`secure-app.yaml`):

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: secure-app
  namespace: saturn
spec:
  securityContext:                 # pod-level
    runAsUser: 1000
    fsGroup: 2000
  containers:
  - name: secure-app
    image: busybox:1.36
    command: ['sleep', '3600']
    securityContext:               # container-level
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop: ["ALL"]
```

```bash
kubectl apply -f secure-app.yaml
```

Ghi nhớ cho phòng thi: nếu đặt `capabilities` hay `readOnlyRootFilesystem` nhầm sang pod-level thì `kubectl apply` sẽ báo lỗi unknown field — dùng `kubectl explain` để xác định đúng vị trí.
@@check
```bash
kubectl get pod secure-app -n saturn
# STATUS = Running

kubectl exec secure-app -n saturn -- id
# uid=1000 gid=0(root) groups=2000   ← chạy đúng uid 1000, fsGroup 2000

kubectl exec secure-app -n saturn -- touch /tmp/x
# touch: /tmp/x: Read-only file system   ← readOnlyRootFilesystem hoạt động
# (lệnh trả về exit code khác 0)

kubectl get pod secure-app -n saturn -o jsonpath='{.spec.containers[0].securityContext.capabilities.drop}'
# ["ALL"]
```
@@traps
- `readOnlyRootFilesystem` và `capabilities` chỉ có ở cấp container; đặt ở `spec.securityContext` của Pod là API server báo field lạ.
- `fsGroup` thì ngược lại, chỉ có ở cấp Pod; đặt trong container cũng bị từ chối.
