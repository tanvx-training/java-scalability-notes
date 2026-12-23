@@@ cks-sh-kernel-01
comp: sh-kernel
level: 1
minutes: 4
title: Áp dụng seccomp mặc định của container runtime cho Deployment
context: namespace `media`
docs: Restrict a Container's Syscalls with seccomp | https://kubernetes.io/docs/tutorials/security/seccomp/
refs: cks-study-guide, ckadbook-20
@@task
Deployment `thumbnailer` trong namespace `media` đang chạy không khai cấu hình seccomp.

Sửa Deployment để mọi container trong Pod dùng profile seccomp mặc định của container runtime, khai ở cấp Pod. Bảo đảm rollout hoàn tất.
@@setup
```bash
kubectl create namespace media
kubectl -n media create deployment thumbnailer --image=nginx:1.27-alpine --replicas=2
```
@@solution
Profile mặc định của runtime ứng với `type: RuntimeDefault`. Patch `securityContext` của Pod template là đủ.

```bash
kubectl -n media patch deployment thumbnailer -p \
  '{"spec":{"template":{"spec":{"securityContext":{"seccompProfile":{"type":"RuntimeDefault"}}}}}}'
kubectl -n media rollout status deployment thumbnailer
```
@@check
```bash
kubectl -n media get deploy thumbnailer -o jsonpath='{.spec.template.spec.securityContext.seccompProfile.type}{"\n"}'   # RuntimeDefault
kubectl -n media exec deploy/thumbnailer -- grep '^Seccomp:' /proc/1/status   # Seccomp: 2
```
@@traps
- Đặt `securityContext` ở cấp Deployment (`spec.securityContext`) là sai chỗ; nó thuộc `spec.template.spec`.
- Container đặt `privileged: true` luôn chạy `Unconfined`, khai seccomp cũng không có tác dụng.

@@@ cks-sh-kernel-02
comp: sh-kernel
level: 2
minutes: 8
title: Cài profile seccomp tuỳ chỉnh lên node và chạy Pod với nó
context: node `worker-1` (ssh sẵn), namespace `sandbox-07`
docs: Restrict a Container's Syscalls with seccomp | https://kubernetes.io/docs/tutorials/security/seccomp/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trên node `worker-1` có sẵn tệp profile `/opt/course/2/deny-mkdir.json`. Namespace `sandbox-07` đã tồn tại.

1. Đặt profile vào thư mục seccomp của kubelet trên `worker-1`, dưới đường dẫn con `profiles/deny-mkdir.json`.
2. Tạo Pod `no-mkdir` trong `sandbox-07`, chạy trên `worker-1`, image `busybox:1.36`, lệnh `sleep 86400`, container dùng profile này.
@@setup
Cần cluster kubeadm hoặc tương đương mà bạn ssh được vào worker. Đổi `worker-1` thành tên node của bạn.

```bash
kubectl create namespace sandbox-07
# chạy trên node worker-1
sudo mkdir -p /opt/course/2
cat <<'EOF' | sudo tee /opt/course/2/deny-mkdir.json
{
  "defaultAction": "SCMP_ACT_ALLOW",
  "syscalls": [
    {
      "names": ["mkdir", "mkdirat"],
      "action": "SCMP_ACT_ERRNO"
    }
  ]
}
EOF
```
@@solution
Kubelet tìm profile `Localhost` trong `/var/lib/kubelet/seccomp/` của chính node chạy Pod.

```bash
ssh worker-1
sudo mkdir -p /var/lib/kubelet/seccomp/profiles
sudo cp /opt/course/2/deny-mkdir.json /var/lib/kubelet/seccomp/profiles/
exit
```

Trong Pod, `localhostProfile` là đường dẫn tương đối so với thư mục đó.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: no-mkdir
  namespace: sandbox-07
spec:
  nodeName: worker-1
  containers:
  - name: no-mkdir
    image: busybox:1.36
    command: ["sleep", "86400"]
    securityContext:
      seccompProfile:
        type: Localhost
        localhostProfile: profiles/deny-mkdir.json
```

```bash
kubectl apply -f no-mkdir.yaml
```
@@check
```bash
kubectl -n sandbox-07 get pod no-mkdir -o wide            # Running trên worker-1
kubectl -n sandbox-07 exec no-mkdir -- mkdir /tmp/probe   # Operation not permitted
kubectl -n sandbox-07 exec no-mkdir -- touch /tmp/file    # thành công
```
@@traps
- `localhostProfile` ghi đường dẫn tuyệt đối bị API server từ chối; chỉ ghi phần sau `/var/lib/kubelet/seccomp/`.
- Chép profile lên control plane thay vì node chạy Pod làm container kẹt ở `CreateContainerError`.

@@@ cks-sh-kernel-03
comp: sh-kernel
level: 2
minutes: 8
title: Nạp profile AppArmor và áp dụng cho một Pod
context: node `worker-1` (ssh sẵn), namespace `ledger`
docs: Restrict a Container's Access to Resources with AppArmor | https://kubernetes.io/docs/tutorials/security/apparmor/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trên node `worker-1` có tệp profile AppArmor `/etc/apparmor.d/ledger-readonly`, chưa được nạp vào kernel. Namespace `ledger` đã tồn tại.

1. Nạp profile này ở chế độ enforce trên `worker-1`.
2. Tạo Pod `auditor` trong `ledger`, chạy trên `worker-1`, image `busybox:1.36`, lệnh `sleep 86400`, container bị ràng buộc bởi profile vừa nạp.
@@setup
Cần worker chạy Linux có bật AppArmor (ví dụ VM Ubuntu trong cluster kubeadm). Cluster kind trên macOS thường không đáp ứng.

```bash
kubectl create namespace ledger
# chạy trên node worker-1
cat <<'EOF' | sudo tee /etc/apparmor.d/ledger-readonly
#include <tunables/global>

profile k8s-deny-write flags=(attach_disconnected) {
  #include <abstractions/base>

  file,

  deny /** w,
}
EOF
```
@@solution
Tên cần khai trong Pod là tên sau từ khoá `profile` bên trong tệp, không phải tên tệp. Nạp profile rồi xác nhận.

```bash
ssh worker-1
grep '^profile' /etc/apparmor.d/ledger-readonly
sudo apparmor_parser -q /etc/apparmor.d/ledger-readonly
sudo aa-status | grep k8s-deny-write
exit
```

Dùng trường `securityContext.appArmorProfile` với `type: Localhost`.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: auditor
  namespace: ledger
spec:
  nodeName: worker-1
  containers:
  - name: auditor
    image: busybox:1.36
    command: ["sleep", "86400"]
    securityContext:
      appArmorProfile:
        type: Localhost
        localhostProfile: k8s-deny-write
```

```bash
kubectl apply -f auditor.yaml
```
@@check
```bash
kubectl -n ledger get pod auditor                                # Running
kubectl -n ledger exec auditor -- cat /proc/1/attr/current       # k8s-deny-write (enforce)
kubectl -n ledger exec auditor -- touch /tmp/probe               # Permission denied
```
@@traps
- Điền tên tệp `ledger-readonly` vào `localhostProfile` thì container không khởi động được vì kernel không có profile tên đó.
- Nạp bằng `apparmor_parser -C` là chế độ complain: vi phạm chỉ được ghi log, `touch` vẫn thành công.

@@@ cks-sh-kernel-04
comp: sh-kernel
level: 3
minutes: 12
title: Pod của Deployment gateway không khởi động được sau khi gia cố
context: node `worker-1` (ssh sẵn), namespace `edge-proxy`
docs: Restrict a Container's Syscalls with seccomp | https://kubernetes.io/docs/tutorials/security/seccomp/
docs: Restrict a Container's Access to Resources with AppArmor | https://kubernetes.io/docs/tutorials/security/apparmor/
refs: cks-study-guide, ckabook-21
@@task
Deployment `gateway` trong namespace `edge-proxy` vừa được thêm cấu hình seccomp và AppArmor, sau đó không Pod nào chạy được.

Profile seccomp và profile AppArmor mà đội bảo mật giao đã được chép lên node `worker-1`. Sửa để Deployment có đủ 2 Pod Ready.

Không được gỡ bỏ hay đặt `Unconfined`/`RuntimeDefault` cho một trong hai cơ chế, và không sửa nội dung hai tệp profile.
@@setup
Cần worker Linux có bật AppArmor, ssh được. Đổi `worker-1` thành tên node của bạn (cả trong `nodeSelector`).

```bash
# chạy trên node worker-1
sudo mkdir -p /var/lib/kubelet/seccomp/profiles
echo '{"defaultAction": "SCMP_ACT_LOG"}' | sudo tee /var/lib/kubelet/seccomp/profiles/gateway-log.json
cat <<'EOF' | sudo tee /etc/apparmor.d/gateway-restrict
#include <tunables/global>

profile k8s-gateway flags=(attach_disconnected) {
  #include <abstractions/base>

  file,
  network,

  deny /etc/** w,
}
EOF

# chạy trên máy có kubectl
kubectl create namespace edge-proxy
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gateway
  namespace: edge-proxy
spec:
  replicas: 2
  selector:
    matchLabels:
      app: gateway
  template:
    metadata:
      labels:
        app: gateway
    spec:
      nodeSelector:
        kubernetes.io/hostname: worker-1
      securityContext:
        seccompProfile:
          type: Localhost
          localhostProfile: gateway-log.json
      containers:
      - name: gateway
        image: busybox:1.36
        command: ["sleep", "86400"]
        securityContext:
          appArmorProfile:
            type: Localhost
            localhostProfile: gateway-restrict
EOF
```
@@solution
Đọc trạng thái và Events của Pod trước, rồi đối chiếu từng tên profile trong manifest với thực tế trên node.

```bash
kubectl -n edge-proxy get pods
kubectl -n edge-proxy describe pod -l app=gateway
kubectl -n edge-proxy get deploy gateway -o yaml
ssh worker-1
sudo ls -R /var/lib/kubelet/seccomp
grep -r '^profile' /etc/apparmor.d/gateway-restrict
sudo aa-status | grep k8s-gateway
```

Có ba chỗ sai, mà Events thường chỉ báo một lỗi mỗi lần: tệp seccomp nằm trong thư mục con `profiles/`; profile AppArmor tên là `k8s-gateway` chứ không phải tên tệp; và profile đó chưa được nạp (`aa-status` không có dòng nào). Nạp trên node:

```bash
sudo apparmor_parser -q /etc/apparmor.d/gateway-restrict
sudo aa-status | grep k8s-gateway
exit
```

Sau đó sửa hai giá trị trong Deployment.

```bash
kubectl -n edge-proxy edit deployment gateway
```

Đổi `seccompProfile.localhostProfile` thành `profiles/gateway-log.json` và `appArmorProfile.localhostProfile` thành `k8s-gateway`.

```bash
kubectl -n edge-proxy rollout status deployment gateway
```
@@check
```bash
kubectl -n edge-proxy get deploy gateway                                  # READY 2/2
kubectl -n edge-proxy exec deploy/gateway -- cat /proc/1/attr/current     # k8s-gateway (enforce)
kubectl -n edge-proxy exec deploy/gateway -- grep '^Seccomp:' /proc/1/status   # Seccomp: 2
kubectl -n edge-proxy exec deploy/gateway -- touch /etc/probe             # Permission denied
```
@@traps
- Sửa theo lỗi đầu tiên trong Events rồi dừng: lỗi của cơ chế còn lại vẫn chặn container, phải xem lại Events của Pod mới.
- Sửa tên profile trong manifest nhưng không nạp profile bằng `apparmor_parser` thì container vẫn không khởi động được.

@@@ cks-sh-kernel-05
comp: sh-kernel
level: 2
minutes: 8
title: Bật seccomp mặc định cho mọi workload trên một node
context: node `worker-1` (ssh sẵn), namespace `batch-jobs`
docs: Restrict a Container's Syscalls with seccomp | https://kubernetes.io/docs/tutorials/security/seccomp/
docs: Set Kubelet Parameters Via A Configuration File | https://kubernetes.io/docs/tasks/administer-cluster/kubelet-config-file/
refs: cks-study-guide, ckabook-22
@@task
Đội bảo mật yêu cầu container trên node `worker-1` không khai seccomp phải dùng profile `RuntimeDefault` thay vì `Unconfined`.

1. Cấu hình kubelet của `worker-1` để đạt yêu cầu này.
2. Tạo Pod `probe` trong namespace `batch-jobs` (đã có), chạy trên `worker-1`, image `busybox:1.36`, lệnh `sleep 86400`, không khai `securityContext`.
3. Ghi dòng `Seccomp:` trong `/proc/1/status` của container đó vào tệp `/opt/course/5/seccomp.txt` trên máy bạn chạy `kubectl`.
@@setup
Cần cluster kubeadm hoặc kind mà bạn vào được shell của worker. Đổi `worker-1` thành tên node của bạn.

```bash
kubectl create namespace batch-jobs
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Trường cần bật là `seccompDefault` trong tệp cấu hình kubelet. Sao lưu trước khi sửa vì kubelet không chạy nếu YAML sai.

```bash
ssh worker-1
sudo cp /var/lib/kubelet/config.yaml /root/kubelet-config.bak
sudo vi /var/lib/kubelet/config.yaml
```

Thêm dòng này ở cấp ngoài cùng (nếu đã có `seccompDefault` thì sửa giá trị):

```yaml
seccompDefault: true
```

```bash
sudo systemctl restart kubelet
sudo systemctl status kubelet
exit
```

Tạo Pod sau khi kubelet đã chạy lại rồi ghi kết quả.

```bash
kubectl -n batch-jobs run probe --image=busybox:1.36 \
  --overrides='{"spec":{"nodeName":"worker-1"}}' -- sleep 86400
kubectl -n batch-jobs wait --for=condition=Ready pod/probe
kubectl -n batch-jobs exec probe -- grep '^Seccomp:' /proc/1/status > /opt/course/5/seccomp.txt
```
@@check
```bash
kubectl get node worker-1          # Ready
cat /opt/course/5/seccomp.txt      # Seccomp: 2
```
Giá trị `2` là đang lọc syscall bằng filter, `0` là không có seccomp.
@@traps
- Quên `systemctl restart kubelet` thì cấu hình mới chưa có hiệu lực và Pod vẫn cho `Seccomp: 0`.
- Container tạo trước khi đổi cấu hình không tự nhận profile; phải tạo Pod sau khi restart kubelet.
