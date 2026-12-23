@@@ ckad-nw-svc-01
comp: nw-svc
level: 1
minutes: 3
title: Mở Service nội bộ cho một Deployment với cổng khác cổng container
context: namespace `catalog-12`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-21
@@task
Trong namespace `catalog-12` đã có Deployment `price-api` gồm 3 replica, container lắng nghe cổng `8080` và trả về tên Pod.

Tạo Service `price-svc` kiểu `ClusterIP` trong cùng namespace để các Pod khác gọi `http://price-svc` (cổng `80`) thì tới được cổng `8080` của các Pod `price-api`.
@@setup
```bash
kubectl create namespace catalog-12
kubectl -n catalog-12 create deployment price-api --image=busybox:1.36 --replicas=3 \
  -- sh -c 'mkdir -p /www; hostname > /www/index.html; exec httpd -f -p 8080 -h /www'
kubectl -n catalog-12 rollout status deployment/price-api
```
@@solution
`kubectl expose` lấy luôn selector của Deployment, nên không phải tự gõ nhãn. `--port` là cổng của Service, `--target-port` là cổng container đang nghe.

```bash
kubectl -n catalog-12 expose deployment price-api \
  --name=price-svc --port=80 --target-port=8080
```
@@check
```bash
kubectl -n catalog-12 get service price-svc          # TYPE ClusterIP, PORT(S) 80/TCP
kubectl -n catalog-12 get endpointslices -l kubernetes.io/service-name=price-svc   # 3 địa chỉ, cổng 8080
kubectl -n catalog-12 run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://price-svc   # tên một Pod price-api-...
```
@@traps
- Bỏ `--target-port` thì `targetPort` mặc định bằng `--port` là `80`: Service vẫn có endpoint nhưng mọi kết nối bị từ chối.
- Không có `--name` thì Service mang tên `price-api` của Deployment, không đúng tên đề yêu cầu.
@@@ ckad-nw-svc-02
comp: nw-svc
level: 1
minutes: 4
title: Cho phép truy cập một ứng dụng từ ngoài cluster qua cổng cố định
context: namespace `kiosk-04`
docs: Service type NodePort | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-21
@@task
Trong namespace `kiosk-04`, Deployment `menu-board` đang được phục vụ bởi Service `menu-board` kiểu `ClusterIP` ở cổng `80`.

Sửa Service này (không tạo Service mới) thành kiểu `NodePort`, dùng đúng node port `30517`. Cổng `80` của Service và `targetPort` giữ nguyên.
@@setup
```bash
kubectl create namespace kiosk-04
kubectl -n kiosk-04 create deployment menu-board --image=nginx:1.27-alpine --replicas=2
kubectl -n kiosk-04 expose deployment menu-board --port=80 --target-port=80
kubectl -n kiosk-04 rollout status deployment/menu-board
```
@@solution
Một lệnh `patch` đổi được cả `type` lẫn `nodePort`. Danh sách `ports` được trộn theo trường `port`, nên chỉ cần ghi `port: 80` kèm `nodePort`, `targetPort` cũ vẫn còn.

```bash
kubectl -n kiosk-04 patch service menu-board \
  -p '{"spec":{"type":"NodePort","ports":[{"port":80,"nodePort":30517}]}}'
```

Cách khác là `kubectl -n kiosk-04 edit service menu-board`, đổi `type` và thêm `nodePort: 30517` vào mục cổng.
@@check
```bash
kubectl -n kiosk-04 get service menu-board      # NodePort, 80:30517/TCP
NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
kubectl -n kiosk-04 run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://$NODE_IP:30517   # trang chào của nginx
```
@@traps
- Chỉ đổi `type` mà không đặt `nodePort` thì Kubernetes cấp ngẫu nhiên một cổng trong dải 30000-32767, không phải `30517`.
- Đặt `30517` vào trường `port` thay vì `nodePort` làm đổi cổng nội bộ của Service, các Pod đang gọi cổng `80` sẽ lỗi.
@@@ ckad-nw-svc-03
comp: nw-svc
level: 1
minutes: 4
title: Ghi lại các Pod đang thực sự nhận traffic của một Service
context: namespace `ledger-21`
docs: EndpointSlices | https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
refs: ckadbook-21
@@task
Namespace `ledger-21` có nhiều Deployment với tên gần giống nhau và một Service `ledger-read`.

Xác định những Pod nào đang đứng sau Service `ledger-read`. Ghi tên các Pod đó vào tệp `/opt/course/3/backends.txt`, mỗi tên một dòng, và ghi selector của Service theo dạng `key=value` (nhiều cặp thì cách nhau bằng dấu phẩy) vào `/opt/course/3/selector.txt`. Không sửa tài nguyên nào.
@@setup
```bash
kubectl create namespace ledger-21
kubectl -n ledger-21 create deployment ledger-reader --image=nginx:1.27-alpine --replicas=2
kubectl -n ledger-21 create deployment ledger-writer --image=nginx:1.27-alpine --replicas=2
kubectl -n ledger-21 create service clusterip ledger-read --tcp=80:80
kubectl -n ledger-21 set selector service ledger-read app=ledger-reader
kubectl -n ledger-21 rollout status deployment/ledger-reader
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Đọc selector từ Service trước, không đoán theo tên. Sau đó lọc Pod đúng theo selector đó, hoặc đối chiếu với EndpointSlice của Service.

```bash
kubectl -n ledger-21 get service ledger-read -o wide      # cột SELECTOR: app=ledger-reader
echo 'app=ledger-reader' > /opt/course/3/selector.txt
kubectl -n ledger-21 get endpointslices -l kubernetes.io/service-name=ledger-read \
  -o jsonpath='{range .items[*].endpoints[*]}{.targetRef.name}{"\n"}{end}' \
  > /opt/course/3/backends.txt
```
@@check
```bash
cat /opt/course/3/selector.txt     # app=ledger-reader
cat /opt/course/3/backends.txt     # đúng 2 dòng, đều là ledger-reader-...
kubectl -n ledger-21 get pods -l app=ledger-reader -o name   # cùng 2 Pod đó
```
@@traps
- Chọn Pod theo tên Service (`ledger-read`) hoặc theo tiền tố `ledger` dễ lấy nhầm cả Pod của `ledger-writer`.
- `kubectl get pods -o name` in kèm tiền tố `pod/`, còn đề chỉ hỏi tên Pod.
@@@ ckad-nw-svc-04
comp: nw-svc
level: 1
minutes: 4
title: Service có endpoint nhưng mọi kết nối đều bị từ chối
context: namespace `docs-09`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckadbook-21
@@task
Trong namespace `docs-09`, người dùng báo gọi `http://manual` (cổng `80`) bị từ chối, dù các Pod của Deployment `manual` đều đang `Running`.

Sửa để lời gọi đó thành công. Không sửa Deployment, không đổi tên và cổng `80` của Service.
@@setup
```bash
kubectl create namespace docs-09
kubectl -n docs-09 create deployment manual --image=httpd:2.4 --replicas=2
kubectl -n docs-09 expose deployment manual --port=80 --target-port=8000
kubectl -n docs-09 rollout status deployment/manual
```
@@solution
Service đã có endpoint thì selector đúng, nên xem tiếp cổng. So `TargetPort` của Service với cổng tiến trình thật sự nghe: image `httpd:2.4` nghe cổng `80`.

```bash
kubectl -n docs-09 describe service manual        # TargetPort: 8000/TCP, Endpoints có địa chỉ
kubectl -n docs-09 exec deploy/manual -- grep '^Listen' /usr/local/apache2/conf/httpd.conf   # Listen 80
kubectl -n docs-09 patch service manual \
  -p '{"spec":{"ports":[{"port":80,"targetPort":80}]}}'
```
@@check
```bash
kubectl -n docs-09 get endpointslices -l kubernetes.io/service-name=manual    # cổng 80, 2 địa chỉ
kubectl -n docs-09 run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://manual   # It works!
```
@@traps
- Thấy `Endpoints` có địa chỉ rồi kết luận Service đúng: endpoint chỉ chứng tỏ selector khớp Pod Ready, không kiểm cổng có ai nghe.
- Trường `containerPort` chỉ mang tính khai báo, thiếu hay sai đều không cho biết chắc tiến trình nghe cổng nào.
@@@ ckad-nw-svc-05
comp: nw-svc
level: 2
minutes: 6
title: Một Service chung cho hai phiên bản nghe ở hai cổng khác nhau
context: namespace `portal-07`
docs: Service port definitions | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-21
@@task
Trong namespace `portal-07` có hai Deployment `portal-v1` và `portal-v2`. Pod của cả hai mang nhãn `app=portal`, nhưng bản cũ nghe cổng `8080` còn bản mới nghe cổng `9090`. Mỗi container đều đã khai báo cổng của mình với tên `web`.

Tạo một Service duy nhất tên `portal` (cổng `80`) đưa traffic tới Pod của cả hai phiên bản, mỗi Pod đúng cổng của nó. Không sửa Deployment.
@@setup
```bash
kubectl create namespace portal-07
for pair in v1:8080 v2:9090; do
  v=${pair%:*}; p=${pair#*:}
  cat <<EOF | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: portal-$v
  namespace: portal-07
spec:
  replicas: 2
  selector:
    matchLabels: {app: portal, track: $v}
  template:
    metadata:
      labels: {app: portal, track: $v}
    spec:
      containers:
      - name: server
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /www; echo $v > /www/index.html; exec httpd -f -p $p -h /www"]
        ports:
        - name: web
          containerPort: $p
EOF
done
kubectl -n portal-07 rollout status deployment/portal-v1
kubectl -n portal-07 rollout status deployment/portal-v2
```
@@solution
`targetPort` nhận cả tên cổng. Khi đó mỗi Pod được phân giải ra số cổng riêng theo `ports[].name` của nó. Selector chỉ gồm nhãn chung `app=portal` để chọn cả hai bản.

```bash
kubectl -n portal-07 expose deployment portal-v1 --name=portal \
  --port=80 --target-port=web --selector=app=portal
```
@@check
```bash
kubectl -n portal-07 get service portal -o jsonpath='{.spec.selector}{" "}{.spec.ports[0].targetPort}{"\n"}'   # {"app":"portal"} web
kubectl -n portal-07 get endpointslices -l kubernetes.io/service-name=portal   # hai slice, cổng 8080 và 9090
kubectl -n portal-07 run tmp --rm -i --restart=Never --image=busybox:1.36 -- \
  sh -c 'for i in 1 2 3 4 5 6 7 8 9 10; do wget -qO- -T 3 http://portal; done'   # xuất hiện cả v1 và v2
```
@@traps
- Bỏ `--selector` thì `expose` lấy cả nhãn `track=v1`, Service chỉ tới được bản cũ.
- Đặt `targetPort` là số `8080` thì các Pod của `portal-v2` vẫn nằm trong endpoint nhưng từ chối kết nối, lỗi xảy ra chập chờn.
@@@ ckad-nw-svc-06
comp: nw-svc
level: 2
minutes: 6
title: Service hai cổng cho ứng dụng và trang số liệu
context: namespace `edge-15`
docs: Multi-port Services | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-21
@@task
Trong namespace `edge-15`, mỗi Pod của Deployment `gateway` có hai container: ứng dụng web nghe cổng `80` và sidecar xuất số liệu nghe cổng `9100`.

Tạo Service `gateway` kiểu `ClusterIP` có hai cổng:

- cổng tên `http`: cổng `80` tới `80`;
- cổng tên `metrics`: cổng `9100` tới `9100`.
@@setup
```bash
kubectl create namespace edge-15
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gateway
  namespace: edge-15
spec:
  replicas: 2
  selector:
    matchLabels: {app: gateway}
  template:
    metadata:
      labels: {app: gateway}
    spec:
      containers:
      - name: web
        image: nginx:1.27-alpine
      - name: exporter
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /www; echo requests_total 42 > /www/metrics; exec httpd -f -p 9100 -h /www"]
EOF
kubectl -n edge-15 rollout status deployment/gateway
```
@@solution
`kubectl create service clusterip` nhận nhiều `--tcp` và tự đặt selector `app=gateway`, trùng nhãn Pod. Tên cổng do lệnh sinh ra (`80-80`, `9100-9100`) không đúng đề, nên xuất YAML rồi sửa.

```bash
kubectl -n edge-15 create service clusterip gateway --tcp=80:80 --tcp=9100:9100 \
  --dry-run=client -o yaml > gateway-svc.yaml
```

Sửa hai trường `name` trong `gateway-svc.yaml` để được như sau.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: gateway
  namespace: edge-15
spec:
  selector:
    app: gateway
  ports:
  - name: http
    port: 80
    targetPort: 80
  - name: metrics
    port: 9100
    targetPort: 9100
```

```bash
kubectl -n edge-15 apply -f gateway-svc.yaml
```
@@check
```bash
kubectl -n edge-15 get service gateway -o jsonpath='{range .spec.ports[*]}{.name}{" "}{.port}{" "}{.targetPort}{"\n"}{end}'
# http 80 80
# metrics 9100 9100
kubectl -n edge-15 run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://gateway:9100/metrics   # requests_total 42
```
@@traps
- Service có từ hai cổng trở lên thì cổng nào cũng phải có `name`, thiếu một tên là API server từ chối.
- `kubectl expose --port=80,9100` không cho đặt tên `http` và `metrics` theo ý, vẫn phải sửa YAML trước khi nộp.
@@@ ckad-nw-svc-07
comp: nw-svc
level: 2
minutes: 6
title: Cho client nhận trực tiếp địa chỉ từng Pod qua DNS
context: namespace `search-02`
docs: Headless Services | https://kubernetes.io/docs/concepts/services-networking/service/ | DNS for Services and Pods | https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
refs: ckadbook-21
@@task
Trong namespace `search-02`, thư viện client của đội tìm kiếm muốn tự cân bằng tải nên cần DNS trả về địa chỉ IP của từng Pod thuộc Deployment `indexer`, không qua một IP ảo.

1. Tạo Service `indexer-peers` phù hợp, cổng `80`.
2. Từ Pod `client` (đã có sẵn) phân giải tên đầy đủ của Service (cluster domain `cluster.local`) và ghi output vào tệp `/opt/course/7/dns.txt`.
@@setup
```bash
kubectl create namespace search-02
kubectl -n search-02 create deployment indexer --image=nginx:1.27-alpine --replicas=3
kubectl -n search-02 run client --image=busybox:1.36 --command -- sleep 86400
kubectl -n search-02 rollout status deployment/indexer
kubectl -n search-02 wait --for=condition=Ready pod/client
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
```
@@solution
Yêu cầu này là headless Service: `clusterIP: None`, DNS trả một bản ghi A cho mỗi Pod Ready. `kubectl expose` có cờ `--cluster-ip` để tạo luôn.

```bash
kubectl -n search-02 expose deployment indexer --name=indexer-peers \
  --port=80 --cluster-ip=None
kubectl -n search-02 exec client -- \
  nslookup -type=a indexer-peers.search-02.svc.cluster.local > /opt/course/7/dns.txt
```
@@check
```bash
kubectl -n search-02 get service indexer-peers     # CLUSTER-IP là None
kubectl -n search-02 get pods -l app=indexer -o wide   # ba IP của Pod
cat /opt/course/7/dns.txt                          # ba dòng Address trùng ba IP đó (ngoài dòng địa chỉ DNS server)
```
@@traps
- `clusterIP` không sửa được trên Service đã tạo: lỡ tạo Service thường thì phải xoá rồi tạo lại.
- Với headless Service, client kết nối thẳng tới Pod nên `targetPort` không chuyển đổi cổng: client phải gọi đúng cổng container đang nghe.
@@@ ckad-nw-svc-08
comp: nw-svc
level: 2
minutes: 6
title: Lời gọi tới dịch vụ báo cáo lúc được lúc không
context: namespace `report-18`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckadbook-21, ckadbook-09
@@task
Trong namespace `report-18`, gọi `http://report` nhiều lần thì có lần trả về `report-ok`, có lần bị từ chối kết nối. Trong namespace có Deployment `report-web` (phục vụ HTTP ở cổng `8080`) và Deployment `report-worker` (xử lý nền, không phục vụ HTTP).

Sửa để mọi lời gọi qua Service `report` đều thành công. Không xoá, không scale và không sửa Deployment nào.
@@setup
```bash
kubectl create namespace report-18
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-web
  namespace: report-18
spec:
  replicas: 2
  selector:
    matchLabels: {app: report, tier: web}
  template:
    metadata:
      labels: {app: report, tier: web}
    spec:
      containers:
      - name: web
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /www; echo report-ok > /www/index.html; exec httpd -f -p 8080 -h /www"]
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-worker
  namespace: report-18
spec:
  replicas: 2
  selector:
    matchLabels: {app: report, tier: worker}
  template:
    metadata:
      labels: {app: report, tier: worker}
    spec:
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sleep", "86400"]
---
apiVersion: v1
kind: Service
metadata:
  name: report
  namespace: report-18
spec:
  selector:
    app: report
  ports:
  - port: 80
    targetPort: 8080
EOF
kubectl -n report-18 rollout status deployment/report-web
kubectl -n report-18 rollout status deployment/report-worker
```
@@solution
Lỗi chập chờn thường do chỉ một phần endpoint hỏng. Đối chiếu danh sách endpoint với Pod: nếu có Pod của `report-worker` thì selector quá rộng.

```bash
kubectl -n report-18 get endpointslices -l kubernetes.io/service-name=report   # 4 địa chỉ
kubectl -n report-18 get pods -o wide --show-labels
```

Thêm nhãn `tier=web` vào selector của Service. `kubectl set selector` thay toàn bộ selector nên phải ghi đủ cả hai cặp.

```bash
kubectl -n report-18 set selector service report 'app=report,tier=web'
```
@@check
```bash
kubectl -n report-18 get endpointslices -l kubernetes.io/service-name=report   # còn 2 địa chỉ của report-web
kubectl -n report-18 run tmp --rm -i --restart=Never --image=busybox:1.36 -- \
  sh -c 'for i in 1 2 3 4 5 6 7 8; do wget -qO- -T 3 http://report; done'   # 8 dòng report-ok, không có lỗi
```
@@traps
- `set selector` với riêng `tier=web` làm mất điều kiện `app=report`: Service sẽ chọn mọi Pod web khác trong namespace.
- Gọi thử một lần thấy được rồi dừng: với lỗi chập chờn phải gọi nhiều lần hoặc đếm endpoint.
@@@ ckad-nw-svc-09
comp: nw-svc
level: 2
minutes: 6
title: Cho ứng dụng gọi dịch vụ ở namespace khác mà không đổi địa chỉ
context: namespaces `shop-front` và `warehouse`
docs: Service type ExternalName | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-21, kuar-07
@@task
Deployment `storefront` trong namespace `shop-front` được cấu hình cứng để gọi `http://inventory:8080`. Dịch vụ kho hàng đã được chuyển sang namespace `warehouse`, nơi có Service `inventory` cổng `8080`. Log của `storefront` đang báo lỗi.

Làm cho tên `inventory` trong `shop-front` trỏ tới dịch vụ ở `warehouse` bằng cơ chế DNS của Service (cluster domain `cluster.local`). Không sửa Deployment `storefront` và không tạo thêm Pod.
@@setup
```bash
kubectl create namespace shop-front
kubectl create namespace warehouse
kubectl -n warehouse create deployment inventory --image=busybox:1.36 \
  -- sh -c 'mkdir -p /www; echo stock-ok > /www/index.html; exec httpd -f -p 8080 -h /www'
kubectl -n warehouse expose deployment inventory --port=8080 --target-port=8080
kubectl -n shop-front create deployment storefront --image=busybox:1.36 \
  -- sh -c 'while true; do wget -qO- -T 2 http://inventory:8080 || echo loi-ket-noi; sleep 5; done'
kubectl -n warehouse rollout status deployment/inventory
kubectl -n shop-front rollout status deployment/storefront
```
@@solution
Tên ngắn `inventory` chỉ tìm trong namespace của Pod gọi. Một Service kiểu `ExternalName` cùng tên trong `shop-front` sẽ trả CNAME sang tên đầy đủ của Service ở `warehouse`.

```bash
kubectl -n shop-front create service externalname inventory \
  --external-name=inventory.warehouse.svc.cluster.local
```
@@check
```bash
kubectl -n shop-front get service inventory      # TYPE ExternalName, EXTERNAL-IP là inventory.warehouse.svc.cluster.local
kubectl -n shop-front logs deploy/storefront --tail=3   # sau vài giây in stock-ok
```
@@traps
- `externalName` phải là tên DNS đầy đủ của đích; ghi `inventory.warehouse` hoặc một địa chỉ IP thì CNAME không phân giải đúng như mong muốn.
- `ExternalName` chỉ là bản ghi DNS, không chuyển đổi cổng: client vẫn phải gọi đúng cổng `8080` mà Service đích mở.
@@@ ckad-nw-svc-10
comp: nw-svc
level: 2
minutes: 5
title: Giữ mỗi client ở cùng một Pod trong một khoảng thời gian
context: namespace `cart-33`
docs: Virtual IPs and Service Proxies | https://kubernetes.io/docs/reference/networking/virtual-ips/
refs: ckadbook-21
@@task
Ứng dụng giỏ hàng trong namespace `cart-33` (Deployment `basket`, 3 replica, cổng `8080`) giữ phiên trong bộ nhớ, nên các request từ cùng một địa chỉ IP client phải tới cùng một Pod.

Tạo Service `basket` kiểu `ClusterIP`, cổng `80` tới `8080`, có session affinity theo IP client với thời hạn `900` giây.
@@setup
```bash
kubectl create namespace cart-33
kubectl -n cart-33 create deployment basket --image=busybox:1.36 --replicas=3 \
  -- sh -c 'mkdir -p /www; hostname > /www/index.html; exec httpd -f -p 8080 -h /www'
kubectl -n cart-33 rollout status deployment/basket
```
@@solution
`kubectl expose` đặt được kiểu affinity bằng `--session-affinity`, nhưng không có cờ cho thời hạn. Tạo Service trước rồi `patch` thêm `sessionAffinityConfig`.

```bash
kubectl -n cart-33 expose deployment basket --port=80 --target-port=8080 \
  --session-affinity=ClientIP
kubectl -n cart-33 patch service basket \
  -p '{"spec":{"sessionAffinityConfig":{"clientIP":{"timeoutSeconds":900}}}}'
```
@@check
```bash
kubectl -n cart-33 get service basket -o jsonpath='{.spec.sessionAffinity} {.spec.sessionAffinityConfig.clientIP.timeoutSeconds}{"\n"}'   # ClientIP 900
kubectl -n cart-33 run tmp --rm -i --restart=Never --image=busybox:1.36 -- \
  sh -c 'for i in 1 2 3 4 5 6; do wget -qO- -T 3 http://basket; done'   # 6 dòng cùng một tên Pod
```
@@traps
- Chỉ đặt `sessionAffinity: ClientIP` thì thời hạn mặc định là `10800` giây, không đúng yêu cầu `900`.
- Giá trị là `ClientIP` đúng chữ hoa chữ thường; `clientIP` chỉ là tên khối cấu hình trong `sessionAffinityConfig`.
@@@ ckad-nw-svc-11
comp: nw-svc
level: 3
minutes: 10
title: Dịch vụ đơn hàng không trả lời sau đợt chỉnh cấu hình
context: namespace `orders-41`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/ | Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-21, ckadbook-14
@@task
Trong namespace `orders-41`, gọi `http://orders` (cổng `80`) không nhận được phản hồi. Deployment `orders` phải có 3 replica, ứng dụng trong container nghe cổng `8080` và trả về `orders-ok` ở đường dẫn `/`.

Tìm và sửa mọi lỗi để lời gọi thành công và cả 3 Pod đều nhận traffic. Giữ lại readiness probe, không đổi lệnh chạy của container, không đổi tên Service và Deployment.
@@setup
```bash
kubectl create namespace orders-41
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders
  namespace: orders-41
spec:
  replicas: 3
  selector:
    matchLabels: {app: orders}
  template:
    metadata:
      labels: {app: orders}
    spec:
      containers:
      - name: api
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /www; echo orders-ok > /www/index.html; exec httpd -f -p 8080 -h /www"]
        readinessProbe:
          httpGet: {path: /, port: 8081}
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: orders
  namespace: orders-41
spec:
  selector:
    app: order
  ports:
  - port: 80
    targetPort: 80
EOF
```
@@solution
Đi từ Service vào Pod: endpoint, selector, trạng thái Ready, rồi cổng. Ở đây có ba lỗi che nhau nên sau mỗi lần sửa phải kiểm lại.

```bash
kubectl -n orders-41 describe service orders          # Selector app=order, TargetPort 80, không có endpoint
kubectl -n orders-41 get pods --show-labels           # nhãn app=orders, READY 0/1
kubectl -n orders-41 describe pod -l app=orders       # Readiness probe failed: ... :8081 ... connection refused
```

Sửa selector và `targetPort` của Service.

```bash
kubectl -n orders-41 set selector service orders app=orders
kubectl -n orders-41 patch service orders \
  -p '{"spec":{"ports":[{"port":80,"targetPort":8080}]}}'
```

Sửa cổng của readiness probe từ `8081` thành `8080`, rồi chờ rollout xong.

```bash
kubectl -n orders-41 patch deployment orders --type=json \
  -p '[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":8080}]'
kubectl -n orders-41 rollout status deployment/orders
```
@@check
```bash
kubectl -n orders-41 get pods                                  # 3 Pod 1/1 Running
kubectl -n orders-41 get endpointslices -l kubernetes.io/service-name=orders   # 3 địa chỉ, cổng 8080
kubectl -n orders-41 run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://orders   # orders-ok
```
@@traps
- Sửa selector xong thấy Pod `Running` là dừng: Pod chưa Ready không được đưa vào phục vụ, phải nhìn cột `READY`.
- Xoá readiness probe làm Service chạy được nhưng vi phạm yêu cầu của đề.
- Sửa nhãn trực tiếp trên Pod cho khớp `app=order` sẽ khiến ReplicaSet coi Pod đó không còn thuộc mình và tạo Pod khác.
@@@ ckad-nw-svc-12
comp: nw-svc
level: 3
minutes: 10
title: Đưa một máy chủ cũ vào DNS của cluster dưới tên một Service
context: namespaces `sales-26` và `dc-legacy`
docs: Services without selectors | https://kubernetes.io/docs/concepts/services-networking/service/ | EndpointSlices | https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
refs: ckadbook-21
@@task
Ứng dụng trong namespace `sales-26` cần gọi một máy chủ CRM cũ được vận hành riêng. Máy chủ này nghe HTTP ở cổng `8080`; địa chỉ IPv4 của nó ghi trong tệp `/opt/course/12/crm-ip.txt`. Hãy coi nó như máy ngoài cluster: không tạo Service hay đổi nhãn ở namespace `dc-legacy`.

Trong `sales-26`, tạo Service `legacy-crm` không có selector, cổng tên `http`, `80` tới `8080`, và khai báo thủ công EndpointSlice `legacy-crm-1` để `http://legacy-crm` tới được máy chủ đó.
@@setup
```bash
kubectl create namespace dc-legacy
kubectl create namespace sales-26
kubectl -n dc-legacy run crm-server --image=busybox:1.36 --command -- \
  sh -c 'mkdir -p /www; echo crm-legacy > /www/index.html; exec httpd -f -p 8080 -h /www'
kubectl -n dc-legacy wait --for=condition=Ready pod/crm-server
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
kubectl -n dc-legacy get pod crm-server -o jsonpath='{.status.podIP}' > /opt/course/12/crm-ip.txt
```
@@solution
Service không có selector thì Kubernetes không tự tạo EndpointSlice. Ta tự viết, nối với Service bằng nhãn `kubernetes.io/service-name`; tên cổng trong EndpointSlice phải trùng tên cổng của Service. Lệnh `create service` luôn thêm selector nên viết YAML, dùng heredoc để chèn địa chỉ IP đọc từ tệp.

```bash
CRM_IP=$(cat /opt/course/12/crm-ip.txt)
cat <<EOF | kubectl apply -f -
apiVersion: v1
kind: Service
metadata:
  name: legacy-crm
  namespace: sales-26
spec:
  ports:
  - name: http
    port: 80
    targetPort: 8080
---
apiVersion: discovery.k8s.io/v1
kind: EndpointSlice
metadata:
  name: legacy-crm-1
  namespace: sales-26
  labels:
    kubernetes.io/service-name: legacy-crm
addressType: IPv4
ports:
- name: http
  protocol: TCP
  port: 8080
endpoints:
- addresses:
  - "$CRM_IP"
EOF
```
@@check
```bash
kubectl -n sales-26 get service legacy-crm -o jsonpath='{.spec.selector}'   # không in gì
kubectl -n sales-26 get endpointslices -l kubernetes.io/service-name=legacy-crm   # legacy-crm-1, cổng 8080, đúng IP
kubectl -n sales-26 run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://legacy-crm   # crm-legacy
```
@@traps
- Thiếu nhãn `kubernetes.io/service-name` thì EndpointSlice vẫn được tạo nhưng không thuộc Service nào, lời gọi thất bại.
- Tên cổng ở EndpointSlice khác tên `http` của Service thì traffic không được chuyển tới máy chủ.
- `port` trong EndpointSlice là cổng thật của máy đích (`8080`), không phải cổng `80` của Service.
@@@ ckad-nw-svc-13
comp: nw-svc
level: 2
minutes: 6
title: Expose Deployment qua ClusterIP và NodePort
context: namespace `titan`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
@@task
Làm việc trong namespace `titan` (tạo nếu chưa có). Ứng dụng web cần được truy cập nội bộ qua ClusterIP và từ ngoài cluster qua NodePort cố định — sau đó kiểm chứng từ trong cluster bằng pod tạm.

1. Tạo namespace `titan` và Deployment `hello` dùng image `nginx:1.27-alpine`, `replicas: 2`, container port `80`.
2. Expose `hello` thành Service ClusterIP tên `hello-svc`, port `80`.
3. Tạo thêm Service NodePort tên `hello-np`, port `80`, `nodePort: 30080`.
4. Kiểm chứng từ trong cluster: pod tạm busybox chạy `wget -qO- http://hello-svc` phải trả về trang chào mừng của nginx.
@@hints
- `kubectl expose deploy hello --name=hello-svc --port=80` cho ClusterIP; thêm `--type=NodePort` cho service thứ hai.
- `kubectl expose` không đặt được nodePort cụ thể — generate YAML với `--dry-run=client -o yaml` rồi thêm `nodePort: 30080` (dải hợp lệ 30000–32767).
- Pod tạm dùng một lần: `kubectl run tmp --image=busybox:1.36 --rm -it --restart=Never -- wget -qO- <url>`.
@@solution
```bash
kubectl create ns titan
kubectl create deploy hello --image=nginx:1.27-alpine --replicas=2 --port=80 -n titan

# ClusterIP:
kubectl expose deploy hello --name=hello-svc --port=80 -n titan

# NodePort với nodePort cố định — generate rồi thêm field:
kubectl expose deploy hello --name=hello-np --port=80 --type=NodePort -n titan --dry-run=client -o yaml > np.yaml
```

`np.yaml` hoàn chỉnh sau khi thêm `nodePort`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: hello-np
  namespace: titan
spec:
  type: NodePort
  selector:
    app: hello
  ports:
  - port: 80
    targetPort: 80
    nodePort: 30080
```

```bash
kubectl apply -f np.yaml

# Test từ trong cluster:
kubectl run tmp --image=busybox:1.36 --rm -it --restart=Never -n titan -- wget -qO- http://hello-svc
```
@@check
```bash
kubectl get svc -n titan
# hello-svc   ClusterIP   ...   80/TCP
# hello-np    NodePort    ...   80:30080/TCP

kubectl get endpoints hello-svc -n titan
# 2 địa chỉ IP (2 pod của deployment) — KHÔNG rỗng

# Kết quả wget từ pod tạm chứa:
# <title>Welcome to nginx!</title>

# Nếu truy cập được node (ví dụ minikube/kind):
# curl http://<node-ip>:30080  → cùng trang chào nginx
```
@@traps
- `kubectl expose --type=NodePort` để cluster tự chọn cổng; không thêm `nodePort: 30080` vào YAML là sai yêu cầu cổng cố định.
- Chạy `wget` từ máy làm bài tới tên `hello-svc` sẽ không phân giải được; tên Service chỉ có nghĩa bên trong cluster.
@@@ ckad-nw-svc-14
comp: nw-svc
level: 2
minutes: 6
title: Debug Service không có endpoints (selector sai)
context: namespace `orion`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
@@task
Làm việc trong namespace `orion` (tạo nếu chưa có). Team triển khai Deployment `payments` nhưng Service phía trước (được apply từ manifest dưới đây) không nhận được traffic. Nhiệm vụ: dựng lại hiện trạng, chẩn đoán và sửa.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: payments-svc
  namespace: orion
spec:
  selector:
    app: payment
  ports:
  - port: 80
    targetPort: 80
```

1. Tạo Deployment `payments` dùng image `nginx:1.27-alpine`, `replicas: 2` trong namespace `orion`, và apply Service đúng như manifest trong đề.
2. Xác nhận triệu chứng: từ pod tạm, `wget -qO- --timeout=2 http://payments-svc` thất bại.
3. Chẩn đoán nguyên nhân bằng cách so sánh endpoints của Service với labels thực tế của pod.
4. Sửa Service (KHÔNG xóa/sửa Deployment) để traffic hoạt động, rồi kiểm chứng lại.
@@hints
- `kubectl get endpoints payments-svc -n orion` — endpoints rỗng nghĩa là selector không khớp label pod nào.
- So sánh với label thật: `kubectl get pods -n orion --show-labels` (deployment tạo bởi `kubectl create deploy` có label `app=<tên>`).
- Sửa nhanh bằng `kubectl edit svc` hoặc `kubectl patch svc`.
@@solution
Dựng hiện trạng:

```bash
kubectl create deploy payments --image=nginx:1.27-alpine --replicas=2 -n orion
kubectl apply -f payments-svc.yaml     # manifest trong đề

# Triệu chứng:
kubectl run tmp --image=busybox:1.36 --rm -it --restart=Never -n orion -- \
  wget -qO- --timeout=2 http://payments-svc
# wget: download timed out
```

Chẩn đoán — quy trình chuẩn khi Service "chết":

```bash
kubectl get endpoints payments-svc -n orion
# ENDPOINTS = <none>   ← dấu hiệu selector sai

kubectl get pods -n orion --show-labels | grep payments
# label thật của pod: app=payments  (selector trong Service lại là app=payment — thiếu chữ s)
```

Sửa selector của Service (không đụng Deployment):

```bash
kubectl patch svc payments-svc -n orion -p '{"spec":{"selector":{"app":"payments"}}}'
# hoặc: kubectl edit svc payments-svc -n orion  → sửa app: payment thành app: payments
```
@@check
```bash
kubectl get endpoints payments-svc -n orion
# ENDPOINTS có 2 địa chỉ IP:80 — không còn rỗng

kubectl run tmp --image=busybox:1.36 --rm -it --restart=Never -n orion -- \
  wget -qO- --timeout=2 http://payments-svc
# <title>Welcome to nginx!</title>   ← Service đã nhận traffic

kubectl get svc payments-svc -n orion -o jsonpath='{.spec.selector}'
# {"app":"payments"}
```
@@traps
- Sửa label của Deployment cho khớp Service là trái yêu cầu; chỉ đổi `spec.selector` của Service thành `app: payments`.
- `kubectl get svc` vẫn cho thấy Service bình thường (có ClusterIP); phải xem endpoints mới thấy danh sách rỗng.
