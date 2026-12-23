@@@ ckad-ob-deprecation-01
comp: ob-deprecation
level: 1
minutes: 3
title: Ghi lại phiên bản API đang được cluster phục vụ
context: cluster tập bất kỳ
docs: Deprecated API Migration Guide | https://kubernetes.io/docs/reference/using-api/deprecation-guide/
refs: ckadbook-13
@@task
Một nhóm đang dọn lại các manifest cũ và cần biết cluster hiện tại dùng phiên bản API nào.

1. Ghi vào `/opt/course/1/versions.txt` bốn dòng theo dạng `<Kind> <apiVersion>` cho `Ingress`, `CronJob`, `HorizontalPodAutoscaler` và `PodDisruptionBudget`. Với mỗi loại, ghi phiên bản mà cluster ưu tiên dùng.
2. Ghi vào `/opt/course/1/autoscaling.txt` tất cả `apiVersion` thuộc group `autoscaling` mà API server đang phục vụ, mỗi giá trị một dòng.
@@setup
```bash
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
`kubectl api-resources` cho ngay cột `APIVERSION` (phiên bản ưu tiên) và cột `KIND`. Lọc theo tên resource rồi chép sang tệp đúng dạng đề yêu cầu.

```bash
kubectl api-resources | grep -E '^(ingresses|cronjobs|horizontalpodautoscalers|poddisruptionbudgets) '
cat > /opt/course/1/versions.txt <<EOF
Ingress networking.k8s.io/v1
CronJob batch/v1
HorizontalPodAutoscaler autoscaling/v2
PodDisruptionBudget policy/v1
EOF
```

`api-resources` chỉ hiện một phiên bản cho mỗi loại. Muốn thấy mọi phiên bản đang được phục vụ thì dùng `kubectl api-versions`.

```bash
kubectl api-versions | grep '^autoscaling/' > /opt/course/1/autoscaling.txt
```
@@check
```bash
cat /opt/course/1/versions.txt      # bốn dòng, đúng Kind và apiVersion
kubectl explain hpa | head -5       # GROUP: autoscaling, VERSION: v2
cat /opt/course/1/autoscaling.txt   # autoscaling/v2 và autoscaling/v1
```
@@traps
- Chỉ dựa vào `api-resources` cho câu 2 sẽ thiếu `autoscaling/v1`, vì lệnh này chỉ liệt kê phiên bản ưu tiên của mỗi resource.
- Ghi `v2` thay vì `autoscaling/v2` là thiếu group; `apiVersion` trong manifest phải có dạng `<group>/<version>`.

@@@ ckad-ob-deprecation-02
comp: ob-deprecation
level: 2
minutes: 6
title: Triển khai lại Deployment từ một manifest đời cũ
context: namespace `report-02`
docs: Deprecated API Migration Guide | https://kubernetes.io/docs/reference/using-api/deprecation-guide/
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-13, ckadbook-10
@@task
Tệp `/opt/course/2/report-api.yaml` được viết cho một cluster rất cũ và không còn apply được.

1. Sửa ngay trong tệp đó để nó dùng API hiện hành, giữ nguyên tên, namespace, số replica, nhãn và image.
2. Apply tệp và bảo đảm Deployment `report-api` trong namespace `report-02` có đủ 2 Pod Ready.
@@setup
```bash
kubectl create namespace report-02
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
cat > /opt/course/2/report-api.yaml <<'EOF'
apiVersion: extensions/v1beta1
kind: Deployment
metadata:
  name: report-api
  namespace: report-02
spec:
  replicas: 2
  rollbackTo:
    revision: 0
  template:
    metadata:
      labels:
        app: report-api
    spec:
      containers:
      - name: api
        image: nginx:1.27-alpine
EOF
```
@@solution
Apply thử trước để API server chỉ ra lỗi. `no matches for kind "Deployment" in version "extensions/v1beta1"` nghĩa là phiên bản này đã bị gỡ.

```bash
kubectl apply -f /opt/course/2/report-api.yaml
kubectl explain deployment | head -5
kubectl explain deployment.spec
```

Trong `apps/v1`, `spec.selector` là bắt buộc và phải khớp nhãn của Pod template, còn `spec.rollbackTo` không còn tồn tại. Sửa tệp thành như sau.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-api
  namespace: report-02
spec:
  replicas: 2
  selector:
    matchLabels:
      app: report-api
  template:
    metadata:
      labels:
        app: report-api
    spec:
      containers:
      - name: api
        image: nginx:1.27-alpine
```

```bash
kubectl apply -f /opt/course/2/report-api.yaml
kubectl -n report-02 rollout status deployment report-api
```
@@check
```bash
kubectl -n report-02 get deployment report-api   # READY 2/2
kubectl -n report-02 get deployment report-api -o jsonpath='{.spec.selector.matchLabels.app}'   # report-api
grep -E 'apiVersion|rollbackTo' /opt/course/2/report-api.yaml   # chỉ còn dòng apiVersion: apps/v1
```
@@traps
- Chỉ đổi `apiVersion` thì apply vẫn thất bại: `apps/v1` bắt buộc có `spec.selector`, và trường `rollbackTo` bị từ chối vì không tồn tại.
- Tạo lại bằng `kubectl create deployment` rồi bỏ mặc tệp cũ thì tên container, nhãn và tệp cần nộp đều sai yêu cầu.

@@@ ckad-ob-deprecation-03
comp: ob-deprecation
level: 2
minutes: 7
title: Chuyển manifest Ingress cũ sang API hiện hành
context: namespace `shop-03`
docs: Ingress | https://kubernetes.io/docs/concepts/services-networking/ingress/
docs: Deprecated API Migration Guide | https://kubernetes.io/docs/reference/using-api/deprecation-guide/
refs: ckadbook-13, ckadbook-22
@@task
Tệp `/opt/course/3/shop-ingress.yaml` dùng một phiên bản Ingress API đã bị gỡ.

1. Chuyển tệp sang phiên bản API hiện hành, giữ nguyên tên, host, đường dẫn, Service đích và cổng.
2. Cả hai đường dẫn dùng kiểu khớp `Prefix`.
3. Khai báo ingress class `nginx` bằng trường trong `spec`, không dùng annotation nữa.
4. Apply tệp vào namespace `shop-03`. Không cần cài ingress controller.
@@setup
```bash
kubectl create namespace shop-03
kubectl -n shop-03 create service clusterip cart --tcp=8080:80
kubectl -n shop-03 create service clusterip web --tcp=80:80
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
cat > /opt/course/3/shop-ingress.yaml <<'EOF'
apiVersion: networking.k8s.io/v1beta1
kind: Ingress
metadata:
  name: shop
  namespace: shop-03
  annotations:
    kubernetes.io/ingress.class: nginx
spec:
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /cart
        backend:
          serviceName: cart
          servicePort: 8080
      - path: /
        backend:
          serviceName: web
          servicePort: 80
EOF
```
@@solution
Trong `networking.k8s.io/v1`, `serviceName` và `servicePort` chuyển thành khối `backend.service`, mỗi path phải có `pathType`, và ingress class đặt ở `spec.ingressClassName`. Nếu quên tên trường, tra bằng `kubectl explain ingress.spec.rules.http.paths --recursive`.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
  namespace: shop-03
spec:
  ingressClassName: nginx
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /cart
        pathType: Prefix
        backend:
          service:
            name: cart
            port:
              number: 8080
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: 80
```

```bash
kubectl apply -f /opt/course/3/shop-ingress.yaml
```
@@check
```bash
kubectl -n shop-03 describe ingress shop
# Host shop.example.com; /cart tới cart:8080, / tới web:80
kubectl -n shop-03 get ingress shop -o jsonpath='{.spec.ingressClassName}'   # nginx
kubectl -n shop-03 get ingress shop -o jsonpath='{.spec.rules[0].http.paths[*].pathType}'   # Prefix Prefix
```
@@traps
- Cổng dạng số phải viết là `port.number`; `port.name` chỉ dùng cho tên cổng của Service và nhận một chuỗi.
- `pathType` không có giá trị mặc định trong `networking.k8s.io/v1`; thiếu nó ở bất kỳ path nào thì cả Ingress bị từ chối.
- `ingressClassName` nằm ngay dưới `spec`, không nằm trong `rules` hay `metadata`.

@@@ ckad-ob-deprecation-04
comp: ob-deprecation
level: 3
minutes: 10
title: Nâng cấp một thư mục manifest cũ để apply được trở lại
context: namespace `ledger-04`
docs: Deprecated API Migration Guide | https://kubernetes.io/docs/reference/using-api/deprecation-guide/
docs: HorizontalPodAutoscaler Walkthrough | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough/
refs: ckadbook-13
@@task
Thư mục `/opt/course/4/legacy/` chứa ba manifest của ứng dụng `ledger-api` (Deployment đã chạy sẵn trong namespace `ledger-04`). Cả ba đều dùng phiên bản API đã bị gỡ.

1. Sửa các tệp ngay tại chỗ để dùng API hiện hành, giữ nguyên ý nghĩa cấu hình (ngưỡng CPU, số Pod tối thiểu, lịch chạy).
2. Apply cả thư mục.
3. Ghi kết quả `kubectl get hpa,pdb,cronjob -o name` của namespace `ledger-04` vào `/opt/course/4/applied.txt`.

Không cần metrics-server cho bài này.
@@setup
```bash
kubectl create namespace ledger-04
kubectl -n ledger-04 create deployment ledger-api --image=nginx:1.27-alpine --replicas=2
sudo mkdir -p /opt/course/4/legacy && sudo chown -R "$USER" /opt/course/4
cat > /opt/course/4/legacy/hpa.yaml <<'EOF'
apiVersion: autoscaling/v2beta1
kind: HorizontalPodAutoscaler
metadata: {name: ledger-api, namespace: ledger-04}
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: ledger-api}
  minReplicas: 2
  maxReplicas: 5
  metrics:
  - type: Resource
    resource:
      name: cpu
      targetAverageUtilization: 60
EOF
cat > /opt/course/4/legacy/pdb.yaml <<'EOF'
apiVersion: policy/v1beta1
kind: PodDisruptionBudget
metadata: {name: ledger-api, namespace: ledger-04}
spec:
  minAvailable: 1
  selector:
    matchLabels: {app: ledger-api}
EOF
cat > /opt/course/4/legacy/cronjob.yaml <<'EOF'
apiVersion: batch/v1beta1
kind: CronJob
metadata: {name: ledger-sync, namespace: ledger-04}
spec:
  schedule: "*/15 * * * *"
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
          - name: sync
            image: busybox:1.36
            command: ["sh", "-c", "echo sync"]
EOF
```
@@solution
Apply cả thư mục để thấy hết lỗi một lượt, rồi xác nhận phiên bản hiện hành bằng `api-resources`.

```bash
kubectl apply -f /opt/course/4/legacy/
kubectl api-resources | grep -E 'horizontalpodautoscalers|poddisruptionbudgets|cronjobs'
```

PDB và CronJob ở bài này chỉ cần đổi `apiVersion`.

```bash
sed -i.bak 's#policy/v1beta1#policy/v1#' /opt/course/4/legacy/pdb.yaml
sed -i.bak 's#batch/v1beta1#batch/v1#' /opt/course/4/legacy/cronjob.yaml
```

HPA thì đổi cả cấu trúc: trong `autoscaling/v2`, `targetAverageUtilization` chuyển thành khối `target`. Sửa `hpa.yaml` thành như sau.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ledger-api
  namespace: ledger-04
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ledger-api
  minReplicas: 2
  maxReplicas: 5
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 60
```

```bash
kubectl apply -f /opt/course/4/legacy/
kubectl -n ledger-04 get hpa,pdb,cronjob -o name > /opt/course/4/applied.txt
```
@@check
```bash
cat /opt/course/4/applied.txt   # ba dòng: hpa ledger-api, pdb ledger-api, cronjob ledger-sync
kubectl -n ledger-04 get hpa ledger-api -o jsonpath='{.spec.metrics[0].resource.target.averageUtilization}'   # 60
kubectl -n ledger-04 get pdb ledger-api -o jsonpath='{.spec.minAvailable}'   # 1
kubectl -n ledger-04 get cronjob ledger-sync -o jsonpath='{.spec.schedule}'   # */15 * * * *
```
@@traps
- Chỉ đổi `apiVersion` của HPA thì bị báo trường lạ `targetAverageUtilization`: cấu trúc `metrics` của `autoscaling/v2` khác `v2beta1`.
- Đổi HPA sang `autoscaling/v1` với `targetCPUUtilizationPercentage` phải viết lại cả `spec` và không phải phiên bản hiện hành.
- `kubectl convert` là plugin phải cài thêm, đừng trông đợi nó có sẵn trên máy thi.
