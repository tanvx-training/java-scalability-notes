@@@ ckad-de-volumes-01
comp: de-volumes
level: 1
minutes: 4
title: Vùng đệm trong RAM có giới hạn dung lượng cho Pod cache
context: namespace `vol-cache`
docs: Volumes - emptyDir | https://kubernetes.io/docs/concepts/storage/volumes/
refs: ckadbook-07, k8sbook-09
@@task
Trong namespace `vol-cache`, tạo Pod `session-cache` với một container `redis` (image `redis:7`).

Mount tại `/data` một volume tạm tên `fast` thoả cả hai điều kiện:

- Dữ liệu nằm trong bộ nhớ RAM (tmpfs), không ghi xuống đĩa của node.
- Dung lượng bị giới hạn ở `64Mi`.
@@setup
```bash
kubectl create namespace vol-cache
```
@@solution
Sinh khung Pod rồi thêm `emptyDir` với `medium: Memory` và `sizeLimit`.

```bash
kubectl -n vol-cache run session-cache --image=redis:7 --dry-run=client -o yaml > session-cache.yaml
```

Sửa tệp thành nội dung sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: session-cache
  namespace: vol-cache
spec:
  volumes:
  - name: fast
    emptyDir:
      medium: Memory
      sizeLimit: 64Mi
  containers:
  - name: redis
    image: redis:7
    volumeMounts:
    - name: fast
      mountPath: /data
```

```bash
kubectl apply -f session-cache.yaml
```
@@check
```bash
kubectl -n vol-cache get pod session-cache                                     # Running
kubectl -n vol-cache exec session-cache -c redis -- df -h /data                # Filesystem là tmpfs
kubectl -n vol-cache get pod session-cache -o jsonpath='{.spec.volumes[?(@.name=="fast")].emptyDir}'   # medium Memory, sizeLimit 64Mi
```
@@traps
- Chỉ đặt `sizeLimit` mà quên `medium: Memory` thì volume nằm trên đĩa của node, Pod vẫn `Running` nên rất dễ bỏ sót.
- Tên container do `kubectl run` sinh ra trùng tên Pod; đề đòi container tên `redis` nên phải sửa.

@@@ ckad-de-volumes-02
comp: de-volumes
level: 1
minutes: 5
title: Xin dung lượng bằng PVC và ghi dữ liệu từ một Pod
context: namespace `vol-media`
docs: Configure a Pod to Use a PersistentVolume for Storage | https://kubernetes.io/docs/tasks/configure-pod-container/configure-persistent-volume-storage/
refs: ckadbook-07, k8sbook-10
@@task
Cluster đã có một StorageClass mặc định. Trong namespace `vol-media`:

1. Tạo PersistentVolumeClaim `media-pvc`, dung lượng `500Mi`, chế độ truy cập `ReadWriteOnce`, dùng StorageClass mặc định.
2. Tạo Pod `media-writer` (image `busybox:1.36`) mount PVC tại `/media`, khi khởi động ghi chuỗi `uploaded` vào `/media/status.txt` rồi ngủ `3600` giây.
@@setup
Cần cluster có StorageClass mặc định (kind và minikube có sẵn).

```bash
kubectl create namespace vol-media
```
@@solution
PVC không có lệnh imperative, nên viết YAML ngắn. Không khai `storageClassName` thì StorageClass mặc định được áp dụng.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: media-pvc
  namespace: vol-media
spec:
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 500Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: media-writer
  namespace: vol-media
spec:
  volumes:
  - name: media
    persistentVolumeClaim:
      claimName: media-pvc
  containers:
  - name: media-writer
    image: busybox:1.36
    command: ["sh", "-c", "echo uploaded > /media/status.txt && sleep 3600"]
    volumeMounts:
    - name: media
      mountPath: /media
```

Lưu thành `media.yaml` rồi áp dụng.

```bash
kubectl apply -f media.yaml
```
@@check
```bash
kubectl -n vol-media get pvc media-pvc                               # Bound, có tên StorageClass
kubectl -n vol-media get pod media-writer                            # Running
kubectl -n vol-media exec media-writer -- cat /media/status.txt      # uploaded
```
@@traps
- Ghi `storageClassName: ""` là yêu cầu không dùng StorageClass nào, PVC sẽ `Pending` chứ không lấy class mặc định.
- PVC `Pending` trước khi có Pod là bình thường với class có `volumeBindingMode: WaitForFirstConsumer`; đừng đổi class vì thấy vậy.

@@@ ckad-de-volumes-03
comp: de-volumes
level: 1
minutes: 4
title: Sắp xếp PersistentVolume theo dung lượng và giữ lại volume lớn nhất
context: toàn cluster, các PersistentVolume có nhãn `team=archive`
docs: Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
refs: ckadbook-07
@@task
Cluster có một số PersistentVolume mang nhãn `team=archive`.

1. Ghi tên các PersistentVolume đó vào tệp `/opt/course/12/pv.txt`, mỗi dòng một tên, sắp xếp theo dung lượng tăng dần.
2. Đổi reclaim policy của PersistentVolume có dung lượng lớn nhất trong nhóm thành `Retain`.
@@setup
```bash
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
for pair in arc-alpha:5Gi arc-bravo:1Gi arc-charlie:2Gi; do
kubectl apply -f - <<EOF
apiVersion: v1
kind: PersistentVolume
metadata:
  name: ${pair%:*}
  labels:
    team: archive
spec:
  capacity:
    storage: ${pair#*:}
  accessModes: ["ReadWriteOnce"]
  persistentVolumeReclaimPolicy: Delete
  storageClassName: archive-static
  hostPath:
    path: /srv/${pair%:*}
EOF
done
```
@@solution
`--sort-by` sắp theo trường dung lượng, `custom-columns` lấy riêng tên. Dòng cuối của kết quả là volume lớn nhất.

```bash
kubectl get pv -l team=archive --sort-by=.spec.capacity.storage \
  --no-headers -o custom-columns=NAME:.metadata.name > /opt/course/12/pv.txt
cat /opt/course/12/pv.txt
kubectl patch pv arc-alpha -p '{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}'
```
@@check
```bash
cat /opt/course/12/pv.txt      # arc-bravo, arc-charlie, arc-alpha, mỗi tên một dòng
kubectl get pv -l team=archive # arc-alpha có RECLAIM POLICY Retain, hai volume còn lại Delete
```
@@traps
- Quên `--no-headers` thì tệp có thêm dòng tiêu đề `NAME` và bị chấm sai.
- Không có `--sort-by=.spec.capacity.storage` thì danh sách ra theo tên, khác thứ tự dung lượng mà đề yêu cầu.

@@@ ckad-de-volumes-04
comp: de-volumes
level: 2
minutes: 7
title: Cấp volume tĩnh trên node cho web server
context: namespace `vol-ledger`
docs: Configure a Pod to Use a PersistentVolume for Storage | https://kubernetes.io/docs/tasks/configure-pod-container/configure-persistent-volume-storage/
refs: ckadbook-07, k8sbook-10
@@task
1. Tạo PersistentVolume `ledger-pv`: dung lượng `1Gi`, `ReadWriteOnce`, `storageClassName` là `manual`, kiểu `hostPath` tại `/srv/ledger-data`.
2. Trong namespace `vol-ledger`, tạo PersistentVolumeClaim `ledger-pvc` xin `500Mi`, `ReadWriteOnce`, sao cho nó bind vào `ledger-pv`.
3. Tạo Pod `ledger` (image `nginx:1.27`) trong `vol-ledger`, mount PVC tại `/usr/share/nginx/html`.
@@setup
```bash
kubectl create namespace vol-ledger
```
@@solution
PV và PVC khớp nhau qua `storageClassName`, chế độ truy cập và dung lượng. Chỉ định thêm `volumeName` để chắc chắn bind đúng volume.

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: ledger-pv
spec:
  capacity:
    storage: 1Gi
  accessModes: ["ReadWriteOnce"]
  storageClassName: manual
  hostPath:
    path: /srv/ledger-data
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: ledger-pvc
  namespace: vol-ledger
spec:
  storageClassName: manual
  volumeName: ledger-pv
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 500Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: ledger
  namespace: vol-ledger
spec:
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: ledger-pvc
  containers:
  - name: nginx
    image: nginx:1.27
    volumeMounts:
    - name: data
      mountPath: /usr/share/nginx/html
```

Lưu thành `ledger.yaml` rồi áp dụng.

```bash
kubectl apply -f ledger.yaml
```
@@check
```bash
kubectl get pv ledger-pv                              # Bound, CLAIM vol-ledger/ledger-pvc
kubectl -n vol-ledger get pvc ledger-pvc              # Bound, VOLUME ledger-pv, CAPACITY 1Gi
kubectl -n vol-ledger get pod ledger                  # Running
```
@@traps
- Bỏ `storageClassName: manual` ở PVC thì StorageClass mặc định được gán và PVC không thể bind vào `ledger-pv`.
- PV là tài nguyên cấp cluster, không có `namespace`; chỉ PVC và Pod nằm trong `vol-ledger`.

@@@ ckad-de-volumes-05
comp: de-volumes
level: 2
minutes: 7
title: Ổ nháp riêng được cấp và thu hồi theo vòng đời Pod
context: namespace `vol-render`
docs: Ephemeral Volumes | https://kubernetes.io/docs/concepts/storage/ephemeral-volumes/
refs: ckadbook-07
@@task
Trong namespace `vol-render`, tạo Pod `transcoder` (image `busybox:1.36`, chạy `sleep 3600`) có ổ nháp mount tại `/scratch` với yêu cầu:

- Dung lượng `200Mi`, `ReadWriteOnce`, cấp phát động bằng StorageClass mặc định.
- PVC của ổ này do Kubernetes tự tạo theo Pod và tự bị xoá khi Pod bị xoá. Không tạo PVC riêng bằng tay.
- Volume trong Pod tên `scratch`.

Sau khi Pod chạy, ghi tên PVC được tạo ra vào `/opt/course/14/pvc.txt`.
@@setup
Cần cluster có StorageClass mặc định (kind và minikube có sẵn).

```bash
kubectl create namespace vol-render
sudo mkdir -p /opt/course/14 && sudo chown "$USER" /opt/course/14
```
@@solution
Đây là generic ephemeral volume: khai `ephemeral.volumeClaimTemplate` ngay trong Pod. PVC được đặt tên `<tên Pod>-<tên volume>`.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: transcoder
  namespace: vol-render
spec:
  volumes:
  - name: scratch
    ephemeral:
      volumeClaimTemplate:
        spec:
          accessModes: ["ReadWriteOnce"]
          resources:
            requests:
              storage: 200Mi
  containers:
  - name: transcoder
    image: busybox:1.36
    command: ["sleep", "3600"]
    volumeMounts:
    - name: scratch
      mountPath: /scratch
```

Lưu thành `transcoder.yaml`, áp dụng rồi ghi tên PVC.

```bash
kubectl apply -f transcoder.yaml
kubectl -n vol-render wait --for=condition=Ready pod/transcoder --timeout=90s
kubectl -n vol-render get pvc
echo transcoder-scratch > /opt/course/14/pvc.txt
```
@@check
```bash
kubectl -n vol-render get pvc transcoder-scratch                                                   # Bound, 200Mi
kubectl -n vol-render get pvc transcoder-scratch -o jsonpath='{.metadata.ownerReferences[0].kind}' # Pod
cat /opt/course/14/pvc.txt                                                                         # transcoder-scratch
```
@@traps
- `emptyDir` không tạo PVC nào và không xin được dung lượng từ StorageClass, nên không đạt yêu cầu.
- `volumeClaimTemplate` nằm dưới `ephemeral` và chứa `spec` bên trong; đặt `accessModes` ngay dưới template thì API từ chối.

@@@ ckad-de-volumes-06
comp: de-volumes
level: 2
minutes: 6
title: Thêm một tệp cấu hình vào thư mục mà không che các tệp sẵn có
context: namespace `vol-portal`
docs: Volumes - subPath | https://kubernetes.io/docs/concepts/storage/volumes/
refs: ckadbook-07, ckadbook-19
@@task
Deployment `portal` trong namespace `vol-portal` chạy `nginx:1.27`. ConfigMap `portal-extra` có sẵn, chứa khoá `status.html`.

Sửa Deployment để tệp `status.html` từ ConfigMap xuất hiện tại `/usr/share/nginx/html/status.html`, trong khi trang `index.html` mặc định của image vẫn còn nguyên.
@@setup
```bash
kubectl create namespace vol-portal
kubectl -n vol-portal create configmap portal-extra --from-literal=status.html='portal ok'
kubectl -n vol-portal create deployment portal --image=nginx:1.27
```
@@solution
Mount cả ConfigMap vào thư mục sẽ che `index.html`, nên mount đúng một tệp bằng `subPath`.

```bash
kubectl -n vol-portal edit deployment portal
```

Thêm vào container `nginx`:

```yaml
volumeMounts:
- name: extra
  mountPath: /usr/share/nginx/html/status.html
  subPath: status.html
```

Thêm vào `spec.template.spec`, ngang hàng với `containers`:

```yaml
volumes:
- name: extra
  configMap:
    name: portal-extra
```

```bash
kubectl -n vol-portal rollout status deployment portal
```
@@check
```bash
kubectl -n vol-portal exec deploy/portal -- curl -s http://127.0.0.1/status.html   # portal ok
kubectl -n vol-portal exec deploy/portal -- curl -s http://127.0.0.1/              # vẫn là trang Welcome to nginx!
```
@@traps
- Để `mountPath` là `/usr/share/nginx/html` thì toàn bộ thư mục bị thay bằng nội dung ConfigMap và `index.html` biến mất.
- Có `subPath` nhưng `mountPath` chỉ ghi thư mục thì kubelet phải đặt một tệp đè lên thư mục và container không tạo được; `mountPath` phải kết thúc bằng tên tệp.
- Tệp mount bằng `subPath` không tự cập nhật khi ConfigMap đổi; phải tạo lại Pod.

@@@ ckad-de-volumes-07
comp: de-volumes
level: 2
minutes: 8
title: Gộp cấu hình, token và nhãn Pod vào một thư mục duy nhất
context: namespace `vol-agent`
docs: Projected Volumes | https://kubernetes.io/docs/concepts/storage/projected-volumes/
refs: k8sbook-09
@@task
Namespace `vol-agent` có sẵn ConfigMap `agent-conf` (khoá `agent.yaml`) và Secret `agent-token` (khoá `token`).

Tạo Pod `agent` (image `busybox:1.36`, chạy `sleep 3600`), có nhãn `tier=edge`, với đúng một volume tên `bundle` mount chỉ đọc tại `/etc/agent`, chứa:

- `/etc/agent/config/agent.yaml` từ ConfigMap.
- `/etc/agent/secret/token` từ Secret, quyền tệp `0400`.
- `/etc/agent/meta/labels` chứa các nhãn của chính Pod.
@@setup
```bash
kubectl create namespace vol-agent
kubectl -n vol-agent create configmap agent-conf --from-literal=agent.yaml='interval: 30'
kubectl -n vol-agent create secret generic agent-token --from-literal=token=s3cr3t-agent
```
@@solution
Một volume `projected` gom được ConfigMap, Secret và downward API; `path` trong từng nguồn quyết định đường dẫn con.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: agent
  namespace: vol-agent
  labels:
    tier: edge
spec:
  volumes:
  - name: bundle
    projected:
      sources:
      - configMap:
          name: agent-conf
          items:
          - key: agent.yaml
            path: config/agent.yaml
      - secret:
          name: agent-token
          items:
          - key: token
            path: secret/token
            mode: 0400
      - downwardAPI:
          items:
          - path: meta/labels
            fieldRef:
              fieldPath: metadata.labels
  containers:
  - name: agent
    image: busybox:1.36
    command: ["sleep", "3600"]
    volumeMounts:
    - name: bundle
      mountPath: /etc/agent
      readOnly: true
```

Lưu thành `agent.yaml` rồi áp dụng.

```bash
kubectl apply -f agent.yaml
```
@@check
```bash
kubectl -n vol-agent exec agent -- cat /etc/agent/config/agent.yaml    # interval: 30
kubectl -n vol-agent exec agent -- cat /etc/agent/secret/token         # s3cr3t-agent
kubectl -n vol-agent exec agent -- ls -lL /etc/agent/secret/token      # -r--------
kubectl -n vol-agent exec agent -- cat /etc/agent/meta/labels          # tier="edge"
```
@@traps
- Trong `projected`, nguồn Secret dùng trường `name`, không phải `secretName` như volume kiểu `secret`; viết nhầm thì API từ chối.
- Khai ba volume riêng rồi mount chồng vào `/etc/agent` không đạt yêu cầu "một volume".

@@@ ckad-de-volumes-08
comp: de-volumes
level: 3
minutes: 10
title: Pod báo cáo kẹt Pending vì yêu cầu lưu trữ không được đáp ứng
context: namespace `vol-db`
docs: Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
refs: ckadbook-07, ckadbook-15
@@task
Pod `reports` trong namespace `vol-db` không khởi động được. PersistentVolume `reports-pv` được cấp riêng cho ứng dụng này và đang đúng.

Sửa để Pod `reports` chạy và dùng `reports-pv`. Không sửa, không xoá PersistentVolume. Giữ nguyên tên Pod, tên PVC, image và đường dẫn mount. Được phép tạo lại PVC và Pod.
@@setup
```bash
kubectl create namespace vol-db
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: PersistentVolume
metadata:
  name: reports-pv
spec:
  capacity:
    storage: 2Gi
  accessModes: ["ReadWriteOnce"]
  storageClassName: reports-sc
  hostPath:
    path: /srv/reports
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: reports-pvc
  namespace: vol-db
spec:
  storageClassName: report-sc
  accessModes: ["ReadWriteMany"]
  resources:
    requests:
      storage: 5Gi
---
apiVersion: v1
kind: Pod
metadata:
  name: reports
  namespace: vol-db
spec:
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: reports-pvc
  containers:
  - name: reports
    image: nginx:1.27-alpine
    volumeMounts:
    - name: data
      mountPath: /var/reports
EOF
```
@@solution
Đi từ Pod sang PVC rồi so PVC với PV. Một PVC chỉ bind được khi class, chế độ truy cập và dung lượng đều thoả.

```bash
kubectl -n vol-db describe pod reports
kubectl -n vol-db describe pvc reports-pvc
kubectl get pv reports-pv -o wide
```

Có ba chỗ lệch: class `report-sc` thay vì `reports-sc`, chế độ `ReadWriteMany` thay vì `ReadWriteOnce`, và xin `5Gi` trong khi PV chỉ có `2Gi`. Các trường này của PVC không sửa tại chỗ được, nên phải tạo lại PVC cùng tên. Pod chưa được gán node nên không giữ PVC cũ lại, và sẽ tự được lập lịch khi PVC mới bind.

Lưu PVC đã sửa thành `reports-pvc.yaml`.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: reports-pvc
  namespace: vol-db
spec:
  storageClassName: reports-sc
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 2Gi
```

```bash
kubectl replace --force -f reports-pvc.yaml
kubectl -n vol-db get pod reports -w
```
@@check
```bash
kubectl -n vol-db get pvc reports-pvc     # Bound, VOLUME reports-pv
kubectl -n vol-db get pod reports         # Running
kubectl get pv reports-pv                 # vẫn 2Gi, RWO, reports-sc; STATUS Bound
```
@@traps
- Chỉ sửa tên class rồi dừng: PVC vẫn `Pending` vì chế độ truy cập và dung lượng cũng không khớp.
- Dùng `kubectl edit pvc` để đổi class hay chế độ truy cập thì API từ chối; phải xoá và tạo lại PVC, giữ nguyên tên để Pod vẫn tham chiếu được.

@@@ ckad-de-volumes-09
comp: de-volumes
level: 3
minutes: 10
title: Gắn lại volume còn dữ liệu sau khi PVC cũ đã bị xoá
context: namespace `vol-shop`
docs: Persistent Volumes - Reclaiming | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
refs: ckadbook-07, k8sbook-10
@@task
PersistentVolume `orders-pv` (reclaim policy `Retain`) còn chứa tệp `orders.csv`, nhưng PVC từng dùng nó đã bị xoá.

Trong namespace `vol-shop`:

1. Tạo PVC `orders-new` (`1Gi`, `ReadWriteOnce`) bind vào đúng `orders-pv`, không làm mất dữ liệu và không tạo lại PV.
2. Tạo Pod `orders-restore` (image `busybox:1.36`, chạy `sleep 3600`) mount PVC đó tại `/data`.
@@setup
Dùng cluster một node (kind hoặc minikube mặc định) vì dữ liệu `hostPath` nằm trên đúng node đã ghi.

```bash
kubectl create namespace vol-shop
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: PersistentVolume
metadata:
  name: orders-pv
spec:
  capacity:
    storage: 1Gi
  accessModes: ["ReadWriteOnce"]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: keep
  hostPath:
    path: /srv/orders
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: orders-old
  namespace: vol-shop
spec:
  storageClassName: keep
  volumeName: orders-pv
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
---
apiVersion: v1
kind: Pod
metadata:
  name: seed
  namespace: vol-shop
spec:
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: orders-old
  containers:
  - name: seed
    image: busybox:1.36
    command: ["sh", "-c", "echo 'order-1001,paid' > /data/orders.csv && sleep 3600"]
    volumeMounts:
    - name: data
      mountPath: /data
EOF
kubectl -n vol-shop wait --for=condition=Ready pod/seed --timeout=90s
kubectl -n vol-shop delete pod seed --grace-period=1
kubectl -n vol-shop delete pvc orders-old
```
@@solution
PV ở trạng thái `Released` vẫn giữ `claimRef` trỏ tới PVC cũ nên không PVC nào bind được. Xoá `claimRef` để PV về `Available`; dữ liệu trên đĩa không bị đụng tới.

```bash
kubectl get pv orders-pv
kubectl patch pv orders-pv --type=json -p='[{"op":"remove","path":"/spec/claimRef"}]'
kubectl get pv orders-pv
```

Sau đó tạo PVC trỏ đích danh volume và Pod dùng nó.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: orders-new
  namespace: vol-shop
spec:
  storageClassName: keep
  volumeName: orders-pv
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
---
apiVersion: v1
kind: Pod
metadata:
  name: orders-restore
  namespace: vol-shop
spec:
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: orders-new
  containers:
  - name: restore
    image: busybox:1.36
    command: ["sleep", "3600"]
    volumeMounts:
    - name: data
      mountPath: /data
```

Lưu thành `restore.yaml` rồi áp dụng.

```bash
kubectl apply -f restore.yaml
```
@@check
```bash
kubectl get pv orders-pv                                          # Bound, CLAIM vol-shop/orders-new
kubectl -n vol-shop get pvc orders-new                            # Bound
kubectl -n vol-shop exec orders-restore -- cat /data/orders.csv   # order-1001,paid
```
@@traps
- Tạo PVC mới khi PV còn `Released` thì PVC `Pending` mãi dù class, dung lượng và chế độ truy cập đều khớp.
- Tạo PVC mà bỏ `storageClassName: keep` thì StorageClass mặc định được gán, lệch với class của PV và PVC không bind.
@@@ ckad-de-volumes-10
comp: de-volumes
level: 3
minutes: 8
title: PersistentVolume, PVC và mount vào Pod
context: namespace `earth`, PersistentVolume `pv-log`
docs: Volumes - emptyDir | https://kubernetes.io/docs/concepts/storage/volumes/
@@task
Làm việc trong namespace `earth` (tạo nếu chưa có). Ứng dụng ghi log cần lưu trữ bền vững: bạn phải tạo PersistentVolume kiểu hostPath, claim nó bằng PVC, và mount vào Pod. PV/PVC phải bind được với nhau (khớp accessModes, storageClassName, dung lượng).

1. Tạo PersistentVolume tên `pv-log` (PV là tài nguyên cluster, không thuộc namespace): capacity `100Mi`, accessModes `ReadWriteOnce`, `storageClassName: manual`, hostPath `/mnt/pv-log`.
2. Tạo PersistentVolumeClaim tên `pvc-log` trong namespace `earth`: request `50Mi`, accessModes `ReadWriteOnce`, `storageClassName: manual`.
3. Xác nhận PVC ở trạng thái `Bound` với PV `pv-log`.
4. Tạo Pod tên `log-writer` dùng image `busybox:1.36` chạy `sh -c 'while true; do date >> /data/out.log; sleep 5; done'`, mount PVC `pvc-log` vào đường dẫn `/data`.
@@hints
- Không có lệnh imperative cho PV/PVC — viết YAML tay (tra field bằng `kubectl explain pv.spec` / `kubectl explain pvc.spec`).
- PVC `Pending` = không tìm được PV khớp: kiểm tra accessModes, storageClassName và size (PVC ≤ capacity PV).
- Trong Pod, volume tham chiếu PVC qua `persistentVolumeClaim.claimName`.
@@solution
```bash
kubectl create ns earth
```

`pv.yaml` — PersistentVolume:

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: pv-log
spec:
  capacity:
    storage: 100Mi
  accessModes: ["ReadWriteOnce"]
  storageClassName: manual
  hostPath:
    path: /mnt/pv-log
```

`pvc.yaml` — PersistentVolumeClaim (phải khớp accessModes + storageClassName, size ≤ 100Mi):

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: pvc-log
  namespace: earth
spec:
  accessModes: ["ReadWriteOnce"]
  storageClassName: manual
  resources:
    requests:
      storage: 50Mi
```

`pod.yaml` — Pod mount PVC:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: log-writer
  namespace: earth
spec:
  containers:
  - name: log-writer
    image: busybox:1.36
    command: ['sh', '-c', 'while true; do date >> /data/out.log; sleep 5; done']
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: pvc-log
```

```bash
kubectl apply -f pv.yaml -f pvc.yaml -f pod.yaml
```
@@check
```bash
kubectl get pv pv-log
# STATUS = Bound, CLAIM = earth/pvc-log

kubectl get pvc pvc-log -n earth
# STATUS = Bound, VOLUME = pv-log, CAPACITY = 100Mi

kubectl get pod log-writer -n earth
# STATUS = Running

kubectl exec log-writer -n earth -- tail -3 /data/out.log
# Các dòng date, mỗi 5 giây thêm 1 dòng — dữ liệu đang được ghi vào PV
```
@@traps
- PVC bỏ trống `storageClassName` thì nhận StorageClass mặc định của cluster và được cấp một volume động khác, không bind vào `pv-log`.
- PV là tài nguyên cấp cluster nên `-n earth` không có tác dụng với nó; PVC và Pod thì phải cùng namespace.
