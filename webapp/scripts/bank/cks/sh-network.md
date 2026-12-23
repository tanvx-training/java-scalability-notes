@@@ cks-sh-network-01
comp: sh-network
level: 1
minutes: 3
title: Ngừng phơi một API nội bộ ra ngoài cluster
context: namespace `reporting`
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckabook-17, cks-study-guide
@@task
Service `report-api` trong namespace `reporting` chỉ được dùng bởi các Pod trong cluster, nhưng đang mở cổng trên mọi node.

1. Ghi số `nodePort` hiện tại của Service vào `/opt/course/39/nodeport.txt`.
2. Sửa Service để không còn truy cập được từ địa chỉ node. Giữ nguyên tên, cổng và selector.
@@setup
```bash
sudo mkdir -p /opt/course/39 && sudo chown "$USER" /opt/course/39
kubectl create namespace reporting
kubectl -n reporting create deployment report-api --image=nginx:1.27
kubectl -n reporting expose deployment report-api --port=80 --type=NodePort
```
@@solution
Lấy `nodePort` trước khi sửa, vì đổi kiểu xong thì giá trị đó mất. Đổi `type` thành `ClusterIP`; API server tự bỏ `nodePort` đã cấp.

```bash
kubectl -n reporting get svc report-api -o jsonpath='{.spec.ports[0].nodePort}' > /opt/course/39/nodeport.txt
kubectl -n reporting patch svc report-api -p '{"spec":{"type":"ClusterIP"}}'
```
@@check
```bash
cat /opt/course/39/nodeport.txt          # một số trong dải 30000-32767
kubectl -n reporting get svc report-api  # TYPE ClusterIP, PORT(S) 80/TCP
kubectl -n reporting run probe --image=busybox:1.36 --rm -i --restart=Never -- wget -qO- -T 3 http://report-api   # ra trang nginx
```
@@traps
- Xoá Service rồi `expose` lại dễ làm lệch tên, cổng hoặc selector, và đổi ClusterIP mà client khác có thể đang dùng.
- Đổi `type` trước khi ghi `nodePort` thì không còn chỗ nào để lấy lại giá trị đề yêu cầu.

@@@ cks-sh-network-02
comp: sh-network
level: 2
minutes: 7
title: Giới hạn nguồn được phép truy cập cổng 9100 trên node
context: node worker Ubuntu, có quyền sudo
docs: Ports and Protocols | https://kubernetes.io/docs/reference/networking/ports-and-protocols/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trên node có một endpoint metrics lắng nghe TCP cổng `9100`. Dùng `ufw` để đạt các yêu cầu sau:

1. Chỉ dải `10.20.0.0/24` được kết nối tới cổng `9100`, mọi nguồn khác bị chặn.
2. SSH (TCP `22`) vẫn được cho phép bằng một quy tắc rõ ràng.
3. Không làm ảnh hưởng traffic khác: mặc định cho phép cả incoming và routed (traffic chuyển tiếp của Pod).
4. `ufw` phải ở trạng thái active.
@@setup
Chạy trên node VM Ubuntu dùng để tập, có đường vào console phòng khi firewall chặn nhầm.

```bash
sudo apt-get update && sudo apt-get install -y ufw
sudo systemd-run --unit=metrics-demo /usr/bin/python3 -m http.server 9100 --directory /srv
```
@@solution
Thêm quy tắc cho SSH trước khi bật firewall. `ufw` xét quy tắc theo thứ tự và dừng ở quy tắc khớp đầu tiên, nên `allow` cho dải được phép phải đứng trước `deny`.

```bash
sudo ufw allow 22/tcp
sudo ufw default allow incoming
sudo ufw default allow routed
sudo ufw allow from 10.20.0.0/24 to any port 9100 proto tcp
sudo ufw deny 9100/tcp
sudo ufw --force enable
```
@@check
```bash
sudo ufw status verbose    # Status: active; Default: allow (incoming), allow (outgoing), allow (routed)
sudo ufw status numbered   # ALLOW 9100/tcp từ 10.20.0.0/24 đứng trên DENY 9100/tcp; có ALLOW 22/tcp
```
Từ một máy ngoài dải `10.20.0.0/24`, `curl -m 3 http://<IP node>:9100` phải timeout. Kiểm từ chính node không có ý nghĩa vì traffic loopback luôn được cho qua.
@@traps
- Thêm `deny 9100/tcp` trước quy tắc `allow` thì dải `10.20.0.0/24` cũng bị chặn, vì quy tắc khớp đầu tiên quyết định.
- Bật `ufw` với mặc định chặn incoming hoặc routed trên node Kubernetes có thể cắt kubelet và mạng Pod, làm node hay ứng dụng ngừng hoạt động.

@@@ cks-sh-network-03
comp: sh-network
level: 3
minutes: 10
title: Đóng mọi lối vào từ địa chỉ node của một namespace
context: namespace `edge-zone`
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: cks-study-guide, ckabook-17
@@task
Không workload nào trong namespace `edge-zone` được phép truy cập trực tiếp qua địa chỉ IP của node. Hiện có nhiều hơn một lối vào như vậy.

1. Tìm và sửa mọi Service, Deployment đang mở lối vào đó.
2. Ghi các đối tượng đã sửa vào `/opt/course/40/changed.txt`, mỗi dòng dạng `service/<tên>` hoặc `deployment/<tên>`.
3. Các Service `catalog`, `cart`, `stats` vẫn phải phục vụ được Pod trong cluster trên cổng cũ.
@@setup
```bash
sudo mkdir -p /opt/course/40 && sudo chown "$USER" /opt/course/40
kubectl create namespace edge-zone
kubectl -n edge-zone create deployment catalog --image=nginx:1.27
kubectl -n edge-zone expose deployment catalog --port=80 --type=NodePort
cat <<'YAML' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata: {name: cart, namespace: edge-zone}
spec:
  selector:
    matchLabels: {app: cart}
  template:
    metadata:
      labels: {app: cart}
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - {containerPort: 80, hostPort: 8081}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: stats, namespace: edge-zone}
spec:
  selector:
    matchLabels: {app: stats}
  template:
    metadata:
      labels: {app: stats}
    spec:
      hostNetwork: true
      containers:
      - name: web
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /www && echo stats > /www/index.html && exec httpd -f -p 8088 -h /www"]
YAML
kubectl -n edge-zone expose deployment cart --port=80
kubectl -n edge-zone expose deployment stats --port=8088
```
@@solution
Có ba kiểu lộ ra địa chỉ node cần rà: Service `NodePort` hoặc `LoadBalancer`, `hostPort` trong container, và `hostNetwork` trong Pod template.

```bash
kubectl -n edge-zone get svc
kubectl -n edge-zone get deploy -o custom-columns='NAME:.metadata.name,HOSTNET:.spec.template.spec.hostNetwork,HOSTPORT:.spec.template.spec.containers[*].ports[*].hostPort'
```

Kết quả cho thấy Service `catalog` là `NodePort`, `cart` dùng `hostPort`, `stats` dùng `hostNetwork`. Sửa từng cái bằng patch.

```bash
kubectl -n edge-zone patch svc catalog -p '{"spec":{"type":"ClusterIP"}}'
kubectl -n edge-zone patch deploy cart --type=json \
  -p='[{"op":"remove","path":"/spec/template/spec/containers/0/ports/0/hostPort"}]'
kubectl -n edge-zone patch deploy stats --type=json \
  -p='[{"op":"remove","path":"/spec/template/spec/hostNetwork"}]'
printf '%s\n' service/catalog deployment/cart deployment/stats > /opt/course/40/changed.txt
```
@@check
```bash
kubectl -n edge-zone get svc          # cả ba đều ClusterIP
kubectl -n edge-zone rollout status deploy/cart
kubectl -n edge-zone rollout status deploy/stats
kubectl -n edge-zone get deploy -o custom-columns='NAME:.metadata.name,HOSTNET:.spec.template.spec.hostNetwork,HOSTPORT:.spec.template.spec.containers[*].ports[*].hostPort'   # hai cột đều là <none>
kubectl -n edge-zone run probe --image=busybox:1.36 --rm -i --restart=Never -- \
  sh -c 'wget -qO- -T 3 http://catalog && wget -qO- -T 3 http://cart && wget -qO- -T 3 http://stats:8088'
cat /opt/course/40/changed.txt        # service/catalog, deployment/cart, deployment/stats
```
@@traps
- Chỉ nhìn `kubectl get svc` thì bỏ sót `hostPort` và `hostNetwork`, hai lối vào không xuất hiện ở bất kỳ Service nào.
- Sửa trực tiếp Pod không được, vì các trường này bất biến và Deployment sẽ tạo lại Pod theo template cũ.
