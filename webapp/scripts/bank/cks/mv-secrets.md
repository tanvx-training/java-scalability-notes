@@@ cks-mv-secrets-01
comp: mv-secrets
level: 1
minutes: 3
title: Trích giá trị từ Secret có sẵn ra tệp
context: namespace `billing-07`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckabook-10
@@task
Trong namespace `billing-07` có Secret `db-access` gồm ba key `username`, `password` và `api.token`.

Ghi giá trị đã giải mã (không phải base64) của từng key vào các tệp sau:

1. `username` vào `/opt/course/11/username.txt`
2. `password` vào `/opt/course/11/password.txt`
3. `api.token` vào `/opt/course/11/token.txt`

Không sửa Secret.
@@setup
```bash
kubectl create namespace billing-07
kubectl -n billing-07 create secret generic db-access \
  --from-literal=username=billing_rw \
  --from-literal=password='Qm7-vault-19' \
  --from-literal=api.token=tok-55ab90
sudo mkdir -p /opt/course/11 && sudo chown "$USER" /opt/course/11
```
@@solution
Dùng `jsonpath` lấy đúng từng key rồi giải mã bằng `base64 -d`. Key có dấu chấm phải thoát bằng `\.` trong `jsonpath`.

```bash
kubectl -n billing-07 get secret db-access -o jsonpath='{.data.username}' | base64 -d > /opt/course/11/username.txt
kubectl -n billing-07 get secret db-access -o jsonpath='{.data.password}' | base64 -d > /opt/course/11/password.txt
kubectl -n billing-07 get secret db-access -o jsonpath='{.data.api\.token}' | base64 -d > /opt/course/11/token.txt
```
@@check
```bash
cat /opt/course/11/username.txt; echo   # billing_rw
cat /opt/course/11/password.txt; echo   # Qm7-vault-19
cat /opt/course/11/token.txt; echo      # tok-55ab90
```
@@traps
- Viết `{.data.api.token}` không thoát dấu chấm thì `jsonpath` hiểu là trường lồng nhau, tệp kết quả bị rỗng mà lệnh không báo lỗi.
- Chép thẳng chuỗi trong `.data` mà quên `base64 -d` thì tệp chứa giá trị đã mã hoá base64 và bị chấm sai.

@@@ cks-mv-secrets-02
comp: mv-secrets
level: 1
minutes: 4
title: Gắn thông tin đăng nhập registry vào ServiceAccount
context: namespace `shop-12`
docs: Pull an Image from a Private Registry | https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/
docs: Add ImagePullSecrets to a service account | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: ckabook-10
@@task
Đội vận hành không muốn khai `imagePullSecrets` trong từng Pod của namespace `shop-12`.

1. Tạo Secret `reg-cred` loại dùng cho registry, với server `registry.example.com`, user `puller`, mật khẩu `S3cr3t-pull`.
2. Cấu hình ServiceAccount `builder` (đã có sẵn) để mọi Pod mới dùng nó tự nhận `reg-cred` làm image pull secret.
3. Tạo Pod `probe` image `nginx:1.27` chạy bằng ServiceAccount `builder`, không khai `imagePullSecrets` trong lệnh hay manifest.
@@setup
```bash
kubectl create namespace shop-12
kubectl -n shop-12 create serviceaccount builder
```
@@solution
Tạo Secret bằng `create secret docker-registry`, rồi thêm `imagePullSecrets` vào ServiceAccount bằng một lệnh patch. Pod phải được tạo sau bước patch.

```bash
kubectl -n shop-12 create secret docker-registry reg-cred \
  --docker-server=registry.example.com \
  --docker-username=puller \
  --docker-password='S3cr3t-pull'
kubectl -n shop-12 patch serviceaccount builder \
  -p '{"imagePullSecrets":[{"name":"reg-cred"}]}'
kubectl -n shop-12 run probe --image=nginx:1.27 \
  --overrides='{"spec":{"serviceAccountName":"builder"}}'
```
@@check
```bash
kubectl -n shop-12 get secret reg-cred -o jsonpath='{.type}'; echo                         # kubernetes.io/dockerconfigjson
kubectl -n shop-12 get pod probe -o jsonpath='{.spec.serviceAccountName}'; echo           # builder
kubectl -n shop-12 get pod probe -o jsonpath='{.spec.imagePullSecrets[*].name}'; echo     # reg-cred
```
@@traps
- `imagePullSecrets` của ServiceAccount chỉ được chèn lúc Pod được tạo: Pod tạo trước khi patch không nhận được, phải xoá và tạo lại.
- Tạo Secret bằng `create secret generic` cho ra loại `Opaque`, kubelet không dùng nó để đăng nhập registry.

@@@ cks-mv-secrets-03
comp: mv-secrets
level: 2
minutes: 7
title: Chuyển mật khẩu khai trong env sang Secret mount dạng tệp
context: namespace `payroll-04`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
docs: Good practices for Kubernetes Secrets | https://kubernetes.io/docs/concepts/security/secrets-good-practices/
refs: ckabook-10, k8sbook-08
@@task
Deployment `ledger-api` trong namespace `payroll-04` đang khai thông tin cơ sở dữ liệu dạng chữ rõ trong biến môi trường `DB_USER` và `DB_PASSWORD`.

1. Tạo Secret `ledger-db` với key `user` và `password`, giá trị giữ đúng như hai biến hiện tại.
2. Mount Secret này vào container tại `/etc/ledger/db`, chỉ đọc, quyền tệp `0400`.
3. Gỡ hẳn hai biến `DB_USER` và `DB_PASSWORD` khỏi Deployment.
4. Đảm bảo rollout hoàn tất.
@@setup
```bash
kubectl create namespace payroll-04
kubectl -n payroll-04 create deployment ledger-api --image=nginx:1.27-alpine
kubectl -n payroll-04 set env deployment/ledger-api DB_USER=ledger DB_PASSWORD='Pr0d-ledger-88'
```
@@solution
Xem giá trị hiện tại trước, tạo Secret, rồi gỡ biến bằng `set env` với hậu tố `-`. Phần volume phải sửa YAML.

```bash
kubectl -n payroll-04 set env deployment/ledger-api --list
kubectl -n payroll-04 create secret generic ledger-db \
  --from-literal=user=ledger --from-literal=password='Pr0d-ledger-88'
kubectl -n payroll-04 set env deployment/ledger-api DB_USER- DB_PASSWORD-
kubectl -n payroll-04 edit deployment ledger-api
```

Trong `spec.template.spec`, thêm `volumeMounts` cho container và `volumes` ngang hàng với `containers`:

```yaml
containers:
- name: nginx
  image: nginx:1.27-alpine
  volumeMounts:
  - name: db
    mountPath: /etc/ledger/db
    readOnly: true
volumes:
- name: db
  secret:
    secretName: ledger-db
    defaultMode: 0400
```

```bash
kubectl -n payroll-04 rollout status deployment/ledger-api
```
@@check
```bash
kubectl -n payroll-04 set env deployment/ledger-api --list                               # không còn DB_USER, DB_PASSWORD
kubectl -n payroll-04 exec deploy/ledger-api -- cat /etc/ledger/db/password; echo        # Pr0d-ledger-88
kubectl -n payroll-04 exec deploy/ledger-api -- stat -L -c %a /etc/ledger/db/password    # 400
kubectl -n payroll-04 exec deploy/ledger-api -- touch /etc/ledger/db/x                   # lỗi Read-only file system
```
@@traps
- `defaultMode: 400` (thiếu số 0 đầu) được hiểu là số thập phân 400, tức quyền bát phân `0620`, không phải `0400`.
- Đổi sang `valueFrom.secretKeyRef` vẫn để mật khẩu nằm trong biến môi trường, không đạt yêu cầu mount dạng tệp.
- Các tệp trong volume Secret là symlink: `ls -l` cho thấy quyền của link, phải dùng `ls -lL` hoặc `stat -L` mới thấy quyền thật.

@@@ cks-mv-secrets-04
comp: mv-secrets
level: 2
minutes: 6
title: Thu hẹp quyền đọc Secret của một ServiceAccount
context: namespace `vault-09`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
docs: Good practices for Kubernetes Secrets | https://kubernetes.io/docs/concepts/security/secrets-good-practices/
refs: ckabook-06
@@task
ServiceAccount `reporter` trong namespace `vault-09` được gắn Role `reporter-role` và hiện đọc được mọi Secret trong namespace.

Sửa Role `reporter-role` sao cho:

1. `reporter` chỉ được `get` đúng Secret `smtp-cred`, không được `list` hay `watch` Secret.
2. Các quyền trên `pods` giữ nguyên (`get`, `list`, `watch`).

Không tạo thêm Role, ClusterRole hay binding mới.
@@setup
```bash
kubectl create namespace vault-09
kubectl -n vault-09 create serviceaccount reporter
kubectl -n vault-09 create secret generic smtp-cred --from-literal=password=mail-123
kubectl -n vault-09 create secret generic signing-key --from-literal=key=sign-456
kubectl -n vault-09 create role reporter-role --verb=get,list,watch --resource=pods,secrets
kubectl -n vault-09 create rolebinding reporter-binding \
  --role=reporter-role --serviceaccount=vault-09:reporter
```
@@solution
Role hiện gộp `pods` và `secrets` chung một rule. Tách thành hai rule, rule của Secret chỉ có `get` kèm `resourceNames`.

```bash
kubectl -n vault-09 edit role reporter-role
```

Thay toàn bộ `rules` bằng:

```yaml
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list", "watch"]
- apiGroups: [""]
  resources: ["secrets"]
  resourceNames: ["smtp-cred"]
  verbs: ["get"]
```
@@check
```bash
SA=system:serviceaccount:vault-09:reporter
kubectl auth can-i get secrets/smtp-cred -n vault-09 --as=$SA     # yes
kubectl auth can-i get secrets/signing-key -n vault-09 --as=$SA   # no
kubectl auth can-i list secrets -n vault-09 --as=$SA              # no
kubectl auth can-i watch secrets -n vault-09 --as=$SA             # no
kubectl auth can-i list pods -n vault-09 --as=$SA                 # yes
```
@@traps
- Để nguyên `list` cho Secret thì phản hồi của `list` chứa cả dữ liệu của mọi Secret, `resourceNames` cho `get` không còn ý nghĩa.
- Đặt `resourceNames` vào rule còn gộp `pods` thì quyền trên Pod cũng bị giới hạn theo tên `smtp-cred`, `reporter` mất quyền đọc Pod.

@@@ cks-mv-secrets-05
comp: mv-secrets
level: 2
minutes: 7
title: Đọc trực tiếp một Secret trong etcd
context: node control plane của cluster kubeadm, có `etcdctl`, namespace `audit-02`
docs: Encrypting Confidential Data at Rest | https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
docs: Operating etcd clusters for Kubernetes | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
refs: ckabook-05
@@task
Kiểm toán viên muốn bằng chứng rằng Secret của cluster đang được lưu thế nào.

1. Trên node control plane, dùng `etcdctl` đọc bản ghi của Secret `api-key` (namespace `audit-02`) trực tiếp từ etcd và lưu nguyên output vào `/opt/course/12/etcd-raw.txt`.
2. Ghi giá trị chữ rõ của key `token` vào `/opt/course/12/token.txt`.
3. Ghi `yes` hoặc `no` vào `/opt/course/12/encrypted.txt` để trả lời: Secret này có được mã hoá trong etcd không.
@@setup
Cần cluster kubeadm chưa bật mã hoá dữ liệu lưu trữ (encryption at rest), có `etcdctl` trên node control plane.

```bash
kubectl create namespace audit-02
kubectl -n audit-02 create secret generic api-key --from-literal=token=Zx9-plain-77
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
```
@@solution
etcd của kubeadm yêu cầu TLS client, chứng chỉ nằm trong `/etc/kubernetes/pki/etcd/`. Secret được lưu dưới khoá `/registry/secrets/<namespace>/<tên>`.

```bash
sudo ETCDCTL_API=3 etcdctl --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  get /registry/secrets/audit-02/api-key > /opt/course/12/etcd-raw.txt
```

Output là protobuf lẫn ký tự nhị phân. Nếu đọc thấy nguyên giá trị của `token` thay vì tiền tố `k8s:enc:` thì Secret không được mã hoá.

```bash
cat -v /opt/course/12/etcd-raw.txt
echo 'Zx9-plain-77' > /opt/course/12/token.txt
echo 'no' > /opt/course/12/encrypted.txt
```
@@check
```bash
grep -a -c 'Zx9-plain-77' /opt/course/12/etcd-raw.txt   # 1 hoặc lớn hơn
grep -a -c 'k8s:enc:' /opt/course/12/etcd-raw.txt       # 0
cat /opt/course/12/token.txt                            # Zx9-plain-77
cat /opt/course/12/encrypted.txt                        # no
```
@@traps
- Thiếu một trong ba cờ `--cacert`, `--cert`, `--key` thì `etcdctl` không kết nối được và tệp kết quả rỗng.
- Gõ sai khoá (thiếu namespace hoặc dùng `/registry/secret/`) thì `etcdctl get` không trả gì mà vẫn thoát với mã 0.

@@@ cks-mv-secrets-06
comp: mv-secrets
level: 2
minutes: 8
title: Secret mới vẫn nằm dạng rõ trong etcd dù đã cấu hình mã hoá
context: node control plane của cluster kubeadm, namespace `crm-05`
docs: Encrypting Confidential Data at Rest | https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
refs: ckabook-05
@@task
kube-apiserver đã được cấu hình `--encryption-provider-config=/etc/kubernetes/pki/enc/enc.yaml`, nhưng Secret `crm-token` trong namespace `crm-05` vẫn đọc được dạng chữ rõ trong etcd.

1. Sửa cấu hình để Secret được ghi bằng provider `aescbc` với key đang có, đồng thời vẫn đọc được các Secret cũ chưa mã hoá.
2. Mã hoá lại mọi Secret trong namespace `crm-05`.
@@setup
Chỉ chạy trên cluster kubeadm dùng để tập, chưa bật mã hoá. Thư mục `/etc/kubernetes/pki` đã được mount sẵn vào kube-apiserver nên chỉ cần thêm một cờ. Chạy trên node control plane.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo mkdir -p /etc/kubernetes/pki/enc
sudo tee /etc/kubernetes/pki/enc/enc.yaml >/dev/null <<EOF
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
- resources: ["secrets"]
  providers:
  - identity: {}
  - aescbc:
      keys:
      - name: key1
        secret: $(head -c 32 /dev/urandom | base64)
EOF
sudo sed -i '/- kube-apiserver$/a\    - --encryption-provider-config=/etc/kubernetes/pki/enc/enc.yaml' \
  /etc/kubernetes/manifests/kube-apiserver.yaml
sleep 30
until kubectl get --raw=/readyz; do sleep 3; done
kubectl create namespace crm-05
kubectl -n crm-05 create secret generic crm-token --from-literal=token=crm-plain-42
```
@@solution
Provider đứng đầu danh sách quyết định cách ghi; ở đây `identity` đứng đầu nên dữ liệu được ghi dạng rõ. Đưa `aescbc` lên trước, giữ `identity` phía sau.

```bash
sudo grep encryption-provider-config /etc/kubernetes/manifests/kube-apiserver.yaml
sudo vi /etc/kubernetes/pki/enc/enc.yaml
```

Đổi thứ tự trong `providers`, giữ nguyên giá trị `secret` đang có:

```yaml
providers:
- aescbc:
    keys:
    - name: key1
      secret: REPLACE_WITH_EXISTING_KEY   # giữ nguyên chuỗi đang có trong tệp
- identity: {}
```

kube-apiserver không tự nạp lại tệp này, nên phải khởi động lại static Pod rồi mới ghi lại Secret.

```bash
sudo mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml
while sudo crictl ps --name kube-apiserver -q | grep -q .; do sleep 2; done
sudo mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/
until kubectl get --raw=/readyz; do sleep 3; done
kubectl -n crm-05 get secrets -o json | kubectl replace -f -
```
@@check
```bash
sudo ETCDCTL_API=3 etcdctl --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key \
  get /registry/secrets/crm-05/crm-token | grep -a -o 'k8s:enc:aescbc:v1:key1'    # in ra tiền tố này
kubectl -n crm-05 get secret crm-token -o jsonpath='{.data.token}' | base64 -d; echo   # crm-plain-42
```
@@traps
- Sửa tệp cấu hình mà không khởi động lại kube-apiserver thì nó vẫn dùng thứ tự provider cũ, mã hoá lại cũng vẫn ra chữ rõ.
- Sửa thứ tự xong mà không ghi lại Secret thì bản ghi cũ trong etcd vẫn là chữ rõ; chỉ Secret ghi sau đó mới được mã hoá.
- Xoá `identity` trước khi mọi Secret được mã hoá lại sẽ làm apiserver không đọc được các Secret cũ.

@@@ cks-mv-secrets-07
comp: mv-secrets
level: 3
minutes: 12
title: Bật mã hoá Secret trong etcd và mã hoá lại dữ liệu cũ
context: node control plane của cluster kubeadm, namespace `hr-03`
docs: Encrypting Confidential Data at Rest | https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
refs: ckabook-05, cks-study-guide
@@task
Cluster chưa mã hoá Secret trong etcd. Secret `legacy-pass` trong namespace `hr-03` đã được tạo từ trước.

1. Viết cấu hình mã hoá tại `/etc/kubernetes/enc/enc.yaml`: resource `secrets`, provider `aescbc` với một key tên `key1` (32 byte ngẫu nhiên), và vẫn đọc được dữ liệu chưa mã hoá.
2. Cấu hình kube-apiserver dùng tệp này.
3. Mã hoá lại mọi Secret trong namespace `hr-03`.
4. Lưu output `etcdctl get` của Secret `legacy-pass` vào `/opt/course/13/legacy-pass.etcd`.
@@setup
Cần cluster kubeadm dùng để tập, chưa bật mã hoá, có `etcdctl` trên node control plane.

```bash
kubectl create namespace hr-03
kubectl -n hr-03 create secret generic legacy-pass --from-literal=password=hr-old-2019
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
```
@@solution
Sao lưu manifest ra ngoài thư mục `manifests` trước, vì sai một dòng là apiserver không lên. Sau đó sinh key và viết tệp cấu hình.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo mkdir -p /etc/kubernetes/enc
sudo tee /etc/kubernetes/enc/enc.yaml >/dev/null <<EOF
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
- resources: ["secrets"]
  providers:
  - aescbc:
      keys:
      - name: key1
        secret: $(head -c 32 /dev/urandom | base64)
  - identity: {}
EOF
sudo vi /etc/kubernetes/manifests/kube-apiserver.yaml
```

Thêm cờ vào `command`, một `volumeMounts` cho container và một `volumes` hostPath (chèn vào các danh sách đang có, không thay thế):

```yaml
spec:
  containers:
  - command:
    - kube-apiserver
    - --encryption-provider-config=/etc/kubernetes/enc/enc.yaml
    volumeMounts:
    - name: enc
      mountPath: /etc/kubernetes/enc
      readOnly: true
  volumes:
  - name: enc
    hostPath:
      path: /etc/kubernetes/enc
      type: DirectoryOrCreate
```

Đợi apiserver lên lại (xem bằng `sudo crictl ps -a`, log trong `/var/log/pods/`), rồi ghi lại Secret và đọc từ etcd.

```bash
sleep 30
until kubectl get --raw=/readyz; do sleep 3; done
kubectl -n hr-03 get secrets -o json | kubectl replace -f -
sudo ETCDCTL_API=3 etcdctl --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key \
  get /registry/secrets/hr-03/legacy-pass > /opt/course/13/legacy-pass.etcd
```
@@check
```bash
grep -a -c 'k8s:enc:aescbc:v1:key1' /opt/course/13/legacy-pass.etcd   # 1
grep -a -c 'hr-old-2019' /opt/course/13/legacy-pass.etcd              # 0
kubectl -n hr-03 get secret legacy-pass -o jsonpath='{.data.password}' | base64 -d; echo   # hr-old-2019
```
@@traps
- Thêm cờ mà quên `volumeMounts` và `volumes` thì container apiserver không thấy tệp cấu hình và crash liên tục.
- Đặt `identity` trước `aescbc` thì apiserver chạy bình thường nhưng Secret vẫn được ghi dạng rõ.
- Để bản sao `.bak` ngay trong `/etc/kubernetes/manifests/` thì kubelet có thể chạy nhầm bản cũ thay cho bản đã sửa.

@@@ cks-mv-secrets-08
comp: mv-secrets
level: 3
minutes: 12
title: Xoay key mã hoá Secret và bỏ hẳn key cũ
context: node control plane của cluster kubeadm, namespace `mail-08`
docs: Encrypting Confidential Data at Rest | https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
refs: ckabook-05
@@task
Key mã hoá `key1` trong `/etc/kubernetes/pki/enc/enc.yaml` (provider `aescbc`) bị nghi đã lộ.

1. Đổi sang key mới tên `key2` (32 byte ngẫu nhiên), vẫn dùng `aescbc`.
2. Mã hoá lại toàn bộ Secret của cluster bằng `key2`.
3. Sau khi không còn dữ liệu nào cần `key1`, xoá `key1` khỏi cấu hình.

Trong suốt quá trình, mọi Secret phải luôn đọc được.
@@setup
Chỉ chạy trên cluster kubeadm dùng để tập, chưa bật mã hoá. `/etc/kubernetes/pki` đã được mount sẵn vào kube-apiserver. Chạy trên node control plane.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo mkdir -p /etc/kubernetes/pki/enc
sudo tee /etc/kubernetes/pki/enc/enc.yaml >/dev/null <<EOF
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
- resources: ["secrets"]
  providers:
  - aescbc:
      keys:
      - name: key1
        secret: $(head -c 32 /dev/urandom | base64)
  - identity: {}
EOF
sudo sed -i '/- kube-apiserver$/a\    - --encryption-provider-config=/etc/kubernetes/pki/enc/enc.yaml' \
  /etc/kubernetes/manifests/kube-apiserver.yaml
sleep 30
until kubectl get --raw=/readyz; do sleep 3; done
kubectl create namespace mail-08
kubectl -n mail-08 create secret generic relay --from-literal=password=relay-77
```
@@solution
Xoay key đi theo ba bước: thêm `key2` lên đầu (vẫn giữ `key1` để đọc), ghi lại mọi Secret, rồi mới bỏ `key1`. Mỗi lần sửa tệp phải khởi động lại kube-apiserver.

```bash
head -c 32 /dev/urandom | base64
sudo vi /etc/kubernetes/pki/enc/enc.yaml
```

Bước đầu, `keys` phải có `key2` đứng trước `key1`:

```yaml
providers:
- aescbc:
    keys:
    - name: key2
      secret: REPLACE_WITH_NEW_KEY        # chuỗi vừa sinh
    - name: key1
      secret: REPLACE_WITH_EXISTING_KEY   # giữ nguyên chuỗi đang có
- identity: {}
```

Khởi động lại apiserver và ghi lại mọi Secret.

```bash
sudo mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml
while sudo crictl ps --name kube-apiserver -q | grep -q .; do sleep 2; done
sudo mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/
until kubectl get --raw=/readyz; do sleep 3; done
kubectl get secrets -A -o json | kubectl replace -f -
```

Khi lệnh trên chạy xong không lỗi, xoá hai dòng của `key1` trong tệp rồi khởi động lại lần nữa.

```bash
sudo vi /etc/kubernetes/pki/enc/enc.yaml
sudo mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml
while sudo crictl ps --name kube-apiserver -q | grep -q .; do sleep 2; done
sudo mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/
until kubectl get --raw=/readyz; do sleep 3; done
```
@@check
```bash
sudo grep -c 'name: key1' /etc/kubernetes/pki/enc/enc.yaml        # 0
kubectl get secrets -A >/dev/null && echo ok                      # ok, không lỗi giải mã
sudo ETCDCTL_API=3 etcdctl --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key \
  get /registry/secrets/mail-08/relay | grep -a -o 'k8s:enc:aescbc:v1:key2'   # in ra tiền tố này
```
@@traps
- Xoá `key1` trước khi ghi lại hết Secret thì những bản ghi còn mã hoá bằng `key1` không giải mã được, lệnh `list` Secret báo lỗi.
- Thêm `key2` sau `key1` thì dữ liệu vẫn được ghi bằng `key1` vì chỉ key đầu tiên dùng để mã hoá.
- Chỉ mã hoá lại Secret của một namespace rồi bỏ `key1` sẽ làm hỏng Secret ở các namespace khác, kể cả `kube-system`.
