@@@ ckad-dp-strategy-01
comp: dp-strategy
level: 1
minutes: 3
title: Chuyển toàn bộ traffic của cửa hàng sang bản phát hành mới
context: namespace `shop-bg`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-11
@@task
Trong namespace `shop-bg` có Deployment `front-blue` (bản đang chạy) và `front-green` (bản mới), mỗi cái 3 replica. Service `front` hiện chỉ gửi traffic tới Pod của `front-blue`.

1. Chuyển toàn bộ traffic của Service `front` sang `front-green`. Không sửa hay xoá Deployment nào.
2. Ghi tên các Pod đang đứng sau Service `front` (mỗi tên một dòng) vào tệp `/opt/course/1/front-pods.txt`.
@@setup
```bash
kubectl create namespace shop-bg
for c in blue green; do
kubectl apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata: {name: front-$c, namespace: shop-bg}
spec:
  replicas: 3
  selector: {matchLabels: {app: front, color: $c}}
  template:
    metadata: {labels: {app: front, color: $c}}
    spec:
      containers: [{name: web, image: "nginx:1.27-alpine"}]
EOF
done
kubectl -n shop-bg create service clusterip front --tcp=80:80
kubectl -n shop-bg set selector service front app=front,color=blue
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
Xem selector hiện tại và chắc chắn bản green đã Ready trước khi chuyển.

```bash
kubectl -n shop-bg get service front -o wide
kubectl -n shop-bg get deployment front-green
kubectl -n shop-bg get pods --show-labels
```

Với blue/green, chỉ cần đổi selector của Service. `kubectl set selector` thay toàn bộ selector nên phải ghi đủ cả hai nhãn.

```bash
kubectl -n shop-bg set selector service front app=front,color=green
kubectl -n shop-bg get endpointslices -l kubernetes.io/service-name=front \
  -o jsonpath='{range .items[*].endpoints[*]}{.targetRef.name}{"\n"}{end}' \
  > /opt/course/1/front-pods.txt
```
@@check
```bash
kubectl -n shop-bg get service front -o jsonpath='{.spec.selector}'   # app=front và color=green
cat /opt/course/1/front-pods.txt                                      # 3 tên, đều bắt đầu bằng front-green-
kubectl -n shop-bg get deployment                                     # front-blue và front-green vẫn 3/3
```
@@traps
- `kubectl set selector service front color=green` thay cả selector, làm mất `app=front`; Service khi đó có thể chọn nhầm Pod khác cũng mang nhãn `color=green`.
- Ghi tệp trước khi đổi selector thì danh sách vẫn là Pod blue; luôn lấy kết quả sau khi Service đã cập nhật.

@@@ ckad-dp-strategy-02
comp: dp-strategy
level: 1
minutes: 4
title: Không cho hai phiên bản của worker chạy song song khi cập nhật
context: namespace `ledger-jobs`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-11
@@task
Deployment `ledger-worker` trong namespace `ledger-jobs` (3 replica, container `worker`) không chịu được việc bản cũ và bản mới cùng ghi vào sổ cái.

1. Đổi chiến lược của Deployment sao cho mọi Pod cũ bị dừng hết trước khi Pod mới được tạo.
2. Sau đó cập nhật image của container `worker` thành `busybox:1.36.1` và chờ rollout hoàn tất.
@@setup
```bash
kubectl create namespace ledger-jobs
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: ledger-worker, namespace: ledger-jobs}
spec:
  replicas: 3
  selector: {matchLabels: {app: ledger-worker}}
  template:
    metadata: {labels: {app: ledger-worker}}
    spec:
      terminationGracePeriodSeconds: 2
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sh", "-c", "sleep infinity"]
EOF
kubectl -n ledger-jobs rollout status deployment/ledger-worker
```
@@solution
Yêu cầu này là chiến lược `Recreate`. Deployment đang dùng `RollingUpdate` mặc định nên khi vá phải xoá luôn khối `rollingUpdate` bằng `null`. Đổi chiến lược trước, đổi image sau.

```bash
kubectl -n ledger-jobs patch deployment ledger-worker \
  -p '{"spec":{"strategy":{"type":"Recreate","rollingUpdate":null}}}'
kubectl -n ledger-jobs set image deployment/ledger-worker worker=busybox:1.36.1
kubectl -n ledger-jobs rollout status deployment/ledger-worker
```
@@check
```bash
kubectl -n ledger-jobs get deployment ledger-worker -o jsonpath='{.spec.strategy}'   # chỉ có type Recreate
kubectl -n ledger-jobs get deployment ledger-worker -o wide                          # 3/3, busybox:1.36.1
kubectl -n ledger-jobs describe deployment ledger-worker                             # Events: ReplicaSet cũ về 0 trước khi ReplicaSet mới lên 3
```
@@traps
- Vá chỉ `type: Recreate` mà giữ `rollingUpdate` thì API server từ chối, vì `rollingUpdate` không được phép đi cùng `Recreate`.
- Đổi image trước khi đổi chiến lược thì lần cập nhật này vẫn chạy kiểu rolling và hai phiên bản cùng tồn tại.

@@@ ckad-dp-strategy-03
comp: dp-strategy
level: 2
minutes: 7
title: Đưa bản mới của API nhận khoảng 20% request
context: namespace `pay-canary`
docs: Managing Workloads | https://kubernetes.io/docs/concepts/workloads/management/
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-11
@@task
Trong namespace `pay-canary`, Deployment `pay-stable` chạy 5 replica `nginx:1.27`, Pod có nhãn `app=pay,track=stable`. Service `pay` chọn Pod theo `app=pay`.

Triển khai canary cho image `nginx:1.27-alpine`:

1. Tạo Deployment `pay-canary`, Pod có nhãn `app=pay,track=canary`, container tên `nginx`.
2. Khoảng 20% request qua Service `pay` phải đến bản canary.
3. Tổng số Pod của hai Deployment sau khi xong vẫn là 5.

Không sửa Service.
@@setup
```bash
kubectl create namespace pay-canary
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: pay-stable, namespace: pay-canary}
spec:
  replicas: 5
  selector: {matchLabels: {app: pay, track: stable}}
  template:
    metadata: {labels: {app: pay, track: stable}}
    spec:
      containers: [{name: nginx, image: "nginx:1.27"}]
EOF
kubectl -n pay-canary create service clusterip pay --tcp=80:80
```
@@solution
Tỷ lệ request xấp xỉ tỷ lệ số Pod sau Service: 20% của 5 Pod là 1 canary và 4 stable. Sinh khung YAML bằng lệnh.

```bash
kubectl -n pay-canary create deployment pay-canary --image=nginx:1.27-alpine \
  --replicas=1 --dry-run=client -o yaml > canary.yaml
```

`create deployment` đặt nhãn `app: pay-canary`, nên sửa `selector.matchLabels` và `template.metadata.labels` trong `canary.yaml` thành như sau:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: pay-canary
  namespace: pay-canary
spec:
  replicas: 1
  selector:
    matchLabels:
      app: pay
      track: canary
  template:
    metadata:
      labels:
        app: pay
        track: canary
    spec:
      containers:
      - name: nginx
        image: nginx:1.27-alpine
```

Giảm stable còn 4 rồi tạo canary.

```bash
kubectl -n pay-canary scale deployment pay-stable --replicas=4
kubectl apply -f canary.yaml
kubectl -n pay-canary rollout status deployment/pay-canary
```
@@check
```bash
kubectl -n pay-canary get deployment                  # pay-stable 4/4, pay-canary 1/1
kubectl -n pay-canary get pods -L app,track           # 4 stable và 1 canary, cùng app=pay
kubectl -n pay-canary describe service pay            # Selector app=pay, có 5 endpoint
```
@@traps
- Giữ nguyên nhãn `app: pay-canary` do `create deployment` sinh ra thì Service `pay` không chọn canary và không request nào đến bản mới.
- Quên giảm `pay-stable` thì tổng thành 6 Pod, sai yêu cầu và tỷ lệ canary chỉ còn khoảng 17%.
- Selector của `pay-canary` chỉ có `app: pay` sẽ chồng lấn với Pod của `pay-stable`; giữ cả nhãn `track` trong selector.

@@@ ckad-dp-strategy-04
comp: dp-strategy
level: 2
minutes: 8
title: Dựng bản green cạnh bản đang chạy rồi chuyển Service sang
context: namespace `catalog-rel`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-11
@@task
Trong namespace `catalog-rel`, Deployment `catalog-blue` (2 replica, image `nginx:1.27`, nhãn Pod `app=catalog,version=blue`) đang phục vụ qua Service `catalog`.

Phát hành theo kiểu blue/green:

1. Tạo Deployment `catalog-green` giống `catalog-blue` nhưng dùng image `nginx:1.27-alpine` và nhãn Pod `app=catalog,version=green`.
2. Tạo Service `catalog-preview` kiểu ClusterIP, cổng 80, chỉ chọn Pod green.
3. Khi bản green đã Ready, chuyển Service `catalog` sang bản green.

Giữ nguyên `catalog-blue` với 2 replica.
@@setup
```bash
kubectl create namespace catalog-rel
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: catalog-blue, namespace: catalog-rel}
spec:
  replicas: 2
  selector: {matchLabels: {app: catalog, version: blue}}
  template:
    metadata: {labels: {app: catalog, version: blue}}
    spec:
      containers: [{name: web, image: "nginx:1.27", ports: [{containerPort: 80}]}]
EOF
kubectl -n catalog-rel expose deployment catalog-blue --name=catalog --port=80
```
@@solution
Xuất Deployment đang chạy ra tệp rồi sửa là nhanh nhất và không sót cấu hình.

```bash
kubectl -n catalog-rel get deployment catalog-blue -o yaml > green.yaml
```

Trong `green.yaml`: đổi `name` thành `catalog-green`, đổi `version: blue` thành `version: green` ở cả `selector.matchLabels` lẫn `template.metadata.labels` (và `metadata.labels` nếu có), đổi image thành `nginx:1.27-alpine`, xoá `resourceVersion`, `uid`, `creationTimestamp` và khối `status`.

```bash
kubectl apply -f green.yaml
kubectl -n catalog-rel rollout status deployment/catalog-green
```

`expose` lấy selector của Deployment, nên Service preview tự chỉ chọn Pod green. Thử qua preview trước khi chuyển.

```bash
kubectl -n catalog-rel expose deployment catalog-green --name=catalog-preview --port=80
kubectl -n catalog-rel run probe --rm -i --restart=Never --image=busybox:1.36 \
  -- wget -qO- http://catalog-preview
kubectl -n catalog-rel set selector service catalog app=catalog,version=green
```
@@check
```bash
kubectl -n catalog-rel get deployment -o wide        # blue 2/2 nginx:1.27, green 2/2 nginx:1.27-alpine
kubectl -n catalog-rel get service -o wide           # catalog và catalog-preview đều chọn app=catalog,version=green
kubectl -n catalog-rel describe service catalog      # 2 endpoint là IP của Pod green
```
@@traps
- Đổi nhãn trong `template` mà quên `selector.matchLabels` thì API server từ chối vì selector không khớp nhãn template.
- Chuyển Service trước khi `catalog-green` Ready làm người dùng gặp lỗi vì Service không còn endpoint nào sẵn sàng.
- Sửa thẳng image của `catalog-blue` là rolling update, không phải blue/green, và mất bản cũ để quay lại tức thì.

@@@ ckad-dp-strategy-05
comp: dp-strategy
level: 2
minutes: 7
title: Bản canary đã chạy nhưng không nhận được request nào
context: namespace `checkout-qa`
docs: Managing Workloads | https://kubernetes.io/docs/concepts/workloads/management/
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-11
@@task
Trong namespace `checkout-qa`, đội phát triển đã tạo Deployment `checkout-canary` (1 replica, image `nginx:1.27-alpine`) bên cạnh `checkout-stable` (3 replica). Cả hai phải cùng nhận traffic qua Service `checkout`, nhưng canary không nhận được request nào.

Sửa để Service `checkout` có đúng 4 endpoint: 3 của stable và 1 của canary. Pod canary phải có nhãn `app=checkout,track=canary`. Không sửa Service và `checkout-stable`.
@@setup
```bash
kubectl create namespace checkout-qa
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: checkout-stable, namespace: checkout-qa}
spec:
  replicas: 3
  selector: {matchLabels: {app: checkout, track: stable}}
  template:
    metadata: {labels: {app: checkout, track: stable}}
    spec:
      containers: [{name: nginx, image: "nginx:1.27"}]
EOF
kubectl -n checkout-qa create service clusterip checkout --tcp=80:80
kubectl -n checkout-qa create deployment checkout-canary --image=nginx:1.27-alpine
```
@@solution
So selector của Service với nhãn thật của Pod.

```bash
kubectl -n checkout-qa describe service checkout
kubectl -n checkout-qa get pods --show-labels
```

Service chọn `app=checkout`, còn Pod canary mang `app=checkout-canary`. Selector của Deployment không sửa được, nên phải xoá canary và tạo lại với nhãn đúng.

```bash
kubectl -n checkout-qa get deployment checkout-canary -o yaml > canary.yaml
```

Trong `canary.yaml`, ở `selector.matchLabels` và `template.metadata.labels` đặt `app: checkout` và thêm `track: canary`; xoá `resourceVersion`, `uid`, `creationTimestamp` và khối `status`.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout-canary
  namespace: checkout-qa
spec:
  replicas: 1
  selector:
    matchLabels:
      app: checkout
      track: canary
  template:
    metadata:
      labels:
        app: checkout
        track: canary
    spec:
      containers:
      - name: nginx
        image: nginx:1.27-alpine
```

```bash
kubectl replace --force -f canary.yaml
kubectl -n checkout-qa rollout status deployment/checkout-canary
```
@@check
```bash
kubectl -n checkout-qa get pods -L app,track          # canary có app=checkout, track=canary
kubectl -n checkout-qa describe service checkout      # 4 endpoint
kubectl -n checkout-qa get deployment                 # stable 3/3, canary 1/1
```
@@traps
- Gắn nhãn bằng `kubectl label pod` chỉ sửa Pod hiện có; Pod do ReplicaSet tạo lại sau đó sẽ mất nhãn đúng.
- `kubectl apply` đổi `selector` của Deployment đang tồn tại bị từ chối vì trường này bất biến; phải xoá rồi tạo lại.

@@@ ckad-dp-strategy-06
comp: dp-strategy
level: 2
minutes: 6
title: Đưa phiên bản canary đã đạt thành bản chính thức
context: namespace `search-live`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-11
@@task
Trong namespace `search-live`, Service `search` đang chia traffic giữa `search-stable` (4 replica) và `search-canary` (1 replica) đang chạy image mới. Bản canary đã đạt yêu cầu.

1. Cập nhật `search-stable` sang đúng image mà `search-canary` đang chạy bằng rolling update và chờ hoàn tất.
2. Sau đó đưa `search-canary` về 0 replica (không xoá).
3. Ghi image mới của `search-stable` vào tệp `/opt/course/6/image.txt`.
@@setup
```bash
kubectl create namespace search-live
for t in stable canary; do
  if [ "$t" = stable ]; then img=nginx:1.27; n=4; else img=nginx:1.27-alpine; n=1; fi
kubectl apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata: {name: search-$t, namespace: search-live}
spec:
  replicas: $n
  selector: {matchLabels: {app: search, track: $t}}
  template:
    metadata: {labels: {app: search, track: $t}}
    spec:
      containers: [{name: engine, image: "$img"}]
EOF
done
kubectl -n search-live create service clusterip search --tcp=80:80
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
Đọc image và tên container từ cluster thay vì đoán.

```bash
kubectl -n search-live get deployment -o wide
```

Cập nhật stable trước, chỉ hạ canary khi rollout đã xong để không bao giờ thiếu Pod chạy bản mới.

```bash
kubectl -n search-live set image deployment/search-stable engine=nginx:1.27-alpine
kubectl -n search-live rollout status deployment/search-stable
kubectl -n search-live scale deployment search-canary --replicas=0
kubectl -n search-live get deployment search-stable \
  -o jsonpath='{.spec.template.spec.containers[0].image}' > /opt/course/6/image.txt
```
@@check
```bash
kubectl -n search-live get deployment -o wide        # stable 4/4 nginx:1.27-alpine, canary 0/0
kubectl -n search-live describe service search       # 4 endpoint
cat /opt/course/6/image.txt                          # nginx:1.27-alpine
```
@@traps
- Tên container là `engine`, không trùng tên image; `set image` với tên container sai sẽ báo không tìm thấy container.
- Đổi nhãn hay selector của `search-canary` để làm bản chính không được tính là cập nhật `search-stable`, và đề chấm trên `search-stable`.

@@@ ckad-dp-strategy-07
comp: dp-strategy
level: 1
minutes: 3
title: Tăng tỷ lệ canary của cổng thanh toán
context: namespace `gateway-exp`
docs: Managing Workloads | https://kubernetes.io/docs/concepts/workloads/management/
refs: ckadbook-11
@@task
Trong namespace `gateway-exp`, Service `gw` chia traffic theo số Pod của `gw-stable` (9 replica) và `gw-canary` (1 replica).

Điều chỉnh để khoảng 30% request đến bản canary, trong khi tổng số Pod vẫn là 10. Chỉ thay đổi số replica.
@@setup
```bash
kubectl create namespace gateway-exp
for t in stable canary; do
  if [ "$t" = stable ]; then img=nginx:1.27; n=9; else img=nginx:1.27-alpine; n=1; fi
kubectl apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata: {name: gw-$t, namespace: gateway-exp}
spec:
  replicas: $n
  selector: {matchLabels: {app: gw, track: $t}}
  template:
    metadata: {labels: {app: gw, track: $t}}
    spec:
      containers: [{name: nginx, image: "$img"}]
EOF
done
kubectl -n gateway-exp create service clusterip gw --tcp=80:80
```
@@solution
30% của 10 Pod là 3 canary, còn lại 7 stable.

```bash
kubectl -n gateway-exp scale deployment gw-canary --replicas=3
kubectl -n gateway-exp rollout status deployment/gw-canary
kubectl -n gateway-exp scale deployment gw-stable --replicas=7
```
@@check
```bash
kubectl -n gateway-exp get deployment              # gw-stable 7/7, gw-canary 3/3
kubectl -n gateway-exp describe service gw         # 10 endpoint
```
@@traps
- Chỉ tăng canary lên 3 mà không giảm stable thì tổng thành 12 Pod và canary chỉ nhận khoảng 25%.
- Gõ nhầm số replica giữa hai Deployment đảo ngược tỷ lệ, đưa 70% người dùng sang bản chưa được kiểm chứng.

@@@ ckad-dp-strategy-08
comp: dp-strategy
level: 3
minutes: 10
title: Thêm canary khi Service đang khoá vào đúng bản ổn định
context: namespace `orders-next`
docs: Managing Workloads | https://kubernetes.io/docs/concepts/workloads/management/
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-11
@@task
Trong namespace `orders-next`, Deployment `orders` chạy 5 replica `nginx:1.27` với nhãn Pod `app=orders,track=stable`. Service `orders-svc` chọn cả hai nhãn đó.

1. Tạo Deployment `orders-canary` chạy `nginx:1.27-alpine`, Pod có nhãn `app=orders,track=canary`.
2. Điều chỉnh để `orders-svc` gửi traffic đến cả hai bản, canary nhận khoảng 40%, tổng cộng 5 Pod.
3. Trong suốt quá trình, Service không được có lúc nào rỗng endpoint. Không đổi tên hay tạo lại Service.
4. Ghi selector cuối cùng của Service (dạng JSON) vào tệp `/opt/course/8/selector.json`.
@@setup
```bash
kubectl create namespace orders-next
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: orders, namespace: orders-next}
spec:
  replicas: 5
  selector: {matchLabels: {app: orders, track: stable}}
  template:
    metadata: {labels: {app: orders, track: stable}}
    spec:
      containers: [{name: nginx, image: "nginx:1.27"}]
EOF
kubectl -n orders-next expose deployment orders --name=orders-svc --port=80
sudo mkdir -p /opt/course/8 && sudo chown "$USER" /opt/course/8
```
@@solution
Selector `app=orders,track=stable` loại canary ra ngoài. Bỏ khoá `track` khỏi selector của Service: Pod stable vẫn khớp `app=orders` nên không gián đoạn.

```bash
kubectl -n orders-next patch service orders-svc --type=json \
  -p '[{"op":"remove","path":"/spec/selector/track"}]'
```

40% của 5 Pod là 2 canary và 3 stable. Tạo khung YAML của canary.

```bash
kubectl -n orders-next create deployment orders-canary --image=nginx:1.27-alpine \
  --replicas=2 --dry-run=client -o yaml > canary.yaml
```

Sửa nhãn trong `canary.yaml` thành:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-canary
  namespace: orders-next
spec:
  replicas: 2
  selector:
    matchLabels:
      app: orders
      track: canary
  template:
    metadata:
      labels:
        app: orders
        track: canary
    spec:
      containers:
      - name: nginx
        image: nginx:1.27-alpine
```

Chờ canary Ready rồi mới giảm stable.

```bash
kubectl apply -f canary.yaml
kubectl -n orders-next rollout status deployment/orders-canary
kubectl -n orders-next scale deployment orders --replicas=3
kubectl -n orders-next get service orders-svc -o jsonpath='{.spec.selector}' > /opt/course/8/selector.json
```
@@check
```bash
cat /opt/course/8/selector.json                        # {"app":"orders"}
kubectl -n orders-next get deployment                  # orders 3/3, orders-canary 2/2
kubectl -n orders-next describe service orders-svc     # 5 endpoint
kubectl -n orders-next get pods -L track               # 3 stable, 2 canary
```
@@traps
- Đổi selector thành `track=canary` thay vì bỏ khoá `track` sẽ chuyển 100% traffic sang canary.
- `kubectl patch` kiểu mặc định với selector chỉ ghi `app` thì khoá `track` cũ vẫn còn vì patch gộp map; phải xoá bằng `null` hoặc JSON patch.
- Giảm stable trước khi canary Ready làm năng lực phục vụ tụt xuống trong lúc chờ kéo image.

@@@ ckad-dp-strategy-09
comp: dp-strategy
level: 3
minutes: 9
title: Bản phát hành mới lỗi, đưa người dùng về bản trước đó
context: namespace `portal-ops`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-11
@@task
Namespace `portal-ops` phát hành theo kiểu blue/green qua Service `portal`. Bản vừa chuyển sang bị người dùng báo lỗi. Bản trước đó vẫn còn Deployment nhưng đã được hạ về 0 replica để tiết kiệm tài nguyên.

1. Ghi image mà người dùng đang được phục vụ vào tệp `/opt/course/9/bad-image.txt`.
2. Đưa toàn bộ traffic của `portal` về bản trước đó, chạy với số replica bằng bản đang lỗi. Không được có lúc nào Service rỗng endpoint.
3. Sau khi chuyển xong, hạ Deployment lỗi về 0 replica.
@@setup
```bash
kubectl create namespace portal-ops
for s in blue green; do
  if [ "$s" = blue ]; then img=nginx:1.27; n=0; else img=httpd:2.4; n=3; fi
kubectl apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata: {name: portal-$s, namespace: portal-ops}
spec:
  replicas: $n
  selector: {matchLabels: {app: portal, slot: $s}}
  template:
    metadata: {labels: {app: portal, slot: $s}}
    spec:
      containers: [{name: web, image: "$img"}]
EOF
done
kubectl -n portal-ops create service clusterip portal --tcp=80:80
kubectl -n portal-ops set selector service portal app=portal,slot=green
sudo mkdir -p /opt/course/9 && sudo chown "$USER" /opt/course/9
```
@@solution
Lần từ Service: selector cho biết slot nào đang phục vụ.

```bash
kubectl -n portal-ops get service portal -o wide
kubectl -n portal-ops get deployment -o wide
kubectl -n portal-ops get deployment portal-green \
  -o jsonpath='{.spec.template.spec.containers[0].image}' > /opt/course/9/bad-image.txt
```

Selector là `slot=green`, nên bản trước là `portal-blue`. Bật blue lên đủ 3 Pod và chờ Ready trước, rồi mới đổi selector, cuối cùng mới hạ green.

```bash
kubectl -n portal-ops scale deployment portal-blue --replicas=3
kubectl -n portal-ops rollout status deployment/portal-blue
kubectl -n portal-ops set selector service portal app=portal,slot=blue
kubectl -n portal-ops scale deployment portal-green --replicas=0
```
@@check
```bash
cat /opt/course/9/bad-image.txt                                        # httpd:2.4
kubectl -n portal-ops get service portal -o jsonpath='{.spec.selector}'   # app=portal, slot=blue
kubectl -n portal-ops get deployment                                   # portal-blue 3/3, portal-green 0/0
kubectl -n portal-ops describe service portal                          # 3 endpoint
```
@@traps
- Đổi selector khi `portal-blue` còn 0 replica làm Service rỗng endpoint và toàn bộ người dùng gặp lỗi.
- `kubectl rollout undo` không giúp ở đây: blue và green là hai Deployment riêng, việc quay lại nằm ở selector của Service.
@@@ ckad-dp-strategy-10
comp: dp-strategy
level: 3
minutes: 9
title: Canary deployment bằng labels và Service chung
context: namespace `sun`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
@@task
Làm việc trong namespace `sun` (tạo nếu chưa có). Ứng dụng `web` đang chạy phiên bản v1. Hãy triển khai canary v2 nhận khoảng 20% traffic bằng tỷ lệ replica (4 pod v1 : 1 pod v2), cả hai phiên bản đứng sau CÙNG một Service.

1. Tạo Deployment `web-v1`: image `nginx:1.26-alpine`, `replicas: 4`, pod labels `app=web` và `version=v1`.
2. Tạo Service `web-svc` (ClusterIP, port 80) với selector CHỈ gồm `app=web` (không chứa `version`).
3. Tạo Deployment canary `web-v2`: image `nginx:1.27-alpine`, `replicas: 1`, pod labels `app=web` và `version=v2`.
4. Xác nhận Service có đúng 5 endpoints — tức ~80% traffic vào v1, ~20% vào v2 theo tỷ lệ pod.
5. Kiểm chứng bằng cách gọi Service nhiều lần từ pod tạm và quan sát header `Server:` trả về lẫn cả `nginx/1.26.x` và `nginx/1.27.x`.
@@hints
- Selector của Service KHÔNG được chứa `version` — nếu có, nó chỉ chọn được 1 phiên bản.
- Sửa labels của Deployment thì phải sửa đồng bộ cả `spec.selector.matchLabels` lẫn `spec.template.metadata.labels`.
- `wget -S` in header ra stderr: `wget -q -S -O /dev/null http://web-svc 2>&1 | grep Server`.
@@solution
`web-v1.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-v1
  namespace: sun
spec:
  replicas: 4
  selector:
    matchLabels:
      app: web
      version: v1
  template:
    metadata:
      labels:
        app: web
        version: v1
    spec:
      containers:
      - name: nginx
        image: nginx:1.26-alpine
```

`web-v2.yaml` (canary — chỉ khác name, replicas, version, image):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-v2
  namespace: sun
spec:
  replicas: 1
  selector:
    matchLabels:
      app: web
      version: v2
  template:
    metadata:
      labels:
        app: web
        version: v2
    spec:
      containers:
      - name: nginx
        image: nginx:1.27-alpine
```

`web-svc.yaml` — selector chỉ có `app: web` nên nhận pod của CẢ 2 Deployment:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-svc
  namespace: sun
spec:
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 80
```

```bash
kubectl apply -f web-v1.yaml -f web-v2.yaml -f web-svc.yaml

# Test phân phối traffic từ pod tạm:
kubectl run tmp --image=busybox:1.36 --rm -it --restart=Never -n sun -- sh -c \
  'for i in 1 2 3 4 5 6 7 8 9 10; do wget -q -S -O /dev/null http://web-svc 2>&1 | grep Server; done'
```

Muốn tăng dần canary: `kubectl scale deploy web-v2 --replicas=2 -n sun` (và giảm v1 tương ứng) — Service tự cập nhật endpoints.
@@check
```bash
kubectl get endpoints web-svc -n sun
# ENDPOINTS chứa đúng 5 địa chỉ IP (4 pod v1 + 1 pod v2)

kubectl get pods -n sun -l app=web --show-labels
# 5 pod: 4 pod version=v1, 1 pod version=v2

# Kết quả vòng lặp wget (10 lần gọi):
# Server: nginx/1.26.x xuất hiện ~8 lần, Server: nginx/1.27.x xuất hiện ~2 lần
# (tỷ lệ xấp xỉ 80/20, không cần chính xác tuyệt đối)
```
@@traps
- Selector của `web-svc` có thêm `version` thì Service chỉ thấy một phiên bản, không còn canary.
- Đếm endpoints trước khi Pod v2 Ready chỉ thấy 4: Service chỉ đưa Pod đã Ready vào endpoints.
