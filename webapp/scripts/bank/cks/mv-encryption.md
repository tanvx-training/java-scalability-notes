@@@ cks-mv-encryption-01
comp: mv-encryption
level: 1
minutes: 4
title: Bắt buộc mTLS cho mọi workload trong một namespace của mesh
context: namespace `pay-mesh` (Istio đã cài sẵn)
docs: PeerAuthentication | https://istio.io/latest/docs/reference/config/security/peer_authentication/
refs: cks-study-guide
@@task
Namespace `pay-mesh` đã bật tự động tiêm sidecar của Istio; Deployment `ledger-api` và Service `ledger-api` trong đó đang chạy trong mesh. Hiện client nằm ngoài mesh (Pod `probe` ở namespace `outside`) vẫn gọi được Service này bằng HTTP thường.

Tạo PeerAuthentication tên `default` trong `pay-mesh` để mọi workload của namespace chỉ nhận kết nối mTLS. Không áp dụng cấu hình cho toàn mesh.
@@setup
Cluster tập đã cài Istio (ví dụ `istioctl install --set profile=minimal -y`).

```bash
kubectl create namespace pay-mesh
kubectl label namespace pay-mesh istio-injection=enabled
kubectl -n pay-mesh create deployment ledger-api --image=nginx:1.27
kubectl -n pay-mesh expose deployment ledger-api --port=80
kubectl create namespace outside
kubectl -n outside run probe --image=curlimages/curl:8.10.1 --command -- sleep 1d
kubectl -n pay-mesh rollout status deployment ledger-api
```
@@solution
PeerAuthentication không có lệnh imperative, nên viết YAML ngắn. Policy không có `selector`, đặt trong một namespace thường, áp cho toàn bộ workload của namespace đó.

```bash
cat <<'YAML' | kubectl apply -f -
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: pay-mesh
spec:
  mtls:
    mode: STRICT
YAML
```
@@check
```bash
kubectl -n pay-mesh get peerauthentication default -o jsonpath='{.spec.mtls.mode}'   # STRICT
kubectl -n outside exec probe -- curl -sS -m 5 http://ledger-api.pay-mesh   # lỗi, kết nối bị reset
kubectl get peerauthentication -A   # không có policy mới nào ở istio-system
```
@@traps
- Đặt policy vào `istio-system` không kèm `selector` sẽ áp cho cả mesh, làm hỏng client plaintext ở những namespace đề không nhắc tới.
- Để `mode: PERMISSIVE` thì sidecar vẫn nhận plaintext: tài nguyên tạo thành công nhưng yêu cầu chưa đạt.

@@@ cks-mv-encryption-02
comp: mv-encryption
level: 2
minutes: 6
title: Đưa ứng dụng đang chạy vào mesh và chặn kết nối không mã hoá
context: namespace `shop-orders` (Istio đã cài sẵn)
docs: Mutual TLS Migration | https://istio.io/latest/docs/tasks/security/authentication/mtls-migration/
docs: Installing the Sidecar | https://istio.io/latest/docs/setup/additional-setup/sidecar-injection/
refs: cks-study-guide
@@task
Deployment `catalog` (2 replica) trong namespace `shop-orders` đang chạy không có sidecar, traffic tới nó đi dạng plaintext.

1. Bật tự động tiêm sidecar Istio cho namespace `shop-orders`.
2. Làm cho cả 2 Pod hiện có của `catalog` có container `istio-proxy`, không xoá Deployment.
3. Tạo PeerAuthentication `default` trong `shop-orders` với chế độ mTLS `STRICT`.
@@setup
Cluster tập đã cài Istio (ví dụ `istioctl install --set profile=minimal -y`).

```bash
kubectl create namespace shop-orders
kubectl -n shop-orders create deployment catalog --image=nginx:1.27 --replicas=2
kubectl -n shop-orders expose deployment catalog --port=80
kubectl -n shop-orders rollout status deployment catalog
```
@@solution
Sidecar được tiêm bởi admission webhook lúc Pod được tạo, nên gắn nhãn namespace xong phải tạo lại Pod bằng `rollout restart`.

```bash
kubectl label namespace shop-orders istio-injection=enabled
kubectl -n shop-orders rollout restart deployment catalog
kubectl -n shop-orders rollout status deployment catalog
```

Chỉ sau khi mọi Pod đã có sidecar mới chuyển sang `STRICT`, để không cắt traffic giữa chừng.

```bash
cat <<'YAML' | kubectl apply -f -
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: shop-orders
spec:
  mtls:
    mode: STRICT
YAML
```
@@check
```bash
kubectl get namespace shop-orders --show-labels   # có istio-injection=enabled
kubectl -n shop-orders get pods   # 2 Pod đều READY 2/2
kubectl -n shop-orders get pods -o yaml | grep -c 'name: istio-proxy'   # lớn hơn 0
kubectl -n shop-orders get peerauthentication default -o jsonpath='{.spec.mtls.mode}'   # STRICT
kubectl run probe -n default --rm -i --restart=Never --image=curlimages/curl:8.10.1 -- curl -sS -m 5 http://catalog.shop-orders   # thất bại
```
@@traps
- Chỉ gắn nhãn namespace mà không tạo lại Pod: Pod cũ không có sidecar, và client trong mesh cũng như ngoài mesh vẫn nói plaintext với chúng.
- Sidecar có thể xuất hiện dưới dạng init container chạy kèm (native sidecar), nên chỉ nhìn `.spec.containers` dễ kết luận nhầm là chưa tiêm.

@@@ cks-mv-encryption-03
comp: mv-encryption
level: 3
minutes: 9
title: Cho phép plaintext trên đúng một cổng của workload đang ở chế độ STRICT
context: namespace `billing-mesh` (Istio đã cài sẵn)
docs: PeerAuthentication | https://istio.io/latest/docs/reference/config/security/peer_authentication/
refs: cks-study-guide
@@task
Namespace `billing-mesh` đã có PeerAuthentication `default` ở chế độ `STRICT`. Pod `invoice-api` (nhãn `app=invoice-api`) phục vụ HTTP ở cổng container `80` và số liệu ở cổng container `9100`. Service `invoice-api` mở cổng `80` (tới `80`) và `9090` (tới `9100`).

Hệ thống giám sát nằm ngoài mesh cần lấy số liệu qua cổng `9090` của Service. Tạo PeerAuthentication `invoice-metrics` trong `billing-mesh`, chỉ áp cho Pod `invoice-api`, cho phép cả plaintext lẫn mTLS trên cổng số liệu. Mọi cổng khác vẫn phải `STRICT`. Không sửa policy `default`.
@@setup
Cluster tập đã cài Istio.

```bash
kubectl create namespace billing-mesh
kubectl label namespace billing-mesh istio-injection=enabled
cat <<'YAML' | kubectl apply -f -
apiVersion: v1
kind: Pod
metadata:
  name: invoice-api
  namespace: billing-mesh
  labels:
    app: invoice-api
spec:
  containers:
  - name: api
    image: nginx:1.27
    command: ["sh", "-c"]
    args:
    - |
      echo 'server { listen 9100; location / { return 200 "metrics\n"; } }' > /etc/nginx/conf.d/metrics.conf
      exec nginx -g 'daemon off;'
    ports:
    - containerPort: 80
    - containerPort: 9100
---
apiVersion: v1
kind: Service
metadata:
  name: invoice-api
  namespace: billing-mesh
spec:
  selector:
    app: invoice-api
  ports:
  - name: http-web
    port: 80
    targetPort: 80
  - name: http-metrics
    port: 9090
    targetPort: 9100
---
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: billing-mesh
spec:
  mtls:
    mode: STRICT
YAML
kubectl create namespace monitoring-ext
kubectl -n monitoring-ext run scraper --image=curlimages/curl:8.10.1 --command -- sleep 1d
```
@@solution
Ngoại lệ theo cổng dùng `portLevelMtls`, và trường này chỉ có hiệu lực khi policy có `selector`. Số cổng trong `portLevelMtls` là cổng của workload (`9100`), không phải cổng của Service.

```bash
cat <<'YAML' | kubectl apply -f -
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: invoice-metrics
  namespace: billing-mesh
spec:
  selector:
    matchLabels:
      app: invoice-api
  mtls:
    mode: STRICT
  portLevelMtls:
    9100:
      mode: PERMISSIVE
YAML
```
@@check
```bash
kubectl -n monitoring-ext exec scraper -- curl -sS -m 5 http://invoice-api.billing-mesh:9090   # metrics
kubectl -n monitoring-ext exec scraper -- curl -sS -m 5 http://invoice-api.billing-mesh:80     # lỗi, kết nối bị reset
kubectl -n billing-mesh get peerauthentication   # có default và invoice-metrics
```
@@traps
- Ghi `9090` trong `portLevelMtls` là dùng nhầm cổng Service: policy được chấp nhận nhưng cổng số liệu vẫn `STRICT`.
- Thiếu `selector` thì `portLevelMtls` không được áp dụng; còn đổi policy `default` sang `PERMISSIVE` sẽ mở plaintext cho cả namespace.

@@@ cks-mv-encryption-04
comp: mv-encryption
level: 2
minutes: 7
title: Bật mã hoá trong suốt bằng WireGuard cho traffic Pod-to-Pod
context: cluster dùng Cilium (Helm release `cilium` trong `kube-system`)
docs: WireGuard Transparent Encryption | https://docs.cilium.io/en/stable/security/network/encryption-wireguard/
refs: cks-study-guide
@@task
Cluster đang dùng Cilium, cài bằng Helm (release `cilium`, namespace `kube-system`, repo `cilium` đã được thêm). Traffic giữa các Pod trên hai node khác nhau hiện không được mã hoá.

1. Bật transparent encryption bằng WireGuard. Giữ nguyên phiên bản chart và các giá trị Helm đang có.
2. Bảo đảm mọi agent Cilium đã chạy với cấu hình mới.
3. Ghi output của lệnh xem trạng thái mã hoá trên một agent vào `/opt/course/24/encrypt.txt`.
@@setup
Cần cluster tập có ít nhất 2 node, đã cài Cilium bằng Helm và chưa bật mã hoá; kernel của node hỗ trợ WireGuard.

```bash
helm repo add cilium https://helm.cilium.io/
sudo mkdir -p /opt/course/24 && sudo chown "$USER" /opt/course/24
```
@@solution
`helm upgrade` không chỉ định `--version` sẽ kéo chart mới nhất, nên lấy phiên bản đang chạy trước, rồi upgrade với `--reuse-values`.

```bash
VER=$(helm -n kube-system list -f '^cilium$' -o json | sed 's/.*"chart":"cilium-\([^"]*\)".*/\1/')
echo "$VER"
helm -n kube-system upgrade cilium cilium/cilium --version "$VER" --reuse-values \
  --set encryption.enabled=true --set encryption.type=wireguard
```

Cấu hình nằm trong ConfigMap `cilium-config`; agent chỉ đọc lúc khởi động nên cần restart DaemonSet.

```bash
kubectl -n kube-system rollout restart daemonset cilium
kubectl -n kube-system rollout status daemonset cilium
kubectl -n kube-system exec ds/cilium -c cilium-agent -- cilium-dbg encrypt status > /opt/course/24/encrypt.txt
```
@@check
```bash
cat /opt/course/24/encrypt.txt   # Encryption: Wireguard, có interface cilium_wg0, số peer bằng số node trừ 1
kubectl -n kube-system get configmap cilium-config -o jsonpath='{.data.enable-wireguard}'   # true
helm -n kube-system list   # cột CHART giữ nguyên phiên bản cũ
```
@@traps
- Quên restart DaemonSet `cilium`: ConfigMap đã đổi nhưng agent đang chạy vẫn dùng cấu hình cũ, traffic vẫn là plaintext.
- Bỏ `--reuse-values` khi upgrade có thể trả các tuỳ chỉnh Helm trước đó về mặc định, làm hỏng mạng của cluster.
- Thử bằng hai Pod cùng node sẽ không thấy gói mã hoá nào: WireGuard của Cilium chỉ mã hoá traffic đi qua giữa các node.

@@@ cks-mv-encryption-05
comp: mv-encryption
level: 2
minutes: 8
title: Cấu hình mã hoá IPsec cho Cilium với khoá tự sinh
context: cluster dùng Cilium (Helm release `cilium` trong `kube-system`)
docs: IPsec Transparent Encryption | https://docs.cilium.io/en/stable/security/network/encryption-ipsec/
refs: cks-study-guide
@@task
Cluster dùng Cilium cài bằng Helm (release `cilium`, namespace `kube-system`, repo `cilium` đã được thêm), chưa bật mã hoá. Chính sách của công ty yêu cầu dùng IPsec.

1. Tạo Secret `cilium-ipsec-keys` trong `kube-system`, key `keys`, chứa một khoá ngẫu nhiên 20 byte (dạng hex) với SPI `3` (dùng khoá riêng cho từng tunnel, viết là `3+`), thuật toán `rfc4106(gcm(aes))`, độ dài ICV `128`.
2. Bật mã hoá IPsec, giữ nguyên phiên bản chart và các giá trị Helm đang có, rồi làm cho mọi agent dùng cấu hình mới.
3. Ghi trạng thái mã hoá của một agent vào `/opt/course/25/encrypt.txt`.
@@setup
Cần cluster tập có ít nhất 2 node, đã cài Cilium bằng Helm và chưa bật mã hoá nào.

```bash
helm repo add cilium https://helm.cilium.io/
sudo mkdir -p /opt/course/25 && sudo chown "$USER" /opt/course/25
```
@@solution
Secret phải có trước khi agent khởi động ở chế độ IPsec. Chuỗi khoá có dạng `<spi>+ <thuật toán> <khoá hex> <ICV>`, đặt trong dấu nháy kép để giữ khoảng trắng.

```bash
KEY=$(dd if=/dev/urandom count=20 bs=1 2>/dev/null | od -An -tx1 | tr -d ' \n')
kubectl -n kube-system create secret generic cilium-ipsec-keys \
  --from-literal=keys="3+ rfc4106(gcm(aes)) $KEY 128"
```

Sau đó upgrade chart với đúng phiên bản đang chạy và restart agent.

```bash
VER=$(helm -n kube-system list -f '^cilium$' -o json | sed 's/.*"chart":"cilium-\([^"]*\)".*/\1/')
helm -n kube-system upgrade cilium cilium/cilium --version "$VER" --reuse-values \
  --set encryption.enabled=true --set encryption.type=ipsec
kubectl -n kube-system rollout restart daemonset cilium
kubectl -n kube-system rollout status daemonset cilium
kubectl -n kube-system exec ds/cilium -c cilium-agent -- cilium-dbg encrypt status > /opt/course/25/encrypt.txt
```
@@check
```bash
kubectl -n kube-system get secret cilium-ipsec-keys -o jsonpath='{.data.keys}' | base64 -d   # 3+ rfc4106(gcm(aes)) <40 ký tự hex> 128
grep IPsec /opt/course/25/encrypt.txt   # Encryption: IPsec
kubectl -n kube-system get pods -l k8s-app=cilium   # mọi Pod Running và Ready
```
@@traps
- Đặt sai tên Secret hoặc tên key (`keys`) thì agent không đọc được khoá và Pod `cilium` không khởi động được.
- Chỉ bật `encryption.enabled=true` mà không đặt `encryption.type=ipsec` thì có thể còn giữ giá trị cũ là `wireguard`; output trạng thái phải ghi `IPsec`.

@@@ cks-mv-encryption-06
comp: mv-encryption
level: 3
minutes: 10
title: Client trong mesh nhận lỗi 503 khi gọi Service nội bộ
context: namespace `warehouse` (Istio đã cài sẵn)
docs: Destination Rule | https://istio.io/latest/docs/reference/config/networking/destination-rule/
docs: PeerAuthentication | https://istio.io/latest/docs/reference/config/security/peer_authentication/
refs: cks-study-guide
@@task
Trong namespace `warehouse`, Pod `portal` gọi Service `stock` (cổng `80`) và nhận mã `503`. Cả hai đều có sidecar Istio, namespace đang bắt buộc mTLS.

Sửa để `portal` nhận được mã `200` từ `http://stock`. Yêu cầu:

- PeerAuthentication `default` vẫn ở chế độ `STRICT`.
- Không xoá tài nguyên Istio nào và giữ nguyên các thiết lập giới hạn kết nối đang có.
- Traffic tới `stock` phải được mã hoá bằng mTLS của mesh.
@@setup
Cluster tập đã cài Istio.

```bash
kubectl create namespace warehouse
kubectl label namespace warehouse istio-injection=enabled
kubectl -n warehouse create deployment stock --image=nginx:1.27
kubectl -n warehouse expose deployment stock --port=80
kubectl -n warehouse run portal --image=curlimages/curl:8.10.1 --command -- sleep 1d
cat <<'YAML' | kubectl apply -f -
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: warehouse
spec:
  mtls:
    mode: STRICT
---
apiVersion: networking.istio.io/v1
kind: DestinationRule
metadata:
  name: stock-client
  namespace: warehouse
spec:
  host: stock.warehouse.svc.cluster.local
  trafficPolicy:
    connectionPool:
      tcp:
        maxConnections: 50
    tls:
      mode: DISABLE
YAML
```
@@solution
Tái hiện lỗi trước, rồi xem Pod có sidecar và Service có endpoint chưa. Khi hai điều đó đúng mà vẫn `503`, hãy đối chiếu phía server (PeerAuthentication) với phía client (DestinationRule).

```bash
kubectl -n warehouse exec portal -c portal -- curl -s -o /dev/null -w '%{http_code}\n' http://stock
kubectl -n warehouse get pods
kubectl -n warehouse get endpointslices
kubectl -n warehouse get peerauthentication,destinationrule -o yaml
```

Server chỉ nhận mTLS, nhưng DestinationRule `stock-client` bảo sidecar phía client gửi plaintext (`tls.mode: DISABLE`). Đổi đúng trường đó sang mTLS do Istio quản lý chứng chỉ.

```bash
kubectl -n warehouse patch destinationrule stock-client --type=merge \
  -p '{"spec":{"trafficPolicy":{"tls":{"mode":"ISTIO_MUTUAL"}}}}'
```
@@check
```bash
kubectl -n warehouse exec portal -c portal -- curl -s -o /dev/null -w '%{http_code}\n' http://stock   # 200
kubectl -n warehouse get destinationrule stock-client -o jsonpath='{.spec.trafficPolicy.tls.mode} {.spec.trafficPolicy.connectionPool.tcp.maxConnections}'   # ISTIO_MUTUAL 50
kubectl -n warehouse get peerauthentication default -o jsonpath='{.spec.mtls.mode}'   # STRICT
```
@@traps
- Hạ PeerAuthentication xuống `PERMISSIVE` làm hết lỗi 503 nhưng traffic tới `stock` vẫn là plaintext, trái yêu cầu của đề.
- `MUTUAL` khác `ISTIO_MUTUAL`: `MUTUAL` đòi bạn tự khai đường dẫn chứng chỉ, còn chứng chỉ do mesh cấp chỉ dùng với `ISTIO_MUTUAL`.
