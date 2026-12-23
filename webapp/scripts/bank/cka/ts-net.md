@@@ cka-ts-net-01
comp: ts-net
level: 1
minutes: 4
title: Service của catalog không trả lời dù Pod đang chạy
context: namespace `shop-01`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckabook-17, ckabook-21
@@task
Trong namespace `shop-01`, Deployment `catalog` chạy 2 Pod `nginx:1.27` và được expose qua Service `catalog` cổng 80. Các Pod đều Running và Ready, nhưng gọi `http://catalog` từ trong namespace không nhận được phản hồi.

Tìm nguyên nhân và sửa để Service `catalog` chuyển được lưu lượng tới cả 2 Pod. Không sửa Deployment và không tạo lại Service với tên khác.
@@setup
```bash
kubectl create namespace shop-01
kubectl -n shop-01 create deployment catalog --image=nginx:1.27 --replicas=2
kubectl -n shop-01 expose deployment catalog --port=80
kubectl -n shop-01 set selector service catalog app=catalogue
```
@@solution
Pod khoẻ mà Service không trả lời thì xem EndpointSlice trước: danh sách rỗng nghĩa là selector không chọn được Pod nào.

```bash
kubectl -n shop-01 get endpointslice -l kubernetes.io/service-name=catalog
kubectl -n shop-01 get service catalog -o wide
kubectl -n shop-01 get pods --show-labels
```

Cột `SELECTOR` là `app=catalogue`, còn Pod mang nhãn `app=catalog`. Sửa selector của Service:

```bash
kubectl -n shop-01 set selector service catalog app=catalog
```
@@check
```bash
kubectl -n shop-01 get endpointslice -l kubernetes.io/service-name=catalog   # có 2 địa chỉ Pod, cổng 80
kubectl -n shop-01 run probe --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://catalog   # trang chào của nginx
```
@@traps
- Đổi nhãn trong template của Deployment cho khớp Service là sai đề; ngoài ra `spec.selector` của Deployment không sửa được nên lệnh apply còn bị từ chối.
- `kubectl set selector` thay toàn bộ selector bằng giá trị mới: nếu Service có nhiều nhãn trong selector thì phải ghi lại đủ.

@@@ cka-ts-net-02
comp: ts-net
level: 1
minutes: 4
title: Kết nối tới Service report-api bị từ chối
context: namespace `bi-02`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckabook-17
@@task
Trong namespace `bi-02`, Deployment `report-api` (image `httpd:2.4`, 2 replica) được expose qua Service `report-api`. Các ứng dụng khác gọi `http://report-api:8080` và bị `Connection refused`.

Sửa để lời gọi `http://report-api:8080` thành công. Cổng của Service phải giữ nguyên là `8080`, không sửa Deployment.
@@setup
```bash
kubectl create namespace bi-02
kubectl -n bi-02 create deployment report-api --image=httpd:2.4 --replicas=2
kubectl -n bi-02 expose deployment report-api --port=8080 --target-port=8080
```
@@solution
Trước hết xem Service có endpoint không và endpoint trỏ tới cổng nào, rồi đối chiếu với cổng mà tiến trình thật sự nghe.

```bash
kubectl -n bi-02 get endpointslice -l kubernetes.io/service-name=report-api
kubectl -n bi-02 describe service report-api
kubectl -n bi-02 exec deploy/report-api -- grep -E '^Listen' /usr/local/apache2/conf/httpd.conf
```

Endpoint có đủ 2 Pod nhưng trỏ tới cổng 8080, trong khi httpd nghe cổng 80. Chỉ cần sửa `targetPort`:

```bash
kubectl -n bi-02 patch service report-api --type=json \
  -p='[{"op":"replace","path":"/spec/ports/0/targetPort","value":80}]'
```
@@check
```bash
kubectl -n bi-02 get service report-api -o jsonpath='{.spec.ports[0].port} {.spec.ports[0].targetPort}{"\n"}'   # 8080 80
kubectl -n bi-02 run probe --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://report-api:8080   # It works!
```
@@traps
- Đổi `port` của Service thành 80 thì ứng dụng gọi cổng 8080 vẫn hỏng: chỉ `targetPort` là sai.
- Trường `containerPort` chỉ mang tính khai báo: thêm hay sửa nó không làm httpd đổi cổng nghe.

@@@ cka-ts-net-03
comp: ts-net
level: 1
minutes: 4
title: Ứng dụng web không kết nối được tới cache ở namespace khác
context: namespace `web-03` và `data-03`
docs: DNS for Services and Pods | https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
refs: ckabook-17
@@task
Deployment `session-web` trong namespace `web-03` kiểm tra kết nối tới Redis mỗi 5 giây và ghi kết quả ra log. Redis chạy trong namespace `data-03`, được expose qua Service `session-cache` cổng 6379. Hiện log chỉ báo lỗi kết nối.

Sửa cấu hình của `session-web` để log in ra `PONG`. Không tạo thêm Service và không chuyển Redis sang namespace khác.
@@setup
```bash
kubectl create namespace data-03
kubectl create namespace web-03
kubectl -n data-03 create deployment session-cache --image=redis:7
kubectl -n data-03 expose deployment session-cache --port=6379
kubectl -n web-03 create deployment session-web --image=redis:7 -- \
  sh -c 'while true; do redis-cli -h "$CACHE_HOST" ping; sleep 5; done'
kubectl -n web-03 set env deployment/session-web CACHE_HOST=session-cache
```
@@solution
Log và biến môi trường cho biết ứng dụng đang gọi tên gì.

```bash
kubectl -n web-03 logs deploy/session-web --tail=3
kubectl -n web-03 set env deployment/session-web --list
kubectl -n data-03 get service session-cache
```

Tên ngắn `session-cache` chỉ được tìm trong namespace của Pod gọi (`web-03`), mà Service nằm ở `data-03`. Đổi sang tên có kèm namespace; Deployment sẽ tự rollout Pod mới.

```bash
kubectl -n web-03 set env deployment/session-web \
  CACHE_HOST=session-cache.data-03.svc.cluster.local
kubectl -n web-03 rollout status deployment/session-web
```
@@check
```bash
kubectl -n web-03 logs deploy/session-web --tail=3   # PONG
```
@@traps
- Sửa biến bằng `kubectl exec` rồi `export` trong container không có tác dụng với tiến trình đang chạy và mất khi Pod được tạo lại.
- Ghi ClusterIP cứng vào biến môi trường chạy được lúc này nhưng hỏng ngay khi Service được tạo lại với IP khác.

@@@ cka-ts-net-04
comp: ts-net
level: 1
minutes: 5
title: Mọi tên Service trong cluster đều không phân giải được
context: cả cluster; namespace `ledger-04` để kiểm thử
docs: Debugging DNS Resolution | https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
refs: ckabook-22
@@task
Các nhóm phát triển báo rằng không Pod nào trong cluster phân giải được tên Service nữa. Ví dụ, từ namespace `ledger-04`, tên `ledger-api.ledger-04.svc.cluster.local` không trả về địa chỉ nào.

Khôi phục DNS của cluster với 2 replica. Sau đó ghi ClusterIP mà tên `ledger-api.ledger-04.svc.cluster.local` phân giải ra vào tệp `/opt/course/4/ledger-ip.txt` (một dòng, chỉ địa chỉ IP).
@@setup
```bash
kubectl create namespace ledger-04
kubectl -n ledger-04 create deployment ledger-api --image=nginx:1.27
kubectl -n ledger-04 expose deployment ledger-api --port=80
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
kubectl -n kube-system scale deployment coredns --replicas=0
```
@@solution
Lỗi phân giải trên toàn cluster thì kiểm DNS của cluster theo chuỗi: Service `kube-dns`, endpoint của nó, rồi Deployment `coredns`.

```bash
kubectl -n kube-system get service kube-dns
kubectl -n kube-system get endpointslice -l kubernetes.io/service-name=kube-dns
kubectl -n kube-system get deployment coredns
```

Endpoint rỗng và `coredns` đang là `0/0`. Scale lại rồi ghi ClusterIP của Service ra tệp:

```bash
kubectl -n kube-system scale deployment coredns --replicas=2
kubectl -n kube-system rollout status deployment coredns
kubectl -n ledger-04 get service ledger-api -o jsonpath='{.spec.clusterIP}{"\n"}' > /opt/course/4/ledger-ip.txt
```
@@check
```bash
kubectl -n kube-system get deployment coredns   # READY 2/2
kubectl -n ledger-04 run probe --rm -i --restart=Never --image=busybox:1.36 -- nslookup ledger-api.ledger-04.svc.cluster.local   # trả về đúng IP trong tệp
cat /opt/course/4/ledger-ip.txt
```
@@traps
- Địa chỉ ở dòng `Server:` của `nslookup` là IP của `kube-dns`, không phải IP của `ledger-api`; chép nhầm dòng này là mất điểm.
- Deployment DNS tên là `coredns` nhưng Service và nhãn Pod vẫn là `kube-dns`: tìm Service tên `coredns` sẽ không thấy gì.

@@@ cka-ts-net-05
comp: ts-net
level: 2
minutes: 6
title: Service checkout không có đích nào để chuyển tới
context: namespace `pay-05`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckabook-21, ckabook-17
@@task
Trong namespace `pay-05`, Service `checkout` cổng 80 trỏ tới Deployment `checkout` (image `nginx:1.27`, 2 replica). Mọi lời gọi tới Service đều thất bại.

Sửa để cả 2 Pod nhận được lưu lượng qua Service. Giữ lại readiness probe (không được xoá), không đổi image. Ghi vào tệp `/opt/course/5/reason.txt` giá trị cổng mà probe đã kiểm tra trước khi bạn sửa.
@@setup
```bash
kubectl create namespace pay-05
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
cat <<'EOT' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout
  namespace: pay-05
spec:
  replicas: 2
  selector:
    matchLabels:
      app: checkout
  template:
    metadata:
      labels:
        app: checkout
    spec:
      containers:
        - name: nginx
          image: nginx:1.27
          readinessProbe:
            httpGet:
              path: /
              port: 8081
---
apiVersion: v1
kind: Service
metadata:
  name: checkout
  namespace: pay-05
spec:
  selector:
    app: checkout
  ports:
    - port: 80
      targetPort: 80
EOT
```
@@solution
Selector và cổng của Service đều đúng, nên nhìn trạng thái Ready của Pod: Pod chưa Ready bị đánh dấu không sẵn sàng trong EndpointSlice và không nhận lưu lượng.

```bash
kubectl -n pay-05 get pods
kubectl -n pay-05 describe pod -l app=checkout | grep -E 'Readiness|Warning'
```

Cột `READY` là `0/1`, Events ghi `Readiness probe failed` với `connection refused` ở cổng 8081, trong khi nginx nghe cổng 80. Ghi lại cổng cũ rồi sửa probe:

```bash
echo 8081 > /opt/course/5/reason.txt
kubectl -n pay-05 patch deployment checkout --type=json \
  -p='[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":80}]'
kubectl -n pay-05 rollout status deployment checkout
```
@@check
```bash
kubectl -n pay-05 get deployment checkout   # READY 2/2
kubectl -n pay-05 run probe --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://checkout   # trang chào của nginx
cat /opt/course/5/reason.txt                # 8081
```
@@traps
- Xoá readiness probe cũng làm Pod Ready nhưng đề cấm: bài này mất điểm dù Service đã chạy.
- Sửa trực tiếp Pod bằng `kubectl edit pod` bị từ chối vì probe không sửa được trên Pod; phải sửa template của Deployment.

@@@ cka-ts-net-06
comp: ts-net
level: 2
minutes: 7
title: Service invoice có endpoint nhưng mọi kết nối đều bị từ chối
context: namespace `billing-06`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckabook-21
@@task
Trong namespace `billing-06`, Deployment `invoice` chạy một máy chủ HTTP nhỏ trên cổng 8080, expose qua Service `invoice` cổng 80. Pod Running, Service có endpoint, nhưng gọi `http://invoice` luôn nhận `Connection refused`.

Tìm nguyên nhân và sửa để `http://invoice` trả về nội dung `invoice-ok`. Không đổi image và không đổi Service.
@@setup
```bash
kubectl create namespace billing-06
kubectl -n billing-06 create deployment invoice --image=busybox:1.36 -- \
  sh -c 'mkdir -p /www && echo invoice-ok > /www/index.html && exec httpd -f -p 127.0.0.1:8080 -h /www'
kubectl -n billing-06 expose deployment invoice --port=80 --target-port=8080
```
@@solution
Khi endpoint và `targetPort` đều đúng, so lời gọi từ ngoài Pod với lời gọi từ chính trong Pod, rồi xem tiến trình đang nghe ở địa chỉ nào.

```bash
kubectl -n billing-06 get endpointslice -l kubernetes.io/service-name=invoice
kubectl -n billing-06 exec deploy/invoice -- wget -qO- http://127.0.0.1:8080
kubectl -n billing-06 exec deploy/invoice -- netstat -tln
```

Trong Pod gọi được, và `netstat` cho thấy tiến trình chỉ nghe `127.0.0.1:8080`, nên kết nối tới IP của Pod bị từ chối. Sửa lệnh khởi động trong Deployment:

```bash
kubectl -n billing-06 edit deployment invoice
```

Trong `command`, đổi `-p 127.0.0.1:8080` thành `-p 8080`, lưu lại rồi chờ rollout:

```bash
kubectl -n billing-06 rollout status deployment invoice
```
@@check
```bash
kubectl -n billing-06 exec deploy/invoice -- netstat -tln   # cổng 8080 không còn gắn với 127.0.0.1
kubectl -n billing-06 run probe --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://invoice   # invoice-ok
```
@@traps
- `kubectl port-forward` và `exec` vẫn gọi được tiến trình chỉ nghe loopback, dễ khiến bạn kết luận nhầm là ứng dụng bình thường.
- Sửa `targetPort` hay tạo lại Service không giải quyết được gì: kết nối tới IP Pod bị từ chối trước cả khi liên quan tới Service.

@@@ cka-ts-net-07
comp: ts-net
level: 2
minutes: 7
title: Truy vấn DNS hết giờ dù Pod CoreDNS đều khoẻ
context: cả cluster; namespace `search-07` để kiểm thử
docs: Debugging DNS Resolution | https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
refs: ckabook-22, ckabook-17
@@task
Mọi truy vấn DNS từ Pod trong cluster đều thất bại, kể cả tên `indexer.search-07.svc.cluster.local` của Service trong namespace `search-07`. Các Pod CoreDNS vẫn Running và Ready, Deployment `coredns` không có gì bất thường.

Tìm nguyên nhân và khôi phục phân giải tên cho cả cluster. Không sửa cấu hình kubelet và không sửa Deployment `coredns`.
@@setup
```bash
kubectl create namespace search-07
kubectl -n search-07 create deployment indexer --image=nginx:1.27
kubectl -n search-07 expose deployment indexer --port=80
kubectl -n kube-system patch service kube-dns -p '{"spec":{"selector":{"k8s-app":"coredns"}}}'
```
@@solution
Pod CoreDNS khoẻ thì kiểm đoạn nối giữa Pod khách và CoreDNS: Service `kube-dns` và endpoint của nó.

```bash
kubectl -n kube-system get pods -l k8s-app=kube-dns --show-labels
kubectl -n kube-system get endpointslice -l kubernetes.io/service-name=kube-dns
kubectl -n kube-system get service kube-dns -o jsonpath='{.spec.selector}{"\n"}'
```

EndpointSlice rỗng vì selector là `k8s-app: coredns`, còn Pod mang nhãn `k8s-app=kube-dns`. Sửa selector:

```bash
kubectl -n kube-system patch service kube-dns -p '{"spec":{"selector":{"k8s-app":"kube-dns"}}}'
```
@@check
```bash
kubectl -n kube-system get endpointslice -l kubernetes.io/service-name=kube-dns   # có IP của các Pod CoreDNS
kubectl -n search-07 run probe --rm -i --restart=Never --image=busybox:1.36 -- nslookup indexer.search-07.svc.cluster.local   # trả về ClusterIP của indexer
```
@@traps
- Xoá rồi tạo lại Service `kube-dns` mà không giữ đúng ClusterIP cũ thì mọi Pod vẫn hỏi địa chỉ cũ trong `/etc/resolv.conf`.
- Restart CoreDNS không giúp gì vì Pod vốn khoẻ; lỗi nằm ở selector của Service.

@@@ cka-ts-net-08
comp: ts-net
level: 2
minutes: 7
title: Trang tài liệu trả về 503 qua Ingress
context: namespace `docs-08`, đã có ingress-nginx
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckabook-18
@@task
Trong namespace `docs-08`, Ingress `handbook` (IngressClass `nginx`) định tuyến host `handbook.example.test` tới ứng dụng `handbook` (Deployment và Service cùng tên). Người dùng truy cập host này qua ingress controller và nhận lỗi `503 Service Temporarily Unavailable`.

Sửa để `http://handbook.example.test/` trả về trang của ứng dụng. Không sửa Service và Deployment.
@@setup
Cluster cần có sẵn ingress-nginx (Service `ingress-nginx-controller` trong namespace `ingress-nginx`).

```bash
kubectl create namespace docs-08
kubectl -n docs-08 create deployment handbook --image=nginx:1.27 --replicas=2
kubectl -n docs-08 expose deployment handbook --port=80
kubectl -n docs-08 create ingress handbook --class=nginx \
  --rule="handbook.example.test/*=handbook:8080"
```
@@solution
Lỗi 503 từ ingress-nginx thường nghĩa là backend không có endpoint nào dùng được. Đối chiếu backend trong Ingress với Service thật.

```bash
kubectl -n docs-08 describe ingress handbook
kubectl -n docs-08 get service handbook
kubectl -n docs-08 get endpointslice -l kubernetes.io/service-name=handbook
```

Ingress trỏ tới `handbook:8080`, còn Service chỉ mở cổng 80 (endpoint vẫn đầy đủ). Sửa cổng backend:

```bash
kubectl -n docs-08 patch ingress handbook --type=json \
  -p='[{"op":"replace","path":"/spec/rules/0/http/paths/0/backend/service/port/number","value":80}]'
```
@@check
Chờ vài giây cho controller nạp lại cấu hình, rồi gọi qua controller với header `Host`.

```bash
kubectl -n docs-08 describe ingress handbook   # backend handbook:80 kèm 2 địa chỉ Pod
kubectl -n docs-08 run probe --rm -i --restart=Never --image=curlimages/curl:8.10.1 -- \
  -s -H 'Host: handbook.example.test' http://ingress-nginx-controller.ingress-nginx.svc.cluster.local/   # trang chào của nginx
```
@@traps
- Cổng trong `backend.service.port` là cổng của Service, không phải cổng tuỳ ý của ứng dụng; sai số này không bị API từ chối.
- Gọi controller mà thiếu header `Host` sẽ rơi vào backend mặc định và trả 404, dễ tưởng Ingress vẫn hỏng.

@@@ cka-ts-net-09
comp: ts-net
level: 2
minutes: 8
title: Worker không gọi được API nội bộ theo tên
context: namespace `ingest-09`, CNI hỗ trợ NetworkPolicy
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Trong namespace `ingest-09`, Pod của Deployment `worker` (nhãn `app=worker`) phải gọi được `http://collector` (Deployment và Service `collector`, nhãn `app=collector`, cổng 80). NetworkPolicy `worker-egress` đang giới hạn lưu lượng ra của `worker`, và lời gọi theo tên hiện thất bại.

Sửa `worker-egress` để lời gọi theo tên thành công. Ngoài `collector` cổng 80, `worker` chỉ được phép truy vấn DNS (UDP và TCP cổng 53) tới Pod CoreDNS trong namespace `kube-system`. Không xoá policy và không tạo policy khác.
@@setup
```bash
kubectl create namespace ingest-09
kubectl -n ingest-09 create deployment collector --image=nginx:1.27
kubectl -n ingest-09 expose deployment collector --port=80
kubectl -n ingest-09 create deployment worker --image=busybox:1.36 -- sleep 36000
cat <<'EOT' | kubectl apply -f -
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: worker-egress
  namespace: ingest-09
spec:
  podSelector:
    matchLabels:
      app: worker
  policyTypes: ["Egress"]
  egress:
    - to:
        - podSelector:
            matchLabels:
              app: collector
      ports:
        - protocol: TCP
          port: 80
EOT
```
@@solution
Thử gọi theo IP của Service và theo tên để tách lỗi DNS khỏi lỗi kết nối.

```bash
kubectl -n ingest-09 get service collector
kubectl -n ingest-09 exec deploy/worker -- nslookup collector.ingest-09.svc.cluster.local
kubectl -n ingest-09 describe networkpolicy worker-egress
```

Policy chỉ cho ra `collector`, nên truy vấn DNS bị chặn. Thêm một luật egress thứ hai:

```bash
kubectl -n ingest-09 edit networkpolicy worker-egress
```

Thêm vào cuối danh sách `egress`:

```yaml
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
@@check
```bash
kubectl -n ingest-09 exec deploy/worker -- wget -qO- -T 3 http://collector   # trang chào của nginx
kubectl -n ingest-09 describe networkpolicy worker-egress                    # hai luật: collector:80 và kube-dns:53
kubectl -n ingest-09 exec deploy/worker -- wget -qO- -T 3 http://1.1.1.1     # hết giờ, vẫn bị chặn
```
@@traps
- Viết `namespaceSelector` và `podSelector` thành hai phần tử riêng (hai dấu `-`) là phép OR: mở ra cả namespace `kube-system` lẫn mọi Pod khớp nhãn trong `ingest-09`.
- Chỉ mở UDP 53 thì truy vấn thông thường chạy nhưng thiếu TCP, không đúng yêu cầu và hỏng khi phản hồi DNS lớn.

@@@ cka-ts-net-10
comp: ts-net
level: 2
minutes: 7
title: NodePort chỉ trả lời trên một số node
context: cluster có `cp-1`, `w-1`, `w-2`; namespace `ops-10`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckabook-17
@@task
Service `status-page` trong namespace `ops-10` là loại NodePort, cổng node `30090`, trỏ tới Deployment `status-page` 1 replica. Hệ thống giám sát bên ngoài báo: từ `cp-1`, gọi `http://<IP của w-1>:30090` thì được, nhưng gọi `http://<IP của w-2>:30090` thì hết giờ.

Sửa để cổng `30090` trả lời trên mọi node. Không tăng số replica, không chuyển Pod sang node khác và giữ nguyên số cổng.
@@setup
Cần cluster có ít nhất hai worker; thay `w-1` bằng tên một worker của bạn.

```bash
kubectl create namespace ops-10
cat <<'EOT' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: status-page
  namespace: ops-10
spec:
  replicas: 1
  selector:
    matchLabels:
      app: status-page
  template:
    metadata:
      labels:
        app: status-page
    spec:
      nodeSelector:
        kubernetes.io/hostname: w-1
      containers:
        - name: nginx
          image: nginx:1.27
---
apiVersion: v1
kind: Service
metadata:
  name: status-page
  namespace: ops-10
spec:
  type: NodePort
  externalTrafficPolicy: Local
  selector:
    app: status-page
  ports:
    - port: 80
      targetPort: 80
      nodePort: 30090
EOT
```
@@solution
So node chứa Pod với node không trả lời, rồi đọc các trường của Service quyết định cách nhận lưu lượng từ ngoài.

```bash
kubectl -n ops-10 get pods -o wide
kubectl get nodes -o wide
kubectl -n ops-10 get service status-page -o yaml
```

`externalTrafficPolicy: Local` khiến mỗi node chỉ chuyển lưu lượng bên ngoài tới Pod nằm trên chính node đó; `w-2` không có Pod nên bỏ gói. Đổi sang `Cluster`:

```bash
kubectl -n ops-10 patch service status-page -p '{"spec":{"externalTrafficPolicy":"Cluster"}}'
```
@@check
Chạy trên `cp-1`, thay địa chỉ bằng `INTERNAL-IP` của từng node; mọi lời gọi đều phải in `200`.

```bash
for ip in $(kubectl get nodes -o jsonpath='{.items[*].status.addresses[?(@.type=="InternalIP")].address}'); do
  curl -s -m 3 -o /dev/null -w "$ip %{http_code}\n" "http://$ip:30090"
done
```
@@traps
- Kiểm từ một Pod hoặc từ chính `w-1` dễ cho kết quả đạt giả; hãy gọi từ máy khác tới IP của node không có Pod.
- Xoá và tạo lại Service bằng `kubectl expose` sẽ nhận một `nodePort` ngẫu nhiên, sai yêu cầu cổng `30090`.

@@@ cka-ts-net-11
comp: ts-net
level: 2
minutes: 8
title: Request tới orders qua Gateway trả lỗi 500
context: namespace `store-11`, đã có Gateway API và controller
docs: Gateway API | https://kubernetes.io/docs/concepts/services-networking/gateway/
refs: ckabook-19
@@task
Trong namespace `store-11`, Gateway `store-gw` (listener HTTP cổng 80) và HTTPRoute `orders` đưa host `orders.example.test` tới ứng dụng đặt hàng. Deployment và Service của ứng dụng đang chạy bình thường, nhưng mọi request qua Gateway đều nhận mã `500`.

Sửa HTTPRoute để request tới được ứng dụng. Không đổi tên, không tạo thêm Service và không sửa Gateway.
@@setup
Cluster cần CRD Gateway API và một controller; thay `nginx` ở `gatewayClassName` bằng tên trong `kubectl get gatewayclass`.

```bash
kubectl create namespace store-11
kubectl -n store-11 create deployment orders-api --image=nginx:1.27
kubectl -n store-11 expose deployment orders-api --name=orders-svc --port=80
cat <<'EOT' | kubectl apply -f -
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: store-gw
  namespace: store-11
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
  name: orders
  namespace: store-11
spec:
  parentRefs:
    - name: store-gw
  hostnames: ["orders.example.test"]
  rules:
    - backendRefs:
        - name: orders-api
          port: 80
EOT
```
@@solution
Với Gateway API, controller ghi lý do vào `status` của HTTPRoute, nên đọc điều kiện trước khi đoán.

```bash
kubectl -n store-11 describe httproute orders
kubectl -n store-11 get service
```

`ResolvedRefs` là `False` với lý do `BackendNotFound`: `backendRefs` ghi `orders-api` (tên Deployment), còn Service tên `orders-svc`.

```bash
kubectl -n store-11 patch httproute orders --type=json \
  -p='[{"op":"replace","path":"/spec/rules/0/backendRefs/0/name","value":"orders-svc"}]'
```
@@check
```bash
kubectl -n store-11 get httproute orders -o jsonpath='{range .status.parents[0].conditions[*]}{.type}={.status}{"\n"}{end}'   # Accepted=True, ResolvedRefs=True
GW=$(kubectl -n store-11 get gateway store-gw -o jsonpath='{.status.addresses[0].value}')
kubectl -n store-11 run probe --rm -i --restart=Never --image=curlimages/curl:8.10.1 -- \
  -s -H 'Host: orders.example.test' "http://$GW/"   # trang chào của nginx
```
@@traps
- `backendRefs.name` là tên Service, không phải tên Deployment; API vẫn nhận route trỏ tới tên không tồn tại.
- `Accepted=True` chưa đủ: route có thể được gắn vào Gateway mà backend vẫn chưa phân giải được, phải xem cả `ResolvedRefs`.

@@@ cka-ts-net-12
comp: ts-net
level: 3
minutes: 10
title: Tên ngoài internet phân giải được nhưng tên Service thì không
context: cả cluster; namespace `hr-12` để kiểm thử
docs: Debugging DNS Resolution | https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
docs: Customizing DNS Service | https://kubernetes.io/docs/tasks/administer-cluster/dns-custom-nameservers/
refs: ckabook-22
@@task
Pod trong cluster vẫn phân giải được tên bên ngoài như `kubernetes.io`, nhưng mọi tên dạng `<service>.<namespace>.svc.cluster.local` đều trả về `NXDOMAIN`, ví dụ `payroll.hr-12.svc.cluster.local`. Pod CoreDNS Running và Service `kube-dns` có endpoint.

Trước khi sửa, sao lưu ConfigMap của CoreDNS vào `/opt/course/12/coredns-backup.yaml`. Sau đó khôi phục phân giải tên trong cluster với domain `cluster.local`. Cấu hình chuyển tiếp tên ngoài phải giữ nguyên.
@@setup
```bash
kubectl create namespace hr-12
kubectl -n hr-12 create deployment payroll --image=nginx:1.27
kubectl -n hr-12 expose deployment payroll --port=80
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
kubectl -n kube-system get configmap coredns -o yaml \
  | sed 's/kubernetes cluster\.local/kubernetes cluster.internal/' \
  | kubectl replace -f -
kubectl -n kube-system rollout restart deployment coredns
```
@@solution
Tên ngoài phân giải được chứng tỏ đường tới CoreDNS ổn. Lỗi riêng với `cluster.local` thì đọc Corefile, chỗ plugin `kubernetes` khai báo zone nó phục vụ.

```bash
kubectl -n hr-12 run probe --rm -i --restart=Never --image=busybox:1.36 -- nslookup payroll.hr-12.svc.cluster.local
kubectl -n kube-system get configmap coredns -o yaml
```

Dòng plugin ghi `kubernetes cluster.internal in-addr.arpa ip6.arpa`, nên truy vấn `cluster.local` bị chuyển ra máy chủ bên ngoài và nhận `NXDOMAIN`. Sao lưu rồi sửa:

```bash
kubectl -n kube-system get configmap coredns -o yaml > /opt/course/12/coredns-backup.yaml
kubectl -n kube-system edit configmap coredns
```

Đổi `cluster.internal` thành `cluster.local` trên dòng `kubernetes`, không đụng dòng `forward`. CoreDNS tự nạp lại sau một lúc; restart để khỏi chờ:

```bash
kubectl -n kube-system rollout restart deployment coredns
kubectl -n kube-system rollout status deployment coredns
```
@@check
```bash
kubectl -n hr-12 run probe --rm -i --restart=Never --image=busybox:1.36 -- nslookup payroll.hr-12.svc.cluster.local   # trả về ClusterIP của payroll
kubectl -n kube-system get configmap coredns -o jsonpath='{.data.Corefile}'   # kubernetes cluster.local ...
grep 'cluster.internal' /opt/course/12/coredns-backup.yaml                    # bản sao lưu chụp trước khi sửa
```
@@traps
- Sao lưu sau khi đã sửa thì tệp chứa cấu hình mới: mất điểm phần sao lưu và không còn đường quay lại.
- Đổi `clusterDNS` hay `clusterDomain` của kubelet để chiều theo Corefile hỏng là sửa sai chỗ và phải restart mọi node.

@@@ cka-ts-net-13
comp: ts-net
level: 3
minutes: 11
title: Service mới tạo không truy cập được qua ClusterIP
context: cả cluster; namespace `media-13`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
docs: kube-proxy | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/
refs: ckabook-22
@@task
Trong namespace `media-13`, Service `thumbnailer` vừa được tạo cho Deployment cùng tên. Service có đủ endpoint, gọi thẳng IP của Pod thì được, nhưng gọi qua ClusterIP hoặc tên Service thì hết giờ. Các Service tạo từ trước vẫn dùng được. Cluster không dùng NetworkPolicy trong namespace này.

Tìm và sửa nguyên nhân để mọi node lại cập nhật luật chuyển tiếp của Service. Ghi dòng log cho thấy lỗi vào `/opt/course/13/error.log`. Không sửa Service và Deployment trong `media-13`.
@@setup
Dùng cluster kubeadm hoặc kind có DaemonSet `kube-proxy`.

```bash
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
kubectl -n kube-system patch daemonset kube-proxy \
  -p '{"spec":{"updateStrategy":{"rollingUpdate":{"maxUnavailable":"100%"}}}}'
kubectl -n kube-system get daemonset kube-proxy -o yaml \
  | sed 's#/var/lib/kube-proxy/config\.conf#/var/lib/kube-proxy/proxy.conf#' \
  | kubectl replace -f -
sleep 30
kubectl create namespace media-13
kubectl -n media-13 create deployment thumbnailer --image=nginx:1.27 --replicas=2
kubectl -n media-13 expose deployment thumbnailer --port=80
```
@@solution
Endpoint đúng và Pod trả lời, chỉ đường qua ClusterIP hỏng, nên nghi thành phần lập luật chuyển tiếp trên node là `kube-proxy`.

```bash
kubectl -n media-13 get endpointslice -l kubernetes.io/service-name=thumbnailer
kubectl -n kube-system get pods -l k8s-app=kube-proxy -o wide
kubectl -n kube-system logs daemonset/kube-proxy --tail=20
```

Pod `kube-proxy` crash, log báo không mở được `/var/lib/kube-proxy/proxy.conf`. Ghi dòng đó ra tệp, rồi xem ConfigMap để biết tên tệp đúng:

```bash
kubectl -n kube-system logs daemonset/kube-proxy --tail=20 | grep 'proxy.conf' > /opt/course/13/error.log
kubectl -n kube-system describe configmap kube-proxy
kubectl -n kube-system edit daemonset kube-proxy
```

ConfigMap có khoá `config.conf`. Trong `command` của container, đổi tham số thành `--config=/var/lib/kube-proxy/config.conf`, lưu lại và chờ:

```bash
kubectl -n kube-system rollout status daemonset kube-proxy
```
@@check
```bash
kubectl -n kube-system get daemonset kube-proxy   # READY bằng DESIRED
kubectl -n media-13 run probe --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://thumbnailer   # trang chào của nginx
cat /opt/course/13/error.log                      # có đường dẫn proxy.conf
```
@@traps
- Service cũ vẫn chạy vì luật đã ghi trên node không tự mất khi `kube-proxy` dừng; đừng vì thế mà loại `kube-proxy` khỏi diện nghi.
- Sửa ConfigMap bằng cách thêm khoá `proxy.conf` chỉ che lỗi và lệch với cấu hình kubeadm quản lý; chỗ sai là tham số trong DaemonSet.

@@@ cka-ts-net-14
comp: ts-net
level: 3
minutes: 12
title: Frontend không lấy được dữ liệu từ backend ở namespace khác
context: namespace `front-14` và `back-14`, CNI hỗ trợ NetworkPolicy
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
refs: ckabook-20
@@task
Deployment `web` (nhãn `app=web`) trong `front-14` phải gọi được `http://inventory.back-14` (Service cổng 80, Pod `app=inventory`). Lời gọi hiện hết giờ. Hai namespace đều có NetworkPolicy.

Theo thiết kế, policy `inventory-ingress` trong `back-14` là đúng và không được sửa: chỉ Pod `app=web` ở namespace mang nhãn `tier=frontend` được vào cổng 80. Phía `front-14`, `web` chỉ được đi ra DNS và tới Pod `app=inventory` trong `back-14`.

Sửa các lỗi còn lại để lời gọi thành công. Không xoá và không thêm NetworkPolicy.
@@setup
```bash
kubectl create namespace front-14
kubectl create namespace back-14
kubectl label namespace front-14 tier=front
kubectl -n back-14 create deployment inventory --image=nginx:1.27
kubectl -n back-14 expose deployment inventory --port=80
kubectl -n front-14 create deployment web --image=busybox:1.36 -- sleep 36000
cat <<'EOT' | kubectl apply -f -
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: inventory-ingress
  namespace: back-14
spec:
  podSelector:
    matchLabels:
      app: inventory
  policyTypes: ["Ingress"]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              tier: frontend
          podSelector:
            matchLabels:
              app: web
      ports:
        - protocol: TCP
          port: 80
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-egress
  namespace: front-14
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes: ["Egress"]
  egress:
    - ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: back-14
          podSelector:
            matchLabels:
              app: inventory
      ports:
        - protocol: TCP
          port: 8080
EOT
```
@@solution
Kết nối giữa hai Pod phải được cả egress của bên gọi lẫn ingress của bên nhận cho phép, nên soát từng chiều.

```bash
kubectl -n front-14 describe networkpolicy web-egress
kubectl -n back-14 describe networkpolicy inventory-ingress
kubectl get namespace front-14 back-14 --show-labels
```

Có hai lỗi: `web-egress` mở cổng 8080 trong khi Pod đích nghe 80, và namespace `front-14` mang nhãn `tier=front` thay vì `tier=frontend`. Sửa nhãn và cổng:

```bash
kubectl label namespace front-14 tier=frontend --overwrite
kubectl -n front-14 patch networkpolicy web-egress --type=json \
  -p='[{"op":"replace","path":"/spec/egress/1/ports/0/port","value":80}]'
```
@@check
```bash
kubectl -n front-14 exec deploy/web -- wget -qO- -T 3 http://inventory.back-14   # trang chào của nginx
kubectl -n back-14 run probe --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 http://inventory   # hết giờ: nguồn này không được phép
```
@@traps
- Sửa một lỗi rồi thử vẫn hết giờ không có nghĩa là sửa sai: còn lỗi ở chiều kia, đừng hoàn tác thay đổi đúng.
- Cổng trong NetworkPolicy là cổng của Pod đích, không phải cổng Service; ở đây cả hai đều là 80.
