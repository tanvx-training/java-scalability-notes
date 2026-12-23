@@@ ckad-ob-debug-01
comp: ob-debug
level: 1
minutes: 4
title: Pod của cửa hàng trực tuyến không khởi động được
context: namespace `shop-front`
docs: Debug Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
refs: ckadbook-15
@@task
Trong namespace `shop-front`, các Pod của Deployment `storefront` không lên được trạng thái Running.

1. Ghi các event của Pod trong namespace này vào tệp `/opt/course/211/events.txt` trước khi sửa.
2. Sửa Deployment để cả 2 replica Ready. Ứng dụng phải chạy nginx 1.27 bản alpine.
@@setup
```bash
kubectl create namespace shop-front
kubectl -n shop-front create deployment storefront --image=nginx:1.27-alpnie --replicas=2
sudo mkdir -p /opt/course/211 && sudo chown "$USER" /opt/course/211
```
@@solution
Trạng thái `ErrImagePull` hoặc `ImagePullBackOff` chỉ ra lỗi tải image; event cho biết tag nào không tồn tại.

```bash
kubectl -n shop-front get pods
kubectl -n shop-front get events --field-selector involvedObject.kind=Pod > /opt/course/211/events.txt
kubectl -n shop-front get deployment storefront -o wide
```

Tag bị gõ sai thành `1.27-alpnie`. Container do `kubectl create deployment` sinh ra có tên `nginx`.

```bash
kubectl -n shop-front set image deployment/storefront nginx=nginx:1.27-alpine
kubectl -n shop-front rollout status deployment/storefront
```
@@check
```bash
grep -i 'alpnie' /opt/course/211/events.txt      # có event không tải được image
kubectl -n shop-front get deployment storefront  # READY 2/2
kubectl -n shop-front get deployment storefront -o jsonpath='{.spec.template.spec.containers[0].image}'   # nginx:1.27-alpine
```
@@traps
- `set image` cần đúng tên container (`nginx`), không phải tên Deployment; ghi `storefront=...` sẽ báo không tìm thấy container.
- Sửa trực tiếp image của từng Pod không có tác dụng lâu dài: ReplicaSet vẫn giữ template cũ và Pod tạo mới lại lỗi.
@@@ ckad-ob-debug-02
comp: ob-debug
level: 1
minutes: 5
title: Kiểm tra tiến trình trong container không có shell
context: namespace `net-shim`
docs: Debug Running Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
refs: ckadbook-15
@@task
Trong namespace `net-shim`, Pod `gateway-shim` có container `shim` không chứa shell hay công cụ nào.

1. Gắn vào Pod đang chạy một ephemeral container tên `inspector`, image `busybox:1.36`, dùng chung process namespace với container `shim`, chạy lệnh `ps`.
2. Ghi output của lệnh đó vào tệp `/opt/course/212/processes.txt`.

Không xoá hay tạo lại Pod.
@@setup
```bash
kubectl create namespace net-shim
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: gateway-shim
  namespace: net-shim
spec:
  containers:
  - name: shim
    image: registry.k8s.io/pause:3.10
EOF
kubectl -n net-shim wait --for=condition=Ready pod/gateway-shim --timeout=90s
sudo mkdir -p /opt/course/212 && sudo chown "$USER" /opt/course/212
```
@@solution
`kubectl exec` không dùng được vì image không có shell. `kubectl debug` thêm ephemeral container vào Pod đang chạy; `--target` cho nó nhìn thấy tiến trình của container `shim`.

```bash
kubectl -n net-shim debug gateway-shim --image=busybox:1.36 -c inspector --target=shim -- ps
```

Lệnh `ps` chạy xong là container kết thúc, log của nó vẫn đọc được bằng `kubectl logs`.

```bash
sleep 5
kubectl -n net-shim logs gateway-shim -c inspector > /opt/course/212/processes.txt
```
@@check
```bash
cat /opt/course/212/processes.txt   # có tiến trình /pause
kubectl -n net-shim get pod gateway-shim \
  -o jsonpath='{.spec.ephemeralContainers[0].name} {.spec.ephemeralContainers[0].targetContainerName}'   # inspector shim
```
@@traps
- Thiếu `--target=shim` thì `ps` chỉ thấy tiến trình của chính ephemeral container, tệp kết quả không có `/pause`.
- Ephemeral container đã thêm thì không sửa hay gỡ được; đặt sai tên `inspector` thì phải thêm container mới, không đổi tên cái cũ.
- `--copy-to` tạo một Pod bản sao chứ không gắn vào Pod đang chạy như đề yêu cầu.
@@@ ckad-ob-debug-03
comp: ob-debug
level: 2
minutes: 7
title: Service danh mục sản phẩm không trả lời yêu cầu
context: namespace `catalog-svc-ns`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckadbook-21
@@task
Trong namespace `catalog-svc-ns`, Deployment `catalog` chạy nginx và được công bố qua Service `catalog-svc` cổng `80`. Gọi `http://catalog-svc` từ trong cluster không nhận được phản hồi.

1. Sửa lỗi sao cho gọi Service trả về trang của nginx. Không sửa Deployment, không đổi tên và cổng `80` của Service.
2. Ghi output của lệnh liệt kê EndpointSlice thuộc Service này (sau khi đã sửa) vào tệp `/opt/course/213/endpoints.txt`.
@@setup
```bash
kubectl create namespace catalog-svc-ns
kubectl -n catalog-svc-ns create deployment catalog --image=nginx:1.27 --replicas=2
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Service
metadata:
  name: catalog-svc
  namespace: catalog-svc-ns
spec:
  selector:
    app: catalogue
  ports:
  - port: 80
    targetPort: 8080
EOF
kubectl -n catalog-svc-ns rollout status deployment/catalog
sudo mkdir -p /opt/course/213 && sudo chown "$USER" /opt/course/213
```
@@solution
Đi từ Service xuống Pod: so selector của Service với label của Pod, rồi so `targetPort` với cổng ứng dụng nghe.

```bash
kubectl -n catalog-svc-ns get endpointslices -l kubernetes.io/service-name=catalog-svc
kubectl -n catalog-svc-ns describe service catalog-svc
kubectl -n catalog-svc-ns get pods --show-labels
```

Không có endpoint vì selector là `app=catalogue` còn Pod mang `app=catalog`. Ngoài ra `targetPort` là `8080` trong khi nginx nghe cổng `80`. Sửa cả hai.

```bash
kubectl -n catalog-svc-ns patch service catalog-svc \
  -p '{"spec":{"selector":{"app":"catalog"},"ports":[{"port":80,"targetPort":80}]}}'
kubectl -n catalog-svc-ns get endpointslices -l kubernetes.io/service-name=catalog-svc \
  > /opt/course/213/endpoints.txt
```
@@check
```bash
kubectl -n catalog-svc-ns run probe --rm -i --restart=Never --image=curlimages/curl:8.10.1 -- \
  curl -sS -m 5 http://catalog-svc            # thấy "Welcome to nginx!"
cat /opt/course/213/endpoints.txt             # cổng 80 và hai địa chỉ Pod
```
@@traps
- Chỉ sửa selector rồi dừng: đã có endpoint nhưng kết nối vẫn bị từ chối vì `targetPort` còn là `8080`.
- Lưu EndpointSlice trước khi sửa thì tệp không có địa chỉ Pod nào và không đạt yêu cầu.
@@@ ckad-ob-debug-04
comp: ob-debug
level: 2
minutes: 5
title: Dịch vụ sinh ảnh thu nhỏ đứng ở trạng thái Pending
context: namespace `media-thumb`
docs: Debug Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
refs: ckadbook-18
@@task
Trong namespace `media-thumb`, Pod của Deployment `thumbnailer` mãi ở trạng thái `Pending`.

1. Ghi thông báo event giải thích vì sao Pod chưa được xếp lịch vào tệp `/opt/course/214/reason.txt`.
2. Sửa Deployment để container `nginx` yêu cầu `100m` CPU và `64Mi` bộ nhớ. Pod phải Running.
@@setup
```bash
kubectl create namespace media-thumb
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: thumbnailer
  namespace: media-thumb
spec:
  replicas: 1
  selector:
    matchLabels:
      app: thumbnailer
  template:
    metadata:
      labels:
        app: thumbnailer
    spec:
      containers:
      - name: nginx
        image: nginx:1.27
        resources:
          requests:
            cpu: "100"
            memory: 64Mi
EOF
sudo mkdir -p /opt/course/214 && sudo chown "$USER" /opt/course/214
```
@@solution
Pod `Pending` chưa có container nào chạy nên không có log; nguyên nhân nằm trong event của scheduler.

```bash
kubectl -n media-thumb describe pod -l app=thumbnailer
kubectl -n media-thumb get events --field-selector reason=FailedScheduling \
  -o jsonpath='{.items[0].message}' > /opt/course/214/reason.txt
```

Thông báo có `Insufficient cpu`: request `100` nghĩa là 100 CPU, không phải 100 millicore.

```bash
kubectl -n media-thumb set resources deployment/thumbnailer -c nginx --requests=cpu=100m,memory=64Mi
kubectl -n media-thumb rollout status deployment/thumbnailer
```
@@check
```bash
cat /opt/course/214/reason.txt           # chứa "Insufficient cpu"
kubectl -n media-thumb get pods          # 1/1 Running
kubectl -n media-thumb get deployment thumbnailer \
  -o jsonpath='{.spec.template.spec.containers[0].resources.requests}'   # {"cpu":"100m","memory":"64Mi"}
```
@@traps
- `cpu: "100"` là 100 lõi; thiếu hậu tố `m` là nguyên nhân Pod không vừa node nào.
- Chạy `kubectl logs` trên Pod `Pending` không cho thông tin gì vì container chưa được tạo; hãy đọc event.
@@@ ckad-ob-debug-05
comp: ob-debug
level: 2
minutes: 6
title: Worker thanh toán không tạo được container
context: namespace `billing-run`
docs: Debug Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckadbook-19, ckadbook-15
@@task
Trong namespace `billing-run`, Pod của Deployment `invoice-worker` không chuyển sang Running. Secret `db-credentials` trong namespace này do đội khác quản lý và đang chứa giá trị đúng.

Sửa để Pod Running và biến môi trường `DB_PASSWORD` trong container nhận mật khẩu từ Secret. Không sửa hay tạo lại Secret, không viết mật khẩu trực tiếp vào Deployment.
@@setup
```bash
kubectl create namespace billing-run
kubectl -n billing-run create secret generic db-credentials --from-literal=db-password=s3cr3t-inv
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: invoice-worker
  namespace: billing-run
spec:
  replicas: 1
  selector:
    matchLabels:
      app: invoice-worker
  template:
    metadata:
      labels:
        app: invoice-worker
    spec:
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sh", "-c", "sleep 3600"]
        env:
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-credentials
              key: password
EOF
```
@@solution
Xem trạng thái và event của Pod trước, rồi đối chiếu với các key thật trong Secret.

```bash
kubectl -n billing-run get pods
kubectl -n billing-run describe pod -l app=invoice-worker
kubectl -n billing-run describe secret db-credentials
```

Pod ở `CreateContainerConfigError` vì không có key `password`; Secret chỉ có `db-password`. Sửa tham chiếu trong Deployment.

```bash
kubectl -n billing-run edit deployment invoice-worker
```

Đổi phần `env` của container thành:

```yaml
env:
- name: DB_PASSWORD
  valueFrom:
    secretKeyRef:
      name: db-credentials
      key: db-password
```

```bash
kubectl -n billing-run rollout status deployment/invoice-worker
```
@@check
```bash
kubectl -n billing-run get pods                                            # 1/1 Running
kubectl -n billing-run exec deployment/invoice-worker -- printenv DB_PASSWORD   # s3cr3t-inv
```
@@traps
- Đổi tên biến thay vì đổi `key`: tên biến `DB_PASSWORD` phải giữ nguyên, chỉ `secretKeyRef.key` sai.
- Thêm `optional: true` làm Pod chạy được nhưng `DB_PASSWORD` không được đặt, ứng dụng vẫn không có mật khẩu.
@@@ ckad-ob-debug-06
comp: ob-debug
level: 3
minutes: 10
title: API cấu hình không bao giờ sẵn sàng nhận lưu lượng
context: namespace `cfg-hub`
docs: Debug Init Containers | https://kubernetes.io/docs/tasks/debug/debug-application/debug-init-containers/
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
refs: ckadbook-15, ckadbook-14
@@task
Trong namespace `cfg-hub` có Deployment `settings-db` (redis, cổng `6379`) và Deployment `settings-api` (nginx, cổng `80`). Pod của `settings-api` không bao giờ Ready.

Tìm và sửa mọi nguyên nhân để cả 2 replica của `settings-api` Ready. Không xoá init container, không xoá probe và không đổi image. Ứng dụng phải truy cập cơ sở dữ liệu bằng tên DNS `settings-db`.
@@setup
```bash
kubectl create namespace cfg-hub
kubectl -n cfg-hub create deployment settings-db --image=redis:7
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: settings-api
  namespace: cfg-hub
spec:
  replicas: 2
  selector:
    matchLabels:
      app: settings-api
  template:
    metadata:
      labels:
        app: settings-api
    spec:
      initContainers:
      - name: wait-db
        image: busybox:1.36
        command: ["sh", "-c", "until nc -z -w 2 settings-db 6379; do echo 'waiting for settings-db:6379'; sleep 2; done"]
      containers:
      - name: api
        image: nginx:1.27
        readinessProbe:
          tcpSocket:
            port: 8080
          periodSeconds: 5
EOF
```
@@solution
Pod đang `Init:0/1`, nên đọc log của init container trước.

```bash
kubectl -n cfg-hub get pods
kubectl -n cfg-hub logs deployment/settings-api -c wait-db
kubectl -n cfg-hub get service
```

Init container chờ tên `settings-db` nhưng namespace không có Service nào. Tạo Service cho Deployment cơ sở dữ liệu.

```bash
kubectl -n cfg-hub expose deployment settings-db --port=6379
sleep 30
kubectl -n cfg-hub get pods
```

Sau đó Pod chuyển sang `Running` nhưng vẫn `0/1`. Đây là lỗi thứ hai: event báo readiness probe bị từ chối kết nối ở cổng `8080`, trong khi nginx nghe cổng `80`.

```bash
kubectl -n cfg-hub describe pod -l app=settings-api
kubectl -n cfg-hub patch deployment settings-api --type=json \
  -p '[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/tcpSocket/port","value":80}]'
kubectl -n cfg-hub rollout status deployment/settings-api
```
@@check
```bash
kubectl -n cfg-hub get deployment settings-api     # READY 2/2
kubectl -n cfg-hub get service settings-db         # cổng 6379/TCP
kubectl -n cfg-hub get endpointslices -l kubernetes.io/service-name=settings-db   # có địa chỉ Pod redis
```
@@traps
- Sửa xong lỗi init container rồi dừng: Pod hiện `Running` nhưng `0/1`, vẫn chưa nhận lưu lượng.
- Tạo Service tên khác `settings-db` (hoặc ở namespace khác) thì init container vẫn không phân giải được tên và kẹt mãi.
@@@ ckad-ob-debug-07
comp: ob-debug
level: 1
minutes: 5
title: Sửa Deployment hỏng bằng rollout undo
context: namespace `venus`
docs: Debug Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
@@task
Làm việc trong namespace `venus` (tạo nếu chưa có). Mô phỏng sự cố thường gặp trong đề thi: một lần update image sai khiến Deployment kẹt rollout — nhiệm vụ của bạn là quan sát triệu chứng rồi rollback.

1. Tạo Deployment `api` dùng image `nginx:1.26-alpine`, `replicas: 3` trong namespace `venus` và chờ tất cả pod Ready.
2. Mô phỏng lỗi: update image của Deployment sang `nginx:1.99-nonexist`.
3. Quan sát: pod mới bị `ErrImagePull`/`ImagePullBackOff`, rollout kẹt không hoàn thành.
4. Rollback về revision trước đó và xác nhận cả 3 pod Ready trở lại với image `nginx:1.26-alpine`.
@@hints
- `kubectl describe pod <pod-lỗi> -n venus` — đọc phần Events ở cuối để thấy lý do pull image thất bại.
- `kubectl rollout undo deploy/api -n venus` quay về revision liền trước.
@@solution
```bash
kubectl create ns venus
kubectl create deploy api --image=nginx:1.26-alpine --replicas=3 -n venus
kubectl rollout status deploy/api -n venus            # chờ: successfully rolled out

# Mô phỏng lỗi (container tên nginx do kubectl tự đặt theo image):
kubectl set image deploy/api nginx=nginx:1.99-nonexist -n venus

# Quan sát triệu chứng:
kubectl get pods -n venus                             # pod mới: ErrImagePull / ImagePullBackOff
kubectl describe pod -n venus -l app=api | tail -15   # Events: Failed to pull image "nginx:1.99-nonexist"
kubectl rollout status deploy/api -n venus            # kẹt: 1 out of 3 new replicas have been updated...

# Rollback:
kubectl rollout undo deploy/api -n venus
kubectl rollout status deploy/api -n venus            # successfully rolled out
```

Lưu ý: nhờ mặc định `maxUnavailable: 25%`, các pod cũ vẫn phục vụ trong lúc pod mới lỗi — đây là lý do rollout "kẹt" chứ không sập hẳn.
@@check
```bash
kubectl get pods -n venus -l app=api
# 3 pod STATUS = Running, READY = 1/1, không còn pod ImagePullBackOff

kubectl get deploy api -n venus -o jsonpath='{.spec.template.spec.containers[0].image}'
# nginx:1.26-alpine

kubectl rollout history deploy/api -n venus
# Có revision mới nhất (3) chính là bản rollback từ revision 1
```
@@traps
- Chạy `rollout undo` lần thứ hai là quay lại đúng revision hỏng, vì undo luôn trở về revision liền trước.
- Ngồi chờ `rollout status` của bản hỏng sẽ treo tới khi hết `progressDeadlineSeconds` (mặc định 10 phút); bấm Ctrl-C rồi xem Pod.
@@@ ckad-ob-debug-08
comp: ob-debug
level: 3
minutes: 8
title: Debug Pod CrashLoopBackOff từ manifest hỏng
context: namespace `neptune`, tệp `orders-api.yaml`
docs: Debug Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
@@task
Làm việc trong namespace `neptune` (tạo nếu chưa có). Một đồng nghiệp để lại manifest dưới đây (lưu thành file `orders-api.yaml`) nhưng Pod không bao giờ chạy ổn định. Hãy apply nguyên trạng, chẩn đoán và sửa TẤT CẢ các lỗi.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: orders-api
  namespace: neptune
spec:
  containers:
  - name: main
    image: busybox:1.99
    command: ["sh", "-c", "echo starting && slep 3600"]
```

1. Tạo namespace `neptune`, lưu manifest như đề bài thành `orders-api.yaml` và apply.
2. Chẩn đoán lỗi thứ nhất qua `kubectl describe` (trạng thái `ErrImagePull`/`ImagePullBackOff`) và sửa image về tag hợp lệ `busybox:1.36`.
3. Chẩn đoán lỗi thứ hai: Pod chuyển sang `CrashLoopBackOff` — dùng log của lần chạy đã crash để tìm nguyên nhân.
4. Sửa manifest và thay thế Pod sao cho trạng thái ổn định `Running`, container thực thi `sleep 3600`.
@@hints
- Quy trình chuẩn: `kubectl get pod` → `kubectl describe pod` (đọc Events) → `kubectl logs --previous`.
- `spec.containers[].command` của Pod là immutable — sửa file rồi `kubectl replace -f orders-api.yaml --force`.
- `sh: slep: not found` → exit code 127 → kubelet restart theo backoff → CrashLoopBackOff.
@@solution
**Bước 1 — apply và quan sát lỗi image:**

```bash
kubectl create ns neptune
kubectl apply -f orders-api.yaml
kubectl get pod orders-api -n neptune
# STATUS: ErrImagePull rồi ImagePullBackOff

kubectl describe pod orders-api -n neptune | tail -10
# Events: Failed to pull image "busybox:1.99": ... not found
```

Sửa image trong file thành `busybox:1.36` (image là field mutable nên có thể sửa nhanh bằng `kubectl set image pod/orders-api main=busybox:1.36 -n neptune`).

**Bước 2 — lỗi thứ hai lộ ra:**

```bash
kubectl get pod orders-api -n neptune
# STATUS: CrashLoopBackOff, RESTARTS tăng dần

kubectl logs orders-api -n neptune --previous
# starting
# sh: slep: not found        ← nguyên nhân: gõ nhầm "slep" thay vì "sleep"
```

**Bước 3 — sửa command (immutable → phải thay thế Pod):**

`orders-api.yaml` sau khi sửa cả 2 lỗi:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: orders-api
  namespace: neptune
spec:
  containers:
  - name: main
    image: busybox:1.36
    command: ["sh", "-c", "echo starting && sleep 3600"]
```

```bash
kubectl replace -f orders-api.yaml --force     # xóa pod cũ + tạo lại
```
@@check
```bash
kubectl get pod orders-api -n neptune
# STATUS = Running, READY = 1/1, RESTARTS = 0 (và không tăng sau 1-2 phút)

kubectl logs orders-api -n neptune
# starting

kubectl get pod orders-api -n neptune -o jsonpath='{.spec.containers[0].image}'
# busybox:1.36
```
@@traps
- `kubectl logs` không kèm `--previous` có thể rỗng vì container vừa khởi động lại; log của lần crash nằm ở lần chạy trước.
- Sửa `command` bằng `kubectl edit` bị từ chối khi lưu vì trường này bất biến trên Pod; phải sửa tệp rồi `replace --force`.
