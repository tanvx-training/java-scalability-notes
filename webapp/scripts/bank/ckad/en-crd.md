@@@ ckad-en-crd-01
comp: en-crd
level: 1
minutes: 4
title: Tìm các loại tài nguyên mở rộng của một nhóm API
context: cluster hiện tại, quyền quản trị
docs: Custom Resources | https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
refs: ckadbook-16
@@task
Một đội khác đã cài vài CustomResourceDefinition thuộc nhóm API `logistics.example.com` lên cluster.

1. Ghi tên đầy đủ của các CRD thuộc nhóm này vào tệp `/opt/course/221/crds.txt`, mỗi tên một dòng.
2. Ghi bảng tài nguyên mà API server công bố cho nhóm này (gồm tên, short name, có thuộc namespace hay không và kind) vào tệp `/opt/course/221/resources.txt`.
@@setup
```bash
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: shipments.logistics.example.com
spec:
  group: logistics.example.com
  scope: Namespaced
  names:
    plural: shipments
    singular: shipment
    kind: Shipment
    shortNames: ["shp"]
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
---
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: depots.logistics.example.com
spec:
  group: logistics.example.com
  scope: Cluster
  names:
    plural: depots
    singular: depot
    kind: Depot
    shortNames: ["dp"]
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
EOF
sudo mkdir -p /opt/course/221 && sudo chown "$USER" /opt/course/221
```
@@solution
Tên CRD luôn có dạng `<plural>.<group>`, nên lọc theo đuôi là đủ. `kubectl api-resources --api-group` cho đúng bảng đề yêu cầu.

```bash
kubectl get crd -o name | grep '\.logistics\.example\.com$' | cut -d/ -f2 > /opt/course/221/crds.txt
kubectl api-resources --api-group=logistics.example.com > /opt/course/221/resources.txt
```
@@check
```bash
cat /opt/course/221/crds.txt        # depots.logistics.example.com và shipments.logistics.example.com
cat /opt/course/221/resources.txt   # depots: dp, NAMESPACED false; shipments: shp, NAMESPACED true
```
@@traps
- `kubectl get crd -o name` in kèm tiền tố `customresourcedefinition.apiextensions.k8s.io/`; để nguyên thì tệp không phải danh sách tên CRD.
- `kubectl get all` không liệt kê custom resource, nên không dùng nó để dò xem cluster có loại tài nguyên nào.
@@@ ckad-en-crd-02
comp: en-crd
level: 1
minutes: 5
title: Tìm và xoá một custom resource theo cấu hình của nó
context: namespace `cache-east` và `cache-west`
docs: Custom Resources | https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
refs: ckadbook-16
@@task
CRD thuộc nhóm `data.example.com` định nghĩa loại tài nguyên `Cache`. Có nhiều đối tượng `Cache` nằm rải ở các namespace, trong đó đúng một đối tượng dùng engine `memcached` (trường `spec.engine`).

1. Ghi đối tượng đó theo dạng `<namespace>/<tên>` vào tệp `/opt/course/222/legacy.txt`.
2. Xoá đối tượng đó. Giữ nguyên các đối tượng khác.
@@setup
```bash
kubectl create namespace cache-east
kubectl create namespace cache-west
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: caches.data.example.com
spec:
  group: data.example.com
  scope: Namespaced
  names:
    plural: caches
    singular: cache
    kind: Cache
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            properties:
              engine:
                type: string
EOF
kubectl wait --for=condition=Established crd/caches.data.example.com --timeout=60s
kubectl apply -f - <<'EOF'
apiVersion: data.example.com/v1
kind: Cache
metadata:
  name: sessions
  namespace: cache-east
spec:
  engine: redis
---
apiVersion: data.example.com/v1
kind: Cache
metadata:
  name: fragments
  namespace: cache-west
spec:
  engine: memcached
---
apiVersion: data.example.com/v1
kind: Cache
metadata:
  name: prices
  namespace: cache-west
spec:
  engine: redis
EOF
sudo mkdir -p /opt/course/222 && sudo chown "$USER" /opt/course/222
```
@@solution
Liệt kê mọi đối tượng trên tất cả namespace, kèm cột engine lấy từ `spec`, để thấy ngay đối tượng cần tìm.

```bash
kubectl get caches.data.example.com -A \
  -o custom-columns=NS:.metadata.namespace,NAME:.metadata.name,ENGINE:.spec.engine
```

Đối tượng dùng `memcached` là `fragments` trong `cache-west`. Ghi ra tệp rồi xoá đúng nó.

```bash
echo 'cache-west/fragments' > /opt/course/222/legacy.txt
kubectl -n cache-west delete caches.data.example.com fragments
```
@@check
```bash
cat /opt/course/222/legacy.txt           # cache-west/fragments
kubectl get caches.data.example.com -A   # còn sessions (cache-east) và prices (cache-west)
```
@@traps
- Thiếu `-A` thì chỉ thấy namespace hiện tại và kết luận sai là không có đối tượng nào.
- Xoá CRD thay vì xoá đối tượng sẽ cuốn theo toàn bộ `Cache` ở mọi namespace.
@@@ ckad-en-crd-03
comp: en-crd
level: 2
minutes: 7
title: Tạo custom resource khi chỉ biết yêu cầu nghiệp vụ
context: namespace `insight-ops`
docs: Custom Resources | https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
docs: kubectl explain | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_explain/
refs: ckadbook-16
@@task
Cluster đã có CRD `reportschedules.analytics.example.com`. Trong namespace `insight-ops`, tạo đối tượng loại `ReportSchedule` tên `daily-revenue` với cấu hình:

- Lịch chạy dạng cron `0 6 * * *`.
- Định dạng báo cáo CSV.
- Hai người nhận: `finance@example.com` và `ops@example.com`.
- Lưu báo cáo cũ trong 30 ngày.

Tên và kiểu của các trường phải theo đúng schema của CRD.
@@setup
```bash
kubectl create namespace insight-ops
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: reportschedules.analytics.example.com
spec:
  group: analytics.example.com
  scope: Namespaced
  names:
    plural: reportschedules
    singular: reportschedule
    kind: ReportSchedule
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
            required: ["schedule", "format", "recipients"]
            properties:
              schedule:
                type: string
              format:
                type: string
                enum: ["pdf", "csv"]
              recipients:
                type: array
                minItems: 1
                items:
                  type: string
              retention:
                type: object
                properties:
                  days:
                    type: integer
EOF
kubectl wait --for=condition=Established crd/reportschedules.analytics.example.com --timeout=60s
```
@@solution
Không đoán tên trường: `kubectl explain --recursive` in toàn bộ cây trường và kiểu dữ liệu lấy từ schema.

```bash
kubectl explain reportschedules.spec --recursive
kubectl explain reportschedules.spec.format
```

Viết manifest theo schema: định dạng phải là chữ thường `csv`, số ngày nằm ở `retention.days` và là số nguyên.

```bash
cat > daily-revenue.yaml <<'EOF'
apiVersion: analytics.example.com/v1
kind: ReportSchedule
metadata:
  name: daily-revenue
  namespace: insight-ops
spec:
  schedule: "0 6 * * *"
  format: csv
  recipients:
  - finance@example.com
  - ops@example.com
  retention:
    days: 30
EOF
kubectl apply -f daily-revenue.yaml
```
@@check
```bash
kubectl -n insight-ops get reportschedule daily-revenue -o yaml
# spec.schedule "0 6 * * *", format csv, hai recipients, retention.days 30
```
@@traps
- Ghi `format: CSV` bị từ chối vì `enum` chỉ nhận `pdf` hoặc `csv` và phân biệt hoa thường.
- Biểu thức cron bắt đầu bằng `*` (ví dụ `*/5 * * * *`) mà không đặt trong ngoặc kép thì YAML hiểu là alias và manifest không parse được.
- Đặt `days` thẳng dưới `spec` thay vì dưới `retention`: trường không có trong schema và bị API server từ chối khi kiểm tra chặt.
@@@ ckad-en-crd-04
comp: en-crd
level: 2
minutes: 8
title: Định nghĩa một loại tài nguyên mới và tạo đối tượng đầu tiên
context: namespace `platform-mw`
docs: Extend the Kubernetes API with CustomResourceDefinitions | https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/
refs: ckadbook-16
@@task
Tạo một CustomResourceDefinition với các thuộc tính:

- Group `platform.example.com`, một version `v1` (served và storage).
- Kind `MaintenanceWindow`, plural `maintenancewindows`, singular `maintenancewindow`, short name `mw`, phạm vi namespace.
- `spec.day` kiểu string, bắt buộc; `spec.durationMinutes` kiểu integer, nhỏ nhất là `15`.
- `kubectl get` hiển thị thêm cột `Day` lấy từ `spec.day`.

Sau đó tạo đối tượng `weekly-patch` trong namespace `platform-mw` với `day: Sunday` và `durationMinutes: 60`.
@@setup
```bash
kubectl create namespace platform-mw
```
@@solution
Không có lệnh imperative tạo CRD; chép ví dụ ở trang tài liệu CRD rồi sửa. Tên CRD bắt buộc là `<plural>.<group>`.

```bash
cat > mw-crd.yaml <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: maintenancewindows.platform.example.com
spec:
  group: platform.example.com
  scope: Namespaced
  names:
    plural: maintenancewindows
    singular: maintenancewindow
    kind: MaintenanceWindow
    shortNames:
    - mw
  versions:
  - name: v1
    served: true
    storage: true
    additionalPrinterColumns:
    - name: Day
      type: string
      jsonPath: .spec.day
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            required: ["day"]
            properties:
              day:
                type: string
              durationMinutes:
                type: integer
                minimum: 15
EOF
kubectl apply -f mw-crd.yaml
kubectl wait --for=condition=Established crd/maintenancewindows.platform.example.com --timeout=60s
```

Đợi CRD được công nhận rồi mới tạo đối tượng.

```bash
kubectl apply -f - <<'EOF'
apiVersion: platform.example.com/v1
kind: MaintenanceWindow
metadata:
  name: weekly-patch
  namespace: platform-mw
spec:
  day: Sunday
  durationMinutes: 60
EOF
```
@@check
```bash
kubectl -n platform-mw get mw                  # weekly-patch, cột DAY là Sunday
kubectl api-resources --api-group=platform.example.com   # short name mw, NAMESPACED true
kubectl get crd maintenancewindows.platform.example.com \
  -o jsonpath='{.spec.versions[0].schema.openAPIV3Schema.properties.spec.properties.durationMinutes.minimum}'   # 15
```
@@traps
- `metadata.name` khác `maintenancewindows.platform.example.com` (ví dụ dùng singular) bị API server từ chối.
- `additionalPrinterColumns` nằm trong từng phần tử của `versions`, không nằm trực tiếp dưới `spec`.
- `required` đặt trong object `spec` của schema, ngang hàng với `properties`, không đặt trong từng trường.
@@@ ckad-en-crd-05
comp: en-crd
level: 3
minutes: 10
title: Operator sao lưu không đọc được các chính sách được khai báo
context: namespace `dr-vault`
docs: Operator pattern | https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckadbook-16, ckadbook-17
@@task
Trong namespace `dr-vault`, Deployment `backup-operator` chạy bằng ServiceAccount `backup-operator`, định kỳ đọc các custom resource loại `BackupPolicy` trong namespace này. Log của nó cho thấy việc đọc đang thất bại.

1. Ghi vào tệp `/opt/course/225/crd.txt` tên đầy đủ của CRD mà operator đang cần.
2. Cấp cho ServiceAccount quyền `get`, `list`, `watch` trên loại tài nguyên đó, chỉ trong namespace `dr-vault`, bằng Role `backup-operator` và RoleBinding `backup-operator`. Không cấp quyền nào khác.

Sau khi sửa, log của operator phải báo `HTTP 200`.
@@setup
```bash
kubectl create namespace dr-vault
kubectl -n dr-vault create serviceaccount backup-operator
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backuppolicies.dr.example.com
spec:
  group: dr.example.com
  scope: Namespaced
  names:
    plural: backuppolicies
    singular: backuppolicy
    kind: BackupPolicy
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            properties:
              intervalHours:
                type: integer
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backup-operator
  namespace: dr-vault
spec:
  replicas: 1
  selector:
    matchLabels:
      app: backup-operator
  template:
    metadata:
      labels:
        app: backup-operator
    spec:
      serviceAccountName: backup-operator
      containers:
      - name: operator
        image: curlimages/curl:8.10.1
        command:
        - sh
        - -c
        - |
          SA=/var/run/secrets/kubernetes.io/serviceaccount
          URL=https://kubernetes.default.svc/apis/dr.example.com/v1/namespaces/dr-vault/backuppolicies
          while true; do
            CODE=$(curl -s -o /dev/null -w '%{http_code}' --cacert $SA/ca.crt -H "Authorization: Bearer $(cat $SA/token)" $URL)
            echo "list backuppolicies.dr.example.com: HTTP $CODE"
            sleep 10
          done
EOF
kubectl wait --for=condition=Established crd/backuppolicies.dr.example.com --timeout=60s
kubectl apply -f - <<'EOF'
apiVersion: dr.example.com/v1
kind: BackupPolicy
metadata:
  name: nightly
  namespace: dr-vault
spec:
  intervalHours: 24
EOF
sudo mkdir -p /opt/course/225 && sudo chown "$USER" /opt/course/225
```
@@solution
Log cho biết operator gọi loại tài nguyên nào và nhận mã gì. `403` nghĩa là request đã xác thực được nhưng ServiceAccount thiếu quyền.

```bash
kubectl -n dr-vault logs deployment/backup-operator --tail=5
kubectl get crd | grep dr.example.com
echo 'backuppolicies.dr.example.com' > /opt/course/225/crd.txt
```

Role cho custom resource cần đúng cả nhóm API; viết `--resource=<plural>.<group>` để lệnh điền `apiGroups`.

```bash
kubectl -n dr-vault create role backup-operator \
  --verb=get,list,watch --resource=backuppolicies.dr.example.com
kubectl -n dr-vault create rolebinding backup-operator \
  --role=backup-operator --serviceaccount=dr-vault:backup-operator
```

Không cần khởi động lại Pod, lần gọi tiếp theo đã dùng quyền mới.

```bash
sleep 15
kubectl -n dr-vault logs deployment/backup-operator --tail=2
```
@@check
```bash
cat /opt/course/225/crd.txt   # backuppolicies.dr.example.com
kubectl -n dr-vault logs deployment/backup-operator --tail=1   # ... HTTP 200
kubectl auth can-i list backuppolicies.dr.example.com -n dr-vault --as=system:serviceaccount:dr-vault:backup-operator     # yes
kubectl auth can-i delete backuppolicies.dr.example.com -n dr-vault --as=system:serviceaccount:dr-vault:backup-operator   # no
kubectl auth can-i list backuppolicies.dr.example.com -n default --as=system:serviceaccount:dr-vault:backup-operator      # no
```
@@traps
- Dùng ClusterRoleBinding cấp quyền trên mọi namespace, trái yêu cầu chỉ trong `dr-vault`.
- Role viết tay với `apiGroups: [""]` không khớp nhóm `dr.example.com`, log vẫn báo `HTTP 403`.
- Trong rule, `resources` phải là dạng số nhiều `backuppolicies`; ghi `BackupPolicy` thì không cấp được quyền nào.
