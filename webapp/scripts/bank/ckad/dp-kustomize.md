@@@ ckad-dp-kustomize-01
comp: dp-kustomize
level: 1
minutes: 4
title: Viết kustomization gom hai manifest vào một namespace
context: namespace `inventory`, thư mục `/opt/course/21`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08
@@task
Thư mục `/opt/course/21` có sẵn `deployment.yaml` và `service.yaml`, cả hai không khai báo namespace.

1. Tạo tệp `/opt/course/21/kustomization.yaml` gom hai manifest đó.
2. Qua Kustomize, đặt mọi tài nguyên vào namespace `inventory` và thêm label `team: warehouse` vào metadata của chúng (không thay đổi selector).
3. Áp dụng vào cluster. Namespace `inventory` đã tồn tại. Không sửa hai manifest gốc.
@@setup
```bash
sudo mkdir -p /opt/course/21 && sudo chown "$USER" /opt/course/21
kubectl create namespace inventory
kubectl create deployment stock-api --image=nginx:1.27 --dry-run=client -o yaml > /opt/course/21/deployment.yaml
kubectl create service clusterip stock-api --tcp=80:80 --dry-run=client -o yaml > /opt/course/21/service.yaml
```
@@solution
`resources` liệt kê manifest, `namespace` và `labels` là transformer áp lên tất cả. Với `labels`, `includeSelectors` mặc định là `false` nên selector không bị đụng tới.

```yaml
# /opt/course/21/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
  - service.yaml
namespace: inventory
labels:
  - pairs:
      team: warehouse
```

Xem kết quả render rồi áp dụng bằng `-k` trỏ vào thư mục.

```bash
kubectl kustomize /opt/course/21
kubectl apply -k /opt/course/21
```
@@check
```bash
kubectl -n inventory get deploy,svc -l team=warehouse   # thấy deployment và service stock-api
kubectl -n inventory get svc stock-api -o jsonpath='{.spec.selector}'   # chỉ có app: stock-api
```
@@traps
- `kubectl apply -f /opt/course/21` không đi qua Kustomize: bỏ qua namespace và label, còn tệp `kustomization.yaml` thì báo lỗi.
- Dùng `commonLabels` (đã lỗi thời) sẽ chèn label cả vào selector, trái yêu cầu; selector của Deployment lại không sửa được sau khi tạo.
@@@ ckad-dp-kustomize-02
comp: dp-kustomize
level: 1
minutes: 4
title: Đổi tag image và số replica chỉ bằng kustomization
context: namespace `checkout`, thư mục `/opt/course/22`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08
@@task
Ứng dụng trong namespace `checkout` được triển khai từ thư mục Kustomize `/opt/course/22`.

Sửa **chỉ** tệp `kustomization.yaml` để:

- image `nginx` dùng tag `1.27-alpine`;
- Deployment `pay-page` chạy `4` replica.

Áp dụng lại vào cluster. Không sửa `deployment.yaml` và không dùng `kubectl scale` hay `kubectl set image`.
@@setup
```bash
sudo mkdir -p /opt/course/22 && sudo chown "$USER" /opt/course/22
kubectl create namespace checkout
kubectl create deployment pay-page --image=nginx:1.27 --replicas=2 --dry-run=client -o yaml > /opt/course/22/deployment.yaml
cat > /opt/course/22/kustomization.yaml <<'EOF'
namespace: checkout
resources:
  - deployment.yaml
EOF
kubectl apply -k /opt/course/22
```
@@solution
Hai transformer `images` và `replicas` đổi được hai thứ này mà không cần viết patch. `name` của `images` là tên image không kèm tag.

```yaml
# /opt/course/22/kustomization.yaml
namespace: checkout
resources:
  - deployment.yaml
images:
  - name: nginx
    newTag: 1.27-alpine
replicas:
  - name: pay-page
    count: 4
```

```bash
kubectl apply -k /opt/course/22
```
@@check
```bash
kubectl -n checkout get deploy pay-page -o jsonpath='{.spec.replicas} {.spec.template.spec.containers[0].image}'   # 4 nginx:1.27-alpine
kubectl -n checkout rollout status deploy/pay-page
grep image: /opt/course/22/deployment.yaml   # vẫn là nginx:1.27
```
@@traps
- Ghi `name: nginx:1.27` trong `images` thì không khớp image nào, `apply` vẫn chạy mà tag không đổi.
- `name` trong `images` là tên image, không phải tên container hay tên Deployment.
@@@ ckad-dp-kustomize-03
comp: dp-kustomize
level: 1
minutes: 3
title: Render một overlay ra tệp mà không triển khai
context: thư mục `/opt/course/23`, namespace `catalog-qa`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08
@@task
Người duyệt muốn xem manifest cuối cùng của overlay `/opt/course/23/overlays/qa` trước khi cho triển khai.

1. Ghi toàn bộ manifest mà overlay sinh ra vào `/opt/course/23/qa.yaml`.
2. Ghi tên đầy đủ của Deployment sau khi render vào `/opt/course/23/name.txt`.

Không tạo tài nguyên nào trên cluster.
@@setup
```bash
sudo mkdir -p /opt/course/23 && sudo chown "$USER" /opt/course/23
mkdir -p /opt/course/23/base /opt/course/23/overlays/qa
kubectl create deployment catalog --image=nginx:1.27 --dry-run=client -o yaml > /opt/course/23/base/deployment.yaml
cat > /opt/course/23/base/kustomization.yaml <<'EOF'
resources:
  - deployment.yaml
EOF
cat > /opt/course/23/overlays/qa/kustomization.yaml <<'EOF'
resources:
  - ../../base
namespace: catalog-qa
namePrefix: qa-
nameSuffix: -v2
EOF
```
@@solution
`kubectl kustomize` chỉ render ra stdout, không gửi gì lên API server.

```bash
kubectl kustomize /opt/course/23/overlays/qa > /opt/course/23/qa.yaml
cat /opt/course/23/qa.yaml
```

`namePrefix` và `nameSuffix` cùng áp lên tên gốc `catalog`.

```bash
echo qa-catalog-v2 > /opt/course/23/name.txt
```
@@check
```bash
grep -E 'name: qa-catalog-v2|namespace: catalog-qa' /opt/course/23/qa.yaml   # có cả hai dòng
cat /opt/course/23/name.txt                                                  # qa-catalog-v2
kubectl get deploy -A | grep qa-catalog                                      # không có kết quả
```
@@traps
- Chạy `kubectl apply -k` để "xem thử" là đã triển khai thật, trái yêu cầu không tạo tài nguyên.
- Trỏ vào thư mục `base` sẽ ra manifest thiếu namespace, tiền tố và hậu tố.
@@@ ckad-dp-kustomize-04
comp: dp-kustomize
level: 2
minutes: 6
title: Sinh ConfigMap từ kustomization và nạp vào Deployment
context: namespace `greet`, thư mục `/opt/course/24`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08, ckadbook-19
@@task
Thư mục `/opt/course/24` có `deployment.yaml` (Deployment `greeter`, container `greeter`), `app.properties` và `kustomization.yaml`.

1. Dùng `configMapGenerator` tạo ConfigMap tên gốc `greeter-config` gồm: khoá `app.properties` lấy từ tệp cùng tên, và khoá `LOG_LEVEL` có giá trị `debug`.
2. Container `greeter` nhận biến môi trường `LOG_LEVEL` từ ConfigMap đó và mount khoá `app.properties` thành tệp `/etc/greeter/app.properties`.
3. Giữ hậu tố băm trong tên ConfigMap, rồi áp dụng vào namespace `greet`.
@@setup
```bash
sudo mkdir -p /opt/course/24 && sudo chown "$USER" /opt/course/24
kubectl create namespace greet
printf 'greeting=xin-chao\n' > /opt/course/24/app.properties
kubectl create deployment greeter --image=busybox:1.36 --dry-run=client -o yaml -- sleep 3600 > /opt/course/24/deployment.yaml
sed 's/name: busybox/name: greeter/' /opt/course/24/deployment.yaml > /opt/course/24/d.tmp && mv /opt/course/24/d.tmp /opt/course/24/deployment.yaml
cat > /opt/course/24/kustomization.yaml <<'EOF'
namespace: greet
resources:
  - deployment.yaml
EOF
```
@@solution
Trong manifest chỉ cần tham chiếu tên gốc `greeter-config`; Kustomize tự đổi mọi tham chiếu sang tên có hậu tố băm.

Thêm vào `kustomization.yaml`:

```yaml
namespace: greet
resources:
  - deployment.yaml
configMapGenerator:
  - name: greeter-config
    files:
      - app.properties
    literals:
      - LOG_LEVEL=debug
```

Trong `deployment.yaml`, thêm `env`, `volumeMounts` cho container và `volumes` cho Pod. Phần `spec.template.spec` sau khi sửa:

```yaml
# spec.template.spec
containers:
  - name: greeter
    image: busybox:1.36
    command: ["sleep", "3600"]
    env:
      - name: LOG_LEVEL
        valueFrom:
          configMapKeyRef:
            name: greeter-config
            key: LOG_LEVEL
    volumeMounts:
      - name: config
        mountPath: /etc/greeter
volumes:
  - name: config
    configMap:
      name: greeter-config
      items:
        - key: app.properties
          path: app.properties
```

```bash
kubectl apply -k /opt/course/24
```
@@check
```bash
kubectl -n greet get configmap                                   # greeter-config-<mã băm>
kubectl -n greet exec deploy/greeter -- sh -c 'echo $LOG_LEVEL'  # debug
kubectl -n greet exec deploy/greeter -- cat /etc/greeter/app.properties   # greeting=xin-chao
```
@@traps
- Tự tạo ConfigMap bằng `kubectl create configmap` thì không đi qua `configMapGenerator` và không có hậu tố băm.
- Kustomize chỉ viết lại tên tham chiếu cho tài nguyên nằm trong cùng bản build; `kubectl apply -f deployment.yaml` sẽ trỏ tới ConfigMap không tồn tại.
@@@ ckad-dp-kustomize-05
comp: dp-kustomize
level: 2
minutes: 7
title: Tạo overlay production với patch tài nguyên và replica
context: namespace `orders-prod`, thư mục `/opt/course/25`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08
@@task
Base ở `/opt/course/25/base` định nghĩa Deployment `order-worker` (container `nginx`). Hãy tạo overlay `/opt/course/25/overlays/prod`, **không sửa base**:

- namespace `orders-prod` (đã tồn tại);
- `3` replica;
- container `nginx` có requests `cpu: 100m`, `memory: 128Mi` và limits `memory: 256Mi`, khai báo bằng một patch trong tệp `resources-patch.yaml`.

Áp dụng overlay vào cluster.
@@setup
```bash
sudo mkdir -p /opt/course/25 && sudo chown "$USER" /opt/course/25
mkdir -p /opt/course/25/base
kubectl create namespace orders-prod
kubectl create deployment order-worker --image=nginx:1.27 --dry-run=client -o yaml > /opt/course/25/base/deployment.yaml
cat > /opt/course/25/base/kustomization.yaml <<'EOF'
resources:
  - deployment.yaml
EOF
```
@@solution
Strategic merge patch chỉ cần đủ thông tin định danh (`apiVersion`, `kind`, `metadata.name`, tên container) và phần muốn thêm.

```bash
mkdir -p /opt/course/25/overlays/prod
```

```yaml
# /opt/course/25/overlays/prod/resources-patch.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-worker
spec:
  template:
    spec:
      containers:
        - name: nginx
          resources:
            requests:
              cpu: 100m
              memory: 128Mi
            limits:
              memory: 256Mi
```

```yaml
# /opt/course/25/overlays/prod/kustomization.yaml
resources:
  - ../../base
namespace: orders-prod
replicas:
  - name: order-worker
    count: 3
patches:
  - path: resources-patch.yaml
```

```bash
kubectl apply -k /opt/course/25/overlays/prod
```
@@check
```bash
kubectl -n orders-prod get deploy order-worker   # READY 3/3
kubectl -n orders-prod get deploy order-worker -o jsonpath='{.spec.template.spec.containers[0].resources}'
# requests cpu 100m, memory 128Mi; limits memory 256Mi
grep 'resources:' /opt/course/25/base/deployment.yaml   # vẫn là resources: {}
```
@@traps
- Tên container trong patch khác `nginx` thì patch thêm một container mới không có image, `apply` bị từ chối.
- Đường dẫn tới base tính từ thư mục overlay: ở đây là `../../base`, viết `../base` sẽ lỗi không tìm thấy.
@@@ ckad-dp-kustomize-06
comp: dp-kustomize
level: 2
minutes: 7
title: Sửa cổng và thêm biến môi trường bằng patch JSON
context: namespace `gateway-stg`, thư mục `/opt/course/26`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08
@@task
Thư mục `/opt/course/26` chứa Deployment `edge-proxy` và Service `edge-proxy`, đã được triển khai vào `gateway-stg` bằng Kustomize.

Thêm vào `kustomization.yaml` các patch dạng **JSON 6902** (danh sách `op`), không sửa hai manifest gốc:

1. Service `edge-proxy`: đổi `port` của cổng đầu tiên từ `80` thành `8080`, giữ `targetPort` là `80`.
2. Deployment `edge-proxy`: thêm cho container đầu tiên biến môi trường `STAGE=staging` (container hiện chưa có trường `env`).

Áp dụng lại.
@@setup
```bash
sudo mkdir -p /opt/course/26 && sudo chown "$USER" /opt/course/26
kubectl create namespace gateway-stg
kubectl create deployment edge-proxy --image=nginx:1.27 --dry-run=client -o yaml > /opt/course/26/deployment.yaml
kubectl create service clusterip edge-proxy --tcp=80:80 --dry-run=client -o yaml > /opt/course/26/service.yaml
cat > /opt/course/26/kustomization.yaml <<'EOF'
namespace: gateway-stg
resources:
  - deployment.yaml
  - service.yaml
EOF
kubectl apply -k /opt/course/26
```
@@solution
Patch JSON 6902 cần `target` để chỉ rõ tài nguyên. Vì container chưa có `env`, phải `add` cả mảng tại đường dẫn `.../env`, không thể thêm vào `env/-`.

```yaml
# /opt/course/26/kustomization.yaml
namespace: gateway-stg
resources:
  - deployment.yaml
  - service.yaml
patches:
  - target:
      kind: Service
      name: edge-proxy
    patch: |-
      - op: replace
        path: /spec/ports/0/port
        value: 8080
  - target:
      kind: Deployment
      name: edge-proxy
    patch: |-
      - op: add
        path: /spec/template/spec/containers/0/env
        value:
          - name: STAGE
            value: staging
```

```bash
kubectl kustomize /opt/course/26
kubectl apply -k /opt/course/26
```
@@check
```bash
kubectl -n gateway-stg get svc edge-proxy -o jsonpath='{.spec.ports[*].port} {.spec.ports[*].targetPort}'   # 8080 80
kubectl -n gateway-stg rollout status deploy/edge-proxy
kubectl -n gateway-stg exec deploy/edge-proxy -- printenv STAGE   # staging
```
@@traps
- `add` vào `/spec/template/spec/containers/0/env/-` khi mảng `env` chưa tồn tại làm bản build lỗi.
- Thiếu `target` thì Kustomize không biết áp danh sách `op` vào tài nguyên nào và báo lỗi.
- Đổi luôn `targetPort` thành `8080` thì Service chuyển tiếp tới cổng mà nginx không lắng nghe, kết nối qua Service bị từ chối.
@@@ ckad-dp-kustomize-07
comp: dp-kustomize
level: 3
minutes: 9
title: Overlay không áp dụng được, tìm và sửa các lỗi
context: namespace `support-uat`, thư mục `/opt/course/27`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08, ckadbook-15
@@task
Lệnh `kubectl apply -k /opt/course/27/overlays/uat` đang báo lỗi. Sửa các tệp trong **overlay** (base là đúng, không được sửa) để:

- Deployment `helpdesk` chạy trong namespace `support-uat` (đã tồn tại);
- có `2` replica và annotation `owner: support` trên Deployment;
- container dùng image `nginx:1.27-alpine`.

Sau đó áp dụng thành công.
@@setup
```bash
sudo mkdir -p /opt/course/27 && sudo chown "$USER" /opt/course/27
mkdir -p /opt/course/27/base /opt/course/27/overlays/uat
kubectl create namespace support-uat
kubectl create deployment helpdesk --image=nginx:1.27 --dry-run=client -o yaml > /opt/course/27/base/deployment.yaml
cat > /opt/course/27/base/kustomization.yaml <<'EOF'
resources:
  - deployment.yaml
EOF
cat > /opt/course/27/overlays/uat/kustomization.yaml <<'EOF'
resources:
  - ../base
namespace: support-uat
commonAnnotations:
  owner: support
images:
  - name: nginx
    newTag: 1.27-alpine
patches:
  - path: replicas.yaml
EOF
cat > /opt/course/27/overlays/uat/replicas.yaml <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: help-desk
spec:
  replicas: 2
EOF
```
@@solution
Render trước để đọc lỗi mà chưa đụng cluster, sửa từng lỗi rồi render lại.

```bash
kubectl kustomize /opt/course/27/overlays/uat
```

Lỗi thứ nhất là đường dẫn: từ `overlays/uat` phải đi lên hai cấp mới tới `base`. Lỗi thứ hai xuất hiện sau đó: patch nhắm Deployment `help-desk`, trong khi base đặt tên `helpdesk`.

```bash
cd /opt/course/27/overlays/uat
vim kustomization.yaml   # ../base thành ../../base
vim replicas.yaml        # name: help-desk thành name: helpdesk
kubectl kustomize .
kubectl apply -k .
```

Tệp `kustomization.yaml` sau khi sửa:

```yaml
resources:
  - ../../base
namespace: support-uat
commonAnnotations:
  owner: support
images:
  - name: nginx
    newTag: 1.27-alpine
patches:
  - path: replicas.yaml
```
@@check
```bash
kubectl -n support-uat get deploy helpdesk   # READY 2/2
kubectl -n support-uat get deploy helpdesk -o jsonpath='{.metadata.annotations.owner} {.spec.template.spec.containers[0].image}'   # support nginx:1.27-alpine
```
@@traps
- Lỗi hiện lần lượt: sửa xong đường dẫn mới thấy lỗi tên trong patch, nên phải render lại sau mỗi lần sửa.
- Đổi tên trong base cho khớp patch là sửa base, trái yêu cầu.
- Thêm một manifest Deployment `help-desk` vào `resources` để patch có chỗ bám thì build qua nhưng sinh ra Deployment thừa, `helpdesk` vẫn không có 2 replica.
@@@ ckad-dp-kustomize-08
comp: dp-kustomize
level: 3
minutes: 10
title: Hai overlay dev và prod dùng chung base với cấu hình riêng
context: namespace `quote-dev` và `quote-prod`, thư mục `/opt/course/28`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
refs: ckabook-08, ckadbook-19
@@task
Base `/opt/course/28/base` có Deployment `quote` nạp toàn bộ biến môi trường từ ConfigMap `quote-env`, được sinh bởi `configMapGenerator` với `MODE=base` và `CURRENCY=VND`.

Tạo hai overlay `/opt/course/28/overlays/dev` và `/opt/course/28/overlays/prod`, không sửa base:

| | dev | prod |
|---|---|---|
| namespace | `quote-dev` | `quote-prod` |
| `MODE` | `dev` | `prod` |
| replica | `1` | `3` |

Cả hai giữ nguyên `CURRENCY=VND`. Áp dụng cả hai (hai namespace đã tồn tại).
@@setup
```bash
sudo mkdir -p /opt/course/28 && sudo chown "$USER" /opt/course/28
mkdir -p /opt/course/28/base
kubectl create namespace quote-dev
kubectl create namespace quote-prod
cat > /opt/course/28/base/deployment.yaml <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: quote
spec:
  replicas: 1
  selector:
    matchLabels:
      app: quote
  template:
    metadata:
      labels:
        app: quote
    spec:
      containers:
        - name: quote
          image: busybox:1.36
          command: ["sleep", "3600"]
          envFrom:
            - configMapRef:
                name: quote-env
EOF
cat > /opt/course/28/base/kustomization.yaml <<'EOF'
resources:
  - deployment.yaml
configMapGenerator:
  - name: quote-env
    literals:
      - MODE=base
      - CURRENCY=VND
EOF
```
@@solution
`behavior: merge` trong `configMapGenerator` của overlay gộp vào ConfigMap của base: chỉ cần khai khoá muốn đổi.

```bash
mkdir -p /opt/course/28/overlays/dev /opt/course/28/overlays/prod
```

```yaml
# /opt/course/28/overlays/dev/kustomization.yaml
resources:
  - ../../base
namespace: quote-dev
configMapGenerator:
  - name: quote-env
    behavior: merge
    literals:
      - MODE=dev
```

```yaml
# /opt/course/28/overlays/prod/kustomization.yaml
resources:
  - ../../base
namespace: quote-prod
replicas:
  - name: quote
    count: 3
configMapGenerator:
  - name: quote-env
    behavior: merge
    literals:
      - MODE=prod
```

Dev đã có 1 replica từ base nên không cần khai lại.

```bash
kubectl apply -k /opt/course/28/overlays/dev
kubectl apply -k /opt/course/28/overlays/prod
```
@@check
```bash
kubectl -n quote-dev exec deploy/quote -- printenv MODE CURRENCY    # dev, VND
kubectl -n quote-prod exec deploy/quote -- printenv MODE CURRENCY   # prod, VND
kubectl -n quote-dev get deploy quote    # READY 1/1
kubectl -n quote-prod get deploy quote   # READY 3/3
```
@@traps
- Bỏ `behavior: merge` thì build báo lỗi vì ConfigMap `quote-env` đã tồn tại ở base.
- `behavior: replace` thay toàn bộ dữ liệu nên mất `CURRENCY`.
@@@ ckad-dp-kustomize-09
comp: dp-kustomize
level: 3
minutes: 8
title: Kustomize overlay cho môi trường prod
context: thư mục làm việc hiện tại, namespace `mars`
docs: Declarative Management Using Kustomize | https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
@@task
Xây dựng cấu trúc Kustomize gồm `base` và overlay `prod` cho ứng dụng `myapp`, rồi apply overlay vào namespace `mars` (tạo nếu chưa có). Overlay phải đổi tên (prefix), số replica, image tag và namespace mà KHÔNG sửa file nào trong `base`.

1. Tạo thư mục `base/` chứa: `deployment.yaml` (Deployment `myapp`, image `nginx:1.26-alpine`, 1 replica, label `app=myapp`), `service.yaml` (Service `myapp`, port 80, selector `app=myapp`) và `kustomization.yaml` liệt kê 2 resource đó.
2. Tạo `overlays/prod/kustomization.yaml` tham chiếu `base`: đặt `namespace: mars`, `namePrefix: prod-`, tăng replicas của `myapp` lên `3`, đổi image tag sang `1.27-alpine`.
3. Render xem trước bằng `kubectl kustomize`, tạo namespace `mars`, rồi apply overlay bằng `kubectl apply -k`.
4. Xác nhận trong `mars` có Deployment `prod-myapp` với 3 replicas chạy image `nginx:1.27-alpine` và Service `prod-myapp`.
@@hints
- Các field cần trong overlay: `resources: [../../base]`, `namespace`, `namePrefix`, `replicas`, `images`.
- `kubectl kustomize overlays/prod` để render xem trước, `kubectl apply -k overlays/prod` để apply.
- Generate YAML cho base bằng `kubectl create deploy ... --dry-run=client -o yaml` và `kubectl create svc clusterip ... --dry-run=client -o yaml` cho nhanh.
@@solution
Tạo cấu trúc thư mục và generate YAML base:

```bash
mkdir -p kustom/base kustom/overlays/prod
cd kustom
kubectl create deploy myapp --image=nginx:1.26-alpine --dry-run=client -o yaml > base/deployment.yaml
kubectl create svc clusterip myapp --tcp=80:80 --dry-run=client -o yaml > base/service.yaml
# Sửa selector của service thành app=myapp cho khớp label deployment
```

`base/kustomization.yaml`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
- deployment.yaml
- service.yaml
```

`overlays/prod/kustomization.yaml`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
- ../../base
namespace: mars
namePrefix: prod-
replicas:
- name: myapp
  count: 3
images:
- name: nginx
  newTag: "1.27-alpine"
```

Render, tạo namespace và apply:

```bash
kubectl kustomize overlays/prod        # xem trước: tên đã thành prod-myapp, replicas 3, tag 1.27-alpine
kubectl create ns mars
kubectl apply -k overlays/prod
```
@@check
```bash
kubectl get deploy,svc -n mars
# deployment.apps/prod-myapp   READY 3/3
# service/prod-myapp           ClusterIP, PORT 80/TCP

kubectl get deploy prod-myapp -n mars -o jsonpath='{.spec.template.spec.containers[0].image}'
# nginx:1.27-alpine

kubectl kustomize overlays/prod | grep -E 'name:|replicas:|image:'
# Xác nhận render đúng trước khi apply (prod-myapp, replicas: 3, nginx:1.27-alpine)
```
@@traps
- Sửa thẳng tệp trong `base/` để đổi replica hay tag là trái yêu cầu; mọi thay đổi phải nằm ở `overlays/prod/kustomization.yaml`.
- `kubectl apply -f overlays/prod` coi tệp kustomization như một manifest thường và báo lỗi; phải dùng `-k`.
