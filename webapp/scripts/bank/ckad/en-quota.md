@@@ ckad-en-quota-01
comp: en-quota
level: 1
minutes: 3
title: Đặt trần tài nguyên và số đối tượng cho namespace của một team
context: namespace `team-orion`
docs: Resource Quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/
refs: ckadbook-18
@@task
Tạo ResourceQuota `orion-quota` trong namespace `team-orion` với các giới hạn:

- Tối đa 6 Pod và 3 Deployment.
- Tổng `requests.cpu` là `1`, tổng `requests.memory` là `1Gi`.
- Tổng `limits.cpu` là `2`, tổng `limits.memory` là `2Gi`.
@@setup
```bash
kubectl create namespace team-orion
```
@@solution
`kubectl create quota` nhận toàn bộ giới hạn trong `--hard`. Deployment không có tên rút gọn như `pods`, nên đếm bằng cú pháp `count/<resource>.<group>`.

```bash
kubectl -n team-orion create quota orion-quota \
  --hard=pods=6,count/deployments.apps=3,requests.cpu=1,requests.memory=1Gi,limits.cpu=2,limits.memory=2Gi
```
@@check
```bash
kubectl -n team-orion describe quota orion-quota
# cột Hard: count/deployments.apps 3, limits.cpu 2, limits.memory 2Gi, pods 6, requests.cpu 1, requests.memory 1Gi
```
@@traps
- Viết `deployments=3` thay vì `count/deployments.apps=3` không tạo được giới hạn đếm Deployment.
- Quên `-n team-orion` thì quota nằm ở namespace hiện tại, chấm điểm coi như chưa làm và còn chặn nhầm workload khác.

@@@ ckad-en-quota-02
comp: en-quota
level: 2
minutes: 6
title: Worker không tạo được Pod trong namespace có quota
context: namespace `billing`
docs: Resource Quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/
refs: ckadbook-18
@@task
Deployment `invoice-worker` trong namespace `billing` cần 3 replica nhưng không có Pod nào được tạo.

Sửa Deployment để cả 3 Pod `Running`: mỗi container request `cpu: 100m`, `memory: 128Mi` và limit `cpu: 200m`, `memory: 256Mi`. Không sửa hay xoá ResourceQuota.
@@setup
```bash
kubectl create namespace billing
kubectl -n billing create quota billing-quota \
  --hard=pods=10,requests.cpu=600m,requests.memory=768Mi,limits.cpu=1200m,limits.memory=1536Mi
kubectl -n billing create deployment invoice-worker --image=busybox:1.36 --replicas=3 -- sleep 3600
```
@@solution
Khi quota giới hạn `requests.*` và `limits.*`, mọi Pod mới phải khai đủ các giá trị đó, nếu không sẽ bị từ chối lúc admission. Sự kiện của ReplicaSet cho thấy điều này.

```bash
kubectl -n billing describe rs -l app=invoice-worker   # failed quota: ... must specify ...
kubectl -n billing describe quota billing-quota
```

`kubectl set resources` sửa Pod template mà không cần mở trình soạn thảo, và tự kích hoạt rollout.

```bash
kubectl -n billing set resources deployment invoice-worker \
  --requests=cpu=100m,memory=128Mi --limits=cpu=200m,memory=256Mi
kubectl -n billing rollout status deployment invoice-worker
```
@@check
```bash
kubectl -n billing get deploy invoice-worker   # READY 3/3
kubectl -n billing describe quota billing-quota
# Used: pods 3, requests.cpu 300m, requests.memory 384Mi, limits.cpu 600m, limits.memory 768Mi
```
@@traps
- Chỉ khai `limits` thì request được lấy bằng limit, tổng request thành 600m và 768Mi: Pod vẫn chạy nhưng sai giá trị đề yêu cầu.
- `kubectl get pods` trả về rỗng và Deployment không hiện lỗi; nguyên nhân chỉ thấy ở sự kiện của ReplicaSet.

@@@ ckad-en-quota-03
comp: en-quota
level: 2
minutes: 6
title: Giá trị mặc định và trần tài nguyên cho container trong namespace
context: namespace `devbox`
docs: Limit Ranges | https://kubernetes.io/docs/concepts/policy/limit-range/
refs: ckadbook-18
@@task
1. Trong namespace `devbox`, tạo LimitRange `container-defaults` áp cho container:
   - request mặc định `cpu: 100m`, `memory: 128Mi`;
   - limit mặc định `cpu: 200m`, `memory: 256Mi`;
   - tối đa `cpu: 500m`, `memory: 512Mi`.
2. Sau đó tạo Pod `probe-box` (image `busybox:1.36`, chạy `sleep 3600`) không khai `resources`.
3. Ghi phần `resources` mà container của Pod thực sự nhận được (dạng JSON) vào `/opt/course/8/resources.json`.
@@setup
```bash
kubectl create namespace devbox
sudo mkdir -p /opt/course/8 && sudo chown "$USER" /opt/course/8
```
@@solution
LimitRange không có lệnh `kubectl create`, nên chép mẫu từ tài liệu rồi sửa. Trong đó `default` là limit mặc định, `defaultRequest` là request mặc định.

```bash
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: LimitRange
metadata:
  name: container-defaults
  namespace: devbox
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 100m
      memory: 128Mi
    default:
      cpu: 200m
      memory: 256Mi
    max:
      cpu: 500m
      memory: 512Mi
EOF
```

LimitRange điền giá trị lúc admission, nên Pod phải được tạo sau nó.

```bash
kubectl -n devbox run probe-box --image=busybox:1.36 -- sleep 3600
kubectl -n devbox get pod probe-box \
  -o jsonpath='{.spec.containers[0].resources}' > /opt/course/8/resources.json
```
@@check
```bash
cat /opt/course/8/resources.json
# limits cpu 200m, memory 256Mi; requests cpu 100m, memory 128Mi
kubectl -n devbox describe limitrange container-defaults   # Max 500m và 512Mi
```
@@traps
- Đảo `default` với `defaultRequest` làm request thành 200m và limit thành 100m; API server từ chối LimitRange vì request mặc định lớn hơn limit mặc định.
- Tạo Pod trước LimitRange thì Pod đó không được điền giá trị nào; phải xoá và tạo lại.

@@@ ckad-en-quota-04
comp: en-quota
level: 3
minutes: 10
title: Tăng số replica trong khi quota CPU gần cạn
context: namespace `render`
docs: Resource Quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
refs: ckadbook-18
@@task
Namespace `render` có ResourceQuota `render-quota` và hai Deployment: `thumbnailer` và `watermark`.

`thumbnailer` phải chạy đủ 4 replica `Running`. Hãy đặt `requests.cpu` của container trong `thumbnailer` bằng giá trị lớn nhất mà quota còn cho phép khi chia đều cho 4 Pod. Không đổi request memory, không sửa `watermark` và không sửa quota.
@@setup
```bash
kubectl create namespace render
kubectl -n render create quota render-quota --hard=pods=10,requests.cpu=1,requests.memory=1Gi
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: watermark
  namespace: render
spec:
  replicas: 1
  selector:
    matchLabels:
      app: watermark
  template:
    metadata:
      labels:
        app: watermark
    spec:
      containers:
      - name: watermark
        image: busybox:1.36
        command: ["sleep", "3600"]
        resources:
          requests:
            cpu: 200m
            memory: 128Mi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: thumbnailer
  namespace: render
spec:
  replicas: 2
  selector:
    matchLabels:
      app: thumbnailer
  template:
    metadata:
      labels:
        app: thumbnailer
    spec:
      containers:
      - name: thumbnailer
        image: busybox:1.36
        command: ["sleep", "3600"]
        resources:
          requests:
            cpu: 300m
            memory: 128Mi
EOF
```
@@solution
Trước hết xem quota còn bao nhiêu và `watermark` chiếm bao nhiêu. `watermark` dùng 200m, còn lại 800m cho 4 Pod của `thumbnailer`, tức 200m mỗi Pod.

```bash
kubectl -n render describe quota render-quota
kubectl -n render get pods -o 'custom-columns=NAME:.metadata.name,CPU:.spec.containers[0].resources.requests.cpu'
```

Giảm request trước rồi mới scale. Lúc này đã dùng 800m, Pod surge 200m vẫn vừa quota nên rollout chạy được.

```bash
kubectl -n render set resources deployment thumbnailer --requests=cpu=200m
kubectl -n render rollout status deployment thumbnailer
kubectl -n render scale deployment thumbnailer --replicas=4
kubectl -n render rollout status deployment thumbnailer
```
@@check
```bash
kubectl -n render get deploy                      # thumbnailer 4/4, watermark 1/1
kubectl -n render describe quota render-quota     # requests.cpu 1/1, requests.memory 640Mi/1Gi, pods 5
kubectl -n render get deploy thumbnailer -o jsonpath='{.spec.template.spec.containers[0].resources.requests}'
# cpu 200m, memory 128Mi
```
@@traps
- Chỉ `scale --replicas=4` thì request cũ 300m làm quota vượt, ReplicaSet báo `exceeded quota` và số Pod dừng ở 2.
- Chia cả `1` CPU cho 4 Pod ra 250m là quên phần `watermark` đang giữ; Pod cuối sẽ không tạo được.

@@@ ckad-en-quota-05
comp: en-quota
level: 2
minutes: 7
title: Manifest Pod bị từ chối vì chính sách tài nguyên của namespace
context: namespace `edge-cache`, tệp `/opt/course/10/cache.yaml`
docs: Limit Ranges | https://kubernetes.io/docs/concepts/policy/limit-range/
refs: ckadbook-18
@@task
Áp tệp `/opt/course/10/cache.yaml` vào cluster thì bị từ chối.

1. Ghi thông báo lỗi của API server vào `/opt/course/10/error.txt`.
2. Sửa tệp để Pod `cache` trong namespace `edge-cache` được nhận và `Running`. Giữ nguyên `requests.cpu`; mỗi giá trị vi phạm chỉ chỉnh tới giá trị hợp lệ gần nhất. Không thay đổi LimitRange.
@@setup
```bash
kubectl create namespace edge-cache
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: LimitRange
metadata:
  name: cache-limits
  namespace: edge-cache
spec:
  limits:
  - type: Container
    min:
      cpu: 50m
      memory: 64Mi
    max:
      cpu: 500m
      memory: 256Mi
    maxLimitRequestRatio:
      cpu: "2"
EOF
sudo mkdir -p /opt/course/10 && sudo chown "$USER" /opt/course/10
cat > /opt/course/10/cache.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: cache
  namespace: edge-cache
spec:
  containers:
  - name: cache
    image: redis:7
    resources:
      requests:
        cpu: 100m
        memory: 32Mi
      limits:
        cpu: 800m
        memory: 512Mi
EOF
```
@@solution
Lỗi đi ra stderr nên chuyển hướng bằng `2>`. Sau đó đọc LimitRange để thấy đủ mọi ràng buộc trước khi sửa.

```bash
kubectl apply -f /opt/course/10/cache.yaml 2> /opt/course/10/error.txt
cat /opt/course/10/error.txt
kubectl -n edge-cache describe limitrange cache-limits
```

`requests.memory` phải tối thiểu 64Mi, `limits.memory` tối đa 256Mi. `limits.cpu` vừa không quá 500m vừa không quá 2 lần request 100m, nên giá trị hợp lệ gần nhất là 200m. Sửa khối `resources` trong tệp thành:

```yaml
resources:
  requests:
    cpu: 100m
    memory: 64Mi
  limits:
    cpu: 200m
    memory: 256Mi
```

```bash
kubectl apply -f /opt/course/10/cache.yaml
```
@@check
```bash
kubectl -n edge-cache get pod cache   # Running
kubectl -n edge-cache get pod cache -o jsonpath='{.spec.containers[0].resources}'
# requests 100m và 64Mi, limits 200m và 256Mi
cat /opt/course/10/error.txt          # có chữ forbidden
```
@@traps
- Hạ `limits.cpu` về `max` 500m vẫn bị từ chối vì tỷ lệ limit/request là 5, lớn hơn `maxLimitRequestRatio` bằng 2.
- Dùng `>` thay vì `2>` thì tệp lỗi rỗng, vì thông báo từ chối được in ra stderr.
@@@ ckad-en-quota-06
comp: en-quota
level: 2
minutes: 7
title: ResourceQuota và LimitRange trong namespace
context: namespace `pluto`
docs: Resource Quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/
@@task
Làm việc trong namespace `pluto` (tạo nếu chưa có). Team platform muốn giới hạn tổng tài nguyên của namespace bằng ResourceQuota, đồng thời đặt default requests/limits qua LimitRange để pod không khai báo resources vẫn tạo được.

1. Tạo namespace `pluto` với ResourceQuota tên `rq-pluto`: `pods=5`, `requests.cpu=1`, `requests.memory=1Gi`, `limits.memory=2Gi`.
2. Tạo LimitRange tên `lr-pluto` (type `Container`): default limit `cpu: 200m, memory: 256Mi`; defaultRequest `cpu: 100m, memory: 128Mi`.
3. Tạo Pod `quota-pod` dùng image `nginx:1.27-alpine` KHÔNG khai báo resources — xác nhận pod được tự động gán default từ LimitRange.
4. Thử tạo Pod `greedy` request `cpu: 2` — xác nhận API server từ chối vì vượt quota.
@@hints
- Quota có lệnh imperative: `kubectl create quota rq-pluto --hard=... -n pluto`; LimitRange phải viết YAML.
- Khi namespace có quota trên `requests.*`, pod bắt buộc phải có requests — LimitRange default chính là thứ cứu các pod không khai báo.
- Lỗi vượt quota xuất hiện NGAY khi tạo (Forbidden), không phải lúc schedule.
@@solution
```bash
kubectl create ns pluto
kubectl create quota rq-pluto -n pluto \
  --hard=pods=5,requests.cpu=1,requests.memory=1Gi,limits.memory=2Gi
```

`lr.yaml` — LimitRange:

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: lr-pluto
  namespace: pluto
spec:
  limits:
  - type: Container
    default:              # limit mặc định
      cpu: 200m
      memory: 256Mi
    defaultRequest:       # request mặc định
      cpu: 100m
      memory: 128Mi
```

```bash
kubectl apply -f lr.yaml

# Pod không khai báo resources — vẫn tạo được nhờ LimitRange:
kubectl run quota-pod --image=nginx:1.27-alpine -n pluto
```

Pod `greedy` vượt quota (`greedy.yaml`):

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: greedy
  namespace: pluto
spec:
  containers:
  - name: greedy
    image: nginx:1.27-alpine
    resources:
      requests:
        cpu: "2"
```

```bash
kubectl apply -f greedy.yaml     # bị Forbidden — xem verify
```
@@check
```bash
kubectl describe quota rq-pluto -n pluto
# Used/Hard: pods 1/5, requests.cpu 100m/1, requests.memory 128Mi/1Gi, limits.memory 256Mi/2Gi

kubectl get pod quota-pod -n pluto -o jsonpath='{.spec.containers[0].resources}'
# {"limits":{"cpu":"200m","memory":"256Mi"},"requests":{"cpu":"100m","memory":"128Mi"}}
# ← default từ LimitRange được gán tự động

kubectl apply -f greedy.yaml
# Error from server (Forbidden): ... exceeded quota: rq-pluto,
# requested: requests.cpu=2, used: requests.cpu=100m, limited: requests.cpu=1
```
@@traps
- Tạo `quota-pod` trước khi có LimitRange thì bị từ chối, vì quota trên `requests.*` buộc mọi Pod phải khai requests.
- LimitRange chỉ áp cho Pod tạo sau nó; Pod đã chạy không được gán lại giá trị mặc định.
