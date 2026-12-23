@@@ cks-mv-pss-01
comp: mv-pss
level: 1
minutes: 3
title: Áp Pod Security Standards nhiều chế độ cho một namespace
context: namespace `orders-21`
docs: Enforce Pod Security Standards with Namespace Labels | https://kubernetes.io/docs/tasks/configure-pod-container/enforce-standards-namespace-labels/
refs: cks-study-guide, cks-cheat-sheet
@@task
Cấu hình Pod Security Admission cho namespace `orders-21` (đã có sẵn) như sau:

1. Pod vi phạm mức `baseline` bị từ chối.
2. Pod vi phạm mức `restricted` vẫn được tạo nhưng người tạo nhận cảnh báo, và sự kiện được ghi vào audit log.
3. Chế độ `enforce` ghi rõ phiên bản chính sách `latest`; không cần đặt label phiên bản cho hai chế độ còn lại.
@@setup
```bash
kubectl create namespace orders-21
```
@@solution
Pod Security Admission được cấu hình hoàn toàn bằng label trên namespace, dạng `pod-security.kubernetes.io/<chế độ>=<mức>`.

```bash
kubectl label namespace orders-21 \
  pod-security.kubernetes.io/enforce=baseline \
  pod-security.kubernetes.io/enforce-version=latest \
  pod-security.kubernetes.io/warn=restricted \
  pod-security.kubernetes.io/audit=restricted
```
@@check
```bash
kubectl get namespace orders-21 --show-labels
kubectl -n orders-21 run p1 --image=nginx:1.27 --privileged --dry-run=server   # Forbidden: violates PodSecurity "baseline:latest"
kubectl -n orders-21 run p2 --image=nginx:1.27 --dry-run=server                # được tạo, kèm Warning về "restricted"
```
@@traps
- Đảo mức giữa `enforce` và `warn`: đặt `enforce=restricted` sẽ chặn cả những Pod mà đề yêu cầu vẫn được tạo.
- Gõ sai tiền tố label (thiếu `.kubernetes.io`) thì `kubectl label` vẫn thành công nhưng không có tác dụng gì.

@@@ cks-mv-pss-02
comp: mv-pss
level: 1
minutes: 5
title: Pod đặc quyền vẫn tạo được trong namespace đáng lẽ bị chặn
context: namespace `payroll-22`
docs: Pod Security Admission | https://kubernetes.io/docs/concepts/security/pod-security-admission/
refs: cks-study-guide, cks-cheat-sheet
@@task
Đội vận hành cho rằng namespace `payroll-22` đang chặn Pod theo mức `baseline`, nhưng Pod `shell` chạy đặc quyền vẫn được tạo trong đó.

1. Sửa cấu hình namespace để Pod vi phạm `baseline` bị từ chối.
2. Xoá Pod `shell`.
3. Không thay đổi Pod `payslip`.
@@setup
```bash
kubectl create namespace payroll-22
kubectl label namespace payroll-22 pod-security.kubernetes.io/enforcement=baseline
kubectl -n payroll-22 run shell --image=busybox:1.36 --privileged -- sleep 3600
kubectl -n payroll-22 run payslip --image=nginx:1.27
```
@@solution
Xem label hiện có trên namespace trước: tên chế độ đúng là `enforce`, `audit` và `warn`; khoá khác bị bỏ qua mà không báo lỗi.

```bash
kubectl get namespace payroll-22 --show-labels
```

Label đang là `.../enforcement`. Gắn khoá đúng, gỡ khoá sai, rồi xoá Pod vi phạm vì admission không tự xoá Pod đang chạy.

```bash
kubectl label namespace payroll-22 \
  pod-security.kubernetes.io/enforce=baseline \
  pod-security.kubernetes.io/enforcement-
kubectl -n payroll-22 delete pod shell
```
@@check
```bash
kubectl get namespace payroll-22 --show-labels    # có pod-security.kubernetes.io/enforce=baseline
kubectl -n payroll-22 run again --image=busybox:1.36 --privileged --dry-run=server -- sleep 60   # Forbidden
kubectl -n payroll-22 get pods                    # chỉ còn payslip
```
@@traps
- Sửa label xong mà không xoá `shell`: Pod Security Admission chỉ kiểm khi tạo hoặc cập nhật, Pod đặc quyền vẫn chạy tiếp.
- Xoá cả namespace rồi tạo lại làm mất Pod `payslip` mà đề yêu cầu giữ nguyên.

@@@ cks-mv-pss-03
comp: mv-pss
level: 1
minutes: 5
title: Tìm Pod sẽ vi phạm trước khi nâng mức chính sách
context: namespace `ledger-23`
docs: Enforce Pod Security Standards with Namespace Labels | https://kubernetes.io/docs/tasks/configure-pod-container/enforce-standards-namespace-labels/
refs: cks-study-guide, cks-cheat-sheet
@@task
Đội bảo mật muốn áp mức `restricted` cho namespace `ledger-23` nhưng cần biết trước ảnh hưởng.

1. Không thay đổi label của namespace và không đụng tới Pod nào.
2. Ghi tên các Pod đang chạy vi phạm mức `restricted` vào `/opt/course/9/violations.txt`, mỗi tên một dòng.
@@setup
```bash
kubectl create namespace ledger-23
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: Pod
metadata:
  name: api
  namespace: ledger-23
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: api
    image: busybox:1.36
    command: ["sleep", "86400"]
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
---
apiVersion: v1
kind: Pod
metadata:
  name: collector
  namespace: ledger-23
spec:
  hostNetwork: true
  containers:
  - name: collector
    image: busybox:1.36
    command: ["sleep", "86400"]
---
apiVersion: v1
kind: Pod
metadata:
  name: importer
  namespace: ledger-23
spec:
  containers:
  - name: importer
    image: busybox:1.36
    command: ["sleep", "86400"]
    securityContext:
      privileged: true
EOF
sudo mkdir -p /opt/course/9 && sudo chown "$USER" /opt/course/9
```
@@solution
Gắn label `enforce` với `--dry-run=server` làm API server đánh giá các Pod đang có và trả cảnh báo mà không lưu thay đổi.

```bash
kubectl label --dry-run=server --overwrite namespace ledger-23 \
  pod-security.kubernetes.io/enforce=restricted
```

Cảnh báo liệt kê `collector` và `importer` kèm lý do. Ghi hai tên đó ra tệp.

```bash
printf '%s\n' collector importer > /opt/course/9/violations.txt
```
@@check
```bash
cat /opt/course/9/violations.txt                  # collector, importer (không có api)
kubectl get namespace ledger-23 --show-labels     # không có label pod-security
kubectl -n ledger-23 get pods                     # đủ 3 Pod
```
@@traps
- Dùng `--dry-run=client`: yêu cầu không qua admission nên không có cảnh báo nào, dễ kết luận nhầm là không Pod nào vi phạm.
- Các Pod vi phạm giống hệt nhau được gộp thành dạng `tên (and N other pods)`; khi đó phải xem từng Pod, không chỉ chép tên đầu.

@@@ cks-mv-pss-04
comp: mv-pss
level: 2
minutes: 7
title: Deployment không tạo được Pod trong namespace mức restricted
context: namespace `catalog-24`
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
refs: cks-study-guide, ckadbook-20
@@task
Trong namespace `catalog-24`, Deployment `web` có 0 trên 2 Pod sẵn sàng. Namespace đang `enforce` mức `restricted` và phải giữ nguyên.

Sửa Deployment `web` để đủ 2 Pod chạy. Giữ image `busybox:1.36` và lệnh đang có; container chạy bằng UID `10001`.
@@setup
```bash
kubectl create namespace catalog-24
kubectl label namespace catalog-24 pod-security.kubernetes.io/enforce=restricted
kubectl -n catalog-24 create deployment web --image=busybox:1.36 --replicas=2 -- httpd -f -p 8080 -h /tmp
```
@@solution
Deployment được chấp nhận nhưng Pod bị từ chối ở bước ReplicaSet tạo, nên lý do nằm trong event của ReplicaSet.

```bash
kubectl -n catalog-24 get events --field-selector reason=FailedCreate
kubectl -n catalog-24 edit deployment web
```

Thêm hai khối `securityContext` vào `spec.template.spec`: một ở mức Pod, một trong container.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: catalog-24
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile:
          type: RuntimeDefault
      containers:
      - name: busybox
        image: busybox:1.36
        command: ["httpd", "-f", "-p", "8080", "-h", "/tmp"]
        securityContext:
          allowPrivilegeEscalation: false
          capabilities:
            drop: ["ALL"]
```
@@check
```bash
kubectl -n catalog-24 rollout status deployment/web     # successfully rolled out
kubectl -n catalog-24 get pods                          # 2 Pod Running
kubectl -n catalog-24 exec deploy/web -- id -u          # 10001
kubectl get namespace catalog-24 --show-labels          # vẫn enforce=restricted
```
@@traps
- Đặt `allowPrivilegeEscalation` hoặc `capabilities` ở `securityContext` mức Pod: hai trường này chỉ có ở mức container, API từ chối.
- Đặt `runAsNonRoot: true` mà không đặt `runAsUser`: image `busybox` mặc định là root nên container báo `CreateContainerConfigError`.

@@@ cks-mv-pss-05
comp: mv-pss
level: 2
minutes: 6
title: Viết một Pod công cụ đạt mức restricted từ đầu
context: namespace `vault-25`
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
refs: cks-study-guide, ckadbook-20
@@task
Namespace `vault-25` đang `enforce` mức `restricted`. Tạo trong đó Pod `audit-shell`:

1. Một container tên `shell`, image `busybox:1.36`, chạy `sleep 3600`.
2. Tiến trình chạy bằng UID `20000` và GID `20000`.
3. Một volume `emptyDir` tên `work` mount tại `/work`, container ghi được vào đó.
4. Root filesystem của container chỉ đọc.
@@setup
```bash
kubectl create namespace vault-25
kubectl label namespace vault-25 pod-security.kubernetes.io/enforce=restricted
```
@@solution
Sinh khung Pod bằng `--dry-run=client`, sau đó thêm các trường mà `restricted` đòi hỏi và hai yêu cầu riêng của đề.

```bash
kubectl -n vault-25 run audit-shell --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > audit-shell.yaml
vi audit-shell.yaml
kubectl apply -f audit-shell.yaml
```

Nội dung sau khi sửa:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: audit-shell
  namespace: vault-25
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 20000
    runAsGroup: 20000
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: shell
    image: busybox:1.36
    command: ["sleep", "3600"]
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop: ["ALL"]
    volumeMounts:
    - name: work
      mountPath: /work
  volumes:
  - name: work
    emptyDir: {}
```
@@check
```bash
kubectl -n vault-25 get pod audit-shell                               # Running
kubectl -n vault-25 exec audit-shell -- id                            # uid=20000 gid=20000
kubectl -n vault-25 exec audit-shell -- touch /work/ok                # thành công
kubectl -n vault-25 exec audit-shell -- touch /ok                     # Read-only file system
```
@@traps
- `kubectl run` đặt tên container trùng tên Pod; đề yêu cầu `shell`, phải đổi lại.
- Thiếu `seccompProfile`: mức `restricted` bắt buộc đặt `RuntimeDefault` hoặc `Localhost`, bỏ trống là bị từ chối.
- `readOnlyRootFilesystem` không thuộc `restricted`, nên Pod vẫn được tạo khi quên nó nhưng không đạt yêu cầu của đề.

@@@ cks-mv-pss-06
comp: mv-pss
level: 2
minutes: 7
title: Đưa Deployment về đúng mức baseline của namespace
context: namespace `metrics-26`
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
refs: cks-study-guide, cks-cheat-sheet
@@task
Namespace `metrics-26` đang `enforce` mức `baseline`. Deployment `exporter` không tạo được Pod nào.

1. Trước khi sửa, ghi thông báo event giải thích việc từ chối vào `/opt/course/10/reason.txt`.
2. Sửa Deployment để 1 Pod chạy được. Ứng dụng không cần dùng mạng của host hay quyền quản trị mạng. Không đổi label của namespace.
@@setup
```bash
kubectl create namespace metrics-26
kubectl label namespace metrics-26 pod-security.kubernetes.io/enforce=baseline
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: exporter
  namespace: metrics-26
spec:
  replicas: 1
  selector:
    matchLabels:
      app: exporter
  template:
    metadata:
      labels:
        app: exporter
    spec:
      hostNetwork: true
      containers:
      - name: exporter
        image: nginx:1.27-alpine
        securityContext:
          capabilities:
            add: ["NET_ADMIN"]
EOF
sudo mkdir -p /opt/course/10 && sudo chown "$USER" /opt/course/10
```
@@solution
Pod bị từ chối khi ReplicaSet tạo, nên đọc event `FailedCreate`; thông báo nêu đủ các trường vi phạm.

```bash
kubectl -n metrics-26 get events --field-selector reason=FailedCreate \
  -o jsonpath='{.items[0].message}' > /opt/course/10/reason.txt
cat /opt/course/10/reason.txt
kubectl -n metrics-26 edit deployment exporter
```

Trong `spec.template.spec`, xoá dòng `hostNetwork: true` và xoá cả khối `capabilities.add` chứa `NET_ADMIN`. Phần còn lại giữ nguyên:

```yaml
containers:
- name: exporter
  image: nginx:1.27-alpine
```
@@check
```bash
grep -E 'host namespaces|NET_ADMIN' /opt/course/10/reason.txt        # thấy cả hai vi phạm
kubectl -n metrics-26 rollout status deployment/exporter             # successfully rolled out
kubectl -n metrics-26 get pods -o jsonpath='{.items[0].spec.hostNetwork}'   # rỗng
kubectl get namespace metrics-26 --show-labels                       # vẫn enforce=baseline
```
@@traps
- Chỉ sửa một vi phạm: Pod vẫn bị từ chối vì `hostNetwork` và capability `NET_ADMIN` đều bị `baseline` cấm.
- Tìm lý do bằng `kubectl describe deployment` chỉ thấy điều kiện chung; thông báo đầy đủ nằm ở event của ReplicaSet.

@@@ cks-mv-pss-07
comp: mv-pss
level: 2
minutes: 8
title: Cho agent đọc log của node chạy mà không nới lỏng namespace ứng dụng
context: namespace `shop-27` và `shop-27-agents`
docs: Pod Security Admission | https://kubernetes.io/docs/concepts/security/pod-security-admission/
refs: cks-study-guide, cks-cheat-sheet
@@task
Namespace `shop-27` đang `enforce` mức `restricted`. DaemonSet `log-agent` trong đó cần mount `/var/log` của node nên không tạo được Pod.

1. Tạo namespace `shop-27-agents` với `enforce` ở mức `privileged`.
2. Chuyển DaemonSet `log-agent` sang namespace mới, giữ nguyên tên, image, lệnh và volume; volume mount ở chế độ chỉ đọc.
3. Xoá DaemonSet cũ. Label của `shop-27` phải giữ nguyên.
@@setup
```bash
kubectl create namespace shop-27
kubectl label namespace shop-27 pod-security.kubernetes.io/enforce=restricted
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-agent
  namespace: shop-27
spec:
  selector:
    matchLabels:
      app: log-agent
  template:
    metadata:
      labels:
        app: log-agent
    spec:
      containers:
      - name: agent
        image: busybox:1.36
        command: ["sleep", "86400"]
        volumeMounts:
        - name: varlog
          mountPath: /host/log
          readOnly: true
      volumes:
      - name: varlog
        hostPath:
          path: /var/log
EOF
```
@@solution
`hostPath` bị cấm ngay từ mức `baseline`, và Pod Security Admission không có ngoại lệ theo từng workload trong namespace. Tách agent sang namespace riêng.

```bash
kubectl create namespace shop-27-agents
kubectl label namespace shop-27-agents pod-security.kubernetes.io/enforce=privileged
kubectl -n shop-27 get daemonset log-agent -o yaml > log-agent.yaml
vi log-agent.yaml
```

Đổi `metadata.namespace` thành `shop-27-agents`, xoá `uid`, `resourceVersion`, `creationTimestamp`, `generation` và khối `status`. Manifest cần có:

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-agent
  namespace: shop-27-agents
spec:
  selector:
    matchLabels:
      app: log-agent
  template:
    metadata:
      labels:
        app: log-agent
    spec:
      containers:
      - name: agent
        image: busybox:1.36
        command: ["sleep", "86400"]
        volumeMounts:
        - name: varlog
          mountPath: /host/log
          readOnly: true
      volumes:
      - name: varlog
        hostPath:
          path: /var/log
```

```bash
kubectl apply -f log-agent.yaml
kubectl -n shop-27 delete daemonset log-agent
```
@@check
```bash
kubectl -n shop-27-agents rollout status daemonset/log-agent       # successfully rolled out
kubectl -n shop-27-agents exec ds/log-agent -- ls /host/log        # liệt kê được log của node
kubectl -n shop-27 get daemonset                                   # không còn
kubectl get namespace shop-27 --show-labels                        # vẫn enforce=restricted
```
@@traps
- Hạ `shop-27` xuống `privileged` cho agent chạy được: mọi Pod ứng dụng trong đó mất luôn lớp bảo vệ.
- Đặt namespace mới ở `baseline`: mức này vẫn cấm `hostPath`, DaemonSet tiếp tục không tạo được Pod.

@@@ cks-mv-pss-08
comp: mv-pss
level: 3
minutes: 10
title: Sửa Deployment nhiều container để qua được mức restricted
context: namespace `report-28`
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: cks-study-guide, ckadbook-20
@@task
Namespace `report-28` đang `enforce` mức `restricted` và phải giữ nguyên. Deployment `render` không có Pod nào chạy.

1. Sửa Deployment để 1 Pod chạy đạt yêu cầu. Giữ init container `prepare`, container `worker`, image và volume `data`.
2. Mọi container chạy bằng UID và GID `10001`, file trên volume thuộc group `10001`.
3. Sau khi chạy, tệp `/data/ready.txt` phải tồn tại và có nội dung `ready`. Việc đổi chủ sở hữu thư mục không còn cần thiết.
@@setup
```bash
kubectl create namespace report-28
kubectl label namespace report-28 pod-security.kubernetes.io/enforce=restricted
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: render
  namespace: report-28
spec:
  replicas: 1
  selector:
    matchLabels:
      app: render
  template:
    metadata:
      labels:
        app: render
    spec:
      initContainers:
      - name: prepare
        image: busybox:1.36
        command: ["sh", "-c", "chown -R 10001:10001 /data && echo ready > /data/ready.txt"]
        securityContext:
          runAsUser: 0
        volumeMounts:
        - name: data
          mountPath: /data
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sleep", "86400"]
        volumeMounts:
        - name: data
          mountPath: /data
      volumes:
      - name: data
        emptyDir: {}
EOF
```
@@solution
Mức `restricted` áp cho cả init container. `chown` cần root nên phải bỏ; `fsGroup` đã lo quyền group trên volume.

```bash
kubectl -n report-28 get events --field-selector reason=FailedCreate
kubectl -n report-28 edit deployment render
```

Sửa `spec.template.spec`: xoá `runAsUser: 0`, bỏ lệnh `chown`, thêm `securityContext` mức Pod và cho từng container.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: render
  namespace: report-28
spec:
  replicas: 1
  selector:
    matchLabels:
      app: render
  template:
    metadata:
      labels:
        app: render
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        fsGroup: 10001
        seccompProfile:
          type: RuntimeDefault
      initContainers:
      - name: prepare
        image: busybox:1.36
        command: ["sh", "-c", "echo ready > /data/ready.txt"]
        securityContext:
          allowPrivilegeEscalation: false
          capabilities:
            drop: ["ALL"]
        volumeMounts:
        - name: data
          mountPath: /data
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sleep", "86400"]
        securityContext:
          allowPrivilegeEscalation: false
          capabilities:
            drop: ["ALL"]
        volumeMounts:
        - name: data
          mountPath: /data
      volumes:
      - name: data
        emptyDir: {}
```
@@check
```bash
kubectl -n report-28 rollout status deployment/render                 # successfully rolled out
kubectl -n report-28 exec deploy/render -c worker -- cat /data/ready.txt   # ready
kubectl -n report-28 exec deploy/render -c worker -- id               # uid=10001 gid=10001
kubectl get namespace report-28 --show-labels                         # vẫn enforce=restricted
```
@@traps
- Chỉ sửa container `worker` mà quên init container: toàn bộ Pod vẫn bị từ chối.
- Giữ `chown` sau khi bỏ quyền root: init container thất bại và Pod kẹt ở `Init:CrashLoopBackOff` hoặc `Init:Error`.
- Để `runAsUser: 0` ở init container: giá trị mức container ghi đè mức Pod và vi phạm `restricted`.

@@@ cks-mv-pss-09
comp: mv-pss
level: 3
minutes: 12
title: Đặt mức Pod Security mặc định cho toàn cluster
context: node `cp-1` (control plane), ssh sẵn
docs: Enforce Pod Security Standards by Configuring the Built-in Admission Controller | https://kubernetes.io/docs/tasks/configure-pod-container/enforce-standards-admission-controller/
refs: cks-study-guide, cks-cheat-sheet
@@task
Namespace không có label Pod Security hiện không bị hạn chế gì. Cấu hình kube-apiserver để:

1. Mặc định `enforce` mức `baseline`, `warn` và `audit` mức `restricted`, phiên bản `latest`.
2. Namespace `kube-system` được miễn kiểm tra.
3. Tệp cấu hình đặt tại `/etc/kubernetes/psa/admission.yaml`.

Label trên từng namespace vẫn được ưu tiên hơn mặc định.
@@setup
Cluster tập dựng bằng kubeadm, kube-apiserver chưa dùng `--admission-control-config-file`. Sao lưu manifest trước khi làm.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
```
@@solution
Mặc định toàn cluster được khai trong `AdmissionConfiguration` cho plugin `PodSecurity`. Chép mẫu từ trang tài liệu rồi sửa mức.

```bash
sudo mkdir -p /etc/kubernetes/psa
sudo tee /etc/kubernetes/psa/admission.yaml >/dev/null <<'EOF'
apiVersion: apiserver.config.k8s.io/v1
kind: AdmissionConfiguration
plugins:
- name: PodSecurity
  configuration:
    apiVersion: pod-security.admission.config.k8s.io/v1
    kind: PodSecurityConfiguration
    defaults:
      enforce: "baseline"
      enforce-version: "latest"
      audit: "restricted"
      audit-version: "latest"
      warn: "restricted"
      warn-version: "latest"
    exemptions:
      usernames: []
      runtimeClasses: []
      namespaces: ["kube-system"]
EOF
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/apiserver.before.yaml
sudo vi /etc/kubernetes/manifests/kube-apiserver.yaml
```

Thêm cờ vào `command`:

```text
    - --admission-control-config-file=/etc/kubernetes/psa/admission.yaml
```

Thêm mount vào `volumeMounts` của container:

```yaml
- name: psa-config
  mountPath: /etc/kubernetes/psa
  readOnly: true
```

Và volume vào `volumes`:

```yaml
- name: psa-config
  hostPath:
    path: /etc/kubernetes/psa
    type: DirectoryOrCreate
```

Đợi API server chạy lại.

```bash
sleep 30
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
```
@@check
```bash
kubectl create namespace psa-probe
kubectl -n psa-probe run a --image=nginx:1.27 --privileged --dry-run=server        # Forbidden: baseline
kubectl -n psa-probe run b --image=nginx:1.27 --dry-run=server                     # được, kèm Warning restricted
kubectl -n kube-system run c --image=nginx:1.27 --privileged --dry-run=server      # được (miễn kiểm)
kubectl delete namespace psa-probe
```
@@traps
- Quên mount thư mục `/etc/kubernetes/psa` vào Pod kube-apiserver: tiến trình không thấy tệp và không khởi động.
- Không miễn `kube-system`: các Pod hệ thống đặc quyền như `kube-proxy` không được tạo lại khi bị xoá.
- Namespace của CNI hoặc add-on cần đặc quyền mà chưa có label riêng cũng bị mặc định mới chặn khi Pod được tạo lại.
- Kiểm bằng namespace đã có label `enforce` thì kết quả theo label đó, không chứng minh được mặc định mới.
