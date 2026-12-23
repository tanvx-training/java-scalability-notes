@@@ cks-ch-sa-01
comp: ch-sa
level: 1
minutes: 4
title: Ngừng gắn token cho ServiceAccount mặc định
context: namespace `storefront`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: cks-study-guide, ckadbook-17
@@task
Các Pod trong namespace `storefront` không gọi Kubernetes API.

1. Cấu hình ServiceAccount `default` của namespace `storefront` để Pod dùng nó không còn được tự động gắn token.
2. Pod `web` (image `nginx:1.27-alpine`) đang chạy và còn giữ token. Tạo lại Pod này với cùng tên và image để nó không còn token.
@@setup
```bash
kubectl create namespace storefront
sleep 3   # chờ ServiceAccount default được tạo
kubectl -n storefront run web --image=nginx:1.27-alpine
```
@@solution
Trường `automountServiceAccountToken` nằm ở cấp gốc của ServiceAccount, không nằm trong `spec`.

```bash
kubectl -n storefront patch serviceaccount default \
  -p '{"automountServiceAccountToken": false}'
```

Volume token được thêm lúc Pod được tạo, nên Pod cũ phải tạo lại.

```bash
kubectl -n storefront delete pod web
kubectl -n storefront run web --image=nginx:1.27-alpine
```
@@check
```bash
kubectl -n storefront get sa default -o jsonpath='{.automountServiceAccountToken}{"\n"}'   # false
kubectl -n storefront get pod web -o jsonpath='{.spec.volumes}{"\n"}'                      # dòng trống
kubectl -n storefront exec web -- ls /var/run/secrets/kubernetes.io/serviceaccount          # No such file or directory
```
@@traps
- Chỉ sửa ServiceAccount mà không tạo lại Pod thì token vẫn nằm trong container `web`.
- Xuất YAML của Pod cũ rồi `replace --force` sẽ mang theo volume `kube-api-access-*` cùng `volumeMounts`, nên token vẫn được gắn.

@@@ cks-ch-sa-02
comp: ch-sa
level: 2
minutes: 7
title: Tách Deployment khỏi ServiceAccount mặc định đang thừa quyền
context: namespace `inventory`
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide, kuar-14
@@task
Deployment `stock-sync` trong namespace `inventory` đang chạy bằng ServiceAccount `default`, và ServiceAccount này được gắn quyền rộng qua RoleBinding `default-edit`. Ứng dụng thực ra chỉ cần `get`, `list`, `watch` trên `configmaps`.

1. Tạo ServiceAccount `stock-sync`.
2. Tạo Role `stock-sync` với đúng quyền cần thiết và RoleBinding `stock-sync` gắn Role đó cho ServiceAccount mới.
3. Cho Deployment `stock-sync` dùng ServiceAccount mới.
4. Xoá RoleBinding `default-edit`.
@@setup
```bash
kubectl create namespace inventory
kubectl -n inventory create rolebinding default-edit \
  --clusterrole=edit --serviceaccount=inventory:default
kubectl -n inventory create deployment stock-sync --image=nginx:1.27-alpine --replicas=2
```
@@solution
Toàn bộ làm được bằng lệnh imperative. `kubectl set serviceaccount` sửa template và kích hoạt rollout.

```bash
kubectl -n inventory create serviceaccount stock-sync
kubectl -n inventory create role stock-sync \
  --verb=get,list,watch --resource=configmaps
kubectl -n inventory create rolebinding stock-sync \
  --role=stock-sync --serviceaccount=inventory:stock-sync
kubectl -n inventory set serviceaccount deployment/stock-sync stock-sync
kubectl -n inventory rollout status deployment/stock-sync
kubectl -n inventory delete rolebinding default-edit
```
@@check
```bash
kubectl -n inventory get deploy stock-sync -o jsonpath='{.spec.template.spec.serviceAccountName}{"\n"}'   # stock-sync
kubectl -n inventory auth can-i list configmaps --as=system:serviceaccount:inventory:stock-sync   # yes
kubectl -n inventory auth can-i get secrets --as=system:serviceaccount:inventory:stock-sync       # no
kubectl -n inventory auth can-i create pods --as=system:serviceaccount:inventory:default          # no
kubectl -n inventory get pods   # 2 Pod Running
```
@@traps
- Giữ lại `default-edit` thì mọi Pod khác trong namespace không khai ServiceAccount vẫn có quyền `edit`.
- Thêm `serviceAccountName` vào `metadata` của Deployment không có tác dụng; trường này thuộc `spec.template.spec`.

@@@ cks-ch-sa-03
comp: ch-sa
level: 2
minutes: 8
title: Cấp token ngắn hạn có audience riêng cho Pod
context: namespace `vault-client`
docs: Projected Volumes | https://kubernetes.io/docs/concepts/storage/projected-volumes/
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: cks-study-guide, k8sbook-09
@@task
Trong namespace `vault-client` đã có ServiceAccount `secrets-fetcher`.

Tạo Pod `fetcher` với các yêu cầu:

- Image `busybox:1.36`, lệnh `sleep 86400`, ServiceAccount `secrets-fetcher`.
- Không tự động gắn token mặc định của ServiceAccount.
- Gắn một token qua projected volume, chỉ đọc, tại `/var/run/secrets/tokens/vault-token`.
- Token có audience `vault` và thời hạn 600 giây.
@@setup
```bash
kubectl create namespace vault-client
kubectl -n vault-client create serviceaccount secrets-fetcher
```
@@solution
Không có cờ imperative cho projected token, nên sinh khung Pod rồi bổ sung.

```bash
kubectl -n vault-client run fetcher --image=busybox:1.36 \
  --dry-run=client -o yaml -- sleep 86400 > fetcher.yaml
```

Sửa thành:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: fetcher
  namespace: vault-client
spec:
  serviceAccountName: secrets-fetcher
  automountServiceAccountToken: false
  containers:
  - name: fetcher
    image: busybox:1.36
    args: ["sleep", "86400"]
    volumeMounts:
    - name: vault-token
      mountPath: /var/run/secrets/tokens
      readOnly: true
  volumes:
  - name: vault-token
    projected:
      sources:
      - serviceAccountToken:
          path: vault-token
          audience: vault
          expirationSeconds: 600
```

```bash
kubectl apply -f fetcher.yaml
```
@@check
```bash
kubectl -n vault-client exec fetcher -- ls /var/run/secrets/tokens                          # vault-token
kubectl -n vault-client exec fetcher -- ls /var/run/secrets/kubernetes.io/serviceaccount    # No such file or directory
kubectl -n vault-client get pod fetcher -o jsonpath='{.spec.volumes[0].projected.sources[0].serviceAccountToken}{"\n"}'   # audience vault, 600
```
@@traps
- `path` là tên tệp bên trong `mountPath`; đặt `mountPath` là `/var/run/secrets/tokens/vault-token` sẽ tạo ra một thư mục ở chỗ cần là tệp.
- `expirationSeconds` nhỏ hơn 600 bị API server từ chối.

@@@ cks-ch-sa-04
comp: ch-sa
level: 1
minutes: 4
title: Phát hành token tạm cho hệ thống CI bên ngoài
context: namespace `release`
docs: Managing Service Accounts | https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/
refs: cks-cheat-sheet, ckadbook-17
@@task
Một hệ thống CI bên ngoài cần xác thực tạm thời bằng ServiceAccount `ci-publisher` trong namespace `release`.

Phát hành một token cho ServiceAccount này với audience `artifact-store`, thời hạn 30 phút, và ghi token vào tệp `/opt/course/4/token`.

Không tạo Secret chứa token.
@@setup
```bash
kubectl create namespace release
kubectl -n release create serviceaccount ci-publisher
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
`kubectl create token` gọi TokenRequest API: token có hạn, gắn audience và không được lưu thành Secret.

```bash
kubectl -n release create token ci-publisher \
  --audience=artifact-store --duration=30m > /opt/course/4/token
```
@@check
Gửi token cho API server xác minh bằng TokenReview.

```bash
cat <<EOF | kubectl create -f - -o jsonpath='{.status}{"\n"}'
apiVersion: authentication.k8s.io/v1
kind: TokenReview
spec:
  token: $(cat /opt/course/4/token)
  audiences: ["artifact-store"]
EOF
# authenticated: true, username system:serviceaccount:release:ci-publisher
kubectl -n release get secrets   # No resources found
```
@@traps
- Thiếu `--audience` thì token mang audience mặc định của API server và hệ thống nhận sẽ từ chối.
- Tạo Secret kiểu `kubernetes.io/service-account-token` cho ra token không hết hạn, trái yêu cầu của đề.

@@@ cks-ch-sa-05
comp: ch-sa
level: 3
minutes: 10
title: Dọn các ServiceAccount không còn Pod nào dùng
context: namespace `orders`, quyền quản trị cluster
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide, kuar-14
@@task
Namespace `orders` có nhiều ServiceAccount tồn đọng.

1. Tìm mọi ServiceAccount trong `orders` (trừ `default`) không được Pod nào sử dụng. Ghi tên chúng vào `/opt/course/5/unused.txt`, mỗi tên một dòng.
2. Xoá các ServiceAccount đó.
3. Xoá mọi RoleBinding và ClusterRoleBinding cấp quyền cho các ServiceAccount đã xoá.

Không đụng tới các ServiceAccount đang dùng và binding của chúng.
@@setup
```bash
kubectl create namespace orders
for sa in api worker migrator old-exporter; do
  kubectl -n orders create serviceaccount $sa
done
kubectl -n orders run api --image=nginx:1.27-alpine \
  --overrides='{"spec":{"serviceAccountName":"api"}}'
kubectl -n orders run worker --image=busybox:1.36 \
  --overrides='{"spec":{"serviceAccountName":"worker"}}' -- sleep 86400
kubectl -n orders create rolebinding api-view --clusterrole=view --serviceaccount=orders:api
kubectl -n orders create rolebinding migrator-edit --clusterrole=edit --serviceaccount=orders:migrator
kubectl create clusterrolebinding orders-exporter-view \
  --clusterrole=view --serviceaccount=orders:old-exporter
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Lấy danh sách ServiceAccount và danh sách đang được Pod dùng rồi so sánh.

```bash
kubectl -n orders get serviceaccounts
kubectl -n orders get pods -o custom-columns=POD:.metadata.name,SA:.spec.serviceAccountName
```

`api` và `worker` đang được dùng, còn lại `migrator` và `old-exporter`. Trước khi xoá, tìm binding trỏ tới chúng ở cả hai phạm vi.

```bash
kubectl get rolebindings,clusterrolebindings -A -o wide | grep -E 'orders/(migrator|old-exporter)'
kubectl -n orders get rolebindings -o wide
```

Trong danh sách RoleBinding của `orders`, `migrator-edit` trỏ tới `migrator`; ClusterRoleBinding `orders-exporter-view` trỏ tới `orders/old-exporter`.

```bash
printf 'migrator\nold-exporter\n' > /opt/course/5/unused.txt
kubectl -n orders delete rolebinding migrator-edit
kubectl delete clusterrolebinding orders-exporter-view
kubectl -n orders delete serviceaccount migrator old-exporter
```
@@check
```bash
cat /opt/course/5/unused.txt                  # migrator, old-exporter
kubectl -n orders get serviceaccounts         # default, api, worker
kubectl -n orders get rolebindings -o wide    # chỉ còn api-view
kubectl get clusterrolebinding orders-exporter-view   # NotFound
```
@@traps
- Xoá ServiceAccount không xoá binding: ai tạo lại ServiceAccount cùng tên sẽ nhận ngay quyền cũ.
- Chỉ xem RoleBinding trong `orders` sẽ bỏ sót ClusterRoleBinding cấp quyền toàn cluster cho `old-exporter`.

@@@ cks-ch-sa-06
comp: ch-sa
level: 2
minutes: 8
title: Bỏ token dài hạn và chỉ giữ token cho workload cần gọi API
context: namespace `telemetry`
docs: Managing Service Accounts | https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: cks-study-guide, k8sbook-08
@@task
Trong namespace `telemetry`, hai Deployment `collector` và `dashboard` cùng dùng ServiceAccount `reporter`. Chỉ `collector` cần gọi Kubernetes API.

1. Xoá Secret chứa token dài hạn của ServiceAccount `reporter`.
2. Cấu hình ServiceAccount `reporter` để mặc định không tự động gắn token.
3. Để Pod của `collector` vẫn được gắn token, bằng cấu hình trên Deployment đó.
4. Bảo đảm các Pod đang chạy của `dashboard` không còn token.
@@setup
```bash
kubectl create namespace telemetry
kubectl -n telemetry create serviceaccount reporter
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: Secret
metadata:
  name: reporter-static-token
  namespace: telemetry
  annotations:
    kubernetes.io/service-account.name: reporter
type: kubernetes.io/service-account-token
EOF
for d in collector dashboard; do
  kubectl -n telemetry create deployment $d --image=nginx:1.27-alpine
  kubectl -n telemetry set serviceaccount deployment/$d reporter
done
```
@@solution
Token dài hạn nằm trong Secret kiểu `kubernetes.io/service-account-token`.

```bash
kubectl -n telemetry get secrets --field-selector type=kubernetes.io/service-account-token
kubectl -n telemetry delete secret reporter-static-token
kubectl -n telemetry patch serviceaccount reporter \
  -p '{"automountServiceAccountToken": false}'
```

Giá trị khai ở Pod spec được ưu tiên hơn giá trị của ServiceAccount, nên bật lại cho riêng `collector`. Patch làm đổi template nên Pod được tạo lại.

```bash
kubectl -n telemetry patch deployment collector \
  -p '{"spec":{"template":{"spec":{"automountServiceAccountToken":true}}}}'
```

`dashboard` không đổi template, phải restart để Pod mới được tạo theo cấu hình của ServiceAccount.

```bash
kubectl -n telemetry rollout restart deployment dashboard
kubectl -n telemetry rollout status deployment collector
kubectl -n telemetry rollout status deployment dashboard
```
@@check
```bash
kubectl -n telemetry get secrets   # không còn reporter-static-token
kubectl -n telemetry exec deploy/collector -- ls /var/run/secrets/kubernetes.io/serviceaccount   # có tệp token
kubectl -n telemetry exec deploy/dashboard -- ls /var/run/secrets/kubernetes.io/serviceaccount   # No such file or directory
```
Nếu `exec` rơi vào Pod cũ đang `Terminating`, chờ vài giây rồi chạy lại.
@@traps
- Quên restart `dashboard` thì Pod cũ vẫn giữ volume token dù ServiceAccount đã tắt tự động gắn.
- Bật lại `automountServiceAccountToken` trên ServiceAccount để `collector` chạy được sẽ làm `dashboard` có token trở lại.
