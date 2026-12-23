@@@ cka-nw-dns-01
comp: nw-dns
level: 1
minutes: 5
title: Ghi lại tên DNS đầy đủ của một Service và một Pod
context: namespace `lookup-17`
docs: DNS for Services and Pods | https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
refs: ckabook-17
@@task
Trong namespace `lookup-17` có Service `inventory` và Pod `probe-target`. Cluster dùng domain `cluster.local`.

1. Ghi tên DNS đầy đủ (FQDN) của Service `inventory` vào `/opt/course/1/service.txt`.
2. Ghi tên DNS dạng địa chỉ IP của Pod `probe-target` (bản ghi trong vùng `pod`) vào `/opt/course/1/pod.txt`.
3. Từ một Pod tạm dùng image `busybox:1.36`, phân giải tên của Service và ghi output vào `/opt/course/1/lookup.txt`.
@@setup
```bash
kubectl create namespace lookup-17
kubectl -n lookup-17 create deployment inventory --image=nginx:1.27-alpine
kubectl -n lookup-17 expose deployment inventory --port=80
kubectl -n lookup-17 run probe-target --image=nginx:1.27-alpine
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
Service có tên dạng `<service>.<namespace>.svc.cluster.local`. Pod có bản ghi `<IP thay dấu chấm bằng gạch ngang>.<namespace>.pod.cluster.local`, nên cần lấy IP trước.

```bash
echo inventory.lookup-17.svc.cluster.local > /opt/course/1/service.txt
IP=$(kubectl -n lookup-17 get pod probe-target -o jsonpath='{.status.podIP}')
echo "${IP//./-}.lookup-17.pod.cluster.local" > /opt/course/1/pod.txt
kubectl -n lookup-17 run dns-tmp --image=busybox:1.36 --restart=Never --rm -i -- \
  nslookup inventory.lookup-17.svc.cluster.local > /opt/course/1/lookup.txt
```
@@check
```bash
cat /opt/course/1/service.txt   # inventory.lookup-17.svc.cluster.local
cat /opt/course/1/pod.txt       # dạng 10-244-1-7.lookup-17.pod.cluster.local, khớp IP của probe-target
cat /opt/course/1/lookup.txt    # có Address trùng ClusterIP của Service inventory
kubectl -n lookup-17 get service inventory
```
@@traps
- Tên Pod không tạo ra bản ghi DNS: `probe-target.lookup-17.pod.cluster.local` không phân giải được.
- Giữ nguyên dấu chấm trong phần IP làm tên sai; bản ghi trong vùng `pod` dùng dấu gạch ngang.

@@@ cka-nw-dns-02
comp: nw-dns
level: 2
minutes: 7
title: Cho cluster phân giải một tên nội bộ tới địa chỉ cố định
context: ConfigMap `coredns` trong namespace `kube-system`
docs: Customizing DNS Service | https://kubernetes.io/docs/tasks/administer-cluster/dns-custom-nameservers/
refs: ckabook-17
@@task
Một hệ thống cũ nằm ngoài cluster có địa chỉ `10.20.30.40`. Mọi Pod cần phân giải được tên `erp.corp.internal` về địa chỉ này.

1. Sao lưu ConfigMap `coredns` hiện tại vào `/opt/course/2/coredns-backup.yaml`.
2. Cấu hình CoreDNS để `erp.corp.internal` trả về `10.20.30.40`. Các tên khác, cả trong lẫn ngoài cluster, vẫn phải phân giải như trước.
@@setup
Dùng cluster tập của riêng bạn (kind, minikube hoặc kubeadm) có CoreDNS chạy mặc định.

```bash
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
Sao lưu trước khi sửa, vì Corefile sai làm CoreDNS không khởi động được và mất DNS toàn cluster.

```bash
kubectl -n kube-system get configmap coredns -o yaml > /opt/course/2/coredns-backup.yaml
kubectl -n kube-system edit configmap coredns
```

Trong khối `.:53 { ... }` của `Corefile`, thêm plugin `hosts`, ngang hàng với `kubernetes` và `forward`:

```text
hosts {
    10.20.30.40 erp.corp.internal
    fallthrough
}
```

Mỗi server block chỉ khai báo `hosts` một lần: nếu `Corefile` đã có khối `hosts` (minikube có sẵn), chỉ thêm dòng địa chỉ vào khối đó.

Khởi động lại CoreDNS để áp dụng ngay thay vì chờ plugin `reload`.

```bash
kubectl -n kube-system rollout restart deployment coredns
kubectl -n kube-system rollout status deployment coredns
```
@@check
```bash
kubectl run dns-tmp --image=busybox:1.36 --restart=Never --rm -i -- nslookup erp.corp.internal                      # Address: 10.20.30.40
kubectl run dns-tmp --image=busybox:1.36 --restart=Never --rm -i -- nslookup kubernetes.default.svc.cluster.local   # vẫn phân giải được
kubectl -n kube-system get pods -l k8s-app=kube-dns                                                                 # Running, không restart
ls -l /opt/course/2/coredns-backup.yaml
```
@@traps
- Thiếu `fallthrough` trong khối `hosts` thì các tên không có trong danh sách bị trả lời là không tồn tại thay vì chuyển cho plugin sau.
- Sửa Corefile xong không xem Pod CoreDNS: sai một dấu ngoặc là Pod mới vào CrashLoopBackOff.

@@@ cka-nw-dns-03
comp: nw-dns
level: 2
minutes: 7
title: Thêm một domain thứ hai cho Service trong cluster
context: ConfigMap `coredns` trong namespace `kube-system`
docs: Customizing DNS Service | https://kubernetes.io/docs/tasks/administer-cluster/dns-custom-nameservers/
docs: Debugging DNS Resolution | https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
refs: ckabook-17
@@task
Ứng dụng chuyển từ hệ thống cũ gọi Service bằng domain `corp.lan`.

1. Sao lưu ConfigMap `coredns` vào `/opt/course/3/coredns-backup.yaml`.
2. Cấu hình CoreDNS để Service trong cluster phân giải được bằng cả `<service>.<namespace>.svc.cluster.local` lẫn `<service>.<namespace>.svc.corp.lan`.

Không đổi domain của kubelet.
@@setup
Dùng cluster tập của riêng bạn có CoreDNS chạy mặc định, domain `cluster.local`.

```bash
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Plugin `kubernetes` nhận danh sách zone mà nó phục vụ. Chỉ cần thêm `corp.lan` vào dòng khai báo, giữ nguyên `cluster.local` đứng đầu.

```bash
kubectl -n kube-system get configmap coredns -o yaml > /opt/course/3/coredns-backup.yaml
kubectl -n kube-system edit configmap coredns
```

Sửa dòng mở đầu của khối `kubernetes` trong `Corefile` thành như sau, các dòng bên trong ngoặc giữ nguyên:

```text
kubernetes cluster.local corp.lan in-addr.arpa ip6.arpa {
```

```bash
kubectl -n kube-system rollout restart deployment coredns
kubectl -n kube-system rollout status deployment coredns
```
@@check
```bash
kubectl run dns-tmp --image=busybox:1.36 --restart=Never --rm -i -- nslookup kubernetes.default.svc.corp.lan        # trả ClusterIP của Service kubernetes
kubectl run dns-tmp --image=busybox:1.36 --restart=Never --rm -i -- nslookup kubernetes.default.svc.cluster.local   # cùng địa chỉ
kubectl -n kube-system get pods -l k8s-app=kube-dns                                                                 # Running
```
@@traps
- Thay `cluster.local` bằng `corp.lan` thay vì thêm vào làm mọi lời gọi Service hiện có trong cluster bị hỏng.
- Thêm một server block `corp.lan:53` chỉ có `forward` không làm CoreDNS trả được bản ghi Service cho zone đó.

@@@ cka-nw-dns-04
comp: nw-dns
level: 3
minutes: 10
title: Pod trong toàn cluster không phân giải được tên Service
context: namespace `kube-system` và `dns-check`
docs: Debugging DNS Resolution | https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
refs: ckabook-22, ckabook-17
@@task
Các đội báo rằng ứng dụng không gọi được nhau bằng tên Service, trong khi gọi bằng IP vẫn được. Pod `client` trong namespace `dns-check` dùng để thử.

Khôi phục DNS của cluster để từ `client` phân giải được `web.dns-check.svc.cluster.local`. CoreDNS phải chạy 2 replica. Không sửa Pod `client` và không đổi ClusterIP của Service DNS.
@@setup
Chỉ chạy trên cluster tập của riêng bạn: các lệnh sau làm hỏng DNS toàn cluster.

```bash
kubectl create namespace dns-check
kubectl -n dns-check create deployment web --image=nginx:1.27-alpine
kubectl -n dns-check expose deployment web --port=80
kubectl -n dns-check run client --image=busybox:1.36 -- sleep 86400
kubectl -n kube-system patch service kube-dns -p '{"spec":{"selector":{"k8s-app":"core-dns"}}}'
kubectl -n kube-system scale deployment coredns --replicas=0
```
@@solution
Xác nhận triệu chứng, rồi đi theo chuỗi: Pod dùng nameserver nào, Service đó có endpoint không, Pod CoreDNS có chạy không.

```bash
kubectl -n dns-check exec client -- nslookup web.dns-check.svc.cluster.local
kubectl -n dns-check exec client -- cat /etc/resolv.conf
kubectl -n kube-system get deployment coredns
kubectl -n kube-system get endpointslices -l kubernetes.io/service-name=kube-dns
```

Deployment `coredns` đang ở 0 replica. Tăng lại rồi kiểm tra tiếp, vì có thể còn lỗi thứ hai.

```bash
kubectl -n kube-system scale deployment coredns --replicas=2
kubectl -n kube-system rollout status deployment coredns
kubectl -n kube-system get pods -l k8s-app=kube-dns --show-labels
kubectl -n kube-system describe service kube-dns
```

Pod có nhãn `k8s-app=kube-dns` nhưng Service chọn `k8s-app=core-dns` nên không có endpoint. Sửa selector.

```bash
kubectl -n kube-system patch service kube-dns -p '{"spec":{"selector":{"k8s-app":"kube-dns"}}}'
```
@@check
```bash
kubectl -n kube-system get deployment coredns                                                  # 2/2
kubectl -n kube-system get endpointslices -l kubernetes.io/service-name=kube-dns               # có địa chỉ của hai Pod CoreDNS
kubectl -n dns-check exec client -- nslookup web.dns-check.svc.cluster.local                   # trả ClusterIP của web
```
@@traps
- Chỉ scale CoreDNS lên rồi dừng: Pod chạy đủ nhưng Service `kube-dns` vẫn không có endpoint nên DNS vẫn hỏng.
- Xoá và tạo lại Service `kube-dns` dễ làm đổi ClusterIP, trong khi kubelet vẫn ghi địa chỉ cũ vào `resolv.conf` của Pod.

@@@ cka-nw-dns-05
comp: nw-dns
level: 2
minutes: 7
title: Cấp tên DNS riêng cho từng Pod đơn lẻ
context: namespace `ledger-db`
docs: DNS for Services and Pods | https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
refs: ckabook-17
@@task
Trong namespace `ledger-db`, tạo hai Pod đơn lẻ (không dùng StatefulSet) `db-a` và `db-b`, image `redis:7`, cùng nhãn `app=ledger`, sao cho Pod khác trong cluster phân giải được:

- `primary.ledger-hl.ledger-db.svc.cluster.local` về IP của `db-a`
- `replica.ledger-hl.ledger-db.svc.cluster.local` về IP của `db-b`

Tạo thêm những tài nguyên cần thiết. Cổng của ứng dụng là 6379.
@@setup
```bash
kubectl create namespace ledger-db
```
@@solution
Bản ghi dạng `<hostname>.<subdomain>.<namespace>.svc.cluster.local` cần ba thứ: `spec.hostname` và `spec.subdomain` trên Pod, cùng một headless Service trùng tên với `subdomain` và chọn các Pod đó.

```bash
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Service
metadata:
  name: ledger-hl
  namespace: ledger-db
spec:
  clusterIP: None
  selector:
    app: ledger
  ports:
  - port: 6379
---
apiVersion: v1
kind: Pod
metadata:
  name: db-a
  namespace: ledger-db
  labels:
    app: ledger
spec:
  hostname: primary
  subdomain: ledger-hl
  containers:
  - name: redis
    image: redis:7
---
apiVersion: v1
kind: Pod
metadata:
  name: db-b
  namespace: ledger-db
  labels:
    app: ledger
spec:
  hostname: replica
  subdomain: ledger-hl
  containers:
  - name: redis
    image: redis:7
EOF
kubectl -n ledger-db wait --for=condition=Ready pod/db-a pod/db-b --timeout=90s
```
@@check
```bash
kubectl -n ledger-db get pods -o wide    # ghi lại IP của db-a và db-b
kubectl -n ledger-db run dns-tmp --image=busybox:1.36 --restart=Never --rm -i -- nslookup primary.ledger-hl.ledger-db.svc.cluster.local   # IP của db-a
kubectl -n ledger-db run dns-tmp --image=busybox:1.36 --restart=Never --rm -i -- nslookup replica.ledger-hl.ledger-db.svc.cluster.local   # IP của db-b
```
@@traps
- Tên headless Service khác với `subdomain` thì không có bản ghi nào cho `primary` và `replica`.
- Đặt tên Pod là `db-a` không tự tạo tên DNS; phải có `hostname` nếu muốn nhãn đầu là `primary`.
- Service có ClusterIP thường (không đặt `clusterIP: None`) không tạo bản ghi theo từng Pod.
