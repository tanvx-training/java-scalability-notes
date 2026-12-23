@@@ cka-nw-gateway-01
comp: nw-gateway
level: 1
minutes: 4
title: Đưa một Service ra ngoài qua Gateway có sẵn
context: namespace `shop-11`
docs: Gateway API | https://kubernetes.io/docs/concepts/services-networking/gateway/
refs: ckabook-19
@@task
Trong namespace `shop-11` đã có Gateway `shop-gw` (listener `http`, cổng 80) và Service `catalog` (cổng 8080).

Tạo HTTPRoute `catalog-route` trong `shop-11`, gắn vào listener `http` của `shop-gw`, để mọi request có host `catalog.example.com` và đường dẫn bắt đầu bằng `/` được chuyển tới Service `catalog` cổng 8080.
@@setup
Cluster cần có sẵn CRD của Gateway API và một Gateway controller với GatewayClass tên `nginx` (ví dụ NGINX Gateway Fabric).

```bash
kubectl create namespace shop-11
kubectl -n shop-11 create deployment catalog --image=busybox:1.36 -- sh -c 'mkdir -p /www; echo catalog > /www/index.html; httpd -f -p 8080 -h /www'
kubectl -n shop-11 expose deployment catalog --port=8080
kubectl apply -f - <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: shop-gw
  namespace: shop-11
spec:
  gatewayClassName: nginx
  listeners:
  - name: http
    protocol: HTTP
    port: 80
EOF
```
@@solution
`kubectl` không có lệnh imperative cho HTTPRoute, nên chép ví dụ HTTPRoute từ trang tài liệu Gateway API rồi sửa tên, host và backend.

```bash
kubectl apply -f - <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: catalog-route
  namespace: shop-11
spec:
  parentRefs:
  - name: shop-gw
    sectionName: http
  hostnames:
  - catalog.example.com
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /
    backendRefs:
    - name: catalog
      port: 8080
EOF
```

Đọc trạng thái của route để chắc Gateway đã chấp nhận và tìm thấy backend.

```bash
kubectl -n shop-11 describe httproute catalog-route
```
@@check
```bash
kubectl -n shop-11 get httproute catalog-route -o jsonpath='{.status.parents[0].conditions[*].type}{"\n"}{.status.parents[0].conditions[*].status}{"\n"}'   # Accepted và ResolvedRefs đều True
GW=$(kubectl -n shop-11 get gateway shop-gw -o jsonpath='{.status.addresses[0].value}')   # nếu trống, dùng địa chỉ Service data plane của controller
curl -s -H 'Host: catalog.example.com' "http://$GW/"   # catalog
```
@@traps
- `hostnames` nằm trực tiếp dưới `spec` của HTTPRoute, không nằm trong `rules`; đặt sai chỗ thì API server từ chối vì trường lạ.
- `backendRefs.port` là cổng của Service, không phải `targetPort` của Pod; hai số khác nhau thì request không tới được ứng dụng.

@@@ cka-nw-gateway-02
comp: nw-gateway
level: 2
minutes: 7
title: Tạo Gateway và định tuyến theo đường dẫn tới hai Service
context: namespace `retail-04`
docs: Gateway API | https://kubernetes.io/docs/concepts/services-networking/gateway/
refs: ckabook-19
@@task
Namespace `retail-04` có hai Service `cart` và `orders`, cùng cổng 8080. GatewayClass `nginx` đã có trên cluster.

1. Tạo Gateway `retail-gw` trong `retail-04` dùng GatewayClass `nginx`, có một listener tên `web`, giao thức HTTP, cổng 80, chỉ nhận host `retail.example.com`.
2. Tạo HTTPRoute `retail-route` gắn vào Gateway này: đường dẫn bắt đầu bằng `/cart` tới Service `cart`, đường dẫn bắt đầu bằng `/orders` tới Service `orders`.
@@setup
Cluster cần có sẵn CRD của Gateway API và một Gateway controller với GatewayClass tên `nginx`.

```bash
kubectl create namespace retail-04
for s in cart orders; do
  kubectl -n retail-04 create deployment $s --image=busybox:1.36 -- sh -c "mkdir -p /www; echo $s > /www/$s; httpd -f -p 8080 -h /www"
  kubectl -n retail-04 expose deployment $s --port=8080
done
```
@@solution
Gateway và HTTPRoute đều phải viết YAML. Gộp vào một tệp để áp một lần; mỗi đường dẫn là một mục riêng trong `rules`.

```bash
cat > retail.yaml <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: retail-gw
  namespace: retail-04
spec:
  gatewayClassName: nginx
  listeners:
  - name: web
    protocol: HTTP
    port: 80
    hostname: retail.example.com
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: retail-route
  namespace: retail-04
spec:
  parentRefs:
  - name: retail-gw
  hostnames:
  - retail.example.com
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /cart
    backendRefs:
    - name: cart
      port: 8080
  - matches:
    - path:
        type: PathPrefix
        value: /orders
    backendRefs:
    - name: orders
      port: 8080
EOF
kubectl apply -f retail.yaml
kubectl -n retail-04 get gateway,httproute
```
@@check
```bash
kubectl -n retail-04 describe gateway retail-gw        # Accepted và Programmed là True, Attached Routes: 1
kubectl -n retail-04 describe httproute retail-route   # Accepted và ResolvedRefs là True
GW=$(kubectl -n retail-04 get gateway retail-gw -o jsonpath='{.status.addresses[0].value}')   # nếu trống, dùng địa chỉ Service data plane
curl -s -H 'Host: retail.example.com' "http://$GW/cart"     # cart
curl -s -H 'Host: retail.example.com' "http://$GW/orders"   # orders
```
@@traps
- Gộp hai `matches` và hai `backendRefs` vào cùng một rule làm traffic của cả hai đường dẫn bị chia cho cả hai Service.
- `PathPrefix` so khớp theo từng đoạn đường dẫn: `/cart` khớp `/cart/items` nhưng không khớp `/cartoon`.

@@@ cka-nw-gateway-03
comp: nw-gateway
level: 1
minutes: 4
title: Chia traffic 90/10 giữa hai phiên bản ứng dụng
context: namespace `pay-canary`
docs: Gateway API | https://kubernetes.io/docs/concepts/services-networking/gateway/
refs: ckabook-19
@@task
Trong namespace `pay-canary`, HTTPRoute `checkout` (host `checkout.example.com`) đang gửi toàn bộ traffic tới Service `checkout-v1`. Service `checkout-v2` đã chạy sẵn, cả hai dùng cổng 8080.

Sửa HTTPRoute `checkout` để 90% request đi tới `checkout-v1` và 10% đi tới `checkout-v2`. Không tạo thêm HTTPRoute nào.
@@setup
Cluster cần có sẵn CRD của Gateway API và một Gateway controller với GatewayClass tên `nginx`.

```bash
kubectl create namespace pay-canary
for v in v1 v2; do
  kubectl -n pay-canary create deployment checkout-$v --image=busybox:1.36 -- sh -c "mkdir -p /www; echo $v > /www/index.html; httpd -f -p 8080 -h /www"
  kubectl -n pay-canary expose deployment checkout-$v --port=8080
done
kubectl apply -f - <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: checkout-gw
  namespace: pay-canary
spec:
  gatewayClassName: nginx
  listeners:
  - name: http
    protocol: HTTP
    port: 80
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: checkout
  namespace: pay-canary
spec:
  parentRefs:
  - name: checkout-gw
  hostnames:
  - checkout.example.com
  rules:
  - backendRefs:
    - name: checkout-v1
      port: 8080
EOF
```
@@solution
Chia traffic là trường `weight` trên từng phần tử của cùng một danh sách `backendRefs`. Sửa trực tiếp route là nhanh nhất.

```bash
kubectl -n pay-canary edit httproute checkout
```

Thay danh sách `backendRefs` của rule hiện có bằng:

```yaml
backendRefs:
- name: checkout-v1
  port: 8080
  weight: 90
- name: checkout-v2
  port: 8080
  weight: 10
```
@@check
```bash
kubectl -n pay-canary get httproute checkout -o jsonpath='{range .spec.rules[*].backendRefs[*]}{.name}={.weight}{"\n"}{end}'   # checkout-v1=90, checkout-v2=10
GW=$(kubectl -n pay-canary get gateway checkout-gw -o jsonpath='{.status.addresses[0].value}')   # nếu trống, dùng địa chỉ Service data plane
for i in $(seq 1 50); do curl -s -H 'Host: checkout.example.com' "http://$GW/"; done | sort | uniq -c   # phần lớn là v1, một ít v2
```
@@traps
- Thêm `checkout-v2` thành một rule mới thay vì một backend trong cùng rule thì không có việc chia theo tỉ lệ.
- Bỏ `weight` ở `checkout-v2` thì nó nhận giá trị mặc định là 1, tỉ lệ thành 90:1 chứ không phải 90:10.

@@@ cka-nw-gateway-04
comp: nw-gateway
level: 3
minutes: 10
title: Chuyển một Ingress có TLS sang Gateway API
context: namespace `portal-02`
docs: Gateway API | https://kubernetes.io/docs/concepts/services-networking/gateway/
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckabook-19, ckabook-18
@@task
Ứng dụng trong namespace `portal-02` đang được công bố bằng Ingress `portal`. Đội hạ tầng muốn chuyển sang Gateway API; GatewayClass `nginx` đã có.

1. Tạo Gateway `portal-gw` với một listener tên `https`, giao thức HTTPS, cổng 443, kết thúc TLS bằng đúng Secret mà Ingress đang dùng, cho đúng host của Ingress.
2. Tạo HTTPRoute `portal-route` gắn vào Gateway đó, giữ nguyên host, các đường dẫn, kiểu so khớp và backend như Ingress `portal`.

Không xoá Ingress `portal`.
@@setup
Cluster cần có sẵn CRD của Gateway API và một Gateway controller với GatewayClass tên `nginx`.

```bash
kubectl create namespace portal-02
for s in frontend api; do
  kubectl -n portal-02 create deployment $s --image=busybox:1.36 -- sh -c "mkdir -p /www; echo $s > /www/index.html; echo $s > /www/api; httpd -f -p 8080 -h /www"
  kubectl -n portal-02 expose deployment $s --port=80 --target-port=8080
done
openssl req -x509 -nodes -newkey rsa:2048 -days 30 -keyout portal.key -out portal.crt -subj "/CN=portal.example.com" -addext "subjectAltName=DNS:portal.example.com"
kubectl -n portal-02 create secret tls portal-cert --cert=portal.crt --key=portal.key
kubectl -n portal-02 create ingress portal --class=nginx \
  --rule="portal.example.com/api*=api:80,tls=portal-cert" \
  --rule="portal.example.com/*=frontend:80,tls=portal-cert"
```
@@solution
Đọc Ingress trước để lấy host, Secret, đường dẫn và cổng, tránh đoán.

```bash
kubectl -n portal-02 get ingress portal -o yaml
```

Ánh xạ: `spec.tls.secretName` thành `certificateRefs` của listener, `host` thành `hostname`/`hostnames`, `pathType: Prefix` thành `PathPrefix`, `service.name` và `service.port.number` thành `backendRefs`.

```bash
kubectl apply -f - <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: portal-gw
  namespace: portal-02
spec:
  gatewayClassName: nginx
  listeners:
  - name: https
    protocol: HTTPS
    port: 443
    hostname: portal.example.com
    tls:
      mode: Terminate
      certificateRefs:
      - kind: Secret
        name: portal-cert
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: portal-route
  namespace: portal-02
spec:
  parentRefs:
  - name: portal-gw
    sectionName: https
  hostnames:
  - portal.example.com
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /api
    backendRefs:
    - name: api
      port: 80
  - matches:
    - path:
        type: PathPrefix
        value: /
    backendRefs:
    - name: frontend
      port: 80
EOF
```
@@check
```bash
kubectl -n portal-02 describe gateway portal-gw        # Programmed True; listener https có ResolvedRefs True
kubectl -n portal-02 describe httproute portal-route   # Accepted và ResolvedRefs True
GW=$(kubectl -n portal-02 get gateway portal-gw -o jsonpath='{.status.addresses[0].value}')   # nếu trống, dùng địa chỉ Service data plane
curl -sk --resolve portal.example.com:443:$GW https://portal.example.com/      # frontend
curl -sk --resolve portal.example.com:443:$GW https://portal.example.com/api   # api
kubectl -n portal-02 get ingress portal                # vẫn còn
```
@@traps
- Listener HTTPS thiếu khối `tls.certificateRefs` thì Gateway không phục vụ được TLS; chỉ đặt `port: 443` là chưa đủ.
- `backendRefs.port` lấy theo cổng Service (80) như trong Ingress, không lấy cổng 8080 của container.
- Thử bằng `curl -H 'Host: …' https://<IP>` không gửi đúng SNI; dùng `--resolve` để listener có `hostname` nhận được kết nối.

@@@ cka-nw-gateway-05
comp: nw-gateway
level: 2
minutes: 8
title: HTTPRoute không được Gateway dùng chung chấp nhận
context: namespaces `store-07` và `edge-infra`
docs: Gateway API | https://kubernetes.io/docs/concepts/services-networking/gateway/
refs: ckabook-19
@@task
Đội hạ tầng quản lý Gateway `public-gw` trong namespace `edge-infra`. Đội bán hàng đã tạo HTTPRoute `store` trong namespace `store-07` cho host `store.example.com`, nhưng request không tới được Service `store`.

Tìm nguyên nhân và sửa để HTTPRoute `store` được `public-gw` chấp nhận. Không được sửa Gateway `public-gw` và không được chuyển HTTPRoute sang namespace khác.
@@setup
Cluster cần có sẵn CRD của Gateway API và một Gateway controller với GatewayClass tên `nginx`.

```bash
kubectl create namespace edge-infra
kubectl create namespace store-07
kubectl -n store-07 create deployment store --image=busybox:1.36 -- sh -c 'mkdir -p /www; echo store > /www/index.html; httpd -f -p 8080 -h /www'
kubectl -n store-07 expose deployment store --port=8080
kubectl apply -f - <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: public-gw
  namespace: edge-infra
spec:
  gatewayClassName: nginx
  listeners:
  - name: http
    protocol: HTTP
    port: 80
    allowedRoutes:
      namespaces:
        from: Selector
        selector:
          matchLabels:
            expose: public
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: store
  namespace: store-07
spec:
  parentRefs:
  - name: public-gw
  hostnames:
  - store.example.com
  rules:
  - backendRefs:
    - name: store
      port: 8080
EOF
```
@@solution
Xem route trước: `status.parents` không có điều kiện nào thường nghĩa là không controller nào nhận `parentRefs`, do tham chiếu sai Gateway. Ở đây `parentRefs` thiếu `namespace` nên đang trỏ tới `public-gw` trong `store-07`, vốn không tồn tại.

```bash
kubectl -n store-07 get httproute store -o yaml
kubectl -n edge-infra get gateway public-gw -o yaml
```

Gateway còn chỉ nhận route từ namespace có nhãn `expose=public`. Thêm `namespace` vào `parentRefs` và gắn nhãn cho `store-07`.

```bash
kubectl -n store-07 patch httproute store --type=json \
  -p='[{"op":"add","path":"/spec/parentRefs/0/namespace","value":"edge-infra"}]'
kubectl label namespace store-07 expose=public
kubectl -n store-07 describe httproute store
```
@@check
```bash
kubectl -n store-07 describe httproute store   # Parent Ref public-gw ở edge-infra, Accepted True, ResolvedRefs True
GW=$(kubectl -n edge-infra get gateway public-gw -o jsonpath='{.status.addresses[0].value}')   # nếu trống, dùng địa chỉ Service data plane
curl -s -H 'Host: store.example.com' "http://$GW/"   # store
```
@@traps
- Chỉ sửa `parentRefs` mà quên nhãn namespace thì route chuyển sang `Accepted: False` với lý do `NotAllowedByListeners`.
- `parentRefs.namespace` mặc định là namespace của chính HTTPRoute, không tự tìm Gateway cùng tên ở namespace khác.

@@@ cka-nw-gateway-06
comp: nw-gateway
level: 2
minutes: 6
title: Định tuyến riêng cho request mang header thử nghiệm
context: namespace `search-beta`
docs: Gateway API | https://kubernetes.io/docs/concepts/services-networking/gateway/
refs: ckabook-19
@@task
Trong namespace `search-beta` đã có Gateway `search-gw` (listener `http`, cổng 80) và hai Service `search-stable`, `search-next`, cùng cổng 8080.

Tạo HTTPRoute `search` cho host `search.example.com` sao cho:

1. Request có header `x-release-channel` đúng bằng `beta` đi tới `search-next`.
2. Mọi request còn lại đi tới `search-stable`.
@@setup
Cluster cần có sẵn CRD của Gateway API và một Gateway controller với GatewayClass tên `nginx`.

```bash
kubectl create namespace search-beta
for v in stable next; do
  kubectl -n search-beta create deployment search-$v --image=busybox:1.36 -- sh -c "mkdir -p /www; echo $v > /www/index.html; httpd -f -p 8080 -h /www"
  kubectl -n search-beta expose deployment search-$v --port=8080
done
kubectl apply -f - <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: search-gw
  namespace: search-beta
spec:
  gatewayClassName: nginx
  listeners:
  - name: http
    protocol: HTTP
    port: 80
EOF
```
@@solution
Cần hai rule: một rule có điều kiện `headers` trong `matches`, một rule không có `matches` để hứng phần còn lại. Rule khớp cụ thể hơn được ưu tiên.

```bash
kubectl apply -f - <<'EOF'
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: search
  namespace: search-beta
spec:
  parentRefs:
  - name: search-gw
  hostnames:
  - search.example.com
  rules:
  - matches:
    - headers:
      - name: x-release-channel
        value: beta
    backendRefs:
    - name: search-next
      port: 8080
  - backendRefs:
    - name: search-stable
      port: 8080
EOF
```
@@check
```bash
kubectl -n search-beta describe httproute search   # Accepted và ResolvedRefs True
GW=$(kubectl -n search-beta get gateway search-gw -o jsonpath='{.status.addresses[0].value}')   # nếu trống, dùng địa chỉ Service data plane
curl -s -H 'Host: search.example.com' -H 'x-release-channel: beta' "http://$GW/"    # next
curl -s -H 'Host: search.example.com' "http://$GW/"                                 # stable
curl -s -H 'Host: search.example.com' -H 'x-release-channel: alpha' "http://$GW/"   # stable
```
@@traps
- `headers` là một trường của phần tử trong `matches`, không phải một filter; filter chỉ biến đổi request chứ không chọn rule.
- Đặt điều kiện header và một điều kiện khác thành hai phần tử `matches` riêng sẽ thành quan hệ HOẶC, không phải VÀ.
