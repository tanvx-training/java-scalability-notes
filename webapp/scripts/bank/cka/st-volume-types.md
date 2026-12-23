@@@ cka-st-volume-types-01
comp: st-volume-types
level: 1
minutes: 4
title: Pod dùng vùng đệm trên bộ nhớ có giới hạn dung lượng
context: namespace `render-01`
docs: Volumes - emptyDir | https://kubernetes.io/docs/concepts/storage/volumes/#emptydir
refs: ckabook-15, ckadbook-07
@@task
Trong namespace `render-01`, tạo Pod `thumbnailer`, image `busybox:1.36`, chạy `sleep 86400`.

Pod cần một volume tạm tên `scratch` gắn vào `/scratch`, có các đặc điểm:

- dữ liệu nằm trên RAM của node, không ghi xuống đĩa
- giới hạn dung lượng `64Mi`
- dữ liệu mất khi Pod bị xoá
@@setup
```bash
kubectl create namespace render-01
```
@@solution
Sinh khung Pod bằng lệnh, rồi thêm `volumes` và `volumeMounts`. Volume tạm nằm trên RAM là `emptyDir` với `medium: Memory`.

```bash
kubectl -n render-01 run thumbnailer --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 86400 > pod.yaml
```

Sửa `pod.yaml` thành:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: thumbnailer
  namespace: render-01
spec:
  containers:
  - name: thumbnailer
    image: busybox:1.36
    command: ["sleep", "86400"]
    volumeMounts:
    - name: scratch
      mountPath: /scratch
  volumes:
  - name: scratch
    emptyDir:
      medium: Memory
      sizeLimit: 64Mi
```

```bash
kubectl apply -f pod.yaml
```
@@check
```bash
kubectl -n render-01 get pod thumbnailer       # Running
kubectl -n render-01 exec thumbnailer -- sh -c 'mount | grep /scratch'   # loại tmpfs
kubectl -n render-01 get pod thumbnailer -o jsonpath='{.spec.volumes[?(@.name=="scratch")].emptyDir}'
# {"medium":"Memory","sizeLimit":"64Mi"}
```
@@traps
- `medium` phải viết đúng `Memory`; bỏ trường này thì volume nằm trên đĩa của node và không đạt yêu cầu.
- `sizeLimit` nằm trong `emptyDir`, không nằm trong `volumeMounts`; đặt sai chỗ thì manifest bị từ chối vì trường lạ.

@@@ cka-st-volume-types-02
comp: st-volume-types
level: 2
minutes: 6
title: DaemonSet đọc thư mục log của node ở chế độ chỉ đọc
context: namespace `obs-04`
docs: Volumes - hostPath | https://kubernetes.io/docs/concepts/storage/volumes/#hostpath
docs: DaemonSet | https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
refs: ckabook-15
@@task
Trong namespace `obs-04`, tạo DaemonSet `log-reader` (nhãn Pod `app: log-reader`), image `busybox:1.36`, chạy `sleep 86400`.

- Gắn thư mục `/var/log` của node vào `/host/log` trong container.
- Container không được ghi vào thư mục đó.
- Pod không được khởi động nếu đường dẫn trên node không phải là một thư mục đã tồn tại.

Không cần chạy trên node control plane có taint.
@@setup
```bash
kubectl create namespace obs-04
```
@@solution
Không có lệnh tạo DaemonSet, nên sinh YAML của Deployment rồi đổi `kind` và bỏ `replicas`, `strategy`.

```bash
kubectl -n obs-04 create deploy log-reader --image=busybox:1.36 \
  --dry-run=client -o yaml -- sleep 86400 > ds.yaml
```

Sửa `ds.yaml` thành:

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-reader
  namespace: obs-04
spec:
  selector:
    matchLabels:
      app: log-reader
  template:
    metadata:
      labels:
        app: log-reader
    spec:
      containers:
      - name: busybox
        image: busybox:1.36
        command: ["sleep", "86400"]
        volumeMounts:
        - name: host-log
          mountPath: /host/log
          readOnly: true
      volumes:
      - name: host-log
        hostPath:
          path: /var/log
          type: Directory
```

```bash
kubectl apply -f ds.yaml
kubectl -n obs-04 rollout status ds/log-reader
```
@@check
```bash
kubectl -n obs-04 get ds log-reader     # DESIRED bằng READY
POD=$(kubectl -n obs-04 get pod -l app=log-reader -o name | head -1)
kubectl -n obs-04 exec $POD -- ls /host/log                  # liệt kê được log của node
kubectl -n obs-04 exec $POD -- touch /host/log/probe         # lỗi: Read-only file system
```
@@traps
- `type: DirectoryOrCreate` sẽ tự tạo thư mục khi thiếu, trái yêu cầu; kiểm tra thư mục tồn tại là `type: Directory`.
- `readOnly: true` đặt ở `volumeMounts`; `hostPath` không có trường `readOnly`.

@@@ cka-st-volume-types-03
comp: st-volume-types
level: 2
minutes: 7
title: Gộp ConfigMap, Secret và thông tin Pod vào một thư mục
context: namespace `gateway-08`
docs: Projected Volumes | https://kubernetes.io/docs/concepts/storage/projected-volumes/
refs: ckabook-15
@@task
Namespace `gateway-08` đã có ConfigMap `proxy-conf` (khoá `proxy.conf`) và Secret `proxy-auth` (khoá `token`).

Tạo Pod `edge-proxy`, image `busybox:1.36`, chạy `sleep 86400`, với đúng một volume gắn chỉ đọc vào `/etc/edge` chứa các tệp:

- `/etc/edge/proxy.conf` lấy từ ConfigMap
- `/etc/edge/auth/token` lấy từ Secret
- `/etc/edge/labels` chứa các label của Pod

Pod có label `tier: edge`.
@@setup
```bash
kubectl create namespace gateway-08
kubectl -n gateway-08 create configmap proxy-conf --from-literal=proxy.conf='listen 8080'
kubectl -n gateway-08 create secret generic proxy-auth --from-literal=token=s3cr3t
```
@@solution
Một volume chứa nhiều nguồn là volume `projected`. Trường `path` của từng item quyết định tên tệp bên trong thư mục gắn, kể cả thư mục con.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: Pod
metadata:
  name: edge-proxy
  namespace: gateway-08
  labels:
    tier: edge
spec:
  containers:
  - name: proxy
    image: busybox:1.36
    command: ["sleep", "86400"]
    volumeMounts:
    - name: edge
      mountPath: /etc/edge
      readOnly: true
  volumes:
  - name: edge
    projected:
      sources:
      - configMap:
          name: proxy-conf
          items:
          - key: proxy.conf
            path: proxy.conf
      - secret:
          name: proxy-auth
          items:
          - key: token
            path: auth/token
      - downwardAPI:
          items:
          - path: labels
            fieldRef:
              fieldPath: metadata.labels
EOF
```
@@check
```bash
kubectl -n gateway-08 exec edge-proxy -- cat /etc/edge/proxy.conf    # listen 8080
kubectl -n gateway-08 exec edge-proxy -- cat /etc/edge/auth/token    # s3cr3t
kubectl -n gateway-08 exec edge-proxy -- cat /etc/edge/labels        # tier="edge"
```
@@traps
- Trong `projected`, nguồn Secret dùng trường `name`, không phải `secretName` như volume `secret` thông thường.
- Ba volume riêng gắn vào ba đường dẫn không đạt yêu cầu "đúng một volume"; dùng `projected.sources`.

@@@ cka-st-volume-types-04
comp: st-volume-types
level: 1
minutes: 5
title: Tìm PersistentVolume theo access mode và đổi reclaim policy
context: cluster-scoped, các PersistentVolume có label `pool=shared-06`
docs: Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
docs: Change the Reclaim Policy of a PersistentVolume | https://kubernetes.io/docs/tasks/administer-cluster/change-pv-reclaim-policy/
refs: ckabook-16
@@task
Trong các PersistentVolume có label `pool=shared-06`, hãy tìm những volume hỗ trợ access mode `ReadWriteMany`.

1. Ghi tên các volume đó, mỗi tên một dòng, vào tệp `/opt/course/32/rwx.txt`.
2. Đổi reclaim policy của riêng các volume đó thành `Retain`. Các volume khác giữ nguyên.
@@setup
```bash
create_pv() {
cat <<EOF | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: $1
  labels:
    pool: shared-06
spec:
  capacity:
    storage: 100Mi
  accessModes: ["$2"]
  persistentVolumeReclaimPolicy: Delete
  storageClassName: pool-manual
  hostPath:
    path: /srv/$1
EOF
}
create_pv share-alpha ReadWriteMany
create_pv share-bravo ReadWriteOnce
create_pv share-charlie ReadOnlyMany
create_pv share-delta ReadWriteMany
sudo mkdir -p /opt/course/32 && sudo chown "$USER" /opt/course/32
```
@@solution
In tên và access mode thành hai cột rồi lọc. Lấy thẳng từ `.spec.accessModes` thì giá trị là tên đầy đủ `ReadWriteMany`, không phải dạng viết tắt `RWX` như ở `kubectl get pv`.

```bash
kubectl get pv -l pool=shared-06 --no-headers \
  -o custom-columns=NAME:.metadata.name,MODES:.spec.accessModes \
  | awk '/ReadWriteMany/ {print $1}' > /opt/course/32/rwx.txt
cat /opt/course/32/rwx.txt
```

Patch đúng các volume trong tệp.

```bash
for pv in $(cat /opt/course/32/rwx.txt); do
  kubectl patch pv "$pv" -p '{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}'
done
```
@@check
```bash
cat /opt/course/32/rwx.txt          # share-alpha và share-delta
kubectl get pv -l pool=shared-06    # alpha, delta: Retain; bravo, charlie: Delete
```
@@traps
- `RWO`, `ROX`, `RWX` là ba mode khác nhau; lọc chuỗi `ReadWrite` sẽ lấy nhầm cả volume `ReadWriteOnce`.
- Trường trên PV là `persistentVolumeReclaimPolicy`; `reclaimPolicy` là tên trường của StorageClass.

@@@ cka-st-volume-types-05
comp: st-volume-types
level: 3
minutes: 11
title: Chuyển dữ liệu sang PVC tên mới mà không làm mất nội dung
context: namespace `orders-10`
docs: Persistent Volumes - Reclaiming | https://kubernetes.io/docs/concepts/storage/persistent-volumes/#reclaiming
docs: Change the Reclaim Policy of a PersistentVolume | https://kubernetes.io/docs/tasks/administer-cluster/change-pv-reclaim-policy/
refs: ckabook-16, k8sbook-10
@@task
Trong namespace `orders-10`, Pod `orders-db` đang lưu dữ liệu vào PVC `orders-data`. Quy ước đặt tên mới yêu cầu PVC phải tên `orders-data-v2`.

1. Xoá Pod `orders-db` và PVC `orders-data`.
2. Tạo PVC `orders-data-v2` (`200Mi`, `ReadWriteOnce`) gắn vào đúng PersistentVolume cũ, với tệp `/data/orders.txt` còn nguyên.
3. Tạo lại Pod `orders-db` (image `busybox:1.36`, lệnh `sleep 86400`) dùng PVC mới ở `/data`.

Không tạo PersistentVolume mới.
@@setup
```bash
kubectl create namespace orders-10
NODE=$(kubectl get nodes -o jsonpath='{.items[-1:].metadata.name}')
cat <<EOF | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: orders-pv
spec:
  capacity:
    storage: 200Mi
  accessModes: ["ReadWriteOnce"]
  persistentVolumeReclaimPolicy: Delete
  storageClassName: orders-manual
  hostPath:
    path: /srv/orders-pv
  nodeAffinity:
    required:
      nodeSelectorTerms:
      - matchExpressions:
        - key: kubernetes.io/hostname
          operator: In
          values: ["$NODE"]
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: orders-data
  namespace: orders-10
spec:
  storageClassName: orders-manual
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 200Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: orders-db
  namespace: orders-10
spec:
  containers:
  - name: db
    image: busybox:1.36
    command: ["sleep", "86400"]
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: orders-data
EOF
kubectl -n orders-10 wait pod orders-db --for=condition=Ready --timeout=90s
kubectl -n orders-10 exec orders-db -- sh -c 'echo order-1001 > /data/orders.txt'
```
@@solution
Trước khi xoá bất cứ thứ gì, xem reclaim policy: PV đang là `Delete`, xoá PVC lúc này là mất volume. Đổi sang `Retain` trước.

```bash
kubectl get pv orders-pv
kubectl patch pv orders-pv -p '{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}'
kubectl -n orders-10 delete pod orders-db
kubectl -n orders-10 delete pvc orders-data
```

PV chuyển sang `Released` và `claimRef` còn trỏ PVC cũ nên không PVC nào bind được. Xoá `claimRef` để PV về `Available`.

```bash
kubectl patch pv orders-pv --type=json -p '[{"op":"remove","path":"/spec/claimRef"}]'
```

Tạo PVC mới ghim bằng `volumeName`, rồi tạo lại Pod.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: orders-data-v2
  namespace: orders-10
spec:
  storageClassName: orders-manual
  volumeName: orders-pv
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 200Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: orders-db
  namespace: orders-10
spec:
  containers:
  - name: db
    image: busybox:1.36
    command: ["sleep", "86400"]
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: orders-data-v2
EOF
```
@@check
```bash
kubectl -n orders-10 get pvc                                  # chỉ orders-data-v2, Bound vào orders-pv
kubectl -n orders-10 exec orders-db -- cat /data/orders.txt   # order-1001
kubectl get pv orders-pv                                      # Retain, Bound
```
@@traps
- Xoá PVC trước khi đổi `Delete` thành `Retain`: PV bị xử lý theo `Delete` và không dùng lại được như yêu cầu.
- PV `Released` không tự về `Available`; quên xoá `claimRef` thì PVC mới đứng `Pending`.
- PVC mới thiếu `storageClassName: orders-manual` sẽ nhận lớp mặc định và không khớp với PV.
