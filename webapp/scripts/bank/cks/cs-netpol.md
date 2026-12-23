@@@ cks-cs-netpol-01
comp: cs-netpol
level: 1
minutes: 4
title: Chặn toàn bộ lưu lượng đi vào các Pod của một namespace
context: namespace `vault-01`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: cks-study-guide, ckadbook-23
@@task
Namespace `vault-01` đang chạy Pod `keeper` (Service `keeper`, cổng 80) và Pod `visitor`. Hiện mọi Pod trong cluster đều gọi được vào `keeper`.

Tạo NetworkPolicy tên `default-deny-ingress` trong `vault-01` sao cho mọi Pod của namespace này, kể cả Pod tạo sau, không nhận bất kỳ kết nối đi vào nào. Lưu lượng đi ra không được bị ảnh hưởng.
@@setup
Cần cluster dùng CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace vault-01
kubectl -n vault-01 run keeper --image=nginx:1.27 --labels=app=keeper --port=80 --expose
kubectl -n vault-01 run visitor --image=curlimages/curl:8.10.1 --command -- sleep 3600
kubectl -n vault-01 wait --for=condition=Ready pod --all --timeout=120s
```
@@solution
Không có lệnh imperative cho NetworkPolicy, nên dán YAML ngắn. `podSelector: {}` chọn mọi Pod; khai `Ingress` trong `policyTypes` mà không có rule `ingress` nghĩa là chặn hết chiều vào.

```bash
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: vault-01
spec:
  podSelector: {}
  policyTypes:
  - Ingress
YAML
```
@@check
```bash
kubectl -n vault-01 describe networkpolicy default-deny-ingress
kubectl -n vault-01 exec visitor -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://keeper   # 000 (hết thời gian chờ)
kubectl -n vault-01 get networkpolicy default-deny-ingress -o jsonpath='{.spec.policyTypes}'      # ["Ingress"]
```
@@traps
- Viết `ingress:` kèm một phần tử `- {}` là cho phép mọi nguồn, tức ngược hẳn với yêu cầu chặn.
- Thêm `Egress` vào `policyTypes` mà không có rule sẽ chặn cả chiều ra, gồm cả DNS, và bị tính sai vì đề yêu cầu giữ nguyên chiều ra.

@@@ cks-cs-netpol-02
comp: cs-netpol
level: 2
minutes: 6
title: Cô lập hai chiều một namespace nhưng vẫn phân giải được tên miền
context: namespace `batch-zone`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: cks-study-guide, ckadbook-23
@@task
Namespace `batch-zone` chạy các Pod xử lý dữ liệu nhạy cảm, trong đó có Pod `cruncher`.

Tạo đúng một NetworkPolicy tên `lockdown` trong `batch-zone`, áp dụng cho mọi Pod của namespace:

1. Chặn toàn bộ lưu lượng đi vào.
2. Chặn toàn bộ lưu lượng đi ra, ngoại trừ truy vấn DNS (cổng 53, cả UDP và TCP) tới các Pod có label `k8s-app=kube-dns` trong namespace `kube-system`.
@@setup
Cần CNI có thực thi NetworkPolicy và CoreDNS mặc định trong `kube-system`.

```bash
kubectl create namespace batch-zone
kubectl -n batch-zone run cruncher --image=curlimages/curl:8.10.1 --command -- sleep 3600
kubectl create namespace batch-peer
kubectl -n batch-peer run target --image=nginx:1.27 --labels=app=target --port=80 --expose
kubectl -n batch-zone wait --for=condition=Ready pod --all --timeout=120s
kubectl -n batch-peer wait --for=condition=Ready pod --all --timeout=120s
```
@@solution
Một policy khai cả `Ingress` và `Egress`: không có rule `ingress` là chặn hết chiều vào, còn chiều ra chỉ mở DNS. `namespaceSelector` và `podSelector` nằm trong cùng một phần tử của `to` để hai điều kiện được áp dụng đồng thời.

```bash
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: lockdown
  namespace: batch-zone
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  - Egress
  egress:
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
YAML
```
@@check
```bash
kubectl -n batch-zone exec cruncher -- nslookup target.batch-peer.svc.cluster.local   # trả về địa chỉ IP của Service
kubectl -n batch-zone exec cruncher -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://target.batch-peer   # 000
kubectl -n batch-zone describe networkpolicy lockdown   # có cả Ingress và Egress, chỉ mở cổng 53
```
@@traps
- Thêm dấu `-` trước `podSelector` tách thành hai phần tử OR: Pod được đi ra mọi Pod của `kube-system`, không chỉ DNS.
- Chỉ mở UDP 53 thì truy vấn thường vẫn chạy nhưng các câu trả lời lớn phải chuyển sang TCP sẽ lỗi, và đề yêu cầu cả hai giao thức.
- Đặt `ports` thành một phần tử riêng của `egress` sẽ mở cổng 53 tới mọi đích và mở mọi cổng tới CoreDNS.

@@@ cks-cs-netpol-03
comp: cs-netpol
level: 2
minutes: 6
title: Siết policy của cơ sở dữ liệu đang nhận quá nhiều nguồn
context: namespace `ledger`, `analytics`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: cks-study-guide, ckadbook-23
@@task
Pod `db` trong namespace `ledger` (Service `db`, cổng 80) được bảo vệ bằng NetworkPolicy `db-access`. Đội bảo mật phát hiện policy này cho phép nhiều nguồn hơn dự định.

Sửa policy `db-access` (giữ nguyên tên) sao cho `db` chỉ nhận kết nối TCP cổng 80 từ những Pod thoả đồng thời hai điều kiện:

- nằm trong namespace có label `team=analytics`;
- có label `role=reporter`.

Không tạo thêm policy và không đổi label của namespace hay Pod.
@@setup
Cần CNI có thực thi NetworkPolicy.

```bash
kubectl create namespace ledger
kubectl create namespace analytics
kubectl label namespace analytics team=analytics
kubectl -n ledger run db --image=nginx:1.27 --labels=app=db --port=80 --expose
kubectl -n ledger run probe --image=curlimages/curl:8.10.1 --labels=role=reporter --command -- sleep 3600
kubectl -n analytics run reporter --image=curlimages/curl:8.10.1 --labels=role=reporter --command -- sleep 3600
kubectl -n analytics run scratch --image=curlimages/curl:8.10.1 --command -- sleep 3600
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-access
  namespace: ledger
spec:
  podSelector:
    matchLabels:
      app: db
  policyTypes:
  - Ingress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          team: analytics
    - podSelector:
        matchLabels:
          role: reporter
    ports:
    - protocol: TCP
      port: 80
YAML
kubectl -n ledger wait --for=condition=Ready pod --all --timeout=120s
kubectl -n analytics wait --for=condition=Ready pod --all --timeout=120s
```
@@solution
Đọc policy hiện tại: `from` có hai phần tử riêng nên được hiểu là OR, tức mọi Pod của `analytics`, cộng mọi Pod `role=reporter` trong chính `ledger`.

```bash
kubectl -n ledger get networkpolicy db-access -o yaml
kubectl -n ledger edit networkpolicy db-access
```

Gộp hai selector vào một phần tử bằng cách bỏ dấu `-` trước `podSelector`. Phần `ingress` sau khi sửa:

```yaml
ingress:
- from:
  - namespaceSelector:
      matchLabels:
        team: analytics
    podSelector:
      matchLabels:
        role: reporter
  ports:
  - protocol: TCP
    port: 80
```
@@check
```bash
kubectl -n analytics exec reporter -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://db.ledger   # 200
kubectl -n analytics exec scratch -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://db.ledger    # 000
kubectl -n ledger exec probe -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://db.ledger         # 000
```
@@traps
- `podSelector` đứng một mình trong `from` chỉ chọn Pod cùng namespace với policy, nên bản gốc đang mở cửa cho Pod trong `ledger`.
- Chỉ kiểm chiều được phép thì bản sai cũng trả `200`; phải thử cả Pod không có label và Pod đúng label nhưng sai namespace.

@@@ cks-cs-netpol-04
comp: cs-netpol
level: 2
minutes: 6
title: Chỉ cho lưu lượng nội bộ và namespace cổng vào tới một tenant
context: namespace `tenant-blue`, `edge-gw`, `tenant-red`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: cks-study-guide, ckadbook-23
@@task
Cluster có nhiều tenant. Tạo NetworkPolicy `tenant-boundary` trong namespace `tenant-blue`, áp dụng cho mọi Pod của namespace đó, sao cho chiều đi vào chỉ được chấp nhận từ:

- các Pod trong chính `tenant-blue`;
- mọi Pod trong namespace `edge-gw`.

Mọi nguồn khác, ví dụ Pod trong `tenant-red`, phải bị chặn. Không hạn chế chiều đi ra và không thêm label nào cho namespace.
@@setup
Cần CNI có thực thi NetworkPolicy.

```bash
kubectl create namespace tenant-blue
kubectl create namespace tenant-red
kubectl create namespace edge-gw
kubectl -n tenant-blue run portal --image=nginx:1.27 --labels=app=portal --port=80 --expose
for ns in tenant-blue tenant-red edge-gw; do
  kubectl -n "$ns" run client --image=curlimages/curl:8.10.1 --command -- sleep 3600
done
for ns in tenant-blue tenant-red edge-gw; do
  kubectl -n "$ns" wait --for=condition=Ready pod --all --timeout=120s
done
```
@@solution
Namespace nào cũng có sẵn label `kubernetes.io/metadata.name`, nên chọn `edge-gw` theo label này mà không phải gắn thêm. Hai nguồn là quan hệ OR, vì vậy viết thành hai phần tử của `from`.

```bash
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: tenant-boundary
  namespace: tenant-blue
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector: {}
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: edge-gw
YAML
```
@@check
```bash
kubectl -n tenant-blue exec client -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://portal.tenant-blue   # 200
kubectl -n edge-gw exec client -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://portal.tenant-blue       # 200
kubectl -n tenant-red exec client -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://portal.tenant-blue    # 000
```
@@traps
- Dùng `namespaceSelector: {}` để nói "trong cùng namespace" thực ra chọn mọi namespace; nội bộ namespace phải viết là `podSelector: {}`.
- Viết `matchLabels: {name: edge-gw}` khi namespace không có label `name` sẽ không khớp gì, và lưu lượng từ cổng vào bị chặn âm thầm.

@@@ cks-cs-netpol-05
comp: cs-netpol
level: 3
minutes: 12
title: Chỉ mở đúng luồng gọi của ứng dụng ba tầng
context: namespace `checkout-07`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
docs: Declare Network Policy | https://kubernetes.io/docs/tasks/administer-cluster/declare-network-policy/
refs: cks-study-guide, ckadbook-23
@@task
Namespace `checkout-07` có ba Pod `web`, `api`, `store` (label `tier=web`, `tier=api`, `tier=store`), mỗi Pod có Service cùng tên ở cổng 80.

Cấu hình NetworkPolicy trong namespace này để:

1. Mặc định mọi Pod bị chặn cả chiều vào và chiều ra (policy `default-deny`).
2. Mọi Pod được truy vấn DNS (UDP và TCP 53) tới namespace `kube-system` (policy `allow-dns`).
3. `web` được gọi `api` ở TCP 80, và `api` được gọi `store` ở TCP 80.

Không luồng nào khác được phép, kể cả `web` gọi thẳng `store`.
@@setup
Cần CNI có thực thi NetworkPolicy.

```bash
kubectl create namespace checkout-07
for t in web api store; do
  kubectl -n checkout-07 run "$t" --image=nginx:1.27 --labels=tier="$t" --port=80 --expose
done
kubectl -n checkout-07 wait --for=condition=Ready pod --all --timeout=120s
```
@@solution
Khi cả hai đầu đều bị chặn mặc định, mỗi luồng cần hai phép: egress ở Pod gọi và ingress ở Pod được gọi. `web` chỉ có egress, `store` chỉ có ingress, còn `api` có cả hai.

```bash
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
  namespace: checkout-07
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-dns
  namespace: checkout-07
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: kube-system
    ports:
    - {protocol: UDP, port: 53}
    - {protocol: TCP, port: 53}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-flow
  namespace: checkout-07
spec:
  podSelector:
    matchLabels: {tier: web}
  policyTypes: [Egress]
  egress:
  - to:
    - podSelector:
        matchLabels: {tier: api}
    ports:
    - {protocol: TCP, port: 80}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-flow
  namespace: checkout-07
spec:
  podSelector:
    matchLabels: {tier: api}
  policyTypes: [Ingress, Egress]
  ingress:
  - from:
    - podSelector:
        matchLabels: {tier: web}
    ports:
    - {protocol: TCP, port: 80}
  egress:
  - to:
    - podSelector:
        matchLabels: {tier: store}
    ports:
    - {protocol: TCP, port: 80}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: store-flow
  namespace: checkout-07
spec:
  podSelector:
    matchLabels: {tier: store}
  policyTypes: [Ingress]
  ingress:
  - from:
    - podSelector:
        matchLabels: {tier: api}
    ports:
    - {protocol: TCP, port: 80}
YAML
```
@@check
```bash
kubectl -n checkout-07 exec web -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://api     # 200
kubectl -n checkout-07 exec api -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://store   # 200
kubectl -n checkout-07 exec web -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://store   # 000
kubectl -n checkout-07 exec store -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://api   # 000
```
@@traps
- Chỉ viết rule `ingress` cho `api` và `store` mà quên `egress` ở Pod gọi thì mọi luồng vẫn bị `default-deny` chặn.
- Quên `allow-dns` làm `curl http://api` lỗi phân giải tên dù policy giữa các tầng đã đúng, dễ dẫn tới sửa nhầm chỗ.

@@@ cks-cs-netpol-06
comp: cs-netpol
level: 1
minutes: 5
title: Tìm policy khiến lớp chặn mặc định mất tác dụng
context: namespace `records-22`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: cks-study-guide, ckadbook-23
@@task
Namespace `records-22` đã có policy `default-deny` cho chiều vào. Theo thiết kế, Pod `records` (Service `records`, cổng 80) chỉ được nhận kết nối từ Pod có label `role=clerk`. Thực tế Pod `outsider` trong cùng namespace vẫn gọi được.

1. Ghi tên NetworkPolicy gây ra lỗ hổng vào tệp `/opt/course/1/leaky-policy.txt`.
2. Xoá đúng policy đó. Giữ nguyên các policy còn lại và đảm bảo Pod `clerk` vẫn gọi được `records`.
@@setup
Cần CNI có thực thi NetworkPolicy.

```bash
kubectl create namespace records-22
kubectl -n records-22 run records --image=nginx:1.27 --labels=app=records --port=80 --expose
kubectl -n records-22 run clerk --image=curlimages/curl:8.10.1 --labels=role=clerk --command -- sleep 3600
kubectl -n records-22 run outsider --image=curlimages/curl:8.10.1 --command -- sleep 3600
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny, namespace: records-22}
spec:
  podSelector: {}
  policyTypes: [Ingress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: allow-clerk, namespace: records-22}
spec:
  podSelector: {matchLabels: {app: records}}
  ingress:
  - from:
    - podSelector: {matchLabels: {role: clerk}}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: allow-healthz, namespace: records-22}
spec:
  podSelector: {matchLabels: {app: records}}
  ingress:
  - {}
YAML
kubectl -n records-22 wait --for=condition=Ready pod --all --timeout=120s
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
NetworkPolicy chỉ cộng dồn quyền cho phép: chỉ cần một policy mở là `default-deny` không chặn được nữa. Liệt kê và đọc phần `ingress` của từng policy chọn trúng `records`, đừng tin vào tên gọi.

```bash
kubectl -n records-22 get networkpolicy -o yaml
```

`allow-healthz` có rule `- {}`, tức cho phép mọi nguồn trên mọi cổng. Ghi tên rồi xoá.

```bash
echo allow-healthz > /opt/course/1/leaky-policy.txt
kubectl -n records-22 delete networkpolicy allow-healthz
```
@@check
```bash
cat /opt/course/1/leaky-policy.txt          # allow-healthz
kubectl -n records-22 get networkpolicy     # còn allow-clerk và default-deny
kubectl -n records-22 exec outsider -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://records   # 000
kubectl -n records-22 exec clerk -- curl -s -m 3 -o /dev/null -w '%{http_code}\n' http://records      # 200
```
@@traps
- `ingress: []` là chặn hết còn `ingress: [{}]` là cho phép hết; nhìn lướt rất dễ đọc ngược hai trường hợp này.
- Thêm một policy chặn khác không sửa được gì, vì không có policy nào ghi đè quyền mà policy khác đã cho phép.
