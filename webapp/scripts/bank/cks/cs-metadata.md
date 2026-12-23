@@@ cks-cs-metadata-01
comp: cs-metadata
level: 1
minutes: 5
title: Chặn Pod trong namespace truy cập metadata server của cloud
context: namespace `billing-web`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: cks-study-guide, ckabook-20
@@task
Cluster chạy trên máy ảo của một nhà cung cấp cloud, metadata server nằm ở địa chỉ `169.254.169.254`.

Tạo NetworkPolicy `block-metadata` trong namespace `billing-web`, áp dụng cho mọi Pod trong namespace, sao cho:

1. Không Pod nào gửi được traffic tới `169.254.169.254`.
2. Mọi egress khác (tới Pod trong cluster, DNS và địa chỉ bên ngoài) vẫn được phép.

Không thêm quy tắc nào cho ingress.
@@setup
Cần CNI có thực thi NetworkPolicy (ví dụ Calico hoặc Cilium).

```bash
kubectl create namespace billing-web
kubectl -n billing-web create deployment web --image=nginx:1.27
kubectl -n billing-web expose deployment web --port=80
kubectl -n billing-web run probe --image=busybox:1.36 --command -- sleep 1d
```
@@solution
NetworkPolicy chỉ có luật cho phép, không có luật cấm. Muốn chặn một địa chỉ, ta cho phép mọi thứ trừ địa chỉ đó bằng `ipBlock.except`. Thêm `namespaceSelector: {}` vì một số CNI không tính IP của Pod vào `ipBlock`.

```bash
cat <<'YAML' | kubectl apply -f -
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: block-metadata
  namespace: billing-web
spec:
  podSelector: {}
  policyTypes: ["Egress"]
  egress:
  - to:
    - ipBlock:
        cidr: 0.0.0.0/0
        except:
        - 169.254.169.254/32
    - namespaceSelector: {}
YAML
```
@@check
```bash
kubectl -n billing-web describe networkpolicy block-metadata          # Except: 169.254.169.254/32, chỉ có Egress
kubectl -n billing-web exec probe -- wget -qO- -T 3 http://web        # ra trang chào của nginx
kubectl -n billing-web exec probe -- wget -qO- -T 3 http://169.254.169.254   # thất bại (timeout)
```
Trên cluster tập không có metadata server thì lệnh cuối vốn đã thất bại, nên hãy dựa vào `describe` để xác nhận quy tắc.
@@traps
- `except` phải nằm trong `ipBlock`, cùng cấp với `cidr`, và viết dạng CIDR `169.254.169.254/32`; thiếu `/32` thì API server từ chối.
- Khai báo `policyTypes: ["Egress"]` rồi để `egress` rỗng hoặc chỉ cho DNS sẽ cắt toàn bộ egress còn lại, trái yêu cầu của đề.
- NetworkPolicy là namespaced: quên `namespace` thì policy được tạo ở namespace hiện tại và `billing-web` vẫn không được bảo vệ.

@@@ cks-cs-metadata-02
comp: cs-metadata
level: 2
minutes: 7
title: Chỉ cho một nhóm Pod được gọi metadata server
context: namespace `cloud-ops`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: cks-study-guide, ckabook-20
@@task
Trong namespace `cloud-ops`, chỉ Pod có label `metadata-access=true` mới được phép gọi metadata server `169.254.169.254` qua TCP cổng `80`.

1. Tạo NetworkPolicy `deny-metadata` áp cho mọi Pod: cho phép mọi egress trừ tới `169.254.169.254`.
2. Tạo NetworkPolicy `allow-metadata` chỉ áp cho Pod có label `metadata-access=true`: cho phép egress tới `169.254.169.254` cổng TCP `80`.

Pod `inventory` thuộc nhóm được phép, Pod `frontend` thì không. Không đổi label của Pod.
@@setup
Cần CNI có thực thi NetworkPolicy.

```bash
kubectl create namespace cloud-ops
kubectl -n cloud-ops run inventory --image=busybox:1.36 --labels=metadata-access=true --command -- sleep 1d
kubectl -n cloud-ops run frontend --image=busybox:1.36 --labels=app=frontend --command -- sleep 1d
```
@@solution
Các NetworkPolicy cộng dồn luật cho phép: policy thứ nhất mở mọi egress trừ metadata cho tất cả, policy thứ hai mở thêm đúng metadata cho nhóm có label.

```bash
cat <<'YAML' | kubectl apply -f -
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-metadata
  namespace: cloud-ops
spec:
  podSelector: {}
  policyTypes: ["Egress"]
  egress:
  - to:
    - ipBlock:
        cidr: 0.0.0.0/0
        except:
        - 169.254.169.254/32
    - namespaceSelector: {}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-metadata
  namespace: cloud-ops
spec:
  podSelector:
    matchLabels:
      metadata-access: "true"
  policyTypes: ["Egress"]
  egress:
  - to:
    - ipBlock:
        cidr: 169.254.169.254/32
    ports:
    - protocol: TCP
      port: 80
YAML
```
@@check
```bash
kubectl -n cloud-ops describe networkpolicy deny-metadata    # PodSelector rỗng (mọi Pod), có Except
kubectl -n cloud-ops describe networkpolicy allow-metadata   # PodSelector metadata-access=true, cổng 80/TCP
kubectl -n cloud-ops get pods --show-labels                  # chỉ inventory có metadata-access=true
```
Trên máy ảo cloud thật, `wget -T 3 http://169.254.169.254` từ `frontend` bị timeout, còn từ `inventory` thì nối được.
@@traps
- Giá trị label `true` trong YAML phải đặt trong dấu nháy; viết `metadata-access: true` là kiểu boolean và API server từ chối.
- Đặt `ports` thành một phần tử riêng trong danh sách `egress` (thêm dấu `-`) sẽ mở cổng 80 tới mọi địa chỉ thay vì chỉ tới metadata server.

@@@ cks-cs-metadata-03
comp: cs-metadata
level: 3
minutes: 9
title: Pod backend vẫn gọi được metadata server dù đã có policy chặn
context: namespace `ledger-api`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
docs: NodeLocal DNSCache | https://kubernetes.io/docs/tasks/administer-cluster/nodelocaldns/
refs: cks-study-guide, ckabook-20
@@task
Namespace `ledger-api` đã có NetworkPolicy `deny-metadata`, nhưng đội bảo mật phát hiện Pod `api` vẫn gọi được `169.254.169.254`.

1. Tìm NetworkPolicy đang mở đường tới metadata server và ghi tên của nó vào `/opt/course/41/policy.txt`.
2. Sửa policy đó để Pod `api` không còn tới được `169.254.169.254`, nhưng vẫn truy vấn được DNS cache cục bộ tại `169.254.20.10` qua UDP và TCP cổng `53`.

Không xoá policy nào, không sửa `deny-metadata`, không đổi label của Pod.
@@setup
Cần CNI có thực thi NetworkPolicy.

```bash
kubectl create namespace ledger-api
sudo mkdir -p /opt/course/41 && sudo chown "$USER" /opt/course/41
kubectl -n ledger-api run api --image=busybox:1.36 --labels=app=api,tier=backend --command -- sleep 1d
cat <<'YAML' | kubectl apply -f -
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: deny-metadata, namespace: ledger-api}
spec:
  podSelector: {}
  policyTypes: ["Egress"]
  egress:
  - to:
    - ipBlock: {cidr: 0.0.0.0/0, except: ["169.254.169.254/32"]}
    - namespaceSelector: {}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: backend-infra, namespace: ledger-api}
spec:
  podSelector:
    matchLabels: {tier: backend}
  policyTypes: ["Egress"]
  egress:
  - to:
    - ipBlock: {cidr: 169.254.0.0/16}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: api-database, namespace: ledger-api}
spec:
  podSelector:
    matchLabels: {app: api}
  policyTypes: ["Egress"]
  egress:
  - to:
    - ipBlock: {cidr: 10.50.0.0/24}
    ports:
    - {protocol: TCP, port: 5432}
YAML
```
@@solution
Luật của các policy được cộng lại, nên `except` trong `deny-metadata` không cấm được thứ mà policy khác cho phép. Cần xem mọi policy chọn trúng Pod `api` và tìm `ipBlock` bao trùm `169.254.169.254`.

```bash
kubectl -n ledger-api get pod api --show-labels
kubectl -n ledger-api describe networkpolicy
```

`backend-infra` chọn `tier=backend` và cho phép cả dải `169.254.0.0/16`, trong đó có metadata server. Ghi tên rồi thu hẹp dải về đúng địa chỉ DNS cache.

```bash
echo backend-infra > /opt/course/41/policy.txt
kubectl -n ledger-api edit networkpolicy backend-infra
```

Thay toàn bộ `spec.egress` bằng:

```yaml
egress:
- to:
  - ipBlock:
      cidr: 169.254.20.10/32
  ports:
  - protocol: UDP
    port: 53
  - protocol: TCP
    port: 53
```
@@check
```bash
cat /opt/course/41/policy.txt                                # backend-infra
kubectl -n ledger-api get networkpolicy                      # vẫn đủ 3 policy
kubectl -n ledger-api describe networkpolicy backend-infra   # chỉ còn 169.254.20.10/32, cổng 53/UDP và 53/TCP
```
Rà lại cả ba policy: không còn `ipBlock` nào chứa `169.254.169.254` mà không loại trừ nó. Trên cloud thật, `wget -T 3 http://169.254.169.254` từ Pod `api` phải timeout.
@@traps
- Chỉ sửa hay tạo thêm policy "chặn" không có tác dụng, vì không policy nào thu hồi được quyền do policy khác đã cấp.
- Xoá khối `to` mà chỉ giữ `ports` trong `backend-infra` sẽ mở cổng 53 tới mọi đích, gồm cả metadata server.
