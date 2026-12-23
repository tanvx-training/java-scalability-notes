@@@ cka-st-pv-pvc-01
comp: st-pv-pvc
level: 1
minutes: 4
title: Tạo một PersistentVolume tĩnh theo thông số cho trước
context: cluster-scoped
docs: Configure a Pod to Use a PersistentVolume | https://kubernetes.io/docs/tasks/configure-pod-container/configure-persistent-volume-storage/
refs: ckabook-16, k8sbook-10
@@task
Tạo PersistentVolume `catalog-pv` với các thông số:

- dung lượng `2Gi`
- access mode `ReadOnlyMany`
- kiểu `hostPath`, đường dẫn `/srv/catalog`
- `storageClassName` là `catalog-static`
- dữ liệu được giữ lại khi PVC bị xoá

Không cần tạo PVC.
@@solution
PersistentVolume không có lệnh imperative: chép mẫu `hostPath` từ tài liệu rồi sửa. PV là tài nguyên cluster-scoped nên không ghi namespace.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: catalog-pv
spec:
  capacity:
    storage: 2Gi
  accessModes:
  - ReadOnlyMany
  persistentVolumeReclaimPolicy: Retain
  storageClassName: catalog-static
  hostPath:
    path: /srv/catalog
EOF
```
@@check
```bash
kubectl get pv catalog-pv
# CAPACITY 2Gi, ACCESS MODES ROX, RECLAIM POLICY Retain, STATUS Available, STORAGECLASS catalog-static
kubectl get pv catalog-pv -o jsonpath='{.spec.hostPath.path}'   # /srv/catalog
```
@@traps
- PV khai báo dung lượng ở `spec.capacity.storage`, còn PVC ở `spec.resources.requests.storage`; chép lẫn hai chỗ thì manifest bị từ chối.
- PV tạo tay mặc định là `Retain`, nhưng ghi rõ `persistentVolumeReclaimPolicy` để không phụ thuộc trí nhớ khi chấm.

@@@ cka-st-pv-pvc-02
comp: st-pv-pvc
level: 2
minutes: 7
title: Cấp PV tĩnh, PVC và Pod cho ứng dụng lưu tài liệu
context: namespace `docs-11`
docs: Configure a Pod to Use a PersistentVolume | https://kubernetes.io/docs/tasks/configure-pod-container/configure-persistent-volume-storage/
refs: ckabook-16
@@task
1. Tạo PersistentVolume `docs-pv`: `1Gi`, `ReadWriteOnce`, `hostPath` `/srv/docs`, `storageClassName` `docs-manual`.
2. Trong namespace `docs-11`, tạo PVC `docs-claim` yêu cầu `800Mi`, `ReadWriteOnce`, và bind vào `docs-pv`.
3. Tạo Deployment `docs-web` 1 replica, image `nginx:1.27-alpine`, gắn PVC vào `/usr/share/nginx/html`.
@@setup
```bash
kubectl create namespace docs-11
```
@@solution
PV và PVC viết tay; điểm khớp là `storageClassName`, access mode và dung lượng PV không nhỏ hơn yêu cầu.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: docs-pv
spec:
  capacity:
    storage: 1Gi
  accessModes: ["ReadWriteOnce"]
  storageClassName: docs-manual
  hostPath:
    path: /srv/docs
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: docs-claim
  namespace: docs-11
spec:
  storageClassName: docs-manual
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 800Mi
EOF
kubectl -n docs-11 get pvc docs-claim
```

Sinh Deployment bằng lệnh rồi thêm volume.

```bash
kubectl -n docs-11 create deploy docs-web --image=nginx:1.27-alpine \
  --dry-run=client -o yaml > web.yaml
```

Trong `web.yaml`, thêm vào `spec.template.spec` (ngang hàng `containers`) và vào container:

```yaml
containers:
- name: nginx
  image: nginx:1.27-alpine
  volumeMounts:
  - name: content
    mountPath: /usr/share/nginx/html
volumes:
- name: content
  persistentVolumeClaim:
    claimName: docs-claim
```

```bash
kubectl apply -f web.yaml
kubectl -n docs-11 rollout status deploy docs-web
```
@@check
```bash
kubectl get pv docs-pv                 # Bound, CLAIM docs-11/docs-claim
kubectl -n docs-11 get pvc docs-claim  # Bound, VOLUME docs-pv
kubectl -n docs-11 describe pod -l app=docs-web | grep -A2 'Mounts'   # /usr/share/nginx/html
```
@@traps
- PVC quên `storageClassName` sẽ được gán lớp mặc định của cluster và không bao giờ bind vào PV tĩnh.
- PVC bind được vào PV lớn hơn yêu cầu: cột CAPACITY hiện `1Gi` dù chỉ xin `800Mi`, đó là kết quả đúng.

@@@ cka-st-pv-pvc-03
comp: st-pv-pvc
level: 1
minutes: 3
title: Liệt kê PersistentVolume theo thứ tự dung lượng ra tệp
context: cluster-scoped, các PersistentVolume có label `team=finance-13`
docs: kubectl Quick Reference | https://kubernetes.io/docs/reference/kubectl/quick-reference/
refs: cka-cheat-sheet
@@task
Ghi tên các PersistentVolume có label `team=finance-13` vào tệp `/opt/course/33/pv-by-size.txt`, sắp xếp theo dung lượng từ nhỏ đến lớn, mỗi tên một dòng, không có dòng tiêu đề.
@@setup
```bash
create_pv() {
cat <<EOF | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: $1
  labels:
    team: finance-13
spec:
  capacity:
    storage: $2
  accessModes: ["ReadWriteOnce"]
  storageClassName: finance-manual
  hostPath:
    path: /srv/$1
EOF
}
create_pv fin-archive 3Gi
create_pv fin-cache 200Mi
create_pv fin-ledger 1Gi
create_pv fin-export 500Mi
sudo mkdir -p /opt/course/33 && sudo chown "$USER" /opt/course/33
```
@@solution
`--sort-by` nhận đường dẫn JSONPath của trường dung lượng, `custom-columns` giữ lại đúng cột tên.

```bash
kubectl get pv -l team=finance-13 \
  --sort-by=.spec.capacity.storage \
  -o custom-columns=NAME:.metadata.name --no-headers \
  > /opt/course/33/pv-by-size.txt
```
@@check
```bash
cat /opt/course/33/pv-by-size.txt
# fin-cache, fin-export, fin-ledger, fin-archive (mỗi tên một dòng)
```
@@traps
- Quên `--no-headers` làm tệp có dòng `NAME`, sai định dạng đề yêu cầu.
- Trường sắp xếp là `.spec.capacity.storage`; dùng `.status.capacity.storage` là đường dẫn của PVC, không phải của PV.

@@@ cka-st-pv-pvc-04
comp: st-pv-pvc
level: 2
minutes: 6
title: PVC của dịch vụ tìm kiếm không bind được vào volume có sẵn
context: namespace `search-14`
docs: Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
refs: ckabook-16, ckabook-22
@@task
PersistentVolume `search-index-pv` được chuẩn bị cho PVC `index` trong namespace `search-14`, nhưng PVC đang `Pending`.

Làm cho PVC `index` bind được vào `search-index-pv`. Không được sửa hay tạo lại PersistentVolume, và giữ nguyên tên PVC.
@@setup
```bash
kubectl create namespace search-14
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: search-index-pv
spec:
  capacity:
    storage: 1Gi
  accessModes: ["ReadWriteOnce"]
  storageClassName: search-manual
  hostPath:
    path: /srv/search-index
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: index
  namespace: search-14
spec:
  storageClassName: search-manual
  accessModes: ["ReadWriteMany"]
  resources:
    requests:
      storage: 2Gi
EOF
```
@@solution
So từng điều kiện khớp giữa hai bên: `storageClassName`, access mode, dung lượng, selector.

```bash
kubectl -n search-14 describe pvc index
kubectl get pv search-index-pv -o yaml
kubectl -n search-14 get pvc index -o yaml
```

PVC đòi `ReadWriteMany` và `2Gi`, trong khi PV chỉ có `ReadWriteOnce` và `1Gi`: sai cả hai. Các trường này không sửa được trên PVC đang chờ, nên xuất ra, sửa và thay thế.

```bash
kubectl -n search-14 get pvc index -o yaml > index.yaml
sed -i 's/ReadWriteMany/ReadWriteOnce/; s/storage: 2Gi/storage: 1Gi/' index.yaml
kubectl replace --force -f index.yaml
```
@@check
```bash
kubectl -n search-14 get pvc index
# STATUS Bound, VOLUME search-index-pv, CAPACITY 1Gi, ACCESS MODES RWO
kubectl get pv search-index-pv    # Bound, CLAIM search-14/index
```
@@traps
- Sửa access mode mà quên dung lượng: PVC vẫn `Pending` vì PV `1Gi` nhỏ hơn yêu cầu `2Gi`.
- Sửa PV cho khớp PVC là đi ngược đề bài và mất điểm cả câu.

@@@ cka-st-pv-pvc-05
comp: st-pv-pvc
level: 2
minutes: 7
title: Dành riêng một PersistentVolume cho đúng một PVC
context: namespace `payroll-15`
docs: Persistent Volumes - Reserving a PersistentVolume | https://kubernetes.io/docs/concepts/storage/persistent-volumes/#reserving-a-persistentvolume
refs: ckabook-16
@@task
1. Tạo PersistentVolume `payroll-pv`: `500Mi`, `ReadWriteOnce`, `hostPath` `/srv/payroll`, `storageClassName` `payroll-manual`. Volume này chỉ được phép bind với PVC tên `salary` trong namespace `payroll-15`, kể cả khi PVC đó chưa tồn tại.
2. PVC `scratch` trong `payroll-15` (đã có, đang `Pending`) không được chiếm volume này.
3. Sau đó tạo PVC `salary` (`500Mi`, `ReadWriteOnce`) trong `payroll-15` và bảo đảm nó `Bound` vào `payroll-pv`.
@@setup
```bash
kubectl create namespace payroll-15
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: scratch
  namespace: payroll-15
spec:
  storageClassName: payroll-manual
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 100Mi
EOF
```
@@solution
Đặt `claimRef` trên PV để giữ chỗ. Nếu không có nó, `scratch` (cùng lớp, yêu cầu nhỏ hơn) sẽ bind vào ngay khi PV xuất hiện.

```bash
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: payroll-pv
spec:
  capacity:
    storage: 500Mi
  accessModes: ["ReadWriteOnce"]
  storageClassName: payroll-manual
  claimRef:
    namespace: payroll-15
    name: salary
  hostPath:
    path: /srv/payroll
EOF
kubectl get pv payroll-pv        # Available
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: salary
  namespace: payroll-15
spec:
  storageClassName: payroll-manual
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 500Mi
EOF
```
@@check
```bash
kubectl -n payroll-15 get pvc
# salary: Bound vào payroll-pv; scratch: vẫn Pending
kubectl get pv payroll-pv -o jsonpath='{.spec.claimRef.namespace}/{.spec.claimRef.name}'   # payroll-15/salary
```
@@traps
- Tạo PV không có `claimRef` rồi mới bổ sung: `scratch` đã bind mất, phải xoá và làm lại.
- `volumeName` trên PVC chỉ ghim phía PVC, không ngăn PVC khác chiếm PV; giữ chỗ phải dùng `claimRef` trên PV.

@@@ cka-st-pv-pvc-06
comp: st-pv-pvc
level: 2
minutes: 6
title: PVC chọn đúng volume trong số nhiều volume giống nhau bằng label
context: namespace `geo-16`
docs: Persistent Volumes - Selector | https://kubernetes.io/docs/concepts/storage/persistent-volumes/#selector
refs: ckabook-16
@@task
Có ba PersistentVolume cùng dung lượng và cùng `storageClassName` `geo-manual`, khác nhau ở label `region` và `disk`.

Trong namespace `geo-16`, tạo PVC `map-tiles` (`1Gi`, `ReadWriteOnce`, `geo-manual`) chỉ bind được vào volume có `region=apac` và `disk=ssd`. Dùng selector, không ghi tên volume trong PVC.

Ghi tên PersistentVolume mà PVC đã bind vào tệp `/opt/course/34/volume.txt`.
@@setup
```bash
kubectl create namespace geo-16
create_pv() {
cat <<EOF | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: $1
  labels:
    region: $2
    disk: $3
spec:
  capacity:
    storage: 1Gi
  accessModes: ["ReadWriteOnce"]
  storageClassName: geo-manual
  hostPath:
    path: /srv/$1
EOF
}
create_pv tiles-a emea ssd
create_pv tiles-b apac hdd
create_pv tiles-c apac ssd
sudo mkdir -p /opt/course/34 && sudo chown "$USER" /opt/course/34
```
@@solution
Xem label của các PV trước, sau đó đặt `selector.matchLabels` trong PVC; hai label được kết hợp theo điều kiện AND.

```bash
kubectl get pv --show-labels
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: map-tiles
  namespace: geo-16
spec:
  storageClassName: geo-manual
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
  selector:
    matchLabels:
      region: apac
      disk: ssd
EOF
kubectl -n geo-16 wait pvc/map-tiles --for=jsonpath='{.status.phase}'=Bound --timeout=30s
kubectl -n geo-16 get pvc map-tiles -o jsonpath='{.spec.volumeName}' > /opt/course/34/volume.txt
cat /opt/course/34/volume.txt
```
@@check
```bash
kubectl -n geo-16 get pvc map-tiles     # Bound, VOLUME tiles-c
cat /opt/course/34/volume.txt           # tiles-c
```
@@traps
- `selector` nằm trực tiếp dưới `spec` của PVC và cần `matchLabels`; ghi label thẳng dưới `selector` sẽ bị từ chối.
- Chỉ lọc theo `region=apac` thì PVC có thể bind vào `tiles-b` loại `hdd`; selector đã tạo không sửa được, phải tạo lại PVC.

@@@ cka-st-pv-pvc-07
comp: st-pv-pvc
level: 3
minutes: 10
title: Pod wiki không chạy được sau khi chuyển sang lưu trữ bền vững
context: namespace `wiki-17`
docs: Persistent Volumes | https://kubernetes.io/docs/concepts/storage/persistent-volumes/
docs: Configure a Pod to Use a PersistentVolume | https://kubernetes.io/docs/tasks/configure-pod-container/configure-persistent-volume-storage/
refs: ckabook-21, ckabook-16
@@task
Deployment `wiki` trong namespace `wiki-17` có Pod không chạy được. Yêu cầu trạng thái cuối:

- PVC `wiki-data` bind vào PersistentVolume `wiki-pv` có sẵn.
- Deployment `wiki` dùng PVC `wiki-data` và Pod của nó `Running`.

Không được sửa hay tạo lại `wiki-pv`, không tạo thêm PersistentVolume hay PVC nào khác.
@@setup
```bash
kubectl create namespace wiki-17
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolume
metadata:
  name: wiki-pv
spec:
  capacity:
    storage: 1Gi
  accessModes: ["ReadWriteOnce"]
  storageClassName: wiki-manual
  hostPath:
    path: /srv/wiki
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: wiki-data
  namespace: wiki-17
spec:
  storageClassName: ""
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 5Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: wiki
  namespace: wiki-17
spec:
  replicas: 1
  selector:
    matchLabels:
      app: wiki
  template:
    metadata:
      labels:
        app: wiki
    spec:
      containers:
      - name: web
        image: nginx:1.27-alpine
        volumeMounts:
        - name: pages
          mountPath: /usr/share/nginx/html
      volumes:
      - name: pages
        persistentVolumeClaim:
          claimName: wiki-pvc
EOF
```
@@solution
Chẩn đoán từ Pod trở xuống. Event của Pod cho thấy PVC `wiki-pvc` không tồn tại; đối chiếu tiếp PVC thật với PV vì PVC đó cũng chưa `Bound`.

```bash
kubectl -n wiki-17 describe pod -l app=wiki
kubectl -n wiki-17 get pvc
kubectl -n wiki-17 get pvc wiki-data -o yaml
kubectl get pv wiki-pv -o yaml
```

PVC sai hai chỗ: `storageClassName` là chuỗi rỗng thay vì `wiki-manual`, và nó xin `5Gi` trong khi PV chỉ có `1Gi`. Không sửa tại chỗ được nên tạo lại đúng tên.

```bash
kubectl -n wiki-17 delete pvc wiki-data
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: wiki-data
  namespace: wiki-17
spec:
  storageClassName: wiki-manual
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 1Gi
EOF
```

Cuối cùng sửa `claimName` của Deployment thành `wiki-data`.

```bash
kubectl -n wiki-17 patch deploy wiki -p \
  '{"spec":{"template":{"spec":{"volumes":[{"name":"pages","persistentVolumeClaim":{"claimName":"wiki-data"}}]}}}}'
kubectl -n wiki-17 rollout status deploy wiki
```
@@check
```bash
kubectl -n wiki-17 get pvc            # chỉ có wiki-data, Bound, VOLUME wiki-pv
kubectl -n wiki-17 get pods           # 1/1 Running
kubectl -n wiki-17 get deploy wiki -o jsonpath='{.spec.template.spec.volumes[0].persistentVolumeClaim.claimName}'   # wiki-data
```
@@traps
- Sửa `claimName` xong tưởng đã hết lỗi: PVC `wiki-data` vẫn `Pending` nên Pod tiếp tục không được xếp lịch.
- Tạo PVC mới tên `wiki-pvc` để khỏi sửa Deployment là trái yêu cầu không tạo thêm PVC.
- PVC tạo lại mà thiếu `storageClassName` sẽ nhận lớp mặc định như cũ và vẫn không khớp `wiki-pv`.
