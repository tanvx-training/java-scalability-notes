@@@ cks-ch-rbac-01
comp: ch-rbac
level: 1
minutes: 4
title: Quyền đọc đúng một Secret cho ServiceAccount của gateway
context: namespace `pay-edge`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide, ckabook-06
@@task
Trong namespace `pay-edge` đã có ServiceAccount `tls-loader` và hai Secret `gateway-tls`, `db-password`.

ServiceAccount `tls-loader` chỉ cần đọc Secret `gateway-tls`.

1. Tạo Role `read-gateway-tls` chỉ cho phép verb `get` trên đúng Secret `gateway-tls`.
2. Tạo RoleBinding `read-gateway-tls` gắn Role đó cho ServiceAccount `tls-loader`.

ServiceAccount này không được liệt kê Secret và không được đọc `db-password`.
@@setup
```bash
kubectl create namespace pay-edge
kubectl -n pay-edge create serviceaccount tls-loader
kubectl -n pay-edge create secret generic gateway-tls --from-literal=key=demo
kubectl -n pay-edge create secret generic db-password --from-literal=password=demo
```
@@solution
Giới hạn theo tên đối tượng dùng `resourceNames`, và `kubectl create role` có sẵn cờ `--resource-name` nên không cần viết YAML.

```bash
kubectl -n pay-edge create role read-gateway-tls \
  --verb=get --resource=secrets --resource-name=gateway-tls
kubectl -n pay-edge create rolebinding read-gateway-tls \
  --role=read-gateway-tls --serviceaccount=pay-edge:tls-loader
```
@@check
```bash
SA=system:serviceaccount:pay-edge:tls-loader
kubectl -n pay-edge auth can-i get secrets/gateway-tls --as=$SA   # yes
kubectl -n pay-edge auth can-i get secrets/db-password --as=$SA   # no
kubectl -n pay-edge auth can-i list secrets --as=$SA              # no
```
@@traps
- Bỏ `--resource-name` thì ServiceAccount đọc được mọi Secret trong namespace, kể cả `db-password`.
- Thêm `list` cho tiện là thừa quyền: kết quả `list` Secret trả về cả nội dung `data` của từng Secret.

@@@ cks-ch-rbac-02
comp: ch-rbac
level: 2
minutes: 7
title: Thu hẹp quyền của một Role đang cấp quá rộng
context: namespace `warehouse`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
docs: RBAC good practices | https://kubernetes.io/docs/concepts/security/rbac-good-practices/
refs: cks-study-guide, kuar-14
@@task
Pod `stock-agent` trong namespace `warehouse` chạy bằng ServiceAccount `stock-agent`. ServiceAccount này được gắn Role `stock-agent-role` qua RoleBinding `stock-agent-binding`, và Role đang cấp quá nhiều quyền.

1. Sửa Role `stock-agent-role` để nó chỉ còn cho phép `get`, `list`, `watch` trên `pods`.
2. Tạo Role `statefulset-cleaner` chỉ cho phép `delete` trên `statefulsets`.
3. Tạo RoleBinding `statefulset-cleaner` gắn Role mới cho ServiceAccount `stock-agent`.

Không đổi tên và không xoá Pod, ServiceAccount hay RoleBinding đã có.
@@setup
```bash
kubectl create namespace warehouse
kubectl -n warehouse create serviceaccount stock-agent
cat <<'EOF' | kubectl apply -f -
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: stock-agent-role
  namespace: warehouse
rules:
- apiGroups: ["*"]
  resources: ["*"]
  verbs: ["*"]
EOF
kubectl -n warehouse create rolebinding stock-agent-binding \
  --role=stock-agent-role --serviceaccount=warehouse:stock-agent
kubectl -n warehouse run stock-agent --image=busybox:1.36 \
  --overrides='{"spec":{"serviceAccountName":"stock-agent"}}' -- sleep 86400
```
@@solution
Xem RoleBinding và Role trước để chắc đang sửa đúng đối tượng.

```bash
kubectl -n warehouse get rolebinding stock-agent-binding -o wide
kubectl -n warehouse get role stock-agent-role -o yaml
```

Role cần còn đúng một rule, nên sinh lại bằng lệnh rồi `replace` nhanh và chắc hơn sửa tay.

```bash
kubectl -n warehouse create role stock-agent-role \
  --verb=get,list,watch --resource=pods \
  --dry-run=client -o yaml | kubectl replace -f -
kubectl -n warehouse create role statefulset-cleaner \
  --verb=delete --resource=statefulsets.apps
kubectl -n warehouse create rolebinding statefulset-cleaner \
  --role=statefulset-cleaner --serviceaccount=warehouse:stock-agent
```
@@check
```bash
SA=system:serviceaccount:warehouse:stock-agent
kubectl -n warehouse auth can-i list pods --as=$SA                  # yes
kubectl -n warehouse auth can-i delete statefulsets.apps --as=$SA   # yes
kubectl -n warehouse auth can-i delete pods --as=$SA                # no
kubectl -n warehouse auth can-i get secrets --as=$SA                # no
kubectl -n warehouse auth can-i get statefulsets.apps --as=$SA      # no
```
@@traps
- Chỉ tạo Role mới mà không thu hẹp `stock-agent-role` thì quyền `*` vẫn còn: RBAC cộng dồn, không có rule nào để trừ bớt.
- Rule viết tay cho `statefulsets` phải dùng `apiGroups: ["apps"]`; để `[""]` thì quyền `delete` không có tác dụng.

@@@ cks-ch-rbac-03
comp: ch-rbac
level: 2
minutes: 7
title: Gỡ quyền toàn cluster của ServiceAccount chạy build
context: namespace `build`, quyền quản trị cluster
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
docs: RBAC good practices | https://kubernetes.io/docs/concepts/security/rbac-good-practices/
refs: cks-study-guide, ckabook-06
@@task
Đợt rà soát phát hiện ServiceAccount `runner` trong namespace `build` đang có quyền `cluster-admin`.

1. Tìm ClusterRoleBinding cấp quyền đó và ghi tên của nó vào tệp `/opt/course/3/binding.txt`.
2. Xoá ClusterRoleBinding đó.
3. Cấp lại cho `runner` quyền của ClusterRole `view`, chỉ trong namespace `build`, bằng một RoleBinding tên `runner-view`.

Không thay đổi các ClusterRoleBinding khác.
@@setup
```bash
kubectl create namespace build
kubectl -n build create serviceaccount runner
kubectl create clusterrolebinding ci-bootstrap-2023 \
  --clusterrole=cluster-admin --serviceaccount=build:runner
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Cột `SERVICEACCOUNTS` của `-o wide` cho thấy ngay binding nào trỏ tới `build/runner`.

```bash
kubectl get clusterrolebindings -o wide | grep build/runner
```

Kiểm cột `ROLE` là `ClusterRole/cluster-admin`, ghi tên rồi xoá. Sau đó dùng RoleBinding trỏ tới ClusterRole `view` để quyền chỉ có hiệu lực trong `build`.

```bash
echo ci-bootstrap-2023 > /opt/course/3/binding.txt
kubectl delete clusterrolebinding ci-bootstrap-2023
kubectl -n build create rolebinding runner-view \
  --clusterrole=view --serviceaccount=build:runner
```
@@check
```bash
SA=system:serviceaccount:build:runner
cat /opt/course/3/binding.txt                                # ci-bootstrap-2023
kubectl -n build auth can-i list pods --as=$SA               # yes
kubectl -n build auth can-i delete pods --as=$SA             # no
kubectl -n kube-system auth can-i list pods --as=$SA         # no
kubectl get clusterrolebindings -o wide | grep build/runner  # không còn dòng nào
```
@@traps
- `roleRef` của binding không sửa được, nên không thể đổi `cluster-admin` thành `view` bằng `kubectl edit`; phải xoá rồi tạo mới.
- Tạo ClusterRoleBinding tới `view` thay vì RoleBinding thì `runner` vẫn đọc được tài nguyên ở mọi namespace.

@@@ cks-ch-rbac-04
comp: ch-rbac
level: 3
minutes: 9
title: Loại các quyền cho phép tự nâng quyền khỏi một ClusterRole
context: cluster, namespace `platform`
docs: RBAC good practices | https://kubernetes.io/docs/concepts/security/rbac-good-practices/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide, kuar-14
@@task
ClusterRole `platform-ops` đang được gắn cho ServiceAccount `ops-agent` trong namespace `platform` qua ClusterRoleBinding `platform-ops`.

Sửa ClusterRole này để `ops-agent` không còn dùng được các verb RBAC cho phép nâng quyền hoặc mạo danh đối tượng khác. Mọi quyền còn lại phải giữ nguyên.

Ghi tên các verb đã gỡ vào tệp `/opt/course/4/removed.txt`, mỗi verb một dòng.

Không đổi tên, không xoá ClusterRole và ClusterRoleBinding.
@@setup
```bash
kubectl create namespace platform
kubectl -n platform create serviceaccount ops-agent
cat <<'EOF' | kubectl apply -f -
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: platform-ops
rules:
- apiGroups: ["apps"]
  resources: ["deployments"]
  verbs: ["get", "list", "update", "patch"]
- apiGroups: ["rbac.authorization.k8s.io"]
  resources: ["clusterroles", "roles"]
  verbs: ["get", "list", "bind", "escalate"]
- apiGroups: ["rbac.authorization.k8s.io"]
  resources: ["rolebindings"]
  verbs: ["get", "list", "create"]
- apiGroups: [""]
  resources: ["users", "groups", "serviceaccounts"]
  verbs: ["impersonate"]
EOF
kubectl create clusterrolebinding platform-ops \
  --clusterrole=platform-ops --serviceaccount=platform:ops-agent
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
Ba verb nguy hiểm của RBAC là `bind` (gắn một role có quyền mình không có), `escalate` (sửa role để thêm quyền mình không có) và `impersonate` (hành động dưới danh tính khác). Đọc toàn bộ rule rồi sửa trực tiếp.

```bash
kubectl get clusterrole platform-ops -o yaml
kubectl edit clusterrole platform-ops
```

Bỏ `bind`, `escalate` khỏi rule của `clusterroles` và `roles`, xoá cả rule `impersonate`. Phần `rules` sau khi sửa:

```yaml
rules:
- apiGroups: ["apps"]
  resources: ["deployments"]
  verbs: ["get", "list", "update", "patch"]
- apiGroups: ["rbac.authorization.k8s.io"]
  resources: ["clusterroles", "roles"]
  verbs: ["get", "list"]
- apiGroups: ["rbac.authorization.k8s.io"]
  resources: ["rolebindings"]
  verbs: ["get", "list", "create"]
```

```bash
printf 'bind\nescalate\nimpersonate\n' > /opt/course/4/removed.txt
```
@@check
Các lệnh có thể in thêm cảnh báo về verb hoặc resource, chỉ cần xem câu trả lời `yes`/`no`.

```bash
SA=system:serviceaccount:platform:ops-agent
kubectl auth can-i bind clusterroles.rbac.authorization.k8s.io --as=$SA       # no
kubectl auth can-i escalate clusterroles.rbac.authorization.k8s.io --as=$SA   # no
kubectl auth can-i impersonate users --as=$SA                                 # no
kubectl auth can-i impersonate serviceaccounts --as=$SA                       # no
kubectl auth can-i patch deployments.apps --as=$SA                            # yes
kubectl auth can-i create rolebindings.rbac.authorization.k8s.io --as=$SA     # yes
cat /opt/course/4/removed.txt
```
@@traps
- Xoá cả rule của `clusterroles` và `roles` làm mất `get`, `list` mà đề yêu cầu giữ; chỉ bỏ đúng hai verb `bind`, `escalate`.
- Bỏ sót `impersonate` vì nó nằm ở rule của nhóm API core: ServiceAccount vẫn có thể mạo danh nhóm `system:masters` để làm mọi thứ.

@@@ cks-ch-rbac-05
comp: ch-rbac
level: 1
minutes: 5
title: Chặn nhóm hỗ trợ mở shell vào Pod
context: namespace `support-desk`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-cheat-sheet, ckadbook-17
@@task
Trong namespace `support-desk`, Role `pod-support` được gắn cho nhóm `support-team` qua RoleBinding `pod-support`.

Chính sách mới: nhóm này chỉ được xem Pod và xem log. Họ không được exec, attach hay port-forward vào Pod.

Sửa Role `pod-support` cho đúng chính sách: giữ `get`, `list` trên `pods` và `get` trên `pods/log`, gỡ mọi quyền khác.
@@setup
```bash
kubectl create namespace support-desk
cat <<'EOF' | kubectl apply -f -
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-support
  namespace: support-desk
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list"]
- apiGroups: [""]
  resources: ["pods/log"]
  verbs: ["get"]
- apiGroups: [""]
  resources: ["pods/exec", "pods/attach", "pods/portforward"]
  verbs: ["get", "create"]
EOF
kubectl -n support-desk create rolebinding pod-support \
  --role=pod-support --group=support-team
```
@@solution
Exec, attach và port-forward là các subresource riêng của Pod. Chỉ cần xoá rule chứa chúng.

```bash
kubectl -n support-desk edit role pod-support
```

Phần `rules` còn lại:

```yaml
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list"]
- apiGroups: [""]
  resources: ["pods/log"]
  verbs: ["get"]
```
@@check
```bash
kubectl -n support-desk auth can-i list pods --as=lan --as-group=support-team   # yes
kubectl -n support-desk auth can-i get pods --subresource=log --as=lan --as-group=support-team             # yes
kubectl -n support-desk auth can-i create pods --subresource=exec --as=lan --as-group=support-team         # no
kubectl -n support-desk auth can-i create pods --subresource=attach --as=lan --as-group=support-team       # no
kubectl -n support-desk auth can-i create pods --subresource=portforward --as=lan --as-group=support-team  # no
```
@@traps
- Kiểm bằng `can-i create pods/exec` là sai: cú pháp đó hiểu `exec` là tên một Pod; phải dùng `--subresource=exec`.
- Chỉ bỏ `create` mà để lại `get` trên `pods/exec` vẫn là thừa quyền so với đề, vì đề yêu cầu gỡ mọi quyền khác.

@@@ cks-ch-rbac-06
comp: ch-rbac
level: 3
minutes: 10
title: Người chỉ có quyền xem lại đọc được Secret
context: namespace `finance`, quyền quản trị cluster
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide, kuar-14
@@task
Nhóm `finance-viewers` chỉ được gắn ClusterRole mặc định `view` trong namespace `finance`, qua RoleBinding `finance-view`. Dù vậy người trong nhóm vẫn đọc được Secret trong namespace này.

Tìm nguyên nhân và sửa để nhóm không còn đọc được Secret, với các điều kiện:

- Không sửa trực tiếp ClusterRole `view` và không đổi RoleBinding `finance-view`.
- ServiceAccount `vault-sync` trong namespace `finance` vẫn phải đọc được Secret như trước.
- Ghi tên ClusterRole gây ra vấn đề vào tệp `/opt/course/6/role.txt`.
@@setup
```bash
kubectl create namespace finance
kubectl -n finance create serviceaccount vault-sync
kubectl create clusterrole vault-sync-read --verb=get,list,watch --resource=secrets
kubectl label clusterrole vault-sync-read rbac.authorization.k8s.io/aggregate-to-view=true
kubectl create clusterrolebinding vault-sync-read \
  --clusterrole=vault-sync-read --serviceaccount=finance:vault-sync
kubectl -n finance create rolebinding finance-view \
  --clusterrole=view --group=finance-viewers
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
Xác nhận triệu chứng, rồi xem `view`: nó là ClusterRole tổng hợp (aggregated), rule được controller gộp từ mọi ClusterRole mang nhãn `aggregate-to-view`.

```bash
kubectl -n finance auth can-i list secrets --as=an --as-group=finance-viewers
kubectl get clusterrole view -o yaml
kubectl get clusterrole -l rbac.authorization.k8s.io/aggregate-to-view=true
```

Ngoài role hệ thống `system:aggregate-to-view` còn có `vault-sync-read` cấp quyền trên `secrets`. Gỡ nhãn khỏi role đó: `view` tự tính lại rule, còn binding riêng của `vault-sync` không bị ảnh hưởng.

```bash
kubectl label clusterrole vault-sync-read rbac.authorization.k8s.io/aggregate-to-view-
echo vault-sync-read > /opt/course/6/role.txt
```
@@check
```bash
kubectl -n finance auth can-i list secrets --as=an --as-group=finance-viewers   # no
kubectl -n finance auth can-i list pods --as=an --as-group=finance-viewers      # yes
kubectl -n finance auth can-i list secrets --as=system:serviceaccount:finance:vault-sync   # yes
cat /opt/course/6/role.txt                                                      # vault-sync-read
```
@@traps
- Sửa thẳng `rules` của `view` không có tác dụng lâu dài: controller tổng hợp ghi đè lại từ các ClusterRole có nhãn.
- Xoá `vault-sync-read` thì nhóm xem hết đọc được Secret nhưng ServiceAccount `vault-sync` cũng mất quyền.

@@@ cks-ch-rbac-07
comp: ch-rbac
level: 2
minutes: 8
title: Thu hồi quyền đọc Secret đang cấp cho mọi người đã xác thực
context: namespace `payments` và `audit`, quyền quản trị cluster
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
docs: RBAC good practices | https://kubernetes.io/docs/concepts/security/rbac-good-practices/
refs: cks-study-guide, ckabook-06
@@task
ClusterRole `config-inspector` cho phép đọc Secret và ConfigMap, và hiện bất kỳ người dùng đã xác thực nào cũng có quyền này trên toàn cluster.

1. Tìm binding gây ra việc đó, ghi tên vào tệp `/opt/course/7/binding.txt` rồi xoá nó.
2. Chỉ ServiceAccount `inspector` trong namespace `audit` được dùng ClusterRole `config-inspector`, và chỉ trong namespace `payments`. Tạo binding tên `inspector-payments` cho việc này.

Giữ nguyên các binding mặc định của hệ thống.
@@setup
```bash
kubectl create namespace payments
kubectl create namespace audit
kubectl -n audit create serviceaccount inspector
kubectl create clusterrole config-inspector --verb=get,list --resource=secrets,configmaps
kubectl create clusterrolebinding inspect-rollout \
  --clusterrole=config-inspector --group=system:authenticated
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
```
@@solution
Lọc các binding trỏ tới ClusterRole này. Nhiều binding mặc định cũng dùng nhóm `system:authenticated`, nên lọc theo tên role thay vì theo nhóm.

```bash
kubectl get clusterrolebindings -o wide | grep config-inspector
```

Xoá binding tìm được. Binding mới phải là RoleBinding đặt trong `payments`, subject là ServiceAccount ở namespace `audit`.

```bash
echo inspect-rollout > /opt/course/7/binding.txt
kubectl delete clusterrolebinding inspect-rollout
kubectl -n payments create rolebinding inspector-payments \
  --clusterrole=config-inspector --serviceaccount=audit:inspector
```
@@check
```bash
SA=system:serviceaccount:audit:inspector
kubectl -n payments auth can-i list secrets --as=$SA    # yes
kubectl -n audit auth can-i list secrets --as=$SA       # no
kubectl -n payments auth can-i list secrets --as=bat-ky --as-group=system:authenticated   # no
cat /opt/course/7/binding.txt                           # inspect-rollout
```
@@traps
- Xoá mọi binding có `system:authenticated` sẽ gỡ cả `system:basic-user`, `system:discovery` mà người dùng cần để khám phá API.
- Ghi `--serviceaccount=payments:inspector` là trỏ tới một ServiceAccount khác; namespace trong subject phải là `audit`.
