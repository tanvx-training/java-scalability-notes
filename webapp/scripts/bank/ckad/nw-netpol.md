@@@ ckad-nw-netpol-01
comp: nw-netpol
level: 1
minutes: 3
title: Chặn mọi kết nối vào của toàn bộ Pod trong namespace
context: namespace `vault-db-02`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Namespace `vault-db-02` đang chạy Pod `store` (có Service `store`, cổng 80) và Pod `probe`.

Tạo NetworkPolicy `deny-ingress` trong `vault-db-02` chặn mọi kết nối vào tất cả Pod của namespace, kể cả Pod được tạo sau này. Kết nối đi ra không bị hạn chế.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace vault-db-02
kubectl -n vault-db-02 run store --image=nginx:1.27-alpine --labels=app=store
kubectl -n vault-db-02 expose pod store --port=80
kubectl -n vault-db-02 run probe --image=busybox:1.36 --labels=app=probe --command -- sleep 3600
```
@@solution
Không có lệnh imperative cho NetworkPolicy, nên chép mẫu "default deny ingress" từ trang tài liệu. `podSelector: {}` chọn mọi Pod; khai `Ingress` mà không có rule nào nghĩa là không nguồn nào được phép.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-ingress
  namespace: vault-db-02
spec:
  podSelector: {}
  policyTypes:
  - Ingress
```

```bash
kubectl apply -f deny-ingress.yaml
```
@@check
```bash
kubectl -n vault-db-02 describe networkpolicy deny-ingress   # chọn mọi Pod, chỉ có Ingress
kubectl -n vault-db-02 exec probe -- wget -qO- -T 3 http://store   # hết giờ
```
@@traps
- Viết `ingress: [{}]` thay vì bỏ hẳn `ingress` sẽ cho phép mọi nguồn, ngược hoàn toàn với yêu cầu.
- Thêm `Egress` vào `policyTypes` mà không có rule sẽ chặn luôn chiều ra, kể cả DNS.

@@@ ckad-nw-netpol-02
comp: nw-netpol
level: 1
minutes: 4
title: Cho Pod mới gọi được hai dịch vụ mà không sửa NetworkPolicy
context: namespace `hr-09`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Namespace `hr-09` có các Pod `payroll-api`, `payroll-db` và `reporter`, cùng một số NetworkPolicy đã cấu hình sẵn.

Pod `reporter` cần gọi được cả hai Service `payroll-api` và `payroll-db` (cổng 80) nhưng hiện không gọi được. Sửa để việc đó thực hiện được. Không tạo, sửa hay xoá bất kỳ NetworkPolicy nào, và không tạo lại Pod.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace hr-09
kubectl -n hr-09 run payroll-api --image=nginx:1.27-alpine --labels=app=payroll-api
kubectl -n hr-09 run payroll-db --image=nginx:1.27-alpine --labels=app=payroll-db
kubectl -n hr-09 expose pod payroll-api --port=80
kubectl -n hr-09 expose pod payroll-db --port=80
kubectl -n hr-09 run reporter --image=busybox:1.36 --labels=app=reporter --command -- sleep 3600
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: deny-ingress, namespace: hr-09}
spec:
  podSelector: {}
  policyTypes: [Ingress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: api-clients, namespace: hr-09}
spec:
  podSelector: {matchLabels: {app: payroll-api}}
  ingress:
  - from:
    - podSelector: {matchLabels: {api-access: "true"}}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: db-clients, namespace: hr-09}
spec:
  podSelector: {matchLabels: {app: payroll-db}}
  ingress:
  - from:
    - podSelector: {matchLabels: {db-access: "true"}}
EOF
```
@@solution
Đọc các policy để biết label nào được phép, rồi gắn đúng label đó cho Pod. Label của Pod đang chạy sửa được, và CNI áp lại ngay.

```bash
kubectl -n hr-09 get networkpolicy
kubectl -n hr-09 describe networkpolicy
kubectl -n hr-09 label pod reporter api-access=true db-access=true
```
@@check
```bash
kubectl -n hr-09 get pod reporter --show-labels   # có api-access=true và db-access=true
kubectl -n hr-09 exec reporter -- wget -qO- -T 3 http://payroll-api   # trả trang nginx
kubectl -n hr-09 exec reporter -- wget -qO- -T 3 http://payroll-db    # trả trang nginx
```
@@traps
- Giá trị label phải đúng chuỗi mà policy chọn; gắn `api-access=yes` thì Pod vẫn bị chặn mà không có thông báo lỗi nào.
- Đổi label `app` của `reporter` thành `payroll-api` không mở được luồng nào, mà còn khiến Service `payroll-api` đưa lưu lượng tới chính `reporter`.

@@@ ckad-nw-netpol-03
comp: nw-netpol
level: 1
minutes: 4
title: Chỉ cho frontend gọi vào API trên cổng HTTP
context: namespace `shop-14`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Trong namespace `shop-14` có Pod `catalog` (label `app=catalog`, phục vụ HTTP ở cổng 80), Pod `frontend` (label `app=frontend`) và Pod `guest` (label `app=guest`).

Tạo NetworkPolicy `catalog-from-frontend` để Pod `app=catalog` chỉ nhận kết nối TCP cổng 80 từ các Pod `app=frontend` trong cùng namespace.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace shop-14
kubectl -n shop-14 run catalog --image=nginx:1.27-alpine --labels=app=catalog
kubectl -n shop-14 expose pod catalog --port=80
kubectl -n shop-14 run frontend --image=busybox:1.36 --labels=app=frontend --command -- sleep 3600
kubectl -n shop-14 run guest --image=busybox:1.36 --labels=app=guest --command -- sleep 3600
```
@@solution
`podSelector` ở `spec` chọn Pod đích, `from` chọn nguồn. Khi Pod đã bị một policy `Ingress` chọn, mọi nguồn không được liệt kê đều bị chặn, nên không cần thêm policy deny.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: catalog-from-frontend
  namespace: shop-14
spec:
  podSelector:
    matchLabels:
      app: catalog
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: frontend
    ports:
    - protocol: TCP
      port: 80
```

```bash
kubectl apply -f catalog-policy.yaml
```
@@check
```bash
kubectl -n shop-14 exec frontend -- wget -qO- -T 3 http://catalog   # trả trang nginx
kubectl -n shop-14 exec guest -- wget -qO- -T 3 http://catalog      # hết giờ
```
@@traps
- Thêm dấu `-` trước `ports` tách nó thành một rule riêng: frontend được vào mọi cổng và mọi nguồn được vào cổng 80.
- Đặt nhầm `app: frontend` vào `spec.podSelector` sẽ hạn chế kết nối vào chính frontend, còn `catalog` vẫn mở.

@@@ ckad-nw-netpol-04
comp: nw-netpol
level: 1
minutes: 4
title: Mở một ứng dụng công khai trong namespace đang chặn mọi kết nối vào
context: namespace `edge-27`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Namespace `edge-27` đã có NetworkPolicy `deny-ingress` chặn mọi kết nối vào. Pod `landing` (label `app=landing`, cổng 80) cần nhận kết nối từ mọi nguồn, ở cả trong và ngoài namespace.

Tạo thêm NetworkPolicy `landing-open` cho phép điều đó trên cổng TCP 80. Giữ nguyên `deny-ingress`; các Pod khác trong namespace vẫn phải bị chặn.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace edge-27
kubectl -n edge-27 run landing --image=nginx:1.27-alpine --labels=app=landing
kubectl -n edge-27 run admin --image=nginx:1.27-alpine --labels=app=admin
kubectl -n edge-27 expose pod landing --port=80
kubectl -n edge-27 expose pod admin --port=80
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: deny-ingress, namespace: edge-27}
spec:
  podSelector: {}
  policyTypes: [Ingress]
EOF
```
@@solution
NetworkPolicy chỉ cộng thêm quyền, không có rule cấm, nên một policy thứ hai là đủ. Rule có `ports` mà không có `from` nghĩa là mọi nguồn.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: landing-open
  namespace: edge-27
spec:
  podSelector:
    matchLabels:
      app: landing
  policyTypes:
  - Ingress
  ingress:
  - ports:
    - protocol: TCP
      port: 80
```

```bash
kubectl apply -f landing-open.yaml
```
@@check
```bash
kubectl -n edge-27 run t1 --image=busybox:1.36 --rm -i --restart=Never -- wget -qO- -T 3 http://landing   # trả trang nginx
kubectl -n default run t2 --image=busybox:1.36 --rm -i --restart=Never -- wget -qO- -T 3 http://landing.edge-27.svc.cluster.local   # trả trang nginx
kubectl -n edge-27 run t3 --image=busybox:1.36 --rm -i --restart=Never -- wget -qO- -T 3 http://admin     # hết giờ
```
@@traps
- Dùng `from: [{podSelector: {}}]` chỉ cho phép Pod trong cùng namespace, nên nguồn từ namespace khác vẫn bị chặn.
- Sửa `deny-ingress` hoặc đặt `podSelector: {}` cho policy mới sẽ mở luôn các Pod khác.

@@@ ckad-nw-netpol-05
comp: nw-netpol
level: 2
minutes: 6
title: Cho hệ thống giám sát ở namespace khác thu thập số liệu
context: namespace `pay-21` và `observe-21`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Pod `ledger` (label `app=ledger`) trong namespace `pay-21` phục vụ HTTP ở cổng 80.

Tạo NetworkPolicy `allow-observe` trong `pay-21` để Pod `ledger` chỉ nhận kết nối TCP cổng 80 từ mọi Pod thuộc namespace `observe-21`. Pod ở namespace khác, kể cả `pay-21`, không được kết nối. Không thêm label nào cho namespace.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace pay-21
kubectl create namespace observe-21
kubectl -n pay-21 run ledger --image=nginx:1.27-alpine --labels=app=ledger
kubectl -n pay-21 expose pod ledger --port=80
kubectl -n pay-21 run intruder --image=busybox:1.36 --command -- sleep 3600
kubectl -n observe-21 run scraper --image=busybox:1.36 --command -- sleep 3600
```
@@solution
Đề cấm thêm label, nên dùng label `kubernetes.io/metadata.name` mà mọi namespace đều có sẵn, giá trị là tên namespace.

```bash
kubectl get namespace observe-21 --show-labels
```

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-observe
  namespace: pay-21
spec:
  podSelector:
    matchLabels:
      app: ledger
  policyTypes:
  - Ingress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: observe-21
    ports:
    - protocol: TCP
      port: 80
```

```bash
kubectl apply -f allow-observe.yaml
```
@@check
```bash
kubectl -n observe-21 exec scraper -- wget -qO- -T 3 http://ledger.pay-21.svc.cluster.local   # trả trang nginx
kubectl -n pay-21 exec intruder -- wget -qO- -T 3 http://ledger                               # hết giờ
```
@@traps
- `namespaceSelector` chọn theo label chứ không theo tên; viết `matchLabels: {name: observe-21}` không khớp namespace nào và chặn hết.
- Policy phải nằm ở namespace của Pod đích (`pay-21`); tạo ở `observe-21` không bảo vệ được `ledger`.

@@@ ckad-nw-netpol-06
comp: nw-netpol
level: 2
minutes: 7
title: Mở một dải cổng cho các Pod thuộc hai tầng
context: namespace `media-36`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Trong namespace `media-36`, Pod `streamer` (label `app=streamer`) lắng nghe HTTP ở cổng 8005 và 9000.

Tạo NetworkPolicy `streamer-range` để Pod `app=streamer` chỉ nhận kết nối TCP vào các cổng từ 8000 đến 8010, và chỉ từ những Pod cùng namespace có label `tier` mang giá trị `edge` hoặc `gateway`. Dùng một rule với một selector duy nhất cho nguồn.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace media-36
kubectl -n media-36 run streamer --image=busybox:1.36 --labels=app=streamer --command -- sh -c 'mkdir -p /www && echo ok > /www/index.html && httpd -p 8005 -h /www && httpd -f -p 9000 -h /www'
kubectl -n media-36 run edge --image=busybox:1.36 --labels=tier=edge --command -- sleep 3600
kubectl -n media-36 run batch --image=busybox:1.36 --labels=tier=batch --command -- sleep 3600
```
@@solution
Một label nhận một trong nhiều giá trị thì dùng `matchExpressions` với toán tử `In`. Dải cổng khai bằng `port` (đầu dải) và `endPort` (cuối dải).

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: streamer-range
  namespace: media-36
spec:
  podSelector:
    matchLabels:
      app: streamer
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector:
        matchExpressions:
        - key: tier
          operator: In
          values: ["edge", "gateway"]
    ports:
    - protocol: TCP
      port: 8000
      endPort: 8010
```

```bash
kubectl apply -f streamer-range.yaml
```
@@check
```bash
IP=$(kubectl -n media-36 get pod streamer -o jsonpath='{.status.podIP}')
kubectl -n media-36 exec edge -- wget -qO- -T 3 http://$IP:8005    # ok
kubectl -n media-36 exec edge -- wget -qO- -T 3 http://$IP:9000    # hết giờ
kubectl -n media-36 exec batch -- wget -qO- -T 3 http://$IP:8005   # hết giờ
```
@@traps
- `endPort` phải nằm trong cùng phần tử với `port`; viết thành một phần tử `- endPort: 8010` riêng thì API server từ chối.
- Ghi hai dòng `tier: edge` và `tier: gateway` trong cùng `matchLabels` là khoá trùng, không biểu diễn được phép "hoặc".

@@@ ckad-nw-netpol-07
comp: nw-netpol
level: 2
minutes: 8
title: Giới hạn kết nối đi ra của một job xuất báo cáo
context: namespace `bi-48`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Trong namespace `bi-48`, Pod `exporter` (label `app=exporter`) đọc dữ liệu từ Service `warehouse` (Pod label `app=warehouse`, cổng 80).

Tạo NetworkPolicy `exporter-egress` để Pod `app=exporter` chỉ được kết nối ra:

1. Các Pod `app=warehouse` cùng namespace trên TCP 80.
2. DNS của cluster (Pod label `k8s-app=kube-dns` trong namespace `kube-system`) trên cổng 53, cả UDP và TCP.

Mọi kết nối ra khác phải bị chặn.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace bi-48
kubectl -n bi-48 run warehouse --image=nginx:1.27-alpine --labels=app=warehouse
kubectl -n bi-48 expose pod warehouse --port=80
kubectl -n bi-48 run other --image=nginx:1.27-alpine --labels=app=other
kubectl -n bi-48 expose pod other --port=80
kubectl -n bi-48 run exporter --image=busybox:1.36 --labels=app=exporter --command -- sleep 3600
```
@@solution
Viết hai rule egress tách biệt, mỗi rule gắn đích với cổng của nó. Trong rule DNS, `namespaceSelector` và `podSelector` cùng một phần tử để yêu cầu cả hai điều kiện.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: exporter-egress
  namespace: bi-48
spec:
  podSelector:
    matchLabels:
      app: exporter
  policyTypes:
  - Egress
  egress:
  - to:
    - podSelector:
        matchLabels:
          app: warehouse
    ports:
    - protocol: TCP
      port: 80
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: kube-system
      podSelector:
        matchLabels:
          k8s-app: kube-dns
    ports:
    - protocol: UDP
      port: 53
    - protocol: TCP
      port: 53
```

```bash
kubectl apply -f exporter-egress.yaml
```
@@check
```bash
kubectl -n bi-48 exec exporter -- wget -qO- -T 3 http://warehouse   # trả trang nginx
kubectl -n bi-48 exec exporter -- wget -qO- -T 3 http://other       # hết giờ (tên vẫn phân giải được)
kubectl -n bi-48 describe networkpolicy exporter-egress             # hai rule egress
```
@@traps
- Bỏ rule DNS thì gọi theo tên Service báo `bad address`, dù đích đã được cho phép.
- Chỉ mở UDP 53 là thiếu yêu cầu: truy vấn DNS có câu trả lời lớn chuyển sang TCP và sẽ bị chặn.

@@@ ckad-nw-netpol-08
comp: nw-netpol
level: 2
minutes: 6
title: Cho phép gọi ra một dải mạng ngoài nhưng loại trừ một đoạn con
context: namespace `sync-53`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Trong namespace `sync-53`, Pod `uploader` (label `app=uploader`) đẩy dữ liệu tới hệ thống lưu trữ bên ngoài cluster.

Tạo NetworkPolicy `uploader-egress` để Pod `app=uploader` chỉ được mở kết nối TCP cổng 443 tới các địa chỉ trong dải `10.40.0.0/16`, ngoại trừ đoạn `10.40.9.0/24`. Không cho phép đích hay cổng nào khác (đề này không yêu cầu mở DNS).
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace sync-53
kubectl -n sync-53 run uploader --image=busybox:1.36 --labels=app=uploader --command -- sleep 3600
```
@@solution
Đích ngoài cluster được mô tả bằng `ipBlock`; phần loại trừ khai trong `except`, nằm ngay trong `ipBlock`.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: uploader-egress
  namespace: sync-53
spec:
  podSelector:
    matchLabels:
      app: uploader
  policyTypes:
  - Egress
  egress:
  - to:
    - ipBlock:
        cidr: 10.40.0.0/16
        except:
        - 10.40.9.0/24
    ports:
    - protocol: TCP
      port: 443
```

```bash
kubectl apply -f uploader-egress.yaml
```
@@check
Dải đích thường không tồn tại trên cluster tập, nên kiểm bằng nội dung policy.

```bash
kubectl -n sync-53 describe networkpolicy uploader-egress
# một rule egress: To Port 443/TCP, CIDR 10.40.0.0/16, Except 10.40.9.0/24; Policy Types: Egress
```
@@traps
- Các địa chỉ trong `except` phải nằm trong `cidr`; ghi một dải nằm ngoài thì API server từ chối policy.
- Tách `ports` thành một rule riêng (thêm dấu `-`) sẽ mở cổng 443 tới mọi đích và mọi cổng tới dải `10.40.0.0/16`.

@@@ ckad-nw-netpol-09
comp: nw-netpol
level: 2
minutes: 7
title: Storefront không gọi được dịch vụ catalog dù đã có policy cho phép
context: namespace `store-61`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Trong namespace `store-61`, Pod `storefront` (label `role=storefront`) cần gọi Service `catalog` ở cổng 80 nhưng luôn bị hết thời gian chờ. NetworkPolicy `catalog-ingress` được viết với ý định cho phép đúng luồng này.

Sửa lỗi để `storefront` gọi được. Các Pod khác vẫn không được vào `catalog`. Không sửa Service và Pod.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace store-61
kubectl -n store-61 run catalog --image=busybox:1.36 --labels=app=catalog --command -- sh -c 'mkdir -p /www && echo catalog-ok > /www/index.html && httpd -f -p 8080 -h /www'
kubectl -n store-61 expose pod catalog --port=80 --target-port=8080
kubectl -n store-61 run storefront --image=busybox:1.36 --labels=role=storefront --command -- sleep 3600
kubectl -n store-61 run visitor --image=busybox:1.36 --labels=role=visitor --command -- sleep 3600
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: catalog-ingress, namespace: store-61}
spec:
  podSelector: {matchLabels: {app: catalog}}
  policyTypes: [Ingress]
  ingress:
  - from:
    - podSelector: {matchLabels: {role: storefront}}
    ports:
    - {protocol: TCP, port: 80}
EOF
```
@@solution
So lần lượt selector đích, selector nguồn và cổng với thực tế. Label khớp, nhưng Service đổi cổng 80 thành `targetPort` 8080, mà NetworkPolicy xét cổng của Pod.

```bash
kubectl -n store-61 describe networkpolicy catalog-ingress
kubectl -n store-61 get pods --show-labels
kubectl -n store-61 get service catalog -o jsonpath='{.spec.ports}{"\n"}'
kubectl -n store-61 edit networkpolicy catalog-ingress
```

Đổi phần `ports` của rule thành:

```yaml
ports:
- protocol: TCP
  port: 8080
```
@@check
```bash
kubectl -n store-61 exec storefront -- wget -qO- -T 3 http://catalog   # catalog-ok
kubectl -n store-61 exec visitor -- wget -qO- -T 3 http://catalog      # hết giờ
```
@@traps
- Xoá hẳn `ports` làm storefront gọi được nhưng mở mọi cổng của `catalog`, rộng hơn ý định của policy.
- Cổng trong NetworkPolicy là cổng của Pod đích, không phải cổng của Service.

@@@ ckad-nw-netpol-10
comp: nw-netpol
level: 2
minutes: 8
title: Mỗi nguồn chỉ được vào đúng cổng của mình
context: namespace `ledger-72` và `metrics-72`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Pod `ledger-api` (label `app=ledger-api`) trong namespace `ledger-72` phục vụ ứng dụng ở cổng 8080 và số liệu ở cổng 9090.

Tạo NetworkPolicy `ledger-api-ingress` sao cho:

- Pod `app=gateway` trong `ledger-72` chỉ vào được cổng TCP 8080.
- Mọi Pod trong namespace `metrics-72` chỉ vào được cổng TCP 9090.
- Không còn nguồn nào khác vào được `ledger-api`.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace ledger-72
kubectl create namespace metrics-72
kubectl -n ledger-72 run ledger-api --image=busybox:1.36 --labels=app=ledger-api --command -- sh -c 'mkdir -p /www && echo ok > /www/index.html && httpd -p 8080 -h /www && httpd -f -p 9090 -h /www'
kubectl -n ledger-72 run gateway --image=busybox:1.36 --labels=app=gateway --command -- sleep 3600
kubectl -n metrics-72 run collector --image=busybox:1.36 --command -- sleep 3600
```
@@solution
Mỗi cặp nguồn và cổng là một phần tử riêng trong `ingress`. Gộp chung vào một rule sẽ cho mọi nguồn vào mọi cổng đã liệt kê.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: ledger-api-ingress
  namespace: ledger-72
spec:
  podSelector:
    matchLabels:
      app: ledger-api
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: gateway
    ports:
    - protocol: TCP
      port: 8080
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: metrics-72
    ports:
    - protocol: TCP
      port: 9090
```

```bash
kubectl apply -f ledger-api-ingress.yaml
```
@@check
```bash
IP=$(kubectl -n ledger-72 get pod ledger-api -o jsonpath='{.status.podIP}')
kubectl -n ledger-72 exec gateway -- wget -qO- -T 3 http://$IP:8080      # ok
kubectl -n ledger-72 exec gateway -- wget -qO- -T 3 http://$IP:9090      # hết giờ
kubectl -n metrics-72 exec collector -- wget -qO- -T 3 http://$IP:9090   # ok
kubectl -n metrics-72 exec collector -- wget -qO- -T 3 http://$IP:8080   # hết giờ
```
@@traps
- Đặt hai nguồn trong một `from` và hai cổng trong một `ports` cho phép gateway vào 9090 và metrics vào 8080.
- Thêm `podSelector: {}` cạnh `namespaceSelector` thành một phần tử `from` riêng sẽ cho mọi Pod của `ledger-72` vào cổng 9090.

@@@ ckad-nw-netpol-11
comp: nw-netpol
level: 3
minutes: 12
title: Mở đúng luồng ba tầng trong namespace đã chặn cả hai chiều
context: namespace `orders-83`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
Namespace `orders-83` có NetworkPolicy `deny-all` chặn mọi kết nối vào và ra. Ba Pod `web` (`tier=web`), `api` (`tier=api`) và `db` (`tier=db`) chạy sẵn, kèm Service `api` (cổng 80) và `db` (cổng 5432).

Tạo thêm các NetworkPolicy (giữ nguyên `deny-all`) để:

- `web` gọi được `api` trên TCP 80.
- `api` gọi được `db` trên TCP 5432.
- Cả ba Pod phân giải được tên qua DNS (Pod `k8s-app=kube-dns` trong `kube-system`, cổng 53 UDP và TCP).

Không mở thêm luồng nào khác giữa các Pod.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace orders-83
kubectl -n orders-83 run web --image=nginx:1.27-alpine --labels=tier=web
kubectl -n orders-83 run api --image=nginx:1.27-alpine --labels=tier=api
kubectl -n orders-83 run db --image=busybox:1.36 --labels=tier=db --command -- sh -c 'mkdir -p /www && echo db-ok > /www/index.html && httpd -f -p 5432 -h /www'
kubectl -n orders-83 expose pod api --port=80
kubectl -n orders-83 expose pod db --port=5432
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: deny-all, namespace: orders-83}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
EOF
```
@@solution
Khi cả hai chiều bị chặn, mỗi luồng cần hai quyền: egress ở Pod gọi và ingress ở Pod nhận. DNS viết một policy chung cho mọi Pod; sau đó mỗi luồng một cặp.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: allow-dns, namespace: orders-83}
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
  - to:
    - namespaceSelector:
        matchLabels: {kubernetes.io/metadata.name: kube-system}
      podSelector:
        matchLabels: {k8s-app: kube-dns}
    ports:
    - {protocol: UDP, port: 53}
    - {protocol: TCP, port: 53}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: web-egress, namespace: orders-83}
spec:
  podSelector: {matchLabels: {tier: web}}
  policyTypes: [Egress]
  egress:
  - to:
    - podSelector: {matchLabels: {tier: api}}
    ports:
    - {protocol: TCP, port: 80}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: api-flows, namespace: orders-83}
spec:
  podSelector: {matchLabels: {tier: api}}
  policyTypes: [Ingress, Egress]
  ingress:
  - from:
    - podSelector: {matchLabels: {tier: web}}
    ports:
    - {protocol: TCP, port: 80}
  egress:
  - to:
    - podSelector: {matchLabels: {tier: db}}
    ports:
    - {protocol: TCP, port: 5432}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: db-ingress, namespace: orders-83}
spec:
  podSelector: {matchLabels: {tier: db}}
  policyTypes: [Ingress]
  ingress:
  - from:
    - podSelector: {matchLabels: {tier: api}}
    ports:
    - {protocol: TCP, port: 5432}
```

```bash
kubectl apply -f orders-policies.yaml
```
@@check
```bash
kubectl -n orders-83 exec web -- wget -qO- -T 3 http://api          # trả trang nginx
kubectl -n orders-83 exec api -- wget -qO- -T 3 http://db:5432      # db-ok
kubectl -n orders-83 exec web -- wget -qO- -T 3 http://db:5432      # hết giờ
kubectl -n orders-83 exec db -- wget -qO- -T 3 http://api           # hết giờ
```
@@traps
- Chỉ viết rule ingress cho `api` và `db` mà quên egress ở Pod gọi thì luồng vẫn bị `deny-all` chặn.
- Policy DNS chọn `podSelector: {}` chỉ nên chứa rule cổng 53; thêm đích khác vào đó là mở cho cả ba tầng.

@@@ ckad-nw-netpol-12
comp: nw-netpol
level: 3
minutes: 9
title: Nhiều Pod hơn dự kiến đang gọi được dịch vụ thanh toán
context: namespace `pay-94` và `store-94`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckadbook-23
@@task
NetworkPolicy `payments-access` trong namespace `pay-94` bảo vệ Pod `payments` (cổng 80). Yêu cầu nghiệp vụ: chỉ Pod có label `app=checkout` nằm trong namespace có label `team=store` được gọi vào.

Kiểm tra cho thấy có những Pod khác vẫn gọi được. Sửa `payments-access` cho đúng yêu cầu. Không sửa label của Pod hay namespace, và không tạo thêm policy.
@@setup
Cluster tập cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace pay-94
kubectl create namespace store-94
kubectl label namespace store-94 team=store
kubectl -n pay-94 run payments --image=nginx:1.27-alpine --labels=app=payments
kubectl -n pay-94 expose pod payments --port=80
kubectl -n pay-94 run local-checkout --image=busybox:1.36 --labels=app=checkout --command -- sleep 3600
kubectl -n store-94 run checkout --image=busybox:1.36 --labels=app=checkout --command -- sleep 3600
kubectl -n store-94 run kiosk --image=busybox:1.36 --labels=app=kiosk --command -- sleep 3600
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: payments-access, namespace: pay-94}
spec:
  podSelector: {matchLabels: {app: payments}}
  policyTypes: [Ingress]
  ingress:
  - from:
    - namespaceSelector: {matchLabels: {team: store}}
    - podSelector: {matchLabels: {app: checkout}}
    ports:
    - {protocol: TCP, port: 80}
EOF
```
@@solution
`describe` cho thấy `from` có hai nguồn riêng, tức là phép "hoặc": mọi Pod của namespace `team=store`, cộng với Pod `app=checkout` trong chính `pay-94`. Phép "và" cần hai selector trong cùng một phần tử.

```bash
kubectl -n pay-94 describe networkpolicy payments-access
kubectl -n pay-94 edit networkpolicy payments-access
```

Phần `ingress` sau khi sửa (bỏ dấu `-` trước `podSelector`):

```yaml
ingress:
- from:
  - namespaceSelector:
      matchLabels:
        team: store
    podSelector:
      matchLabels:
        app: checkout
  ports:
  - protocol: TCP
    port: 80
```
@@check
```bash
kubectl -n store-94 exec checkout -- wget -qO- -T 3 http://payments.pay-94.svc.cluster.local   # trả trang nginx
kubectl -n store-94 exec kiosk -- wget -qO- -T 3 http://payments.pay-94.svc.cluster.local      # hết giờ
kubectl -n pay-94 exec local-checkout -- wget -qO- -T 3 http://payments                        # hết giờ
```
@@traps
- `podSelector` đứng một mình trong `from` chỉ chọn Pod cùng namespace với policy; đứng chung phần tử với `namespaceSelector` thì chọn Pod trong các namespace khớp.
- Chỉ xoá dòng `podSelector` hoặc dòng `namespaceSelector` vẫn để lọt nguồn sai; phải giữ cả hai trong một phần tử.
@@@ ckad-nw-netpol-13
comp: nw-netpol
level: 3
minutes: 9
title: NetworkPolicy: default-deny và cho phép frontend → backend
context: namespace `orion`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
@@task
Làm việc trong namespace `orion` (tạo nếu chưa có; CNI của cluster phải hỗ trợ NetworkPolicy). Yêu cầu bảo mật: chặn toàn bộ traffic vào các pod trong namespace, sau đó chỉ mở đúng một đường: frontend gọi backend trên TCP port 80.

1. Tạo namespace `orion` với 3 Pod: `backend` (image `nginx:1.27-alpine`, label `app=backend`), `frontend` (image `busybox:1.36`, label `app=frontend`, chạy `sleep 3600`), `intruder` (image `busybox:1.36`, label `app=intruder`, chạy `sleep 3600`).
2. Tạo NetworkPolicy `default-deny-ingress` chặn toàn bộ ingress tới MỌI pod trong namespace `orion`.
3. Xác nhận cả `frontend` lẫn `intruder` đều KHÔNG wget được tới IP của `backend` (timeout).
4. Tạo NetworkPolicy `allow-frontend` chỉ cho phép pod label `app=frontend` truy cập pod label `app=backend` trên TCP port `80`.
5. Xác nhận lại: `frontend` wget thành công, `intruder` vẫn timeout.
@@hints
- `podSelector: {}` nghĩa là áp cho MỌI pod trong namespace.
- Trong `from`, mỗi item có dấu `-` là một điều kiện OR riêng; NetworkPolicy không có lệnh imperative — viết YAML.
- Test có giới hạn thời gian: `wget -qO- --timeout=2 http://<backend-ip>`.
@@solution
```bash
kubectl create ns orion
kubectl run backend  --image=nginx:1.27-alpine --labels=app=backend  -n orion
kubectl run frontend --image=busybox:1.36 --labels=app=frontend -n orion -- sleep 3600
kubectl run intruder --image=busybox:1.36 --labels=app=intruder -n orion -- sleep 3600

# Lấy IP của backend:
kubectl get pod backend -n orion -o wide
```

`deny.yaml` — chặn mọi ingress trong namespace:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: orion
spec:
  podSelector: {}
  policyTypes: ["Ingress"]
```

`allow.yaml` — mở đúng một đường frontend → backend:80:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-frontend
  namespace: orion
spec:
  podSelector:
    matchLabels:
      app: backend
  policyTypes: ["Ingress"]
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: frontend
    ports:
    - protocol: TCP
      port: 80
```

```bash
kubectl apply -f deny.yaml
# Test: cả 2 đều timeout
kubectl exec frontend -n orion -- wget -qO- --timeout=2 http://<backend-ip>
kubectl exec intruder -n orion -- wget -qO- --timeout=2 http://<backend-ip>

kubectl apply -f allow.yaml
# Test lại: frontend OK, intruder vẫn timeout
kubectl exec frontend -n orion -- wget -qO- --timeout=2 http://<backend-ip>
```
@@check
```bash
kubectl get netpol -n orion
# default-deny-ingress (POD-SELECTOR <none> = mọi pod)
# allow-frontend       (POD-SELECTOR app=backend)

# Sau khi apply deny.yaml (chưa có allow):
kubectl exec frontend -n orion -- wget -qO- --timeout=2 http://<backend-ip>
# wget: download timed out  (exit code 1)

# Sau khi apply allow.yaml:
kubectl exec frontend -n orion -- wget -qO- --timeout=2 http://<backend-ip>
# <title>Welcome to nginx!</title>   ← thành công

kubectl exec intruder -n orion -- wget -qO- --timeout=2 http://<backend-ip>
# wget: download timed out   ← vẫn bị chặn, đúng yêu cầu
```
@@traps
- `allow-frontend` viết với `podSelector: {}` sẽ mở cổng 80 của mọi Pod cho frontend, rộng hơn yêu cầu; policy phải chọn đúng `app=backend`.
- Chưa có Service nào cho `backend` nên thử bằng tên sẽ lỗi DNS chứ không phải do policy; thử bằng IP của Pod.
