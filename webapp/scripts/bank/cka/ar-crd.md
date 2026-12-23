@@@ cka-ar-crd-01
comp: ar-crd
level: 1
minutes: 4
title: Liệt kê CRD của cert-manager và tra cứu một trường
context: toàn cluster, cert-manager đã cài
docs: Custom Resources | https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
refs: ckabook-07
@@task
cert-manager đã được cài trong cluster.

1. Ghi danh sách mọi CRD có API group kết thúc bằng `cert-manager.io` vào tệp `/opt/course/31/crds.txt`.
2. Ghi tài liệu của trường `spec.subject` thuộc tài nguyên `Certificate` vào tệp `/opt/course/31/subject.txt`, lấy bằng `kubectl`.
@@setup
```bash
sudo mkdir -p /opt/course/31 && sudo chown "$USER" /opt/course/31
helm repo add jetstack https://charts.jetstack.io
helm repo update
helm upgrade --install cert-manager jetstack/cert-manager --version v1.16.2 \
  -n cert-manager --create-namespace --set crds.enabled=true
```
@@solution
Tên CRD có dạng `<plural>.<group>`, nên lọc theo chuỗi `cert-manager.io` là đủ, gồm cả nhóm `acme.cert-manager.io`.

```bash
kubectl get crd | grep 'cert-manager.io' > /opt/course/31/crds.txt
```

`kubectl explain` đọc được schema của custom resource giống như tài nguyên có sẵn.

```bash
kubectl explain certificate.spec.subject > /opt/course/31/subject.txt
```
@@check
```bash
cat /opt/course/31/crds.txt      # có certificates, certificaterequests, issuers, clusterissuers, orders, challenges
cat /opt/course/31/subject.txt   # mô tả trường subject cùng các trường con như organizations
```
@@traps
- Lọc theo `^cert` chỉ bắt được `certificates` và `certificaterequests`, bỏ sót `issuers`, `clusterissuers`, `orders`, `challenges`.
- Gõ `kubectl explain certificate spec subject` (cách bằng dấu cách) là sai cú pháp; đường dẫn trường nối bằng dấu chấm.

@@@ cka-ar-crd-02
comp: ar-crd
level: 1
minutes: 4
title: Tra thông tin một CRD và các đối tượng của nó
context: toàn cluster
docs: Versions in CustomResourceDefinitions | https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definition-versioning/
refs: ckabook-07
@@task
Cluster có CRD `backupschedules.ops.example.com`.

1. Ghi vào tệp `/opt/course/32/info.txt` hai dòng: dòng 1 là scope của CRD, dòng 2 là tên version đang được dùng làm storage version.
2. Ghi danh sách mọi đối tượng thuộc CRD này ở tất cả namespace vào tệp `/opt/course/32/objects.txt`.
@@setup
```bash
sudo mkdir -p /opt/course/32 && sudo chown "$USER" /opt/course/32
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backupschedules.ops.example.com
spec:
  group: ops.example.com
  scope: Namespaced
  names:
    plural: backupschedules
    singular: backupschedule
    kind: BackupSchedule
    shortNames: ["bks"]
  versions:
    - name: v1beta1
      served: true
      storage: false
      schema:
        openAPIV3Schema:
          type: object
          x-kubernetes-preserve-unknown-fields: true
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          x-kubernetes-preserve-unknown-fields: true
EOF
kubectl wait --for=condition=Established crd/backupschedules.ops.example.com
kubectl create namespace ledger
kubectl create namespace archive
kubectl apply -f - <<'EOF'
apiVersion: ops.example.com/v1
kind: BackupSchedule
metadata:
  name: nightly
  namespace: ledger
---
apiVersion: ops.example.com/v1
kind: BackupSchedule
metadata:
  name: weekly
  namespace: archive
EOF
```
@@solution
Đọc thẳng định nghĩa CRD: `spec.scope` và phần `spec.versions`, trong đó chỉ một version có `storage: true`.

```bash
kubectl get crd backupschedules.ops.example.com -o yaml
```

Ghi hai giá trị đọc được, rồi liệt kê đối tượng với `-A`.

```bash
printf 'Namespaced\nv1\n' > /opt/course/32/info.txt
kubectl get backupschedules.ops.example.com -A > /opt/course/32/objects.txt
```
@@check
```bash
cat /opt/course/32/info.txt      # Namespaced rồi v1
cat /opt/course/32/objects.txt   # ledger/nightly và archive/weekly
kubectl get crd backupschedules.ops.example.com -o jsonpath='{.spec.versions[?(@.storage==true)].name}'   # v1
```
@@traps
- Version đứng đầu danh sách hoặc version đang `served` chưa chắc là storage version; phải nhìn cờ `storage: true`.
- Thiếu `-A` chỉ liệt kê namespace hiện tại nên tệp kết quả trống hoặc thiếu đối tượng.

@@@ cka-ar-crd-03
comp: ar-crd
level: 2
minutes: 8
title: Định nghĩa CRD Tenant có kiểm tra dữ liệu đầu vào
context: toàn cluster và namespace `tenants`
docs: Extend the Kubernetes API with CustomResourceDefinitions | https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/
refs: ckabook-07
@@task
Tạo một CRD với các đặc điểm sau:

1. Group `platform.example.com`, version `v1`, kind `Tenant`, plural `tenants`, short name `tn`, scope theo namespace.
2. `spec.owner`: chuỗi, bắt buộc. `spec.tier`: chuỗi, chỉ nhận `free` hoặc `pro`. `spec.maxPods`: số nguyên từ 1 đến 100. Bản thân `spec` là bắt buộc.
3. `kubectl get` hiện thêm cột `Tier` lấy từ `spec.tier`.

Sau đó tạo Tenant `acme` trong namespace `tenants` (đã có) với `owner: an.nguyen`, `tier: pro`, `maxPods: 20`.
@@setup
```bash
kubectl create namespace tenants
```
@@solution
Không có lệnh imperative cho CRD: chép mẫu từ trang tài liệu rồi sửa. `metadata.name` phải là `<plural>.<group>`.

```bash
cat > tenant-crd.yaml <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: tenants.platform.example.com
spec:
  group: platform.example.com
  scope: Namespaced
  names:
    plural: tenants
    singular: tenant
    kind: Tenant
    shortNames: ["tn"]
  versions:
    - name: v1
      served: true
      storage: true
      additionalPrinterColumns:
        - name: Tier
          type: string
          jsonPath: .spec.tier
      schema:
        openAPIV3Schema:
          type: object
          required: ["spec"]
          properties:
            spec:
              type: object
              required: ["owner"]
              properties:
                owner:
                  type: string
                tier:
                  type: string
                  enum: ["free", "pro"]
                maxPods:
                  type: integer
                  minimum: 1
                  maximum: 100
EOF
kubectl apply -f tenant-crd.yaml
kubectl wait --for=condition=Established crd/tenants.platform.example.com
```

Chờ CRD `Established` rồi mới tạo đối tượng.

```bash
kubectl apply -f - <<'EOF'
apiVersion: platform.example.com/v1
kind: Tenant
metadata:
  name: acme
  namespace: tenants
spec:
  owner: an.nguyen
  tier: pro
  maxPods: 20
EOF
```
@@check
```bash
kubectl -n tenants get tn          # acme, cột Tier là pro
kubectl apply --dry-run=server -f - <<'EOF'
apiVersion: platform.example.com/v1
kind: Tenant
metadata:
  name: bad
  namespace: tenants
spec:
  owner: x
  tier: gold
EOF
# phải bị từ chối vì spec.tier không nằm trong enum
```
@@traps
- `metadata.name` khác `<plural>.<group>` thì API server từ chối CRD.
- `required` phải đặt ở cấp object chứa trường đó (cạnh `properties`), không đặt bên trong định nghĩa của `owner`.
- Khai báo `additionalPrinterColumns` sai cấp: trong `apiextensions.k8s.io/v1` nó nằm trong từng phần tử của `versions`.

@@@ cka-ar-crd-04
comp: ar-crd
level: 2
minutes: 7
title: Tạo custom resource theo schema của CRD có sẵn
context: namespace `data-prod`
docs: Custom Resources | https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
refs: ckabook-07
@@task
Operator cơ sở dữ liệu của công ty nhận yêu cầu qua custom resource `Database` (CRD đã cài).

1. Trong namespace `data-prod`, tạo một `Database` tên `orders-db`: engine PostgreSQL, dung lượng 20 GB, sao lưu theo lịch cron lúc 02:30 hằng ngày. Tên trường và giá trị hợp lệ tìm trong schema của CRD.
2. Ghi tên và engine của mọi `Database` trong `data-prod` vào tệp `/opt/course/34/databases.txt`, dạng bảng hai cột `NAME` và `ENGINE`.
@@setup
```bash
sudo mkdir -p /opt/course/34 && sudo chown "$USER" /opt/course/34
kubectl create namespace data-prod
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: databases.data.example.com
spec:
  group: data.example.com
  scope: Namespaced
  names:
    plural: databases
    singular: database
    kind: Database
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          required: ["spec"]
          properties:
            spec:
              type: object
              required: ["engine", "storageGB", "backup"]
              properties:
                engine:
                  type: string
                  enum: ["postgres", "redis"]
                storageGB:
                  type: integer
                  minimum: 5
                backup:
                  type: object
                  required: ["schedule"]
                  properties:
                    schedule:
                      type: string
EOF
```
@@solution
Lấy group, version từ `api-resources` và toàn bộ cây trường từ `explain --recursive`, không cần đọc YAML của CRD.

```bash
kubectl api-resources --api-group=data.example.com
kubectl explain database.spec --recursive
kubectl explain database.spec.engine
```

Kết quả cho thấy `engine` chỉ nhận `postgres` hoặc `redis`, `storageGB` là số nguyên và lịch nằm ở `backup.schedule`. Viết manifest theo đó.

```bash
kubectl apply -f - <<'EOF'
apiVersion: data.example.com/v1
kind: Database
metadata:
  name: orders-db
  namespace: data-prod
spec:
  engine: postgres
  storageGB: 20
  backup:
    schedule: "30 2 * * *"
EOF

kubectl -n data-prod get databases \
  -o custom-columns=NAME:.metadata.name,ENGINE:.spec.engine \
  > /opt/course/34/databases.txt
```
@@check
```bash
kubectl -n data-prod get database orders-db -o jsonpath='{.spec}'   # engine postgres, storageGB 20, schedule 30 2 * * *
cat /opt/course/34/databases.txt   # NAME ENGINE, rồi orders-db postgres
```
@@traps
- Lịch cron `30 2 * * *` là phút trước, giờ sau; viết ngược thành `2 30 * * *` thì trường giờ bằng 30, một giờ không tồn tại.
- Ghi `storageGB: "20"` hoặc `20Gi` bị từ chối vì schema yêu cầu số nguyên.

@@@ cka-ar-crd-05
comp: ar-crd
level: 2
minutes: 8
title: Cài operator cert-manager và cấp một chứng chỉ tự ký
context: namespace `cert-manager` và `web-tls`
docs: Using Helm | https://helm.sh/docs/intro/using_helm/
docs: Operator pattern | https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
refs: ckabook-07, ckabook-08
@@task
Cluster chưa có cert-manager.

1. Cài chart `cert-manager` phiên bản `v1.16.2` từ repository `https://charts.jetstack.io` thành release `cert-manager` trong namespace `cert-manager`, kèm CRD (giá trị `crds.enabled=true`).
2. Trong namespace `web-tls` (đã có), tạo `Issuer` tên `selfsigned` kiểu tự ký.
3. Tạo `Certificate` tên `portal-tls` dùng Issuer đó, DNS name `portal.web-tls.svc`, lưu vào Secret `portal-tls-secret`.
@@setup
Dùng cluster tập chưa cài cert-manager (nếu đã cài từ bài khác, gỡ release và các CRD của nó trước).

```bash
kubectl create namespace web-tls
```
@@solution
Cài operator bằng Helm và chờ sẵn sàng: nếu webhook chưa chạy, việc tạo `Issuer` sẽ bị lỗi.

```bash
helm repo add jetstack https://charts.jetstack.io
helm repo update
helm install cert-manager jetstack/cert-manager --version v1.16.2 \
  -n cert-manager --create-namespace --set crds.enabled=true --wait
kubectl -n cert-manager get deploy
```

Tên trường của hai custom resource tra được bằng `kubectl explain issuer.spec` và `kubectl explain certificate.spec`.

```bash
kubectl apply -f - <<'EOF'
apiVersion: cert-manager.io/v1
kind: Issuer
metadata:
  name: selfsigned
  namespace: web-tls
spec:
  selfSigned: {}
---
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: portal-tls
  namespace: web-tls
spec:
  secretName: portal-tls-secret
  dnsNames:
    - portal.web-tls.svc
  issuerRef:
    name: selfsigned
    kind: Issuer
EOF
```
@@check
```bash
helm list -n cert-manager                     # cert-manager-v1.16.2, deployed
kubectl -n web-tls wait --for=condition=Ready certificate/portal-tls --timeout=60s
kubectl -n web-tls get issuer selfsigned      # READY True
kubectl -n web-tls get secret portal-tls-secret   # kiểu kubernetes.io/tls
```
@@traps
- Không bật `crds.enabled=true` thì controller được cài nhưng `Issuer` và `Certificate` không được API server nhận biết.
- `selfSigned` là một object rỗng `{}`; để trống giá trị thành `selfSigned:` thì Issuer không có kiểu nào được cấu hình.
- Tạo `Issuer` ở namespace khác `web-tls` làm Certificate không tìm thấy nó.

@@@ cka-ar-crd-06
comp: ar-crd
level: 3
minutes: 10
title: Certificate api-tls mãi không sinh ra Secret
context: namespace `gateway-tls` và `cert-manager`
docs: Operator pattern | https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
docs: Custom Resources | https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
refs: ckabook-07
@@task
Trong namespace `gateway-tls`, `Certificate` tên `api-tls` đã được tạo từ lâu nhưng Secret `api-tls-secret` chưa xuất hiện. cert-manager được cài bằng Helm trong namespace `cert-manager`.

Tìm và sửa mọi nguyên nhân để Certificate chuyển sang `Ready`. Không tạo thêm `Issuer` hay `ClusterIssuer` mới, không đổi tên Secret.
@@setup
```bash
helm repo add jetstack https://charts.jetstack.io
helm repo update
helm upgrade --install cert-manager jetstack/cert-manager --version v1.16.2 \
  -n cert-manager --create-namespace --set crds.enabled=true --wait
kubectl create namespace gateway-tls
kubectl -n cert-manager scale deploy cert-manager --replicas=0
kubectl apply -f - <<'EOF'
apiVersion: cert-manager.io/v1
kind: Issuer
metadata:
  name: internal-ca
  namespace: gateway-tls
spec:
  selfSigned: {}
---
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: api-tls
  namespace: gateway-tls
spec:
  secretName: api-tls-secret
  dnsNames:
    - api.gateway-tls.svc
  issuerRef:
    name: internal-ca
    kind: ClusterIssuer
EOF
```
@@solution
Bắt đầu từ custom resource: Certificate không có condition và Event nào nghĩa là không có controller xử lý nó.

```bash
kubectl -n gateway-tls describe certificate api-tls
kubectl -n cert-manager get deploy
```

Deployment `cert-manager` đang ở 0 replica. Bật lại controller.

```bash
kubectl -n cert-manager scale deploy cert-manager --replicas=1
kubectl -n cert-manager rollout status deploy cert-manager
```

Controller chạy rồi mà Certificate vẫn chưa `Ready` thì lần theo `CertificateRequest` và đối chiếu với issuer thật sự có trong cluster.

```bash
kubectl -n gateway-tls get certificaterequest
kubectl -n gateway-tls describe certificaterequest
kubectl -n gateway-tls get issuer
kubectl get clusterissuer
```

`issuerRef` trỏ tới `ClusterIssuer` tên `internal-ca` không tồn tại, trong khi `internal-ca` là `Issuer` trong namespace. Sửa `kind`.

```bash
kubectl -n gateway-tls patch certificate api-tls --type=merge \
  -p '{"spec":{"issuerRef":{"kind":"Issuer"}}}'
```
@@check
```bash
kubectl -n cert-manager get deploy cert-manager      # 1/1
kubectl -n gateway-tls wait --for=condition=Ready certificate/api-tls --timeout=90s
kubectl -n gateway-tls get secret api-tls-secret     # kiểu kubernetes.io/tls
kubectl get clusterissuer                            # không có ClusterIssuer mới
```
@@traps
- Chỉ sửa `issuerRef` mà không kiểm Deployment của operator thì Certificate vẫn đứng yên vì không có gì reconcile.
- `Issuer` chỉ dùng được trong namespace của nó; `kind: ClusterIssuer` sẽ không bao giờ tìm thấy một `Issuer` trùng tên.
- Webhook và cainjector đang chạy không có nghĩa là controller chính chạy: đó là ba Deployment riêng.
