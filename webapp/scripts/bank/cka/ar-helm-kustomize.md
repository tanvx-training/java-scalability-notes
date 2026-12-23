@@@ cka-ar-helm-kustomize-01
comp: ar-helm-kustomize
level: 1
minutes: 3
title: Dọn release Helm đang ở trạng thái lỗi
context: toàn cluster, máy có sẵn `helm`
docs: helm list | https://helm.sh/docs/helm/helm_list/
refs: ckabook-08
@@task
Trong cluster có nhiều release Helm nằm ở các namespace khác nhau. Một trong số đó đang ở trạng thái `failed`.

1. Tìm release đó và ghi vào tệp `/opt/course/21/failed.txt` một dòng theo dạng `<namespace>/<tên release>`.
2. Gỡ release đó khỏi cluster. Không động vào các release khác.
@@setup
```bash
sudo mkdir -p /opt/course/21 && sudo chown "$USER" /opt/course/21
helm create /opt/course/21/webapp
helm install billing /opt/course/21/webapp -n finance --create-namespace --set image.tag=1.27
helm install notify /opt/course/21/webapp -n messaging --create-namespace --set image.tag=1.27
helm install report /opt/course/21/webapp -n analytics --create-namespace \
  --set image.tag=0.0.0-missing --wait --timeout 30s || true
```
@@solution
`helm list` chỉ nhìn namespace hiện tại, nên phải thêm `-A`; cờ `--failed` lọc sẵn các release lỗi.

```bash
helm list -A --failed
```

Release cần tìm là `report` ở namespace `analytics`. Ghi ra tệp rồi gỡ, nhớ chỉ đúng namespace.

```bash
echo "analytics/report" > /opt/course/21/failed.txt
helm uninstall report -n analytics
```
@@check
```bash
cat /opt/course/21/failed.txt      # analytics/report
helm list -A --failed              # không còn release nào
helm list -A                       # vẫn còn billing (finance) và notify (messaging)
kubectl -n analytics get deploy    # không còn Deployment của release report
```
@@traps
- Chạy `helm list` không có `-A` chỉ thấy namespace hiện tại, dễ kết luận nhầm là không có release lỗi.
- `helm uninstall report` thiếu `-n analytics` sẽ báo không tìm thấy release.
- Xoá Deployment bằng `kubectl delete` không gỡ release: Helm vẫn giữ bản ghi và `helm list` vẫn hiện `failed`.

@@@ cka-ar-helm-kustomize-02
comp: ar-helm-kustomize
level: 1
minutes: 5
title: Cài release từ chart có sẵn với giá trị tuỳ chỉnh
context: namespace `retail`, chart tại `/opt/course/22/storefront`
docs: Using Helm | https://helm.sh/docs/intro/using_helm/
refs: ckabook-08
@@task
Chart của ứng dụng bán hàng nằm tại `/opt/course/22/storefront`.

Cài chart này thành release `shop` trong namespace `retail` (namespace chưa tồn tại), với các yêu cầu:

1. 3 replica.
2. Image `nginx:1.27-alpine`.
3. Service kiểu `NodePort`.

Các giá trị tuỳ chỉnh phải được đặt trong tệp `/opt/course/22/values.yaml` và dùng tệp đó khi cài.
@@setup
```bash
sudo mkdir -p /opt/course/22 && sudo chown "$USER" /opt/course/22
helm create /opt/course/22/storefront
```
@@solution
Xem tên khoá trong values mặc định trước, vì mỗi chart đặt tên một kiểu.

```bash
helm show values /opt/course/22/storefront
```

Chỉ ghi những khoá cần đổi, sau đó cài và cho Helm tạo namespace.

```bash
cat > /opt/course/22/values.yaml <<'EOF'
replicaCount: 3
image:
  repository: nginx
  tag: 1.27-alpine
service:
  type: NodePort
EOF

helm install shop /opt/course/22/storefront -n retail --create-namespace \
  -f /opt/course/22/values.yaml
```
@@check
```bash
helm list -n retail                    # shop, STATUS deployed
helm get values shop -n retail         # đúng 3 nhóm giá trị trong values.yaml
kubectl -n retail get deploy shop-storefront -o wide   # 3/3, image nginx:1.27-alpine
kubectl -n retail get svc shop-storefront              # TYPE NodePort
```
@@traps
- Thiếu `--create-namespace` thì `helm install` thất bại vì namespace `retail` chưa tồn tại.
- Gõ sai tên khoá (ví dụ `replicas` thay vì `replicaCount`) không gây lỗi: Helm lặng lẽ bỏ qua và chart vẫn dùng giá trị mặc định.

@@@ cka-ar-helm-kustomize-03
comp: ar-helm-kustomize
level: 2
minutes: 5
title: Tăng số replica của release mà giữ nguyên cấu hình đang dùng
context: namespace `inventory`, chart tại `/opt/course/23/api`
docs: helm upgrade | https://helm.sh/docs/helm/helm_upgrade/
refs: ckabook-08
@@task
Release `catalog` trong namespace `inventory` được cài từ chart `/opt/course/23/api` với một số giá trị tuỳ chỉnh mà không ai lưu lại thành tệp.

1. Nâng release lên 4 replica bằng Helm. Mọi giá trị tuỳ chỉnh khác đang có hiệu lực phải được giữ nguyên.
2. Sau khi nâng, ghi các giá trị do người dùng đặt của release, ở định dạng YAML, vào tệp `/opt/course/23/values-after.yaml`.
@@setup
```bash
sudo mkdir -p /opt/course/23 && sudo chown "$USER" /opt/course/23
helm create /opt/course/23/api
helm install catalog /opt/course/23/api -n inventory --create-namespace \
  --set replicaCount=2 --set image.tag=1.27 --set service.type=NodePort
```
@@solution
Xem release đang mang giá trị gì trước khi sửa, để còn đối chiếu sau.

```bash
helm get values catalog -n inventory
```

Khi `helm upgrade` có `--set`, mặc định Helm không mang theo giá trị của lần cài trước. Thêm `--reuse-values` để giữ chúng và chỉ ghi đè `replicaCount`.

```bash
helm upgrade catalog /opt/course/23/api -n inventory \
  --reuse-values --set replicaCount=4

helm get values catalog -n inventory -o yaml > /opt/course/23/values-after.yaml
```
@@check
```bash
cat /opt/course/23/values-after.yaml   # replicaCount: 4, image.tag: 1.27, service.type: NodePort
kubectl -n inventory get deploy catalog-api -o wide   # 4/4, image nginx:1.27
kubectl -n inventory get svc catalog-api              # vẫn là NodePort
helm history catalog -n inventory                     # revision 2 ở trạng thái deployed
```
@@traps
- Chỉ chạy `--set replicaCount=4` mà không có `--reuse-values` khiến image quay về tag mặc định của chart và Service trở lại `ClusterIP`.
- `kubectl scale` đổi được số Pod nhưng release không biết; lần `helm upgrade` sau sẽ đưa replica về giá trị cũ.

@@@ cka-ar-helm-kustomize-04
comp: ar-helm-kustomize
level: 2
minutes: 7
title: Bản nâng cấp mới của release checkout không chạy được
context: namespace `payments`
docs: helm rollback | https://helm.sh/docs/helm/helm_rollback/
refs: ckabook-08
@@task
Sau lần nâng cấp gần nhất của release `checkout` trong namespace `payments`, Pod mới không khởi động được, dù Helm vẫn báo release đã `deployed`.

1. Dùng Helm đưa release về revision gần nhất chạy được.
2. Ghi số của revision mà bạn quay về vào tệp `/opt/course/24/revision.txt` (chỉ con số).
@@setup
```bash
sudo mkdir -p /opt/course/24 && sudo chown "$USER" /opt/course/24
helm create /opt/course/24/gateway
helm install checkout /opt/course/24/gateway -n payments --create-namespace \
  --set replicaCount=2 --set image.tag=1.27
helm upgrade checkout /opt/course/24/gateway -n payments --reuse-values \
  --set image.tag=1.27-alpine
helm upgrade checkout /opt/course/24/gateway -n payments --reuse-values \
  --set image.tag=1.27-alpin
```
@@solution
Xác nhận triệu chứng ở Pod, rồi xem lịch sử release và giá trị của từng revision để biết revision nào còn tốt.

```bash
kubectl -n payments get pods
helm history checkout -n payments
helm get values checkout -n payments --revision 3
helm get values checkout -n payments --revision 2
```

Revision 3 dùng tag `1.27-alpin` không tồn tại nên Pod bị `ImagePullBackOff`. Revision 2 dùng `1.27-alpine`, là bản gần nhất chạy được.

```bash
helm rollback checkout 2 -n payments
echo 2 > /opt/course/24/revision.txt
```
@@check
```bash
helm history checkout -n payments       # revision 4, mô tả "Rollback to 2"
kubectl -n payments rollout status deploy/checkout-gateway
kubectl -n payments get deploy checkout-gateway -o wide   # 2/2, image nginx:1.27-alpine
cat /opt/course/24/revision.txt         # 2
```
@@traps
- Quay về revision 1 cũng chạy được nhưng không phải bản tốt gần nhất, nên mất thay đổi của revision 2 và bị chấm sai.
- `kubectl rollout undo` chỉ sửa Deployment; Helm vẫn giữ giá trị lỗi và có thể đưa nó trở lại ở lần upgrade sau.
- Rollback tạo một revision mới chứ không xoá lịch sử: thấy revision 4 sau khi quay về là đúng.

@@@ cka-ar-helm-kustomize-05
comp: ar-helm-kustomize
level: 2
minutes: 7
title: Render và cài Argo CD khi CRD đã được quản lý riêng
context: namespace `argocd`, máy có mạng ra ngoài
docs: helm template | https://helm.sh/docs/helm/helm_template/
docs: helm repo add | https://helm.sh/docs/helm/helm_repo_add/
refs: ckabook-08
@@task
CRD của Argo CD đã được đội platform cài và quản lý riêng trong cluster.

1. Thêm repository Helm `https://argoproj.github.io/argo-helm` với tên `argo`.
2. Render chart `argo/argo-cd` phiên bản `7.7.3` cho release `argocd` trong namespace `argocd` vào tệp `/opt/course/25/argocd.yaml`. Kết quả không được chứa CRD nào.
3. Cài release `argocd` vào namespace `argocd` với đúng phiên bản chart và cấu hình đó.
@@setup
```bash
sudo mkdir -p /opt/course/25 && sudo chown "$USER" /opt/course/25
kubectl create namespace argocd
kubectl apply --server-side -k "https://github.com/argoproj/argo-cd/manifests/crds?ref=v2.13.0"
```
@@solution
Thêm repo, rồi tìm trong values khoá điều khiển việc cài CRD của chart này.

```bash
helm repo add argo https://argoproj.github.io/argo-helm
helm repo update
helm show values argo/argo-cd --version 7.7.3 | grep -A6 '^crds:'
```

Chart dùng `crds.install`. Truyền cùng phiên bản và cùng giá trị cho cả `helm template` lẫn `helm install`.

```bash
helm template argocd argo/argo-cd --version 7.7.3 -n argocd \
  --set crds.install=false > /opt/course/25/argocd.yaml

helm install argocd argo/argo-cd --version 7.7.3 -n argocd \
  --set crds.install=false
```
@@check
```bash
grep -c '^kind: CustomResourceDefinition' /opt/course/25/argocd.yaml   # 0
helm list -n argocd                  # argocd, chart argo-cd-7.7.3, deployed
helm get values argocd -n argocd     # crds.install: false
kubectl -n argocd get pods
```
@@traps
- Quên `--version` thì Helm lấy chart mới nhất, sai phiên bản đề yêu cầu.
- `--skip-crds` chỉ bỏ qua thư mục `crds/` của chart; chart này sinh CRD từ template nên phải đặt `crds.install=false`.
- Thiếu `-n argocd` khi `helm template` làm các trường namespace trong manifest mang namespace hiện tại.

@@@ cka-ar-helm-kustomize-06
comp: ar-helm-kustomize
level: 2
minutes: 8
title: Tạo overlay production cho ứng dụng đặt hàng bằng Kustomize
context: namespace `orders-prod`, base tại `/opt/course/26/base`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08
@@task
Base Kustomize của ứng dụng đặt hàng nằm tại `/opt/course/26/base`. Không sửa gì trong base.

Tạo overlay tại `/opt/course/26/overlays/prod` sao cho:

1. Mọi tài nguyên nằm trong namespace `orders-prod` (đã có sẵn).
2. Tên tài nguyên có tiền tố `prod-`.
3. Deployment `orders` chạy 3 replica với image `nginx:1.27-alpine`.
4. Tài nguyên và Pod template có nhãn `env=prod`; không thêm nhãn này vào selector.

Áp dụng overlay vào cluster.
@@setup
```bash
sudo mkdir -p /opt/course/26 && sudo chown "$USER" /opt/course/26
kubectl create namespace orders-prod
mkdir -p /opt/course/26/base
kubectl create deployment orders --image=nginx:1.27 --dry-run=client -o yaml \
  > /opt/course/26/base/deployment.yaml
kubectl create service clusterip orders --tcp=80:80 --dry-run=client -o yaml \
  > /opt/course/26/base/service.yaml
cat > /opt/course/26/base/kustomization.yaml <<'EOF'
resources:
  - deployment.yaml
  - service.yaml
EOF
```
@@solution
Overlay chỉ cần một tệp `kustomization.yaml` dùng các transformer có sẵn, không phải viết patch. `replicas` và `images` tham chiếu tên gốc, trước khi thêm tiền tố.

```bash
mkdir -p /opt/course/26/overlays/prod
cat > /opt/course/26/overlays/prod/kustomization.yaml <<'EOF'
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - ../../base
namespace: orders-prod
namePrefix: prod-
replicas:
  - name: orders
    count: 3
images:
  - name: nginx
    newTag: 1.27-alpine
labels:
  - pairs:
      env: prod
    includeTemplates: true
EOF
```

Render để soát trước, rồi áp dụng bằng `-k`.

```bash
kubectl kustomize /opt/course/26/overlays/prod
kubectl apply -k /opt/course/26/overlays/prod
```
@@check
```bash
kubectl -n orders-prod get deploy prod-orders -o wide --show-labels   # 3/3, nginx:1.27-alpine, env=prod
kubectl -n orders-prod get svc prod-orders --show-labels              # có env=prod
kubectl -n orders-prod get pods -l env=prod                           # 3 Pod
kubectl -n orders-prod get deploy prod-orders -o jsonpath='{.spec.selector.matchLabels}'   # chỉ có app=orders
```
@@traps
- Ghi `prod-orders` trong mục `replicas` thì không khớp tài nguyên nào trong base và lệnh build báo lỗi.
- `commonLabels` (đã lỗi thời) thêm nhãn cả vào selector, trái yêu cầu; selector của Deployment cũng không sửa được sau khi tạo.
- Dùng `kubectl apply -f` trên thư mục overlay sẽ không chạy Kustomize; phải dùng `-k`.

@@@ cka-ar-helm-kustomize-07
comp: ar-helm-kustomize
level: 3
minutes: 10
title: Cài agent thu log trên mọi node bằng overlay Kustomize
context: toàn cluster, base tại `/opt/course/27/base`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
docs: Taints and Tolerations | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
refs: ckabook-08, ckabook-14
@@task
Base tại `/opt/course/27/base` định nghĩa DaemonSet `log-agent` và ConfigMap sinh tự động `agent-config`. Không sửa base.

Tạo overlay tại `/opt/course/27/overlays/cluster` rồi áp dụng, sao cho:

1. Overlay tự tạo namespace `node-observability` và đặt mọi tài nguyên vào đó.
2. Trong `agent-config`, `LOG_LEVEL` là `warn`; các khoá khác giữ nguyên. ConfigMap vẫn do Kustomize sinh ra.
3. Container `agent` có request `cpu: 50m`, `memory: 64Mi`.
4. Pod chạy được cả trên node control plane có taint `node-role.kubernetes.io/control-plane:NoSchedule`.
@@setup
```bash
sudo mkdir -p /opt/course/27 && sudo chown "$USER" /opt/course/27
mkdir -p /opt/course/27/base
cat > /opt/course/27/base/daemonset.yaml <<'EOF'
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-agent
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
          command: ["sh", "-c", "while true; do echo level=$LOG_LEVEL format=$LOG_FORMAT; sleep 30; done"]
          envFrom:
            - configMapRef:
                name: agent-config
EOF
cat > /opt/course/27/base/kustomization.yaml <<'EOF'
resources:
  - daemonset.yaml
configMapGenerator:
  - name: agent-config
    literals:
      - LOG_LEVEL=info
      - LOG_FORMAT=json
EOF
```
@@solution
Cần ba tệp: Namespace, patch cho DaemonSet và `kustomization.yaml`. Để đổi một khoá của ConfigMap sinh tự động, khai báo generator cùng tên với `behavior: merge`.

```bash
mkdir -p /opt/course/27/overlays/cluster
cd /opt/course/27/overlays/cluster
kubectl create namespace node-observability --dry-run=client -o yaml > namespace.yaml

cat > patch.yaml <<'EOF'
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-agent
spec:
  template:
    spec:
      tolerations:
        - key: node-role.kubernetes.io/control-plane
          operator: Exists
          effect: NoSchedule
      containers:
        - name: agent
          resources:
            requests:
              cpu: 50m
              memory: 64Mi
EOF

cat > kustomization.yaml <<'EOF'
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: node-observability
resources:
  - namespace.yaml
  - ../../base
patches:
  - path: patch.yaml
configMapGenerator:
  - name: agent-config
    behavior: merge
    literals:
      - LOG_LEVEL=warn
EOF
```

Render để kiểm tên ConfigMap có hậu tố hash và `envFrom` đã trỏ theo, rồi áp dụng.

```bash
kubectl kustomize .
kubectl apply -k .
```
@@check
```bash
kubectl -n node-observability rollout status ds/log-agent
kubectl get nodes
kubectl -n node-observability get pods -o wide        # mỗi node một Pod, kể cả control plane
kubectl -n node-observability logs ds/log-agent       # level=warn format=json
kubectl -n node-observability get ds log-agent -o jsonpath='{.spec.template.spec.containers[0].resources.requests}'   # cpu 50m, memory 64Mi
```
@@traps
- Thiếu `behavior: merge` thì build lỗi vì trùng ConfigMap; dùng `replace` lại làm mất khoá `LOG_FORMAT`.
- Trong patch, `name` của container phải đúng là `agent`; sai tên thì Kustomize thêm một container mới không có image và API server từ chối.
- Tự viết ConfigMap tên `agent-config` bằng tay sẽ không được gắn hậu tố hash và trái yêu cầu để Kustomize sinh ra.
