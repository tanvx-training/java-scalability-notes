@@@ cks-cs-ingress-tls-01
comp: cs-ingress-tls
level: 1
minutes: 4
title: Bật TLS cho một Ingress đang phục vụ HTTP
context: namespace `shop-tls`
docs: Ingress TLS | https://kubernetes.io/docs/concepts/services-networking/ingress/#tls
refs: cks-study-guide, ckadbook-22
@@task
Ingress `storefront` trong namespace `shop-tls` đang phục vụ host `shop.example.com` bằng HTTP. Chứng chỉ và khoá đã có sẵn tại `/opt/course/4/tls.crt` và `/opt/course/4/tls.key`.

1. Tạo Secret kiểu TLS tên `storefront-tls` trong `shop-tls` từ hai tệp đó.
2. Cấu hình Ingress `storefront` dùng Secret này cho host `shop.example.com`, giữ nguyên rule định tuyến.
@@setup
Cần cluster có Ingress controller với IngressClass `nginx` (ví dụ ingress-nginx).

```bash
kubectl create namespace shop-tls
kubectl -n shop-tls create deployment storefront --image=nginx:1.27
kubectl -n shop-tls expose deployment storefront --port=80
kubectl -n shop-tls create ingress storefront --class=nginx --rule="shop.example.com/*=storefront:80"
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
openssl req -x509 -nodes -newkey rsa:2048 -days 365 -keyout /opt/course/4/tls.key -out /opt/course/4/tls.crt \
  -subj "/CN=shop.example.com" -addext "subjectAltName=DNS:shop.example.com"
```
@@solution
Secret tạo bằng một lệnh. Với Ingress đã có, thêm khối `tls` bằng `kubectl edit`.

```bash
kubectl -n shop-tls create secret tls storefront-tls \
  --cert=/opt/course/4/tls.crt --key=/opt/course/4/tls.key
kubectl -n shop-tls edit ingress storefront
```

Thêm vào dưới `spec`, ngang hàng với `rules`:

```yaml
tls:
- hosts:
  - shop.example.com
  secretName: storefront-tls
```
@@check
```bash
kubectl -n shop-tls get secret storefront-tls -o jsonpath='{.type}'   # kubernetes.io/tls
kubectl -n shop-tls describe ingress storefront   # TLS: storefront-tls terminates shop.example.com
```

Kiểm chứng chỉ thật sự được phục vụ, với ingress-nginx cài trong namespace `ingress-nginx`:

```bash
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8443:443 >/dev/null &
sleep 2
curl -sS --cacert /opt/course/4/tls.crt --resolve shop.example.com:8443:127.0.0.1 -o /dev/null -w '%{http_code}\n' https://shop.example.com:8443/   # 200
kill %1
```
@@traps
- Tạo Secret bằng `create secret generic` cho ra kiểu `Opaque` với tên khoá là tên tệp, không phải Secret TLS mà đề yêu cầu.
- Tạo Secret ở namespace khác với Ingress: Ingress chỉ đọc Secret cùng namespace và controller sẽ trả chứng chỉ mặc định.

@@@ cks-cs-ingress-tls-02
comp: cs-ingress-tls
level: 2
minutes: 8
title: Tự ký chứng chỉ cho hai host rồi mở Ingress HTTPS
context: namespace `partner-api`
docs: Ingress TLS | https://kubernetes.io/docs/concepts/services-networking/ingress/#tls
docs: TLS Secrets | https://kubernetes.io/docs/concepts/configuration/secret/#tls-secrets
refs: cks-study-guide, ckadbook-22
@@task
Namespace `partner-api` có hai Service `orders` và `invoices`, đều ở cổng 80.

1. Tạo một chứng chỉ tự ký RSA 2048 bit, hạn 90 ngày, hợp lệ cho cả `orders.partner.example.com` và `invoices.partner.example.com` (khai trong Subject Alternative Name). Lưu chứng chỉ vào `/opt/course/5/partner.crt`, khoá vào `/opt/course/5/partner.key`.
2. Tạo Secret TLS `partner-tls` từ hai tệp này.
3. Tạo Ingress `partner` dùng IngressClass `nginx`, TLS bằng `partner-tls` cho cả hai host; host `orders...` chuyển mọi đường dẫn tới Service `orders`, host `invoices...` tới Service `invoices`.
@@setup
Cần Ingress controller với IngressClass `nginx`.

```bash
kubectl create namespace partner-api
for app in orders invoices; do
  kubectl -n partner-api create deployment "$app" --image=nginx:1.27
  kubectl -n partner-api expose deployment "$app" --port=80
done
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
`openssl req -x509` tạo khoá và chứng chỉ trong một lệnh; `-addext` khai hai tên trong SAN, vì client hiện nay đối chiếu tên theo SAN.

```bash
openssl req -x509 -nodes -newkey rsa:2048 -days 90 \
  -keyout /opt/course/5/partner.key -out /opt/course/5/partner.crt \
  -subj "/CN=orders.partner.example.com" \
  -addext "subjectAltName=DNS:orders.partner.example.com,DNS:invoices.partner.example.com"
kubectl -n partner-api create secret tls partner-tls \
  --cert=/opt/course/5/partner.crt --key=/opt/course/5/partner.key
```

`kubectl create ingress` làm được cả hai rule; hậu tố `tls=` gắn host của rule vào Secret, còn `/*` cho `pathType: Prefix`.

```bash
kubectl -n partner-api create ingress partner --class=nginx \
  --rule="orders.partner.example.com/*=orders:80,tls=partner-tls" \
  --rule="invoices.partner.example.com/*=invoices:80,tls=partner-tls"
```
@@check
```bash
openssl x509 -in /opt/course/5/partner.crt -noout -text | grep -A1 'Subject Alternative Name'   # có đủ hai tên DNS
kubectl -n partner-api describe ingress partner   # partner-tls terminates hai host, mỗi host đúng Service
kubectl -n partner-api get ingress partner -o jsonpath='{.spec.tls[*].hosts}'   # có cả orders... và invoices...
```
@@traps
- Chỉ đặt CN mà không có SAN, hoặc chỉ liệt kê một tên: host còn lại bị client báo chứng chỉ không khớp tên.
- Viết rule `host/=svc:80` không có dấu `*` cho `pathType: Exact`, nên chỉ đúng đường dẫn `/` được chuyển tiếp.

@@@ cks-cs-ingress-tls-03
comp: cs-ingress-tls
level: 2
minutes: 7
title: Ingress HTTPS đang trả về sai chứng chỉ
context: namespace `portal-09`, `cert-store`
docs: Ingress TLS | https://kubernetes.io/docs/concepts/services-networking/ingress/#tls
docs: TLS Secrets | https://kubernetes.io/docs/concepts/configuration/secret/#tls-secrets
refs: cks-study-guide, ckadbook-22
@@task
Truy cập `https://portal.example.com` qua Ingress `portal` (namespace `portal-09`) nhận được chứng chỉ mặc định của Ingress controller. Chứng chỉ đúng đang nằm trong Secret `portal-tls` ở namespace `cert-store`.

Sửa để Ingress `portal` phục vụ đúng chứng chỉ đó cho host `portal.example.com`. Tên Secret mà Ingress dùng vẫn là `portal-tls`. Không xoá Secret gốc trong `cert-store`.
@@setup
Cần Ingress controller với IngressClass `nginx`.

```bash
kubectl create namespace portal-09
kubectl create namespace cert-store
kubectl -n portal-09 create deployment portal --image=nginx:1.27
kubectl -n portal-09 expose deployment portal --port=80
d=$(mktemp -d)
openssl req -x509 -nodes -newkey rsa:2048 -days 365 -keyout "$d/tls.key" -out "$d/tls.crt" \
  -subj "/CN=portal.example.com" -addext "subjectAltName=DNS:portal.example.com"
kubectl -n cert-store create secret tls portal-tls --cert="$d/tls.crt" --key="$d/tls.key"
rm -rf "$d"
kubectl -n portal-09 create ingress portal --class=nginx --rule="portal.example.com/*=portal:80"
kubectl -n portal-09 patch ingress portal --type=merge \
  -p '{"spec":{"tls":[{"hosts":["portals.example.com"],"secretName":"portal-tls"}]}}'
```
@@solution
Xem Ingress trỏ tới Secret nào, host TLS là gì, và Secret đó có trong cùng namespace không.

```bash
kubectl -n portal-09 get ingress portal -o yaml
kubectl -n portal-09 get secret portal-tls   # NotFound
```

Có hai lỗi: Secret không nằm cùng namespace với Ingress, và host trong `tls` bị gõ sai. Ingress không tham chiếu được Secret khác namespace, nên tạo lại Secret từ dữ liệu gốc.

```bash
d=$(mktemp -d)
kubectl -n cert-store get secret portal-tls -o jsonpath='{.data.tls\.crt}' | base64 -d > "$d/tls.crt"
kubectl -n cert-store get secret portal-tls -o jsonpath='{.data.tls\.key}' | base64 -d > "$d/tls.key"
kubectl -n portal-09 create secret tls portal-tls --cert="$d/tls.crt" --key="$d/tls.key"
rm -rf "$d"
kubectl -n portal-09 edit ingress portal
```

Sửa host trong khối `tls` cho trùng với host của rule:

```yaml
tls:
- hosts:
  - portal.example.com
  secretName: portal-tls
```
@@check
```bash
kubectl -n portal-09 describe ingress portal   # portal-tls terminates portal.example.com
kubectl -n cert-store get secret portal-tls    # vẫn còn
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8443:443 >/dev/null &
sleep 2
openssl s_client -connect 127.0.0.1:8443 -servername portal.example.com </dev/null 2>/dev/null | openssl x509 -noout -subject   # CN = portal.example.com
kill %1
```
@@traps
- Ghi `secretName: cert-store/portal-tls` không có tác dụng: trường này chỉ nhận tên Secret trong namespace của Ingress.
- Quên `base64 -d` khi trích dữ liệu khiến `create secret tls` báo không đọc được PEM.

@@@ cks-cs-ingress-tls-04
comp: cs-ingress-tls
level: 3
minutes: 12
title: Cấp chứng chỉ từ CA nội bộ và buộc người dùng đi qua HTTPS
context: namespace `hr-portal`
docs: Ingress TLS | https://kubernetes.io/docs/concepts/services-networking/ingress/#tls
docs: TLS Secrets | https://kubernetes.io/docs/concepts/configuration/secret/#tls-secrets
refs: cks-study-guide, cks-cheat-sheet
@@task
Ứng dụng nhân sự (Service `people`, cổng 80, namespace `hr-portal`) phải chỉ được dùng qua HTTPS. CA nội bộ có sẵn tại `/opt/course/6/ca.crt` và `/opt/course/6/ca.key`.

1. Tạo khoá RSA 2048 bit `/opt/course/6/people.key` và chứng chỉ `/opt/course/6/people.crt` do CA này ký, hạn 180 ngày, SAN là `DNS:people.hr.internal`.
2. Tạo Secret TLS `people-tls` từ cặp đó.
3. Tạo Ingress `people` (IngressClass `nginx`) cho host `people.hr.internal`, mọi đường dẫn tới Service `people`, dùng TLS với `people-tls`.
4. Khai trên Ingress (controller là ingress-nginx) để request HTTP luôn được chuyển hướng sang HTTPS.
@@setup
Cần cluster có ingress-nginx với IngressClass `nginx`.

```bash
kubectl create namespace hr-portal
kubectl -n hr-portal create deployment people --image=nginx:1.27
kubectl -n hr-portal expose deployment people --port=80
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
openssl req -x509 -nodes -newkey rsa:2048 -days 365 -subj "/CN=HR Internal CA" \
  -keyout /opt/course/6/ca.key -out /opt/course/6/ca.crt
```
@@solution
Tạo khoá cùng CSR, rồi ký bằng CA. `openssl x509 -req` không tự đưa SAN vào chứng chỉ theo mặc định, nên khai SAN trong tệp mở rộng và truyền bằng `-extfile`.

```bash
cd /opt/course/6
openssl req -nodes -newkey rsa:2048 -keyout people.key -out people.csr -subj "/CN=people.hr.internal"
echo "subjectAltName=DNS:people.hr.internal" > san.ext
openssl x509 -req -in people.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -out people.crt -days 180 -extfile san.ext
kubectl -n hr-portal create secret tls people-tls --cert=people.crt --key=people.key
```

Tạo Ingress kèm TLS và annotation chuyển hướng ngay trong một lệnh.

```bash
kubectl -n hr-portal create ingress people --class=nginx \
  --rule="people.hr.internal/*=people:80,tls=people-tls" \
  --annotation nginx.ingress.kubernetes.io/ssl-redirect=true
```
@@check
```bash
openssl verify -CAfile /opt/course/6/ca.crt /opt/course/6/people.crt   # OK
openssl x509 -in /opt/course/6/people.crt -noout -text | grep -A1 'Subject Alternative Name'   # DNS:people.hr.internal
kubectl -n hr-portal describe ingress people   # people-tls terminates people.hr.internal, có annotation ssl-redirect
kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8080:80 >/dev/null &
sleep 2
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: people.hr.internal' http://127.0.0.1:8080/   # 308
kill %1
```
@@traps
- Ký bằng `openssl x509 -req` mà không có `-extfile` cho ra chứng chỉ không có SAN, client sẽ từ chối vì không khớp tên.
- Đưa `ca.key` vào Secret thay cho `people.key` vừa làm lộ khoá CA vừa lỗi vì khoá không khớp chứng chỉ.
