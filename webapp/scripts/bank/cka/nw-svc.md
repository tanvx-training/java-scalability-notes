@@@ cka-nw-svc-01
comp: nw-svc
level: 1
minutes: 3
title: Đưa một Deployment ra trong cluster ở cổng khác cổng ứng dụng
context: namespace `catalog-02`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckabook-17
@@task
Trong namespace `catalog-02` có Deployment `catalog` (3 replica, container nghe cổng 80).

Tạo Service `catalog-svc` kiểu ClusterIP, nhận ở cổng 8080 và chuyển tới cổng 80 của các Pod thuộc Deployment đó. Sau đó ghi ClusterIP của Service vào `/opt/course/4/cluster-ip.txt`.
@@setup
```bash
kubectl create namespace catalog-02
kubectl -n catalog-02 create deployment catalog --image=nginx:1.27-alpine --replicas=3 --port=80
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
`kubectl expose` lấy sẵn selector từ Deployment nên không phải gõ nhãn; chỉ cần chỉ rõ tên, cổng của Service và cổng đích.

```bash
kubectl -n catalog-02 expose deployment catalog --name=catalog-svc --port=8080 --target-port=80
kubectl -n catalog-02 get svc catalog-svc -o jsonpath='{.spec.clusterIP}' > /opt/course/4/cluster-ip.txt
```
@@check
```bash
kubectl -n catalog-02 get svc catalog-svc                                              # ClusterIP, 8080/TCP
kubectl -n catalog-02 get endpointslice -l kubernetes.io/service-name=catalog-svc      # 3 địa chỉ, cổng 80
kubectl -n catalog-02 run t --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://catalog-svc:8080   # trang chào của nginx
cat /opt/course/4/cluster-ip.txt
```
@@traps
- Bỏ `--target-port` thì cổng đích mặc định bằng 8080, Service vẫn có endpoint nhưng mọi kết nối bị từ chối.
- `kubectl create service clusterip catalog-svc` đặt selector `app=catalog-svc`, không khớp Pod nào nên EndpointSlice rỗng.

@@@ cka-nw-svc-02
comp: nw-svc
level: 1
minutes: 4
title: Mở một Service nội bộ ra ngoài node ở cổng cố định
context: namespace `portal-06`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckabook-17
@@task
Service `portal` trong namespace `portal-06` hiện là ClusterIP, cổng 80. Đổi chính Service này thành kiểu NodePort với `nodePort` là `31180`, giữ nguyên tên, cổng và selector.

Ghi địa chỉ InternalIP của một node bất kỳ kèm cổng, dạng `<IP>:31180`, vào `/opt/course/5/url.txt`.
@@setup
```bash
kubectl create namespace portal-06
kubectl -n portal-06 create deployment portal --image=nginx:1.27-alpine --replicas=2
kubectl -n portal-06 expose deployment portal --port=80
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Sửa tại chỗ bằng một lệnh `patch`: đổi `type` và gán `nodePort` cho đúng mục cổng 80. Với strategic merge patch, `port` là khoá để gộp nên các trường còn lại được giữ.

```bash
kubectl -n portal-06 patch svc portal -p '{"spec":{"type":"NodePort","ports":[{"port":80,"nodePort":31180}]}}'
IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
echo "$IP:31180" > /opt/course/5/url.txt
```
@@check
```bash
kubectl -n portal-06 get svc portal        # TYPE NodePort, PORT(S) 80:31180/TCP
cat /opt/course/5/url.txt
curl -m 3 "http://$(cat /opt/course/5/url.txt)"   # trang chào của nginx; chạy từ một node
```
@@traps
- `kubectl expose` không có cờ đặt `nodePort`; tạo mới bằng nó rồi quên sửa thì được một cổng ngẫu nhiên, không phải `31180`.
- Xoá Service rồi tạo lại bằng `kubectl create service nodeport portal` làm selector và ClusterIP bị đặt lại, rủi ro lệch với yêu cầu giữ nguyên.

@@@ cka-nw-svc-03
comp: nw-svc
level: 2
minutes: 7
title: LoadBalancer giữ IP nguồn của client và dính phiên
context: namespace `shop-08`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckabook-17
@@task
Trong namespace `shop-08` có Deployment `storefront` (container nghe cổng 80). Tạo Service `storefront-lb` thoả:

- kiểu LoadBalancer, cổng 80 tới cổng 80 của Pod;
- giữ nguyên địa chỉ IP nguồn của client (chỉ chuyển tới Pod trên chính node nhận lưu lượng);
- các request từ cùng một client IP đi về cùng một Pod, thời hạn 600 giây.

Ghi `healthCheckNodePort` của Service vào `/opt/course/6/hc-port.txt`. Cluster tập không có bộ cấp load balancer thì `EXTERNAL-IP` ở trạng thái `<pending>` là chấp nhận được.
@@setup
```bash
kubectl create namespace shop-08
kubectl -n shop-08 create deployment storefront --image=nginx:1.27-alpine --replicas=2 --port=80
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
Tạo Service bằng `expose`, rồi bổ sung hai thứ lệnh này không có cờ tiện dùng: `externalTrafficPolicy: Local` và cấu hình session affinity.

```bash
kubectl -n shop-08 expose deployment storefront --name=storefront-lb \
  --type=LoadBalancer --port=80 --target-port=80
kubectl -n shop-08 patch svc storefront-lb -p '{"spec":{"externalTrafficPolicy":"Local","sessionAffinity":"ClientIP","sessionAffinityConfig":{"clientIP":{"timeoutSeconds":600}}}}'
kubectl -n shop-08 get svc storefront-lb -o jsonpath='{.spec.healthCheckNodePort}' > /opt/course/6/hc-port.txt
```
@@check
```bash
kubectl -n shop-08 get svc storefront-lb -o jsonpath='{.spec.type} {.spec.externalTrafficPolicy} {.spec.sessionAffinity} {.spec.sessionAffinityConfig.clientIP.timeoutSeconds}'   # LoadBalancer Local ClientIP 600
cat /opt/course/6/hc-port.txt   # một cổng trong dải NodePort
kubectl -n shop-08 get endpointslice -l kubernetes.io/service-name=storefront-lb   # 2 địa chỉ
```
@@traps
- `healthCheckNodePort` chỉ được cấp khi Service là LoadBalancer với `externalTrafficPolicy: Local`; đọc trước khi patch sẽ được tệp rỗng.
- Với `Local`, node không có Pod của Service sẽ không chuyển tiếp lưu lượng từ ngoài vào; thử NodePort trên node đó bị hết thời gian chờ là đúng thiết kế.

@@@ cka-nw-svc-04
comp: nw-svc
level: 2
minutes: 7
title: Đặt tên trong cluster cho cơ sở dữ liệu nằm ngoài cluster
context: namespace `billing-07`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
docs: EndpointSlices | https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
refs: ckabook-17
@@task
Một PostgreSQL chạy ngoài cluster ở `192.0.2.40:5432`. Ứng dụng trong namespace `billing-07` phải truy cập nó qua tên `legacy-db`, cổng 5432.

Tạo Service `legacy-db` (ClusterIP, không có selector, tên cổng `pg`) và một EndpointSlice tên `legacy-db-1` trỏ tới địa chỉ trên.
@@setup
```bash
kubectl create namespace billing-07
```
@@solution
Service không selector thì Kubernetes không tự tạo EndpointSlice; bạn tự tạo và nối nó với Service bằng label `kubernetes.io/service-name`. Cả hai viết tay vì `kubectl create service` luôn gắn selector.

```bash
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Service
metadata:
  name: legacy-db
  namespace: billing-07
spec:
  ports:
  - name: pg
    protocol: TCP
    port: 5432
    targetPort: 5432
---
apiVersion: discovery.k8s.io/v1
kind: EndpointSlice
metadata:
  name: legacy-db-1
  namespace: billing-07
  labels:
    kubernetes.io/service-name: legacy-db
addressType: IPv4
ports:
- name: pg
  protocol: TCP
  port: 5432
endpoints:
- addresses:
  - "192.0.2.40"
EOF
```
@@check
```bash
kubectl -n billing-07 get svc legacy-db -o jsonpath='{.spec.selector}'          # không in gì
kubectl -n billing-07 get endpointslice -l kubernetes.io/service-name=legacy-db # legacy-db-1, cổng 5432, 192.0.2.40
kubectl -n billing-07 describe svc legacy-db                                    # Endpoints: 192.0.2.40:5432
```
@@traps
- Thiếu label `kubernetes.io/service-name` thì EndpointSlice vẫn tạo được nhưng không gắn với Service nào, `describe svc` không thấy endpoint.
- Tên cổng trong EndpointSlice phải trùng tên cổng của Service (`pg`); lệch tên thì lưu lượng không được chuyển tới địa chỉ đó.

@@@ cka-nw-svc-05
comp: nw-svc
level: 2
minutes: 7
title: Cấp tên DNS riêng cho từng Pod của một StatefulSet
context: namespace `quorum-11`
docs: StatefulSets | https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
docs: DNS for Services and Pods | https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
refs: ckabook-17
@@task
Trong namespace `quorum-11`, StatefulSet `member` (3 replica, `serviceName: member-hl`, container nghe cổng 80) đang chạy nhưng Service `member-hl` chưa tồn tại.

1. Tạo headless Service `member-hl` cổng 80 cho StatefulSet này.
2. Từ Pod `toolbox` trong cùng namespace, phân giải tên đầy đủ của riêng Pod `member-1` và ghi toàn bộ kết quả `nslookup` vào `/opt/course/7/member-1.txt`.
@@setup
```bash
kubectl create namespace quorum-11
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: StatefulSet
metadata: {name: member, namespace: quorum-11}
spec:
  serviceName: member-hl
  replicas: 3
  selector: {matchLabels: {app: member}}
  template:
    metadata: {labels: {app: member}}
    spec:
      containers:
      - name: web
        image: nginx:1.27-alpine
        ports: [{containerPort: 80}]
EOF
kubectl -n quorum-11 run toolbox --image=busybox:1.36 --command -- sleep 86400
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
```
@@solution
Headless Service là Service có `clusterIP: None`; tên của nó trùng `serviceName` của StatefulSet thì mỗi Pod có bản ghi `<pod>.<service>.<namespace>.svc.cluster.local`. `kubectl expose` không nhận StatefulSet nên viết YAML.

```bash
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Service
metadata:
  name: member-hl
  namespace: quorum-11
spec:
  clusterIP: None
  selector:
    app: member
  ports:
  - port: 80
    targetPort: 80
EOF
kubectl -n quorum-11 exec toolbox -- nslookup member-1.member-hl.quorum-11.svc.cluster.local \
  > /opt/course/7/member-1.txt
```
@@check
```bash
kubectl -n quorum-11 get svc member-hl                  # CLUSTER-IP None
cat /opt/course/7/member-1.txt                          # có tên đầy đủ và một địa chỉ
kubectl -n quorum-11 get pod member-1 -o jsonpath='{.status.podIP}'   # trùng địa chỉ trong tệp
```
@@traps
- Đặt tên Service khác `member-hl` thì headless Service vẫn trả IP các Pod nhưng không có bản ghi riêng cho `member-1`; `serviceName` của StatefulSet không sửa được.
- `clusterIP` không đổi được sau khi tạo: lỡ tạo ClusterIP thường thì phải xoá Service rồi tạo lại.

@@@ cka-nw-svc-06
comp: nw-svc
level: 3
minutes: 9
title: Service checkout không trả lời dù các Pod đều đang Running
context: namespace `pay-15`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckabook-17
@@task
Trong namespace `pay-15`, gọi Service `checkout` cổng 80 không nhận được trả lời. Ứng dụng là nginx, trang gốc `/` là địa chỉ dùng để kiểm tra sức khoẻ.

1. Sửa để Service phục vụ được từ cả 3 Pod của Deployment `checkout`. Giữ nguyên label của Pod và vẫn phải có readiness probe.
2. Ghi IP các endpoint của Service sau khi sửa vào `/opt/course/8/endpoints.txt`, mỗi IP một dòng.
@@setup
```bash
kubectl create namespace pay-15
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: checkout, namespace: pay-15}
spec:
  replicas: 3
  selector: {matchLabels: {app: checkout}}
  template:
    metadata: {labels: {app: checkout}}
    spec:
      containers:
      - name: web
        image: nginx:1.27-alpine
        readinessProbe:
          httpGet: {path: /healthz, port: 80}
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata: {name: checkout, namespace: pay-15}
spec:
  selector: {app: checkout-api}
  ports: [{port: 80, targetPort: 80}]
EOF
sudo mkdir -p /opt/course/8 && sudo chown "$USER" /opt/course/8
```
@@solution
Bắt đầu từ EndpointSlice, rồi so selector của Service với label Pod, sau đó nhìn cột `READY`.

```bash
kubectl -n pay-15 get endpointslice -l kubernetes.io/service-name=checkout
kubectl -n pay-15 get svc checkout -o wide
kubectl -n pay-15 get pod --show-labels
```

Selector `app=checkout-api` không khớp label `app=checkout`. Đề yêu cầu giữ label Pod nên sửa Service.

```bash
kubectl -n pay-15 set selector service checkout app=checkout
kubectl -n pay-15 get pod
kubectl -n pay-15 describe pod -l app=checkout | grep -i 'readiness probe failed'
```

Pod vẫn `0/1` vì probe gọi `/healthz` và nhận 404. Đổi `path` thành `/` rồi chờ rollout.

```bash
kubectl -n pay-15 patch deployment checkout -p '{"spec":{"template":{"spec":{"containers":[{"name":"web","readinessProbe":{"httpGet":{"path":"/","port":80}}}]}}}}'
kubectl -n pay-15 rollout status deployment checkout
kubectl -n pay-15 get endpointslice -l kubernetes.io/service-name=checkout \
  -o jsonpath='{range .items[*].endpoints[*]}{.addresses[0]}{"\n"}{end}' > /opt/course/8/endpoints.txt
```
@@check
```bash
kubectl -n pay-15 get deployment checkout          # READY 3/3
cat /opt/course/8/endpoints.txt                    # 3 dòng, trùng IP trong kubectl -n pay-15 get pod -o wide
kubectl -n pay-15 run t --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://checkout   # trang chào của nginx
```
@@traps
- Sửa selector xong EndpointSlice đã có địa chỉ nhưng ở trạng thái chưa ready, Service vẫn không trả lời; dừng ở đó là mới sửa một nửa.
- Ghi tệp endpoint trước khi rollout xong sẽ lẫn IP của Pod cũ sắp bị xoá.

@@@ cka-nw-svc-07
comp: nw-svc
level: 3
minutes: 10
title: Service cart lúc được lúc lỗi sau khi thêm phiên bản mới
context: namespace `cart-19`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckabook-17
@@task
Trong namespace `cart-19`, Service `cart` (cổng 80) chia lưu lượng cho hai Deployment `cart-v1` và `cart-v2`, cả hai mang label `app=cart`. Từ khi triển khai `cart-v2`, một phần request bị `connection refused`. Theo đội phát triển, `v1` nghe cổng 80 còn `v2` nghe cổng 8080, và điều này không được thay đổi.

Sửa để mọi request tới `cart:80` đều thành công và cả hai phiên bản cùng nhận lưu lượng. Chỉ dùng một Service là `cart`.
@@setup
```bash
kubectl create namespace cart-19
for v in v1:80 v2:8080; do
  ver=${v%:*}; port=${v#*:}
  kubectl apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata: {name: cart-$ver, namespace: cart-19}
spec:
  replicas: 2
  selector: {matchLabels: {app: cart, ver: $ver}}
  template:
    metadata: {labels: {app: cart, ver: $ver}}
    spec:
      containers:
      - name: app
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /www && echo $ver > /www/index.html && httpd -f -p $port -h /www"]
        ports: [{containerPort: $port}]
EOF
done
kubectl -n cart-19 create service clusterip cart --tcp=80:80
kubectl -n cart-19 run client --image=busybox:1.36 --command -- sleep 86400
```
@@solution
Endpoint đủ bốn Pod nhưng Service chuyển tất cả về cổng 80, nên request rơi vào `v2` bị từ chối.

```bash
kubectl -n cart-19 describe svc cart
kubectl -n cart-19 get pod -l app=cart -o wide
```

`targetPort` nhận được tên cổng, và mỗi Pod tự phân giải tên đó ra số của mình. Đặt cùng tên `http` cho cổng ở cả hai Deployment rồi trỏ Service vào tên này.

```bash
kubectl -n cart-19 patch deployment cart-v1 -p '{"spec":{"template":{"spec":{"containers":[{"name":"app","ports":[{"containerPort":80,"name":"http"}]}]}}}}'
kubectl -n cart-19 patch deployment cart-v2 -p '{"spec":{"template":{"spec":{"containers":[{"name":"app","ports":[{"containerPort":8080,"name":"http"}]}]}}}}'
kubectl -n cart-19 rollout status deployment cart-v1
kubectl -n cart-19 rollout status deployment cart-v2
kubectl -n cart-19 patch svc cart -p '{"spec":{"ports":[{"port":80,"targetPort":"http"}]}}'
```
@@check
```bash
kubectl -n cart-19 get endpointslice -l kubernetes.io/service-name=cart   # hai slice, cổng 80 và 8080, mỗi slice 2 địa chỉ
kubectl -n cart-19 exec client -- sh -c 'for i in $(seq 20); do wget -qO- -T 2 http://cart || echo FAIL; done | sort | uniq -c'   # chỉ có v1 và v2, không có FAIL
```
@@traps
- Đổi `targetPort` thành `8080` chỉ chuyển lỗi từ Pod `v2` sang Pod `v1`.
- Đặt `targetPort: http` mà quên đặt tên cổng ở một Deployment thì endpoint của các Pod đó không có cổng đích, request vẫn chạy nhưng phiên bản đó không nhận gì.
