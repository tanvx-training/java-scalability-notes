@@@ ckad-en-sa-01
comp: en-sa
level: 1
minutes: 3
title: Chạy một Pod dưới ServiceAccount riêng
context: namespace `metrics-lab`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: ckadbook-17
@@task
1. Trong namespace `metrics-lab`, tạo ServiceAccount `metrics-collector`.
2. Tạo Pod `collector` (image `nginx:1.27-alpine`) chạy dưới ServiceAccount đó.
3. Ghi tên đầy đủ của danh tính mà API server nhìn thấy cho ServiceAccount này (dạng username) vào tệp `/opt/course/1/identity.txt`.
@@setup
```bash
kubectl create namespace metrics-lab
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
`kubectl run` không có cờ riêng cho ServiceAccount, nên truyền qua `--overrides`. Username của ServiceAccount luôn có dạng `system:serviceaccount:<namespace>:<tên>`.

```bash
kubectl -n metrics-lab create serviceaccount metrics-collector
kubectl -n metrics-lab run collector --image=nginx:1.27-alpine \
  --overrides='{"spec":{"serviceAccountName":"metrics-collector"}}'
echo 'system:serviceaccount:metrics-lab:metrics-collector' > /opt/course/1/identity.txt
```
@@check
```bash
kubectl -n metrics-lab get pod collector -o jsonpath='{.spec.serviceAccountName}{"\n"}'   # metrics-collector
cat /opt/course/1/identity.txt     # system:serviceaccount:metrics-lab:metrics-collector
```
@@traps
- `serviceAccountName` không đổi được trên Pod đang chạy; nếu tạo Pod thiếu nó thì phải xoá và tạo lại.
- Thiếu tiền tố `system:serviceaccount:` hoặc đảo namespace với tên thì ra một danh tính khác.

@@@ ckad-en-sa-02
comp: en-sa
level: 1
minutes: 3
title: Đổi ServiceAccount của một Deployment đang chạy
context: namespace `notify`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: ckadbook-17
@@task
Deployment `notifier` trong namespace `notify` đang chạy bằng ServiceAccount `default`.

1. Tạo ServiceAccount `notifier-sa`.
2. Cho Deployment `notifier` dùng ServiceAccount đó và đảm bảo mọi Pod đang chạy đều đã chuyển sang.
@@setup
```bash
kubectl create namespace notify
kubectl -n notify create deployment notifier --image=nginx:1.27-alpine --replicas=2
```
@@solution
`kubectl set serviceaccount` sửa Pod template, Deployment tự rollout Pod mới.

```bash
kubectl -n notify create serviceaccount notifier-sa
kubectl -n notify set serviceaccount deployment/notifier notifier-sa
kubectl -n notify rollout status deployment/notifier
```
@@check
```bash
kubectl -n notify get pods \
  -o custom-columns=NAME:.metadata.name,SA:.spec.serviceAccountName   # mọi Pod Running đều là notifier-sa
kubectl -n notify get deployment notifier -o jsonpath='{.spec.template.spec.serviceAccountName}{"\n"}'   # notifier-sa
```
@@traps
- Đặt `serviceAccountName` ở `spec` của Deployment thay vì `spec.template.spec` thì manifest bị từ chối, Pod không đổi.

@@@ ckad-en-sa-03
comp: en-sa
level: 2
minutes: 7
title: Tắt tự mount token cho ServiceAccount, trừ một Pod cần dùng
context: namespace `media`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: ckadbook-17
@@task
Trong namespace `media`, Deployment `transcoder` dùng ServiceAccount `media-runner`.

1. Cấu hình ServiceAccount `media-runner` để mặc định không tự mount token API vào Pod. Đảm bảo các Pod của `transcoder` không còn token.
2. Tạo Pod `indexer` (image `nginx:1.27-alpine`) cũng dùng `media-runner`, nhưng riêng Pod này vẫn được mount token. Không đổi lại cấu hình của ServiceAccount.
@@setup
```bash
kubectl create namespace media
kubectl -n media create serviceaccount media-runner
kubectl -n media create deployment transcoder --image=nginx:1.27-alpine
kubectl -n media set serviceaccount deployment/transcoder media-runner
```
@@solution
Đặt `automountServiceAccountToken: false` trên ServiceAccount. Cấu hình này chỉ áp dụng cho Pod tạo sau đó, nên phải restart Deployment.

```bash
kubectl -n media patch serviceaccount media-runner \
  -p '{"automountServiceAccountToken":false}'
kubectl -n media rollout restart deployment/transcoder
kubectl -n media rollout status deployment/transcoder
```

Trường cùng tên trong `spec` của Pod được ưu tiên hơn ServiceAccount.

```bash
kubectl -n media run indexer --image=nginx:1.27-alpine \
  --overrides='{"spec":{"serviceAccountName":"media-runner","automountServiceAccountToken":true}}'
```
@@check
```bash
kubectl -n media get pods
kubectl -n media exec deploy/transcoder -- ls /var/run/secrets/kubernetes.io/serviceaccount   # lỗi: No such file or directory
kubectl -n media exec indexer -- ls /var/run/secrets/kubernetes.io/serviceaccount             # ca.crt namespace token
```
@@traps
- Patch ServiceAccount xong mà không tạo lại Pod thì Pod cũ vẫn giữ token.
- `automountServiceAccountToken` là trường ở cấp gốc của ServiceAccount, không nằm trong `spec` hay `metadata`.

@@@ ckad-en-sa-04
comp: en-sa
level: 2
minutes: 5
title: Cấp token ngắn hạn cho một hệ thống bên ngoài
context: namespace `ci-runner`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: ckadbook-17
@@task
Một hệ thống CI bên ngoài cluster cần gọi API bằng danh tính của một ServiceAccount.

1. Trong namespace `ci-runner`, tạo ServiceAccount `external-ci`.
2. Cấp một token cho ServiceAccount này có thời hạn 2 giờ và ghi token vào `/opt/course/4/token`. Không tạo Secret nào để chứa token.
@@setup
```bash
kubectl create namespace ci-runner
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
ServiceAccount không tự sinh Secret chứa token. `kubectl create token` xin một token có hạn qua TokenRequest API.

```bash
kubectl -n ci-runner create serviceaccount external-ci
kubectl -n ci-runner create token external-ci --duration=2h > /opt/course/4/token
```
@@check
Giải mã phần giữa của JWT: `sub` phải là `system:serviceaccount:ci-runner:external-ci`, và `exp` trừ `iat` bằng `7200`.

```bash
cut -d. -f2 /opt/course/4/token | tr '_-' '/+' | base64 -d 2>/dev/null; echo
kubectl -n ci-runner get secrets     # No resources found
```
@@traps
- Bỏ `--duration` thì token dùng thời hạn mặc định (thường là 1 giờ), không đúng 2 giờ.
- Tạo Secret kiểu `kubernetes.io/service-account-token` cho ra token không hết hạn, trái yêu cầu của đề.

@@@ ckad-en-sa-05
comp: en-sa
level: 2
minutes: 8
title: Token có audience riêng được gắn vào Pod qua volume
context: namespace `secure-pay`
docs: Projected Volumes | https://kubernetes.io/docs/concepts/storage/projected-volumes/
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: ckadbook-17, ckadbook-07
@@task
Trong namespace `secure-pay` đã có ServiceAccount `payment-signer`.

Tạo Pod `signer` (image `busybox:1.36`, lệnh `sleep 3600`) dùng ServiceAccount đó, với:

- Một token của ServiceAccount tại `/var/run/tokens/vault-token`, audience `vault`, thời hạn 3600 giây.
- Không có token mặc định tại `/var/run/secrets/kubernetes.io/serviceaccount`.
@@setup
```bash
kubectl create namespace secure-pay
kubectl -n secure-pay create serviceaccount payment-signer
```
@@solution
Token mặc định không cho chọn audience. Tắt automount rồi khai báo volume `projected` với nguồn `serviceAccountToken`.

```bash
kubectl -n secure-pay run signer --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > signer.yaml
```

Sửa tệp vừa sinh cho giống như sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: signer
  namespace: secure-pay
spec:
  serviceAccountName: payment-signer
  automountServiceAccountToken: false
  containers:
  - name: signer
    image: busybox:1.36
    command: ["sleep", "3600"]
    volumeMounts:
    - name: vault-token
      mountPath: /var/run/tokens
      readOnly: true
  volumes:
  - name: vault-token
    projected:
      sources:
      - serviceAccountToken:
          path: vault-token
          audience: vault
          expirationSeconds: 3600
```

```bash
kubectl apply -f signer.yaml
```
@@check
```bash
kubectl -n secure-pay exec signer -- cat /var/run/tokens/vault-token | cut -d. -f2 | tr '_-' '/+' | base64 -d 2>/dev/null; echo
# "aud":["vault"], sub là system:serviceaccount:secure-pay:payment-signer
kubectl -n secure-pay exec signer -- ls /var/run/secrets/kubernetes.io/serviceaccount   # No such file or directory
```
@@traps
- `path` là tên tệp bên trong volume, `mountPath` là thư mục; ghi cả đường dẫn đầy đủ vào `path` thì apply bị từ chối.
- `expirationSeconds` nhỏ hơn 600 không hợp lệ, API server từ chối Pod.

@@@ ckad-en-sa-06
comp: en-sa
level: 3
minutes: 10
title: Ứng dụng kiểm kê không gọi được Kubernetes API
context: namespace `stockroom`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckadbook-17, ckadbook-15
@@task
Deployment `inventory-sync` trong namespace `stockroom` cứ 5 giây lại liệt kê Pod của namespace qua Kubernetes API và in mã HTTP ra log. Hiện nó không lấy được mã `200`.

Sửa để log in ra `200`. Trong namespace đã có sẵn ServiceAccount và quyền dành cho ứng dụng này. Không tạo thêm Role hay RoleBinding, không sửa các ServiceAccount và không đổi lệnh của container.
@@setup
```bash
kubectl create namespace stockroom
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: ServiceAccount
metadata:
  name: inventory-reader
  namespace: stockroom
automountServiceAccountToken: false
EOF
kubectl -n stockroom create role pod-lister --verb=get,list --resource=pods
kubectl -n stockroom create rolebinding pod-lister \
  --role=pod-lister --serviceaccount=stockroom:inventory-reader
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: inventory-sync
  namespace: stockroom
spec:
  replicas: 1
  selector:
    matchLabels:
      app: inventory-sync
  template:
    metadata:
      labels:
        app: inventory-sync
    spec:
      containers:
      - name: sync
        image: curlimages/curl:8.10.1
        command: ["sh", "-c"]
        args:
        - |
          D=/var/run/secrets/kubernetes.io/serviceaccount
          while true; do
            curl -s -o /dev/null -w '%{http_code}\n' --cacert $D/ca.crt \
              -H "Authorization: Bearer $(cat $D/token)" \
              https://kubernetes.default.svc/api/v1/namespaces/stockroom/pods
            sleep 5
          done
EOF
```
@@solution
Xem log trước, rồi tìm xem Pod chạy bằng ServiceAccount nào và RoleBinding cấp quyền cho ai.

```bash
kubectl -n stockroom logs deploy/inventory-sync --tail=10
kubectl -n stockroom get deployment inventory-sync -o yaml
kubectl -n stockroom get rolebinding -o wide
kubectl -n stockroom get serviceaccount inventory-reader -o yaml
```

Có hai vấn đề: Pod chạy bằng `default` (không có quyền), còn `inventory-reader` mới được bind nhưng lại đặt `automountServiceAccountToken: false`. Đổi ServiceAccount và bật automount ngay trong Pod template, vì trường của Pod được ưu tiên.

```bash
kubectl -n stockroom patch deployment inventory-sync -p \
  '{"spec":{"template":{"spec":{"serviceAccountName":"inventory-reader","automountServiceAccountToken":true}}}}'
kubectl -n stockroom rollout status deployment/inventory-sync
```
@@check
```bash
kubectl -n stockroom logs deploy/inventory-sync --tail=3     # 200 (nếu còn thấy Pod cũ, chờ Pod cũ kết thúc rồi xem lại)
kubectl auth can-i list pods -n stockroom --as=system:serviceaccount:stockroom:inventory-reader   # yes
kubectl auth can-i list pods -n stockroom --as=system:serviceaccount:stockroom:default           # no
```
@@traps
- Chỉ đổi ServiceAccount mà không bật `automountServiceAccountToken` ở Pod thì container không có token lẫn `ca.crt`, log in `000`.
- Tạo RoleBinding cho `default` làm mã trả về đúng nhưng vi phạm yêu cầu và cấp quyền cho mọi Pod không khai báo ServiceAccount.
@@@ ckad-en-sa-07
comp: en-sa
level: 3
minutes: 8
title: ServiceAccount + Role + RoleBinding, kiểm tra bằng auth can-i
context: namespace `jupiter`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
@@task
Làm việc trong namespace `jupiter` (tạo nếu chưa có). Ứng dụng cần quyền đọc danh sách pod trong namespace của nó — không hơn. Bạn phải cấp quyền tối thiểu qua RBAC và chứng minh bằng `kubectl auth can-i`.

1. Tạo namespace `jupiter` và ServiceAccount tên `app-sa` trong đó.
2. Tạo Role tên `pod-reader` cho phép các verb `get`, `list`, `watch` trên resource `pods` trong namespace `jupiter`.
3. Tạo RoleBinding tên `read-pods` gắn Role `pod-reader` vào ServiceAccount `app-sa`.
4. Tạo Pod `rbac-pod` dùng image `nginx:1.27-alpine` chạy với `serviceAccountName: app-sa`.
5. Dùng `kubectl auth can-i` chứng minh: `app-sa` list được pods trong `jupiter` (yes) nhưng KHÔNG delete được pods (no).
@@hints
- Cả 3 tài nguyên RBAC đều có lệnh imperative: `kubectl create sa`, `kubectl create role`, `kubectl create rolebinding`.
- Định danh ServiceAccount khi test: `system:serviceaccount:<namespace>:<tên-sa>`.
- Cú pháp gắn SA trong rolebinding: `--serviceaccount=jupiter:app-sa` (namespace:tên).
@@solution
Toàn bộ bằng lệnh imperative:

```bash
kubectl create ns jupiter
kubectl create sa app-sa -n jupiter

kubectl create role pod-reader -n jupiter \
  --verb=get,list,watch --resource=pods

kubectl create rolebinding read-pods -n jupiter \
  --role=pod-reader --serviceaccount=jupiter:app-sa
```

Pod dùng ServiceAccount — generate rồi thêm 1 dòng:

```bash
kubectl run rbac-pod --image=nginx:1.27-alpine -n jupiter --dry-run=client -o yaml > rbac-pod.yaml
```

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: rbac-pod
  namespace: jupiter
  labels:
    run: rbac-pod
spec:
  serviceAccountName: app-sa
  containers:
  - name: rbac-pod
    image: nginx:1.27-alpine
```

```bash
kubectl apply -f rbac-pod.yaml

# Kiểm tra quyền:
kubectl auth can-i list pods -n jupiter --as=system:serviceaccount:jupiter:app-sa     # yes
kubectl auth can-i delete pods -n jupiter --as=system:serviceaccount:jupiter:app-sa   # no
```
@@check
```bash
kubectl get sa,role,rolebinding -n jupiter
# serviceaccount/app-sa, role/pod-reader, rolebinding/read-pods đều tồn tại

kubectl describe rolebinding read-pods -n jupiter
# Role: pod-reader; Subjects: ServiceAccount app-sa (namespace jupiter)

kubectl auth can-i list pods -n jupiter --as=system:serviceaccount:jupiter:app-sa
# yes

kubectl auth can-i delete pods -n jupiter --as=system:serviceaccount:jupiter:app-sa
# no

kubectl auth can-i list pods -n default --as=system:serviceaccount:jupiter:app-sa
# no   ← Role chỉ có hiệu lực trong namespace jupiter

kubectl get pod rbac-pod -n jupiter -o jsonpath='{.spec.serviceAccountName}'
# app-sa
```
@@traps
- `--serviceaccount=app-sa` thiếu phần namespace thì lệnh báo sai định dạng; phải viết `jupiter:app-sa`.
- `kubectl auth can-i ... --as=app-sa` kiểm một user tên `app-sa`, không phải ServiceAccount; định danh đúng là `system:serviceaccount:jupiter:app-sa`.
