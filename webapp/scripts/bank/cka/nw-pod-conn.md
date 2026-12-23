@@@ cka-nw-pod-conn-01
comp: nw-pod-conn
level: 1
minutes: 3
title: Gọi thẳng một Pod ở namespace khác qua địa chỉ IP
context: namespace `probe-srv` và `probe-cli`
docs: Cluster Networking | https://kubernetes.io/docs/concepts/cluster-administration/networking/
@@task
Trong namespace `probe-srv` có Pod `echo` phục vụ HTTP ở cổng 80, không có Service nào. Trong namespace `probe-cli` có Pod `tester`.

1. Ghi địa chỉ IP của Pod `echo` vào `/opt/course/1/echo-ip.txt`.
2. Ghi tên node đang chạy Pod `echo` vào `/opt/course/1/echo-node.txt`.
3. Từ Pod `tester`, gửi HTTP request thẳng tới Pod `echo` bằng IP và ghi nội dung trả về vào `/opt/course/1/response.txt`.
@@setup
```bash
kubectl create namespace probe-srv
kubectl create namespace probe-cli
kubectl -n probe-srv run echo --image=busybox:1.36 --command -- sh -c 'mkdir -p /www && echo pong-from-echo > /www/index.html && httpd -f -p 80 -h /www'
kubectl -n probe-cli run tester --image=busybox:1.36 --command -- sleep 86400
kubectl -n probe-srv wait --for=condition=Ready pod/echo --timeout=90s
kubectl -n probe-cli wait --for=condition=Ready pod/tester --timeout=90s
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
Mọi Pod gọi được nhau bằng IP, không phân biệt namespace hay node, nên chỉ cần lấy IP và node của Pod rồi `exec` từ `tester`. Dùng `jsonpath` để tệp chỉ chứa đúng giá trị.

```bash
kubectl -n probe-srv get pod echo -o wide
kubectl -n probe-srv get pod echo -o jsonpath='{.status.podIP}' > /opt/course/1/echo-ip.txt
kubectl -n probe-srv get pod echo -o jsonpath='{.spec.nodeName}' > /opt/course/1/echo-node.txt
kubectl -n probe-cli exec tester -- wget -qO- -T 3 "http://$(cat /opt/course/1/echo-ip.txt)" > /opt/course/1/response.txt
```
@@check
```bash
cat /opt/course/1/echo-ip.txt     # trùng cột IP của kubectl -n probe-srv get pod echo -o wide
cat /opt/course/1/echo-node.txt   # trùng cột NODE
cat /opt/course/1/response.txt    # pong-from-echo
```
@@traps
- `.status.hostIP` là IP của node, không phải của Pod; ghi nhầm trường này thì tệp IP sai dù lệnh chạy không lỗi.
- Pod không có Service thì không có tên DNS kiểu `echo.probe-srv`; gọi bằng tên đó sẽ nhận `bad address`.

@@@ cka-nw-pod-conn-02
comp: nw-pod-conn
level: 2
minutes: 6
title: Lập bảng dải địa chỉ của Pod, Service và từng node
context: toàn cluster, control plane dựng bằng kubeadm
docs: Cluster Networking | https://kubernetes.io/docs/concepts/cluster-administration/networking/
@@task
Đội mạng cần biết cluster đang dùng những dải địa chỉ nào. Không sửa gì trên cluster.

1. Ghi dải CIDR dành cho Pod của toàn cluster vào `/opt/course/2/cluster-cidr.txt`.
2. Ghi dải CIDR dành cho Service vào `/opt/course/2/service-cidr.txt`.
3. Ghi vào `/opt/course/2/node-cidrs.txt` mỗi node một dòng theo dạng `<tên node> <podCIDR của node>`.

Mỗi tệp ở mục 1 và 2 chỉ chứa đúng chuỗi CIDR.
@@setup
Cần cluster dựng bằng kubeadm (kind và minikube cũng được) có khai báo dải mạng cho Pod, để `kube-controller-manager` được chạy với cờ `--cluster-cidr`.

```bash
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
Dải Pod của cả cluster nằm ở cờ `--cluster-cidr` của `kube-controller-manager`, dải Service ở cờ `--service-cluster-ip-range` của `kube-apiserver`. Cả hai là static Pod nên đọc được qua API, không cần ssh.

```bash
kubectl -n kube-system get pod -l component=kube-controller-manager -o yaml \
  | sed -n 's/.*--cluster-cidr=//p' | head -n 1 > /opt/course/2/cluster-cidr.txt
kubectl -n kube-system get pod -l component=kube-apiserver -o yaml \
  | sed -n 's/.*--service-cluster-ip-range=//p' | head -n 1 > /opt/course/2/service-cidr.txt
```

Phần CIDR mà từng node được cấp nằm ở `spec.podCIDR` của đối tượng Node.

```bash
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{" "}{.spec.podCIDR}{"\n"}{end}' \
  > /opt/course/2/node-cidrs.txt
```
@@check
```bash
cat /opt/course/2/cluster-cidr.txt /opt/course/2/service-cidr.txt   # hai chuỗi CIDR, không kèm tên cờ
cat /opt/course/2/node-cidrs.txt                                    # số dòng bằng số node, mỗi dải con nằm trong dải ở cluster-cidr.txt
kubectl get svc kubernetes -o jsonpath='{.spec.clusterIP}'          # IP này nằm trong dải ở service-cidr.txt
```
@@traps
- `spec.podCIDR` là phần của riêng một node; ghi nó làm CIDR của cả cluster là sai, dải cluster lớn hơn và chứa tất cả các phần đó.
- Một số CNI tự quản lý địa chỉ (ví dụ Calico với IPAM riêng), IP Pod thực tế có thể không khớp `spec.podCIDR`; đề hỏi trường nào thì ghi trường đó.

@@@ cka-nw-pod-conn-03
comp: nw-pod-conn
level: 2
minutes: 6
title: Pod dùng mạng của node không gọi được Service trong cluster
context: namespace `edge-05`
docs: DNS for Services and Pods | https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
@@task
Trong namespace `edge-05`, Pod `host-agent` định kỳ gọi `http://collector:8080` nhưng log chỉ toàn lỗi. Service `collector` và Pod phía sau đang chạy bình thường.

1. Sửa để `host-agent` gọi được `http://collector:8080` bằng đúng tên đó. Pod vẫn phải tên `host-agent`, vẫn dùng mạng của node (`hostNetwork`), giữ nguyên image và lệnh chạy.
2. Ghi địa chỉ IP của Pod `host-agent` sau khi sửa vào `/opt/course/3/agent-ip.txt`.
@@setup
```bash
kubectl create namespace edge-05
kubectl -n edge-05 run collector --image=busybox:1.36 --labels=app=collector --command -- sh -c 'mkdir -p /www && echo collected > /www/index.html && httpd -f -p 8080 -h /www'
kubectl -n edge-05 expose pod collector --port=8080
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: host-agent
  namespace: edge-05
spec:
  hostNetwork: true
  containers:
  - name: agent
    image: busybox:1.36
    command: ["sh", "-c", "while true; do wget -qO- -T 2 http://collector:8080; sleep 5; done"]
EOF
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Xem log và cấu hình DNS của Pod trước. Lỗi `bad address` là lỗi phân giải tên: với `hostNetwork: true`, chính sách mặc định `ClusterFirst` hành xử như `Default`, Pod dùng `resolv.conf` của node nên không biết tên Service.

```bash
kubectl -n edge-05 logs host-agent --tail=5
kubectl -n edge-05 exec host-agent -- cat /etc/resolv.conf
```

`dnsPolicy` không sửa được trên Pod đang chạy, nên xuất manifest, đổi trường rồi thay Pod.

```bash
kubectl -n edge-05 get pod host-agent -o yaml > /tmp/host-agent.yaml
sed -i.bak 's/dnsPolicy: ClusterFirst$/dnsPolicy: ClusterFirstWithHostNet/' /tmp/host-agent.yaml
kubectl replace --force -f /tmp/host-agent.yaml
kubectl -n edge-05 wait --for=condition=Ready pod/host-agent --timeout=60s
kubectl -n edge-05 get pod host-agent -o jsonpath='{.status.podIP}' > /opt/course/3/agent-ip.txt
```
@@check
```bash
kubectl -n edge-05 get pod host-agent -o jsonpath='{.spec.hostNetwork} {.spec.dnsPolicy}'   # true ClusterFirstWithHostNet
kubectl -n edge-05 logs host-agent --tail=3                                                 # các dòng collected
cat /opt/course/3/agent-ip.txt                                                              # trùng INTERNAL-IP của node chạy Pod
```
@@traps
- Thay tên `collector` bằng ClusterIP trong lệnh thì gọi được nhưng sai đề: lệnh chạy phải giữ nguyên.
- `kubectl edit` không cho đổi `dnsPolicy` của Pod; nó chỉ lưu bản nháp ra tệp tạm, phải `kubectl replace --force -f` tệp đó mới có hiệu lực.

@@@ cka-nw-pod-conn-04
comp: nw-pod-conn
level: 3
minutes: 9
title: Ứng dụng khoẻ trong Pod nhưng Pod khác nhận connection refused
context: namespace `stock-18` và `sales-18`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckabook-17
@@task
Deployment `inventory` trong namespace `stock-18` được expose bằng Service `inventory` cổng 80. Đội bán hàng báo Pod `pos` trong namespace `sales-18` gọi `http://inventory.stock-18` thì bị `connection refused`, còn đội kho nói ứng dụng vẫn trả lời khi thử ngay trong Pod của nó ở cổng 8080.

Sửa lỗi để `pos` nhận được trang trả lời của `inventory`. Không đổi Service, không đổi image, không đổi cổng 8080 của ứng dụng.
@@setup
```bash
kubectl create namespace stock-18
kubectl create namespace sales-18
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: ConfigMap
metadata: {name: inventory-conf, namespace: stock-18}
data:
  default.conf: |
    server {
      listen 127.0.0.1:8080;
      location / { return 200 "inventory ok\n"; }
    }
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: inventory, namespace: stock-18}
spec:
  replicas: 2
  selector: {matchLabels: {app: inventory}}
  template:
    metadata: {labels: {app: inventory}}
    spec:
      containers:
      - name: web
        image: nginx:1.27-alpine
        volumeMounts: [{name: conf, mountPath: /etc/nginx/conf.d}]
      volumes: [{name: conf, configMap: {name: inventory-conf}}]
---
apiVersion: v1
kind: Service
metadata: {name: inventory, namespace: stock-18}
spec:
  selector: {app: inventory}
  ports: [{port: 80, targetPort: 8080}]
EOF
kubectl -n sales-18 run pos --image=busybox:1.36 --command -- sleep 86400
```
@@solution
Đi từ ngoài vào: Service có endpoint không, gọi thẳng IP Pod có được không, rồi trong Pod ứng dụng đang nghe ở địa chỉ nào.

```bash
kubectl -n stock-18 get endpointslice -l kubernetes.io/service-name=inventory
POD_IP=$(kubectl -n stock-18 get pod -l app=inventory -o jsonpath='{.items[0].status.podIP}')
kubectl -n sales-18 exec pos -- wget -qO- -T 3 "http://$POD_IP:8080"
kubectl -n stock-18 exec deploy/inventory -- wget -qO- http://127.0.0.1:8080
kubectl -n stock-18 exec deploy/inventory -- netstat -tln
```

Endpoint có đủ, gọi IP Pod cũng bị từ chối, và `netstat` cho thấy nginx chỉ nghe ở `127.0.0.1:8080`, tức chỉ nhận kết nối từ bên trong Pod. Cấu hình nằm trong ConfigMap `inventory-conf`.

```bash
kubectl -n stock-18 edit configmap inventory-conf
```

Đổi `listen 127.0.0.1:8080;` thành `listen 8080;`, rồi khởi động lại Deployment vì nginx không tự nạp lại cấu hình.

```bash
kubectl -n stock-18 rollout restart deployment inventory
kubectl -n stock-18 rollout status deployment inventory
```
@@check
```bash
kubectl -n sales-18 exec pos -- wget -qO- -T 3 http://inventory.stock-18   # inventory ok
kubectl -n stock-18 exec deploy/inventory -- netstat -tln                  # 0.0.0.0:8080
kubectl -n stock-18 get svc inventory -o jsonpath='{.spec.ports[0].targetPort}'   # 8080, Service không đổi
```
@@traps
- Sửa ConfigMap mà không khởi động lại Pod thì tệp trên volume có đổi sau một lúc nhưng nginx vẫn nghe địa chỉ cũ.
- EndpointSlice có địa chỉ không chứng minh ứng dụng nhận được kết nối: không có readiness probe thì Pod nghe trên loopback vẫn được coi là Ready.
