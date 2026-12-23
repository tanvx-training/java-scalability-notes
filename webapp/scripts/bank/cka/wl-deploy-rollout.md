@@@ cka-wl-deploy-rollout-01
comp: wl-deploy-rollout
level: 1
minutes: 4
title: Nâng image của một Deployment và ghi lại lý do thay đổi
context: namespace `shop-01`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckabook-11
@@task
Trong namespace `shop-01` có Deployment `storefront` đang chạy image `nginx:1.26`.

1. Cập nhật image của Deployment thành `nginx:1.27` và chờ rollout hoàn tất.
2. Ghi change-cause `upgrade nginx 1.27` cho revision mới để nó hiện trong lịch sử rollout.
3. Ghi toàn bộ lịch sử rollout của Deployment vào tệp `/opt/course/1/history.txt`.
@@setup
```bash
kubectl create namespace shop-01
kubectl -n shop-01 create deployment storefront --image=nginx:1.26 --replicas=3
kubectl -n shop-01 rollout status deployment/storefront
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
`kubectl set image` cần đúng tên container. `kubectl create deployment` đặt tên container theo tên image, ở đây là `nginx`; trong phòng thi hãy xem lại trước khi gõ.

```bash
kubectl -n shop-01 get deployment storefront -o wide
kubectl -n shop-01 set image deployment/storefront nginx=nginx:1.27
kubectl -n shop-01 rollout status deployment/storefront
```

Change-cause là annotation `kubernetes.io/change-cause` trên Deployment. Đặt nó sau khi đổi image thì annotation được gắn cho revision đang hiện hành.

```bash
kubectl -n shop-01 annotate deployment storefront kubernetes.io/change-cause="upgrade nginx 1.27"
kubectl -n shop-01 rollout history deployment/storefront > /opt/course/1/history.txt
```
@@check
```bash
kubectl -n shop-01 get deployment storefront -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'   # nginx:1.27
kubectl -n shop-01 get deployment storefront   # READY 3/3, UP-TO-DATE 3
cat /opt/course/1/history.txt                  # revision 2 có CHANGE-CAUSE là "upgrade nginx 1.27"
```
@@traps
- Đặt annotation change-cause trước khi đổi image thì nó được ghi vào revision cũ đang chạy, làm lịch sử của revision 1 bị sai.
- Ghi tệp lịch sử trước khi annotate sẽ cho cột CHANGE-CAUSE là `<none>` ở revision mới và mất điểm phần này.

@@@ cka-wl-deploy-rollout-02
comp: wl-deploy-rollout
level: 1
minutes: 3
title: Tạo lại toàn bộ Pod của một Deployment mà không đổi image
context: namespace `intranet`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckabook-11
@@task
Deployment `wiki` trong namespace `intranet` có 3 replica. Đội vận hành cần toàn bộ Pod được tạo lại để nạp lại cấu hình.

1. Tạo lại tất cả Pod của `wiki` theo cơ chế rolling update. Không xoá Pod thủ công, không đổi image và không đổi số replica.
2. Chờ quá trình hoàn tất, sau đó ghi lịch sử rollout của Deployment vào tệp `/opt/course/2/history.txt`.
@@setup
```bash
kubectl create namespace intranet
kubectl -n intranet create deployment wiki --image=nginx:1.27-alpine --replicas=3
kubectl -n intranet rollout status deployment/wiki
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
`kubectl rollout restart` thêm một annotation vào Pod template, nên Deployment tạo ReplicaSet mới và thay Pod dần theo strategy đang khai báo.

```bash
kubectl -n intranet rollout restart deployment/wiki
kubectl -n intranet rollout status deployment/wiki
kubectl -n intranet rollout history deployment/wiki > /opt/course/2/history.txt
```
@@check
```bash
kubectl -n intranet get pods                  # 3 Pod Running, AGE mới
kubectl -n intranet get deployment wiki -o jsonpath='{.spec.template.metadata.annotations}{"\n"}'   # có kubectl.kubernetes.io/restartedAt
cat /opt/course/2/history.txt                 # có revision 1 và 2
```
@@traps
- Xoá Pod bằng `kubectl delete pod` không tạo revision mới, làm trái yêu cầu và có thể khiến nhiều Pod ngừng phục vụ cùng lúc.
- `kubectl scale` về 0 rồi scale lại cũng tạo Pod mới nhưng gây gián đoạn hoàn toàn và đã đổi số replica trong lúc làm.

@@@ cka-wl-deploy-rollout-03
comp: wl-deploy-rollout
level: 2
minutes: 6
title: Quay Deployment về đúng phiên bản image cũ
context: namespace `pay-02`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckabook-11
@@task
Deployment `invoice` trong namespace `pay-02` đã được cập nhật nhiều lần và lần cập nhật gần nhất không chạy được.

1. Tìm revision trong lịch sử rollout có image `nginx:1.26`.
2. Đưa Deployment về đúng revision đó và chờ rollout hoàn tất.
3. Ghi số của revision bạn đã chọn (chỉ con số) vào tệp `/opt/course/3/revision.txt`.
@@setup
```bash
kubectl create namespace pay-02
kubectl -n pay-02 create deployment invoice --image=nginx:1.26 --replicas=3
kubectl -n pay-02 rollout status deployment/invoice
kubectl -n pay-02 set image deployment/invoice nginx=nginx:1.27
kubectl -n pay-02 rollout status deployment/invoice
kubectl -n pay-02 set image deployment/invoice nginx=nginx:1.27-khong-ton-tai
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Danh sách lịch sử không hiện image, nên phải xem chi tiết từng revision bằng `--revision`. `rollout undo` không kèm số chỉ quay về revision ngay trước, ở đây là `nginx:1.27`, không phải bản cần tìm.

```bash
kubectl -n pay-02 rollout history deployment/invoice
kubectl -n pay-02 rollout history deployment/invoice --revision=1
kubectl -n pay-02 rollout history deployment/invoice --revision=2
```

Revision 1 dùng `nginx:1.26`, quay về đúng revision đó rồi ghi số ra tệp.

```bash
kubectl -n pay-02 rollout undo deployment/invoice --to-revision=1
kubectl -n pay-02 rollout status deployment/invoice
echo 1 > /opt/course/3/revision.txt
```
@@check
```bash
kubectl -n pay-02 get deployment invoice -o wide     # IMAGES nginx:1.26, READY 3/3
kubectl -n pay-02 rollout history deployment/invoice # revision 1 đã chuyển thành revision 4
cat /opt/course/3/revision.txt                       # 1
```
@@traps
- Chạy `rollout undo` không có `--to-revision` sẽ về `nginx:1.27`: rollout thành công nhưng sai phiên bản đề yêu cầu.
- Sau khi undo, revision 1 biến mất khỏi lịch sử và xuất hiện lại với số 4. Hãy ghi lại số trước khi quay về.

@@@ cka-wl-deploy-rollout-04
comp: wl-deploy-rollout
level: 2
minutes: 6
title: Chỉnh chiến lược rolling update trước khi phát hành bản mới
context: namespace `checkout`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckabook-11
@@task
Deployment `cart-api` trong namespace `checkout` có 4 replica chạy `nginx:1.26`.

1. Cấu hình strategy `RollingUpdate` sao cho khi cập nhật luôn có đủ 4 Pod sẵn sàng và được tạo thêm tối đa 2 Pod.
2. Đặt `minReadySeconds` là `10` và chỉ giữ lại `5` ReplicaSet cũ.
3. Sau đó cập nhật image thành `nginx:1.27` và chờ rollout hoàn tất.
@@setup
```bash
kubectl create namespace checkout
kubectl -n checkout create deployment cart-api --image=nginx:1.26 --replicas=4
kubectl -n checkout rollout status deployment/cart-api
```
@@solution
Ba thiết lập nằm ở `spec`, ngoài Pod template, nên sửa chúng không tạo revision mới. Một lệnh `patch` nhanh và ít lỗi thụt dòng hơn sửa tay; dùng `kubectl edit` cũng được.

"Luôn đủ 4 Pod sẵn sàng" nghĩa là `maxUnavailable: 0`, còn "tạo thêm tối đa 2" là `maxSurge: 2`.

```bash
kubectl -n checkout patch deployment cart-api -p '{"spec":{"minReadySeconds":10,"revisionHistoryLimit":5,"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":2,"maxUnavailable":0}}}}'
kubectl -n checkout set image deployment/cart-api nginx=nginx:1.27
kubectl -n checkout rollout status deployment/cart-api
```
@@check
```bash
kubectl -n checkout get deployment cart-api -o jsonpath='{.spec.strategy.rollingUpdate}{"\n"}'   # maxSurge 2, maxUnavailable 0
kubectl -n checkout get deployment cart-api -o jsonpath='{.spec.minReadySeconds} {.spec.revisionHistoryLimit}{"\n"}'   # 10 5
kubectl -n checkout get deployment cart-api -o wide   # nginx:1.27, READY 4/4
```
@@traps
- Đảo hai giá trị (`maxSurge: 0`, `maxUnavailable: 2`) khiến rollout vẫn chạy nhưng số Pod sẵn sàng tụt còn 2, trái yêu cầu.
- Đặt `minReadySeconds` hay `revisionHistoryLimit` bên trong `spec.template.spec` là sai chỗ: hai trường này thuộc `spec` của Deployment.
- Đổi image trước rồi mới chỉnh strategy thì lần rollout đó đã chạy theo cấu hình cũ.

@@@ cka-wl-deploy-rollout-05
comp: wl-deploy-rollout
level: 2
minutes: 6
title: Gộp nhiều thay đổi của Deployment vào một lần rollout
context: namespace `media`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckabook-11
@@task
Deployment `thumbnailer` trong namespace `media` đang ở revision 1.

Thực hiện ba thay đổi sau sao cho chúng chỉ tạo ra đúng một revision mới (revision 2):

1. Đổi image thành `nginx:1.27`.
2. Đặt request `cpu=50m`, `memory=64Mi` và limit `memory=128Mi` cho container.
3. Thêm biến môi trường `THUMB_SIZE=256`.

Sau khi xong, Deployment phải ở trạng thái không bị tạm dừng và rollout đã hoàn tất.
@@setup
```bash
kubectl create namespace media
kubectl -n media create deployment thumbnailer --image=nginx:1.26 --replicas=2
kubectl -n media rollout status deployment/thumbnailer
```
@@solution
Khi Deployment đang pause, thay đổi Pod template không kích hoạt rollout. Sửa đủ cả ba thứ rồi resume thì chỉ có một ReplicaSet mới.

```bash
kubectl -n media rollout pause deployment/thumbnailer
kubectl -n media set image deployment/thumbnailer nginx=nginx:1.27
kubectl -n media set resources deployment/thumbnailer -c nginx \
  --requests=cpu=50m,memory=64Mi --limits=memory=128Mi
kubectl -n media set env deployment/thumbnailer THUMB_SIZE=256
kubectl -n media rollout resume deployment/thumbnailer
kubectl -n media rollout status deployment/thumbnailer
```
@@check
```bash
kubectl -n media rollout history deployment/thumbnailer   # chỉ có revision 1 và 2
kubectl -n media get deployment thumbnailer -o jsonpath='{.spec.template.spec.containers[0]}{"\n"}'   # image, resources, env đúng
kubectl -n media get deployment thumbnailer -o jsonpath='{.spec.paused}{"\n"}'   # trống
```
@@traps
- Quên `rollout resume`: Deployment trông đã sửa đúng nhưng Pod vẫn chạy bản cũ và bài không được tính.
- Chạy ba lệnh sửa mà không pause sẽ tạo nhiều revision, không đạt yêu cầu chỉ có revision 2.

@@@ cka-wl-deploy-rollout-06
comp: wl-deploy-rollout
level: 3
minutes: 9
title: Rollout của Deployment đứng giữa chừng sau lần cập nhật
context: namespace `catalog-09`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
docs: Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckabook-11, ckabook-21
@@task
Deployment `product-api` trong namespace `catalog-09` vừa được cập nhật lên `nginx:1.27` nhưng rollout không hoàn tất.

1. Tìm nguyên nhân và sửa để rollout hoàn tất với 4 Pod sẵn sàng.
2. Phải giữ image `nginx:1.27`; không được bỏ cơ chế kiểm tra sẵn sàng của Pod.
3. Ghi tên ReplicaSet đang phục vụ sau khi sửa vào tệp `/opt/course/6/rs.txt`.
@@setup
```bash
kubectl create namespace catalog-09
kubectl -n catalog-09 create deployment product-api --image=nginx:1.26 --replicas=4
kubectl -n catalog-09 rollout status deployment/product-api
kubectl -n catalog-09 patch deployment product-api -p '{"spec":{"template":{"spec":{"containers":[{"name":"nginx","image":"nginx:1.27","readinessProbe":{"httpGet":{"path":"/","port":8080},"periodSeconds":5}}]}}}}'
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
Xem trạng thái rollout và Pod trước. Pod của ReplicaSet mới ở `Running` nhưng `READY 0/1`, tức là image kéo được và container chạy, còn readiness probe chưa đạt.

```bash
kubectl -n catalog-09 get deployment,replicaset,pod
kubectl -n catalog-09 describe pod -l app=product-api | grep -E 'Readiness|Unhealthy'
```

Event báo kết nối tới cổng 8080 bị từ chối, trong khi nginx lắng nghe cổng 80. Sửa cổng của probe, không dùng `rollout undo` vì nó đưa cả image về bản cũ.

```bash
kubectl -n catalog-09 edit deployment product-api
```

Sửa đoạn probe của container `nginx` thành:

```yaml
readinessProbe:
  httpGet:
    path: /
    port: 80
  periodSeconds: 5
```

Chờ rollout xong, rồi lấy tên ReplicaSet còn replica khác 0.

```bash
kubectl -n catalog-09 rollout status deployment/product-api
kubectl -n catalog-09 get replicaset --no-headers | awk '$2 > 0 {print $1}' > /opt/course/6/rs.txt
```
@@check
```bash
kubectl -n catalog-09 get deployment product-api -o wide   # READY 4/4, UP-TO-DATE 4, nginx:1.27
kubectl -n catalog-09 get deployment product-api -o jsonpath='{.spec.template.spec.containers[0].readinessProbe.httpGet.port}{"\n"}'   # 80
cat /opt/course/6/rs.txt   # đúng một tên, là ReplicaSet có DESIRED 4
```
@@traps
- `kubectl rollout undo` làm Deployment xanh lại nhưng image quay về `nginx:1.26`, vi phạm yêu cầu giữ bản mới.
- Xoá Pod đang lỗi không giúp gì vì ReplicaSet mới tạo lại Pod từ cùng template có probe sai.
- Ghi tên Pod hoặc tên ReplicaSet cũ (đã về 0) vào tệp là sai; cần ReplicaSet đang có DESIRED 4.
