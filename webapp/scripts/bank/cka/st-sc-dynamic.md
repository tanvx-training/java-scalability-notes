@@@ cka-st-sc-dynamic-01
comp: st-sc-dynamic
level: 1
minutes: 4
title: Tạo StorageClass cho một CSI driver theo thông số cho trước
context: cluster-scoped, làm trên node control plane
docs: Storage Classes | https://kubernetes.io/docs/concepts/storage/storage-classes/
refs: ckabook-16
@@task
Đội hạ tầng chuẩn bị đưa một CSI driver vào cluster. Tạo StorageClass `analytics-ssd` với các thông số sau:

- provisioner: `csi.example.com`
- tham số truyền cho driver: `type` là `ssd`, `replication` là `2`
- giữ lại PersistentVolume và dữ liệu khi PVC bị xoá
- chỉ cấp volume khi đã có Pod dùng PVC
- cho phép tăng dung lượng PVC về sau

StorageClass này không được là lớp mặc định. Driver chưa được cài nên không cần tạo PVC.
@@solution
`kubectl` không có lệnh imperative cho StorageClass, nên chép mẫu từ trang Storage Classes rồi sửa. Các trường nằm ở cấp cao nhất của object, không có `spec`; mọi giá trị trong `parameters` phải là chuỗi.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: analytics-ssd
provisioner: csi.example.com
parameters:
  type: ssd
  replication: "2"
reclaimPolicy: Retain
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
EOF
```
@@check
```bash
kubectl get sc analytics-ssd
# PROVISIONER csi.example.com, RECLAIMPOLICY Retain, VOLUMEBINDINGMODE WaitForFirstConsumer,
# ALLOWVOLUMEEXPANSION true, không có "(default)" sau tên
kubectl get sc analytics-ssd -o jsonpath='{.parameters}'   # {"replication":"2","type":"ssd"}
```
@@traps
- Ghi `replication: 2` không có ngoặc kép: `parameters` chỉ nhận chuỗi nên API server từ chối manifest.
- Bỏ `reclaimPolicy` thì giá trị là `Delete`, và trường này không sửa được sau khi tạo: phải xoá StorageClass rồi tạo lại.

@@@ cka-st-sc-dynamic-02
comp: st-sc-dynamic
level: 1
minutes: 4
title: Chuyển StorageClass mặc định và tạo PVC dùng lớp mặc định
context: StorageClass `bronze`, `silver` và namespace `billing-07`
docs: Change the default StorageClass | https://kubernetes.io/docs/tasks/administer-cluster/change-default-storage-class/
refs: ckabook-16
@@task
Cluster đang dùng StorageClass `bronze` làm lớp mặc định.

1. Đặt `silver` làm lớp mặc định duy nhất của cluster. Không xoá StorageClass nào.
2. Sau đó, trong namespace `billing-07`, tạo PVC `invoices` dung lượng `300Mi`, access mode `ReadWriteOnce`, không khai báo `storageClassName` trong manifest.

PVC được phép ở trạng thái `Pending`.
@@setup
```bash
kubectl create namespace billing-07
for sc in $(kubectl get sc -o name); do
  kubectl annotate $sc storageclass.kubernetes.io/is-default-class-
done
for name in bronze silver; do
cat <<EOF | kubectl apply -f -
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: $name
provisioner: rancher.io/local-path
volumeBindingMode: WaitForFirstConsumer
EOF
done
kubectl annotate sc bronze storageclass.kubernetes.io/is-default-class=true
```
@@solution
Lớp mặc định được đánh dấu bằng annotation `storageclass.kubernetes.io/is-default-class`. Tắt ở `bronze`, bật ở `silver`.

```bash
kubectl annotate sc bronze storageclass.kubernetes.io/is-default-class=false --overwrite
kubectl annotate sc silver storageclass.kubernetes.io/is-default-class=true --overwrite
kubectl get sc
```

Chỉ tạo PVC sau khi đã đổi mặc định, vì lớp mặc định được điền vào PVC ngay lúc tạo.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: invoices
  namespace: billing-07
spec:
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 300Mi
EOF
```
@@check
```bash
kubectl get sc                      # chỉ silver có "(default)"
kubectl -n billing-07 get pvc invoices -o jsonpath='{.spec.storageClassName}'   # silver
```
@@traps
- Chỉ bật annotation ở `silver` mà quên tắt ở `bronze`: cluster có hai lớp mặc định, không đạt yêu cầu "duy nhất".
- Tạo PVC trước khi đổi mặc định thì PVC mang `bronze`; `storageClassName` đã gán không đổi được, phải xoá PVC tạo lại.

@@@ cka-st-sc-dynamic-03
comp: st-sc-dynamic
level: 2
minutes: 7
title: Cấp volume động cho một Pod và ghi lại tên PersistentVolume
context: namespace `ledger-12`, StorageClass `ledger-local`
docs: Dynamic Volume Provisioning | https://kubernetes.io/docs/concepts/storage/dynamic-provisioning/
docs: Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
refs: ckabook-16, k8sbook-10
@@task
StorageClass `ledger-local` đã có sẵn trong cluster. Trong namespace `ledger-12`:

1. Tạo PVC `journal`, dung lượng `500Mi`, `ReadWriteOnce`, dùng StorageClass `ledger-local`.
2. Tạo Pod `journal-writer`, image `busybox:1.36`, gắn PVC đó vào `/var/journal` và chạy lệnh `sh -c "echo ready > /var/journal/status && sleep 3600"`.
3. Khi PVC đã `Bound`, ghi tên PersistentVolume được cấp cho PVC vào tệp `/opt/course/31/pv-name.txt`.

Không tự tạo PersistentVolume.
@@setup
Cần local-path-provisioner trong cluster tập (kind có sẵn; với kubeadm phải cài trước).

```bash
kubectl create namespace ledger-12
cat <<'EOF' | kubectl apply -f -
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: ledger-local
provisioner: rancher.io/local-path
volumeBindingMode: WaitForFirstConsumer
EOF
sudo mkdir -p /opt/course/31 && sudo chown "$USER" /opt/course/31
```
@@solution
Cả PVC lẫn Pod đều viết tay. `ledger-local` dùng `WaitForFirstConsumer`, nên PVC ở `Pending` cho tới khi Pod được xếp lịch: đó không phải lỗi, cứ tạo Pod luôn.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: journal
  namespace: ledger-12
spec:
  storageClassName: ledger-local
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 500Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: journal-writer
  namespace: ledger-12
spec:
  containers:
  - name: writer
    image: busybox:1.36
    command: ["sh", "-c", "echo ready > /var/journal/status && sleep 3600"]
    volumeMounts:
    - name: journal
      mountPath: /var/journal
  volumes:
  - name: journal
    persistentVolumeClaim:
      claimName: journal
EOF
kubectl -n ledger-12 wait pod journal-writer --for=condition=Ready --timeout=90s
kubectl -n ledger-12 get pvc journal -o jsonpath='{.spec.volumeName}' > /opt/course/31/pv-name.txt
```
@@check
```bash
kubectl -n ledger-12 get pvc journal            # Bound, STORAGECLASS ledger-local
kubectl -n ledger-12 exec journal-writer -- cat /var/journal/status   # ready
kubectl get pv "$(cat /opt/course/31/pv-name.txt)"   # CLAIM ledger-12/journal
```
@@traps
- Ngồi chờ PVC `Bound` trước khi tạo Pod: với `WaitForFirstConsumer` volume chỉ được cấp sau khi có Pod dùng PVC.
- Đọc `.spec.volumeName` khi PVC còn `Pending` cho ra chuỗi rỗng và tệp kết quả trống; kiểm lại nội dung tệp.

@@@ cka-st-sc-dynamic-04
comp: st-sc-dynamic
level: 2
minutes: 7
title: Deployment báo cáo đứng ở Pending vì PVC không được cấp volume
context: namespace `report-05`
docs: Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
docs: Storage Classes | https://kubernetes.io/docs/concepts/storage/storage-classes/
refs: ckabook-16
@@task
Deployment `report-worker` trong namespace `report-05` không chạy được: Pod của nó ở `Pending`. Cluster đã có StorageClass dành cho ứng dụng này.

Sửa lỗi để Pod `Running` với PVC `report-cache` ở trạng thái `Bound`. Giữ nguyên tên PVC, dung lượng và access mode. Không tạo StorageClass mới, không tự tạo PersistentVolume.
@@setup
Cần local-path-provisioner (kind có sẵn).

```bash
kubectl create namespace report-05
cat <<'EOF' | kubectl apply -f -
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: report-fast
provisioner: rancher.io/local-path
volumeBindingMode: WaitForFirstConsumer
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: report-cache
  namespace: report-05
spec:
  storageClassName: report-fats
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 250Mi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-worker
  namespace: report-05
spec:
  replicas: 1
  selector:
    matchLabels:
      app: report-worker
  template:
    metadata:
      labels:
        app: report-worker
    spec:
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sleep", "86400"]
        volumeMounts:
        - name: cache
          mountPath: /cache
      volumes:
      - name: cache
        persistentVolumeClaim:
          claimName: report-cache
EOF
```
@@solution
Đi từ Pod xuống PVC: event của PVC cho biết vì sao không có volume.

```bash
kubectl -n report-05 describe pod -l app=report-worker
kubectl -n report-05 describe pvc report-cache   # storageclass "report-fats" not found
kubectl get sc                                   # lớp đúng là report-fast
```

`storageClassName` của PVC đã đặt thì không sửa được, phải tạo lại PVC. Scale Deployment về 0 để PVC không còn bị Pod giữ lại khi xoá.

```bash
kubectl -n report-05 scale deploy report-worker --replicas=0
kubectl -n report-05 get pvc report-cache -o yaml > /tmp/report-cache.yaml
sed -i 's/report-fats/report-fast/' /tmp/report-cache.yaml
kubectl replace --force -f /tmp/report-cache.yaml
kubectl -n report-05 scale deploy report-worker --replicas=1
```
@@check
```bash
kubectl -n report-05 get pvc report-cache      # Bound, 250Mi, RWO, report-fast
kubectl -n report-05 get pods                  # 1/1 Running
```
@@traps
- `kubectl edit pvc` để đổi `storageClassName` bị API server từ chối vì spec của PVC gần như bất biến.
- Xoá PVC khi Pod còn tham chiếu có thể làm PVC kẹt ở `Terminating` do finalizer `kubernetes.io/pvc-protection`.
- Scale về 0 để sửa rồi quên scale lại 1: PVC mới đứng `Pending` chờ Pod và Deployment không có Pod nào.

@@@ cka-st-sc-dynamic-05
comp: st-sc-dynamic
level: 2
minutes: 6
title: Tăng dung lượng cho PVC đang được Pod sử dụng
context: namespace `media-09`, StorageClass `media-sc`
docs: Expanding Persistent Volumes Claims | https://kubernetes.io/docs/concepts/storage/persistent-volumes/#expanding-persistent-volumes-claims
refs: ckabook-16
@@task
PVC `uploads` trong namespace `media-09` (StorageClass `media-sc`) sắp đầy.

1. Cấu hình để các PVC của `media-sc` được phép tăng dung lượng.
2. Tăng yêu cầu dung lượng của PVC `uploads` từ `1Gi` lên `2Gi`. Không tạo lại PVC và không xoá Pod.

Provisioner trên cluster tập không resize được volume thật, nên chỉ cần PVC ghi nhận yêu cầu mới.
@@setup
Cần local-path-provisioner (kind có sẵn).

```bash
kubectl create namespace media-09
cat <<'EOF' | kubectl apply -f -
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: media-sc
provisioner: rancher.io/local-path
volumeBindingMode: WaitForFirstConsumer
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: uploads
  namespace: media-09
spec:
  storageClassName: media-sc
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
---
apiVersion: v1
kind: Pod
metadata:
  name: uploader
  namespace: media-09
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sleep", "86400"]
    volumeMounts:
    - name: data
      mountPath: /uploads
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: uploads
EOF
kubectl -n media-09 wait pod uploader --for=condition=Ready --timeout=120s
```
@@solution
PVC chỉ được tăng dung lượng khi StorageClass của nó có `allowVolumeExpansion: true`. Trường này sửa được trên lớp đang có.

```bash
kubectl patch sc media-sc -p '{"allowVolumeExpansion":true}'
kubectl -n media-09 patch pvc uploads \
  -p '{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}'
kubectl -n media-09 describe pvc uploads
```

Với CSI driver hỗ trợ resize, `status.capacity` sẽ lên `2Gi` sau ít lâu; nếu `describe` báo cần khởi động lại Pod để resize filesystem thì làm theo.
@@check
```bash
kubectl get sc media-sc                # ALLOWVOLUMEEXPANSION true
kubectl -n media-09 get pvc uploads -o jsonpath='{.spec.resources.requests.storage}'   # 2Gi
kubectl -n media-09 get pod uploader   # vẫn Running, không bị tạo lại
```
@@traps
- Patch PVC trước khi bật `allowVolumeExpansion` bị từ chối với lỗi chỉ PVC cấp động từ lớp cho phép mở rộng mới resize được.
- Sửa `spec.capacity` của PersistentVolume không phải là mở rộng volume: yêu cầu mới phải đặt ở `spec.resources.requests` của PVC.
- Dung lượng PVC chỉ tăng được, không giảm xuống dưới kích thước hiện có.

@@@ cka-st-sc-dynamic-06
comp: st-sc-dynamic
level: 3
minutes: 10
title: Đổi chính sách giữ dữ liệu của StorageClass mà không mất volume đã cấp
context: namespace `audit-02`, StorageClass `audit-sc`
docs: Storage Classes | https://kubernetes.io/docs/concepts/storage/storage-classes/
docs: Change the Reclaim Policy of a PersistentVolume | https://kubernetes.io/docs/tasks/administer-cluster/change-pv-reclaim-policy/
refs: ckabook-16
@@task
Kiểm toán phát hiện dữ liệu cấp qua StorageClass `audit-sc` sẽ bị xoá cùng PVC.

1. Sửa để `audit-sc` (giữ nguyên tên, provisioner và `volumeBindingMode`) dùng `reclaimPolicy: Retain` cho các volume cấp mới.
2. Volume đang gắn với PVC `trail-2025` trong namespace `audit-02` cũng phải được giữ lại khi PVC bị xoá. Không tạo lại PVC này.
3. Tạo PVC `trail-2026` (`200Mi`, `ReadWriteOnce`, `audit-sc`) và Pod `trail-writer` (image `busybox:1.36`, lệnh `sleep 86400`) gắn PVC đó vào `/trail`.
@@setup
Cần local-path-provisioner (kind có sẵn).

```bash
kubectl create namespace audit-02
cat <<'EOF' | kubectl apply -f -
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: audit-sc
provisioner: rancher.io/local-path
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: trail-2025
  namespace: audit-02
spec:
  storageClassName: audit-sc
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 200Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: trail-old
  namespace: audit-02
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sleep", "86400"]
    volumeMounts:
    - name: data
      mountPath: /trail
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: trail-2025
EOF
kubectl -n audit-02 wait pod trail-old --for=condition=Ready --timeout=120s
```
@@solution
`reclaimPolicy` của StorageClass không sửa được, nên xuất YAML, đổi giá trị rồi thay thế bằng `replace --force` (xoá và tạo lại). PV đã cấp không bị ảnh hưởng.

```bash
kubectl get sc audit-sc -o yaml > /tmp/audit-sc.yaml
sed -i 's/reclaimPolicy: Delete/reclaimPolicy: Retain/' /tmp/audit-sc.yaml
kubectl replace --force -f /tmp/audit-sc.yaml
```

PV cũ vẫn mang `Delete` vì chính sách được chép vào PV lúc cấp. Phải patch trực tiếp PV.

```bash
PV=$(kubectl -n audit-02 get pvc trail-2025 -o jsonpath='{.spec.volumeName}')
kubectl patch pv "$PV" -p '{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}'
```

Sau đó tạo PVC và Pod mới.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: trail-2026
  namespace: audit-02
spec:
  storageClassName: audit-sc
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 200Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: trail-writer
  namespace: audit-02
spec:
  containers:
  - name: writer
    image: busybox:1.36
    command: ["sleep", "86400"]
    volumeMounts:
    - name: trail
      mountPath: /trail
  volumes:
  - name: trail
    persistentVolumeClaim:
      claimName: trail-2026
EOF
```
@@check
```bash
kubectl get sc audit-sc       # RECLAIMPOLICY Retain
kubectl get pv | grep audit-02/     # cả hai PV (trail-2025, trail-2026) đều Retain và Bound
kubectl -n audit-02 get pod trail-writer     # Running
```
@@traps
- Chỉ tạo lại StorageClass rồi dừng: PV của `trail-2025` vẫn `Delete` và dữ liệu vẫn mất khi xoá PVC.
- Tạo `trail-2026` trước khi thay StorageClass thì PV mới cũng mang `Delete` và phải patch thêm.
