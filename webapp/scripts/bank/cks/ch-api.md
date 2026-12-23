@@@ cks-ch-api-01
comp: ch-api
level: 1
minutes: 5
title: Thu hồi quyền đang cấp cho request không xác thực
context: cluster kubeadm, mọi namespace
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide, cks-cheat-sheet
@@task
Kiểm tra bảo mật phát hiện một số quyền trong cluster đang được cấp cho người gọi API không xác thực.

1. Tìm mọi RoleBinding và ClusterRoleBinding do người dùng tự thêm, có subject là user `system:anonymous` hoặc group `system:unauthenticated`.
2. Xoá các binding đó. Không đụng tới các binding mặc định của Kubernetes và kubeadm (ví dụ `system:public-info-viewer`, `kubeadm:bootstrap-signer-clusterinfo`).
3. Ghi tên các binding đã xoá vào `/opt/course/1/removed.txt`, mỗi tên một dòng.
@@setup
```bash
kubectl create namespace intake-07
kubectl create clusterrolebinding monitoring-probe --clusterrole=view --user=system:anonymous
kubectl -n intake-07 create rolebinding legacy-upload --clusterrole=edit --group=system:unauthenticated
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
Cột `USERS` và `GROUPS` chỉ hiện với `-o wide`, nên lọc ngay trên đó cho cả hai loại binding.

```bash
kubectl get clusterrolebindings -o wide | grep -E 'system:anonymous|system:unauthenticated'
kubectl get rolebindings -A -o wide | grep -E 'system:anonymous|system:unauthenticated'
```

Kết quả có cả binding mặc định. Giữ lại `system:public-info-viewer` và `kubeadm:bootstrap-signer-clusterinfo` (trong `kube-public`), xoá hai binding còn lại rồi ghi tên.

```bash
kubectl delete clusterrolebinding monitoring-probe
kubectl -n intake-07 delete rolebinding legacy-upload
printf '%s\n' monitoring-probe legacy-upload > /opt/course/1/removed.txt
```
@@check
```bash
kubectl auth can-i list pods -A --as=system:anonymous                                          # no
kubectl auth can-i create deployments -n intake-07 --as=someone --as-group=system:unauthenticated   # no
kubectl get clusterrolebinding system:public-info-viewer                                       # vẫn còn
kubectl -n kube-public get rolebinding kubeadm:bootstrap-signer-clusterinfo                    # vẫn còn
cat /opt/course/1/removed.txt
```
@@traps
- Chỉ tìm ClusterRoleBinding thì bỏ sót RoleBinding trong từng namespace; phải chạy thêm `kubectl get rolebindings -A -o wide`.
- Xoá `kubeadm:bootstrap-signer-clusterinfo` làm `kubeadm join` bằng token không đọc được `cluster-info` nữa.
- Chỉ grep `system:anonymous` sẽ bỏ sót binding cấp cho group `system:unauthenticated`, trong khi request ẩn danh cũng thuộc group này.

@@@ cks-ch-api-02
comp: ch-api
level: 1
minutes: 5
title: Xét duyệt các yêu cầu cấp chứng chỉ client đang chờ
context: cluster kubeadm, CertificateSigningRequest (cluster-scoped)
docs: Certificates and Certificate Signing Requests | https://kubernetes.io/docs/reference/access-authn-authz/certificate-signing-requests/
refs: cks-study-guide, ckadbook-17
@@task
Có hai CertificateSigningRequest đang chờ duyệt: `access-an` và `access-binh`. Cả hai người đều là lập trình viên, chỉ được phép thuộc group `dev-team`.

1. Kiểm tra subject thực sự nằm trong từng yêu cầu.
2. Duyệt yêu cầu hợp lệ và từ chối yêu cầu xin vào group có quyền `cluster-admin`.
3. Ghi tên CertificateSigningRequest bị từ chối và group mà nó xin vào tệp `/opt/course/2/denied.txt`, dạng `<tên> <group>`.
@@setup
```bash
kubectl create clusterrolebinding platform-admins --clusterrole=cluster-admin --group=platform-admins
submit() {
  openssl genrsa -out "/tmp/$1.key" 2048
  openssl req -new -key "/tmp/$1.key" -subj "/CN=$1/O=$2" -out "/tmp/$1.csr"
  cat <<EOF | kubectl apply -f -
apiVersion: certificates.k8s.io/v1
kind: CertificateSigningRequest
metadata:
  name: access-$1
spec:
  request: $(base64 < "/tmp/$1.csr" | tr -d '\n')
  signerName: kubernetes.io/kube-apiserver-client
  usages: ["client auth"]
EOF
}
submit an dev-team
submit binh platform-admins
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
Tên CSR và người gửi không nói lên chứng chỉ sẽ mang danh tính gì; phải giải mã trường `spec.request` để đọc `CN` (user) và `O` (group).

```bash
for name in access-an access-binh; do
  echo "== $name"
  kubectl get csr "$name" -o jsonpath='{.spec.request}' | base64 -d | openssl req -noout -subject
done
kubectl get clusterrolebindings -o wide | grep -E 'NAME|cluster-admin'
```

`access-binh` xin `O = platform-admins`, group đang được gắn `cluster-admin`. Duyệt yêu cầu kia và từ chối yêu cầu này.

```bash
kubectl certificate approve access-an
kubectl certificate deny access-binh
echo 'access-binh platform-admins' > /opt/course/2/denied.txt
```
@@check
```bash
kubectl get csr access-an access-binh      # access-an: Approved,Issued; access-binh: Denied
kubectl get csr access-binh -o jsonpath='{.status.certificate}'   # rỗng
cat /opt/course/2/denied.txt               # access-binh platform-admins
```
@@traps
- Duyệt theo tên CSR mà không giải mã `spec.request`: chứng chỉ đã ký không thu hồi được, người giữ nó có quyền cho tới khi hết hạn.
- Xoá CSR thay vì `kubectl certificate deny` thì không còn dấu vết từ chối để chấm và kiểm tra lại.

@@@ cks-ch-api-03
comp: ch-api
level: 2
minutes: 7
title: Ngăn kubelet sửa đối tượng Node của node khác
context: node `cp-1` (control plane), ssh sẵn; worker `node-1`
docs: Admission Controllers | https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/
docs: Using Node Authorization | https://kubernetes.io/docs/reference/access-authn-authz/node/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trên cluster này, thông tin đăng nhập của một kubelet đang sửa được cả đối tượng Node của node khác.

1. Cấu hình kube-apiserver trên `cp-1` để admission plugin `NodeRestriction` được bật.
2. Trên `cp-1`, dùng `/etc/kubernetes/kubelet.conf` thử gắn label `tier=trusted` cho node `node-1` và ghi toàn bộ thông báo lỗi nhận được vào `/opt/course/3/denied.txt`.
@@setup
```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo sed -i '/--enable-admission-plugins=NodeRestriction/d' /etc/kubernetes/manifests/kube-apiserver.yaml
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Admission plugin được khai bằng cờ của kube-apiserver trong static Pod manifest. Sao lưu ra ngoài thư mục `manifests` trước khi sửa.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/apiserver.before.yaml
sudo vi /etc/kubernetes/manifests/kube-apiserver.yaml
```

Thêm vào danh sách `command` (nếu cờ đã tồn tại thì nối `,NodeRestriction` vào giá trị cũ):

```text
    - --enable-admission-plugins=NodeRestriction
```

Kubelet tự tạo lại Pod. Đợi API server trả lời rồi thử bằng danh tính kubelet của `cp-1`.

```bash
sleep 30
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
sudo kubectl --kubeconfig=/etc/kubernetes/kubelet.conf \
  label node node-1 tier=trusted 2>&1 | tee /opt/course/3/denied.txt
```
@@check
```bash
sudo grep enable-admission-plugins /etc/kubernetes/manifests/kube-apiserver.yaml   # có NodeRestriction
cat /opt/course/3/denied.txt                        # Error from server (Forbidden) ... is not allowed to modify node "node-1"
kubectl get node node-1 --show-labels               # không có tier=trusted
```
Nếu label đã bị gắn do thử trước khi API server nạp cấu hình mới, gỡ bằng `kubectl label node node-1 tier-`.
@@traps
- Để tệp sao lưu trong `/etc/kubernetes/manifests/`: kubelet coi đó là thêm một static Pod và có thể chạy bản manifest cũ.
- Thêm cờ `--enable-admission-plugins` lần thứ hai thay vì nối vào cờ sẵn có: chỉ một giá trị có hiệu lực, plugin còn lại bị mất.
- Thử bằng kubeconfig admin thì lệnh luôn thành công; `NodeRestriction` chỉ áp dụng cho danh tính `system:node:<tên node>`.

@@@ cks-ch-api-04
comp: ch-api
level: 2
minutes: 8
title: Đóng cổng API server đang mở ra ngoài trên mọi node
context: node `cp-1` (control plane), ssh sẵn
docs: kube-apiserver | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/
docs: Controlling Access to the Kubernetes API | https://kubernetes.io/docs/concepts/security/controlling-access/
refs: cks-study-guide, cks-cheat-sheet
@@task
Service `kubernetes` trong namespace `default` đang có type `NodePort`, nên API server truy cập được qua một cổng trên IP của mọi node.

1. Cấu hình lại để Service `kubernetes` có type `ClusterIP` và giữ nguyên như vậy sau khi kube-apiserver khởi động lại.
2. Ghi type của Service `kubernetes` sau khi sửa vào `/opt/course/4/type.txt`.
@@setup
```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo sed -i '/- kube-apiserver$/a\    - --kubernetes-service-node-port=31000' /etc/kubernetes/manifests/kube-apiserver.yaml
sleep 30
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
kubectl -n default delete service kubernetes
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
Xác nhận hiện trạng và tìm nguyên nhân: Service này do chính kube-apiserver tạo ra, type phụ thuộc cờ `--kubernetes-service-node-port`.

```bash
kubectl -n default get service kubernetes
sudo grep kubernetes-service-node-port /etc/kubernetes/manifests/kube-apiserver.yaml
```

Xoá dòng cờ đó (đặt giá trị `0` cũng được), rồi đợi API server chạy lại.

```bash
sudo sed -i '/--kubernetes-service-node-port/d' /etc/kubernetes/manifests/kube-apiserver.yaml
sleep 30
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
```

Service đã tồn tại không được đổi type ngược lại một cách chắc chắn, nên xoá đi để API server tạo lại.

```bash
kubectl -n default delete service kubernetes
sleep 10
kubectl -n default get service kubernetes -o jsonpath='{.spec.type}' > /opt/course/4/type.txt
```
@@check
```bash
kubectl -n default get service kubernetes      # TYPE ClusterIP, PORT(S) 443/TCP
cat /opt/course/4/type.txt                     # ClusterIP
curl -sk --max-time 5 "https://$(hostname -I | awk '{print $1}'):31000/version" || echo closed   # closed
```
@@traps
- Chỉ `kubectl edit service kubernetes` mà không bỏ cờ trên API server: lần tạo lại sau, Service quay về `NodePort`.
- Bỏ cờ nhưng không xoá Service: đối tượng cũ vẫn là `NodePort` và cổng 31000 vẫn mở.

@@@ cks-ch-api-05
comp: ch-api
level: 2
minutes: 8
title: Siết chế độ phân quyền của API server và cấp lại đúng quyền cần
context: node `cp-1` (control plane), ssh sẵn; namespace `billing-ro`
docs: Authorization | https://kubernetes.io/docs/reference/access-authn-authz/authorization/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide, ckadbook-17
@@task
kube-apiserver đang cho phép mọi request đã xác thực làm mọi việc.

1. Cấu hình để API server chỉ dùng hai chế độ phân quyền `Node` và `RBAC`.
2. User `lan` chỉ cần `get` và `list` Pod trong namespace `billing-ro`. Tạo Role `pod-reader` và RoleBinding `lan-pod-reader` trong namespace đó.
3. Ghi kết quả của câu hỏi "user `lan` có xoá được Pod trong `billing-ro` không" vào `/opt/course/5/lan.txt`.
@@setup
```bash
kubectl create namespace billing-ro
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo sed -i 's/--authorization-mode=.*/--authorization-mode=AlwaysAllow/' /etc/kubernetes/manifests/kube-apiserver.yaml
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Chế độ phân quyền nằm ở cờ `--authorization-mode` của static Pod kube-apiserver.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/apiserver.before.yaml
sudo sed -i 's/--authorization-mode=.*/--authorization-mode=Node,RBAC/' /etc/kubernetes/manifests/kube-apiserver.yaml
sleep 30
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
```

Sau đó tạo Role và RoleBinding bằng lệnh. `can-i` thoát mã 1 khi trả `no` nhưng vẫn in ra stdout.

```bash
kubectl -n billing-ro create role pod-reader --verb=get,list --resource=pods
kubectl -n billing-ro create rolebinding lan-pod-reader --role=pod-reader --user=lan
kubectl auth can-i delete pods -n billing-ro --as=lan > /opt/course/5/lan.txt
```
@@check
```bash
sudo grep authorization-mode /etc/kubernetes/manifests/kube-apiserver.yaml   # Node,RBAC
kubectl auth can-i list pods -n billing-ro --as=lan       # yes
kubectl auth can-i delete pods -n billing-ro --as=lan     # no
kubectl auth can-i list secrets -A --as=lan               # no
cat /opt/course/5/lan.txt                                 # no
```
@@traps
- Để `AlwaysAllow` lại trong danh sách (ví dụ `Node,RBAC,AlwaysAllow`): request bị RBAC bỏ qua vẫn được cho phép.
- Chỉ ghi `RBAC` mà bỏ `Node`: kubelet mất quyền đọc Secret, ConfigMap và cập nhật Pod của node mình.
- Chạy `can-i` khi API server còn chế độ cũ thì luôn ra `yes`, tệp kết quả sai.

@@@ cks-ch-api-06
comp: ch-api
level: 3
minutes: 12
title: Chỉ cho request ẩn danh gọi các endpoint kiểm tra sức khoẻ
context: node `cp-1` (control plane), ssh sẵn
docs: Authenticating | https://kubernetes.io/docs/reference/access-authn-authz/authentication/
refs: cks-study-guide, cks-cheat-sheet
@@task
Hiện request không xác thực tới được mọi đường dẫn của API server (sau đó mới bị phân quyền chặn). Tắt hẳn anonymous thì probe của static Pod kube-apiserver sẽ hỏng.

1. Tạo tệp `/etc/kubernetes/authn/config.yaml` kiểu `AuthenticationConfiguration` sao cho anonymous chỉ được chấp nhận với ba đường dẫn `/livez`, `/readyz` và `/healthz`.
2. Cấu hình kube-apiserver dùng tệp đó.
3. Ghi mã HTTP của request không xác thực tới `https://127.0.0.1:6443/api` vào `/opt/course/6/code.txt`.
@@setup
Cluster tập dựng bằng kubeadm, kube-apiserver chưa dùng `--authentication-config`. Sao lưu manifest trước khi làm.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
Cờ `--anonymous-auth` chỉ bật hoặc tắt toàn bộ. Muốn giới hạn theo đường dẫn phải dùng trường `anonymous.conditions` trong tệp cấu hình xác thực.

```bash
sudo mkdir -p /etc/kubernetes/authn
sudo tee /etc/kubernetes/authn/config.yaml >/dev/null <<'EOF'
apiVersion: apiserver.config.k8s.io/v1
kind: AuthenticationConfiguration
anonymous:
  enabled: true
  conditions:
  - path: /livez
  - path: /readyz
  - path: /healthz
EOF
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/apiserver.before.yaml
sudo vi /etc/kubernetes/manifests/kube-apiserver.yaml
```

Thêm cờ vào `command`, và xoá `--anonymous-auth` nếu đang có vì hai cách cấu hình không được dùng cùng lúc.

```text
    - --authentication-config=/etc/kubernetes/authn/config.yaml
```

API server chạy trong container nên phải mount thư mục vào. Thêm một mục vào `volumeMounts` của container:

```yaml
- name: authn-config
  mountPath: /etc/kubernetes/authn
  readOnly: true
```

Và một mục vào `volumes` của Pod:

```yaml
- name: authn-config
  hostPath:
    path: /etc/kubernetes/authn
    type: DirectoryOrCreate
```

Đợi API server chạy lại; nếu không lên, xem log trong `/var/log/pods/` hoặc bằng `sudo crictl logs`.

```bash
sleep 30
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
curl -sk -o /dev/null -w '%{http_code}\n' https://127.0.0.1:6443/api > /opt/course/6/code.txt
```
@@check
```bash
cat /opt/course/6/code.txt                                                          # 401
curl -sk -o /dev/null -w '%{http_code}\n' https://127.0.0.1:6443/livez               # 200
curl -sk -o /dev/null -w '%{http_code}\n' https://127.0.0.1:6443/readyz              # 200
kubectl -n kube-system get pods -l component=kube-apiserver                          # Running, 1/1
```
@@traps
- Quên `volumeMounts` và `volumes`: API server không đọc được tệp cấu hình và không khởi động.
- Giữ cờ `--anonymous-auth` cùng với trường `anonymous` trong tệp cấu hình: API server từ chối khởi động.
- Sau thay đổi này, `kubeadm join` bằng token discovery không đọc được `cluster-info` ẩn danh; chỉ làm đúng khi đề yêu cầu.
