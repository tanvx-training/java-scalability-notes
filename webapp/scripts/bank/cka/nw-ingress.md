@@@ cka-nw-ingress-01
comp: nw-ingress
level: 1
minutes: 3
title: Công bố một Service qua Ingress theo host và đường dẫn
context: namespace `blog-21`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckabook-18
@@task
Trong namespace `blog-21` đã có Service `wordsmith` (cổng 80). Cluster đã cài Ingress controller với IngressClass `nginx`.

Tạo Ingress `wordsmith-ing` dùng IngressClass `nginx`: request tới host `blog.example.com` có đường dẫn bắt đầu bằng `/articles` được chuyển tới Service `wordsmith` cổng 80.
@@setup
Cluster cần có sẵn một Ingress controller với IngressClass `nginx`.

```bash
kubectl create namespace blog-21
kubectl -n blog-21 create deployment wordsmith --image=busybox:1.36 -- sh -c 'mkdir -p /www; echo wordsmith > /www/articles; httpd -f -p 8080 -h /www'
kubectl -n blog-21 expose deployment wordsmith --port=80 --target-port=8080
```
@@solution
`kubectl create ingress` làm được trọn bài. Dấu `*` ở cuối đường dẫn cho `pathType: Prefix`, không có dấu này thì là `Exact`.

```bash
kubectl -n blog-21 create ingress wordsmith-ing --class=nginx \
  --rule="blog.example.com/articles*=wordsmith:80"
kubectl -n blog-21 describe ingress wordsmith-ing
```
@@check
```bash
kubectl -n blog-21 get ingress wordsmith-ing -o jsonpath='{.spec.ingressClassName} {.spec.rules[0].host} {.spec.rules[0].http.paths[0].path} {.spec.rules[0].http.paths[0].pathType}{"\n"}'   # nginx blog.example.com /articles Prefix
INGRESS=127.0.0.1   # thay bằng địa chỉ (và cổng) của ingress controller
curl -s -H 'Host: blog.example.com' "http://$INGRESS/articles"   # wordsmith
```
@@traps
- Viết `--rule` không có `*` tạo `pathType: Exact`: `/articles/1` trả 404 dù `/articles` vẫn chạy.
- Không đặt `--class` trên cluster không có IngressClass mặc định thì controller có thể bỏ qua Ingress, không báo lỗi gì.

@@@ cka-nw-ingress-02
comp: nw-ingress
level: 1
minutes: 4
title: Đặt IngressClass mặc định rồi tạo Ingress không khai báo class
context: namespace `wiki-05` và IngressClass `nginx`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: Ingress Controllers | https://kubernetes.io/docs/concepts/services-networking/ingress-controllers/
refs: ckabook-18
@@task
Các đội thường quên khai báo class khi tạo Ingress.

1. Đặt IngressClass `nginx` làm class mặc định của cluster.
2. Trong namespace `wiki-05`, tạo Ingress `wiki` cho host `wiki.example.com`, mọi đường dẫn (kiểu `Prefix`, `/`) tới Service `wiki` cổng 80, **không** ghi `ingressClassName` trong manifest hay lệnh tạo.
@@setup
Cluster cần có sẵn một Ingress controller với IngressClass `nginx`, chưa có class nào được đặt mặc định.

```bash
kubectl create namespace wiki-05
kubectl -n wiki-05 create deployment wiki --image=nginx:1.27-alpine
kubectl -n wiki-05 expose deployment wiki --port=80
```
@@solution
Class mặc định được đánh dấu bằng annotation trên IngressClass. Làm bước này trước, vì admission controller chỉ điền class cho Ingress được tạo sau đó.

```bash
kubectl annotate ingressclass nginx ingressclass.kubernetes.io/is-default-class=true --overwrite
kubectl -n wiki-05 create ingress wiki --rule="wiki.example.com/*=wiki:80"
```
@@check
```bash
kubectl get ingressclass nginx -o yaml | grep is-default-class                      # "true"
kubectl -n wiki-05 get ingress wiki -o jsonpath='{.spec.ingressClassName}{"\n"}'    # nginx
kubectl -n wiki-05 describe ingress wiki                                            # path / tới wiki:80
```
@@traps
- Tạo Ingress trước rồi mới đặt class mặc định thì Ingress cũ không được điền `ingressClassName`; phải xoá và tạo lại.
- Có từ hai IngressClass được đánh dấu mặc định thì Ingress mới không khai báo class có thể nhận nhầm class không mong muốn; chỉ giữ một.

@@@ cka-nw-ingress-03
comp: nw-ingress
level: 2
minutes: 6
title: Bật HTTPS cho một ứng dụng nội bộ bằng Ingress
context: namespace `hr-web`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: TLS Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckabook-18
@@task
Trong namespace `hr-web` đã có Service `payslip` (cổng 8080). Chứng chỉ và khoá nằm ở `/opt/course/3/tls.crt` và `/opt/course/3/tls.key`.

1. Tạo Secret kiểu TLS tên `payslip-tls` từ hai tệp đó.
2. Tạo Ingress `payslip` (IngressClass `nginx`) phục vụ host `payslip.example.com` qua HTTPS bằng Secret trên, mọi đường dẫn (`Prefix`, `/`) tới Service `payslip` cổng 8080.
@@setup
Cluster cần có sẵn một Ingress controller với IngressClass `nginx`.

```bash
kubectl create namespace hr-web
kubectl -n hr-web create deployment payslip --image=busybox:1.36 -- sh -c 'mkdir -p /www; echo payslip > /www/index.html; httpd -f -p 8080 -h /www'
kubectl -n hr-web expose deployment payslip --port=8080
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
openssl req -x509 -nodes -newkey rsa:2048 -days 30 -keyout /opt/course/3/tls.key -out /opt/course/3/tls.crt -subj "/CN=payslip.example.com" -addext "subjectAltName=DNS:payslip.example.com"
```
@@solution
Cả hai tài nguyên tạo được bằng lệnh. Trong `--rule`, phần `,tls=<secret>` thêm khối `spec.tls` cho host của rule.

```bash
kubectl -n hr-web create secret tls payslip-tls \
  --cert=/opt/course/3/tls.crt --key=/opt/course/3/tls.key
kubectl -n hr-web create ingress payslip --class=nginx \
  --rule="payslip.example.com/*=payslip:8080,tls=payslip-tls"
kubectl -n hr-web get ingress payslip -o yaml
```
@@check
```bash
kubectl -n hr-web get secret payslip-tls -o jsonpath='{.type}{"\n"}'   # kubernetes.io/tls
kubectl -n hr-web get ingress payslip -o jsonpath='{.spec.tls[0].hosts[0]} {.spec.tls[0].secretName}{"\n"}'   # payslip.example.com payslip-tls
INGRESS_IP=127.0.0.1   # thay bằng IP của ingress controller
curl -sk --resolve payslip.example.com:443:$INGRESS_IP https://payslip.example.com/   # payslip
```
@@traps
- Dùng `kubectl create secret generic` cho ra Secret kiểu `Opaque` với tên khoá là tên tệp, không đúng kiểu TLS mà đề yêu cầu.
- Host trong `spec.tls[].hosts` phải trùng host trong `rules`, nếu lệch thì controller trả chứng chỉ mặc định của nó.

@@@ cka-nw-ingress-04
comp: nw-ingress
level: 2
minutes: 7
title: Một Ingress phục vụ nhiều đường dẫn kèm backend mặc định
context: namespace `media-09`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckabook-18
@@task
Namespace `media-09` có ba Service cổng 80: `video`, `images` và `fallback`.

Tạo Ingress `media` (IngressClass `nginx`) cho host `media.example.com`:

1. Đường dẫn bắt đầu bằng `/video` tới `video`.
2. Chỉ đúng đường dẫn `/logo` (không gồm đường dẫn con) tới `images`.
3. Request không khớp rule nào đi tới `fallback` qua backend mặc định của chính Ingress này.
@@setup
Cluster cần có sẵn một Ingress controller với IngressClass `nginx`.

```bash
kubectl create namespace media-09
for s in video images fallback; do
  kubectl -n media-09 create deployment $s --image=busybox:1.36 -- sh -c "mkdir -p /www; echo $s > /www/video; echo $s > /www/logo; echo $s > /www/index.html; httpd -f -p 8080 -h /www"
  kubectl -n media-09 expose deployment $s --port=80 --target-port=8080
done
```
@@solution
Lệnh imperative nhận nhiều `--rule` cùng host và có `--default-backend`. Đường dẫn có `*` là `Prefix`, không có là `Exact`.

```bash
kubectl -n media-09 create ingress media --class=nginx \
  --default-backend=fallback:80 \
  --rule="media.example.com/video*=video:80" \
  --rule="media.example.com/logo=images:80"
kubectl -n media-09 describe ingress media
```
@@check
```bash
kubectl -n media-09 get ingress media -o yaml   # defaultBackend là fallback:80; /video Prefix; /logo Exact
INGRESS=127.0.0.1   # thay bằng địa chỉ (và cổng) của ingress controller
curl -s -H 'Host: media.example.com' "http://$INGRESS/video"   # video
curl -s -H 'Host: media.example.com' "http://$INGRESS/logo"    # images
curl -s -H 'Host: media.example.com' "http://$INGRESS/"        # fallback
```
@@traps
- Tạo thêm một rule `/` kiểu `Prefix` tới `fallback` không phải là backend mặc định; đề hỏi trường `spec.defaultBackend`.
- Ghi `/logo*` biến đường dẫn thành `Prefix`, khiến `/logo/large` cũng tới `images`.

@@@ cka-nw-ingress-05
comp: nw-ingress
level: 2
minutes: 8
title: Ứng dụng đặt hàng không truy cập được qua Ingress
context: namespace `order-13`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckabook-18, ckabook-21
@@task
Trong namespace `order-13`, Ingress `orders` phải đưa request `http://orders.example.com/` tới ứng dụng của Deployment `orders-api`, nhưng hiện không truy cập được.

Sửa lỗi để truy cập được. Cluster dùng IngressClass `nginx`. Không đổi tên, cổng của Service `orders-api` và không sửa Deployment.
@@setup
Cluster cần có sẵn một Ingress controller với IngressClass `nginx`.

```bash
kubectl create namespace order-13
kubectl -n order-13 create deployment orders-api --image=busybox:1.36 -- sh -c 'mkdir -p /www; echo orders > /www/index.html; httpd -f -p 8080 -h /www'
kubectl -n order-13 expose deployment orders-api --port=80 --target-port=8080
kubectl -n order-13 create ingress orders --class=ngnix --rule="orders.example.com/*=orders-svc:8080"
```
@@solution
Đi từ Ingress xuống Service: `describe` cho thấy backend có tìm được endpoint không, rồi đối chiếu class với danh sách IngressClass.

```bash
kubectl -n order-13 describe ingress orders
kubectl get ingressclass
kubectl -n order-13 get service,endpointslices
```

Có ba lỗi: class gõ sai (`ngnix`), tên Service sai (`orders-svc`) và cổng backend 8080 trong khi Service mở cổng 80. Sửa tại chỗ.

```bash
kubectl -n order-13 edit ingress orders
```

Phần `spec` sau khi sửa:

```yaml
spec:
  ingressClassName: nginx
  rules:
  - host: orders.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: orders-api
            port:
              number: 80
```
@@check
```bash
kubectl -n order-13 describe ingress orders   # backend orders-api:80 kèm IP:8080 của Pod
INGRESS=127.0.0.1   # thay bằng địa chỉ (và cổng) của ingress controller
curl -s -H 'Host: orders.example.com' "http://$INGRESS/"   # orders
```
@@traps
- Sửa tên Service xong là dừng: cổng backend 8080 vẫn sai vì Ingress trỏ tới cổng của Service, không phải `targetPort`.
- Sai `ingressClassName` không sinh lỗi khi apply; chỉ có thể phát hiện bằng cách so với `kubectl get ingressclass`.

@@@ cka-nw-ingress-06
comp: nw-ingress
level: 3
minutes: 9
title: Ingress nhiều host, có host đại diện và TLS cho một host
context: namespace `saas-30`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
refs: ckabook-18
@@task
Namespace `saas-30` có Deployment `console` và `tenant` (đều lắng nghe cổng 8080) nhưng chưa có Service. Secret TLS `console-tls` đã có sẵn.

1. Tạo Service ClusterIP `console` và `tenant`, cổng 80, chuyển tới cổng 8080 của Pod tương ứng.
2. Tạo Ingress `saas` (IngressClass `nginx`): host `console.saas.example.com` tới Service `console`, dùng HTTPS với Secret `console-tls`; mọi host con một cấp khác của `apps.saas.example.com` tới Service `tenant`. Cả hai dùng đường dẫn `/` kiểu `Prefix`.
3. Ghi tên controller của IngressClass `nginx` (trường `spec.controller`) vào tệp `/opt/course/6/controller.txt`.
@@setup
Cluster cần có sẵn một Ingress controller với IngressClass `nginx`.

```bash
kubectl create namespace saas-30
for s in console tenant; do
  kubectl -n saas-30 create deployment $s --image=busybox:1.36 -- sh -c "mkdir -p /www; echo $s > /www/index.html; httpd -f -p 8080 -h /www"
done
openssl req -x509 -nodes -newkey rsa:2048 -days 30 -keyout console.key -out console.crt -subj "/CN=console.saas.example.com" -addext "subjectAltName=DNS:console.saas.example.com"
kubectl -n saas-30 create secret tls console-tls --cert=console.crt --key=console.key
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
Tạo Service bằng `expose`, rồi tạo Ingress bằng lệnh. Host đại diện viết là `*.apps.saas.example.com`; đặt cả chuỗi trong dấu nháy để shell không mở rộng dấu `*`.

```bash
kubectl -n saas-30 expose deployment console --port=80 --target-port=8080
kubectl -n saas-30 expose deployment tenant --port=80 --target-port=8080
kubectl -n saas-30 create ingress saas --class=nginx \
  --rule="console.saas.example.com/*=console:80,tls=console-tls" \
  --rule="*.apps.saas.example.com/*=tenant:80"
kubectl get ingressclass nginx -o jsonpath='{.spec.controller}' > /opt/course/6/controller.txt
kubectl -n saas-30 get ingress saas -o yaml
```
@@check
```bash
kubectl -n saas-30 get ingress saas -o yaml        # hai rule; spec.tls chỉ có console.saas.example.com
INGRESS_IP=127.0.0.1   # thay bằng IP của ingress controller
curl -sk --resolve console.saas.example.com:443:$INGRESS_IP https://console.saas.example.com/   # console
curl -s -H 'Host: acme.apps.saas.example.com' "http://$INGRESS_IP/"                              # tenant
cat /opt/course/6/controller.txt                   # trùng với cột CONTROLLER của kubectl get ingressclass
```
@@traps
- `*.apps.saas.example.com` chỉ khớp đúng một nhãn: `a.b.apps.saas.example.com` và `apps.saas.example.com` không khớp.
- Gắn `tls=console-tls` vào cả rule đại diện khiến host đó dùng chứng chỉ không khớp tên.
