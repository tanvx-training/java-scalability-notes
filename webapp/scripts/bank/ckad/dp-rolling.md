@@@ ckad-dp-rolling-01
comp: dp-rolling
level: 1
minutes: 3
title: Cập nhật image cho web tài liệu và ghi lại ReplicaSet mới
context: namespace `docs-site`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10
@@task
Deployment `handbook` trong namespace `docs-site` đang chạy 3 replica.

1. Cập nhật container `nginx` của Deployment sang image `nginx:1.27-alpine` và chờ rollout hoàn tất.
2. Ghi tên ReplicaSet đang phục vụ sau khi cập nhật vào tệp `/opt/course/11/replicaset.txt`.
@@setup
```bash
kubectl create namespace docs-site
kubectl -n docs-site create deployment handbook --image=nginx:1.27 --replicas=3
kubectl -n docs-site rollout status deployment/handbook
sudo mkdir -p /opt/course/11 && sudo chown "$USER" /opt/course/11
```
@@solution
Cập nhật bằng `set image`, chờ rollout rồi đọc dòng `NewReplicaSet` trong `describe`.

```bash
kubectl -n docs-site set image deployment/handbook nginx=nginx:1.27-alpine
kubectl -n docs-site rollout status deployment/handbook
kubectl -n docs-site describe deployment handbook \
  | awk '/^NewReplicaSet:/{print $2}' > /opt/course/11/replicaset.txt
```
@@check
```bash
kubectl -n docs-site get deployment handbook -o wide    # 3/3, nginx:1.27-alpine
kubectl -n docs-site get replicaset                     # ReplicaSet trong tệp có 3 Pod, ReplicaSet cũ 0
cat /opt/course/11/replicaset.txt                       # handbook-<hash>
```
@@traps
- Sau cập nhật có hai ReplicaSet; chép nhầm ReplicaSet cũ (0 replica) thì mất điểm.
- Sửa image trực tiếp trên ReplicaSet không có tác dụng lâu dài vì Deployment mới là nơi giữ template.

@@@ ckad-dp-rolling-02
comp: dp-rolling
level: 2
minutes: 5
title: Phát hành bản mới kèm ghi chú thay đổi trong lịch sử rollout
context: namespace `billing-api`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10
@@task
Deployment `invoice` trong namespace `billing-api` chạy 2 replica, container tên `nginx`.

1. Cập nhật image sang `nginx:1.27-alpine` và chờ rollout hoàn tất.
2. Ghi chú cho revision mới nội dung `switch to alpine image` sao cho nội dung này hiện ở cột `CHANGE-CAUSE` của lịch sử rollout.
3. Ghi chi tiết của revision mới (kết quả xem lịch sử cho riêng revision đó) vào tệp `/opt/course/12/revision.txt`.
@@setup
```bash
kubectl create namespace billing-api
kubectl -n billing-api create deployment invoice --image=nginx:1.27 --replicas=2
kubectl -n billing-api rollout status deployment/invoice
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
```
@@solution
Cột `CHANGE-CAUSE` lấy từ annotation `kubernetes.io/change-cause`. Đổi image trước để có revision mới, rồi mới gắn annotation vào Deployment.

```bash
kubectl -n billing-api set image deployment/invoice nginx=nginx:1.27-alpine
kubectl -n billing-api rollout status deployment/invoice
kubectl -n billing-api annotate deployment/invoice \
  kubernetes.io/change-cause="switch to alpine image"
kubectl -n billing-api rollout history deployment/invoice
kubectl -n billing-api rollout history deployment/invoice --revision=2 > /opt/course/12/revision.txt
```
@@check
```bash
kubectl -n billing-api rollout history deployment/invoice   # revision 2 có CHANGE-CAUSE "switch to alpine image"
cat /opt/course/12/revision.txt                             # revision #2, Image: nginx:1.27-alpine
```
@@traps
- Gắn annotation trước khi đổi image thì ghi chú dính vào revision 1, không mô tả đúng lần thay đổi này.
- Sai khoá annotation, ví dụ `change-cause` thiếu tiền tố `kubernetes.io/`, thì cột `CHANGE-CAUSE` vẫn là `<none>`.

@@@ ckad-dp-rolling-03
comp: dp-rolling
level: 1
minutes: 4
title: Giữ đủ công suất cho API định giá trong lúc cập nhật
context: namespace `pricing`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10
@@task
Deployment `quote` trong namespace `pricing` chạy 6 replica.

Cấu hình rolling update sao cho trong lúc cập nhật luôn có đủ 6 Pod sẵn sàng và có thể tạo thêm tối đa 2 Pod so với số mong muốn. Không đổi image.
@@setup
```bash
kubectl create namespace pricing
kubectl -n pricing create deployment quote --image=nginx:1.27 --replicas=6
kubectl -n pricing rollout status deployment/quote
```
@@solution
"Luôn đủ 6 Pod" nghĩa là `maxUnavailable: 0`, "thêm tối đa 2" là `maxSurge: 2`. Một lệnh patch là đủ.

```bash
kubectl -n pricing patch deployment quote \
  -p '{"spec":{"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":2,"maxUnavailable":0}}}}'
```
@@check
```bash
kubectl -n pricing get deployment quote -o jsonpath='{.spec.strategy}'   # RollingUpdate, maxSurge 2, maxUnavailable 0
kubectl -n pricing get deployment quote                                  # 6/6
```
@@traps
- Đảo hai giá trị (`maxSurge: 0`, `maxUnavailable: 2`) làm số Pod sẵn sàng tụt còn 4 trong lúc cập nhật.
- Ghi `"2"` trong dấu nháy thì giá trị thành chuỗi và bị từ chối, vì chuỗi ở đây phải là phần trăm như `25%`.

@@@ ckad-dp-rolling-04
comp: dp-rolling
level: 2
minutes: 6
title: Quay lại đúng phiên bản chạy tốt giữa nhiều revision
context: namespace `media-cdn`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10
@@task
Deployment `thumbs` trong namespace `media-cdn` đã qua nhiều lần cập nhật và bản hiện tại không chạy được.

1. Quay Deployment về revision đã chạy image `nginx:1.27-alpine`.
2. Ghi số của revision bạn đã chọn (số trước khi quay lại) vào tệp `/opt/course/13/revision.txt`.
3. Đảm bảo rollout hoàn tất với 3 replica.
@@setup
```bash
kubectl create namespace media-cdn
kubectl -n media-cdn create deployment thumbs --image=nginx:1.27 --replicas=3
kubectl -n media-cdn rollout status deployment/thumbs
kubectl -n media-cdn set image deployment/thumbs nginx=nginx:1.27-alpine
kubectl -n media-cdn rollout status deployment/thumbs
kubectl -n media-cdn set image deployment/thumbs nginx=httpd:2.4
kubectl -n media-cdn rollout status deployment/thumbs
kubectl -n media-cdn set image deployment/thumbs nginx=nginx:1.99-missing
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
```
@@solution
Xem danh sách revision rồi mở từng cái để tìm image cần; không dùng `undo` trần vì nó chỉ về revision liền trước (`httpd:2.4`).

```bash
kubectl -n media-cdn rollout history deployment/thumbs
kubectl -n media-cdn rollout history deployment/thumbs --revision=2
```

Revision 2 dùng `nginx:1.27-alpine`. Ghi số rồi quay về.

```bash
echo 2 > /opt/course/13/revision.txt
kubectl -n media-cdn rollout undo deployment/thumbs --to-revision=2
kubectl -n media-cdn rollout status deployment/thumbs
```
@@check
```bash
kubectl -n media-cdn get deployment thumbs -o wide      # 3/3, nginx:1.27-alpine
cat /opt/course/13/revision.txt                         # 2
kubectl -n media-cdn rollout history deployment/thumbs  # revision 2 biến mất, thành revision 5
```
@@traps
- `kubectl rollout undo` không có `--to-revision` đưa về `httpd:2.4`: Pod vẫn Ready nên dễ tưởng là đã xong.
- Sau khi quay lại, revision 2 được đánh số lại thành revision mới nhất; đề hỏi số trước khi quay lại.

@@@ ckad-dp-rolling-05
comp: dp-rolling
level: 2
minutes: 5
title: Rollout của dịch vụ thông báo đứng yên không hoàn tất
context: namespace `notify`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10, ckadbook-15
@@task
Lần cập nhật gần nhất của Deployment `mailer` trong namespace `notify` không hoàn tất. Đội phát triển muốn chạy bản `nginx:1.27-alpine`.

1. Ghi image (đầy đủ cả tag) mà cluster không kéo được vào tệp `/opt/course/14/broken-image.txt`.
2. Sửa Deployment để rollout hoàn tất với đúng bản mà đội phát triển muốn.
@@setup
```bash
kubectl create namespace notify
kubectl -n notify create deployment mailer --image=nginx:1.27 --replicas=4
kubectl -n notify rollout status deployment/mailer
kubectl -n notify set image deployment/mailer nginx=nginx:1.27-alpnie
sudo mkdir -p /opt/course/14 && sudo chown "$USER" /opt/course/14
```
@@solution
Xem trạng thái rollout, tìm Pod hỏng và đọc Events của nó.

```bash
kubectl -n notify rollout status deployment/mailer --timeout=10s
kubectl -n notify get pods
kubectl -n notify get deployment mailer -o wide
kubectl -n notify describe pods -l app=mailer | grep -i 'failed'
```

Pod mới ở `ImagePullBackOff` vì tag gõ sai. Ghi lại rồi đặt image đúng.

```bash
echo nginx:1.27-alpnie > /opt/course/14/broken-image.txt
kubectl -n notify set image deployment/mailer nginx=nginx:1.27-alpine
kubectl -n notify rollout status deployment/mailer
```
@@check
```bash
cat /opt/course/14/broken-image.txt              # nginx:1.27-alpnie
kubectl -n notify get deployment mailer -o wide  # 4/4, nginx:1.27-alpine
kubectl -n notify get pods                       # tất cả Running
```
@@traps
- `rollout undo` đưa về `nginx:1.27`, rollout xanh nhưng không phải bản đội phát triển yêu cầu.
- Xoá Pod đang lỗi không giúp gì: ReplicaSet tạo lại Pod với cùng image sai.

@@@ ckad-dp-rolling-06
comp: dp-rolling
level: 2
minutes: 7
title: Gộp nhiều thay đổi của dịch vụ báo cáo vào một lần phát hành
context: namespace `reporting`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10
@@task
Deployment `reports` trong namespace `reporting` (3 replica, container `nginx`) cần ba thay đổi:

1. Image `nginx:1.27-alpine`.
2. Biến môi trường `REPORT_FORMAT=csv`.
3. Requests `cpu: 50m`, `memory: 64Mi`; limits `memory: 128Mi`.

Cả ba thay đổi chỉ được tạo ra đúng một revision mới. Rollout phải hoàn tất và Deployment không ở trạng thái tạm dừng khi bạn làm xong.
@@setup
```bash
kubectl create namespace reporting
kubectl -n reporting create deployment reports --image=nginx:1.27 --replicas=3
kubectl -n reporting rollout status deployment/reports
```
@@solution
Tạm dừng rollout, sửa thoải mái, rồi tiếp tục: Deployment chỉ tạo một ReplicaSet cho template cuối cùng.

```bash
kubectl -n reporting rollout pause deployment/reports
kubectl -n reporting set image deployment/reports nginx=nginx:1.27-alpine
kubectl -n reporting set env deployment/reports REPORT_FORMAT=csv
kubectl -n reporting set resources deployment/reports -c nginx \
  --requests=cpu=50m,memory=64Mi --limits=memory=128Mi
kubectl -n reporting rollout resume deployment/reports
kubectl -n reporting rollout status deployment/reports
```
@@check
```bash
kubectl -n reporting rollout history deployment/reports     # chỉ có revision 1 và 2
kubectl -n reporting rollout history deployment/reports --revision=2   # đủ image, env, requests, limits
kubectl -n reporting get deployment reports -o jsonpath='{.spec.paused}'   # trống
kubectl -n reporting get deployment reports                 # 3/3
```
@@traps
- Quên `rollout resume` thì không Pod nào được cập nhật dù spec đã đổi.
- Không pause mà chạy ba lệnh liên tiếp sẽ sinh ba revision, sai yêu cầu.

@@@ ckad-dp-rolling-07
comp: dp-rolling
level: 1
minutes: 4
title: Pod của trang chào vẫn hiển thị cấu hình cũ
context: namespace `welcome`
docs: ConfigMaps | https://kubernetes.io/docs/concepts/configuration/configmap/
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10, ckadbook-19
@@task
Deployment `greeter` trong namespace `welcome` đọc biến môi trường `BANNER` từ ConfigMap `greeter-config`.

Đổi giá trị `BANNER` trong ConfigMap thành `spring-sale` và làm cho mọi Pod của `greeter` dùng giá trị mới bằng một lần rolling update. Không xoá Pod bằng tay, không đổi image.
@@setup
```bash
kubectl create namespace welcome
kubectl -n welcome create configmap greeter-config --from-literal=BANNER=winter-sale
kubectl -n welcome create deployment greeter --image=nginx:1.27 --replicas=3
kubectl -n welcome set env deployment/greeter --from=configmap/greeter-config
kubectl -n welcome rollout status deployment/greeter
```
@@solution
Biến môi trường chỉ được đọc khi container khởi động, nên sửa ConfigMap xong phải khởi động lại Deployment.

```bash
kubectl -n welcome patch configmap greeter-config -p '{"data":{"BANNER":"spring-sale"}}'
kubectl -n welcome rollout restart deployment/greeter
kubectl -n welcome rollout status deployment/greeter
```
@@check
```bash
kubectl -n welcome exec deployment/greeter -- printenv BANNER   # spring-sale
kubectl -n welcome rollout history deployment/greeter           # có thêm một revision
kubectl -n welcome get deployment greeter                       # 3/3
```
@@traps
- Chỉ sửa ConfigMap thì Pod đang chạy vẫn giữ giá trị cũ của biến môi trường.
- `rollout restart` chạy trước khi sửa ConfigMap thì Pod mới lại đọc giá trị cũ.

@@@ ckad-dp-rolling-08
comp: dp-rolling
level: 3
minutes: 10
title: Cập nhật của dịch vụ giỏ hàng bị kẹt trong namespace có hạn mức
context: namespace `cart-limited`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
docs: Resource Quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/
refs: ckadbook-10, ckadbook-18
@@task
Deployment `cart` trong namespace `cart-limited` (4 replica) vừa được cập nhật sang `nginx:1.27-alpine` nhưng rollout không tiến triển.

1. Tìm nguyên nhân.
2. Sửa để rollout hoàn tất với 4 replica chạy image mới.

Không được sửa hay xoá ResourceQuota, không giảm số replica. Trong lúc cập nhật được phép thiếu tối đa 1 Pod.
@@setup
```bash
kubectl create namespace cart-limited
kubectl -n cart-limited create deployment cart --image=nginx:1.27 --replicas=4
kubectl -n cart-limited patch deployment cart \
  -p '{"spec":{"strategy":{"rollingUpdate":{"maxSurge":1,"maxUnavailable":0}}}}'
kubectl -n cart-limited rollout status deployment/cart
kubectl -n cart-limited create quota pod-cap --hard=pods=4
sleep 5
kubectl -n cart-limited set image deployment/cart nginx=nginx:1.27-alpine
```
@@solution
Không có Pod mới nào xuất hiện, nên lỗi nằm ở bước tạo Pod: xem ReplicaSet mới và event của nó.

```bash
kubectl -n cart-limited get deployment,replicaset,pods
kubectl -n cart-limited get events --sort-by=.lastTimestamp
kubectl -n cart-limited describe quota pod-cap
```

Event `FailedCreate ... exceeded quota` cho thấy quota đã đầy 4/4, trong khi `maxSurge: 1`, `maxUnavailable: 0` bắt buộc tạo Pod thứ năm trước khi xoá Pod cũ. Đảo lại để xoá trước, tạo sau.

```bash
kubectl -n cart-limited patch deployment cart \
  -p '{"spec":{"strategy":{"rollingUpdate":{"maxSurge":0,"maxUnavailable":1}}}}'
kubectl -n cart-limited rollout status deployment/cart
```

ReplicaSet controller thử tạo lại theo chu kỳ tăng dần, nên Pod mới đầu tiên có thể mất một hai phút mới xuất hiện.
@@check
```bash
kubectl -n cart-limited get deployment cart -o wide      # 4/4, nginx:1.27-alpine, UP-TO-DATE 4
kubectl -n cart-limited get deployment cart -o jsonpath='{.spec.strategy.rollingUpdate}'   # maxSurge 0, maxUnavailable 1
kubectl -n cart-limited describe quota pod-cap           # hard vẫn là 4
```
@@traps
- Tìm lỗi bằng `describe pod` không ra gì vì Pod mới chưa hề được tạo; lý do nằm ở event của ReplicaSet.
- Đặt cả `maxSurge` và `maxUnavailable` bằng 0 bị API server từ chối.
- `rollout undo` làm rollout hết kẹt nhưng quay về image cũ, không đạt yêu cầu.

@@@ ckad-dp-rolling-09
comp: dp-rolling
level: 2
minutes: 6
title: Siết các tham số theo dõi rollout trước khi phát hành
context: namespace `inventory-rel`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10
@@task
Cấu hình Deployment `stock` trong namespace `inventory-rel` (3 replica, container `nginx`):

1. Pod mới phải Ready liên tục 10 giây mới được tính là available.
2. Rollout bị coi là thất bại nếu không tiến triển trong 120 giây.
3. Chỉ giữ lại 4 ReplicaSet cũ để rollback.
4. Sau đó cập nhật image sang `nginx:1.27-alpine` và chờ rollout hoàn tất.
@@setup
```bash
kubectl create namespace inventory-rel
kubectl -n inventory-rel create deployment stock --image=nginx:1.27 --replicas=3
kubectl -n inventory-rel rollout status deployment/stock
```
@@solution
Ba yêu cầu ứng với `minReadySeconds`, `progressDeadlineSeconds` và `revisionHistoryLimit`, đều nằm ngay dưới `spec` của Deployment. Tra tên bằng `kubectl explain deployment.spec` nếu quên.

```bash
kubectl -n inventory-rel patch deployment stock \
  -p '{"spec":{"minReadySeconds":10,"progressDeadlineSeconds":120,"revisionHistoryLimit":4}}'
kubectl -n inventory-rel set image deployment/stock nginx=nginx:1.27-alpine
kubectl -n inventory-rel rollout status deployment/stock
```
@@check
```bash
kubectl -n inventory-rel get deployment stock \
  -o jsonpath='{.spec.minReadySeconds} {.spec.progressDeadlineSeconds} {.spec.revisionHistoryLimit}'   # 10 120 4
kubectl -n inventory-rel get deployment stock -o wide    # 3/3 available, nginx:1.27-alpine
```
@@traps
- Đặt các trường này vào `spec.template.spec` là sai cấp; chúng thuộc `spec` của Deployment.
- `progressDeadlineSeconds` phải lớn hơn `minReadySeconds`, nếu không API server từ chối.
- Quá hạn `progressDeadlineSeconds` chỉ đánh dấu điều kiện `Progressing=False`, Deployment không tự rollback.

@@@ ckad-dp-rolling-10
comp: dp-rolling
level: 3
minutes: 10
title: Pod bản mới chạy nhưng không bao giờ sẵn sàng
context: namespace `auth-edge`
docs: Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10, ckadbook-14
@@task
Deployment `login` trong namespace `auth-edge` (3 replica) vừa được phát hành bản `nginx:1.27-alpine`, nhưng rollout không hoàn tất dù container ở trạng thái `Running`.

1. Ghi một dòng event cho thấy lý do Pod mới chưa sẵn sàng vào tệp `/opt/course/20/reason.txt`.
2. Sửa để rollout hoàn tất, vẫn dùng image `nginx:1.27-alpine` và vẫn giữ kiểm tra readiness.
@@setup
```bash
kubectl create namespace auth-edge
kubectl -n auth-edge create deployment login --image=nginx:1.27 --replicas=3
kubectl -n auth-edge patch deployment login \
  -p '{"spec":{"template":{"spec":{"containers":[{"name":"nginx","readinessProbe":{"httpGet":{"path":"/","port":80},"periodSeconds":5}}]}}}}'
kubectl -n auth-edge rollout status deployment/login
kubectl -n auth-edge patch deployment login \
  -p '{"spec":{"template":{"spec":{"containers":[{"name":"nginx","image":"nginx:1.27-alpine","readinessProbe":{"httpGet":{"port":8080}}}]}}}}'
sudo mkdir -p /opt/course/20 && sudo chown "$USER" /opt/course/20
```
@@solution
Tìm Pod `0/1 Running` rồi đọc Events của nó.

```bash
kubectl -n auth-edge get pods
kubectl -n auth-edge get events --sort-by=.lastTimestamp | grep -i readiness
```

Event báo probe bị từ chối kết nối ở cổng 8080, trong khi nginx lắng nghe cổng 80. Lưu dòng đó rồi sửa đúng cổng của probe.

```bash
kubectl -n auth-edge get events | grep 'Readiness probe failed' | head -n 1 > /opt/course/20/reason.txt
kubectl -n auth-edge edit deployment login
```

Trong `readinessProbe.httpGet`, đổi `port: 8080` thành `port: 80`, lưu lại và theo dõi rollout.

```bash
kubectl -n auth-edge rollout status deployment/login
```
@@check
```bash
cat /opt/course/20/reason.txt                          # có "Readiness probe failed" và 8080
kubectl -n auth-edge get deployment login -o wide      # 3/3, nginx:1.27-alpine
kubectl -n auth-edge get deployment login \
  -o jsonpath='{.spec.template.spec.containers[0].readinessProbe.httpGet.port}'   # 80
```
@@traps
- `rollout undo` đưa probe về đúng nhưng kéo theo image cũ `nginx:1.27`, sai yêu cầu.
- Xoá `readinessProbe` làm rollout xanh nhưng đề yêu cầu giữ kiểm tra, mất điểm.
- Sửa probe trên Pod đang chạy không được; phải sửa template của Deployment.
@@@ ckad-dp-rolling-11
comp: dp-rolling
level: 2
minutes: 7
title: Rolling update với maxSurge/maxUnavailable, pause và resume
context: namespace `sun`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
@@task
Làm việc trong namespace `sun` (tạo nếu chưa có). Deployment web cần chiến lược update không downtime (không pod cũ nào bị xóa trước khi pod mới Ready), và bạn phải tạm dừng rollout giữa chừng để kiểm tra trước khi cho chạy tiếp.

1. Tạo Deployment tên `web-rollout` dùng image `nginx:1.26-alpine`, `replicas: 4` trong namespace `sun`.
2. Cấu hình strategy `RollingUpdate` với `maxSurge: 1` và `maxUnavailable: 0`.
3. Update image sang `nginx:1.27-alpine`, ngay lập tức `pause` rollout và kiểm tra trạng thái đang dở dang (tồn tại cả pod cũ lẫn pod mới).
4. `resume` rollout, chờ hoàn tất, và xác nhận lịch sử rollout có 2 revision.
@@hints
- `maxUnavailable: 0` = luôn giữ đủ 4 pod Ready; `maxSurge: 1` = được phép dư tối đa 1 pod trong lúc update.
- Cặp lệnh cần nhớ: `kubectl rollout pause deploy/web-rollout` và `kubectl rollout resume deploy/web-rollout`.
- Xem lịch sử: `kubectl rollout history deploy/web-rollout -n sun`.
@@solution
Generate YAML và thêm strategy:

```bash
kubectl create ns sun
kubectl create deploy web-rollout --image=nginx:1.26-alpine --replicas=4 -n sun --dry-run=client -o yaml > deploy.yaml
```

YAML hoàn chỉnh (phần quan trọng là `strategy`):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-rollout
  namespace: sun
  labels:
    app: web-rollout
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: web-rollout
  template:
    metadata:
      labels:
        app: web-rollout
    spec:
      containers:
      - name: nginx
        image: nginx:1.26-alpine
```

Update image, pause giữa chừng rồi resume:

```bash
kubectl apply -f deploy.yaml
kubectl rollout status deploy/web-rollout -n sun      # chờ 4/4 Ready

kubectl set image deploy/web-rollout nginx=nginx:1.27-alpine -n sun
kubectl rollout pause deploy/web-rollout -n sun

kubectl get pods -n sun -l app=web-rollout            # thấy lẫn pod cũ + pod mới, rollout đứng yên
kubectl get rs -n sun                                 # 2 ReplicaSet, cái mới chưa scale hết

kubectl rollout resume deploy/web-rollout -n sun
kubectl rollout status deploy/web-rollout -n sun      # chạy tiếp đến khi hoàn tất
kubectl rollout history deploy/web-rollout -n sun
```
@@check
```bash
kubectl get deploy web-rollout -n sun -o jsonpath='{.spec.strategy.rollingUpdate}'
# {"maxSurge":1,"maxUnavailable":0}

kubectl rollout status deploy/web-rollout -n sun
# deployment "web-rollout" successfully rolled out

kubectl rollout history deploy/web-rollout -n sun
# REVISION 1 và 2

kubectl get deploy web-rollout -n sun -o jsonpath='{.spec.template.spec.containers[0].image}'
# nginx:1.27-alpine

kubectl get rs -n sun
# ReplicaSet cũ DESIRED = 0, ReplicaSet mới DESIRED = 4
```
@@traps
- Không `pause` ngay sau `set image` thì với 4 replica rollout xong trong vài giây, không còn trạng thái dở dang để kiểm.
- Giữ `maxUnavailable` mặc định 25% thì một Pod cũ bị xoá trước khi Pod mới Ready, trái yêu cầu không downtime.
