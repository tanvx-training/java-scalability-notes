# Phụ lục A. Đáp án các câu hỏi ôn tập

## Chương 2, "Cluster Setup"

1. Tạo một file có tên `deny-egress-external.yaml` để định nghĩa network policy. Network policy cần đặt Pod selector là `app=backend` và khai báo policy type `Egress`. Hãy đảm bảo cho phép port 53 cho cả hai protocol UDP và TCP. Namespace selector của egress policy cần dùng `{}` để chọn tất cả namespace:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-egress-external
spec:
  podSelector:
    matchLabels:
      app: backend
  policyTypes:
  - Egress
  egress:
  - to:
    - namespaceSelector: {}
    ports:
    - port: 53
      protocol: UDP
    - port: 53
      protocol: TCP
```

Chạy lệnh `apply` để tạo đối tượng network policy từ file YAML:

```bash
$ kubectl apply -f deny-egress-external.yaml
```

2. Một Pod không khớp với label selection của network policy có thể gọi tới một URL bên ngoài cluster. Trong trường hợp này, label được gán là `app=frontend`:

```bash
$ kubectl run web --image=busybox:1.36.0 -l app=frontend --port=80 -i
  --rm --restart=Never -- wget http://google.com --timeout=5 --tries=1
Connecting to google.com (142.250.69.238:80)
Connecting to www.google.com (142.250.72.4:80)
saving to /'index.html'
index.html           100% |**| 13987 \
0:00:00 ETA
/'index.html' saved
pod "web" deleted
```

3. Một Pod khớp với label selection của network policy không thể gọi tới một URL bên ngoài cluster. Trong trường hợp này, label được gán là `app=backend`:

```bash
$ kubectl run web --image=busybox:1.36.0 -l app=backend --port=80 -it
  --rm --restart=Never -- wget http://google.com --timeout=5 --tries=1
wget: download timed out
pod "web" deleted
pod default/web terminated (Error)
```

4. Trước tiên, hãy xem Dashboard đã được cài đặt hay chưa. Bạn có thể kiểm tra namespace mà Dashboard thường tạo ra:

```bash
$ kubectl get ns kubernetes-dashboard
NAME                   STATUS   AGE
kubernetes-dashboard   Active   109s
```

Nếu namespace không tồn tại, bạn có thể coi như Dashboard chưa được cài đặt. Hãy cài đặt bằng lệnh sau:

```bash
$ kubectl apply -f https://raw.githubusercontent.com/kubernetes/\
dashboard/v2.6.0/aio/deploy/recommended.yaml
```

Tạo ServiceAccount, ClusterRole và ClusterRoleBinding. Hãy đảm bảo ClusterRole chỉ cho phép list các đối tượng Deployment. YAML manifest sau đã được lưu trong file `dashboard-observer-user.yaml`:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: observer-user
  namespace: kubernetes-dashboard
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  annotations:
    rbac.authorization.kubernetes.io/autoupdate: "true"
  name: cluster-observer
rules:
- apiGroups:
  - 'apps'
  resources:
  - 'deployments'
  verbs:
  - list
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: observer-user
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: cluster-observer
subjects:
- kind: ServiceAccount
  name: observer-user
  namespace: kubernetes-dashboard
```

Tạo các đối tượng bằng lệnh sau:

```bash
$ kubectl apply -f dashboard-observer-user.yaml
```

5. Chạy lệnh sau để tạo một token cho ServiceAccount. Tuỳ chọn `--duration 0s` đảm bảo token sẽ không bao giờ hết hạn. Sao chép token được in ra trong console output của lệnh:

```bash
$ kubectl create token observer-user -n kubernetes-dashboard \
  --duration 0s
eyJhbGciOiJSUzI1NiIsImtpZCI6Ik5lNFMxZ1...
```

Chạy lệnh proxy và mở link http://localhost:8001/api/v1/namespaces/kubernetes-dashboard/services/https:kubernetes-dashboard:/proxy trong trình duyệt:

```bash
$ kubectl proxy
```

Chọn phương thức xác thực "Token" và dán token bạn đã sao chép trước đó. Đăng nhập vào Dashboard. Bạn sẽ thấy chỉ có các đối tượng Deployment là list được (xem Hình A-1). Tất cả các đối tượng khác sẽ hiển thị "There is nothing to display here." Hình A-2 hiển thị danh sách Pod.

![Hình A-1. Giao diện Dashboard: được phép xem Deployment](images/A-answers-to-review-questions/fig-01.png)

*Hình A-1. Giao diện Dashboard: được phép xem Deployment*

![Hình A-2. Giao diện Dashboard: không được phép xem Pod](images/A-answers-to-review-questions/fig-02.png)

*Hình A-2. Giao diện Dashboard: không được phép xem Pod*

6. Tải binary của API server bằng lệnh sau:

```bash
$ curl -LO "https://dl.k8s.io/v1.26.1/bin/linux/amd64/kube-apiserver"
```

Tiếp theo, tải file SHA256 của cùng binary đó, nhưng thuộc một phiên bản khác. Lệnh sau tải file cho phiên bản 1.23.1:

```bash
$ curl -LO "https://dl.k8s.io/v1.23.1/bin/linux/amd64/\
kube-apiserver.sha256"
```

So sánh file binary với file checksum sẽ cho kết quả thất bại, vì hai phiên bản không khớp nhau:

```bash
$ echo "$(cat kube-apiserver.sha256)  kube-apiserver" | shasum -a 256
  --check
kube-apiserver: FAILED
shasum: WARNING: 1 computed checksum did NOT match
```

## Chương 3, "Cluster Hardening"

1. Tạo một private key bằng file thực thi `openssl`. Đặt tên file mang tính gợi nhớ, chẳng hạn `jill.key`. Tuỳ chọn `-subj` cung cấp username (CN) và group (O). Lệnh sau dùng username `jill` và group có tên `observer`:

```bash
$ openssl genrsa -out jill.key 2048
$ openssl req -new -key jill.key -out jill.csr -subj \
  "/CN=jill/O=observer"
```

Lấy giá trị mã hoá base64 của nội dung file CSR bằng lệnh sau. Bạn sẽ cần nó khi tạo đối tượng CertificateSigningRequest ở bước tiếp theo:

```bash
$ cat jill.csr | base64 | tr -d "\n"
LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tL...
```

Script sau tạo một đối tượng CertificateSigningRequest:

```bash
$ cat <<EOF | kubectl apply -f -
apiVersion: certificates.k8s.io/v1
kind: CertificateSigningRequest
metadata:
  name: jill
spec:
  request: LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tL...
  signerName: kubernetes.io/kube-apiserver-client
  expirationSeconds: 86400
  usages:
  - client auth
EOF
```

Dùng lệnh `certificate approve` để phê duyệt yêu cầu ký và export certificate đã được cấp:

```bash
$ kubectl certificate approve jill
$ kubectl get csr jill -o jsonpath={.status.certificate}| base64 \
  -d > jill.crt
```

Thêm user vào file kubeconfig và thêm context cho user đó. Tên cluster dùng ở đây là `minikube`. Với môi trường Kubernetes của bạn, tên này có thể khác:

```bash
$ kubectl config set-credentials jill --client-key=jill.key \
  --client-certificate=jill.crt --embed-certs=true
$ kubectl config set-context jill --cluster=minikube --user=jill
```

2. Tạo Role và RoleBinding. Các lệnh imperative sau gán các verb `get`, `list` và `watch` trên Pod, ConfigMap và Secret cho subject tên `observer` thuộc kiểu `group`. User `jill` là thành viên của group này:

```bash
$ kubectl create role observer --verb=create --verb=get --verb=list \
  --verb=watch --resource=pods --resource=configmaps --resource=secrets
$ kubectl create rolebinding observer-binding --role=observer \
  --group=observer
```

3. Chuyển sang context của user:

```bash
$ kubectl config use-context jill
```

Chúng ta sẽ chọn một thao tác được phép, đó là list các đối tượng ConfigMap. User được ủy quyền để thực hiện lời gọi này:

```bash
$ kubectl get configmaps
NAME               DATA   AGE
kube-root-ca.crt   1      16m
```

Việc list node sẽ không được ủy quyền. User không có các quyền phù hợp:

```bash
$ kubectl get nodes
Error from server (Forbidden): nodes is forbidden: User "jill" cannot
list resource "nodes" in API group "" at the cluster scope
```

Chuyển trở lại context admin:

```bash
$ kubectl config use-context minikube
```

4. Tạo namespace `t23`:

```bash
$ kubectl create namespace t23
```

Tạo service account `api-call` trong namespace đó:

```bash
$ kubectl create serviceaccount api-call -n t23
```

Định nghĩa một file YAML manifest có tên `pod.yaml`. Nội dung file định nghĩa một Pod thực hiện lời gọi HTTPS GET tới API server để lấy danh sách Service trong namespace `default`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: service-list
  namespace: t23
spec:
  serviceAccountName: api-call
  containers:
  - name: service-list
    image: alpine/curl:3.14
    command: ['sh', '-c', 'while true; do curl -s -k -m 5 -H "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/serviceaccount/token)" https://kubernetes.default.svc.cluster.local/api/v1/namespaces/default/services; sleep 10; done']
```

Tạo Pod bằng lệnh sau:

```bash
$ kubectl apply -f pod.yaml
```

Kiểm tra log của Pod. Lời gọi API không được ủy quyền, như thể hiện trong log output sau:

```bash
$ kubectl logs service-list -n t23
{
  "kind": "Status",
  "apiVersion": "v1",
  "metadata": {},
  "status": "Failure",
  "message": "services is forbidden: User \"system:serviceaccount:t23
              :api-call\" cannot list resource \"services\" in API \
              group \"\" in the namespace \"default\"",
  "reason": "Forbidden",
  "details": {
    "kind": "services"
  },
  "code": 403
}
```

5. Tạo YAML manifest trong file `clusterrole.yaml`, như sau:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: list-services-clusterrole
rules:
- apiGroups: [""]
  resources: ["services"]
  verbs: ["list"]
```

Tham chiếu ClusterRole này trong một RoleBinding được định nghĩa trong file `rolebinding.yaml`. Phần subject cần liệt kê service account `api-call` trong namespace `t23`:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: serviceaccount-service-rolebinding
subjects:
- kind: ServiceAccount
  name: api-call
  namespace: t23
roleRef:
  kind: ClusterRole
  name: list-services-clusterrole
  apiGroup: rbac.authorization.k8s.io
```

Tạo cả hai đối tượng từ các YAML manifest:

```bash
$ kubectl apply -f clusterrole.yaml
$ kubectl apply -f rolebinding.yaml
```

Lời gọi API chạy bên trong container lúc này sẽ được ủy quyền và được phép list các đối tượng Service trong namespace `default`. Như thể hiện trong output sau, namespace hiện có ít nhất một đối tượng Service, đó là Service `kubernetes.default`:

```bash
$ kubectl logs service-list -n t23
{
  "kind": "ServiceList",
  "apiVersion": "v1",
  "metadata": {
    "resourceVersion": "1108"
  },
  "items": [
     {
       "metadata": {
         "name": "kubernetes",
         "namespace": "default",
         "uid": "30eb5425-8f60-4bb7-8331-f91fe0999e20",
         "resourceVersion": "199",
         "creationTimestamp": "2022-09-08T18:06:52Z",
         "labels": {
           "component": "apiserver",
           "provider": "kubernetes"
       },
       ...
     }
  ]
}
```

6. Tạo token cho service account bằng lệnh sau:

```bash
$ kubectl create token api-call -n t23
eyJhbGciOiJSUzI1NiIsImtpZCI6IjBtQkJzVWlsQjl...
```

Thay đổi định nghĩa Pod hiện có bằng cách xoá và tạo lại đối tượng đang chạy. Thêm attribute vô hiệu hoá việc tự động mount token, như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: service-list
  namespace: t23
spec:
  serviceAccountName: api-call
  automountServiceAccountToken: false
  containers:
  - name: service-list
    image: alpine/curl:3.14
    command: ['sh', '-c', 'while true; do curl -s -k -m 5 \
              -H "Authorization: Bearer eyJhbGciOiJSUzI1NiIsImtpZCI6I
              BtQkJzVWlsQjl" https://kubernetes.default.svc.cluster.
              local/api/v1/namespaces/default/services; sleep 10; \
              done']
```

API server sẽ cho phép HTTPS request thực hiện với token của service account được xác thực và ủy quyền:

```bash
$ kubectl logs service-list -n t23
{
  "kind": "ServiceList",
  "apiVersion": "v1",
  "metadata": {
    "resourceVersion": "81194"
  },
  "items": [
     {
       "metadata": {
         "name": "kubernetes",
         "namespace": "default",
         "uid": "30eb5425-8f60-4bb7-8331-f91fe0999e20",
         "resourceVersion": "199",
         "creationTimestamp": "2022-09-08T18:06:52Z",
         "labels": {
           "component": "apiserver",
           "provider": "kubernetes"
       },
       ...
     }
  ]
}
```

7. Lời giải của bài tập mẫu này cần khá nhiều bước thủ công. Các lệnh sau đây không hiển thị output.

Mở một shell tương tác tới control plane node bằng Vagrant:

```bash
$ vagrant ssh kube-control-plane
```

Nâng cấp `kubeadm` lên phiên bản 1.26.1 và áp dụng:

```bash
$ sudo apt-mark unhold kubeadm && sudo apt-get update && sudo apt-get
  install -y kubeadm=1.26.1-00 && sudo apt-mark hold kubeadm
$ sudo kubeadm upgrade apply v1.26.1
```

Drain node, nâng cấp kubelet và `kubectl`, khởi động lại kubelet, rồi uncordon node:

```bash
$ kubectl drain kube-control-plane --ignore-daemonsets
$ sudo apt-get update && sudo apt-get install -y \
  --allow-change-held-packages kubelet=1.26.1-00 kubectl=1.26.1-00
$ sudo systemctl daemon-reload
$ sudo systemctl restart kubelet
$ kubectl uncordon kube-control-plane
```

Phiên bản của node lúc này phải hiển thị là v1.26.1. Thoát khỏi node:

```bash
$ kubectl get nodes
$ exit
```

Mở một shell tương tác tới worker node đầu tiên bằng Vagrant. Lặp lại tất cả các bước sau cho worker node:

```bash
$ vagrant ssh kube-worker-1
```

Nâng cấp `kubeadm` lên phiên bản 1.26.1 và áp dụng cho node:

```bash
$ sudo apt-get update && sudo apt-get install -y \
  --allow-change-held-packages kubeadm=1.26.1-00
$ sudo kubeadm upgrade node
```

Drain node, nâng cấp kubelet và `kubectl`, khởi động lại kubelet, rồi uncordon node:

```bash
$ kubectl drain kube-worker-1 --ignore-daemonsets
$ sudo apt-get update && sudo apt-get install -y \
  --allow-change-held-packages kubelet=1.26.1-00 kubectl=1.26.1-00
$ sudo systemctl daemon-reload
$ sudo systemctl restart kubelet
$ kubectl uncordon kube-worker-1
```

Phiên bản của node lúc này phải hiển thị là v1.26.1. Thoát ra khỏi node:

```bash
$ kubectl get nodes
$ exit
```

## Chương 4, "System Hardening"

1. Mở shell vào worker node bằng lệnh sau:

```bash
$ vagrant ssh kube-worker-1
```

Xác định process đang expose port 21. Một cách làm là dùng lệnh `lsof`. Lệnh đang expose port này là `vsftpd`:

```bash
$ sudo lsof -i :21
COMMAND   PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
vsftpd  10178 root    3u  IPv6  56850      0t0  TCP *:ftp (LISTEN)
```

Ngoài ra, bạn cũng có thể dùng lệnh `ss`, như sau:

```bash
$ sudo ss -at -pn '( dport = :21 or sport = :21 )'
State   Recv-Q   Send-Q   Local Address:Port \
   Peer Address:Port   Process
LISTEN  0   32   *:21 \
   *:*   users:(("vsftpd",pid=10178,fd=3))
```

Process `vsftpd` đã được khởi động dưới dạng service:

```bash
$ sudo systemctl status vsftpd
● vsftpd.service - vsftpd FTP server
     Loaded: loaded (/lib/systemd/system/vsftpd.service; enabled; \
             vendor preset: enabled)
     Active: active (running) since Thu 2022-10-06 14:39:12 UTC; \
             11min ago
   Main PID: 10178 (vsftpd)
      Tasks: 1 (limit: 1131)
     Memory: 604.0K
     CGroup: /system.slice/vsftpd.service
             └─10178 /usr/sbin/vsftpd /etc/vsftpd.conf

Oct 06 14:39:12 kube-worker-1 systemd[1]: Starting vsftpd FTP server.
Oct 06 14:39:12 kube-worker-1 systemd[1]: Started vsftpd FTP server.
```

Tắt service và gỡ cài đặt package:

```bash
$ sudo systemctl stop vsftpd
$ sudo systemctl disable vsftpd
$ sudo apt purge --auto-remove -y vsftpd
```

Kiểm tra port, bạn sẽ thấy nó không còn được liệt kê nữa:

```bash
$ sudo lsof -i :21
```

Thoát ra khỏi node:

```bash
$ exit
```

2. Mở shell vào worker node bằng lệnh sau:

```bash
$ vagrant ssh kube-worker-1
```

Tạo AppArmor profile tại `/etc/apparmor.d/network-deny` bằng lệnh `sudo vim /etc/apparmor.d/network-deny`. Nội dung file sẽ như sau:

```text
#include <tunables/global>

profile network-deny flags=(attach_disconnected) {
  #include <abstractions/base>

  network,
}
```

Enforce AppArmor profile bằng cách chạy lệnh sau:

```bash
$ sudo apparmor_parser /etc/apparmor.d/network-deny
```

Bạn không thể sửa đối tượng Pod hiện có để thêm annotation cho AppArmor. Bạn sẽ cần xoá đối tượng trước. Ghi định nghĩa của Pod ra file:

```bash
$ kubectl get pod -o yaml > pod.yaml
$ kubectl delete pod network-call
```

Sửa file `pod.yaml` để thêm annotation AppArmor. Với annotation này, dùng tên container `network-call` làm một phần hậu tố của key và `localhost/network-deny` làm value. Hậu tố `network-deny` tham chiếu tới tên của AppArmor profile. Sau khi dọn dẹp một chút, nội dung cuối cùng có thể như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: network-call
  annotations:
    container.apparmor.security.beta.kubernetes.io/network-call: \
    localhost/network-deny
spec:
  containers:
  - name: network-call
    image: alpine/curl:3.14
    command: ["sh", "-c", "while true; do ping -c 1 google.com; \
              sleep 5; done"]
```

Tạo Pod từ manifest. Sau vài giây, Pod sẽ chuyển sang trạng thái "Running":

```bash
$ kubectl create -f pod.yaml
$ kubectl get pod network-call
NAME           READY   STATUS    RESTARTS   AGE
network-call   1/1     Running   0          27s
```

AppArmor ngăn Pod thực hiện lời gọi mạng. Bạn có thể kiểm tra log để xác nhận:

```bash
$ kubectl logs network-call
...
sh: ping: Permission denied
sh: sleep: Permission denied
```

Thoát ra khỏi node:

```bash
$ exit
```

3. Mở shell vào worker node bằng lệnh sau:

```bash
$ vagrant ssh kube-worker-1
```

Tạo thư mục đích cho các seccomp profile:

```bash
$ sudo mkdir -p /var/lib/kubelet/seccomp/profiles
```

Thêm file `audit.json` vào thư mục `/var/lib/kubelet/seccomp/profiles` với nội dung sau:

```json
{
    "defaultAction": "SCMP_ACT_LOG"
}
```

Bạn không thể sửa đối tượng Pod hiện có để thêm cấu hình seccomp qua security context. Bạn sẽ cần xoá đối tượng trước. Ghi định nghĩa của Pod ra file:

```bash
$ kubectl get pod -o yaml > pod.yaml
$ kubectl delete pod network-call
```

Sửa file `pod.yaml`. Trỏ seccomp profile tới file định nghĩa. Sau khi dọn dẹp một chút, nội dung cuối cùng có thể như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: network-call
spec:
  securityContext:
    seccompProfile:
      type: Localhost
      localhostProfile: profiles/audit.json
  containers:
  - name: network-call
    image: alpine/curl:3.14
    command: ["sh", "-c", "while true; do ping -c 1 google.com; \
              sleep 5; done"]
    securityContext:
      allowPrivilegeEscalation: false
```

Tạo Pod từ manifest. Sau vài giây, Pod sẽ chuyển sang trạng thái "Running":

```bash
$ kubectl create -f pod.yaml
$ kubectl get pod network-call
NAME           READY   STATUS    RESTARTS   AGE
network-call   1/1     Running   0          27s
```

Bạn sẽ tìm thấy các mục log cho syscall, ví dụ cho lệnh `sleep`:

```bash
$ sudo cat /var/log/syslog
Oct  6 16:25:06 ubuntu-focal kernel: [ 2114.894122] audit: type=1326
audit(1665073506.099:23761): auid=4294967295 uid=0 gid=0 \
ses=4294967295 pid=19226 comm="sleep" exe="/bin/busybox" \
sig=0 arch=c000003e syscall=231 compat=0 ip=0x7fc026adbf0b \
code=0x7ffc0000
```

Thoát ra khỏi node:

```bash
$ exit
```

4. Tạo định nghĩa Pod trong file `pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: sysctl-pod
spec:
  securityContext:
    sysctls:
    - name: net.core.somaxconn
      value: "1024"
    - name: debug.iotrace
      value: "1"
  containers:
  - name: nginx
    image: nginx:1.23.1
```

Tạo Pod rồi kiểm tra trạng thái. Bạn sẽ thấy trạng thái là "SysctlForbidden":

```bash
$ kubectl create -f pod.yaml
$ kubectl get pods
NAME         READY   STATUS            RESTARTS   AGE
sysctl-pod   0/1     SysctlForbidden   0          4s
```

Event log sẽ cho bạn biết thêm về nguyên nhân:

```bash
$ kubectl describe pod sysctl-pod
...
Events:
  Type     Reason           Age    From    \
             Message
  ----     ------           ----   ----    \
             -------
  Warning  SysctlForbidden  2m48s  kubelet \
             forbidden sysctl: "net.core.somaxconn" \
             not allowlisted
```

## Chương 5, "Minimize Microservice Vulnerabilities"

1. Định nghĩa Pod với các thiết lập bảo mật trong file `busybox-security-context.yaml`. Bạn có thể xem nội dung trong YAML manifest sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: busybox-security-context
spec:
  securityContext:
    runAsUser: 1000
    runAsGroup: 3000
    fsGroup: 2000
  volumes:
  - name: vol
    emptyDir: {}
  containers:
  - name: busybox
    image: busybox:1.28
    command: ["sh", "-c", "sleep 1h"]
    volumeMounts:
    - name: vol
      mountPath: /data/test
    securityContext:
      allowPrivilegeEscalation: false
```

Tạo Pod bằng lệnh sau:

```bash
$ kubectl apply -f busybox-security-context.yaml
$ kubectl get pod busybox-security-context
NAME                       READY   STATUS    RESTARTS   AGE
busybox-security-context   1/1     Running   0          54s
```

Mở shell vào container và tạo file. Bạn sẽ thấy group của file là 2000, đúng như security context định nghĩa:

```bash
$ kubectl exec busybox-security-context -it -- /bin/sh
/ $ cd /data/test
/data/test $ touch hello.txt
/data/test $ ls -l
total 0
-rw-r--r--    1 1000     2000             0 Nov 21 18:29 hello.txt
/data/test $ exit
```

2. Khai báo namespace tên `audited` trong file `psa-namespace.yaml`. Đặt label PSA với level `baseline` và mode `warn`:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: audited
  labels:
    pod-security.kubernetes.io/warn: baseline
```

Tạo namespace từ YAML manifest:

```bash
$ kubectl apply -f psa-namespace.yaml
```

Bạn có thể tạo ra lỗi bằng cách dùng cấu hình Pod sau trong file `psa-pod.yaml`. YAML manifest đặt attribute `hostNetwork: true`, điều không được phép ở level `baseline`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: busybox
  namespace: audited
spec:
  hostNetwork: true
  containers:
  - name: busybox
    image: busybox:1.28
    command: ["sh", "-c", "sleep 1h"]
```

Việc tạo Pod sẽ hiển thị một thông báo cảnh báo. Dù vậy Pod vẫn được tạo. Bạn có thể ngăn việc tạo Pod bằng cách cấu hình PSA với level `restricted`:

```bash
$ kubectl apply -f psa-pod.yaml
Warning: would violate PodSecurity "baseline:latest": host namespaces
(hostNetwork=true)
pod/busybox created
$ kubectl get pod busybox -n audited
NAME      READY   STATUS    RESTARTS   AGE
busybox   1/1     Running   0          2m21s
```

3. Bạn có thể cài đặt Gatekeeper bằng lệnh sau:

```bash
$ kubectl apply -f https://raw.githubusercontent.com/open-policy-agent/gatekeeper/master/deploy/gatekeeper.yaml
```

Thư viện Gatekeeper mô tả một ConstraintTemplate để định nghĩa giới hạn số replica. Hãy xem YAML manifest được mô tả trên trang đó. Áp dụng manifest bằng lệnh sau:

```bash
$ kubectl apply -f https://raw.githubusercontent.com/open-policy-agent/gatekeeper-library/master/library/general/replicalimits/template.yaml
```

Bây giờ, định nghĩa Constraint bằng YAML manifest trong file có tên `replica-limits-constraint.yaml`:

```yaml
apiVersion: constraints.gatekeeper.sh/v1beta1
kind: K8sReplicaLimits
metadata:
  name: replica-limits
spec:
  match:
    kinds:
      - apiGroups: ["apps"]
        kinds: ["Deployment"]
  parameters:
    ranges:
    - min_replicas: 3
      max_replicas: 10
```

Tạo Constraint bằng lệnh sau:

```bash
$ kubectl apply -f replica-limits-constraint.yaml
```

Bạn có thể thấy rằng Deployment chỉ được tạo khi số replica cung cấp nằm trong khoảng của Constraint:

```bash
$ kubectl create deployment nginx --image=nginx:1.23.2 --replicas=15
error: failed to create deployment: admission webhook \
"validation.gatekeeper.sh" denied the request: [replica-limits] \
The provided number of replicas is not allowed for deployment: nginx.
Allowed ranges: {"ranges": [{"max_replicas": 10, "min_replicas": 3}]}
$ kubectl create deployment nginx --image=nginx:1.23.2 --replicas=7
deployment.apps/nginx created
```

4. Cấu hình mã hoá cho etcd, như mô tả trong "Mã hóa dữ liệu etcd". Tiếp theo, tạo một Secret mới bằng lệnh imperative sau:

```bash
$ kubectl create secret generic db-credentials \
  --from-literal=api-key=YZvkiWUkycvspyGHk3fQRAkt
```

Bạn có thể kiểm tra giá trị đã mã hoá của Secret lưu trong etcd bằng lệnh sau:

```bash
$ sudo ETCDCTL_API=3 etcdctl --cacert=/etc/kubernetes/pki/etcd/ca.crt \
--cert=/etc/kubernetes/pki/etcd/server.crt \
--key=/etc/kubernetes/pki/etcd/server.key get /registry/secrets/default/db-credentials | hexdump -C
```

5. Mở một shell tương tác tới worker node bằng Vagrant:

```bash
$ vagrant ssh kube-worker-1
```

Định nghĩa RuntimeClass bằng YAML manifest sau. Nội dung đã được lưu trong file `runtime-class.yaml`:

```yaml
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: container-runtime-sandbox
handler: runsc
```

Tạo đối tượng RuntimeClass:

```bash
$ kubectl apply -f runtime-class.yaml
```

Gán tên của RuntimeClass cho Pod bằng attribute `spec.runtimeClassName`. Pod nginx đã được định nghĩa trong file `pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  runtimeClassName: container-runtime-sandbox
  containers:
  - name: nginx
    image: nginx:1.23.2
```

Tạo đối tượng Pod. Pod sẽ chuyển sang trạng thái "Running":

```bash
$ kubectl apply -f pod.yaml
$ kubectl get pod nginx
NAME    READY   STATUS    RESTARTS   AGE
nginx   1/1     Running   0          2m21s
```

Thoát ra khỏi node:

```bash
$ exit
```

## Chương 6, "Supply Chain Security"

1. Container image ban đầu build từ Dockerfile được cung cấp có kích thước 998MB. Bạn có thể tạo và chạy container image bằng các lệnh sau. Chạy nhanh một lệnh `curl` để xem có truy cập được endpoint mà ứng dụng expose hay không:

```bash
$ docker build . -t node-app:0.0.1
...
$ docker images
REPOSITORY   TAG       IMAGE ID       CREATED         SIZE
node-app     0.0.1     7ba99d4ba3af   3 seconds ago   998MB
$ docker run -p 3001:3001 -d node-app:0.0.1
c0c8a301eeb4ac499c22d10399c424e1063944f18fff70ceb5c49c4723af7969
$ curl -L http://localhost:3001/
Hello World
```

Một trong những thay đổi bạn có thể thực hiện là tránh dùng base image lớn. Bạn có thể thay nó bằng phiên bản `alpine` của node base image. Ngoài ra, hãy tránh pull image `latest`. Hãy chọn đúng phiên bản Node.js mà bạn thực sự muốn ứng dụng chạy cùng. Lệnh sau dùng một Dockerfile với base image `node:19-alpine`, giúp giảm kích thước container image xuống còn 176MB:

```bash
$ docker build . -t node-app:0.0.1
...
$ docker images
REPOSITORY   TAG       IMAGE ID       CREATED          SIZE
node-app     0.0.1     ef2fbec41a75   2 seconds ago    176MB
```

2. Bạn có thể cài đặt Kyverno bằng Helm hoặc trỏ tới YAML manifest có sẵn trong GitHub repository của dự án. Ở đây chúng ta sẽ dùng YAML manifest:

```bash
$ kubectl create -f https://raw.githubusercontent.com/kyverno/\
kyverno/main/config/install.yaml
```

Tạo một file YAML manifest có tên `restrict-image-registries.yaml`. Thêm nội dung sau vào file. Manifest này biểu diễn một ClusterPolicy chỉ cho phép dùng các container image bắt đầu bằng `gcr.io/`. Hãy đảm bảo gán giá trị `Enforce` cho attribute `spec.validationFailureAction`:

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: restrict-image-registries
  annotations:
    policies.kyverno.io/title: Restrict Image Registries
    policies.kyverno.io/category: Best Practices, EKS Best Practices
    policies.kyverno.io/severity: medium
    policies.kyverno.io/minversion: 1.6.0
    policies.kyverno.io/subject: Pod
    policies.kyverno.io/description: >-
      Images from unknown, public registries can be of dubious qualit
      and may not be scanned and secured, representing a high degree
      risk. Requiring use of known, approved registries helps reduce
      threat exposure by ensuring image pulls only come from them. Th
      policy validates that container images only originate from the
      registry `eu.foo.io` or `bar.io`. Use of this policy requires \
      customization to define your allowable registries.
spec:
  validationFailureAction: Enforce
  background: true
  rules:
  - name: validate-registries
    match:
      any:
      - resources:
          kinds:
          - Pod
    validate:
      message: "Unknown image registry."
      pattern:
        spec:
          containers:
          - image: "gcr.io/*"
```

Áp dụng manifest bằng lệnh sau:

```bash
$ kubectl apply -f restrict-image-registries.yaml
```

Chạy các lệnh sau để xác nhận policy đã có hiệu lực. Bất kỳ định nghĩa container image nào không dùng tiền tố `gcr.io/` đều sẽ bị từ chối:

```bash
$ kubectl run nginx --image=nginx:1.23.3
Error from server: admission webhook "validate.kyverno.svc-fail" \
denied the request:

policy Pod/default/nginx for resource violation:

restrict-image-registries:
  validate-registries: 'validation error: Unknown image registry. \
  rule validate-registries
    failed at path /spec/containers/0/image/'
$ kubectl run busybox --image=gcr.io/google-containers/busybox:1.27.2
pod/busybox created
```

3. Tìm SHA256 hash của image `nginx:1.23.3-alpine` bằng chức năng tìm kiếm của Docker Hub. Kết quả tìm kiếm sẽ dẫn bạn tới tag của image. Ở đầu trang, bạn sẽ thấy digest `sha256:c1b9fe3c0c015486cf1e4a0ecabe78d05864475e279638e9713eb55f013f907f`. Dùng digest thay cho tag trong định nghĩa Pod. Kết quả là YAML manifest sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  containers:
  - name: nginx
    image: nginx@sha256:c1b9fe3c0c015486cf1e4a0ecabe78d05864475e27963
           e9713eb55f013f907f
```

Việc tạo Pod sẽ thành công:

```bash
$ kubectl apply -f pod-validate-image.yaml
pod/nginx created
$ kubectl get pods nginx
NAME    READY   STATUS    RESTARTS   AGE
nginx   1/1     Running   0          29s
```

Nếu bạn sửa SHA256 hash theo bất kỳ cách nào rồi thử tạo lại Pod, Kubernetes sẽ không cho phép bạn pull image.

4. Chạy Kubesec trong một Docker container sẽ đưa ra hàng loạt đề xuất, như thể hiện trong output sau:

```bash
$ docker run -i kubesec/kubesec:512c5e0 scan /dev/stdin < pod.yaml
[
  {
    "object": "Pod/hello-world.default",
    "valid": true,
    "message": "Passed with a score of 0 points",
    "score": 0,
    "scoring": {
      "advise": [
        {
          "selector": "containers[] .securityContext .capabilities \
                       .drop | index(\"ALL\")",
          "reason": "Drop all capabilities and add only those \
                     required to reduce syscall attack surface"
        },
        {
          "selector": "containers[] .resources .requests .cpu",
          "reason": "Enforcing CPU requests aids a fair balancing \
                     of resources across the cluster"
        },
        {
          "selector": "containers[] .securityContext .runAsNonRoot \
                       == true",
          "reason": "Force the running image to run as a non-root \
                     user to ensure least privilege"
        },
        {
          "selector": "containers[] .resources .limits .cpu",
          "reason": "Enforcing CPU limits prevents DOS via resource \
                     exhaustion"
        },
        {
          "selector": "containers[] .securityContext .capabilities \
                       .drop",
          "reason": "Reducing kernel capabilities available to a \
                     container limits its attack surface"
        },
        {
          "selector": "containers[] .resources .requests .memory",
          "reason": "Enforcing memory requests aids a fair balancing
                     of resources across the cluster"
        },
        {
          "selector": "containers[] .resources .limits .memory",
          "reason": "Enforcing memory limits prevents DOS via resourc
                     exhaustion"
        },
        {
          "selector": "containers[] .securityContext \
                       .readOnlyRootFilesystem == true",
          "reason": "An immutable root filesystem can prevent malicio
                     binaries being added to PATH and increase attack
                     cost"
        },
        {
          "selector": ".metadata .annotations .\"container.seccomp. \
                       security.alpha.kubernetes.io/pod\"",
          "reason": "Seccomp profiles set minimum privilege and secur
                     against unknown threats"
        },
        {
          "selector": ".metadata .annotations .\"container.apparmor.
                       security.beta.kubernetes.io/nginx\"",
          "reason": "Well defined AppArmor policies may provide great
                     protection from unknown threats. WARNING: NOT \
                     PRODUCTION READY"
        },
        {
          "selector": "containers[] .securityContext .runAsUser -gt \
                       10000",
          "reason": "Run as a high-UID user to avoid conflicts with \
                     the host's user table"
        },
        {
          "selector": ".spec .serviceAccountName",
          "reason": "Service accounts restrict Kubernetes API access
                     and should be configured with least privilege"
        }
      ]
    }
  }
]
```

YAML manifest sau khi sửa có thể như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: hello-world
spec:
  serviceAccountName: default
  containers:
  - name: linux
    image: hello-world:linux
    resources:
      requests:
        memory: "64Mi"
        cpu: "250m"
      limits:
        memory: "128Mi"
        cpu: "500m"
    securityContext:
      readOnlyRootFilesystem: true
      runAsNonRoot: true
      runAsUser: 20000
      capabilities:
        drop: ["ALL"]
```

5. Chạy lệnh `kubectl apply` với manifest `setup.yaml` có sẵn sẽ tạo ra các Pod tên `backend`, `loop` và `logstash` trong namespace `r61`:

```bash
$ kubectl apply -f setup.yaml
namespace/r61 created
pod/backend created
pod/loop created
pod/logstash created
```

Bạn có thể kiểm tra chúng bằng lệnh sau:

```bash
$ kubectl get pods -n r61
NAME       READY   STATUS    RESTARTS   AGE
backend    1/1     Running   0          115s
logstash   1/1     Running   0          115s
loop       1/1     Running   0          115s
```

Kiểm tra image của từng Pod trong namespace `r61` bằng lệnh `kubectl describe`. Các image được dùng là `bmuschko/nodejs-hello-world:1.0.0`, `alpine:3.13.4` và `elastic/logstash:7.13.3`:

```bash
$ kubectl describe pod backend -n r61
...
Containers:
  hello:
    Container ID:   docker://eb0bdefc75e635d03b625140d1e \
                    b229ca2db7904e44787882147921c2bd9c365
    Image:          bmuschko/nodejs-hello-world:1.0.0
    ...
```

Dùng file thực thi Trivy để kiểm tra lỗ hổng của tất cả các image:

```bash
$ trivy image bmuschko/nodejs-hello-world:1.0.0
$ trivy image alpine:3.13.4
$ trivy image elastic/logstash:7.13.3
```

Nếu xem kỹ danh sách lỗ hổng, bạn sẽ thấy tất cả các image đều có vấn đề ở mức severity "CRITICAL". Do đó, hãy xoá tất cả các Pod:

```bash
$ kubectl delete pod backend -n r61
$ kubectl delete pod logstash -n r61
$ kubectl delete pod loop -n r61
```

## Chương 7, "Monitoring, Logging, and Runtime Security"

1. Mở shell vào worker node bằng lệnh sau:

```bash
$ vagrant ssh kube-worker-1
```

Kiểm tra command và argument của Pod đang chạy có tên `malicious`. Bạn sẽ thấy nó cố ghi nối thêm một thông điệp vào file `/etc/threat`:

```bash
$ kubectl get pod malicious -o jsonpath='{.spec.containers[0].args}'
...
spec:
  containers:
  - args:
    - /bin/sh
    - -c
    - while true; do echo "attacker intrusion" >> /etc/threat; \
      sleep 5; done
...
```

Một trong các rule mặc định của Falco giám sát các thao tác file cố ghi vào thư mục `/etc`. Bạn có thể thấy một thông báo cho mỗi lần cố ghi trong standard output:

```bash
$ sudo journalctl -fu falco
Jan 24 23:40:18 kube-worker-1 falco[8575]: 23:40:18.359740123: Error
File below /etc opened for writing (user=<NA> user_loginuid=-1 \
command=sh -c while true; do echo "attacker intrusion" >> /etc/threat
sleep 5; done pid=9763 parent=<NA> pcmdline=<NA> file=/etc/threat \
program=sh gparent=<NA> ggparent=<NA> gggparent=<NA> \
container_id=e72a6dbb63b8 image=docker.io/library/alpine)
...
```

Tìm rule tạo ra thông báo này trong `/etc/falco/falco_rules.yaml` bằng cách tìm chuỗi "etc opened for writing." Rule có dạng như sau:

```yaml
- rule: Write below etc
  desc: an attempt to write to any file below /etc
  condition: write_etc_common
  output: "File below /etc opened for writing (user=%user.name \
          user_loginuid=%user.loginuid command=%proc.cmdline \
          pid=%proc.pid parent=%proc.pname pcmdline=%proc.pcmdline \
          file=%fd.name program=%proc.name gparent=%proc.aname[2] \
          ggparent=%proc.aname[3] gggparent=%proc.aname[4] \
          container_id=%container.id image=%container.image.repository"
  priority: ERROR
  tags: [filesystem, mitre_persistence]
```

Sao chép rule vào file `/etc/falco/falco_rules.local.yaml` và sửa định nghĩa output như sau:

```yaml
- rule: Write below etc
  desc: an attempt to write to any file below /etc
  condition: write_etc_common
  output: "%evt.time,%user.name,%container.id"
  priority: ERROR
  tags: [filesystem, mitre_persistence]
```

Khởi động lại Falco service, rồi tìm output đã thay đổi trong log của Falco:

```bash
$ sudo systemctl restart falco
$ sudo journalctl -fu falco
Jan 24 23:48:18 kube-worker-1 falco[17488]: 23:48:18.516903001: \
Error 23:48:18.516903001,<NA>,e72a6dbb63b8
...
```

Sửa file `/etc/falco/falco.yaml` để đổi kênh output. Tắt standard output, bật file output và trỏ attribute `file_output` tới file `/var/log/falco.log`. Cấu hình kết quả sẽ như sau:

```yaml
file_output:
  enabled: true
  keep_alive: false
  filename: /var/log/falco.log

stdout_output:
  enabled: false
```

File log lúc này sẽ được ghi nối thêm log của Falco:

```bash
$ sudo tail -f /var/log/falco.log
00:10:30.425084165: Error 00:10:30.425084165,<NA>,e72a6dbb63b8
...
```

Thoát ra khỏi VM:

```bash
$ exit
```

2. Tạo Pod tên `hash` từ file `setup.yaml`. Command chạy trong container của Pod ghi nối thêm một hash vào file tại `/var/config/hash.txt` trong một vòng lặp vô hạn:

```bash
$ kubectl apply -f setup.yaml
pod/hash created
$ kubectl get pod hash
NAME   READY   STATUS    RESTARTS   AGE
hash   1/1     Running   0          27s
$ kubectl exec -it hash -- /bin/sh
/ # ls /var/config/hash.txt
/var/config/hash.txt
```

Để container trở thành immutable, bạn cần thêm cấu hình vào định nghĩa Pod hiện có. Bạn phải đặt root filesystem ở chế độ chỉ đọc và mount một Volume vào đường dẫn `/var/config` để cho phép ghi vào file `hash.txt`. YAML manifest kết quả có thể như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: hash
spec:
  containers:
  - name: hash
    image: alpine:3.17.1
    securityContext:
      readOnlyRootFilesystem: true
    volumeMounts:
    - name: hash-vol
      mountPath: /var/config
    command: ["sh", "-c", "if [ ! -d /var/config ]; then mkdir -p \
              /var/config; fi; while true; do echo $RANDOM | md5sum \
              | head -c 20 >> /var/config/hash.txt; sleep 20; done"]
  volumes:
  - name: hash-vol
    emptyDir: {}
```

3. Mở shell vào control plane node bằng lệnh sau:

```bash
$ vagrant ssh kube-control-plane
```

Sửa file audit policy hiện có tại `/etc/kubernetes/audit/rules/audit-policy.yaml`. Thêm các rule mà đề bài yêu cầu. Nội dung file audit policy cuối cùng có thể như sau:

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
omitStages:
  - "RequestReceived"
rules:
  - level: RequestResponse
    resources:
    - group: ""
      resources: ["pods"]
  - level: Metadata
    resources:
    - group: ""
      resources: ["secrets", "configmaps"]
  - level: Request
    resources:
    - group: ""
      resources: ["services"]
```

Cấu hình API server để dùng file audit policy bằng cách sửa file `/etc/kubernetes/manifests/kube-apiserver.yaml`. Cung cấp thêm các option theo yêu cầu. Phần cấu hình liên quan cần có như sau:

```yaml
...
spec:
  containers:
  - command:
    - kube-apiserver
    - --audit-policy-file=/etc/kubernetes/audit/rules/audit-policy.yaml
    - --audit-log-path=/var/log/kubernetes/audit/logs/apiserver.log
    - --audit-log-maxage=5
    ...
    volumeMounts:
    - mountPath: /etc/kubernetes/audit/rules/audit-policy.yaml
      name: audit
      readOnly: true
    - mountPath: /var/log/kubernetes/audit/logs/
      name: audit-log
      readOnly: false
  ...
  volumes:
  - name: audit
    hostPath:
      path: /etc/kubernetes/audit/rules/audit-policy.yaml
      type: File
  - name: audit-log
    hostPath:
      path: /var/log/kubernetes/audit/logs/
      type: DirectoryOrCreate
```

Một trong các resource được ghi log là ConfigMap ở level `Metadata`. Lệnh sau tạo một đối tượng ConfigMap làm ví dụ:

```bash
$ kubectl create configmap db-user --from-literal=username=tom
configmap/db-user created
```

File audit log lúc này sẽ chứa một mục cho sự kiện đó:

```bash
$ sudo cat /var/log/kubernetes/audit/logs/apiserver.log
{"kind":"Event","apiVersion":"audit.k8s.io/v1","level":"Metadata", \
"auditID":"1fbb409a-3815-4da8-8a5e-d71c728b98b1","stage": \
"ResponseComplete","requestURI":"/api/v1/namespaces/default/configmap
fieldManager=kubectl-create\u0026fieldValidation=Strict","verb": \
"create","user":{"username":"kubernetes-admin","groups": \
["system:masters","system:authenticated"]},"sourceIPs": \
["192.168.56.10"], "userAgent":"kubectl/v1.24.4 (linux/amd64) \
kubernetes/95ee5ab", "objectRef":{"resource":"configmaps", \
"namespace":"default", "name":"db-user","apiVersion":"v1"}, \
"responseStatus":{"metadata": {},"code":201}, \
"requestReceivedTimestamp":"2023-01-25T18:57:51.367219Z", \
"stageTimestamp":"2023-01-25T18:57:51.372094Z","annotations": \
{"authorization.k8s.io/decision":"allow", \
"authorization.k8s.io/reason":""}}
```

Thoát ra khỏi VM:

```bash
$ exit
```
