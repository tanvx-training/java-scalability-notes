@@@ ckad-nw-ingress-01
comp: nw-ingress
level: 1
minutes: 4
title: Mở ứng dụng danh mục ra ngoài theo tên miền
context: namespace `catalog-01`, IngressClass `nginx` có sẵn
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: kubectl create ingress | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/kubectl_create_ingress/
refs: ckadbook-22, k8sbook-12
@@task
Trong namespace `catalog-01` đã có Deployment `catalog` và Service `catalog` (cổng 80) chỉ truy cập được từ trong cluster.

Tạo Ingress tên `catalog` trong namespace đó với các yêu cầu:

- dùng IngressClass `nginx`;
- host `catalog.shop.local`;
- mọi đường dẫn bắt đầu bằng `/` (kiểu `Prefix`) được chuyển tới Service `catalog` cổng 80.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n catalog-01 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace catalog-01
app catalog
kubectl -n catalog-01 expose deployment catalog --port=80
kubectl -n catalog-01 rollout status deployment/catalog
```
@@solution
Một lệnh `kubectl create ingress` là đủ. Trong `--rule`, dấu `*` ở cuối đường dẫn cho `pathType: Prefix`; không có `*` thì thành `Exact`.

```bash
kubectl -n catalog-01 create ingress catalog --class=nginx \
  --rule="catalog.shop.local/*=catalog:80"
kubectl -n catalog-01 describe ingress catalog
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: catalog.shop.local" http://127.0.0.1:8080/         # catalog
curl -s -H "Host: catalog.shop.local" http://127.0.0.1:8080/items/7  # catalog
kill $PF
```

`kubectl -n catalog-01 get ingress catalog -o yaml` phải có `ingressClassName: nginx` và `pathType: Prefix`.
@@traps
- Viết `catalog.shop.local/=catalog:80` thiếu dấu `*` tạo ra `pathType: Exact`: trang gốc chạy nhưng `/items/7` trả 404.
- Không đặt `--class=nginx` khi cluster không có IngressClass mặc định thì không controller nào xử lý Ingress, mọi request trả 404.

@@@ ckad-nw-ingress-02
comp: nw-ingress
level: 1
minutes: 3
title: Ingress nhận mọi request không khớp host nào
context: namespace `landing-02`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: kubectl create ingress | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/kubectl_create_ingress/
refs: ckadbook-22, k8sbook-12
@@task
Trong namespace `landing-02` đã có Service `parking` (cổng 80) phục vụ trang chờ.

Tạo Ingress `catch-all` dùng IngressClass `nginx`, không khai báo rule nào, sao cho mọi request mà Ingress này nhận được đều chuyển tới Service `parking` cổng 80.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n landing-02 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace landing-02
app parking
kubectl -n landing-02 expose deployment parking --port=80
kubectl -n landing-02 rollout status deployment/parking
```
@@solution
Yêu cầu không có rule nghĩa là dùng `spec.defaultBackend`. `kubectl create ingress` hỗ trợ trực tiếp bằng cờ `--default-backend`.

```bash
kubectl -n landing-02 create ingress catch-all --class=nginx --default-backend=parking:80
kubectl -n landing-02 get ingress catch-all -o yaml
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: bat-ky.example.org" http://127.0.0.1:8080/abc   # parking
kill $PF
```

`spec` chỉ có `ingressClassName` và `defaultBackend`, không có `rules`. Kiểm xong hãy xoá namespace `landing-02` để backend mặc định này không ảnh hưởng các bài khác.
@@traps
- Thêm một rule `/` không có host thay vì `defaultBackend` là sai yêu cầu: đề đòi Ingress không có rule nào.
- Trong YAML, `defaultBackend` nằm ngay dưới `spec` và có cấu trúc `service.name`, `service.port.number`; trường `backend` kiểu cũ bị API v1 từ chối.

@@@ ckad-nw-ingress-03
comp: nw-ingress
level: 1
minutes: 4
title: Tìm Ingress đang phục vụ một đường dẫn và ghi lại backend
context: nhiều namespace, chỉ đọc
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckadbook-22, k8sbook-12
@@task
Cluster có nhiều Ingress ở các namespace khác nhau. Đội vận hành cần biết request tới `http://billing.corp.local/invoices` đi vào đâu.

1. Ghi Ingress chứa rule đó vào tệp `/opt/course/3/ingress.txt` theo dạng `<namespace>/<tên Ingress>`.
2. Ghi backend của đúng đường dẫn đó vào tệp `/opt/course/3/backend.txt` theo dạng `<tên Service>:<cổng>`.

Không sửa bất kỳ tài nguyên nào.
@@setup
```bash
kubectl create namespace finance-03
kubectl create namespace finance-03-dev
kubectl create namespace crm-03
kubectl -n finance-03 create ingress billing-portal --class=nginx \
  --rule="billing.corp.local/invoices*=invoice-api:8443" \
  --rule="billing.corp.local/*=billing-web:80"
kubectl -n finance-03-dev create ingress billing --class=nginx \
  --rule="billing.corp.internal/invoices*=invoice-api-dev:8080"
kubectl -n crm-03 create ingress crm --class=nginx \
  --rule="crm.corp.local/invoices*=crm-web:80"
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
`kubectl get ingress -A` liệt kê host của mọi Ingress, từ đó khoanh được đúng đối tượng. Sau đó `describe` để đọc bảng đường dẫn và backend.

```bash
kubectl get ingress -A | grep billing.corp.local
kubectl -n finance-03 describe ingress billing-portal

echo "finance-03/billing-portal" > /opt/course/3/ingress.txt
echo "invoice-api:8443" > /opt/course/3/backend.txt
```

Dòng lỗi về endpoint trong `describe` không ảnh hưởng bài này, vì đề chỉ hỏi cấu hình định tuyến.
@@check
```bash
cat /opt/course/3/ingress.txt   # finance-03/billing-portal
cat /opt/course/3/backend.txt   # invoice-api:8443
```
@@traps
- Lấy nhầm host gần giống `billing.corp.internal` ở namespace dev sẽ cho ra cả Ingress lẫn Service sai.
- Cùng một Ingress có hai đường dẫn `/invoices` và `/`: ghi `billing-web:80` là lấy backend của đường dẫn gốc chứ không phải `/invoices`.

@@@ ckad-nw-ingress-04
comp: nw-ingress
level: 1
minutes: 4
title: Định tuyến mọi subdomain preview bằng một rule
context: namespace `preview-04`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: kubectl create ingress | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/kubectl_create_ingress/
refs: ckadbook-22, k8sbook-12
@@task
Mỗi nhánh tính năng được truy cập qua một tên miền dạng `<nhánh>.preview.shop.local`. Trong namespace `preview-04` đã có Service `preview-router` cổng 80.

Tạo Ingress `preview` dùng IngressClass `nginx` chuyển request của mọi host đúng một cấp dưới `preview.shop.local`, mọi đường dẫn (kiểu `Prefix` từ `/`), tới Service `preview-router` cổng 80. Chỉ dùng một rule.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n preview-04 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace preview-04
app preview-router
kubectl -n preview-04 expose deployment preview-router --port=80
kubectl -n preview-04 rollout status deployment/preview-router
```
@@solution
Trường `host` nhận wildcard `*.` ở nhãn đầu tiên, khớp đúng một nhãn DNS. Đặt cả `--rule` trong ngoặc kép để shell không diễn giải dấu `*`.

```bash
kubectl -n preview-04 create ingress preview --class=nginx \
  --rule="*.preview.shop.local/*=preview-router:80"
kubectl -n preview-04 get ingress preview
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: feat-a.preview.shop.local" http://127.0.0.1:8080/        # preview-router
curl -s -H "Host: fix-12.preview.shop.local" http://127.0.0.1:8080/x       # preview-router
curl -s -o /dev/null -w "%{http_code}\n" -H "Host: preview.shop.local" http://127.0.0.1:8080/       # 404
curl -s -o /dev/null -w "%{http_code}\n" -H "Host: a.b.preview.shop.local" http://127.0.0.1:8080/   # 404
kill $PF
```
@@traps
- Wildcard chỉ khớp một nhãn: `a.b.preview.shop.local` và chính `preview.shop.local` không khớp rule `*.preview.shop.local`.
- Viết host trong YAML không có ngoặc kép (`host: *.preview.shop.local`) làm lỗi cú pháp vì `*` mở đầu một alias YAML.

@@@ ckad-nw-ingress-05
comp: nw-ingress
level: 2
minutes: 6
title: Bật HTTPS cho trang thanh toán với chứng chỉ có sẵn
context: namespace `pay-05`; chứng chỉ ở `/opt/course/5/`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
docs: kubectl create ingress | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/kubectl_create_ingress/
refs: ckadbook-22, k8sbook-12
@@task
Trong namespace `pay-05` đã có Service `checkout` cổng 80. Chứng chỉ và khoá riêng cho `pay.example.local` nằm ở `/opt/course/5/tls.crt` và `/opt/course/5/tls.key`.

1. Tạo Secret `pay-tls` đúng kiểu dành cho TLS từ hai tệp đó.
2. Tạo Ingress `checkout` dùng IngressClass `nginx`, host `pay.example.local`, đường dẫn `/` (kiểu `Prefix`) tới Service `checkout` cổng 80, và kết thúc TLS cho host này bằng Secret `pay-tls`.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n pay-05 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace pay-05
app checkout
kubectl -n pay-05 expose deployment checkout --port=80
kubectl -n pay-05 rollout status deployment/checkout
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /opt/course/5/tls.key -out /opt/course/5/tls.crt \
  -subj "/CN=pay.example.local" -addext "subjectAltName=DNS:pay.example.local"
```
@@solution
`kubectl create secret tls` tạo đúng kiểu `kubernetes.io/tls` với hai khoá `tls.crt`, `tls.key`. Với Ingress, thêm `,tls=<secret>` vào cuối rule để sinh luôn khối `spec.tls`.

```bash
kubectl -n pay-05 create secret tls pay-tls \
  --cert=/opt/course/5/tls.crt --key=/opt/course/5/tls.key
kubectl -n pay-05 create ingress checkout --class=nginx \
  --rule="pay.example.local/*=checkout:80,tls=pay-tls"
kubectl -n pay-05 describe ingress checkout
```
@@check
```bash
kubectl -n pay-05 get secret pay-tls -o jsonpath='{.type}{"\n"}'   # kubernetes.io/tls
kubectl -n pay-05 get ingress checkout -o jsonpath='{.spec.tls}{"\n"}'   # hosts pay.example.local, secretName pay-tls
```

```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 8443:443 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -ks --resolve pay.example.local:8443:127.0.0.1 https://pay.example.local:8443/   # checkout
curl -kv --resolve pay.example.local:8443:127.0.0.1 https://pay.example.local:8443/ 2>&1 | grep "subject:"   # CN=pay.example.local
kill $PF
```
@@traps
- Tạo Secret bằng `create secret generic` cho ra kiểu `Opaque`, không đúng yêu cầu Secret kiểu TLS.
- Secret phải cùng namespace với Ingress; tạo nhầm ở `default` thì controller dùng chứng chỉ giả mặc định của nó mà Ingress vẫn được nhận.
- Host trong `spec.tls[].hosts` phải trùng host của rule, nếu không chứng chỉ không được gắn cho tên miền đó.

@@@ ckad-nw-ingress-06
comp: nw-ingress
level: 2
minutes: 6
title: Chia một tên miền thành hai đường dẫn cho hai dịch vụ
context: namespace `store-06`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: kubectl create ingress | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/kubectl_create_ingress/
refs: ckadbook-22, k8sbook-12
@@task
Trong namespace `store-06` đã có hai Service: `cart` (cổng 8080) và `search` (cổng 9200). Cả hai ứng dụng trả lời được ở mọi đường dẫn.

Tạo một Ingress duy nhất tên `store` dùng IngressClass `nginx`, host `store.acme.local`:

- đường dẫn `/cart` (kiểu `Prefix`) tới Service `cart`;
- đường dẫn `/search` (kiểu `Prefix`) tới Service `search`.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n store-06 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace store-06
app cart
app search
kubectl -n store-06 expose deployment cart --port=8080 --target-port=80
kubectl -n store-06 expose deployment search --port=9200 --target-port=80
kubectl -n store-06 rollout status deployment/cart
kubectl -n store-06 rollout status deployment/search
```
@@solution
Cổng trong backend là cổng của Service, nên xem Service trước. Mỗi `--rule` là một đường dẫn; hai rule cùng host được gộp vào một mục host.

```bash
kubectl -n store-06 get svc
kubectl -n store-06 create ingress store --class=nginx \
  --rule="store.acme.local/cart*=cart:8080" \
  --rule="store.acme.local/search*=search:9200"
kubectl -n store-06 describe ingress store
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: store.acme.local" http://127.0.0.1:8080/cart         # cart
curl -s -H "Host: store.acme.local" "http://127.0.0.1:8080/search?q=a" # search
curl -s -o /dev/null -w "%{http_code}\n" -H "Host: store.acme.local" http://127.0.0.1:8080/   # 404
kill $PF
```
@@traps
- Dùng `targetPort` 80 làm cổng backend: Service không có cổng 80 nên request trả 503.
- Thêm annotation rewrite khi ứng dụng đã trả lời ở mọi đường dẫn là thừa và dễ làm ứng dụng nhận sai đường dẫn.

@@@ ckad-nw-ingress-07
comp: nw-ingress
level: 2
minutes: 7
title: Một đường dẫn khớp tuyệt đối và một đường dẫn khớp tiền tố
context: namespace `ledger-07`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckadbook-22, k8sbook-12
@@task
Trong namespace `ledger-07` có hai Service cổng 80: `health` và `ledger-api`.

Tạo Ingress `ledger` dùng IngressClass `nginx`, host `ledger.bank.local`, sao cho:

- chỉ đúng đường dẫn `/healthz` (không tính bất kỳ đường dẫn con nào) tới Service `health`;
- `/api` và mọi đường dẫn con của nó tới Service `ledger-api`;
- không khai báo thêm đường dẫn hay backend mặc định nào.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n ledger-07 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace ledger-07
app health
app ledger-api
kubectl -n ledger-07 expose deployment health --port=80
kubectl -n ledger-07 expose deployment ledger-api --port=80
kubectl -n ledger-07 rollout status deployment/health
kubectl -n ledger-07 rollout status deployment/ledger-api
```
@@solution
Hai yêu cầu tương ứng hai giá trị `pathType`: `Exact` chỉ khớp nguyên văn, `Prefix` khớp theo từng đoạn đường dẫn. Sinh khung bằng lệnh rồi xem lại `pathType`, hoặc viết YAML.

```bash
kubectl -n ledger-07 create ingress ledger --class=nginx \
  --rule="ledger.bank.local/healthz=health:80" \
  --rule="ledger.bank.local/api*=ledger-api:80" \
  --dry-run=client -o yaml > ledger.yaml
cat ledger.yaml
kubectl apply -f ledger.yaml
```

Manifest tạo ra phải tương đương như sau.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: ledger
  namespace: ledger-07
spec:
  ingressClassName: nginx
  rules:
    - host: ledger.bank.local
      http:
        paths:
          - path: /healthz
            pathType: Exact
            backend:
              service:
                name: health
                port:
                  number: 80
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: ledger-api
                port:
                  number: 80
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
for p in /healthz /healthz/live /api /api/v1/accounts /apix; do
  echo "$p -> $(curl -s -w ' %{http_code}' -H 'Host: ledger.bank.local' http://127.0.0.1:8080$p | tail -n1)"
done
# /healthz -> health 200;  /healthz/live -> 404
# /api và /api/v1/accounts -> ledger-api 200;  /apix -> 404
kill $PF
```

Với các dòng 404, phần thân là trang lỗi của controller; chỉ cần nhìn mã 404.
@@traps
- Để `/healthz` là `Prefix` thì `/healthz/live` cũng tới `health`, trái yêu cầu khớp tuyệt đối.
- `Prefix` so theo từng đoạn: `/api` khớp `/api/v1` nhưng không khớp `/apix`, nên không cần viết thêm rule cho các đường dẫn con.
- Bỏ quên `pathType` trong YAML viết tay làm API server từ chối manifest vì đây là trường bắt buộc.

@@@ ckad-nw-ingress-08
comp: nw-ingress
level: 2
minutes: 6
title: Sửa trang danh mục đang trả 503 qua Ingress
context: namespace `market-08`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
refs: ckadbook-22, k8sbook-12
@@task
Người dùng báo `http://market.shop.local/` trả lỗi 503, trong khi các Pod của ứng dụng đều `Running`. Ingress `market` trong namespace `market-08` định tuyến host này.

Tìm nguyên nhân và sửa để request trả về trang của ứng dụng. Không sửa Service và Deployment.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n market-08 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace market-08
app market
kubectl -n market-08 expose deployment market --name=market-svc --port=8080 --target-port=80
kubectl -n market-08 create ingress market --class=nginx \
  --rule="market.shop.local/*=market-svc:80"
kubectl -n market-08 rollout status deployment/market
```
@@solution
503 từ controller thường có nghĩa backend không có endpoint nào. So tên và cổng trong Ingress với Service thật, rồi kiểm endpoint của Service.

```bash
kubectl -n market-08 describe ingress market
kubectl -n market-08 get svc,endpointslices
```

Ingress trỏ tới `market-svc:80`, nhưng Service chỉ mở cổng 8080 (80 là `targetPort`). Sửa cổng backend trong Ingress.

```bash
kubectl -n market-08 patch ingress market --type=json \
  -p='[{"op":"replace","path":"/spec/rules/0/http/paths/0/backend/service/port/number","value":8080}]'
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: market.shop.local" http://127.0.0.1:8080/   # market
kill $PF
```

`kubectl -n market-08 get svc market-svc` vẫn hiện cổng `8080/TCP`.
@@traps
- `backend.service.port.number` là `port` của Service, không phải `targetPort` hay `containerPort`.
- Endpoint của Service vẫn đầy đủ không chứng tỏ Ingress đúng: lỗi có thể nằm ở cổng mà Ingress tham chiếu.

@@@ ckad-nw-ingress-09
comp: nw-ingress
level: 2
minutes: 5
title: Ingress đã tạo nhưng mọi request đều trả 404
context: namespace `docs-09`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckadbook-22, k8sbook-12
@@task
Đội tài liệu đã tạo Ingress `handbook` trong namespace `docs-09` cho host `handbook.corp.local`, nhưng mọi request tới host này đều trả 404 từ Ingress controller. Service phía sau hoạt động bình thường.

Sửa Ingress để request tới được ứng dụng. Giữ nguyên host, đường dẫn và backend; không tạo thêm IngressClass.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n docs-09 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace docs-09
app handbook
kubectl -n docs-09 expose deployment handbook --port=80
kubectl -n docs-09 create ingress handbook --class=nginx-internal \
  --rule="handbook.corp.local/*=handbook:80"
kubectl -n docs-09 rollout status deployment/handbook
```
@@solution
404 của controller nghĩa là nó không có cấu hình nào cho host này. Host và path nhìn đúng thì kiểm tiếp IngressClass mà Ingress chọn so với các class đang có.

```bash
kubectl -n docs-09 get ingress handbook
kubectl get ingressclass
```

Ingress chọn class `nginx-internal` không tồn tại nên không controller nào nhận nó. Đổi sang class đang có.

```bash
kubectl -n docs-09 patch ingress handbook --type=merge -p '{"spec":{"ingressClassName":"nginx"}}'
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: handbook.corp.local" http://127.0.0.1:8080/   # handbook
kill $PF
```

`kubectl -n docs-09 get ingress handbook` hiện CLASS là `nginx`.
@@traps
- Ingress trỏ tới IngressClass không tồn tại vẫn được API server nhận, nên `apply` thành công không có nghĩa là controller đang phục vụ nó.
- Sửa host hoặc path vì tưởng rule sai không giải quyết được gì: hai phần đó đúng, điểm bất thường là cột CLASS của Ingress.

@@@ ckad-nw-ingress-10
comp: nw-ingress
level: 2
minutes: 6
title: Thêm đường dẫn báo cáo, tham chiếu cổng Service theo tên
context: namespace `portal-10`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckadbook-22, k8sbook-12
@@task
Ingress `portal` trong namespace `portal-10` đang phục vụ host `portal.corp.local`, đường dẫn `/` tới Service `frontend`.

Bổ sung vào chính Ingress đó đường dẫn `/reports` (kiểu `Prefix`) cho cùng host, chuyển tới Service `reports`. Backend mới phải tham chiếu cổng của Service bằng tên cổng, không dùng số. Đường dẫn `/` phải giữ nguyên.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n portal-10 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace portal-10
app frontend
app reports
kubectl -n portal-10 expose deployment frontend --port=80
kubectl -n portal-10 expose deployment reports --port=9000 --target-port=80
kubectl -n portal-10 patch service reports --type=json \
  -p='[{"op":"add","path":"/spec/ports/0/name","value":"dashboard"}]'
kubectl -n portal-10 create ingress portal --class=nginx \
  --rule="portal.corp.local/*=frontend:80"
kubectl -n portal-10 rollout status deployment/frontend
kubectl -n portal-10 rollout status deployment/reports
```
@@solution
Lấy tên cổng từ Service, rồi sửa Ingress tại chỗ bằng `kubectl edit`.

```bash
kubectl -n portal-10 get service reports -o jsonpath='{.spec.ports[0].name}{"\n"}'
kubectl -n portal-10 edit ingress portal
```

Trong `spec.rules[0].http.paths`, thêm một phần tử ngang hàng với phần tử `/` đang có.

```yaml
- path: /reports
  pathType: Prefix
  backend:
    service:
      name: reports
      port:
        name: dashboard
```
@@check
```bash
kubectl -n portal-10 get ingress portal -o jsonpath='{.spec.rules[0].http.paths[*].path}{"\n"}'   # có cả / và /reports
kubectl -n portal-10 get ingress portal -o yaml | grep -A2 "port:"   # backend reports dùng name: dashboard
```

```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: portal.corp.local" http://127.0.0.1:8080/reports/daily   # reports
curl -s -H "Host: portal.corp.local" http://127.0.0.1:8080/                # frontend
kill $PF
```
@@traps
- `port` của backend chỉ nhận một trong hai trường `name` hoặc `number`; ghi cả hai bị API server từ chối.
- Thêm một mục `- host: portal.corp.local` thứ hai thụt sai cấp hoặc ghi đè `paths` cũ dễ làm mất đường dẫn `/`.

@@@ ckad-nw-ingress-11
comp: nw-ingress
level: 3
minutes: 11
title: Đường dẫn đơn hàng qua Ingress không trả được dữ liệu
context: namespace `orders-11`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: Service | https://kubernetes.io/docs/concepts/services-networking/service/
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckadbook-22, ckadbook-21
@@task
Trong namespace `orders-11`, Ingress `orders`, Service `orders` và Deployment `orders` được dựng để phục vụ `http://api.shop.local/orders` cùng mọi đường dẫn con, ví dụ `/orders/1001`. Ứng dụng trong container lắng nghe cổng 80 và trả lời ở mọi đường dẫn.

Hiện cả `/orders` lẫn `/orders/1001` đều không trả được dữ liệu. Sửa để cả hai hoạt động. Không sửa Deployment; giữ tên các tài nguyên, host và cổng 8080 của Service.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n orders-11 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace orders-11
app orders
kubectl -n orders-11 create service clusterip orders --tcp=8080:8080
kubectl -n orders-11 set selector service orders app=order
kubectl -n orders-11 create ingress orders --class=nginx \
  --rule="api.shop.local/orders=orders:8080"
kubectl -n orders-11 rollout status deployment/orders
```
@@solution
Đi từ trong ra: Pod, endpoint của Service, gọi thẳng Service, rồi mới tới Ingress. Nhãn Pod là `app=orders` còn selector là `app=order`, nên Service không có endpoint.

```bash
kubectl -n orders-11 get pods --show-labels
kubectl -n orders-11 get endpointslices
kubectl -n orders-11 get service orders -o yaml
kubectl -n orders-11 set selector service orders app=orders
```

Có endpoint rồi vẫn phải gọi thử. `targetPort` đang là 8080 trong khi ứng dụng nghe cổng 80, nên kết nối bị từ chối.

```bash
kubectl -n orders-11 patch service orders --type=json \
  -p='[{"op":"replace","path":"/spec/ports/0/targetPort","value":80}]'
kubectl -n orders-11 run probe --rm -i --restart=Never --image=busybox:1.36 -- \
  wget -qO- -T 3 http://orders:8080/orders
```

Cuối cùng kiểm Ingress: `pathType` là `Exact` nên đường dẫn con không khớp. Đổi thành `Prefix`.

```bash
kubectl -n orders-11 describe ingress orders
kubectl -n orders-11 patch ingress orders --type=json \
  -p='[{"op":"replace","path":"/spec/rules/0/http/paths/0/pathType","value":"Prefix"}]'
```
@@check
```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: api.shop.local" http://127.0.0.1:8080/orders        # orders
curl -s -H "Host: api.shop.local" http://127.0.0.1:8080/orders/1001   # orders
kill $PF
```

`kubectl -n orders-11 get svc orders` vẫn mở cổng `8080/TCP`.
@@traps
- Dừng ở selector: endpoint đã xuất hiện nhưng `targetPort` sai nên request qua Ingress vẫn lỗi.
- Chỉ kiểm `/orders` rồi cho là xong sẽ bỏ sót `pathType: Exact`, khiến `/orders/1001` vẫn trả 404.

@@@ ckad-nw-ingress-12
comp: nw-ingress
level: 3
minutes: 12
title: Đưa hai ứng dụng ra ngoài, trong đó trang quản trị dùng HTTPS
context: namespace `edge-12`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
docs: kubectl create ingress | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/kubectl_create_ingress/
refs: ckadbook-22, ckadbook-19
@@task
Namespace `edge-12` có hai Deployment `storefront` và `backoffice`, container đều lắng nghe cổng 80 nhưng chưa có Service nào.

1. Tạo Service kiểu ClusterIP `storefront` và `backoffice` (cổng 80) cho hai Deployment tương ứng.
2. Tạo chứng chỉ tự ký cho `admin.acme.local` (CN và subjectAltName đều là tên này), lưu vào `/opt/course/12/admin.crt` và `/opt/course/12/admin.key`, rồi tạo Secret TLS `admin-tls`.
3. Tạo một Ingress `edge` dùng IngressClass `nginx`: host `www.acme.local` tới `storefront`, host `admin.acme.local` tới `backoffice`, đều ở `/` kiểu `Prefix`. Chỉ host `admin.acme.local` dùng TLS.
@@setup
```bash
# Cần sẵn Ingress controller ingress-nginx với IngressClass nginx.
# Hàm app <tên>: Deployment trả về đúng tên của nó ở mọi đường dẫn, cổng 80.
app() {
  kubectl -n edge-12 create deployment "$1" --image=nginx:1.27-alpine -- sh -c \
    "echo 'server{listen 80;location /{return 200 \"$1\";}}' > /etc/nginx/conf.d/default.conf; exec nginx -g 'daemon off;'"
}
kubectl create namespace edge-12
app storefront
app backoffice
kubectl -n edge-12 rollout status deployment/storefront
kubectl -n edge-12 rollout status deployment/backoffice
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
```
@@solution
`kubectl expose` lấy selector từ Deployment nên không phải viết tay.

```bash
kubectl -n edge-12 expose deployment storefront --port=80 --target-port=80
kubectl -n edge-12 expose deployment backoffice --port=80 --target-port=80
```

`openssl req -x509` sinh cả khoá lẫn chứng chỉ; `-addext` thêm subjectAltName mà controller cần.

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /opt/course/12/admin.key -out /opt/course/12/admin.crt \
  -subj "/CN=admin.acme.local" -addext "subjectAltName=DNS:admin.acme.local"
kubectl -n edge-12 create secret tls admin-tls \
  --cert=/opt/course/12/admin.crt --key=/opt/course/12/admin.key
```

Chỉ gắn `tls=` vào rule của host quản trị.

```bash
kubectl -n edge-12 create ingress edge --class=nginx \
  --rule="www.acme.local/*=storefront:80" \
  --rule="admin.acme.local/*=backoffice:80,tls=admin-tls"
kubectl -n edge-12 describe ingress edge
```
@@check
```bash
kubectl -n edge-12 get ingress edge -o jsonpath='{.spec.tls[*].hosts}{"\n"}'   # chỉ admin.acme.local
kubectl -n edge-12 get secret admin-tls -o jsonpath='{.type}{"\n"}'            # kubernetes.io/tls
```

```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 8443:443 >/dev/null 2>&1 &
PF=$!; sleep 2
curl -s -H "Host: www.acme.local" http://127.0.0.1:8080/    # storefront
curl -ks --resolve admin.acme.local:8443:127.0.0.1 https://admin.acme.local:8443/   # backoffice
kill $PF
```
@@traps
- Gọi host quản trị bằng HTTP sẽ nhận 308 chuyển sang HTTPS theo mặc định của ingress-nginx; đó không phải lỗi định tuyến.
- Đưa cả `www.acme.local` vào `spec.tls` làm trang công khai bị chuyển hướng HTTPS với chứng chỉ không đúng tên.
- Chứng chỉ chỉ có CN, thiếu subjectAltName, bị ingress-nginx coi là không hợp lệ cho host và thay bằng chứng chỉ mặc định.
@@@ ckad-nw-ingress-13
comp: nw-ingress
level: 2
minutes: 7
title: Ingress định tuyến hai path tới hai Service
context: namespace `titan`, ingressClass `nginx`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
@@task
Làm việc trong namespace `titan` (tạo nếu chưa có). Hệ thống có 2 dịch vụ web và api cần được phục vụ dưới cùng một hostname `app.example.com`, tách theo path `/web` và `/api`. Cluster đã có ingress controller với ingressClass `nginx`.

1. Trong namespace `titan`, tạo 2 Deployment: `web` và `api`, cùng image `nginx:1.27-alpine`, mỗi cái 1 replica; expose lần lượt thành Service ClusterIP `web-svc` port `80` và `api-svc` port `80`.
2. Tạo Ingress tên `app-ingress` với `ingressClassName: nginx`, host `app.example.com`: path `/web` (Prefix) → `web-svc:80`, path `/api` (Prefix) → `api-svc:80`.
3. Xác nhận cả 2 rule bằng `kubectl describe ingress`.
@@hints
- Lệnh imperative nhận nhiều rule: `kubectl create ingress app-ingress --rule="host/path*=svc:port" --rule=... --class=nginx`.
- Dấu `*` cuối path trong `--rule` sinh ra `pathType: Prefix`.
- apiVersion của Ingress là `networking.k8s.io/v1`.
@@solution
```bash
kubectl create deploy web --image=nginx:1.27-alpine -n titan
kubectl create deploy api --image=nginx:1.27-alpine -n titan
kubectl expose deploy web --name=web-svc --port=80 -n titan
kubectl expose deploy api --name=api-svc --port=80 -n titan

# Generate Ingress bằng lệnh imperative:
kubectl create ingress app-ingress -n titan --class=nginx \
  --rule="app.example.com/web*=web-svc:80" \
  --rule="app.example.com/api*=api-svc:80" --dry-run=client -o yaml > ing.yaml
kubectl apply -f ing.yaml
```

YAML hoàn chỉnh tương đương (`ing.yaml`):

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: app-ingress
  namespace: titan
spec:
  ingressClassName: nginx
  rules:
  - host: app.example.com
    http:
      paths:
      - path: /web
        pathType: Prefix
        backend:
          service:
            name: web-svc
            port:
              number: 80
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: api-svc
            port:
              number: 80
```
@@check
```bash
kubectl get ingress app-ingress -n titan
# CLASS = nginx, HOSTS = app.example.com

kubectl describe ingress app-ingress -n titan
# Rules:
#   app.example.com
#     /web   web-svc:80 (<pod-ip>:80)
#     /api   api-svc:80 (<pod-ip>:80)
# Backend hiện IP pod = Service có endpoints, không bị rỗng

# Nếu ingress controller có địa chỉ (cột ADDRESS không rỗng):
# curl -H "Host: app.example.com" http://<ingress-address>/web
# → trang chào nginx (tương tự với /api)
```
@@traps
- Thiếu `ingressClassName: nginx` (hoặc `--class=nginx`) thì controller bỏ qua Ingress và cột ADDRESS để trống.
- `--rule` không có dấu `*` cuối path sinh ra `pathType: Exact`, nên `/web/abc` không khớp rule nào.
