@@@ cka-ar-rbac-01
comp: ar-rbac
level: 1
minutes: 3
title: Cấp quyền xem Pod cho một user trong namespace
context: namespace `helpdesk`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06
@@task
User `quyen` (đã được xác thực bằng certificate, không cần tạo) cần theo dõi Pod trong namespace `helpdesk`.

1. Tạo Role `pod-watcher` trong `helpdesk` cho phép `get`, `list`, `watch` trên `pods`.
2. Tạo RoleBinding `quyen-pod-watcher` gắn Role đó cho user `quyen`.

Không cấp thêm quyền nào khác.
@@setup
```bash
kubectl create namespace helpdesk
```
@@solution
Cả hai đối tượng đều tạo được bằng lệnh imperative. Subject là user nên dùng `--user`.

```bash
kubectl -n helpdesk create role pod-watcher --verb=get,list,watch --resource=pods
kubectl -n helpdesk create rolebinding quyen-pod-watcher --role=pod-watcher --user=quyen
```
@@check
```bash
kubectl auth can-i list pods -n helpdesk --as=quyen      # yes
kubectl auth can-i watch pods -n helpdesk --as=quyen     # yes
kubectl auth can-i delete pods -n helpdesk --as=quyen    # no
kubectl auth can-i list pods -n kube-system --as=quyen   # no
```
@@traps
- Dùng `--serviceaccount` thay cho `--user` thì binding trỏ tới một ServiceAccount tên `quyen`, user `quyen` vẫn không có quyền.
- Quên `-n helpdesk` thì Role và RoleBinding nằm ở namespace hiện tại, lệnh tạo vẫn thành công nhưng bài không được điểm.
@@@ cka-ar-rbac-02
comp: ar-rbac
level: 1
minutes: 4
title: Quyền đọc tài nguyên cấp cluster cho công cụ kiểm kê
context: namespace `inventory`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06
@@task
Công cụ kiểm kê chạy bằng ServiceAccount `scanner` trong namespace `inventory` (đã có sẵn) cần đọc thông tin phần cứng và lưu trữ của toàn cluster.

1. Tạo ClusterRole `inventory-reader` cho phép `get` và `list` trên `nodes` và `persistentvolumes`.
2. Tạo ClusterRoleBinding `inventory-reader` gắn ClusterRole đó cho ServiceAccount `scanner`.
@@setup
```bash
kubectl create namespace inventory
kubectl -n inventory create serviceaccount scanner
```
@@solution
`nodes` và `persistentvolumes` là tài nguyên không thuộc namespace nào, nên bắt buộc dùng ClusterRole kèm ClusterRoleBinding.

```bash
kubectl create clusterrole inventory-reader --verb=get,list --resource=nodes,persistentvolumes
kubectl create clusterrolebinding inventory-reader \
  --clusterrole=inventory-reader --serviceaccount=inventory:scanner
```
@@check
```bash
kubectl auth can-i list nodes --as=system:serviceaccount:inventory:scanner              # yes
kubectl auth can-i get persistentvolumes --as=system:serviceaccount:inventory:scanner   # yes
kubectl auth can-i delete nodes --as=system:serviceaccount:inventory:scanner            # no
```
`kubectl` có thể in thêm cảnh báo rằng tài nguyên không thuộc namespace; dòng `yes` hoặc `no` mới là kết quả.
@@traps
- Gắn ClusterRole bằng RoleBinding thì không cấp được quyền nào trên `nodes` hay `persistentvolumes`, vì RoleBinding chỉ có hiệu lực trong namespace.
- Khi dùng `--as`, ServiceAccount phải viết đủ `system:serviceaccount:<namespace>:<tên>`; thiếu tiền tố thì kết quả luôn là `no`.
@@@ cka-ar-rbac-03
comp: ar-rbac
level: 2
minutes: 5
title: Dùng chung một bộ quyền ở hai namespace
context: namespace `shop-dev`, `shop-qa`, `shop-tools`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06
@@task
ServiceAccount `releaser` trong namespace `shop-tools` phải sửa được cấu hình của ứng dụng ở hai namespace `shop-dev` và `shop-qa`.

1. Định nghĩa bộ quyền **một lần duy nhất** trong ClusterRole `config-editor`: `get`, `list`, `create`, `update`, `patch` trên `configmaps`.
2. Trong mỗi namespace `shop-dev` và `shop-qa`, tạo RoleBinding `releaser-config` gắn ClusterRole đó cho ServiceAccount `releaser`.
3. ServiceAccount này không được có quyền trên `configmaps` ở bất kỳ namespace nào khác.
@@setup
```bash
kubectl create namespace shop-dev
kubectl create namespace shop-qa
kubectl create namespace shop-tools
kubectl -n shop-tools create serviceaccount releaser
```
@@solution
ClusterRole định nghĩa quyền một lần; RoleBinding tham chiếu tới ClusterRole thì quyền chỉ có hiệu lực trong namespace của RoleBinding. Subject vẫn ghi namespace gốc của ServiceAccount là `shop-tools`.

```bash
kubectl create clusterrole config-editor --verb=get,list,create,update,patch --resource=configmaps
for ns in shop-dev shop-qa; do
  kubectl -n "$ns" create rolebinding releaser-config \
    --clusterrole=config-editor --serviceaccount=shop-tools:releaser
done
```
@@check
```bash
SA=system:serviceaccount:shop-tools:releaser
kubectl auth can-i update configmaps -n shop-dev --as=$SA     # yes
kubectl auth can-i create configmaps -n shop-qa --as=$SA      # yes
kubectl auth can-i update configmaps -n shop-tools --as=$SA   # no
kubectl auth can-i delete configmaps -n shop-dev --as=$SA     # no
```
@@traps
- Dùng ClusterRoleBinding cho nhanh sẽ cấp quyền trên ConfigMap của mọi namespace, kể cả `kube-system`, trái yêu cầu.
- Ghi `--serviceaccount=shop-dev:releaser` theo namespace của RoleBinding là trỏ tới một ServiceAccount không phải của bài.
@@@ cka-ar-rbac-04
comp: ar-rbac
level: 2
minutes: 6
title: ServiceAccount bị Forbidden khi liệt kê Deployment
context: namespace `metrics-7`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06
@@task
Ứng dụng thu thập số liệu dùng ServiceAccount `collector` trong namespace `metrics-7` báo lỗi `Forbidden` khi liệt kê Deployment trong chính namespace đó.

Sửa Role `collector-read` và RoleBinding `collector-read` đã có để `collector` thực hiện được `get` và `list` trên `deployments` trong `metrics-7`. Không tạo Role, RoleBinding, ClusterRole hay ClusterRoleBinding mới, và không cấp thêm quyền khác.
@@setup
```bash
kubectl create namespace metrics-7
kubectl -n metrics-7 create serviceaccount collector
kubectl apply -f - <<'EOF'
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: collector-read
  namespace: metrics-7
rules:
- apiGroups: [""]
  resources: ["deployments"]
  verbs: ["get", "list"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: collector-read
  namespace: metrics-7
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: collector-read
subjects:
- kind: ServiceAccount
  name: collector
  namespace: default
EOF
```
@@solution
Trước hết tái hiện lỗi, rồi đối chiếu cả hai đầu: rule trong Role và subject trong RoleBinding.

```bash
kubectl auth can-i list deployments -n metrics-7 --as=system:serviceaccount:metrics-7:collector
kubectl -n metrics-7 get role collector-read -o yaml
kubectl -n metrics-7 get rolebinding collector-read -o yaml
```

Có hai lỗi: Role khai `apiGroups: [""]` trong khi `deployments` thuộc nhóm `apps`, và subject trỏ tới ServiceAccount `collector` ở namespace `default`. Sửa cả hai bằng `kubectl edit`.

```bash
kubectl -n metrics-7 edit role collector-read
kubectl -n metrics-7 edit rolebinding collector-read
```

Trong Role, đổi thành:

```yaml
rules:
- apiGroups: ["apps"]
  resources: ["deployments"]
  verbs: ["get", "list"]
```

Trong RoleBinding, đổi thành:

```yaml
subjects:
- kind: ServiceAccount
  name: collector
  namespace: metrics-7
```
@@check
```bash
SA=system:serviceaccount:metrics-7:collector
kubectl auth can-i list deployments -n metrics-7 --as=$SA     # yes
kubectl auth can-i get deployments -n metrics-7 --as=$SA      # yes
kubectl auth can-i delete deployments -n metrics-7 --as=$SA   # no
```
@@traps
- Chỉ sửa một trong hai lỗi thì `can-i` vẫn trả `no`; phải kiểm lại sau khi sửa chứ không dừng ở lỗi đầu tiên tìm thấy.
- `subjects` sửa được tại chỗ, còn `roleRef` thì bất biến: muốn đổi Role được gắn phải xoá RoleBinding và tạo lại.
@@@ cka-ar-rbac-05
comp: ar-rbac
level: 2
minutes: 7
title: Quyền xem log và exec vào Pod cho nhân viên hỗ trợ
context: namespace `billing-ops`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06
@@task
User `lan` thuộc nhóm hỗ trợ cần chẩn đoán ứng dụng trong namespace `billing-ops`. Tạo Role `app-debugger` và RoleBinding `app-debugger` cho user `lan` với đúng các quyền sau:

1. `get`, `list` trên `pods`.
2. Chỉ `get` trên subresource log của Pod.
3. `get` và `create` trên subresource exec của Pod.

User này không được sửa hay xoá Pod.
@@setup
```bash
kubectl create namespace billing-ops
kubectl -n billing-ops run ledger --image=nginx:1.27
```
@@solution
Ba nhóm resource cần ba bộ verb khác nhau, mà `kubectl create role` chỉ gán một bộ verb, nên viết YAML là nhanh nhất. Subresource ghi dạng `pods/log` và `pods/exec`.

```bash
kubectl apply -f - <<'EOF'
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: app-debugger
  namespace: billing-ops
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list"]
- apiGroups: [""]
  resources: ["pods/log"]
  verbs: ["get"]
- apiGroups: [""]
  resources: ["pods/exec"]
  verbs: ["get", "create"]
EOF
kubectl -n billing-ops create rolebinding app-debugger --role=app-debugger --user=lan
```
@@check
```bash
kubectl auth can-i get pods --subresource=log -n billing-ops --as=lan       # yes
kubectl auth can-i create pods --subresource=exec -n billing-ops --as=lan   # yes
kubectl auth can-i delete pods -n billing-ops --as=lan                      # no
kubectl auth can-i create pods -n billing-ops --as=lan                      # no
```
@@traps
- Quyền trên `pods` không bao gồm subresource: thiếu rule `pods/log` thì `kubectl logs` vẫn bị Forbidden dù `get pods` chạy được.
- `kubectl exec` cần verb `create` trên `pods/exec`; chỉ cấp `get` thì user không mở được phiên lệnh.
@@@ cka-ar-rbac-06
comp: ar-rbac
level: 2
minutes: 6
title: Cho ClusterRole view sẵn có nhìn thấy một custom resource
context: namespace `dr-site`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06, ckabook-07
@@task
Cluster có CRD `backups.ops.example.com`. ServiceAccount `auditor` trong namespace `dr-site` đã được gắn ClusterRole mặc định `view` bằng RoleBinding, nhưng không liệt kê được `backups`.

Tạo ClusterRole `backup-view` cho phép `get`, `list`, `watch` trên `backups`, sao cho quyền này **tự động được gộp vào** ClusterRole `view`. Không sửa trực tiếp ClusterRole `view` và không tạo thêm binding nào.
@@setup
```bash
kubectl create namespace dr-site
kubectl -n dr-site create serviceaccount auditor
kubectl -n dr-site create rolebinding auditor-view --clusterrole=view --serviceaccount=dr-site:auditor
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backups.ops.example.com
spec:
  group: ops.example.com
  scope: Namespaced
  names:
    plural: backups
    singular: backup
    kind: Backup
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
        x-kubernetes-preserve-unknown-fields: true
EOF
```
@@solution
`view` là ClusterRole kiểu aggregation: controller gom rule của mọi ClusterRole mang label `rbac.authorization.k8s.io/aggregate-to-view: "true"`. Tạo ClusterRole bằng lệnh rồi gắn label đó.

```bash
kubectl create clusterrole backup-view --verb=get,list,watch --resource=backups.ops.example.com
kubectl label clusterrole backup-view rbac.authorization.k8s.io/aggregate-to-view=true
```
@@check
```bash
kubectl get clusterrole view -o yaml | grep -B2 -A6 'ops.example.com'   # thấy rule cho backups
SA=system:serviceaccount:dr-site:auditor
kubectl auth can-i list backups.ops.example.com -n dr-site --as=$SA     # yes
kubectl auth can-i delete backups.ops.example.com -n dr-site --as=$SA   # no
```
@@traps
- Sửa thẳng `rules` của `view` sẽ bị controller aggregation ghi đè, quyền vừa thêm biến mất.
- Label phải đúng cả khoá `rbac.authorization.k8s.io/aggregate-to-view` lẫn giá trị `true`; sai một ký tự thì không có lỗi nào báo, chỉ là không được gộp.
@@@ cka-ar-rbac-07
comp: ar-rbac
level: 3
minutes: 12
title: Cấp certificate và kubeconfig context cho một lập trình viên mới
context: máy quản trị có `kubeconfig` admin, namespace `web-lab`
docs: Certificates and Certificate Signing Requests | https://kubernetes.io/docs/reference/access-authn-authz/certificate-signing-requests/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06
@@task
Lập trình viên `minh` thuộc nhóm `developers` cần truy cập namespace `web-lab`.

1. Tạo private key `/opt/course/7/minh.key` và CSR với CN `minh`, O `developers`.
2. Gửi CertificateSigningRequest tên `minh` cho signer `kubernetes.io/kube-apiserver-client`, thời hạn 86400 giây, approve nó và lưu certificate vào `/opt/course/7/minh.crt`.
3. Tạo Role `dev-pods` trong `web-lab` cho phép `get`, `list`, `create`, `delete` trên `pods`, và RoleBinding `dev-pods` gắn cho user `minh`.
4. Thêm vào kubeconfig user `minh` (nhúng certificate và key) và context `minh` dùng cluster hiện tại, namespace `web-lab`. Không đổi context đang dùng.
@@setup
```bash
kubectl create namespace web-lab
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
```
@@solution
Tạo key và CSR bằng `openssl`; `CN` trở thành tên user, `O` trở thành nhóm.

```bash
cd /opt/course/7
openssl genrsa -out minh.key 2048
openssl req -new -key minh.key -out minh.csr -subj "/CN=minh/O=developers"
```

Đối tượng CertificateSigningRequest không có lệnh tạo imperative. Chép mẫu từ tài liệu, trường `request` là CSR mã hoá base64 trên một dòng.

```bash
kubectl apply -f - <<EOF
apiVersion: certificates.k8s.io/v1
kind: CertificateSigningRequest
metadata:
  name: minh
spec:
  request: $(base64 < /opt/course/7/minh.csr | tr -d '\n')
  signerName: kubernetes.io/kube-apiserver-client
  expirationSeconds: 86400
  usages:
  - client auth
EOF
kubectl certificate approve minh
kubectl get csr minh -o jsonpath='{.status.certificate}' | base64 -d > /opt/course/7/minh.crt
```

Cấp quyền, rồi khai user và context. Tên cluster lấy từ context hiện tại.

```bash
kubectl -n web-lab create role dev-pods --verb=get,list,create,delete --resource=pods
kubectl -n web-lab create rolebinding dev-pods --role=dev-pods --user=minh
kubectl config set-credentials minh --client-certificate=/opt/course/7/minh.crt \
  --client-key=/opt/course/7/minh.key --embed-certs=true
CLUSTER=$(kubectl config view --minify -o jsonpath='{.clusters[0].name}')
kubectl config set-context minh --cluster="$CLUSTER" --user=minh --namespace=web-lab
```
@@check
```bash
kubectl get csr minh                              # Approved,Issued
openssl x509 -in /opt/course/7/minh.crt -noout -subject   # có CN minh và O developers
kubectl --context=minh auth whoami                # Username minh, Groups có developers
kubectl --context=minh get pods                   # chạy được, không Forbidden
kubectl --context=minh get deployments            # Forbidden
```
@@traps
- Trường `request` phải là base64 không xuống dòng của cả tệp CSR PEM; dán nội dung PEM thô hoặc base64 bị ngắt dòng thì API từ chối.
- Approve xong certificate nằm ở `.status.certificate` dạng base64; quên `base64 -d` thì tệp `.crt` không dùng được.
- Thiếu `--embed-certs=true` thì kubeconfig chỉ lưu đường dẫn, không đúng yêu cầu nhúng.
@@@ cka-ar-rbac-08
comp: ar-rbac
level: 3
minutes: 9
title: Thu hẹp quyền xoá Secret mà không ảnh hưởng tài khoản khác
context: namespace `vault-ops`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-06
@@task
Kiểm toán phát hiện ServiceAccount `cleaner` trong namespace `vault-ops` xoá được Secret.

1. Tìm binding đang cấp quyền đó và ghi vào `/opt/course/8/binding.txt` theo dạng `<Kind>/<tên>`.
2. Sửa để `cleaner` chỉ còn `get`, `list` trên `secrets` trong `vault-ops`: dùng Role mới `secret-reader`, gắn bằng binding giữ nguyên loại và tên cũ.
3. Các quyền khác của `cleaner` giữ nguyên. ServiceAccount `backup-agent` cùng namespace không được mất quyền nào.
@@setup
```bash
kubectl create namespace vault-ops
kubectl -n vault-ops create serviceaccount cleaner
kubectl -n vault-ops create serviceaccount backup-agent
kubectl create clusterrole secret-ops --verb=get,list,delete --resource=secrets
kubectl -n vault-ops create rolebinding housekeeping --clusterrole=secret-ops --serviceaccount=vault-ops:cleaner
kubectl create clusterrolebinding backup-secrets --clusterrole=secret-ops --serviceaccount=vault-ops:backup-agent
kubectl -n vault-ops create role configmap-cleaner --verb=get,list,delete --resource=configmaps
kubectl -n vault-ops create rolebinding configmap-cleaner --role=configmap-cleaner --serviceaccount=vault-ops:cleaner
sudo mkdir -p /opt/course/8 && sudo chown "$USER" /opt/course/8
```
@@solution
Liệt kê RoleBinding trong namespace và ClusterRoleBinding, cột subject cho biết binding nào nhắc tới `cleaner`; sau đó xem rule của role được gắn.

```bash
kubectl -n vault-ops get rolebindings -o wide
kubectl get clusterrolebindings -o wide | grep vault-ops
kubectl describe clusterrole secret-ops
echo 'RoleBinding/housekeeping' > /opt/course/8/binding.txt
```

ClusterRole `secret-ops` còn được `backup-agent` dùng qua ClusterRoleBinding `backup-secrets`, nên không được sửa nó. Tạo Role hẹp hơn; `roleRef` bất biến nên phải xoá RoleBinding rồi tạo lại.

```bash
kubectl -n vault-ops create role secret-reader --verb=get,list --resource=secrets
kubectl -n vault-ops delete rolebinding housekeeping
kubectl -n vault-ops create rolebinding housekeeping \
  --role=secret-reader --serviceaccount=vault-ops:cleaner
```
@@check
```bash
C=system:serviceaccount:vault-ops:cleaner
B=system:serviceaccount:vault-ops:backup-agent
kubectl auth can-i delete secrets -n vault-ops --as=$C      # no
kubectl auth can-i list secrets -n vault-ops --as=$C        # yes
kubectl auth can-i delete configmaps -n vault-ops --as=$C   # yes
kubectl auth can-i delete secrets -n vault-ops --as=$B      # yes
cat /opt/course/8/binding.txt                               # RoleBinding/housekeeping
```
@@traps
- Bỏ verb `delete` khỏi ClusterRole `secret-ops` thì `backup-agent` mất quyền theo, vì hai binding dùng chung một role.
- Chỉ thêm Role hẹp mà không gỡ binding cũ thì không thu hẹp được gì: RBAC chỉ cộng quyền, không có rule từ chối.
