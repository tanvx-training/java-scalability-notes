@@@ cks-sc-sbom-01
comp: sc-sbom
level: 1
minutes: 4
title: Xuất SBOM dạng SPDX JSON cho image của một Deployment đang chạy
context: namespace `shop-front`, máy có sẵn `trivy`
docs: Trivy Documentation | https://trivy.dev/latest/docs/
refs: cks-cheat-sheet, cks-study-guide
@@task
Đội tuân thủ cần danh sách thành phần phần mềm của dịch vụ thanh toán.

1. Xác định image đang được Deployment `checkout` trong namespace `shop-front` sử dụng.
2. Dùng `trivy` tạo SBOM định dạng SPDX JSON cho đúng image đó và lưu vào `/opt/course/21/checkout.spdx.json`.
3. Ghi tên image (kèm tag) vào `/opt/course/21/image.txt`.
@@setup
```bash
kubectl create namespace shop-front
kubectl -n shop-front create deployment checkout --image=nginx:1.27-alpine
sudo mkdir -p /opt/course/21 && sudo chown "$USER" /opt/course/21
```
@@solution
Lấy image từ spec của Deployment thay vì đoán, ghi ra tệp rồi dùng lại chính giá trị đó cho `trivy`.

```bash
kubectl -n shop-front get deployment checkout \
  -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}' > /opt/course/21/image.txt
trivy image --format spdx-json \
  --output /opt/course/21/checkout.spdx.json "$(cat /opt/course/21/image.txt)"
```
@@check
```bash
cat /opt/course/21/image.txt                                       # nginx:1.27-alpine
jq -r '.spdxVersion' /opt/course/21/checkout.spdx.json             # bắt đầu bằng SPDX-
jq -r '.packages[].name' /opt/course/21/checkout.spdx.json | grep -x libcurl   # libcurl
```
@@traps
- `--format spdx` cho ra dạng tag-value, không phải JSON; đề yêu cầu SPDX JSON thì phải ghi `spdx-json`.
- Thiếu `--output` (hoặc chuyển hướng) thì SBOM chỉ in ra màn hình và không có tệp để chấm.

@@@ cks-sc-sbom-02
comp: sc-sbom
level: 1
minutes: 4
title: Quét lỗ hổng từ một tệp SBOM có sẵn
context: máy có sẵn `trivy`, thư mục `/opt/course/22`
docs: Trivy Documentation | https://trivy.dev/latest/docs/
refs: cks-cheat-sheet
@@task
Nhà cung cấp gửi cho bạn SBOM của một ứng dụng cũ tại `/opt/course/22/legacy.cdx.json`. Bạn không được kéo lại image.

Dựa trên tệp SBOM này, quét lỗ hổng và chỉ giữ các lỗ hổng mức `CRITICAL`. Lưu báo cáo định dạng JSON vào `/opt/course/22/critical.json`.
@@setup
```bash
sudo mkdir -p /opt/course/22 && sudo chown "$USER" /opt/course/22
trivy image --format cyclonedx --output /opt/course/22/legacy.cdx.json nginx:1.14
```
@@solution
`trivy sbom` đọc danh sách thành phần trong tệp và đối chiếu với cơ sở dữ liệu lỗ hổng, nên không cần image.

```bash
trivy sbom --severity CRITICAL --format json \
  --output /opt/course/22/critical.json /opt/course/22/legacy.cdx.json
```
@@check
```bash
jq -r '[.Results[]?.Vulnerabilities[]?.Severity] | unique | .[]' /opt/course/22/critical.json   # chỉ in CRITICAL
jq '[.Results[]?.Vulnerabilities[]?] | length' /opt/course/22/critical.json                     # lớn hơn 0
```
@@traps
- Dùng `trivy image` cho tệp SBOM là sai lệnh con; tệp SBOM phải đưa vào `trivy sbom`.
- SBOM chỉ là danh sách thành phần: nộp nguyên tệp SBOM mà không quét thì không có thông tin lỗ hổng nào.
- Quên `--severity CRITICAL` thì báo cáo lẫn mọi mức và không đúng yêu cầu.

@@@ cks-sc-sbom-03
comp: sc-sbom
level: 2
minutes: 5
title: Tạo SBOM SPDX bằng công cụ bom và xem cấu trúc tài liệu
context: máy có sẵn `bom`, thư mục `/opt/course/23`
docs: kubernetes-sigs/bom | https://github.com/kubernetes-sigs/bom
refs: cks-study-guide
@@task
Quy trình phát hành của công ty yêu cầu SBOM được tạo bằng công cụ `bom` của Kubernetes SIG Release, không dùng công cụ khác.

1. Tạo SBOM định dạng SPDX tag-value (mặc định của `bom`) cho image `nginx:1.27`, lưu vào `/opt/course/23/web.spdx`.
2. Lưu phần trình bày dạng cây (outline) của tài liệu vừa tạo vào `/opt/course/23/outline.txt`.
@@setup
```bash
sudo mkdir -p /opt/course/23 && sudo chown "$USER" /opt/course/23
```
@@solution
`bom generate` tạo tài liệu SPDX từ image; `bom document outline` đọc tệp đó và in cây thành phần. Nếu quên cờ, `bom generate --help` liệt kê đủ.

```bash
bom generate --image nginx:1.27 --output /opt/course/23/web.spdx
bom document outline /opt/course/23/web.spdx > /opt/course/23/outline.txt
```
@@check
```bash
head -n 3 /opt/course/23/web.spdx                 # có dòng SPDXVersion:
grep -c '^PackageName:' /opt/course/23/web.spdx   # ít nhất 1
test -s /opt/course/23/outline.txt && echo ok     # ok
```
@@traps
- `bom generate` cần cờ `--image` cho image; đưa nhầm vào cờ dành cho tệp hay thư mục thì SBOM mô tả sai đối tượng hoặc lệnh báo lỗi.
- Đề yêu cầu công cụ `bom`: tệp sinh bằng `trivy` có nội dung khác và có thể bị chấm sai.

@@@ cks-sc-sbom-04
comp: sc-sbom
level: 2
minutes: 6
title: Tra một thư viện trong nhiều tệp SBOM
context: thư mục `/opt/course/24/sboms`, máy có sẵn `jq`
docs: Trivy Documentation | https://trivy.dev/latest/docs/
refs: cks-cheat-sheet
@@task
Một cảnh báo bảo mật nhắc tới package `libcurl`. Trong `/opt/course/24/sboms/` có ba SBOM CycloneDX: `app-a.json`, `app-b.json`, `app-c.json`.

1. Tìm SBOM nào chứa package có tên đúng là `libcurl`.
2. Ghi vào `/opt/course/24/finding.txt` đúng một dòng gồm ba trường cách nhau bởi dấu cách: tên tệp SBOM, tên image ghi trong SBOM, phiên bản `libcurl`.
@@setup
```bash
sudo mkdir -p /opt/course/24/sboms && sudo chown -R "$USER" /opt/course/24
trivy image --format cyclonedx --output /opt/course/24/sboms/app-a.json alpine:3.20
trivy image --format cyclonedx --output /opt/course/24/sboms/app-b.json nginx:1.27-alpine
trivy image --format cyclonedx --output /opt/course/24/sboms/app-c.json busybox:1.36
```
@@solution
Trong CycloneDX, thành phần nằm ở `components[]` (`name`, `version`), còn đối tượng được mô tả nằm ở `metadata.component.name`. Một vòng lặp `jq` trả lời cả ba câu hỏi cùng lúc.

```bash
cd /opt/course/24/sboms
for f in *.json; do
  jq -r --arg f "$f" '.metadata.component.name as $img
    | .components[]? | select(.name=="libcurl")
    | "\($f) \($img) \(.version)"' "$f"
done > /opt/course/24/finding.txt
cat /opt/course/24/finding.txt
```
@@check
```bash
wc -l < /opt/course/24/finding.txt      # 1
cat /opt/course/24/finding.txt          # app-b.json nginx:1.27-alpine <phiên bản libcurl>
```
@@traps
- `grep curl` khớp cả package `curl` lẫn chuỗi nằm trong mô tả hay PURL; đề hỏi đúng tên `libcurl` nên lọc theo trường `name`.
- Trường `version` ở gốc tài liệu CycloneDX là số hiệu của chính SBOM, không phải phiên bản package.

@@@ cks-sc-sbom-05
comp: sc-sbom
level: 2
minutes: 7
title: Bổ sung bước SBOM và chặn lỗ hổng vào script CI
context: tệp `/opt/course/25/scan.sh`, máy có sẵn `trivy`
docs: Trivy Documentation | https://trivy.dev/latest/docs/
refs: cks-study-guide, cks-cheat-sheet
@@task
Pipeline CI gọi `/opt/course/25/scan.sh <image>` trước khi đẩy image lên artifact repository. Script hiện cho mọi image đi qua.

Sửa script sao cho:

1. Tạo SBOM CycloneDX của image được truyền vào và lưu tại `/opt/course/25/sbom.cdx.json`.
2. Quét lỗ hổng từ chính tệp SBOM đó (không quét lại image).
3. Thoát với mã `1` nếu có lỗ hổng `CRITICAL`, mã `0` nếu không có.

Thử với `nginx:1.14` (phải bị chặn) và `registry.k8s.io/pause:3.10` (phải qua).
@@setup
```bash
sudo mkdir -p /opt/course/25 && sudo chown "$USER" /opt/course/25
cat > /opt/course/25/scan.sh <<'EOF'
#!/bin/sh
IMAGE="$1"
trivy image --severity CRITICAL "$IMAGE" || true
EOF
chmod +x /opt/course/25/scan.sh
```
@@solution
Mặc định `trivy` thoát mã `0` kể cả khi tìm thấy lỗ hổng, và `|| true` còn nuốt luôn mọi lỗi. Tách thành hai bước, dùng `--exit-code 1` ở bước quét, và `set -e` để lỗi tạo SBOM cũng làm pipeline dừng.

```bash
cat > /opt/course/25/scan.sh <<'EOF'
#!/bin/sh
set -e
IMAGE="$1"
trivy image --format cyclonedx --output /opt/course/25/sbom.cdx.json "$IMAGE"
trivy sbom --severity CRITICAL --exit-code 1 /opt/course/25/sbom.cdx.json
EOF
```
@@check
```bash
/opt/course/25/scan.sh nginx:1.14; echo $?                  # 1
/opt/course/25/scan.sh registry.k8s.io/pause:3.10; echo $?  # 0
jq -r '.bomFormat' /opt/course/25/sbom.cdx.json             # CycloneDX
```
@@traps
- Không có `--exit-code 1` thì `trivy` trả `0` dù có lỗ hổng `CRITICAL`, pipeline vẫn đẩy image đi.
- Để `|| true` hoặc thêm lệnh sau bước quét làm mã thoát của script không còn là mã của `trivy sbom`.

@@@ cks-sc-sbom-06
comp: sc-sbom
level: 3
minutes: 11
title: Kiểm kê SBOM của cả namespace và cô lập workload bị ảnh hưởng
context: namespace `logistics`, máy có sẵn `trivy` và `jq`
docs: Trivy Documentation | https://trivy.dev/latest/docs/
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: cks-study-guide, cks-cheat-sheet
@@task
Một cảnh báo yêu cầu rà mọi workload có chứa package `apk-tools` trong namespace `logistics`.

1. Tạo SBOM CycloneDX cho mỗi image mà các Deployment trong namespace đang dùng (tính cả initContainer), lưu trong `/opt/course/26/sboms/`.
2. Ghi tên các Deployment có ít nhất một image chứa `apk-tools` vào `/opt/course/26/affected.txt`, mỗi tên một dòng.
3. Scale các Deployment đó về `0`. Không đổi Deployment khác.
@@setup
```bash
kubectl create namespace logistics
kubectl -n logistics create deployment router --image=nginx:1.27-alpine
kubectl -n logistics create deployment cache --image=redis:7
kubectl -n logistics create deployment batch --image=alpine:3.20 -- sleep 86400
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: portal
  namespace: logistics
spec:
  replicas: 1
  selector:
    matchLabels:
      app: portal
  template:
    metadata:
      labels:
        app: portal
    spec:
      initContainers:
      - name: prepare
        image: alpine:3.20
        command: ["true"]
      containers:
      - name: web
        image: httpd:2.4
EOF
sudo mkdir -p /opt/course/26/sboms && sudo chown -R "$USER" /opt/course/26
```
@@solution
Lập bảng "Deployment - image" trước, gồm cả `initContainers`, để mỗi image chỉ quét một lần và không sót.

```bash
kubectl -n logistics get deployments -o json | jq -r '.items[]
  | .metadata.name as $d
  | (.spec.template.spec.initContainers[]?, .spec.template.spec.containers[])
  | "\($d) \(.image)"' > /opt/course/26/map.txt
cat /opt/course/26/map.txt
```

Tạo SBOM cho từng image khác nhau, đổi `/` và `:` thành `_` để làm tên tệp.

```bash
for img in $(awk '{print $2}' /opt/course/26/map.txt | sort -u); do
  trivy image --format cyclonedx \
    --output "/opt/course/26/sboms/$(echo "$img" | tr '/:' '__').json" "$img"
done
```

Đối chiếu lại: Deployment nào dùng image có `apk-tools` thì ghi tên, rồi scale về 0.

```bash
while read -r d img; do
  f="/opt/course/26/sboms/$(echo "$img" | tr '/:' '__').json"
  if jq -e 'any(.components[]?; .name=="apk-tools")' "$f" >/dev/null; then echo "$d"; fi
done < /opt/course/26/map.txt | sort -u > /opt/course/26/affected.txt

for d in $(cat /opt/course/26/affected.txt); do
  kubectl -n logistics scale deployment "$d" --replicas=0
done
```
@@check
```bash
cat /opt/course/26/affected.txt            # batch, portal, router
kubectl -n logistics get deployments       # batch, portal, router: 0/0; cache: 1/1
ls /opt/course/26/sboms                    # 4 tệp: nginx, redis, alpine, httpd
```
@@traps
- Chỉ xem `containers` sẽ bỏ sót `portal`: image chính của nó không có `apk-tools` nhưng initContainer thì có.
- Suy ra theo tag (chỉ tìm chữ `alpine` trong tên image) không phải là kiểm kê: image nền có thể là Alpine mà tag không ghi.
