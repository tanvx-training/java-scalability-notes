@@@ ckad-en-authz-01
comp: en-authz
level: 1
minutes: 4
title: Kiểm tra quyền thực tế của một ServiceAccount và ghi ra tệp
context: namespace `audit-42`
docs: Authorization | https://kubernetes.io/docs/reference/access-authn-authz/authorization/
refs: ckadbook-17
@@task
Trong namespace `audit-42` có ServiceAccount `reporter` đã được gắn một số quyền. Không thay đổi bất kỳ Role hay RoleBinding nào.

1. Kiểm tra lần lượt xem `reporter` có được làm ba việc sau trong `audit-42` không: `list` Pod, `delete` Pod, `list` ConfigMap.
2. Ghi ba câu trả lời `yes` hoặc `no`, mỗi câu một dòng, đúng thứ tự trên, vào tệp `/opt/course/1/answers.txt`.
@@setup
```bash
kubectl create namespace audit-42
kubectl -n audit-42 create serviceaccount reporter
kubectl -n audit-42 create role reporter-pods --verb=get,list --resource=pods
kubectl -n audit-42 create role reporter-config --verb=get --resource=configmaps
kubectl -n audit-42 create rolebinding reporter-pods --role=reporter-pods --serviceaccount=audit-42:reporter
kubectl -n audit-42 create rolebinding reporter-config --role=reporter-config --serviceaccount=audit-42:reporter
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
Không cần đọc từng Role: `kubectl auth can-i` hỏi thẳng API server, và `--as` giả danh đúng ServiceAccount. Tên đầy đủ của ServiceAccount có dạng `system:serviceaccount:<namespace>:<tên>`.

```bash
SA=system:serviceaccount:audit-42:reporter
kubectl -n audit-42 auth can-i list pods --as=$SA        > /opt/course/1/answers.txt
kubectl -n audit-42 auth can-i delete pods --as=$SA     >> /opt/course/1/answers.txt
kubectl -n audit-42 auth can-i list configmaps --as=$SA >> /opt/course/1/answers.txt
```
@@check
```bash
cat /opt/course/1/answers.txt   # ba dòng: yes, no, no
kubectl -n audit-42 auth can-i --list --as=system:serviceaccount:audit-42:reporter   # configmaps chỉ có verb get
```
@@traps
- `--as=reporter` giả danh một user tên `reporter`, không phải ServiceAccount, nên cả ba câu đều ra `no`.
- `get` và `list` là hai verb khác nhau: ServiceAccount đọc được từng ConfigMap theo tên nhưng vẫn không liệt kê được.
- Dùng `>` cho cả ba lệnh thì tệp chỉ còn câu trả lời cuối cùng; từ lệnh thứ hai phải dùng `>>`.

@@@ ckad-en-authz-02
comp: en-authz
level: 2
minutes: 7
title: Thêm danh tính mới và context vào một tệp kubeconfig
context: namespace `mobile-ci`, tệp `/opt/course/2/release-bot.kubeconfig`
docs: Organizing Cluster Access Using kubeconfig Files | https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/
docs: Authenticating | https://kubernetes.io/docs/reference/access-authn-authz/authentication/
refs: ckadbook-17
@@task
ServiceAccount `release-bot` trong namespace `mobile-ci` đã có quyền đọc Pod. Tệp `/opt/course/2/release-bot.kubeconfig` là bản sao kubeconfig quản trị.

Chỉ sửa tệp này, không đổi kubeconfig mặc định của bạn:

1. Thêm user `release-bot` xác thực bằng một token của ServiceAccount `release-bot`, thời hạn 24 giờ.
2. Thêm context `release-bot@lab` dùng cluster có sẵn trong tệp, user `release-bot` và namespace `mobile-ci`; đặt nó làm context hiện tại.
3. Dùng tệp kubeconfig đó liệt kê Pod và ghi kết quả dạng `-o name` vào `/opt/course/2/pods.txt`.
@@setup
```bash
kubectl create namespace mobile-ci
kubectl -n mobile-ci create serviceaccount release-bot
kubectl -n mobile-ci create role pod-viewer --verb=get,list,watch --resource=pods
kubectl -n mobile-ci create rolebinding pod-viewer --role=pod-viewer --serviceaccount=mobile-ci:release-bot
kubectl -n mobile-ci run web --image=nginx:1.27-alpine
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
kubectl config view --raw --minify > /opt/course/2/release-bot.kubeconfig
```
@@solution
Token lấy bằng `kubectl create token` (chạy bằng quyền quản trị hiện tại), còn mọi lệnh `kubectl config` đều kèm `--kubeconfig` để chỉ sửa đúng tệp được giao.

```bash
KC=/opt/course/2/release-bot.kubeconfig
TOKEN=$(kubectl -n mobile-ci create token release-bot --duration=24h)
kubectl config --kubeconfig=$KC set-credentials release-bot --token="$TOKEN"
```

Lấy tên cluster có trong tệp rồi tạo context và chuyển sang nó.

```bash
CLUSTER=$(kubectl config --kubeconfig=$KC view -o jsonpath='{.clusters[0].name}')
kubectl config --kubeconfig=$KC set-context release-bot@lab \
  --cluster="$CLUSTER" --user=release-bot --namespace=mobile-ci
kubectl config --kubeconfig=$KC use-context release-bot@lab
kubectl --kubeconfig=$KC get pods -o name > /opt/course/2/pods.txt
```
@@check
```bash
KC=/opt/course/2/release-bot.kubeconfig
kubectl --kubeconfig=$KC config current-context   # release-bot@lab
kubectl --kubeconfig=$KC auth whoami              # Username: system:serviceaccount:mobile-ci:release-bot
cat /opt/course/2/pods.txt                        # pod/web
kubectl --kubeconfig=$KC auth can-i delete pods   # no
```
@@traps
- Gắn token vào user quản trị có sẵn trong tệp thì client certificate của user đó vẫn được dùng để xác thực, token không có tác dụng.
- Quên `--kubeconfig` ở một lệnh `kubectl config` là sửa nhầm kubeconfig mặc định, còn tệp được chấm thiếu mục đó.
- `kubectl create token` không kèm `--duration` cho token với thời hạn mặc định của cluster, thường là 1 giờ, không đúng yêu cầu 24 giờ.

@@@ ckad-en-authz-03
comp: en-authz
level: 2
minutes: 7
title: Ứng dụng gọi Kubernetes API và nhận HTTP 403
context: namespace `inventory`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckadbook-17
@@task
Deployment `scanner` trong namespace `inventory` chạy bằng ServiceAccount `scanner` và cứ 10 giây gọi API để liệt kê Pod của namespace này. Log của nó đang báo `HTTP 403`.

Sửa phân quyền để log chuyển thành `HTTP 200`:

- Dùng Role `scanner-read` và RoleBinding `scanner-read`.
- Role chỉ được cấp `get` và `list` trên `pods`.
- RoleBinding chỉ có một subject là ServiceAccount `scanner`.
- Không sửa Deployment.
@@setup
```bash
kubectl create namespace inventory
kubectl -n inventory create serviceaccount scanner
kubectl -n inventory create role scanner-read --verb=get --resource=pods
kubectl -n inventory create rolebinding scanner-read --role=scanner-read --serviceaccount=inventory:default
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: scanner
  namespace: inventory
spec:
  replicas: 1
  selector:
    matchLabels:
      app: scanner
  template:
    metadata:
      labels:
        app: scanner
    spec:
      serviceAccountName: scanner
      containers:
      - name: scanner
        image: curlimages/curl:8.10.1
        command: ["sh", "-c"]
        args:
        - |
          SA=/var/run/secrets/kubernetes.io/serviceaccount
          while true; do
            curl -s -o /dev/null -w 'HTTP %{http_code}\n' --cacert $SA/ca.crt \
              -H "Authorization: Bearer $(cat $SA/token)" \
              https://kubernetes.default.svc/api/v1/namespaces/inventory/pods
            sleep 10
          done
EOF
```
@@solution
Xem log để xác nhận lỗi, rồi đối chiếu Role (cấp gì) và RoleBinding (cấp cho ai). Ở đây có hai lỗi: Role thiếu verb `list`, còn RoleBinding trỏ tới ServiceAccount `default`.

```bash
kubectl -n inventory logs deploy/scanner --tail=3
kubectl -n inventory describe role scanner-read
kubectl -n inventory describe rolebinding scanner-read
```

Role sửa được tại chỗ bằng cách sinh lại YAML và apply. RoleBinding thì xoá rồi tạo lại để không còn subject thừa.

```bash
kubectl -n inventory create role scanner-read --verb=get,list --resource=pods \
  --dry-run=client -o yaml | kubectl -n inventory apply -f -
kubectl -n inventory delete rolebinding scanner-read
kubectl -n inventory create rolebinding scanner-read \
  --role=scanner-read --serviceaccount=inventory:scanner
```

Quyền có hiệu lực ngay, không cần restart Pod.
@@check
```bash
kubectl -n inventory logs deploy/scanner --tail=1   # HTTP 200 (đợi tối đa 10 giây)
kubectl -n inventory get rolebinding scanner-read -o jsonpath='{.subjects}'   # chỉ có ServiceAccount scanner
kubectl -n inventory auth can-i list pods --as=system:serviceaccount:inventory:scanner     # yes
kubectl -n inventory auth can-i delete pods --as=system:serviceaccount:inventory:scanner   # no
```
@@traps
- Chỉ sửa RoleBinding mà không xem verb thì vẫn 403, vì gọi `GET .../pods` trên cả danh sách cần verb `list`, không phải `get`.
- `kubectl set subject` chỉ thêm subject mới, ServiceAccount `default` vẫn còn quyền, trái với yêu cầu chỉ một subject.

@@@ ckad-en-authz-04
comp: en-authz
level: 1
minutes: 4
title: Cấp quyền cho một group và một user bằng ClusterRole có sẵn
context: namespace `analytics`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckadbook-17
@@task
Dùng các ClusterRole mặc định của Kubernetes, chỉ cấp quyền trong namespace `analytics`:

1. Mọi thành viên của group `qa-team` được xem tài nguyên trong namespace (ClusterRole `view`). Đặt tên RoleBinding là `qa-view`.
2. User `mai` được tạo và sửa workload trong namespace nhưng không được quản lý RBAC (ClusterRole `edit`). Đặt tên RoleBinding là `mai-edit`.
@@setup
```bash
kubectl create namespace analytics
```
@@solution
RoleBinding được phép trỏ tới ClusterRole, khi đó quyền chỉ có hiệu lực trong namespace của RoleBinding. Không cần viết YAML.

```bash
kubectl -n analytics create rolebinding qa-view --clusterrole=view --group=qa-team
kubectl -n analytics create rolebinding mai-edit --clusterrole=edit --user=mai
```
@@check
```bash
kubectl -n analytics auth can-i list deployments --as=lan --as-group=qa-team   # yes
kubectl -n analytics auth can-i get secrets --as=lan --as-group=qa-team        # no
kubectl -n analytics auth can-i create deployments --as=mai                    # yes
kubectl -n analytics auth can-i create rolebindings --as=mai                   # no
kubectl -n kube-system auth can-i list pods --as=lan --as-group=qa-team        # no
```
@@traps
- Dùng `create clusterrolebinding` sẽ cấp quyền trên mọi namespace, vượt xa yêu cầu và thường mất điểm cả câu.
- `--user=qa-team` tạo subject kiểu User, thành viên của group không nhận được quyền nào.

@@@ ckad-en-authz-05
comp: en-authz
level: 3
minutes: 10
title: Deployment được tạo nhưng không có Pod nào xuất hiện
context: namespace `secure-pay`
docs: Pod Security Admission | https://kubernetes.io/docs/concepts/security/pod-security-admission/
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
refs: ckadbook-17, ckadbook-20
@@task
Deployment `ledger-api` trong namespace `secure-pay` yêu cầu 2 replica nhưng không có Pod nào.

1. Ghi thông báo lỗi mà API server trả về khi từ chối tạo Pod vào tệp `/opt/course/5/reason.txt`.
2. Sửa Deployment để đủ 2 Pod `Running`. Container chạy bằng user ID `1000`; giữ nguyên image và command.
3. Không thay đổi label hay cấu hình của namespace.
@@setup
```bash
kubectl create namespace secure-pay
kubectl label namespace secure-pay pod-security.kubernetes.io/enforce=restricted
kubectl -n secure-pay create deployment ledger-api --image=busybox:1.36 --replicas=2 -- sleep 3600
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Không có Pod nên không có gì để `describe pod`: lỗi nằm ở ReplicaSet, nơi controller gửi yêu cầu tạo Pod và bị admission từ chối.

```bash
kubectl -n secure-pay get deploy,rs,pods
kubectl -n secure-pay describe rs -l app=ledger-api
kubectl -n secure-pay get events --field-selector reason=FailedCreate \
  -o jsonpath='{.items[0].message}' > /opt/course/5/reason.txt
```

Thông báo `violates PodSecurity "restricted:latest"` liệt kê đủ các mục phải bổ sung. Mở Deployment và sửa Pod template.

```bash
kubectl -n secure-pay edit deployment ledger-api
```

Trong `spec.template.spec`, đặt `securityContext` ở cấp Pod và thêm `securityContext` cho container `busybox` như sau (các trường khác giữ nguyên):

```yaml
spec:
  template:
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        seccompProfile:
          type: RuntimeDefault
      containers:
      - name: busybox
        securityContext:
          allowPrivilegeEscalation: false
          capabilities:
            drop: ["ALL"]
```
@@check
```bash
kubectl -n secure-pay rollout status deploy/ledger-api
kubectl -n secure-pay get pods -l app=ledger-api                      # 2 Pod Running
kubectl -n secure-pay exec deploy/ledger-api -- id -u                 # 1000
kubectl get namespace secure-pay --show-labels                        # enforce=restricted vẫn còn
cat /opt/course/5/reason.txt                                          # nhắc violates PodSecurity
```
@@traps
- `allowPrivilegeEscalation` và `capabilities` chỉ có ở `securityContext` của container; đặt ở cấp Pod thì API báo trường không hợp lệ.
- `runAsNonRoot: true` mà không có `runAsUser` thì Pod qua được admission nhưng image `busybox` chạy root, container kẹt ở `CreateContainerConfigError`.
- Lệnh `create deployment` vẫn báo thành công, chỉ kèm cảnh báo: admission ở mức `enforce` chặn Pod chứ không chặn Deployment.

@@@ ckad-en-authz-06
comp: en-authz
level: 2
minutes: 7
title: Role cho ca trực giới hạn theo subresource và tên đối tượng
context: namespace `support-desk`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckadbook-17
@@task
Trong namespace `support-desk`, tạo Role `oncall` và RoleBinding `oncall` gắn Role đó cho ServiceAccount `oncall` (đã có). Role cấp đúng các quyền sau, không hơn:

- `get`, `list` trên `pods`.
- `get` log của Pod.
- `get`, `update` trên đúng một ConfigMap tên `runbook`.
@@setup
```bash
kubectl create namespace support-desk
kubectl -n support-desk create serviceaccount oncall
kubectl -n support-desk create configmap runbook --from-literal=step1=restart
kubectl -n support-desk create configmap pricing --from-literal=plan=basic
```
@@solution
Ba quyền có verb và phạm vi khác nhau nên phải là ba rule; `kubectl create role` chỉ sinh được một bộ verb, vì vậy viết YAML và apply là nhanh nhất. Log là subresource `pods/log`.

```bash
kubectl apply -f - <<'EOF'
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: oncall
  namespace: support-desk
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list"]
- apiGroups: [""]
  resources: ["pods/log"]
  verbs: ["get"]
- apiGroups: [""]
  resources: ["configmaps"]
  resourceNames: ["runbook"]
  verbs: ["get", "update"]
EOF
kubectl -n support-desk create rolebinding oncall \
  --role=oncall --serviceaccount=support-desk:oncall
```
@@check
```bash
SA=system:serviceaccount:support-desk:oncall
kubectl -n support-desk auth can-i list pods --as=$SA                  # yes
kubectl -n support-desk auth can-i get pods --subresource=log --as=$SA # yes
kubectl -n support-desk auth can-i update configmaps/runbook --as=$SA  # yes
kubectl -n support-desk auth can-i update configmaps/pricing --as=$SA  # no
kubectl -n support-desk auth can-i delete pods --as=$SA                # no
```
@@traps
- Gộp `configmaps` chung rule với `pods` rồi thêm `resourceNames` sẽ làm quyền trên Pod cũng chỉ áp cho đối tượng tên `runbook`.
- Trong `can-i`, viết `pods/log` nghĩa là Pod có tên `log`; muốn hỏi về subresource phải dùng `--subresource=log`.
