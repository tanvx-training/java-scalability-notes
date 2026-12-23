@@@ cka-nw-netpol-01
comp: nw-netpol
level: 1
minutes: 3
title: Chặn toàn bộ lưu lượng đi vào một namespace
context: namespace `vault-01`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Namespace `vault-01` chứa dữ liệu nhạy cảm. Tạo NetworkPolicy `deny-ingress` trong `vault-01` sao cho mọi Pod trong namespace, kể cả Pod tạo sau này, không nhận bất kỳ kết nối đi vào nào. Lưu lượng đi ra không được bị ảnh hưởng.
@@setup
Cần cluster có CNI thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace vault-01
kubectl -n vault-01 run store --image=nginx:1.27-alpine --labels=app=store
kubectl -n vault-01 run probe --image=busybox:1.36 --command -- sleep 86400
```
@@solution
Không có lệnh imperative cho NetworkPolicy, nên chép mẫu "default deny ingress" trong tài liệu: `podSelector` rỗng chọn mọi Pod, khai `Ingress` mà không có rule nào nghĩa là không cho gì đi vào.

```bash
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-ingress
  namespace: vault-01
spec:
  podSelector: {}
  policyTypes:
  - Ingress
EOF
```
@@check
```bash
kubectl -n vault-01 describe networkpolicy deny-ingress
IP=$(kubectl -n vault-01 get pod store -o jsonpath='{.status.podIP}')
kubectl -n vault-01 exec probe -- wget -qO- -T 3 "http://$IP"     # hết thời gian chờ
kubectl -n vault-01 exec probe -- nslookup kubernetes.default.svc.cluster.local   # vẫn trả lời, egress không bị chặn
```
@@traps
- Viết `ingress: [{}]` thay vì bỏ hẳn `ingress` là một rule rỗng cho phép mọi nguồn, ngược hẳn yêu cầu.
- Thêm `Egress` vào `policyTypes` sẽ chặn luôn lưu lượng đi ra, kể cả DNS, trong khi đề cấm ảnh hưởng chiều đó.

@@@ cka-nw-netpol-02
comp: nw-netpol
level: 1
minutes: 4
title: Mở cửa cho namespace giám sát vào một namespace đang bị chặn
context: namespace `app-04`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Namespace `app-04` đã có NetworkPolicy `deny-ingress` chặn mọi kết nối đi vào. Tạo thêm NetworkPolicy `allow-monitoring` trong `app-04` cho phép mọi Pod của namespace `monitoring-04` kết nối tới mọi Pod trong `app-04`, ở mọi cổng.

Không sửa `deny-ingress`, không gắn thêm label vào namespace nào.
@@setup
Cần cluster có CNI thực thi NetworkPolicy.

```bash
kubectl create namespace app-04
kubectl create namespace monitoring-04
kubectl -n app-04 run web --image=nginx:1.27-alpine
kubectl -n app-04 run other --image=busybox:1.36 --command -- sleep 86400
kubectl -n monitoring-04 run agent --image=busybox:1.36 --command -- sleep 86400
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: deny-ingress, namespace: app-04}
spec:
  podSelector: {}
  policyTypes: [Ingress]
EOF
```
@@solution
Mỗi namespace luôn có sẵn label `kubernetes.io/metadata.name`, nên chọn namespace theo label đó mà không cần gắn thêm gì. Các NetworkPolicy cộng dồn quyền, không cần đụng tới policy chặn.

```bash
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-monitoring
  namespace: app-04
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: monitoring-04
EOF
```
@@check
```bash
IP=$(kubectl -n app-04 get pod web -o jsonpath='{.status.podIP}')
kubectl -n monitoring-04 exec agent -- wget -qO- -T 3 "http://$IP"   # trang chào của nginx
kubectl -n app-04 exec other -- wget -qO- -T 3 "http://$IP"          # hết thời gian chờ
```
@@traps
- `namespaceSelector` chọn theo label chứ không theo tên; viết `name: monitoring-04` khi namespace không có label `name` thì không khớp gì cả.
- Đặt policy ở `monitoring-04` thì nó điều khiển Pod của namespace giám sát, còn Pod trong `app-04` vẫn bị chặn như cũ.

@@@ cka-nw-netpol-03
comp: nw-netpol
level: 2
minutes: 7
title: Giới hạn đích đi ra theo dải IP và khoảng cổng
context: namespace `scrape-07`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Pod `exporter` (label `app=exporter`) trong namespace `scrape-07` thu số liệu từ các máy ngoài cluster, gọi thẳng bằng địa chỉ IP.

Tạo NetworkPolicy `exporter-egress` trong `scrape-07` sao cho:

1. `exporter` chỉ được mở kết nối TCP đi tới dải `10.20.0.0/16`, ngoại trừ dải `10.20.5.0/24`.
2. Chỉ các cổng từ 9100 đến 9110.
3. Mọi lưu lượng đi ra khác của `exporter` bị chặn (không cần DNS). Pod khác trong namespace không bị ảnh hưởng.
@@setup
```bash
kubectl create namespace scrape-07
kubectl -n scrape-07 run exporter --image=busybox:1.36 --labels=app=exporter --command -- sleep 86400
```
@@solution
`ipBlock` chọn đích theo CIDR, `except` loại dải con, còn `endPort` khai một khoảng cổng bắt đầu từ `port`. Khai `policyTypes: [Egress]` để mọi thứ ngoài rule bị chặn.

```bash
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: exporter-egress
  namespace: scrape-07
spec:
  podSelector:
    matchLabels:
      app: exporter
  policyTypes:
  - Egress
  egress:
  - to:
    - ipBlock:
        cidr: 10.20.0.0/16
        except:
        - 10.20.5.0/24
    ports:
    - protocol: TCP
      port: 9100
      endPort: 9110
EOF
```
@@check
```bash
kubectl -n scrape-07 describe networkpolicy exporter-egress   # To Port Range 9100-9110, CIDR 10.20.0.0/16, Except 10.20.5.0/24
kubectl -n scrape-07 get networkpolicy exporter-egress -o jsonpath='{.spec.policyTypes} {.spec.podSelector.matchLabels}'   # ["Egress"] {"app":"exporter"}
kubectl -n scrape-07 exec exporter -- nslookup kubernetes.default.svc.cluster.local   # thất bại nếu CNI thực thi policy
```
@@traps
- Tách `ipBlock` và `ports` thành hai phần tử của `egress` sẽ cho phép mọi cổng tới dải đó và cổng 9100–9110 tới mọi nơi.
- `endPort` phải đi cùng `port` dạng số và không nhỏ hơn `port`; dùng tên cổng thì API server từ chối.

@@@ cka-nw-netpol-04
comp: nw-netpol
level: 2
minutes: 6
title: Chỉ cho đúng một loại Pod từ namespace được gắn nhãn
context: namespace `payments-09`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Trong namespace `payments-09`, Pod `ledger` (label `app=ledger`) phục vụ số liệu ở cổng TCP 9090.

Tạo NetworkPolicy `ledger-metrics` sao cho `ledger` chỉ nhận kết nối đi vào khi đồng thời thoả:

- nguồn là Pod có label `app=scraper`;
- Pod đó thuộc một namespace có label `team=observability`;
- đích là cổng TCP 9090.

Mọi kết nối đi vào `ledger` khác đều bị chặn.
@@setup
Cần cluster có CNI thực thi NetworkPolicy.

```bash
kubectl create namespace payments-09
kubectl create namespace obs-09
kubectl create namespace sandbox-09
kubectl label namespace obs-09 team=observability
kubectl -n payments-09 run ledger --image=busybox:1.36 --labels=app=ledger --command -- sh -c 'mkdir -p /www && echo metrics > /www/index.html && httpd -f -p 9090 -h /www'
kubectl -n obs-09 run scraper --image=busybox:1.36 --labels=app=scraper --command -- sleep 86400
kubectl -n obs-09 run shell --image=busybox:1.36 --command -- sleep 86400
kubectl -n sandbox-09 run scraper --image=busybox:1.36 --labels=app=scraper --command -- sleep 86400
```
@@solution
Hai điều kiện "và" phải nằm trong cùng một phần tử của `from`: `namespaceSelector` và `podSelector` chung một dấu gạch đầu dòng.

```bash
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: ledger-metrics
  namespace: payments-09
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
          team: observability
      podSelector:
        matchLabels:
          app: scraper
    ports:
    - protocol: TCP
      port: 9090
EOF
```
@@check
```bash
IP=$(kubectl -n payments-09 get pod ledger -o jsonpath='{.status.podIP}')
kubectl -n obs-09 exec scraper -- wget -qO- -T 3 "http://$IP:9090"       # metrics
kubectl -n obs-09 exec shell -- wget -qO- -T 3 "http://$IP:9090"         # hết thời gian chờ
kubectl -n sandbox-09 exec scraper -- wget -qO- -T 3 "http://$IP:9090"   # hết thời gian chờ
```
@@traps
- Thêm dấu `-` trước `podSelector` biến "và" thành "hoặc": mọi Pod trong namespace có nhãn, cùng mọi Pod `app=scraper` ở `payments-09`, đều vào được.
- Để `spec.podSelector` là `{}` sẽ áp policy lên mọi Pod của `payments-09`, chặn cả những Pod đề không nhắc tới.

@@@ cka-nw-netpol-05
comp: nw-netpol
level: 2
minutes: 7
title: Siết lưu lượng đi ra của một Pod mà vẫn phân giải được tên
context: namespace `report-14`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Trong namespace `report-14`, Pod `reporter` (label `app=reporter`) đọc dữ liệu từ Service `warehouse` cổng 5432 (Pod label `app=warehouse`, cũng nghe ở 5432).

Tạo NetworkPolicy `reporter-egress` sao cho `reporter` chỉ được đi ra:

1. tới Pod `app=warehouse` trong `report-14` ở cổng TCP 5432;
2. tới CoreDNS (Pod label `k8s-app=kube-dns` trong `kube-system`) ở cổng 53, cả UDP và TCP.

`reporter` vẫn phải gọi được `warehouse` bằng tên Service.
@@setup
Cần cluster có CNI thực thi NetworkPolicy.

```bash
kubectl create namespace report-14
kubectl -n report-14 run warehouse --image=busybox:1.36 --labels=app=warehouse --command -- sh -c 'mkdir -p /www && echo rows > /www/index.html && httpd -f -p 5432 -h /www'
kubectl -n report-14 expose pod warehouse --port=5432
kubectl -n report-14 run other --image=nginx:1.27-alpine --labels=app=other
kubectl -n report-14 run reporter --image=busybox:1.36 --labels=app=reporter --command -- sleep 86400
```
@@solution
Cần hai rule egress riêng vì đích và cổng khác nhau. Rule DNS ghép `namespaceSelector` với `podSelector` trong cùng một phần tử để chỉ mở đúng tới CoreDNS.

```bash
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: reporter-egress
  namespace: report-14
spec:
  podSelector:
    matchLabels:
      app: reporter
  policyTypes:
  - Egress
  egress:
  - to:
    - podSelector:
        matchLabels:
          app: warehouse
    ports:
    - protocol: TCP
      port: 5432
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
EOF
```
@@check
```bash
kubectl -n report-14 exec reporter -- wget -qO- -T 3 http://warehouse:5432   # rows
IP=$(kubectl -n report-14 get pod other -o jsonpath='{.status.podIP}')
kubectl -n report-14 exec reporter -- wget -qO- -T 3 "http://$IP"            # hết thời gian chờ
```
@@traps
- Quên rule DNS thì gọi theo tên báo `bad address` dù rule tới `warehouse` đúng, rất dễ tưởng nhầm là lỗi Service.
- Chỉ mở UDP 53 thì các truy vấn lớn phải chuyển sang TCP sẽ thất bại, và thiếu đúng yêu cầu của đề.

@@@ cka-nw-netpol-06
comp: nw-netpol
level: 2
minutes: 6
title: Chọn đúng một NetworkPolicy trong ba bản soạn sẵn
context: namespace `api-12` và `store-12`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Namespace `api-12` đã có policy chặn mọi ingress. Cần cho phép đúng một luồng: Pod `app=web` của namespace `store-12` gọi Pod `app=api` của `api-12` ở TCP 8080.

Trong `/opt/course/12/` có ba tệp `policy-a.yaml`, `policy-b.yaml`, `policy-c.yaml`. Chọn tệp đáp ứng yêu cầu mà cấp quyền hẹp nhất, áp dụng riêng tệp đó, và ghi tên tệp vào `/opt/course/12/answer.txt`. Không sửa nội dung ba tệp, không xoá policy có sẵn.
@@setup
```bash
kubectl create namespace api-12
kubectl create namespace store-12
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
kubectl -n api-12 apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: deny-ingress}
spec:
  podSelector: {}
  policyTypes: [Ingress]
EOF
write() {
cat > /opt/course/12/$1 <<EOF
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: allow-web, namespace: api-12}
spec:
  podSelector: {matchLabels: {app: api}}
  policyTypes: [Ingress]
  ingress:
  - from:
$2
    ports: [{protocol: TCP, port: 8080}]
EOF
}
NS='namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: store-12}}'
POD='podSelector: {matchLabels: {app: web}}'
write policy-a.yaml "    - $NS
    - $POD"
write policy-b.yaml "    - namespaceSelector: {}
      $POD"
write policy-c.yaml "    - $NS
      $POD"
```
@@solution
Đọc khối `from` của từng tệp và để ý dấu gạch đầu dòng: một phần tử chứa cả hai selector là "và", hai phần tử là "hoặc".

```bash
cd /opt/course/12
grep -A4 'from:' policy-*.yaml
```

`policy-a` mở cho mọi Pod trong `store-12` và mọi Pod `app=web` của `api-12`. `policy-b` mở cho Pod `app=web` của mọi namespace. Chỉ `policy-c` yêu cầu đúng cả namespace `store-12` lẫn label `app=web`.

```bash
kubectl apply -f /opt/course/12/policy-c.yaml
echo policy-c.yaml > /opt/course/12/answer.txt
```
@@check
```bash
cat /opt/course/12/answer.txt            # policy-c.yaml
kubectl -n api-12 get networkpolicy      # chỉ có allow-web và deny-ingress
kubectl -n api-12 describe networkpolicy allow-web   # một khối From có cả NamespaceSelector và PodSelector
```
@@traps
- Áp cả ba tệp "để thử" thì chúng trùng tên `allow-web` và ghi đè nhau; bản áp sau cùng mới là bản được chấm, dễ để lại bản sai.
- `namespaceSelector: {}` khớp mọi namespace chứ không phải "namespace hiện tại".

@@@ cka-nw-netpol-07
comp: nw-netpol
level: 3
minutes: 10
title: Frontend không gọi được API ở namespace khác sau khi siết mạng
context: namespace `front-21` và `back-21`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckabook-20
@@task
Pod `web` (label `app=web`) trong `front-21` phải gọi được `http://api.back-21:8080`. Sau đợt siết mạng, lời gọi này không còn chạy. Cả hai namespace đều đã có NetworkPolicy.

Sửa để `web` gọi được `api`. Yêu cầu:

- không xoá và không sửa `default-deny` cũng như `allow-dns`;
- chỉ mở đúng luồng từ `app=web` của `front-21` tới `app=api` của `back-21`, đúng cổng cần thiết;
- không đổi Service, Pod hay label.
@@setup
Cần cluster có CNI thực thi NetworkPolicy.

```bash
kubectl create namespace front-21
kubectl create namespace back-21
kubectl -n back-21 run api --image=nginx:1.27-alpine --labels=app=api
kubectl -n back-21 expose pod api --port=8080 --target-port=80
kubectl -n front-21 run web --image=busybox:1.36 --labels=app=web --command -- sleep 86400
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny, namespace: front-21}
spec: {podSelector: {}, policyTypes: [Ingress, Egress]}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: allow-dns, namespace: front-21}
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
  - ports: [{protocol: UDP, port: 53}, {protocol: TCP, port: 53}]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny, namespace: back-21}
spec: {podSelector: {}, policyTypes: [Ingress]}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: api-from-web, namespace: back-21}
spec:
  podSelector: {matchLabels: {app: api}}
  policyTypes: [Ingress]
  ingress:
  - from:
    - namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: frontend-21}}
      podSelector: {matchLabels: {app: web}}
    ports: [{protocol: TCP, port: 8080}]
EOF
```
@@solution
Một kết nối giữa hai Pod phải qua cả egress của phía gọi lẫn ingress của phía nhận. Liệt kê policy ở cả hai namespace và đối chiếu từng chiều.

```bash
kubectl -n front-21 describe networkpolicy
kubectl -n back-21 describe networkpolicy
kubectl -n back-21 get svc api -o yaml
kubectl get namespace front-21 --show-labels
```

Có ba lỗi: `front-21` không có rule egress nào tới `api`; `api-from-web` chọn namespace `frontend-21` không tồn tại; và nó mở cổng 8080 của Service trong khi NetworkPolicy tính theo cổng của Pod là 80.

```bash
kubectl -n back-21 edit networkpolicy api-from-web
```

Đổi `frontend-21` thành `front-21` và `port: 8080` thành `port: 80`. Sau đó mở chiều đi ra:

```bash
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-to-api
  namespace: front-21
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
  - Egress
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: back-21
      podSelector:
        matchLabels:
          app: api
    ports:
    - protocol: TCP
      port: 80
EOF
```
@@check
```bash
kubectl -n front-21 exec web -- wget -qO- -T 3 http://api.back-21:8080   # trang chào của nginx
kubectl -n front-21 run intruder --image=busybox:1.36 --restart=Never --command -- sleep 600
kubectl -n front-21 wait --for=condition=Ready pod/intruder --timeout=60s
kubectl -n front-21 exec intruder -- wget -qO- -T 3 http://api.back-21:8080   # hết thời gian chờ
kubectl -n front-21 delete pod intruder --now
```
@@traps
- Chỉ sửa ingress bên `back-21` là chưa đủ: `default-deny` ở `front-21` vẫn chặn egress và triệu chứng không đổi.
- `ports` trong NetworkPolicy là cổng trên Pod đích sau khi Service đã chuyển đổi; ghi cổng 8080 của Service thì kết nối vẫn bị chặn.

@@@ cka-nw-netpol-08
comp: nw-netpol
level: 3
minutes: 12
title: Phân tầng mạng cho ứng dụng ba lớp từ trạng thái mở hoàn toàn
context: namespace `stack-33`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Namespace `stack-33` có ba Pod kèm Service cùng tên: `web` (label `tier=web`, cổng 80), `api` (`tier=api`, cổng 8080), `db` (`tier=db`, cổng 5432). Chưa có NetworkPolicy nào.

Tạo các NetworkPolicy sao cho:

1. Mặc định mọi Pod trong namespace bị chặn cả ingress lẫn egress (policy tên `default-deny`).
2. Mọi Pod phân giải được tên qua cổng 53 (UDP và TCP).
3. `web` nhận kết nối TCP 80 từ mọi nguồn và chỉ được gọi tiếp tới `api` cổng 8080.
4. `api` chỉ nhận từ `web` và chỉ được gọi tiếp tới `db` cổng 5432.
5. `db` chỉ nhận từ `api` và không gọi đi đâu ngoài DNS.
@@setup
Cần cluster có CNI thực thi NetworkPolicy.

```bash
kubectl create namespace stack-33
for spec in web:80 api:8080 db:5432; do
  name=${spec%:*}; port=${spec#*:}
  kubectl -n stack-33 run "$name" --image=busybox:1.36 --labels=tier="$name" --command -- sh -c "mkdir -p /www && echo $name > /www/index.html && httpd -f -p $port -h /www"
  kubectl -n stack-33 expose pod "$name" --port="$port"
done
```
@@solution
Viết một policy chặn, một policy DNS dùng chung, rồi mỗi tầng một policy gồm cả ingress và egress của chính nó. Mỗi luồng giữa hai tầng cần đủ hai đầu.

```bash
cat > /tmp/stack.yaml <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny, namespace: stack-33}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: allow-dns, namespace: stack-33}
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
  - ports:
    - {protocol: UDP, port: 53}
    - {protocol: TCP, port: 53}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: web, namespace: stack-33}
spec:
  podSelector: {matchLabels: {tier: web}}
  policyTypes: [Ingress, Egress]
  ingress:
  - ports: [{protocol: TCP, port: 80}]
  egress:
  - to: [{podSelector: {matchLabels: {tier: api}}}]
    ports: [{protocol: TCP, port: 8080}]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: api, namespace: stack-33}
spec:
  podSelector: {matchLabels: {tier: api}}
  policyTypes: [Ingress, Egress]
  ingress:
  - from: [{podSelector: {matchLabels: {tier: web}}}]
    ports: [{protocol: TCP, port: 8080}]
  egress:
  - to: [{podSelector: {matchLabels: {tier: db}}}]
    ports: [{protocol: TCP, port: 5432}]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: db, namespace: stack-33}
spec:
  podSelector: {matchLabels: {tier: db}}
  policyTypes: [Ingress]
  ingress:
  - from: [{podSelector: {matchLabels: {tier: api}}}]
    ports: [{protocol: TCP, port: 5432}]
EOF
kubectl apply -f /tmp/stack.yaml
```
@@check
```bash
kubectl -n stack-33 exec web -- wget -qO- -T 3 http://api:8080    # api
kubectl -n stack-33 exec api -- wget -qO- -T 3 http://db:5432     # db
kubectl -n stack-33 exec web -- wget -qO- -T 3 http://db:5432     # hết thời gian chờ
kubectl -n stack-33 exec db -- wget -qO- -T 3 http://api:8080     # hết thời gian chờ
kubectl -n stack-33 exec api -- wget -qO- -T 3 http://web         # hết thời gian chờ
```
@@traps
- Chỉ mở ingress cho `api` mà quên egress của `web` thì luồng vẫn bị `default-deny` chặn ở đầu gọi.
- Rule ingress của `web` chỉ có `ports`, không có `from`, mới là "mọi nguồn"; viết `from: [{podSelector: {}}]` chỉ cho Pod cùng namespace.
