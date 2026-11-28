# Phụ lục A. Đáp án các câu hỏi ôn tập

## Chương 4, Containers

1. Dockerfile được cung cấp dùng để build một ứng dụng dựa trên nodejs. Tất cả các file cần thiết để chạy ứng dụng đều nằm trong cùng thư mục. Xem xét kỹ hơn, bạn sẽ thấy Dockerfile expose port 3000. Build container image bằng lệnh sau:

```bash
$ docker build -t nodejs-hello-world:1.0.0 .
```

Bạn có thể tìm thấy container image bằng cách liệt kê các image:

```bash
$ docker images
REPOSITORY           TAG     IMAGE ID       CREATED          SIZE
nodejs-hello-world   1.0.0   0cc723ca8b06   15 seconds ago   180MB
```

Chạy container ở chế độ detached bằng lệnh sau. Hãy đảm bảo ánh xạ port 80 tới port 3000 mà container expose:

```bash
$ docker run -d -p 80:3000 nodejs-hello-world:1.0.0
9e0f1abcef415e902422117de7644544cdd08ae158a1cd0b2a2d182fcf056cab
```

Bạn có thể xem thông tin chi tiết về container bằng cách liệt kê các container:

```bash
$ docker container ls
CONTAINER ID   IMAGE                      COMMAND                  ...
9e0f1abcef41   nodejs-hello-world:1.0.0   "docker-entrypoint.s…"   ...
```

Giờ bạn có thể truy cập ứng dụng trên port 80 bằng `curl` hoặc `wget`:

```bash
$ curl localhost
Hello World
$ wget localhost
--2023-05-09 08:38:30--  http://localhost/
Resolving localhost (localhost)... ::1, 127.0.0.1
Connecting to localhost (localhost)|::1|:80... connected.
HTTP request sent, awaiting response... 200 OK
...
2023-05-09 08:38:30 (2.29 MB/s) - ‘index.html’ saved [12/12]
```

Bạn có thể lấy log do ứng dụng ghi ra bằng lệnh sau:

```bash
$ docker logs 9e0f1abcef41
Magic happens on port 3000
```

2. Sửa hai dòng đầu tiên của Dockerfile như sau:

```dockerfile
FROM node:20.4-alpine
WORKDIR /node
...
```

Build container image bằng lệnh sau:

```bash
$ docker build -t nodejs-hello-world:1.1.0 .
```

Bạn có thể tìm thấy container image bằng cách liệt kê các image. Kích thước của container image tăng nhẹ thêm 1 MB:

```bash
$ docker images
REPOSITORY           TAG       IMAGE ID       CREATED         SIZE
nodejs-hello-world   1.1.0     d332031cb5b6   4 seconds ago   181MB
```

3. Tải container image về bằng lệnh `docker pull`:

```bash
$ docker pull alpine:3.18.2
```

Lúc này container image đã có sẵn:

```bash
$ docker images alpine
REPOSITORY   TAG       IMAGE ID       CREATED         SIZE
alpine       3.18.2    c1aabb73d233   4 weeks ago     7.33MB
```

Để lưu container image ra file, chạy lệnh sau:

```bash
$ docker save -o alpine-3.18.2.tar alpine:3.18.2
$ ls
alpine-3.18.2.tar
```

Xoá container image khỏi máy local:

```bash
$ docker image rm alpine:3.18.2
Untagged: alpine:3.18.2
Untagged: alpine@sha256:82d1e9d7ed48a7523bdebc18cf6290bdb97b82302a8a9
c27d4fe885949ea94d1
Deleted: sha256:c1aabb73d2339c5ebaa3681de2e9d9c18d57485045a4e311d9f80
04bec208d67
Deleted: sha256:78a822fe2a2d2c84f3de4a403188c45f623017d6a4521d23047c9
fbb0801794c
```

Container image không còn xuất hiện trong danh sách nữa:

```bash
$ docker images alpine
REPOSITORY   TAG       IMAGE ID   CREATED   SIZE
```

Có thể nạp container image từ file bằng lệnh sau:

```bash
$ docker load --input alpine-3.18.2.tar
78a822fe2a2d: Loading layer [========================================
==========>]  7.622MB/7.622MB
Loaded image: alpine:3.18.2
```

Container image đã được khôi phục từ file TAR:

```bash
$ docker images alpine
REPOSITORY   TAG       IMAGE ID       CREATED         SIZE
alpine       3.18.2    c1aabb73d233   4 weeks ago     7.33MB
```

## Chương 5, Pods and Namespaces

1. Bạn có thể dùng cách imperative hoặc cách declarative. Trước tiên, ta sẽ xem cách tạo namespace theo kiểu imperative:

```bash
$ kubectl create namespace ckad
```

Tạo Pod:

```bash
$ kubectl run nginx --image=nginx:1.17.10 --port=80 --namespace=ckad
```

Ngoài ra, bạn có thể dùng cách declarative. Tạo một YAML manifest mới trong file có tên `ckad-namespace.yaml` với nội dung sau:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: ckad
```

Tạo namespace từ YAML manifest:

```bash
$ kubectl apply -f ckad-namespace.yaml
```

Tạo một YAML manifest mới trong file `nginx-pod.yaml` với nội dung sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  containers:
  - name: nginx
    image: nginx:1.17.10
    ports:
    - containerPort: 80
```

Tạo Pod từ YAML manifest:

```bash
$ kubectl apply -f nginx-pod.yaml --namespace=ckad
```

Bạn có thể dùng option dòng lệnh `-o wide` để lấy địa chỉ IP của Pod:

```bash
$ kubectl get pod nginx --namespace=ckad -o wide
```

Thông tin tương tự cũng có được khi bạn truy vấn chi tiết của Pod:

```bash
$ kubectl describe pod nginx --namespace=ckad | grep IP:
```

Bạn có thể dùng các option dòng lệnh `--rm` và `-it` để khởi chạy một Pod tạm thời. Lệnh sau giả định rằng địa chỉ IP của Pod tên `nginx` là 10.1.0.66:

```bash
$ kubectl run busybox --image=busybox:1.36.1 --restart=Never --rm -it
  -n ckad -- wget -O- 10.1.0.66:80
```

Để tải log về, chỉ cần dùng lệnh `logs` đơn giản:

```bash
$ kubectl logs nginx --namespace=ckad
```

Việc chỉnh sửa live object là không được phép. Bạn sẽ nhận được thông báo lỗi nếu cố thêm các environment variable:

```bash
$ kubectl edit pod nginx --namespace=ckad
```

Bạn sẽ phải tạo lại object bằng một YAML manifest đã chỉnh sửa, nhưng trước hết bạn cần xoá object hiện có:

```bash
$ kubectl delete pod nginx --namespace=ckad
```

Sửa YAML manifest hiện có trong file `nginx-pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  containers:
  - name: nginx
    image: nginx:1.17.10
    ports:
    - containerPort: 80
    env:
    - name: DB_URL
      value: postgresql://mydb:5432
    - name: DB_USERNAME
      value: admin
```

Áp dụng các thay đổi:

```bash
$ kubectl apply -f nginx-pod.yaml --namespace=ckad
```

Dùng lệnh `exec` để mở một shell tương tác vào container:

```bash
$ kubectl exec -it nginx --namespace=ckad -- /bin/sh
# ls -l
```

2. Kết hợp các option dòng lệnh `-o yaml` và `--dry-run=client` để ghi YAML được sinh ra vào một file. Hãy nhớ escape các ký tự nháy kép của chuỗi được lệnh `echo` in ra:

```bash
$ kubectl run loop --image=busybox:1.36.1 -o yaml --dry-run=client \
  --restart=Never -- /bin/sh -c 'for i in 1 2 3 4 5 6 7 8 9 10; \
  do echo "Welcome $i times"; done' \
  > pod.yaml
```

Tạo Pod từ YAML manifest:

```bash
$ kubectl apply -f pod.yaml --namespace=ckad
```

Trạng thái của Pod sẽ là `Completed`, vì command được thực thi trong container không chạy trong một vòng lặp vô hạn:

```bash
$ kubectl get pod loop --namespace=ckad
```

Không thể thay đổi command của container đối với các Pod đang tồn tại. Hãy xoá Pod để bạn có thể sửa file manifest và tạo lại object:

```bash
$ kubectl delete pod loop --namespace=ckad
```

Thay đổi nội dung YAML manifest:

```yaml
apiVersion: v1
kind: Pod
metadata:
  creationTimestamp: null
  labels:
    run: loop
  name: loop
spec:
  containers:
  - args:
    - /bin/sh
    - -c
    - while true; do date; sleep 10; done
    image: busybox:1.36.1
    name: loop
    resources: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Never
status: {}
```

Tạo Pod từ YAML manifest:

```bash
$ kubectl apply -f pod.yaml --namespace=ckad
```

Bạn có thể xem các event của Pod bằng cách grep theo từ khoá:

```bash
$ kubectl describe pod loop --namespace=ckad | grep -C 10 Events:
```

Bạn chỉ cần xoá namespace, thao tác này sẽ xoá toàn bộ object bên trong namespace đó:

```bash
$ kubectl delete namespace ckad
```

## Chương 6, Jobs and CronJobs

1. Bắt đầu bằng việc tạo một file YAML manifest tên `random-hash-job.yaml`. Nội dung của file có thể trông như sau:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: random-hash
spec:
  parallelism: 2
  completions: 5
  backoffLimit: 4
  template:
    spec:
      containers:
      - name: random-hash
        image: alpine:3.17.3
        command: ["/bin/sh", "-c", "echo $RANDOM | base64 | head -c 20"]
      restartPolicy: Never
```

Tạo Job từ YAML manifest:

```bash
$ kubectl apply -f random-hash-job.yaml
job.batch/random-hash created
```

Kết quả sẽ là năm Pod, tương ứng với số lần hoàn thành (completions). Bạn có thể kết hợp lệnh `kubectl` với lệnh `grep` để dễ dàng tìm các Pod do Job tên `random-hash` quản lý:

```bash
$ kubectl get pods | grep "random-hash-"
NAME                READY   STATUS      RESTARTS   AGE
random-hash-4qk96   0/1     Completed   0          46s
random-hash-ld2sl   0/1     Completed   0          39s
random-hash-xcmts   0/1     Completed   0          35s
random-hash-xxlhk   0/1     Completed   0          46s
random-hash-z9xc4   0/1     Completed   0          39s
```

Bạn có thể chọn một trong các Pod theo tên và lấy log của nó. Log tải về sẽ chứa chuỗi hash đã được sinh ra:

```bash
$ kubectl logs random-hash-4qk96
MTgxMTIK
```

Xoá Job cũng sẽ xoá luôn các Pod do Job đó quản lý:

```bash
$ kubectl delete job random-hash
job.batch "random-hash" deleted
$ kubectl get pods | grep -E "random-hash-" -c
0
```

2. Bạn có thể dùng image `nginx:1.25.1`, image này có cài sẵn công cụ dòng lệnh `curl`. Biểu thức cron Unix cho job này là `*/2 * * * *`:

```bash
$ kubectl create cronjob google-ping --schedule="*/2 * * * *" \
  --image=nginx:1.25.1 -- /bin/sh -c 'curl google.com'
cronjob.batch/google-ping created
```

Bạn có thể theo dõi khi nào CronJob được thực thi bằng option dòng lệnh `-w`:

```bash
$ kubectl get cronjob -w
NAME          SCHEDULE      SUSPEND   ACTIVE   LAST SCHEDULE   AGE
google-ping   */2 * * * *   False     0        115s            2m10s
google-ping   */2 * * * *   False     1        6s              2m21s
google-ping   */2 * * * *   False     0        16s             2m31s
google-ping   */2 * * * *   False     1        6s              4m21s
google-ping   */2 * * * *   False     0        16s             4m31s
```

Gán tường minh giá trị 7 cho thuộc tính `spec.successfulJobsHistoryLimit` của live object. YAML manifest thu được phải có cấu hình như sau:

```yaml
...
spec:
  successfulJobsHistoryLimit: 7
...
```

Sửa giá trị mặc định của `spec.concurrencyPolicy` của live object. YAML manifest thu được phải có cấu hình như sau:

```yaml
...
spec:
  concurrencyPolicy: Forbid
...
```

## Chương 7, Volumes

1. Bắt đầu bằng việc sinh YAML manifest bằng lệnh `run` kết hợp với option `--dry-run`:

```bash
$ kubectl run alpine --image=alpine:3.12.0 --dry-run=client \
  --restart=Never -o yaml -- /bin/sh -c "while true; do sleep 60; \
  done;" > multi-container-alpine.yaml
$ vim multi-container-alpine.yaml
```

Sau khi chỉnh sửa Pod, manifest có thể trông như dưới đây. Tên các container ở đây là `container1` và `container2`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  creationTimestamp: null
  labels:
    run: alpine
  name: alpine
spec:
  containers:
  - args:
    - /bin/sh
    - -c
    - while true; do sleep 60; done;
    image: alpine:3.12.0
    name: container1
    resources: {}
  - args:
    - /bin/sh
    - -c
    - while true; do sleep 60; done;
    image: alpine:3.12.0
    name: container2
    resources: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
```

Tiếp tục sửa YAML manifest bằng cách thêm Volume và các mount path cho cả hai container. Cuối cùng, định nghĩa Pod có thể trông như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  creationTimestamp: null
  labels:
    run: alpine
  name: alpine
spec:
  volumes:
  - name: shared-vol
    emptyDir: {}
  containers:
  - args:
    - /bin/sh
    - -c
    - while true; do sleep 60; done;
    image: alpine:3.12.0
    name: container1
    volumeMounts:
    - name: shared-vol
      mountPath: /etc/a
    resources: {}
  - args:
    - /bin/sh
    - -c
    - while true; do sleep 60; done;
    image: alpine:3.12.0
    name: container2
    volumeMounts:
    - name: shared-vol
      mountPath: /etc/b
    resources: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
```

Tạo Pod và kiểm tra xem nó đã được tạo đúng chưa. Bạn sẽ thấy Pod ở trạng thái `Running` với hai container ở trạng thái ready:

```bash
$ kubectl apply -f multi-container-alpine.yaml
pod/alpine created
$ kubectl get pods
NAME     READY   STATUS    RESTARTS   AGE
alpine   2/2     Running   0          18s
```

Dùng lệnh `exec` để mở shell vào container tên `container1`. Tạo file `/etc/a/data/hello.txt` với nội dung tương ứng:

```bash
$ kubectl exec alpine -c container1 -it -- /bin/sh
/ # cd /etc/a
/etc/a # ls -l
total 0
/etc/a # mkdir data
/etc/a # cd data/
/etc/a/data # echo "Hello World" > hello.txt
/etc/a/data # cat hello.txt
Hello World
/etc/a/data # exit
```

Dùng lệnh `exec` để mở shell vào container tên `container2`. Nội dung của file `/etc/b/data/hello.txt` phải là “Hello World”:

```bash
$ kubectl exec alpine -c container2 -it -- /bin/sh
/ # cat /etc/b/data/hello.txt
Hello World
/ # exit
```

2. Bắt đầu bằng việc tạo một file mới tên `logs-pv.yaml`. Nội dung có thể như sau:

```yaml
kind: PersistentVolume
apiVersion: v1
metadata:
  name: logs-pv
spec:
  capacity:
    storage: 5Gi
  accessModes:
    - ReadWriteOnce
    - ReadOnlyMany
  hostPath:
    path: /var/logs
```

Tạo object PersistentVolume và kiểm tra trạng thái của nó:

```bash
$ kubectl create -f logs-pv.yaml
persistentvolume/logs-pv created
$ kubectl get pv
NAME      CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS     CLAIM
  STORAGECLASS   REASON   AGE
logs-pv   5Gi        RWO,ROX        Retain           Available \
                          18s
```

Tạo file `logs-pvc.yaml` để định nghĩa PersistentVolumeClaim. YAML manifest sau đây cho thấy nội dung của nó:

```yaml
kind: PersistentVolumeClaim
apiVersion: v1
metadata:
  name: logs-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 2Gi
  storageClassName: ""
```

Tạo object PersistentVolume và kiểm tra trạng thái của nó:

```bash
$ kubectl create -f logs-pvc.yaml
persistentvolumeclaim/logs-pvc created
$ kubectl get pvc
NAME      STATUS  VOLUME                                    CAPACITY \
  ACCESS MODES  STORAGECLASS  AGE
logs-pvc  Bound   pvc-47ac2593-2cd2-4213-9e31-450bc98bb43f  2Gi \
  RWO           standard      11s
```

Tạo YAML manifest cơ bản bằng option dòng lệnh `--dry-run`:

```bash
$ kubectl run nginx --image=nginx:1.25.1 --dry-run=client \
  -o yaml > nginx-pod.yaml
```

Bây giờ, sửa file `nginx-pod.yaml` và gắn PersistentVolumeClaim vào Pod:

```yaml
apiVersion: v1
kind: Pod
metadata:
  creationTimestamp: null
  labels:
    run: nginx
  name: nginx
spec:
  volumes:
    - name: logs-volume
      persistentVolumeClaim:
        claimName: logs-pvc
  containers:
  - image: nginx:1.25.1
    name: nginx
    volumeMounts:
      - mountPath: "/var/log/nginx"
        name: logs-volume
    resources: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Never
status: {}
```

Tạo Pod bằng lệnh sau và kiểm tra trạng thái của nó:

```bash
$ kubectl apply -f nginx-pod.yaml
pod/nginx created
$ kubectl get pods
NAME    READY   STATUS    RESTARTS   AGE
nginx   1/1     Running   0          8s
```

Dùng lệnh `exec` để mở một shell tương tác vào Pod và tạo một file trong thư mục đã được mount:

```bash
$ kubectl exec nginx -it -- /bin/sh
# cd /var/log/nginx
# touch my-nginx.log
# ls
access.log  error.log  my-nginx.log
# exit
```

Sau khi bạn tạo lại Pod, file được lưu trên PersistentVolume vẫn phải còn tồn tại:

```bash
$ kubectl delete pod nginx
$ kubectl apply -f nginx-pod.yaml
pod/nginx created
$ kubectl exec nginx -it -- /bin/sh
# cd /var/log/nginx
# ls
access.log  error.log  my-nginx.log
# exit
```


## Chương 8, Multi-Container Pods

1. Bạn có thể bắt đầu bằng việc sinh YAML manifest ở chế độ dry-run. Manifest thu được sẽ thiết lập container ứng dụng chính:

```bash
$ kubectl run complex-pod --image=nginx:1.25.1 --port=80 \
  --restart=Never -o yaml --dry-run=client > complex-pod.yaml
```

Sửa file manifest bằng cách thêm init container và thay đổi một số thiết lập mặc định đã được sinh ra. Manifest hoàn chỉnh có thể trông như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: complex-pod
spec:
  initContainers:
  - image: busybox:1.36.1
    name: setup
    command: ['sh', '-c', 'wget -O- google.com']
  containers:
  - image: nginx:1.25.1
    name: app
    ports:
    - containerPort: 80
    resources: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Never
status: {}
```

Chạy lệnh `create` để tạo Pod. Kiểm tra xem Pod có đang chạy bình thường không:

```bash
$ kubectl apply -f complex-pod.yaml
pod/complex-pod created
$ kubectl get pod complex-pod
NAME          READY   STATUS    RESTARTS   AGE
complex-pod   1/1     Running   0          27s
```

Dùng lệnh `logs` và trỏ nó tới init container để tải output log về:

```bash
$ kubectl logs complex-pod -c setup
Connecting to google.com (172.217.1.206:80)
Connecting to www.google.com (172.217.2.4:80)
writing to stdout
...
```

Bạn cũng có thể nhắm tới ứng dụng chính. Ở đây bạn sẽ mở một shell tương tác và chạy lệnh `ls`:

```bash
$ kubectl exec complex-pod -it -c app -- /bin/sh
# ls
bin  dev  docker-entrypoint.sh  home  lib64  mnt  proc  run \
srv  tmp  var  boot  docker-entrypoint.d  etclib  media  opt \
root  sbin  sys  usr
# exit
```

Tránh việc xoá Pod theo kiểu graceful bằng cách thêm các option `--grace-period=0` và `--force`:

```bash
$ kubectl delete pod complex-pod --grace-period=0 --force
warning: Immediate deletion does not wait for confirmation that the \
running resource has been terminated. The resource may continue to run
on the cluster indefinitely.
pod "complex-pod" force deleted
```

2. Bạn có thể bắt đầu bằng việc sinh YAML manifest ở chế độ dry-run. Manifest thu được sẽ thiết lập container ứng dụng chính:

```bash
$ kubectl run data-exchange --image=busybox:1.36.1 --restart=Never \
  -o yaml --dry-run=client > data-exchange.yaml
```

Sửa file manifest bằng cách thêm sidecar container và thay đổi một số thiết lập mặc định đã được sinh ra. Manifest hoàn chỉnh có thể trông như dưới đây:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: data-exchange
spec:
  containers:
  - image: busybox:1.36.1
    name: main-app
    command: ['sh', '-c', 'counter=1; while true; do touch \
              "/var/app/data/$counter-data.txt"; counter=$((counter+1)); \
              sleep 30; done']
    resources: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Never
status: {}
```

Chỉ cần thêm sidecar container bên cạnh container ứng dụng chính với command phù hợp. Bổ sung vào YAML manifest hiện có:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: data-exchange
spec:
  containers:
  - image: busybox:1.36.1
    name: main-app
    command: ['sh', '-c', 'counter=1; while true; do touch \
              "/var/app/data/$counter-data.txt"; counter=$((counter+1)); \
              sleep 30; done']
    resources: {}
  - image: busybox:1.36.1
    name: sidecar
    command: ['sh', '-c', 'while true; do ls -dq /var/app/data/*-data.txt \
              | wc -l; sleep 30; done']
  dnsPolicy: ClusterFirst
  restartPolicy: Never
status: {}
```

Sửa manifest để dùng một Volume cho việc trao đổi file giữa container ứng dụng chính và sidecar container:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: data-exchange
spec:
  containers:
  - image: busybox:1.36.1
    name: main-app
    command: ['sh', '-c', 'counter=1; while true; do touch \
              "/var/app/data/$counter-data.txt"; counter=$((counter+1)); \
              sleep 30; done']
    volumeMounts:
    - name: data-dir
      mountPath: "/var/app/data"
    resources: {}
  - image: busybox:1.36.1
    name: sidecar
    command: ['sh', '-c', 'while true; do ls -d /var/app/data/*-data.txt \
              | wc -l; sleep 30; done']
    volumeMounts:
    - name: data-dir
      mountPath: "/var/app/data"
  volumes:
  - name: data-dir
    emptyDir: {}
  dnsPolicy: ClusterFirst
  restartPolicy: Never
status: {}
```

Tạo Pod, kiểm tra xem nó đã tồn tại chưa, và theo dõi (tail) log của sidecar container. Số lượng file sẽ tăng dần theo thời gian:

```bash
$ kubectl apply -f data-exchange.yaml
pod/data-exchange created
$ kubectl get pod data-exchange
NAME            READY   STATUS    RESTARTS   AGE
data-exchange   2/2     Running   0          31s
$ kubectl logs data-exchange -c sidecar -f
1
2
...
```

Xoá Pod:

```bash
$ kubectl delete pod data-exchange
pod "data-exchange" deleted
```

## Chương 9, Labels and Annotations

1. Bắt đầu bằng việc tạo các Pod. Bạn có thể gán label ngay tại thời điểm tạo:

```bash
$ kubectl run pod-1 --image=nginx:1.25.1 \
  --labels=tier=frontend,team=artemidis
pod/pod-1 created
$ kubectl run pod-2 --image=nginx:1.25.1 \
  --labels=tier=backend,team=artemidis
pod/pod-2 created
$ kubectl run pod-3 --image=nginx:1.25.1 \
  --labels=tier=backend,team=artemidis
pod/pod-3 created
$ kubectl get pods --show-labels
NAME    READY   STATUS    RESTARTS   AGE   LABELS
pod-1   1/1     Running   0          30s   team=artemidis,tier=frontend
pod-2   1/1     Running   0          24s   team=artemidis,tier=backend
pod-3   1/1     Running   0          16s   team=artemidis,tier=backend
```

Bạn có thể chỉnh sửa live object để thêm annotation hoặc dùng lệnh `annotate`. Ở đây ta sẽ dùng lệnh imperative:

```bash
$ kubectl annotate pod pod-1 pod-3 deployer='Benjamin Muschko'
pod/pod-1 annotated
pod/pod-3 annotated
$ kubectl describe pod pod-1 pod-3 | grep Annotations:
Annotations:  deployer: Benjamin Muschko
Annotations:  deployer: Benjamin Muschko
```

Việc chọn theo label đòi hỏi bạn kết hợp tiêu chí dựa trên đẳng thức (equality-based) và dựa trên tập hợp (set-based) để tìm các Pod:

```bash
$ kubectl get pods -l tier=backend,'team in (artemidis,aircontrol)' \
  --show-labels
NAME    READY   STATUS    RESTARTS   AGE     LABELS
pod-2   1/1     Running   0          6m38s   team=artemidis,tier=backend
pod-3   1/1     Running   0          6m30s   team=artemidis,tier=backend
```

2. Định nghĩa một Pod trong file `pod-well-known.yaml`. Thêm các label dành riêng `app.kubernetes.io/name` và `app.kubernetes.io/managed-by`. YAML manifest thu được có thể trông như dưới đây:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
  labels:
    app.kubernetes.io/name: F5-nginx
    app.kubernetes.io/managed-by: helm
spec:
  containers:
  - image: nginx:1.25.1
    name: nginx
```

Tạo object từ YAML manifest:

```bash
$ kubectl apply -f pod-well-known.yaml
pod/nginx created
```

Để xem các label đã được gán, dùng lệnh `describe` hoặc lệnh `get` kết hợp với option `--show-labels`:

```bash
$ kubectl describe pod nginx
...
Labels:           app.kubernetes.io/managed-by=helm
                  app.kubernetes.io/name=F5-nginx
...
$ kubectl get pod nginx --show-labels
NAME    READY   STATUS    RESTARTS   AGE   LABELS
nginx   1/1     Running   0          18s   app.kubernetes.io/\
managed-by=helm,app.kubernetes.io/name=F5-nginx
```

## Chương 10, Deployments

1. Tạo YAML manifest cho một Deployment trong file `nginx-deployment.yaml`. Label selector phải khớp với các label được gán cho Pod template. Đoạn code sau cho thấy nội dung của file YAML manifest:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
  labels:
    tier: backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: v1
  template:
    metadata:
      labels:
        app: v1
    spec:
      containers:
      - image: nginx:1.23.0
        name: nginx
```

Tạo Deployment bằng cách trỏ tới YAML manifest. Kiểm tra trạng thái của Deployment:

```bash
$ kubectl apply -f nginx-deployment.yaml
deployment.apps/nginx created
$ kubectl get deployment nginx
NAME    READY   UP-TO-DATE   AVAILABLE   AGE
nginx   3/3     3            3           10s
```

Đặt image mới và kiểm tra lịch sử revision:

```bash
$ kubectl set image deployment/nginx nginx=nginx:1.23.4
deployment.apps/nginx image updated
$ kubectl rollout history deployment nginx
deployment.apps/nginx
REVISION  CHANGE-CAUSE
1         <none>
2         <none>
$ kubectl rollout history deployment nginx --revision=2
deployment.apps/nginx with revision #2
Pod Template:
  Labels:       app=v1
        pod-template-hash=5bd95c598
  Containers:
   nginx:
    Image:      nginx:1.23.4
    Port:       <none>
    Host Port:  <none>
    Environment:        <none>
    Mounts:     <none>
  Volumes:      <none>
```

Thêm lý do thay đổi (change cause) cho revision hiện tại bằng cách gắn annotation vào object Deployment:

```bash
$ kubectl annotate deployment nginx kubernetes.io/change-cause=\
"Pick up patch version"
deployment.apps/nginx annotated
```

Có thể xem lý do thay đổi của revision bằng cách hiển thị lịch sử rollout:

```bash
$ kubectl rollout history deployment nginx
deployment.apps/nginx
REVISION  CHANGE-CAUSE
1         <none>
2         Pick up patch version
```

Bây giờ, scale Deployment lên 5 replica. Bạn sẽ thấy 5 Pod do Deployment quản lý:

```bash
$ kubectl scale deployment nginx --replicas=5
deployment.apps/nginx scaled
$ kubectl get pod -l app=v1
NAME                    READY   STATUS    RESTARTS   AGE
nginx-5bd95c598-25z4j   1/1     Running   0          3m39s
nginx-5bd95c598-46mlt   1/1     Running   0          3m38s
nginx-5bd95c598-bszvp   1/1     Running   0          48s
nginx-5bd95c598-dwr8r   1/1     Running   0          48s
nginx-5bd95c598-kjrvf   1/1     Running   0          3m37s
```

Rollback về revision 1. Bạn sẽ thấy một revision mới. Xem chi tiết revision này sẽ thấy image `nginx:1.23.0`:

```bash
$ kubectl rollout undo deployment/nginx --to-revision=1
deployment.apps/nginx rolled back
$ kubectl rollout history deployment nginx
deployment.apps/nginx
REVISION  CHANGE-CAUSE
2         Pick up patch version
3         <none>
$ kubectl rollout history deployment nginx --revision=3
deployment.apps/nginx with revision #3
Pod Template:
  Labels:       app=v1
        pod-template-hash=f48dc88cd
  Containers:
   nginx:
    Image:      nginx:1.23.0
    Port:       <none>
    Host Port:  <none>
    Environment:        <none>
    Mounts:     <none>
  Volumes:      <none>
```

2. Định nghĩa Deployment trong file `nginx-deployment.yaml` như sau:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
spec:
  replicas: 1
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
      - image: nginx:1.23.4
        name: nginx
        resources:
          requests:
            cpu: "0.5"
            memory: "500Mi"
          limits:
            memory: "500Mi"
```

Tạo object Deployment từ file manifest:

```bash
$ kubectl apply -f nginx-deployment.yaml
deployment.apps/nginx created
```

Đảm bảo rằng tất cả các Pod do Deployment quản lý đều chuyển sang trạng thái “Running”:

```bash
$ kubectl get deploy
NAME    READY   UP-TO-DATE   AVAILABLE   AGE
nginx   1/1     1            1           49s
$ kubectl get pods
NAME                    READY   STATUS    RESTARTS   AGE
nginx-5bbd9746c-9b4np   1/1     Running   0          24s
```

Tiếp theo, định nghĩa HorizontalPodAutoscaler với các ngưỡng tài nguyên đã cho trong file `nginx-hpa.yaml`. Manifest hoàn chỉnh như sau:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: nginx-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: nginx
  minReplicas: 3
  maxReplicas: 8
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 75
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 60
```

Tạo object HorizontalPodAutoscaler từ file manifest:

```bash
$ kubectl apply -f nginx-hpa.yaml
horizontalpodautoscaler.autoscaling/nginx-hpa created
```

Khi xem xét object HorizontalPodAutoscaler, bạn sẽ thấy số replica được scale lên mức tối thiểu là 3, dù Deployment chỉ định nghĩa một replica duy nhất. Tại thời điểm chạy lệnh này, các Pod chưa sử dụng nhiều CPU và memory. Đó là lý do các metric hiện tại hiển thị 0%:

```bash
$ kubectl get hpa nginx-hpa
NAME        REFERENCE          TARGETS          MINPODS   MAXPODS \
  REPLICAS   AGE
nginx-hpa   Deployment/nginx   0%/60%, 0%/75%   3         8       \
  3          2m19s
```

## Chương 11, Deployment Strategies

1. Tạo object Deployment từ YAML manifest:

```bash
$ kubectl apply -f deployment-grafana.yaml
deployment.apps/grafana created
```

Xem xét object Deployment vừa tạo và các replica. Bạn sẽ thấy sáu replica:

```bash
$ kubectl get deployments,pods
NAME                      READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/grafana   6/6     6            6           39s

NAME                           READY   STATUS    RESTARTS   AGE
pod/grafana-5f6b77b687-4h7bq   1/1     Running   0          39s
pod/grafana-5f6b77b687-88bnb   1/1     Running   0          39s
pod/grafana-5f6b77b687-97d6g   1/1     Running   0          39s
pod/grafana-5f6b77b687-h8mhq   1/1     Running   0          39s
pod/grafana-5f6b77b687-lfgcf   1/1     Running   0          39s
pod/grafana-5f6b77b687-v9nkq   1/1     Running   0          39s
```

Cần thực hiện nhiều thay đổi trên live object của Deployment. Một trong những cách dễ nhất là mở trình soạn thảo và thay đổi trực tiếp bằng lệnh `kubectl edit deployment grafana`. Ngoài ra, bạn có thể sửa trực tiếp YAML manifest của Deployment rồi chạy lệnh `kubectl apply -f deployment-grafana.yaml`. YAML manifest đã sửa có thể trông như sau:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: grafana
spec:
  replicas: 6
  strategy:
    rollingUpdate:
      maxSurge: 2
      maxUnavailable: 2
    type: RollingUpdate
  minReadySeconds: 20
  selector:
    matchLabels:
      app: grafana
  template:
    metadata:
      labels:
        app: grafana
    spec:
      containers:
      - image: grafana/grafana:10.1.2
        name: grafana
        ports:
        - containerPort: 3000
        readinessProbe:
          httpGet:
            path: /
            port: 3000
```

Strategy `RollingUpdate` sẽ chuyển tất cả replica sang tag container image mới. Quá trình này có thể mất một chút thời gian. Để theo dõi các thay đổi diễn ra, hãy chạy lệnh `kubectl get deployment grafana --watch`.

2. Định nghĩa Deployment ban đầu trong file `blue-deployment.yaml` như sau:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-blue
spec:
  replicas: 3
  selector:
    matchLabels:
      version: blue
  template:
    metadata:
      labels:
        version: blue
    spec:
      containers:
      - image: nginx:1.23.0
        name: nginx
        ports:
        - containerPort: 80
```

Tạo object Deployment bằng lệnh sau. Chờ cho đến khi tất cả replica chuyển sang trạng thái “Running”:

```bash
$ kubectl apply -f blue-deployment.yaml
deployment.apps/nginx-blue created
$ kubectl get pods -l version=blue
NAME                         READY   STATUS    RESTARTS   AGE
nginx-blue-99f499479-h9wq4   1/1     Running   0          9s
nginx-blue-99f499479-trsjf   1/1     Running   0          9s
nginx-blue-99f499479-wndkg   1/1     Running   0          9s
```

Định nghĩa Service trong file `service.yaml` như sau:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: nginx
spec:
  selector:
    version: blue
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
```

Tạo object Service bằng lệnh sau. Chờ cho đến khi tất cả replica chuyển sang trạng thái “Running”:

```bash
$ kubectl apply -f service.yaml
service/nginx created
```

Bây giờ, hãy kiểm tra để đảm bảo các Pod có thể được truy cập bằng lệnh `curl` từ một Pod tạm thời. Các header trả về sẽ bao gồm phiên bản của server nginx:

```bash
$ kubectl run tmp --image=alpine/curl:3.14 --restart=Never -it \
  --rm -- curl -sI nginx.default.svc.cluster.local | grep Server
Server: nginx/1.23.0
```

Tạo một Deployment thứ hai trong file `green-deployment.yaml`. Hãy nhớ thay đổi các label và tag của container image. Manifest như sau:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-green
spec:
  replicas: 3
  selector:
    matchLabels:
      version: green
  template:
    metadata:
      labels:
        version: green
    spec:
      containers:
      - image: nginx:1.23.4
        name: nginx
        ports:
        - containerPort: 80
```

Tạo object Deployment bằng lệnh sau. Chờ cho đến khi tất cả replica chuyển sang trạng thái “Running”:

```bash
$ kubectl apply -f green-deployment.yaml
deployment.apps/nginx-green created
$ kubectl get pods -l version=green
NAME                           READY   STATUS    RESTARTS   AGE
nginx-green-658cfdc9c6-8pvpp   1/1     Running   0          11s
nginx-green-658cfdc9c6-fdgm6   1/1     Running   0          11s
nginx-green-658cfdc9c6-zg6gl   1/1     Running   0          11s
```

Sửa file `service.yaml` hiện có bằng cách đổi giá trị của label có key `version` từ `blue` thành `green`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: nginx
spec:
  selector:
    version: green
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
```

Áp dụng các thay đổi cho object Service:

```bash
$ kubectl apply -f service.yaml
service/nginx configured
```

Xoá Deployment ban đầu bằng lệnh sau:

```bash
$ kubectl delete deployment nginx-blue
deployment.apps "nginx-blue" deleted
```

Traffic đi vào endpoint của Service giờ đây sẽ được chuyển sang các Pod do Deployment green quản lý:

```bash
$ kubectl run tmp --image=alpine/curl:3.14 --restart=Never -it --rm \
-- curl -sI nginx.default.svc.cluster.local | grep Server
Server: nginx/1.23.4
```

## Chương 12, Helm

1. Thêm Helm chart repository bằng URL được cung cấp. Tên được gán cho URL là `prometheus-community`:

```bash
$ helm repo add prometheus-community https://prometheus-community.\
github.io/helm-charts
"prometheus-community" has been added to your repositories
```

Cập nhật thông tin chart bằng lệnh sau:

```bash
$ helm repo update prometheus-community
Hang tight while we grab the latest from your chart repositories...
...Successfully got an update from the "prometheus-community" \
chart repository
Update Complete. ⎈Happy Helming!⎈
```

Bạn có thể tìm kiếm các phiên bản chart đã được publish trong repository tên `prometheus-community`:

```bash
$ helm search hub prometheus-community
URL                                                  CHART VERSION ...
https://artifacthub.io/packages/helm/prometheus...   45.28.1       ...
```

Cài đặt phiên bản mới nhất của chart `kube-prometheus-stack`:

```bash
$ helm install prometheus prometheus-community/kube-prometheus-stack
NAME: prometheus
LAST DEPLOYED: Thu May 18 11:32:31 2023
NAMESPACE: default
STATUS: deployed
REVISION: 1
...
```

Có thể liệt kê các chart đã cài đặt bằng lệnh sau:

```bash
$ helm list
NAME         NAMESPACE   REVISION   UPDATED    ...
prometheus   default     1          2023-05-18 ...
```

Một trong các object do chart tạo ra là Service tên `prometheus-operated`. Service này expose dashboard của Prometheus trên port 9090:

```bash
$ kubectl get service prometheus-operated
NAME                  TYPE        CLUSTER-IP   EXTERNAL-IP   ...
prometheus-operated   ClusterIP   None         <none>  ...
```

Thiết lập port forwarding từ port 8080 tới port 9090:

```bash
$ kubectl port-forward service/prometheus-operated 8080:9090
Forwarding from 127.0.0.1:8080 -> 9090
Forwarding from [::1]:8080 -> 9090
```

Mở trình duyệt và nhập URL *http://localhost:8080/*. Bạn sẽ thấy dashboard của Prometheus.

![Dashboard của Prometheus](images/A-answers-to-review-questions/fig-01.png)

Gỡ cài đặt chart bằng lệnh sau:

```bash
$ helm uninstall prometheus
release "prometheus" uninstalled
```

## Chương 13, API Deprecations

1. Bài tập này kiểm tra mức độ thành thạo của bạn trong việc xử lý các API deprecation. Bạn sẽ thấy API version `apps/v1beta2` được gán cho định nghĩa Deployment không thể tìm thấy khi cố tạo các object:

```bash
$ kubectl apply -f ./
configmap/data-config created
error: resource mapping not found for name: "nginx" namespace: "" \
from "deployment.yaml": no matches for kind "Deployment" in version \
"apps/v1beta2"
ensure CRDs are installed first
```

Đừng để thông báo lỗi đánh lừa bạn. Deployment là một API primitive có sẵn (built-in) nên không đòi hỏi bạn phải cài đặt CRD cho nó. Kiểm tra các API version hiện có sẽ xác nhận rằng `apps/v1beta2` thực sự không tồn tại:

```bash
$ kubectl api-versions
admissionregistration.k8s.io/v1
apiextensions.k8s.io/v1
apiregistration.k8s.io/v1
apps/v1
authentication.k8s.io/v1
authorization.k8s.io/v1
autoscaling/v1
autoscaling/v2
batch/v1
certificates.k8s.io/v1
coordination.k8s.io/v1
discovery.k8s.io/v1
events.k8s.io/v1
flowcontrol.apiserver.k8s.io/v1beta2
flowcontrol.apiserver.k8s.io/v1beta3
networking.k8s.io/v1
node.k8s.io/v1
policy/v1
rbac.authorization.k8s.io/v1
scheduling.k8s.io/v1
storage.k8s.io/v1
v1
```

Tra cứu trên Kubernetes Blog, bạn sẽ thấy API version `apps/v1beta2` đã bị loại bỏ từ Kubernetes 1.16. API thay thế, `apps/v1`, đã được giới thiệu từ Kubernetes 1.9:

> Hãy chuyển sang dùng API version `apps/v1`, có sẵn từ v1.9. Dữ liệu đã lưu trữ hiện có có thể được truy xuất/cập nhật thông qua version mới.
>
> —Deprecated API Migration Guide

Sửa file manifest của Deployment bằng cách thay API version:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
spec:
  replicas: 2
  template:
    metadata:
      labels:
        run: app
    spec:
      containers:
      - image: nginx:1.23.4
        name: nginx
        ports:
        - containerPort: 80
        envFrom:
        - configMapRef:
            name: data-config
```

Thử tạo object Deployment sẽ cho thấy bạn cần định nghĩa một label selector với API version `apps/v1`:

```bash
$ kubectl apply -f ./
configmap/data-config unchanged
The Deployment "nginx" is invalid:
* spec.selector: Required value
* spec.template.metadata.labels: Invalid value: \
map[string]string{"run":"app"}: `selector` does \
not match template `labels`
```

Sửa định nghĩa Deployment để nó chọn label của Pod template:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
spec:
  replicas: 2
  selector:
    matchLabels:
      run: app
  template:
    metadata:
      labels:
        run: app
    spec:
      containers:
      - image: nginx:1.23.4
        name: nginx
        ports:
        - containerPort: 80
        envFrom:
        - configMapRef:
            name: data-config
```

Giờ thì cả hai object đều có thể được tạo:

```bash
$ kubectl apply -f ./
configmap/data-config unchanged
deployment.apps/nginx created
$ kubectl get deployments,configmaps
NAME                    READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/nginx   2/2     2            2           45s

NAME                         DATA   AGE
configmap/data-config        2      19m
```


## Chương 14, Container Probes

1. Bạn có thể bắt đầu bằng việc tạo YAML manifest ở chế độ dry-run. Manifest thu được sẽ tạo container với đúng image:

   ```bash
   $ kubectl run web-server --image=nginx:1.23.0 --port=80 -o yaml \
     --dry-run=client > probed-pod.yaml
   ```

   Chỉnh sửa manifest bằng cách định nghĩa một startup probe. Manifest hoàn chỉnh có thể trông như sau:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: web-server
   spec:
     containers:
     - image: nginx:1.23.0
       name: web-server
       ports:
       - containerPort: 80
         name: nginx-port
       startupProbe:
         httpGet:
           path: /
           port: nginx-port
   ```

   Tiếp tục chỉnh sửa manifest bằng cách định nghĩa một readiness probe. Manifest hoàn chỉnh có thể trông như sau:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: web-server
   spec:
     containers:
     - image: nginx:1.23.0
       name: web-server
       ports:
       - containerPort: 80
         name: nginx-port
       startupProbe:
         httpGet:
           path: /
           port: nginx-port
       readinessProbe:
         httpGet:
           path: /
           port: nginx-port
           initialDelaySeconds: 5
   ```

   Tiếp tục chỉnh sửa manifest bằng cách định nghĩa một liveness probe. Manifest hoàn chỉnh có thể trông như sau:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: web-server
   spec:
     containers:
     - image: nginx:1.23.0
       name: web-server
       ports:
       - containerPort: 80
         name: nginx-port
       startupProbe:
         httpGet:
           path: /
           port: nginx-port
       readinessProbe:
         httpGet:
           path: /
           port: nginx-port
         initialDelaySeconds: 5
       livenessProbe:
         httpGet:
           path: /
           port: nginx-port
         initialDelaySeconds: 10
         periodSeconds: 30
   ```

   Tạo Pod, sau đó kiểm tra các cột `READY` và `STATUS`. Container sẽ chuyển từ `ContainerCreating` sang `Running`. Đến một lúc nào đó, container sẽ sẵn sàng với trạng thái 1/1:

   ```bash
   $ kubectl create -f probed-pod.yaml
   pod/probed-pod created
   $ kubectl get pod web-server
   NAME         READY   STATUS              RESTARTS   AGE
   web-server   0/1     ContainerCreating   0          7s
   $ kubectl get pod web-server
   NAME         READY   STATUS    RESTARTS   AGE
   web-server   0/1     Running   0          8s
   $ kubectl get pod web-server
   NAME         READY   STATUS    RESTARTS   AGE
   web-server   1/1     Running   0          38s
   ```

   Bạn sẽ thấy cấu hình của các probe khi chạy lệnh `describe`:

   ```bash
   $ kubectl describe pod web-server
   ...
   Containers:
     web-server:
       ...
       Ready:          True
       Restart Count:  0
       Liveness:       http-get http://:nginx-port/ delay=10s timeout=1s
                       period=30s #success=1 #failure=3
       Readiness:      http-get http://:nginx-port/ delay=5s timeout=1s \
                       period=10s #success=1 #failure=3
       Startup:        http-get http://:nginx-port/ delay=0s timeout=1s \
                       period=10s #success=1 #failure=3
       ...
   ```

## Chương 15, Troubleshooting Pods and Containers

1. Trước tiên, tạo Pod bằng nội dung YAML đã cho:

   ```bash
   $ kubectl apply -f pod.yaml
   pod/date-recorder created
   ```

   Kiểm tra trạng thái của Pod không cho thấy vấn đề gì rõ ràng. Trạng thái là "Running":

   ```bash
   $ kubectl get pods
   NAME            READY   STATUS    RESTARTS   AGE
   date-recorder   1/1     Running   0          5s
   ```

   Hiển thị logs của container. Thông báo lỗi trả về cho biết file hoặc thư mục `/root/tmp/startup-marker.txt` không tồn tại:

   ```bash
   $ kubectl logs date-recorder
   [Error: ENOENT: no such file or directory, open \
   '/root/tmp/startup-marker.txt'] {
     errno: -2,
     code: 'ENOENT',
     syscall: 'open',
     path: '/root/tmp/curr-date.txt'
   }
   ```

   Chúng ta có thể thử mở một shell vào container; tuy nhiên, container image không cung cấp shell:

   ```bash
   $ kubectl exec -it date-recorder -- /bin/sh
   OCI runtime exec failed: exec failed: unable to start container \
   process: exec: "/bin/sh": stat /bin/sh: no such file or \
   directory: unknown
   command terminated with exit code 126
   ```

   Chúng ta có thể dùng lệnh `debug` để tạo một container debug phục vụ cho việc troubleshooting. Flag `--share-processes` cho phép chúng ta chia sẻ process `nodejs` đang chạy:

   ```bash
   $ kubectl debug -it date-recorder --image=busybox --target=debian \
     --share-processes
   Targeting container "debian". If you don't see processes from this \
   container it may be because the container runtime doesn't support \
   this feature.
   Defaulting debug container name to debugger-rns89.
   If you don't see a command prompt, try pressing enter.
   / # ps
   PID   USER     TIME  COMMAND
       1 root      4:21 /nodejs/bin/node -e const fs = require('fs'); \
       let timestamp = Date.now(); fs.writeFile('/root/tmp/startup-m
      35 root      0:00 sh
      41 root      0:00 ps
   ```

   Rõ ràng là thư mục mà chúng ta muốn ghi vào thực sự không tồn tại:

   ```bash
   $ kubectl exec failing-pod -it -- /bin/sh
   / # ls /root/tmp
   ls: /root/tmp: No such file or directory
   ```

   Có lẽ chúng ta sẽ muốn thay đổi command chạy trong container ban đầu để trỏ tới một thư mục thực sự tồn tại khi container khởi động. Một cách khác là mount một ephemeral Volume để cung cấp thư mục đó, như sau:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: date-recorder
   spec:
     containers:
     - name: debian
       image: gcr.io/distroless/nodejs20-debian11
       command: ["/nodejs/bin/node", "-e", "const fs = require('fs'); \
       let timestamp = Date.now(); fs.writeFile('/var/startup/\
       startup-marker.txt', timestamp.toString(), err => { if (err) { \
       console.error(err); } while(true) {} });"]
       volumeMounts:
       - mountPath: /var/startup
         name: init-volume
     volumes:
     - name: init-volume
       emptyDir: {}
   ```

2. Tạo namespace bằng lệnh imperative:

   ```bash
   $ kubectl create ns stress-test
   namespace/stress-test created
   ```

   Tạo tất cả các Pod bằng cách trỏ lệnh `apply` tới thư mục hiện tại:

   ```bash
   $ kubectl apply -f ./
   pod/stress-1 created
   pod/stress-2 created
   pod/stress-3 created
   ```

   Lấy metrics của các Pod từ metrics server bằng lệnh `top`:

   ```bash
   $ kubectl top pods -n stress-test
   NAME       CPU(cores)   MEMORY(bytes)
   stress-1   50m          77Mi
   stress-2   74m          138Mi
   stress-3   58m          94Mi
   ```

   Pod tiêu thụ nhiều bộ nhớ nhất là Pod có tên `stress-2`. Metrics trên máy của bạn sẽ khác, vì lượng bộ nhớ tiêu thụ được ngẫu nhiên hoá bởi command chạy trong mỗi container.

## Chương 16, Custom Resource Definitions (CRDs)

1. Tạo CRD từ URL được cung cấp:

   ```bash
   $ kubectl apply -f https://raw.githubusercontent.com/mongodb/\
   mongodb-kubernetes-operator/master/config/crd/bases/mongodbcommunity.\
   mongodb.com_mongodbcommunity.yaml
   customresourcedefinition.apiextensions.k8s.io/mongodbcommunity.\
   mongodbcommunity.mongodb.com created
   ```

   Bạn có thể tìm thấy CRD đã cài đặt có tên `mongodbcommunity.mongodbcommunity.mongodb.com` bằng lệnh sau:

   ```bash
   $ kubectl get crds
   NAME                                            CREATED AT
   mongodbcommunity.mongodbcommunity.mongodb.com   2023-12-18T23:44:04Z
   ```

   Một cách để kiểm tra schema của CRD là dùng lệnh `kubectl describe`:

   ```bash
   $ kubectl describe crds mongodbcommunity.mongodbcommunity.mongodb.com
   ```

   Bạn sẽ thấy output của lệnh này rất dài. Xem qua các chi tiết, bạn sẽ thấy type có tên là MongoDBCommunity. CRD này cung cấp rất nhiều thuộc tính có thể thiết lập khi khởi tạo một object thuộc type này. Hãy xem tài liệu của operator để biết thêm thông tin.

2. Tạo định nghĩa của CRD. YAML manifest thu được, lưu trong file *backup-resource.yaml*, trông như sau:

   ```yaml
   apiVersion: apiextensions.k8s.io/v1
   kind: CustomResourceDefinition
   metadata:
     name: backups.example.com
   spec:
     group: example.com
     versions:
     - name: v1
       served: true
       storage: true
       schema:
         openAPIV3Schema:
           type: object
           properties:
             spec:
               type: object
               properties:
                 cronExpression:
                   type: string
                 podName:
                   type: string
                 path:
                   type: string
     scope: Namespaced
     names:
       kind: Backup
       singular: backup
       plural: backups
       shortNames:
       - bu
   ```

   Tạo object từ file YAML manifest:

   ```bash
   $ kubectl apply -f backup-resource.yaml
   customresourcedefinition.apiextensions.k8s.io/backups.example.com created
   ```

   Bạn có thể tương tác với CRD bằng lệnh sau. Hãy nhớ viết đầy đủ tên của CRD, `backups.example.com`:

   ```bash
   $ kubectl get crd backups.example.com
   NAME                  CREATED AT
   backups.example.com   2023-05-24T15:11:15Z
   $ kubectl describe crd backups.example.com
   ...
   ```

   Tạo YAML manifest trong file *backup.yaml* sử dụng kind `Backup` của CRD:

   ```yaml
   apiVersion: example.com/v1
   kind: Backup
   metadata:
     name: nginx-backup
   spec:
     cronExpression: "0 0 * * *"
     podName: nginx
     path: /usr/local/nginx
   ```

   Tạo object từ file YAML manifest:

   ```bash
   $ kubectl apply -f backup.yaml
   backup.example.com/nginx-backup created
   ```

   Bạn có thể tương tác với object này bằng các lệnh `kubectl` có sẵn, giống như với mọi primitive Kubernetes API khác:

   ```bash
   $ kubectl get backups
   NAME           AGE
   nginx-backup   24s
   $ kubectl describe backup nginx-backup
   ...
   ```

## Chương 17, Authentication, Authorization, and Admission Control

1. Làm theo hướng dẫn "How to issue a certificate for a user" trong tài liệu Kubernetes để tạo certificate cho user `mary`. Bạn có thể tìm danh sách các lệnh thực thi được trong file *app-a/ch17/mary-context/create-user-context.sh*. Đừng tạo Role và RoleBinding tương ứng như mô tả trong phần "Create Role and RoleBinding".

   Giả sử bạn đã tạo file client key *mary.key* và file client certificate *mary.crt* ở bước trước. Dùng lệnh sau để thêm credentials vào file kubeconfig, được tham chiếu bởi tên user `mary`:

   ```bash
   $ kubectl config set-credentials mary --client-key=mary.key \
     --client-certificate=mary.crt --embed-certs=true
   ```

   Tiếp theo, thêm context cho user `mary`. Lệnh này dùng tên context `mary-context`, gắn cluster `kubernetes` với user `mary`. Bạn có thể muốn kiểm tra file kubeconfig để xem tất cả các tên cluster hiện có:

   ```bash
   $ kubectl config set-context mary-context --cluster=kubernetes \
     --user=mary
   ```

   Chuyển context sang `mary-context` bằng lệnh sau:

   ```bash
   $ kubectl config use-context mary-context
   ```

   Việc tạo một Pod mới với context đã chọn sẽ không được phép, vì user không có quyền thích hợp để thực hiện thao tác này:

   ```bash
   $ kubectl run nginx --image=nginx:1.25.2 --port=80
   Error from server (Forbidden): pods is forbidden: User "mary" cannot \
   create resource "pods" in API group "" in the namespace "default"
   ```

2. Tạo namespace `t23`:

   ```bash
   $ kubectl create namespace t23
   ```

   Tạo service account `api-call` trong namespace này:

   ```bash
   $ kubectl create serviceaccount api-call -n t23
   ```

   Định nghĩa một file YAML manifest có tên *pod.yaml*. Nội dung file định nghĩa một Pod thực hiện lời gọi HTTPS GET tới API server để lấy danh sách các Service trong namespace `default`:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: service-list
     namespace: t23
   spec:
     serviceAccountName: api-call
     containers:
     - name: service-list
       image: alpine/curl:3.14
       command: ['sh', '-c', 'while true; do curl -s -k -m 5 -H \
       "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/\
       serviceaccount/token)" https://kubernetes.default.svc.cluster.\
       local/api/v1/namespaces/default/services; sleep 10; done']
   ```

   Tạo Pod bằng lệnh sau:

   ```bash
   $ kubectl apply -f pod.yaml
   ```

   Kiểm tra logs của Pod. Lời gọi API không được cấp quyền (authorized), như thể hiện trong output log sau:

   ```bash
   $ kubectl logs service-list -n t23
   {
     "kind": "Status",
     "apiVersion": "v1",
     "metadata": {},
     "status": "Failure",
     "message": "services is forbidden: User \"system:serviceaccount:t23
                :api-call\" cannot list resource \"services\" in API \
                group \"\" in the namespace \"default\"",
     "reason": "Forbidden",
     "details": {
       "kind": "services"
     },
     "code": 403
   }
   ```

   Tạo YAML manifest trong file *clusterrole.yaml* như sau:

   ```yaml
   apiVersion: rbac.authorization.k8s.io/v1
   kind: ClusterRole
   metadata:
     name: list-services-clusterrole
   rules:
   - apiGroups: [""]
     resources: ["services"]
     verbs: ["list"]
   ```

   Tham chiếu ClusterRole trong một RoleBinding được định nghĩa trong file *rolebinding.yaml*. Phần subject cần liệt kê service account `api-call` trong namespace `t23`:

   ```yaml
   apiVersion: rbac.authorization.k8s.io/v1
   kind: RoleBinding
   metadata:
     name: serviceaccount-service-rolebinding
   subjects:
   - kind: ServiceAccount
     name: api-call
     namespace: t23
   roleRef:
     kind: ClusterRole
     name: list-services-clusterrole
     apiGroup: rbac.authorization.k8s.io
   ```

   Tạo cả hai object từ các YAML manifest:

   ```bash
   $ kubectl apply -f clusterrole.yaml
   $ kubectl apply -f rolebinding.yaml
   ```

   Lời gọi API chạy bên trong container giờ đây sẽ được cấp quyền và được phép liệt kê các object Service trong namespace `default`. Như thể hiện trong output sau, namespace này hiện chứa ít nhất một object Service, đó là Service `kubernetes.default`:

   ```bash
   $ kubectl logs service-list -n t23
   {
     "kind": "ServiceList",
     "apiVersion": "v1",
     "metadata": {
       "resourceVersion": "1108"
     },
     "items": [
        {
          "metadata": {
            "name": "kubernetes",
            "namespace": "default",
            "uid": "30eb5425-8f60-4bb7-8331-f91fe0999e20",
            "resourceVersion": "199",
            "creationTimestamp": "2022-09-08T18:06:52Z",
            "labels": {
              "component": "apiserver",
              "provider": "kubernetes"
          },
          ...
        }
     ]
   }
   ```

3. Bạn có thể tìm thấy file cấu hình của API server tại */etc/kubernetes/manifests/kube-apiserver.yaml* trên node control plane. Nếu bạn dùng minikube, bạn sẽ phải đăng nhập vào môi trường minikube bằng `minikube ssh`.

   Thuộc tính `spec.containers[0].command` chạy file thực thi `kube-apiserver`. Command line flag `--enable-admission-plugins` được lệnh này sử dụng liệt kê các admission controller plugin đang được bật.

   Với minikube, cấu hình plugin mặc định trông như sau:

   ```yaml
   spec:
     containers:
     - command:
       - kube-apiserver
       - --enable-admission-plugins=NamespaceLifecycle,LimitRanger,\
       ServiceAccount,DefaultStorageClass,DefaultTolerationSeconds,\
       NodeRestriction,MutatingAdmissionWebhook,ValidatingAdmissionWebhook,\
       ResourceQuota
   ```

   Tổng cộng có chín plugin được bật, ở dạng phân tách bằng dấu phẩy. Bạn có thể đọc về chức năng của chúng trong tài liệu Kubernetes. Danh sách các plugin được bật trong cluster của bạn có thể khác.

## Chương 18, Resource Requirements, Limits, and Quotas

1. Bắt đầu bằng việc tạo một định nghĩa cơ bản của Pod. YAML manifest sau định nghĩa Pod tên `hello` với một container duy nhất chạy image `bmuschko/nodejs-hello-world:1.0.0`. Thêm một Volume kiểu `emptyDir` vào Pod và mount nó vào container. Cuối cùng, định nghĩa các resource requirement cho container:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: hello
   spec:
     containers:
     - image: bmuschko/nodejs-hello-world:1.0.0
       name: hello
       ports:
       - name: nodejs-port
         containerPort: 3000
       volumeMounts:
       - name: log-volume
         mountPath: "/var/log"
       resources:
         requests:
           cpu: 100m
           memory: 500Mi
           ephemeral-storage: 1Gi
         limits:
           memory: 500Mi
           ephemeral-storage: 2Gi
     volumes:
     - name: log-volume
       emptyDir: {}
   ```

   Tạo object Pod bằng lệnh sau:

   ```bash
   $ kubectl apply -f pod.yaml
   pod/hello created
   ```

   Cluster trong kịch bản này gồm ba node: một node control plane và hai worker node. Lưu ý rằng môi trường của bạn nhiều khả năng sẽ khác:

   ```bash
   $ kubectl get nodes
   NAME           STATUS   ROLES           AGE   VERSION
   minikube       Ready    control-plane   65s   v1.28.2
   minikube-m02   Ready    <none>          44s   v1.28.2
   minikube-m03   Ready    <none>          26s   v1.28.2
   ```

   Flag `-o wide` hiển thị node mà Pod đang chạy trên đó, trong trường hợp này là node có tên `minikube-m03`:

   ```bash
   $ kubectl get pod hello -o wide
   NAME    READY   STATUS    RESTARTS   AGE   IP           NODE
   hello   1/1     Running   0          25s   10.244.2.2   minikube-m03
   ```

   Thông tin chi tiết của Pod cung cấp thông tin về các resource requirement của container:

   ```bash
   $ kubectl describe pod hello
   ...
   Containers:
     hello:
       ...
       Limits:
         ephemeral-storage:  2Gi
         memory:             500Mi
       Requests:
         cpu:                100m
         ephemeral-storage:  1Gi
         memory:             500M
   ...
   ```

2. Trước tiên, tạo namespace và resource quota trong namespace đó:

   ```bash
   $ kubectl create namespace rq-demo
   namespace/rq-demo created
   $ kubectl apply -f resourcequota.yaml --namespace=rq-demo
   resourcequota/app created
   ```

   Kiểm tra chi tiết của resource quota:

   ```bash
   $ kubectl describe quota app --namespace=rq-demo
   Name:            app
   Namespace:       rq-demo
   Resource         Used  Hard
   --------         ----  ----
   pods             0     2
   requests.cpu     0     2
   requests.memory  0     500Mi
   ```

   Tiếp theo, tạo YAML manifest trong file *pod.yaml* với lượng memory yêu cầu nhiều hơn mức còn lại trong quota. Bắt đầu bằng việc chạy lệnh `kubectl run mypod --image=nginx -o yaml --dry-run=client --restart=Never > pod.yaml`, sau đó chỉnh sửa file được tạo ra. Hãy nhớ thay thế thuộc tính `resources` đã được tạo tự động:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: mypod
   spec:
     containers:
     - image: nginx
       name: mypod
       resources:
         requests:
           cpu: "0.5"
           memory: "1Gi"
     restartPolicy: Never
   ```

   Tạo Pod và quan sát thông báo lỗi:

   ```bash
   $ kubectl apply -f pod.yaml --namespace=rq-demo
   Error from server (Forbidden): error when creating "pod.yaml": pods \
   "mypod" is forbidden: exceeded quota: app, requested: \
   requests.memory=1Gi, used: requests.memory=0, limited: \
   requests.memory=500Mi
   ```

   Giảm thiết lập memory xuống dưới 500Mi (ví dụ: 255Mi) rồi tạo Pod:

   ```bash
   $ kubectl apply -f pod.yaml --namespace=rq-demo
   pod/mypod created
   ```

   Lượng tài nguyên mà Pod tiêu thụ có thể xem ở cột `Used`:

   ```bash
   $ kubectl describe quota --namespace=rq-demo
   Name:            app
   Namespace:       rq-demo
   Resource         Used   Hard
   --------         ----   ----
   pods             1      2
   requests.cpu     500m   2
   requests.memory  255Mi  500Mi
   ```

3. Tạo các object từ YAML manifest đã cho. File này định nghĩa một namespace và một object LimitRange:

   ```bash
   $ kubectl apply -f setup.yaml
   namespace/d92 created
   limitrange/cpu-limit-range created
   ```

   Describe object LimitRange sẽ cho thấy các chi tiết cấu hình của nó dành cho container:

   ```bash
   $ kubectl describe limitrange cpu-limit-range -n d92
   Name:       cpu-limit-range
   Namespace:  d92
   Type        Resource  Min   Max   Default Request  Default Limit  ...
   ----        --------  ---   ---   ---------------  -------------
   Container   cpu       200m  500m  500m             500m           ...
   ```

   Định nghĩa một Pod trong file *pod-without-resource-requirements.yaml* không có bất kỳ resource requirement nào:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: pod-without-resource-requirements
     namespace: d92
   spec:
     containers:
     - image: nginx:1.23.4-alpine
       name: nginx
   ```

   Tạo object Pod bằng lệnh `apply`:

   ```bash
   $ kubectl apply -f pod-without-resource-requirements.yaml
   pod/pod-without-resource-requirements created
   ```

   Một Pod không chỉ định resource requirement sẽ dùng request và limit mặc định do LimitRange định nghĩa, trong trường hợp này là 500m:

   ```bash
   $ kubectl describe pod pod-without-resource-requirements -n d92
   ...
   Containers:
     nginx:
       Limits:
         cpu:  500m
       Requests:
         cpu:  500m
   ```

   Pod được định nghĩa trong file *pod-with-more-cpu-resource-requirements.yaml* chỉ định CPU resource limit cao hơn mức LimitRange cho phép:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: pod-with-more-cpu-resource-requirements
     namespace: d92
   spec:
     containers:
     - image: nginx:1.23.4-alpine
       name: nginx
       resources:
         requests:
           cpu: 400m
         limits:
           cpu: 1.5
   ```

   Kết quả là Pod sẽ không được phép schedule:

   ```bash
   $ kubectl apply -f pod-with-more-cpu-resource-requirements.yaml
   Error from server (Forbidden): error when creating \
   "pod-with-more-cpu-resource-requirements.yaml": pods \
   "pod-with-more-cpu-resource-requirements" is forbidden: \
   maximum cpu usage per Container is 500m, but limit is 1500m
   ```

   Cuối cùng, định nghĩa một Pod trong file *pod-with-less-cpu-resource-requirements.yaml*. CPU resource request và limit nằm trong giới hạn của LimitRange:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: pod-with-less-cpu-resource-requirements
     namespace: d92
   spec:
     containers:
     - image: nginx:1.23.4-alpine
       name: nginx
       resources:
         requests:
           cpu: 350m
         limits:
           cpu: 400m
   ```

   Tạo object Pod bằng lệnh `apply`:

   ```bash
   $ kubectl apply -f pod-with-less-cpu-resource-requirements.yaml
   pod/pod-with-less-cpu-resource-requirements created
   ```

   Pod sử dụng CPU resource request và limit đã được cung cấp:

   ```bash
   $ kubectl describe pod pod-with-less-cpu-resource-requirements -n d92
   ...
   Containers:
     nginx:
       Limits:
         cpu:  400m
       Requests:
         cpu:  350m
   ```

## Chương 19, ConfigMaps and Secrets

1. Tạo ConfigMap và trỏ tới file văn bản khi tạo:

   ```bash
   $ kubectl create configmap app-config --from-file=application.yaml
   configmap/app-config created
   ```

   ConfigMap này định nghĩa một cặp key-value duy nhất. Key là tên của file YAML, còn value là nội dung của *application.yaml*:

   ```bash
   $ kubectl get configmap app-config -o yaml
   apiVersion: v1
   data:
     application.yaml: |-
       dev:
         url: http://dev.bar.com
         name: Developer Setup
       prod:
         url: http://foo.bar.com
         name: My Cool App
   kind: ConfigMap
   metadata:
     creationTimestamp: "2023-05-22T17:47:52Z"
     name: app-config
     namespace: default
     resourceVersion: "7971"
     uid: 00cf4ce2-ebec-48b5-a721-e1bde2aabd84
   ```

   Chạy lệnh `run` kết hợp với flag `--dry-run` để tạo file cho Pod:

   ```bash
   $ kubectl run backend --image=nginx:1.23.4-alpine -o yaml \
     --dry-run=client --restart=Never > pod.yaml
   ```

   YAML manifest cuối cùng sẽ trông tương tự đoạn code sau:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     labels:
       run: backend
     name: backend
   spec:
     containers:
     - image: nginx:1.23.4-alpine
       name: backend
       volumeMounts:
       - name: config-volume
         mountPath: /etc/config
     volumes:
     - name: config-volume
       configMap:
         name: app-config
   ```

   Tạo Pod bằng cách trỏ lệnh `apply` tới YAML manifest:

   ```bash
   $ kubectl apply -f pod.yaml
   pod/backend created
   ```

   Đăng nhập vào Pod và di chuyển tới thư mục */etc/config*. Bạn sẽ thấy file *application.yaml* với nội dung YAML như mong đợi:

   ```bash
   $ kubectl exec backend -it -- /bin/sh
   / # cd /etc/config
   /etc/config # ls
   application.yaml
   /etc/config # cat application.yaml
   dev:
     url: http://dev.bar.com
     name: Developer Setup
   prod:
     url: http://foo.bar.com
     name: My Cool App
   /etc/config # exit
   ```

2. Tạo Secret từ command line rất dễ dàng:

   ```bash
   $ kubectl create secret generic db-credentials --from-literal=\
   db-password=passwd
   secret/db-credentials created
   ```

   Lệnh imperative này tự động mã hoá Base64 giá trị literal được cung cấp. Bạn có thể hiển thị chi tiết của object Secret từ command line. Giá trị được gán cho key `db-password` là `cGFzc3dk`:

   ```bash
   $ kubectl get secret db-credentials -o yaml
   apiVersion: v1
   data:
     db-password: cGFzc3dk
   kind: Secret
   metadata:
     creationTimestamp: "2023-05-22T16:47:33Z"
     name: db-credentials
     namespace: default
     resourceVersion: "7557"
     uid: 2daf580a-b672-40dd-8c37-a4adb57a8c6c
   type: Opaque
   ```

   Chạy lệnh `run` kết hợp với flag `--dry-run` để tạo file cho Pod:

   ```bash
   $ kubectl run backend --image=nginx:1.23.4-alpine -o yaml \
     --dry-run=client --restart=Never > pod.yaml
   ```

   Chỉnh sửa YAML manifest và tạo một environment variable đọc key từ Secret, đồng thời gán cho nó một tên mới.

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     labels:
       run: backend
     name: backend
   spec:
     containers:
     - image: nginx:1.23.4-alpine
       name: backend
       env:
         - name: DB_PASSWORD
           valueFrom:
             secretKeyRef:
               name: db-credentials
               key: db-password
   ```

   Tạo Pod bằng cách trỏ lệnh `apply` tới YAML manifest:

   ```bash
   $ kubectl apply -f pod.yaml
   pod/backend created
   ```

   Bạn có thể thấy environment variable ở dạng đã giải mã Base64 bằng cách mở shell vào container và chạy lệnh `env`:

   ```bash
   $ kubectl exec -it backend -- env
   DB_PASSWORD=passwd
   ```

## Chương 20, Security Contexts

1. Bắt đầu bằng việc tạo định nghĩa Pod dưới dạng YAML manifest trong file *pod.yaml*. Ban đầu, bạn chỉ định nghĩa container cùng với command của nó:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: busybox-security-context
   spec:
     containers:
     - name: busybox
       image: busybox:1.28
       command: ["sh", "-c", "sleep 1h"]
   ```

   Bổ sung định nghĩa Pod bằng cách thêm volume:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: busybox-security-context
   spec:
     containers:
     - name: busybox
       image: busybox:1.36.1
       command: ["sh", "-c", "sleep 1h"]
       volumeMounts:
       - name: vol
         mountPath: /data/test
     volumes:
     - name: vol
       emptyDir: {}
   ```

   Cuối cùng, định nghĩa security context. Một số thuộc tính của security context chỉ có thể đặt ở cấp Pod, trong khi một số khác chỉ có thể định nghĩa ở cấp container:

   ```yaml
   apiVersion: v1
   kind: Pod
   metadata:
     name: busybox-security-context
   spec:
     securityContext:
       runAsUser: 1000
       runAsGroup: 3000
       fsGroup: 2000
     containers:
     - name: busybox
       image: busybox:1.36.1
       command: ["sh", "-c", "sleep 1h"]
       volumeMounts:
       - name: vol
         mountPath: /data/test
       securityContext:
         allowPrivilegeEscalation: false
     volumes:
     - name: vol
       emptyDir: {}
   ```

   Tạo Pod bằng lệnh sau:

   ```bash
   $ kubectl apply -f pod.yaml
   pod/busybox-security-context created
   ```

   Mở một interactive shell vào container. Tạo file trong thư mục của volume mount. User ID của file phải là 1000 và group ID phải là 2000, đúng như security context đã định nghĩa:

   ```bash
   $ kubectl exec -it busybox-security-context -- sh
   / $ cd /data/test
   /data/test $ touch logs.txt
   /data/test $ ls -l
   total 0
   -rw-r--r--    1 1000     2000             0 May 23 01:10 logs.txt
   /data/test $ exit
   command terminated with exit code 1
   ```

2. Tạo điểm khởi đầu cho Deployment bằng cách tạo một YAML manifest mới có tên *deployment_security_context.yaml*. Điền vào file một ví dụ lấy từ tài liệu Kubernetes. Manifest Deployment ban đầu có thể trông như sau:

   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: nginx
     namespace: h20
   spec:
     replicas: 3
     selector:
       matchLabels:
         app: nginx
     template:
       metadata:
         labels:
           app: nginx
       spec:
         containers:
         - name: nginx
           image: nginx:1.25.3-alpine
   ```

   Tiếp tục chỉnh sửa file YAML manifest. Tiếp theo, thêm security context. Linux capabilities chỉ có thể được thêm ở cấp container. Bạn có thể xác nhận điều này bằng cách tra cứu tài liệu API:

   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: nginx
     namespace: h20
   spec:
     replicas: 3
     selector:
       matchLabels:
         app: nginx
     template:
       metadata:
         labels:
           app: nginx
       spec:
         containers:
         - name: nginx
           image: nginx:1.25.3-alpine
           securityContext:
             capabilities:
               drop:
                 - all
   ```

   Hãy đảm bảo tạo namespace trước nếu bạn chưa làm. Tạo Deployment bằng lệnh sau:

   ```bash
   $ kubectl apply -f deployment-security-context.yaml
   deployment.apps/nginx created
   ```

   Bạn sẽ thấy tất cả các Pod do Deployment quản lý đều rơi vào trạng thái lỗi:

   ```bash
   $ kubectl get pods -n h20
   NAME                     READY   STATUS             RESTARTS      AGE
   nginx-674df44dfc-5l7jl   0/1     CrashLoopBackOff   4 (18s ago)   111s
   nginx-674df44dfc-fmlrh   0/1     CrashLoopBackOff   4 (27s ago)   111s
   nginx-674df44dfc-rqdkp   0/1     CrashLoopBackOff   4 (22s ago)   111s
   ```

   Nguyên nhân là một số thao tác mà NGINX cần không còn được phép thực hiện nữa:

   ```bash
   $ kubectl logs nginx-674df44dfc-rqdkp -n h20
   ...
   2023/12/15 23:59:56 [emerg] 1#1: chown("/var/cache/nginx/client_temp",
   101) failed (1: Operation not permitted) \
   nginx: [emerg] chown("/var/cache/nginx/client_temp", 101) failed \
   (1: Operation not permitted)
   ```

## Chương 21, Services

1. Expose service với type `ClusterIP` trên port 80:

   ```bash
   $ kubectl create service clusterip myapp --tcp=80:80
   service/myapp created

   kubectl get services
   NAME    TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE
   myapp   ClusterIP   10.109.149.59   <none>        80/TCP    4s
   ```

   Tạo một Deployment với một Pod duy nhất:

   ```bash
   $ kubectl create deployment myapp --image=nginx:1.23.4-alpine --port=80
   deployment.apps/myapp created

   $ kubectl get deployments,pods
   NAME                    READY   UP-TO-DATE   AVAILABLE   AGE
   deployment.apps/myapp   1/1     1            1           79s

   NAME                         READY   STATUS    RESTARTS   AGE
   pod/myapp-7d6cd46d65-jrc2q   1/1     Running   0          78s
   ```

   Scale Deployment lên 2 replica:

   ```bash
   $ kubectl scale deployment myapp --replicas=2
   deployment.extensions/myapp scaled

   $ kubectl get deployments,pods
   NAME                    READY   UP-TO-DATE   AVAILABLE   AGE
   deployment.apps/myapp   2/2     2            2           107s

   NAME                         READY   STATUS    RESTARTS   AGE
   pod/myapp-7d6cd46d65-8vr8t   1/1     Running   0          5s
   pod/myapp-7d6cd46d65-jrc2q   1/1     Running   0          106s
   ```

   Xác định cluster IP và port của Service. Trong trường hợp này là `10.109.149.59:80`. Ngoài ra, bạn cũng có thể dùng DNS name `myapp`. Dùng thông tin này với lệnh `wget`:

   ```bash
   $ kubectl run tmp --image=busybox:1.36.1 --restart=Never -it --rm \
     -- wget -O- 10.109.149.59:80
   Connecting to 10.109.149.59:80 (10.109.149.59:80)
   writing to stdout
   ...
   written to stdout
   pod "tmp" deleted
   ```

   Chuyển type của service thành `NodePort` để expose nó ra bên ngoài cluster. Lúc này, service sẽ expose một port trong dải 30000:

   ```bash
   $ kubectl edit service myapp
   ...
   spec:
     type: NodePort
   ...

   $ kubectl get services
   NAME    TYPE       CLUSTER-IP      EXTERNAL-IP   PORT(S)        A
   myapp   NodePort   10.109.149.59   <none>        80:31205/TCP
   ```

   Lấy địa chỉ IP nội bộ (internal IP) của một trong các node của cluster. Trong trường hợp này là `192.168.49.2`:

   ```bash
   $ kubectl get nodes -o wide
   NAME       STATUS   ROLES           AGE   VERSION   INTERNAL-IP    ...
   minikube   Ready    control-plane   11s   v1.28.3   192.168.49.2   ...
   ```

   Chạy lệnh `wget` hoặc `curl` tới service bằng địa chỉ IP nội bộ của node và node port. Với môi trường được giải thích ở phần trước, đó là `192.168.49.2:31205`:

   ```bash
   $ wget -O- 192.168.49.2:31205
   --2019-05-10 16:32:35--  http://192.168.49.2:31205/
   Resolving localhost (localhost)... ::1, 127.0.0.1
   Connecting to localhost (localhost)|::1|:31205... connected.
   HTTP request sent, awaiting response... 200 OK
   Length: 612 [text/html]
   ...
   2019-05-10 16:32:35 (24.3 MB/s) - written to stdout [612/612]
   ```

2. Tạo các object từ file `setup.yaml`. Bạn sẽ thấy từ output rằng có ít nhất ba object đã được tạo: một namespace, một Deployment và một Service:

   ```bash
   $ kubectl apply -f setup.yaml
   namespace/y72 created
   deployment.apps/web-app created
   service/web-app created
   ```

   Bạn có thể liệt kê tất cả các object liên quan tới kịch bản này bằng lệnh sau:

   ```bash
   $ kubectl get all -n y72
   NAME                           READY   STATUS    RESTARTS   AGE
   pod/web-app-5f77f59c78-8svdm   1/1     Running   0          10m
   pod/web-app-5f77f59c78-mhvjz   1/1     Running   0          10m

   NAME              TYPE        CLUSTER-IP       EXTERNAL-IP   PORT(S)
   service/web-app   ClusterIP   10.106.215.153   <none>        80/TCP

   NAME                      READY   UP-TO-DATE   AVAILABLE   AGE
   deployment.apps/web-app   2/2     2            2           10m

   NAME                                 DESIRED   CURRENT   READY   AGE
   replicaset.apps/web-app-5f77f59c78   2         2         2       10m
   ```

   Service có tên `web-app` thuộc type `ClusterIP`. Bạn chỉ có thể truy cập Service này từ bên trong cluster. Việc thử kết nối tới Service qua DNS name của nó từ một Pod tạm thời trong cùng namespace sẽ không thành công:

   ```bash
   $ kubectl run tmp --image=busybox --restart=Never -it --rm -n y72 \
     -- wget web-app
   Connecting to web-app (10.106.215.153:80)
   wget: can't connect to remote host (10.106.215.153): Connection refused
   pod "tmp" deleted
   pod y72/tmp terminated (Error)
   ```

   Endpoint của Service `web-app` không thể được xác định (resolve), như lệnh sau cho thấy:

   ```bash
   $ kubectl get endpoints -n y72
   NAME      ENDPOINTS   AGE
   web-app   <none>      15m
   ```

   Describe object Service sẽ cung cấp cho bạn thêm thông tin, ví dụ label selector và target port:

   ```bash
   $ kubectl describe service web-app -n y72
   Name:              web-app
   Namespace:         y72
   Labels:            <none>
   Annotations:       <none>
   Selector:          run=myapp
   Type:              ClusterIP
   IP Family Policy:  SingleStack
   IP Families:       IPv4
   IP:                10.106.215.153
   IPs:               10.106.215.153
   Port:              <unset>  80/TCP
   TargetPort:        3001/TCP
   Endpoints:         <none>
   Session Affinity:  None
   Events:            <none>
   ```

   Khi kiểm tra Deployment, bạn sẽ thấy Pod template sử dụng label `app=webapp`. Container port được đặt là 3000. Thông tin này không khớp với cấu hình của Service. Các endpoint của Service `web-app` giờ đây trỏ tới địa chỉ IP và container port của các replica do Deployment quản lý:

   ```bash
   $ kubectl get endpoints -n y72
   NAME      ENDPOINTS                         AGE
   web-app   10.244.0.3:3000,10.244.0.4:3000   24m
   ```

   Chỉnh sửa live object của Service. Đổi label selector từ `run=myapp` thành `app=webapp`, và target port từ 3001 thành 3000:

   ```bash
   $ kubectl edit service web-app -n y72
   service/web-app edited
   ```

   Sau khi thay đổi cấu hình Service, bạn sẽ thấy mình có thể mở kết nối tới Pod đang chạy ứng dụng:

   ```bash
   $ kubectl run tmp --image=busybox:1.36.1 --restart=Never -it --rm -n y72 \
     -- wget web-app
   Connecting to web-app (10.106.215.153:80)
   saving to 'index.html'
   index.html           100% |********************************| ...
   'index.html' saved
   pod "tmp" deleted
   ```

## Chương 22, Ingresses

1. Tạo Deployment bằng lệnh sau:

   ```bash
   $ kubectl create deployment web --image=bmuschko/nodejs-hello-world:1.0.0
   deployment.apps/web created

   $ kubectl get deployment web
   NAME   READY   UP-TO-DATE   AVAILABLE   AGE
   web    1/1     1            1           6s
   ```

   Sau đó, expose ứng dụng bằng một Service:

   ```bash
   $ kubectl expose deployment web --type=ClusterIP --port=3000
   service/web exposed

   $ kubectl get service web
   NAME   TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
   web    ClusterIP   10.100.86.59   <none>        3000/TCP   6s
   ```

   Xác định cluster IP và port của Service. Trong trường hợp này là `10.109.149.59:3000`. Ngoài ra, bạn cũng có thể dùng DNS name `web`. Dùng thông tin này để chạy lệnh `wget` từ một Pod khác:

   ```bash
   $ kubectl run tmp --image=busybox:1.36.1 --restart=Never -it --rm \
     -- wget -O- web:3000
   Connecting to web:3000 (10.100.86.59:3000)
   writing to stdout
   Hello World
   ...
   pod "tmp" deleted
   ```

   Tạo một Ingress bằng manifest sau trong file *ingress.yaml*. Nội dung dưới đây giả định bạn dùng NGINX Ingress controller:

   ```yaml
   apiVersion: networking.k8s.io/v1
   kind: Ingress
   metadata:
     name: hello-world-ingress
     annotations:
       nginx.ingress.kubernetes.io/rewrite-target: /$1
   spec:
     rules:
       - host: hello-world.exposed
         http:
           paths:
             - path: /
               pathType: Prefix
               backend:
                 service:
                   name: web
                   port:
                     number: 3000
   ```

   Tạo object Ingress từ YAML manifest:

   ```bash
   $ kubectl apply -f ingress.yaml
   ingress.networking.k8s.io/hello-world-ingress created
   ```

   Liệt kê object Ingress. Giá trị của địa chỉ IP sẽ được điền sau một lúc. Có thể bạn sẽ phải chạy lệnh nhiều lần:

   ```bash
   $ kubectl get ingress hello-world-ingress
   NAME                  CLASS   HOSTS                 ADDRESS         ..
   hello-world-ingress   nginx   hello-world.exposed   192.168.64.38   ..
   ```

   Chỉnh sửa file */etc/hosts* bằng `sudo vim /etc/hosts`. Thêm dòng sau để ánh xạ host name `hello-world.exposed` tới địa chỉ IP của load balancer:

   ```text
   192.168.64.38 hello-world.exposed
   ```

   Thực hiện lời gọi `curl` tới host name được Ingress ánh xạ. Lời gọi sẽ được định tuyến tới backend và phản hồi bằng thông điệp "Hello World":

   ```bash
   $ curl hello-world.exposed
   Hello World
   ```

2. Bắt đầu bằng việc tạo các object trong file manifest *setup.yaml*. Manifest này định nghĩa một Deployment, một Service và một Ingress trong namespace `s96`:

   ```bash
   $ kubectl apply -f setup.yaml
   namespace/s96 created
   deployment.apps/nginx created
   service/nginx created
   ingress.networking.k8s.io/nginx created
   ```

   Gửi một HTTP request tới hostname *faulty.ingress.com* sẽ dẫn đến lỗi. Lời gọi phản hồi với mã HTTP 503:

   ```bash
   $ wget faulty.ingress.com/
   --2024-01-04 09:45:44--  http://faulty.ingress.com/
   Resolving faulty.ingress.com (faulty.ingress.com)... 127.0.0.1
   Connecting to faulty.ingress.com (faulty.ingress.com)|127.0.0.1|:80...
   HTTP request sent, awaiting response... 503 Service Temporarily \
   Unavailable
   2024-01-04 09:45:44 ERROR 503: Service Temporarily Unavailable.
   ```

   Ingress định nghĩa một rule duy nhất cho context path gốc (root URL), trỏ tới backend có tên Service là `nginx` và port 3333. Service này không expose port 3333 mà dùng port 9999. Bạn có thể sửa lỗi bằng cách đổi backend port trong manifest của Ingress thành 9999. Thực hiện thay đổi trong file *setup.yaml* và apply thay đổi lên live object:

   ```bash
   $ kubectl apply -f setup.yaml
   namespace/s96 unchanged
   deployment.apps/nginx unchanged
   service/nginx unchanged
   ingress.networking.k8s.io/nginx configured
   ```

   Lời gọi tới domain giờ đây sẽ chuyển tiếp traffic tới Service một cách chính xác. Bạn sẽ nhận được mã phản hồi HTTP 200:

   ```bash
   $ wget faulty.ingress.com/
   --2024-01-04 09:43:03--  http://faulty.ingress.com/
   Resolving faulty.ingress.com (faulty.ingress.com)... 127.0.0.1
   Connecting to faulty.ingress.com (faulty.ingress.com)|127.0.0.1|:80...
   HTTP request sent, awaiting response... 200 OK
   ...
   ```

## Chương 23, Network Policies

1. Tạo các object từ file *setup.yaml*. Manifest này tạo hai Pod trong hai namespace khác nhau:

   ```bash
   $ kubectl apply -f setup.yaml
   namespace/end-user created
   namespace/internal created
   pod/frontend created
   pod/backend created
   ```

   Đảm bảo rằng Pod `frontend` có thể kết nối tới Pod `backend` trước khi thiết lập network policy:

   ```bash
   $ kubectl get pod backend --template '{{.status.podIP}}' -n internal
   10.244.0.49
   $ kubectl exec frontend -it -n end-user \
     -- wget --spider --timeout=1 10.244.0.49
   Connecting to 10.244.0.49 (10.244.0.49:80)
   remote file exists
   ```

   Định nghĩa một network policy trong namespace `end-user` bằng file *app-stack-networkpolicy.yaml*. Pod selector cần dùng label được gán cho Pod `frontend`. Egress rule cần chọn Pod theo label được gán và namespace tương ứng mà Pod đó chạy trong. Hãy đảm bảo bạn liệt kê các port được phép.

   ```yaml
   apiVersion: networking.k8s.io/v1
   kind: NetworkPolicy
   metadata:
     name: app-stack
     namespace: end-user
   spec:
     podSelector:
       matchLabels:
         app: frontend
     policyTypes:
     - Egress
     egress:
     - to:
       - podSelector:
           matchLabels:
             app: backend
         namespaceSelector:
           matchLabels:
             access: inside
       ports:
       - protocol: TCP
         port: 80
   ```

   Tạo object từ YAML manifest:

   ```bash
   $ kubectl apply -f allow-egress-networkpolicy.yaml
   networkpolicy.networking.k8s.io/allow-egress-networkpolicy created
   ```

   Pod `frontend` vẫn có thể kết nối tới Pod `backend` nếu bạn định nghĩa network policy đúng:

   ```bash
   $ kubectl exec frontend -it -n end-user \
     -- wget --spider --timeout=1 10.244.0.49
   Connecting to 10.244.0.49 (10.244.0.49:80)
   remote file exists
   ```

2. Tạo các object từ file *setup.yaml*. Manifest này tạo hai Pod và một network policy:

   ```bash
   $ kubectl apply -f setup.yaml
   namespace/k1 created
   namespace/k2 created
   pod/busybox created
   pod/nginx created
   networkpolicy.networking.k8s.io/default-deny-ingress created
   ```

   Kiểm tra các Pod trong namespace `k1` và `k2`:

   ```bash
   $ kubectl get pod -n k1
   NAME      READY   STATUS    RESTARTS   AGE
   busybox   1/1     Running   0          3s

   $ kubectl get pod nginx --template '{{.status.podIP}}' -n k2
   10.0.0.101
   ```

   Việc mở kết nối tới Pod `nginx` sẽ không được phép và sẽ bị timeout:

   ```bash
   $ kubectl exec -it busybox -n k1 -- wget --timeout=5 10.0.0.101:80
   Connecting to 10.0.0.101:80 (10.0.0.101:80)
   wget: download timed out
   command terminated with exit code 1
   ```

   Định nghĩa một network policy trong *allow-ingress-networkpolicy.yaml* cho phép truy cập ingress từ namespace `k1` tới `k2`:

   ```yaml
   apiVersion: networking.k8s.io/v1
   kind: NetworkPolicy
   metadata:
     name: allow-ingress-networkpolicy
     namespace: k2
   spec:
     podSelector:
       matchLabels:
         app: backend
     policyTypes:
       - Ingress
     ingress:
       - from:
           - namespaceSelector:
               matchLabels:
                 role: consumer
         ports:
           - protocol: TCP
             port: 80
   ```

   Tạo object từ YAML manifest:

   ```bash
   $ kubectl apply -f allow-ingress-networkpolicy.yaml
   networkpolicy.networking.k8s.io/allow-ingress-networkpolicy created
   ```

   Giờ đây bạn có thể thực hiện lời gọi từ bất kỳ Pod nào trong namespace `k1` tới Pod `nginx` trong namespace `k2`:

   ```bash
   $ kubectl exec -it busybox -n k1 -- wget --timeout=5 10.0.0.101:80
   Connecting to 10.0.0.101:80 (10.0.0.101:80)
   saving to 'index.html'
   ...
   ```
