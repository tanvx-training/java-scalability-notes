# Chương 7. Volumes

Filesystem tạm thời của một container được cô lập khỏi mọi container hay Pod khác và không được lưu giữ (persist) sau khi Pod khởi động lại. Một Pod có thể định nghĩa một Volume và mount nó vào container.

Ephemeral Volume tồn tại trong suốt vòng đời của một Pod. Chúng hữu ích khi bạn muốn chia sẻ dữ liệu giữa nhiều container chạy trong Pod. Persistent Volume lưu giữ dữ liệu vượt ra ngoài vòng đời của một Pod. Chúng là lựa chọn tốt cho các ứng dụng cần dữ liệu tồn tại lâu hơn, ví dụ dưới dạng storage cho một ứng dụng dựa trên database. Trong chương này, chúng ta sẽ thực hành sử dụng các loại Volume khác nhau trong một Pod.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau trong chương trình thi:
>
> - Utilize persistent and ephemeral volumes (Sử dụng persistent volume và ephemeral volume)

## Làm việc với Storage

Các ứng dụng chạy trong container có thể dùng filesystem tạm thời để đọc và ghi file. Trong trường hợp container bị crash hoặc cluster/node khởi động lại, kubelet sẽ khởi động lại container. Mọi dữ liệu đã được ghi vào filesystem tạm thời sẽ bị mất và không thể khôi phục. Trên thực tế, container sẽ khởi động lại với trạng thái hoàn toàn sạch.

Có nhiều use case cần mount một Volume vào container. Chúng ta sẽ thấy một trong những use case nổi bật nhất ở Chương 8: dùng một ephemeral Volume để trao đổi dữ liệu giữa container ứng dụng chính và một sidecar. Hình 7-1 minh họa sự khác biệt giữa filesystem tạm thời của container và việc sử dụng Volume.

![Hình 7-1. Container sử dụng filesystem tạm thời so với sử dụng Volume](images/07-volumes/fig-01.png)

*Hình 7-1. Container sử dụng filesystem tạm thời so với sử dụng Volume*

### Các loại Volume

Mỗi Volume cần định nghĩa một loại (type). Loại này xác định phương tiện lưu trữ đứng sau Volume và hành vi runtime của nó.

**Ephemeral Volume**

Loại này tồn tại trong suốt vòng đời của một Pod. Ephemeral Volume hữu ích khi bạn muốn chia sẻ dữ liệu giữa nhiều container chạy trong Pod, hoặc khi bạn có thể dễ dàng tái tạo dữ liệu lưu trên Volume khi Pod khởi động lại.

**Persistent Volume**

Loại này lưu giữ dữ liệu vượt ra ngoài vòng đời của một Pod. Persistent Volume là lựa chọn tốt cho các ứng dụng cần dữ liệu tồn tại lâu hơn, ví dụ dưới dạng storage cho một ứng dụng dựa trên database.

Tài liệu Kubernetes cung cấp một danh sách dài các loại Volume. Bảng 7-1 đưa ra một danh sách chọn lọc các loại Volume mà tôi thấy là liên quan nhất đến kỳ thi.

**Bảng 7-1. Các loại Volume liên quan nhất đến kỳ thi**

| Loại | Mô tả |
|---|---|
| `emptyDir` | Thư mục rỗng trong Pod với quyền đọc/ghi. Chỉ được lưu giữ trong suốt vòng đời của Pod. Là lựa chọn tốt cho các hiện thực cache hoặc trao đổi dữ liệu giữa các container của một Pod. |
| `hostPath` | File hoặc thư mục từ filesystem của host node. Chỉ được hỗ trợ trên cluster một node và không dành cho production. |
| `configMap`, `secret` | Cung cấp cách để inject dữ liệu cấu hình. Để xem ví dụ thực tế, hãy xem Chương 19. |
| `nfs` | Một NFS (Network File System) share có sẵn. Lưu giữ dữ liệu sau khi Pod khởi động lại. |
| `persistentVolumeClaim` | Claim một Persistent Volume. Để biết thêm thông tin, xem "Tạo PersistentVolumeClaim". |

### Ephemeral Volume

Định nghĩa một ephemeral Volume cho Pod cần hai bước. Thứ nhất, bạn cần khai báo bản thân Volume bằng thuộc tính `spec.volumes[]`. Trong phần định nghĩa này, bạn cung cấp tên và loại. Chỉ khai báo Volume thôi thì chưa đủ. Thứ hai, Volume cần được mount vào một đường dẫn của container sử dụng nó thông qua `spec.containers[].volumeMounts[]`. Việc ánh xạ giữa Volume và volume mount diễn ra thông qua tên trùng khớp.

#### Tạo và mount một ephemeral Volume

Trong Ví dụ 7-1, được lưu trong file `pod-with-volume.yaml`, bạn có thể thấy định nghĩa của một Volume có loại `emptyDir`. Volume này được mount vào đường dẫn `/var/log/nginx` bên trong container tên `nginx`.

**Ví dụ 7-1. Một Pod định nghĩa và mount một ephemeral Volume**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: business-app
spec:
  volumes:
  - name: logs-volume
    emptyDir: {}
  containers:
  - image: nginx:1.25.1
    name: nginx
    volumeMounts:
    - mountPath: /var/log/nginx
      name: logs-volume
```

#### Tương tác với Volume

Hãy tạo Pod và xem liệu chúng ta có thể tương tác với Volume đã mount hay không. Các lệnh sau mở một shell tương tác sau khi Pod được tạo, rồi di chuyển đến đường dẫn mount. Bạn có thể thấy loại Volume `emptyDir` khởi tạo đường dẫn mount dưới dạng một thư mục rỗng. Có thể tạo file và thư mục mới tùy ý mà không bị giới hạn:

```text
$ kubectl create -f pod-with-volume.yaml
pod/business-app created
$ kubectl get pod business-app
NAME           READY   STATUS            RESTARTS      AGE
business-app   1/1     Running   0                     43s
$ kubectl exec business-app -it -- /bin/sh
# cd /var/log/nginx
# pwd
/var/log/nginx
# ls
# touch app-logs.txt
# ls
app-logs.txt
```

Để xem một use case minh họa cho loại Volume `emptyDir` được mount bởi nhiều hơn một container, hãy xem Chương 8.

### Persistent Volume

Dữ liệu lưu trên Volume tồn tại lâu hơn một lần container khởi động lại. Trong nhiều ứng dụng, dữ liệu tồn tại lâu hơn rất nhiều so với vòng đời của ứng dụng, container, Pod, node và thậm chí cả bản thân cluster. Tính bền vững của dữ liệu (data persistence) đảm bảo vòng đời của dữ liệu được tách rời khỏi vòng đời của các tài nguyên cluster. Một ví dụ điển hình là dữ liệu được lưu giữ bởi một database. Đó là trách nhiệm của một persistent Volume. Kubernetes mô hình hóa việc lưu giữ dữ liệu với sự trợ giúp của hai primitive: PersistentVolume và PersistentVolumeClaim.

PersistentVolume là primitive đại diện cho một phần storage trong Kubernetes cluster. Nó hoàn toàn tách rời khỏi Pod và vì vậy có vòng đời riêng. Object này nắm giữ nguồn của storage (ví dụ, storage do một cloud provider cung cấp). Một PersistentVolume hoặc được cung cấp bởi Kubernetes administrator, hoặc được gán động bằng cách ánh xạ tới một storage class.

PersistentVolumeClaim yêu cầu tài nguyên của một PersistentVolume — ví dụ, kích thước storage và kiểu truy cập. Trong Pod, bạn sẽ dùng loại `persistentVolumeClaim` để mount PersistentVolume đã được trừu tượng hóa thông qua PersistentVolumeClaim.

Hình 7-2 cho thấy quan hệ giữa Pod, PersistentVolumeClaim và PersistentVolume.

![Hình 7-2. Claim một PersistentVolume từ Pod](images/07-volumes/fig-02.png)

*Hình 7-2. Claim một PersistentVolume từ Pod*

#### Static provisioning so với dynamic provisioning

Một PersistentVolume có thể được tạo tĩnh (static) hoặc động (dynamic). Nếu chọn cách tiếp cận tĩnh, trước tiên bạn cần tạo một thiết bị lưu trữ rồi tham chiếu đến nó bằng cách tạo tường minh một object có kind là PersistentVolume. Cách tiếp cận động không yêu cầu bạn tạo object PersistentVolume. Nó sẽ được tạo tự động từ PersistentVolumeClaim bằng cách thiết lập tên storage class thông qua thuộc tính `spec.storageClassName`.

Storage class là một khái niệm trừu tượng định nghĩa một lớp (class) thiết bị lưu trữ (ví dụ, storage có hiệu năng chậm hoặc nhanh) được dùng cho các loại ứng dụng khác nhau. Việc thiết lập storage class là công việc của Kubernetes administrator. Để thảo luận sâu hơn về storage class, xem "Storage Class". Hiện tại, chúng ta sẽ tập trung vào static provisioning của PersistentVolume.

#### Tạo PersistentVolume

Khi bạn tự tạo một object PersistentVolume, chúng ta gọi cách tiếp cận này là static provisioning. PersistentVolume chỉ có thể được tạo bằng cách tiếp cận manifest-first (viết manifest trước). Tại thời điểm này, `kubectl` không cho phép tạo PersistentVolume bằng lệnh `create`. Mỗi PersistentVolume cần định nghĩa dung lượng storage bằng `spec.capacity` và access mode được thiết lập qua `spec.accessModes`. Xem "Các tùy chọn cấu hình cho PersistentVolume" để biết thêm về các tùy chọn cấu hình có sẵn cho PersistentVolume.

Ví dụ 7-2 tạo một PersistentVolume tên `db-pv` với dung lượng storage là `1Gi` và quyền đọc/ghi bởi một node duy nhất. Thuộc tính `hostPath` mount thư mục `/data/db` từ filesystem của host node. Chúng ta sẽ lưu YAML manifest này trong file `db-pv.yaml`.

**Ví dụ 7-2. YAML manifest định nghĩa một PersistentVolume**

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: db-pv
spec:
  capacity:
    storage: 1Gi
  accessModes:
    - ReadWriteOnce
  hostPath:
    path: /data/db
```

Khi kiểm tra PersistentVolume đã tạo, bạn sẽ thấy phần lớn thông tin mà bạn đã cung cấp trong manifest. Trạng thái `Available` cho biết object đã sẵn sàng để được claim. Reclaim policy xác định điều gì sẽ xảy ra với PersistentVolume sau khi nó được giải phóng (release) khỏi claim. Theo mặc định, object sẽ được giữ lại (retain). Ví dụ sau dùng lệnh dạng viết tắt `pv` để khỏi phải gõ `persistentvolume`:

```text
$ kubectl create -f db-pv.yaml
persistentvolume/db-pv created
$ kubectl get pv db-pv
NAME    CAPACITY   ACCESS MODES               RECLAIM POLICY          STATUS    \
  CLAIM   STORAGECLASS   REASON               AGE
db-pv   1Gi        RWO                        Retain                  Available \
                                              10s
```

#### Các tùy chọn cấu hình cho PersistentVolume

PersistentVolume cung cấp nhiều tùy chọn cấu hình quyết định hành vi runtime vốn có của nó. Với kỳ thi, điều quan trọng là phải hiểu các tùy chọn cấu hình volume mode, access mode và reclaim policy.

##### Volume mode

Volume mode xử lý loại thiết bị. Đó là thiết bị được dùng thông qua filesystem hoặc được hỗ trợ bởi một block device. Trường hợp phổ biến nhất là thiết bị filesystem. Bạn có thể thiết lập volume mode bằng thuộc tính `spec.volumeMode`. Bảng 7-2 liệt kê tất cả các volume mode có sẵn.

**Bảng 7-2. Các volume mode của PersistentVolume**

| Loại | Mô tả |
|---|---|
| `Filesystem` | Mặc định. Mount volume vào một thư mục của Pod sử dụng nó. Tạo filesystem trước nếu volume được hỗ trợ bởi một block device và thiết bị đó đang trống. |
| `Block` | Dùng cho volume dưới dạng raw block device không có filesystem trên đó. |

Volume mode không được hiển thị mặc định trong output console của lệnh `get pv`. Bạn sẽ cần cung cấp command-line option `-o wide` để thấy cột `VOLUMEMODE`, như sau:

```text
$ kubectl get pv -o wide
NAME    CAPACITY   ACCESS MODES               RECLAIM POLICY          STATUS    \
CLAIM      STORAGECLASS   REASON           AGE   VOLUMEMODE
db-pv      1Gi        RWO                    Retain                   Available \
                                           19m   Filesystem
```

##### Access mode

Mỗi PersistentVolume có thể biểu thị cách nó có thể được truy cập bằng thuộc tính `spec.accessModes`. Ví dụ, bạn có thể định nghĩa rằng volume chỉ có thể được mount bởi một Pod duy nhất ở chế độ đọc hoặc ghi, hoặc volume là chỉ đọc nhưng có thể được truy cập đồng thời từ nhiều node khác nhau. Bảng 7-3 tổng quan các access mode có sẵn. Ký hiệu dạng viết tắt của access mode thường được hiển thị trong output của một số lệnh cụ thể, ví dụ `get pv` hoặc `describe pv`.

**Bảng 7-3. Các access mode của PersistentVolume**

| Loại | Dạng viết tắt | Mô tả |
|---|---|---|
| `ReadWriteOnce` | RWO | Quyền đọc/ghi bởi một node duy nhất |
| `ReadOnlyMany` | ROX | Quyền chỉ đọc bởi nhiều node |
| `ReadWriteMany` | RWX | Quyền đọc/ghi bởi nhiều node |
| `ReadWriteOncePod` | RWOP | Quyền đọc/ghi, được mount bởi một Pod duy nhất |

Lệnh sau trích xuất các access mode từ PersistentVolume tên `db-pv`. Như bạn thấy, giá trị trả về là một mảng, nhấn mạnh thực tế rằng bạn có thể gán nhiều access mode cùng lúc:

```text
$ kubectl get pv db-pv -o jsonpath='{.spec.accessModes}'
["ReadWriteOnce"]
```

##### Reclaim policy

Bạn cũng có thể tùy chọn định nghĩa reclaim policy cho một PersistentVolume. Reclaim policy chỉ định điều gì sẽ xảy ra với object PersistentVolume khi PersistentVolumeClaim đã bind với nó bị xóa (xem Bảng 7-4). Với các PersistentVolume được tạo động, reclaim policy có thể được thiết lập qua thuộc tính `.reclaimPolicy` trong storage class. Với các PersistentVolume được tạo tĩnh, hãy dùng thuộc tính `spec.persistentVolumeReclaimPolicy` trong định nghĩa PersistentVolume.

**Bảng 7-4. Các reclaim policy của PersistentVolume**

| Loại | Mô tả |
|---|---|
| `Retain` | Mặc định. Khi PersistentVolumeClaim bị xóa, PersistentVolume được "giải phóng" (released) và có thể được reclaim. |
| `Delete` | Việc xóa sẽ loại bỏ PersistentVolume và storage liên kết với nó. |
| `Recycle` | Giá trị này đã bị deprecated. Bạn nên dùng một trong các giá trị còn lại. |

Lệnh này lấy reclaim policy được gán cho PersistentVolume tên `db-pv`:

```text
$ kubectl get pv db-pv -o jsonpath='{.spec.persistentVolumeReclaimPolicy}'
Retain
```

#### Tạo PersistentVolumeClaim

Object tiếp theo chúng ta cần tạo là PersistentVolumeClaim. Mục đích của nó là bind PersistentVolume với Pod. Hãy xem YAML manifest được lưu trong file `db-pvc.yaml`, như trong Ví dụ 7-3.

**Ví dụ 7-3. Định nghĩa một PersistentVolumeClaim**

```yaml
kind: PersistentVolumeClaim
apiVersion: v1
metadata:
  name: db-pvc
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: ""
  resources:
    requests:
      storage: 256Mi
```

Điều chúng ta muốn nói ở đây là: "Hãy cho tôi một PersistentVolume có thể đáp ứng yêu cầu tài nguyên 256Mi và cung cấp access mode `ReadWriteOnce`." Static provisioning nên dùng chuỗi rỗng cho thuộc tính `spec.storageClassName` nếu bạn không muốn nó tự động gán storage class mặc định. Việc bind tới một PersistentVolume phù hợp sẽ diễn ra tự động dựa trên các tiêu chí đó.

Sau khi tạo PersistentVolumeClaim, trạng thái được đặt là `Bound`, nghĩa là việc bind tới PersistentVolume đã thành công. Một khi việc bind đã diễn ra, không gì khác có thể bind tới nó nữa. Quan hệ binding là một-một. Không gì khác có thể bind tới PersistentVolume một khi nó đã được claim. Lệnh `get` sau dùng dạng viết tắt `pvc` thay cho `persistentvolumeclaim`:

```text
$ kubectl create -f db-pvc.yaml
persistentvolumeclaim/db-pvc created
$ kubectl get pvc db-pvc
NAME     STATUS   VOLUME   CAPACITY              ACCESS MODES          STORAGECLASS   AGE
db-pvc     Bound       db-pv       1Gi           RWO                                  111s
```

PersistentVolume chưa được mount bởi Pod nào. Vì vậy, khi xem chi tiết object sẽ hiển thị `<none>`. Dùng lệnh `describe` là một cách tốt để xác minh xem PersistentVolumeClaim đã được mount đúng cách hay chưa:

```text
$ kubectl describe pvc db-pvc
...
Used By:       <none>
...
```

#### Mount PersistentVolumeClaim trong Pod

Việc còn lại là mount PersistentVolumeClaim vào Pod muốn sử dụng nó. Bạn đã học cách mount một volume trong Pod. Điểm khác biệt lớn ở đây, như trong Ví dụ 7-4, là dùng `spec.volumes[].persistentVolumeClaim` và cung cấp tên của PersistentVolumeClaim.

**Ví dụ 7-4. Một Pod tham chiếu đến PersistentVolumeClaim**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app-consuming-pvc
spec:
  volumes:
  - name: app-storage
    persistentVolumeClaim:
      claimName: db-pvc
  containers:
  - image: alpine:3.18.2
    name: app
    command: ["/bin/sh"]
    args: ["-c", "while true; do sleep 60; done;"]
    volumeMounts:
      - mountPath: "/mnt/data"
        name: app-storage
```

Giả sử chúng ta đã lưu cấu hình trong file `app-consuming-pvc.yaml`. Sau khi tạo Pod từ manifest, bạn sẽ thấy Pod chuyển sang trạng thái `Ready`. Lệnh `describe` sẽ cung cấp thêm thông tin về volume:

```text
$ kubectl create -f app-consuming-pvc.yaml
pod/app-consuming-pvc created
$ kubectl get pods
NAME                      READY     STATUS         RESTARTS    AGE
app-consuming-pvc          1/1        Running      0              3s
$ kubectl describe pod app-consuming-pvc
...
Volumes:
   app-storage:
     Type:            PersistentVolumeClaim (a reference to a PersistentVolumeCl
                      in the same namespace)
      ClaimName:      db-pvc
      ReadOnly:       false
...
```

PersistentVolumeClaim giờ đây cũng hiển thị Pod đã mount nó:

```text
$ kubectl describe pvc db-pvc
...
Used By:            app-consuming-pvc
...
```

Giờ bạn có thể mở một shell tương tác vào Pod. Di chuyển đến đường dẫn mount tại `/mnt/data` sẽ cho bạn quyền truy cập vào PersistentVolume bên dưới:

```text
$ kubectl exec app-consuming-pvc -it -- /bin/sh
/ # cd /mnt/data
/mnt/data # ls -l
total 0
/mnt/data # touch test.db
/mnt/data # ls -l
total 0
-rw-r--r--         1 root         root                   0 Sep 29 23:59 test.db
```

### Storage Class

Storage class là một Kubernetes primitive định nghĩa một loại hay "lớp" (class) storage cụ thể. Các đặc tính storage điển hình có thể là loại (ví dụ, storage SSD tốc độ cao so với storage cloud từ xa, hoặc chính sách backup cho storage). Storage class được dùng để provision một PersistentVolume một cách động dựa trên các tiêu chí của nó. Trong thực tế, điều này có nghĩa là bạn không phải tự tạo object PersistentVolume. Provisioner được gán cho storage class sẽ đảm nhận việc đó. Hầu hết các cloud provider Kubernetes đều đi kèm một danh sách các provisioner có sẵn. Minikube đã tạo sẵn một storage class mặc định tên `standard`, bạn có thể truy vấn nó bằng lệnh sau:

```text
$ kubectl get storageclass
NAME                          PROVISIONER                        RECLAIMPOLICY \
  VOLUMEBINDINGMODE         ALLOWVOLUMEEXPANSION          AGE
standard (default)         k8s.io/minikube-hostpath             Delete        \
  Immediate                 false                         108d
```

#### Tạo storage class

Storage class chỉ có thể được tạo theo cách declarative với sự trợ giúp của một YAML manifest. Tối thiểu, bạn cần khai báo provisioner. Tất cả các thuộc tính khác là tùy chọn và sẽ dùng giá trị mặc định nếu không được cung cấp khi tạo. Hầu hết các provisioner cho phép bạn thiết lập các tham số đặc thù cho loại storage. Ví dụ 7-5 định nghĩa một storage class trên Google Compute Engine, được chỉ định bởi provisioner `kubernetes.io/gce-pd`.

**Ví dụ 7-5. Định nghĩa một storage class**

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast
provisioner: kubernetes.io/gce-pd
parameters:
  type: pd-ssd
  replication-type: regional-pd
```

Nếu bạn đã lưu nội dung YAML trong file `fast-sc.yaml`, lệnh sau sẽ tạo object. Storage class có thể được liệt kê bằng lệnh `get storageclass`:

```text
$ kubectl create -f fast-sc.yaml
storageclass.storage.k8s.io/fast created
$ kubectl get storageclass
NAME                       PROVISIONER                          RECLAIMPOLICY \
  VOLUMEBINDINGMODE         ALLOWVOLUMEEXPANSION          AGE
fast                       kubernetes.io/gce-pd                 Delete        \
  Immediate                 false                         4s
...
```

#### Sử dụng storage class

Việc provision một PersistentVolume theo cách động đòi hỏi phải gán storage class khi bạn tạo PersistentVolumeClaim. Ví dụ 7-6 cho thấy cách dùng thuộc tính `spec.storageClassName` để gán storage class tên `standard`.

**Ví dụ 7-6. Sử dụng storage class trong PersistentVolumeClaim**

```yaml
kind: PersistentVolumeClaim
apiVersion: v1
metadata:
  name: db-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 512Mi
  storageClassName: standard
```

Object PersistentVolume tương ứng sẽ chỉ được tạo nếu storage class có thể provision một PersistentVolume phù hợp bằng provisioner của nó. Điều quan trọng cần hiểu là Kubernetes không hiển thị thông báo lỗi hay cảnh báo nào nếu điều đó không xảy ra.

Lệnh sau hiển thị PersistentVolumeClaim và PersistentVolume đã được tạo. Như bạn thấy, tên của PersistentVolume được provision động sử dụng một chuỗi hash để đảm bảo tên là duy nhất:

```text
$ kubectl get pv,pvc
NAME                                                                          CAPACITY \
  ACCESS MODES       RECLAIM POLICY      STATUS     CLAIM                  STORAGECLASS \
  REASON AGE
persistentvolume/pvc-b820b919-f7f7-4c74-9212-ef259d421734  512Mi \
    RWO           Delete          Bound   default/db-pvc standard \
                        2s

NAME                                    STATUS    VOLUME
CAPACITY     ACCESS MODES       STORAGECLASS      AGE
persistentvolumeclaim/db-pvc Bound                pvc-b820b919-f7f7-4c74-9212-ef259d42
512Mi     RWO           standard                  2s
```

Các bước mount PersistentVolumeClaim từ Pod là như nhau đối với cả static provisioning lẫn dynamic provisioning. Tham khảo "Mount PersistentVolumeClaim trong Pod" để biết thêm thông tin.

## Tóm tắt

Kubernetes cung cấp khái niệm Volume để hiện thực use case này. Pod mount một Volume vào một đường dẫn trong container. Kubernetes cung cấp nhiều loại Volume để đáp ứng các yêu cầu khác nhau.

PersistentVolume lưu trữ dữ liệu vượt qua cả việc Pod hay cluster/node khởi động lại. Các object này được tách rời khỏi vòng đời của Pod và vì vậy được biểu diễn bởi một Kubernetes primitive riêng. PersistentVolumeClaim trừu tượng hóa các chi tiết hiện thực bên dưới của PersistentVolume và đóng vai trò trung gian giữa Pod và PersistentVolume.

## Những điểm cốt yếu cho kỳ thi

**Luyện tập định nghĩa và sử dụng ephemeral Volume**

Volume là một khái niệm xuyên suốt, được áp dụng trong nhiều phần khác nhau của kỳ thi. Hãy biết nơi tìm tài liệu liên quan để định nghĩa Volume cũng như vô số cách sử dụng Volume từ container. Nhất định hãy đọc Chương 19 để tìm hiểu sâu cách mount ConfigMap và Secret dưới dạng Volume, và Chương 8 để biết cách chia sẻ Volume giữa hai container.

**Nắm vững cơ chế định nghĩa và sử dụng PersistentVolume**

Việc tạo một PersistentVolume liên quan đến khá nhiều thành phần. Hãy hiểu các tùy chọn cấu hình cho PersistentVolume và PersistentVolumeClaim cũng như cách chúng phối hợp với nhau. Hãy thử mô phỏng các tình huống khiến PersistentVolumeClaim không thể bind thành công. Sau đó khắc phục tình huống bằng các biện pháp đối phó phù hợp. Hãy thuộc lòng các lệnh dạng viết tắt `pv` và `pvc` để tiết kiệm thời gian quý báu trong kỳ thi.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một Pod YAML manifest với hai container dùng image `alpine:3.12.0`. Cung cấp một lệnh cho cả hai container để giữ chúng chạy mãi mãi.

   Định nghĩa một Volume loại `emptyDir` cho Pod. Container 1 cần mount Volume vào đường dẫn `/etc/a`, và container 2 cần mount Volume vào đường dẫn `/etc/b`.

   Mở một shell tương tác cho container 1 và tạo thư mục `data` trong đường dẫn mount. Di chuyển vào thư mục đó và tạo file `hello.txt` với nội dung "Hello World." Thoát khỏi container.

   Mở một shell tương tác cho container 2 và di chuyển đến thư mục `/etc/b/data`. Xem nội dung của file `hello.txt`. Thoát khỏi container.

2. Tạo một PersistentVolume tên `logs-pv` ánh xạ tới hostPath `/var/logs`. Access mode cần là `ReadWriteOnce` và `ReadOnlyMany`. Provision dung lượng storage là 5Gi. Đảm bảo trạng thái của PersistentVolume hiển thị `Available`.

   Tạo một PersistentVolumeClaim tên `logs-pvc`. Nó sử dụng quyền truy cập `ReadWriteOnce`. Yêu cầu dung lượng 2Gi. Đảm bảo trạng thái của PersistentVolume hiển thị `Bound`.

   Mount PersistentVolumeClaim trong một Pod chạy image `nginx` tại đường dẫn mount `/var/log/nginx`.

   Mở một shell tương tác vào container và tạo một file mới tên `my-nginx.log` trong `/var/log/nginx`. Thoát khỏi Pod.

   Xóa Pod và tạo lại nó với cùng YAML manifest. Mở một shell tương tác vào Pod, di chuyển đến thư mục `/var/log/nginx` và tìm file bạn đã tạo trước đó.

> **Thực hành thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các bài lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đây bao quát nội dung của chương này:
>
> - Creating a Pod with Volume of Type emptydir
> - Creating and Using a PersistentVolume with Static Provisioning
> - Creating and Using a PersistentVolume with Dynamic Provisioning
