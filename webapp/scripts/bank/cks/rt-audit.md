@@@ cks-rt-audit-01
comp: rt-audit
level: 1
minutes: 4
title: Tìm trong audit log ai đã xoá một Secret
context: máy làm bài, tệp `/opt/course/341/audit.log`, có sẵn `jq`
docs: Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
refs: cks-study-guide, cks-cheat-sheet
@@task
Secret `gateway-key` trong namespace `billing-a` đã bị xoá. Tệp `/opt/course/341/audit.log` là audit log của API server, mỗi dòng một sự kiện JSON.

Tìm yêu cầu xoá **thành công** đối với Secret đó và ghi vào `/opt/course/341/culprit.txt` một dòng gồm tên user và địa chỉ IP nguồn, cách nhau bằng một dấu cách.
@@setup
```bash
sudo mkdir -p /opt/course/341 && sudo chown "$USER" /opt/course/341
ev() {
printf '{"kind":"Event","apiVersion":"audit.k8s.io/v1","level":"Metadata","stage":"ResponseComplete","verb":"%s","user":{"username":"%s"},"sourceIPs":["%s"],"objectRef":{"resource":"secrets","namespace":"%s","name":"%s"},"responseStatus":{"code":%s}}\n' "$@"
}
{
ev get    jane             10.0.4.11 billing-a gateway-key 200
ev delete intern-bot       10.0.4.52 billing-a gateway-key 403
ev delete ops-lan          10.0.4.23 billing-b gateway-key 200
ev delete system:serviceaccount:billing-a:cleanup 10.244.1.9 billing-a gateway-key 200
ev list   jane             10.0.4.11 billing-a ''          200
} > /opt/course/341/audit.log
```
@@solution
Lọc theo cả bốn điều kiện: verb, resource, namespace và tên, thêm mã trả về để loại lần bị từ chối.

```bash
jq -r 'select(.verb=="delete"
    and .objectRef.resource=="secrets"
    and .objectRef.namespace=="billing-a"
    and .objectRef.name=="gateway-key"
    and .responseStatus.code==200)
  | "\(.user.username) \(.sourceIPs[0])"' \
  /opt/course/341/audit.log > /opt/course/341/culprit.txt
cat /opt/course/341/culprit.txt
```
@@check
```bash
cat /opt/course/341/culprit.txt
# system:serviceaccount:billing-a:cleanup 10.244.1.9
```
@@traps
- Chỉ `grep gateway-key | grep delete` sẽ ra cả lần bị từ chối (403) và Secret trùng tên ở `billing-b`.
- Tên user của ServiceAccount là chuỗi đầy đủ `system:serviceaccount:<namespace>:<tên>`; ghi rút gọn thành `cleanup` là sai.

@@@ cks-rt-audit-02
comp: rt-audit
level: 1
minutes: 5
title: Viết audit policy ba mức theo yêu cầu
context: máy làm bài, ghi tệp `/opt/course/342/policy.yaml`
docs: Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
refs: cks-study-guide, cks-cheat-sheet
@@task
Viết audit policy vào `/opt/course/342/policy.yaml` (chỉ viết tệp, không cấu hình API server):

- Không ghi sự kiện ở stage `RequestReceived`.
- `secrets` và `configmaps`: mức `Metadata`.
- `deployments` trong namespace `prod-crm`: mức `RequestResponse`.
- Mọi yêu cầu khác: không ghi.
@@setup
```bash
sudo mkdir -p /opt/course/342 && sudo chown "$USER" /opt/course/342
```
@@solution
Chép ví dụ trong trang Auditing rồi cắt gọn. API server áp dụng rule khớp **đầu tiên**, nên rule cụ thể đứng trước và rule `None` bắt tất cả đứng cuối.

```bash
cat > /opt/course/342/policy.yaml <<'EOF'
apiVersion: audit.k8s.io/v1
kind: Policy
omitStages:
  - "RequestReceived"
rules:
  - level: Metadata
    resources:
      - group: ""
        resources: ["secrets", "configmaps"]
  - level: RequestResponse
    namespaces: ["prod-crm"]
    resources:
      - group: "apps"
        resources: ["deployments"]
  - level: None
EOF
```
@@check
Đọc lại thứ tự rule và kiểm các giá trị chính.

```bash
grep -nE 'omitStages|RequestReceived|level:|group:|namespaces' /opt/course/342/policy.yaml
# ba level theo thứ tự Metadata, RequestResponse, None; group "apps" cho deployments
```
@@traps
- Đặt `- level: None` lên đầu làm mọi yêu cầu khớp ngay rule đó và log trống hoàn toàn.
- Ghi `group: ""` cho `deployments` thì rule không khớp gì, vì Deployment thuộc nhóm `apps`.
- Trong audit policy, trường là `group` (số ít) và `resources`, khác với `apiGroups` của RBAC.

@@@ cks-rt-audit-03
comp: rt-audit
level: 2
minutes: 8
title: Bật audit log cho API server với giới hạn lưu trữ
context: node control plane của cluster kubeadm, ssh sẵn, quyền root
docs: Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
docs: kube-apiserver | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/
refs: cks-study-guide, cks-cheat-sheet
@@task
Bật auditing cho `kube-apiserver` bằng policy có sẵn `/etc/kubernetes/audit/policy.yaml`:

- ghi log vào `/var/log/kubernetes/audit/audit.log`;
- giữ tối đa `10` ngày, `3` tệp cũ, mỗi tệp tối đa `50` MB.

API server phải hoạt động lại bình thường sau khi cấu hình.
@@setup
Cần một cluster kubeadm chưa bật auditing. Chạy trên node control plane:

```bash
sudo mkdir -p /etc/kubernetes/audit
sudo tee /etc/kubernetes/audit/policy.yaml <<'EOF'
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
- level: Metadata
EOF
```
@@solution
Sao lưu manifest ra **ngoài** thư mục `manifests` trước khi sửa.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo vim /etc/kubernetes/manifests/kube-apiserver.yaml
```

Thêm vào danh sách `command`:

```yaml
    - --audit-policy-file=/etc/kubernetes/audit/policy.yaml
    - --audit-log-path=/var/log/kubernetes/audit/audit.log
    - --audit-log-maxage=10
    - --audit-log-maxbackup=3
    - --audit-log-maxsize=50
```

API server chạy trong container nên phải mount cả tệp policy lẫn thư mục log. Thêm vào `volumeMounts` của container:

```yaml
    - name: audit-policy
      mountPath: /etc/kubernetes/audit/policy.yaml
      readOnly: true
    - name: audit-log
      mountPath: /var/log/kubernetes/audit
```

Thêm vào `volumes` của Pod:

```yaml
  - name: audit-policy
    hostPath:
      path: /etc/kubernetes/audit/policy.yaml
      type: File
  - name: audit-log
    hostPath:
      path: /var/log/kubernetes/audit
      type: DirectoryOrCreate
```

Kubelet tự tạo lại Pod; chờ API server trả lời.

```bash
sudo crictl ps --name kube-apiserver
kubectl get --raw=/readyz
```
@@check
```bash
kubectl get --raw=/readyz                                        # ok
sudo tail -n 2 /var/log/kubernetes/audit/audit.log               # các dòng JSON, "level":"Metadata"
grep -c -- '--audit-' /etc/kubernetes/manifests/kube-apiserver.yaml   # 5
```
@@traps
- Để bản sao lưu trong `/etc/kubernetes/manifests/` khiến kubelet đọc cả hai manifest cùng tên Pod và có thể chạy bản cũ.
- Mount thư mục log với `readOnly: true` làm API server không mở được tệp log và không khởi động.
- Thêm flag mà quên `volumes`/`volumeMounts` thì API server không thấy tệp policy và thoát ngay.

@@@ cks-rt-audit-04
comp: rt-audit
level: 2
minutes: 8
title: Bổ sung rule cho audit policy đang chạy
context: node control plane, auditing đã bật, quyền root
docs: Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
docs: Audit API | https://kubernetes.io/docs/reference/config-api/apiserver-audit.v1/
refs: cks-study-guide
@@task
API server đang ghi audit theo `/etc/kubernetes/audit/policy.yaml`, hiện mọi thứ đều ở mức `Metadata`. Sửa policy để:

1. Không ghi các yêu cầu tới URL `/healthz`, `/livez`, `/readyz` (kể cả đường dẫn con).
2. Ghi `pods/exec` và `pods/portforward` ở mức `Request`.
3. Không ghi yêu cầu `watch` của user `system:kube-proxy`.
4. Mọi thứ còn lại vẫn ở mức `Metadata`.

Bảo đảm API server đã nạp policy mới.
@@setup
Cần cluster kubeadm đã bật auditing: flag `--audit-policy-file=/etc/kubernetes/audit/policy.yaml`, `--audit-log-path=/var/log/kubernetes/audit/audit.log` và các `hostPath` tương ứng. Sau đó đặt policy ban đầu:

```bash
sudo tee /etc/kubernetes/audit/policy.yaml <<'EOF'
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
- level: Metadata
EOF
```
@@solution
Các rule mới phải đứng **trước** rule bắt tất cả. Subresource viết dạng `pods/exec`; URL không phải resource dùng `nonResourceURLs`, ký tự `*` chỉ đặt ở cuối.

```bash
sudo tee /etc/kubernetes/audit/policy.yaml <<'EOF'
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
- level: None
  nonResourceURLs: ["/healthz*", "/livez*", "/readyz*"]
- level: Request
  resources:
  - group: ""
    resources: ["pods/exec", "pods/portforward"]
- level: None
  users: ["system:kube-proxy"]
  verbs: ["watch"]
- level: Metadata
EOF
```

API server chỉ đọc policy lúc khởi động. Đưa manifest ra ngoài cho Pod dừng hẳn rồi đưa lại.

```bash
sudo mv /etc/kubernetes/manifests/kube-apiserver.yaml /etc/kubernetes/
until [ -z "$(sudo crictl ps -q --name kube-apiserver)" ]; do sleep 2; done
sudo mv /etc/kubernetes/kube-apiserver.yaml /etc/kubernetes/manifests/
```
@@check
Chờ API server lên lại, tạo một yêu cầu exec rồi soi log.

```bash
kubectl get --raw=/readyz                                  # ok
kubectl create namespace audit-probe
kubectl -n audit-probe run probe --image=busybox:1.36 --command -- sleep 1d
kubectl -n audit-probe wait --for=condition=Ready pod/probe
kubectl -n audit-probe exec probe -- true
sudo grep '"subresource":"exec"' /var/log/kubernetes/audit/audit.log | tail -n 1   # "level":"Request"
```
@@traps
- Sửa tệp policy xong mà không khởi động lại API server thì log vẫn theo policy cũ, chấm không đạt.
- Ghi `resources: ["pods"]` không bao gồm `pods/exec`: subresource phải được liệt kê riêng.
- Nối thêm rule xuống dưới `- level: Metadata` thì chúng không bao giờ được dùng.

@@@ cks-rt-audit-05
comp: rt-audit
level: 3
minutes: 12
title: API server không trở lại sau khi đồng nghiệp cấu hình audit log
context: node control plane của cluster kubeadm, ssh sẵn, quyền root
docs: Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: cks-study-guide, cks-cheat-sheet
@@task
Một đồng nghiệp vừa bật auditing trên node control plane. Từ đó `kubectl` không kết nối được tới API server.

Khôi phục API server mà **vẫn giữ auditing**: policy tại `/etc/kubernetes/audit/policy.yaml` (giữ đúng ý định của các rule), log ghi ra `/var/log/kubernetes/audit/audit.log` trên node. Bản manifest trước khi sửa nằm ở `/root/kube-apiserver.yaml.orig`, chỉ dùng để đối chiếu, không được khôi phục nguyên trạng.
@@setup
Cần cluster kubeadm chưa bật auditing. Chạy trên node control plane:

```bash
M=/etc/kubernetes/manifests/kube-apiserver.yaml
sudo cp $M /root/kube-apiserver.yaml.orig
sudo mkdir -p /etc/kubernetes/audit
sudo tee /etc/kubernetes/audit/policy.yaml <<'EOF'
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
- level: MetaData
  resources:
  - group: ""
    resources: ["secrets"]
- level: None
EOF
sudo sed -i 's|^\( *\)- kube-apiserver$|&\n\1- --audit-policy-file=/etc/kubernetes/audit/policy.yaml\n\1- --audit-log-path=/var/log/kubernetes/audit/audit.log|' $M
```
@@solution
`kubectl` không dùng được, nên xem thẳng container và log trên node.

```bash
sudo crictl ps -a --name kube-apiserver
sudo crictl logs $(sudo crictl ps -a -q --name kube-apiserver | head -n 1)
# nếu không còn container: xem /var/log/pods/kube-system_kube-apiserver-*/kube-apiserver/ và journalctl -u kubelet
```

Lỗi đầu tiên: không đọc được tệp policy, vì manifest có flag nhưng không mount gì. Sao lưu rồi sửa manifest.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.broken
sudo vim /etc/kubernetes/manifests/kube-apiserver.yaml
```

Thêm vào `volumeMounts`:

```yaml
    - name: audit-policy
      mountPath: /etc/kubernetes/audit/policy.yaml
      readOnly: true
    - name: audit-log
      mountPath: /var/log/kubernetes/audit
```

Thêm vào `volumes`:

```yaml
  - name: audit-policy
    hostPath:
      path: /etc/kubernetes/audit/policy.yaml
      type: File
  - name: audit-log
    hostPath:
      path: /var/log/kubernetes/audit
      type: DirectoryOrCreate
```

Container mới vẫn chết, lần này log báo giá trị `MetaData` không được hỗ trợ. Sửa chính tả, rồi khởi động lại kubelet để khỏi phải chờ hết thời gian backoff.

```bash
sudo sed -i 's/level: MetaData/level: Metadata/' /etc/kubernetes/audit/policy.yaml
sudo systemctl restart kubelet
```
@@check
```bash
kubectl get --raw=/readyz                                   # ok, sau khoảng một phút
kubectl get secrets -n kube-system
sudo grep -c '"resource":"secrets"' /var/log/kubernetes/audit/audit.log   # lớn hơn 0
```
@@traps
- Khôi phục thẳng bản `.orig` làm API server chạy lại nhưng mất auditing, không đạt yêu cầu của đề.
- Chỉ mount tệp policy mà quên thư mục log: API server chạy, nhưng log nằm trong container và không xuất hiện trên node.
- Sửa policy xong mà manifest không đổi thì kubelet có thể còn chờ backoff vài phút; vội khôi phục bản cũ lúc này là mất công đã sửa.

@@@ cks-rt-audit-06
comp: rt-audit
level: 2
minutes: 8
title: Truy vết lệnh exec đáng ngờ và thu hồi quyền của tài khoản liên quan
context: namespace `payments-x`, tệp `/opt/course/346/audit.log`
docs: Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: cks-study-guide
@@task
Có dấu hiệu một ServiceAccount đã `exec` vào Pod trong namespace `payments-x`. Audit log nằm ở `/opt/course/346/audit.log`.

1. Ghi tên các Pod của namespace `payments-x` đã bị ServiceAccount đó exec **thành công** vào `/opt/course/346/pods.txt`, mỗi dòng một tên, không lặp.
2. Ghi tên đầy đủ của user thực hiện vào `/opt/course/346/actor.txt`.
3. Xoá RoleBinding trong `payments-x` đang cấp quyền cho ServiceAccount đó. Không đụng tới binding khác.
@@setup
```bash
kubectl create namespace payments-x
kubectl -n payments-x create serviceaccount debug-bot
kubectl -n payments-x create serviceaccount reporter
kubectl -n payments-x create role shell --verb=get,create --resource=pods/exec
kubectl -n payments-x create role viewer --verb=get,list --resource=pods
kubectl -n payments-x create rolebinding tmp-helper --role=shell --serviceaccount=payments-x:debug-bot
kubectl -n payments-x create rolebinding report-view --role=viewer --serviceaccount=payments-x:reporter
sudo mkdir -p /opt/course/346 && sudo chown "$USER" /opt/course/346
ev() {
printf '{"kind":"Event","apiVersion":"audit.k8s.io/v1","stage":"%s","verb":"%s","user":{"username":"system:serviceaccount:payments-x:%s"},"objectRef":{"resource":"pods","namespace":"payments-x","name":"%s"%s},"responseStatus":{"code":%s}}\n' "$@"
}
S=',"subresource":"exec"'
{
ev ResponseStarted  get    debug-bot card-vault-0 "$S" 101
ev ResponseComplete get    debug-bot card-vault-0 "$S" 101
ev ResponseComplete get    reporter  card-vault-0 ''   200
ev ResponseComplete create debug-bot settle-job   "$S" 101
ev ResponseComplete get    reporter  fx-cache     "$S" 403
ev ResponseComplete get    debug-bot fx-cache     ''   200
} > /opt/course/346/audit.log
```
@@solution
Lọc theo `objectRef.subresource`, không lọc theo verb: tuỳ cách client kết nối, exec được ghi là `get` hoặc `create`. Exec thành công nâng cấp kết nối nên mã trả về là `101`.

```bash
cd /opt/course/346
jq -r 'select(.objectRef.namespace=="payments-x" and .objectRef.subresource=="exec")
  | "\(.user.username) \(.objectRef.name) \(.responseStatus.code)"' audit.log
```

Chỉ `debug-bot` exec thành công; dòng 403 của `reporter` là lần bị từ chối.

```bash
U=system:serviceaccount:payments-x:debug-bot
echo "$U" > actor.txt
jq -r --arg u "$U" 'select(.user.username==$u and .objectRef.subresource=="exec"
  and .responseStatus.code==101) | .objectRef.name' audit.log | sort -u > pods.txt
kubectl -n payments-x get rolebinding -o wide
kubectl -n payments-x delete rolebinding tmp-helper
```
@@check
```bash
sort /opt/course/346/pods.txt        # card-vault-0, settle-job
cat /opt/course/346/actor.txt        # system:serviceaccount:payments-x:debug-bot
kubectl auth can-i create pods --subresource=exec -n payments-x \
  --as=system:serviceaccount:payments-x:debug-bot     # no
kubectl -n payments-x get rolebinding                 # còn report-view
```
@@traps
- Chỉ lọc `verb=="create"` sẽ bỏ sót phiên exec được ghi với verb `get`, thiếu Pod `card-vault-0`.
- Một phiên exec có thể sinh nhiều sự kiện ở các stage khác nhau; không `sort -u` thì tên Pod bị lặp trong tệp.

@@@ cks-rt-audit-07
comp: rt-audit
level: 2
minutes: 6
title: Lập danh sách tài khoản bị từ chối khi đọc Secret
context: máy làm bài, tệp `/opt/course/347/audit.log`, có sẵn `jq`
docs: Auditing | https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
docs: Audit API | https://kubernetes.io/docs/reference/config-api/apiserver-audit.v1/
refs: cks-study-guide, cks-cheat-sheet
@@task
Từ audit log `/opt/course/347/audit.log`:

1. Tìm mọi yêu cầu đọc (`get`, `list`, `watch`) tới `secrets` bị từ chối vì không đủ quyền (mã `403`).
2. Ghi vào `/opt/course/347/denied.txt` mỗi user một dòng theo dạng `<số lần> <user>`, xếp theo số lần giảm dần.
@@setup
```bash
sudo mkdir -p /opt/course/347 && sudo chown "$USER" /opt/course/347
ev() {
printf '{"kind":"Event","apiVersion":"audit.k8s.io/v1","stage":"ResponseComplete","verb":"%s","user":{"username":"%s"},"objectRef":{"resource":"%s","namespace":"core-banking"},"responseStatus":{"code":%s}}\n' "$@"
}
{
ev list  system:serviceaccount:core-banking:metrics secrets 403
ev get   mallory secrets    403
ev list  mallory secrets    403
ev watch mallory secrets    403
ev list  system:serviceaccount:core-banking:metrics secrets 403
ev get   alice   secrets    200
ev list  bob     configmaps 403
ev delete bob    secrets    403
ev get   carol   secrets    404
} > /opt/course/347/audit.log
```
@@solution
Dùng `jq` lọc resource, mã 403 và ba verb đọc, rồi đếm bằng `sort | uniq -c`.

```bash
jq -r 'select(.objectRef.resource=="secrets"
    and .responseStatus.code==403
    and (.verb | IN("get","list","watch")))
  | .user.username' /opt/course/347/audit.log \
  | sort | uniq -c | sort -rn \
  | awk '{print $1, $2}' > /opt/course/347/denied.txt
cat /opt/course/347/denied.txt
```
@@check
```bash
cat /opt/course/347/denied.txt
# 3 mallory
# 2 system:serviceaccount:core-banking:metrics
```
@@traps
- `uniq -c` chỉ gộp các dòng liền nhau; bỏ `sort` phía trước thì cùng một user xuất hiện nhiều dòng với số đếm sai.
- Lọc mọi mã từ 400 trở lên sẽ tính cả `404`, là yêu cầu được phép nhưng đối tượng không tồn tại.
