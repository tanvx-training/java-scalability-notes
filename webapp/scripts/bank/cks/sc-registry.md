@@@ cks-sc-registry-01
comp: sc-registry
level: 1
minutes: 4
title: Ghim image của Deployment theo digest đang chạy
context: namespace `billing-web`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: cks-study-guide
@@task
Deployment `invoice-ui` trong namespace `billing-web` dùng image theo tag, nên nội dung có thể bị thay đổi phía registry.

1. Sửa Deployment để tham chiếu image theo digest, đúng bằng digest mà Pod hiện tại đang chạy.
2. Ghi tham chiếu image mới (dạng `repository@sha256:...`) vào `/opt/course/31/image.txt`.
@@setup
```bash
kubectl create namespace billing-web
kubectl -n billing-web create deployment invoice-ui --image=nginx:1.27
kubectl -n billing-web rollout status deployment invoice-ui
sudo mkdir -p /opt/course/31 && sudo chown "$USER" /opt/course/31
```
@@solution
Digest thật của image đang chạy nằm ở `status.containerStatuses[].imageID` của Pod (runtime containerd ghi dạng `docker.io/library/nginx@sha256:...`).

```bash
kubectl -n billing-web get pod -l app=invoice-ui \
  -o jsonpath='{.items[0].status.containerStatuses[0].imageID}{"\n"}' > /opt/course/31/image.txt
cat /opt/course/31/image.txt
kubectl -n billing-web set image deployment/invoice-ui nginx="$(cat /opt/course/31/image.txt)"
kubectl -n billing-web rollout status deployment invoice-ui
```
@@check
```bash
kubectl -n billing-web get deployment invoice-ui \
  -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'   # có @sha256: và trùng image.txt
cat /opt/course/31/image.txt
kubectl -n billing-web get pods                                    # Pod Running
```
@@traps
- Trong `set image`, vế trái là tên container (`nginx`), không phải tên Deployment; sai tên thì lệnh báo không tìm thấy container.
- Chép digest từ nơi khác (ví dụ tag cùng tên tải sau này) có thể ra image khác với bản đang chạy.

@@@ cks-sc-registry-02
comp: sc-registry
level: 1
minutes: 4
title: Áp một chính sách admission có sẵn cho đúng một namespace
context: namespace `med-records`
docs: Validating Admission Policy | https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
refs: cks-study-guide
@@task
Cluster đã có ValidatingAdmissionPolicy `trusted-registry` (chỉ cho phép image từ `registry.k8s.io/` ở container thường) nhưng chính sách chưa có hiệu lực ở đâu cả.

Tạo ValidatingAdmissionPolicyBinding `trusted-registry-med` để chính sách **từ chối** các Pod vi phạm trong namespace `med-records`, và chỉ trong namespace đó. Không sửa policy.
@@setup
```bash
kubectl create namespace med-records
kubectl apply -f - <<'EOF'
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: trusted-registry
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: "object.spec.containers.all(c, c.image.startsWith('registry.k8s.io/'))"
    message: "image phải lấy từ registry.k8s.io/"
EOF
```
@@solution
Policy chỉ có hiệu lực khi có binding. Không có lệnh imperative cho binding nên viết YAML ngắn; giới hạn namespace bằng nhãn tự động `kubernetes.io/metadata.name`.

```bash
kubectl apply -f - <<'EOF'
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: trusted-registry-med
spec:
  policyName: trusted-registry
  validationActions: ["Deny"]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: med-records
EOF
```
@@check
Chờ vài giây sau khi tạo binding rồi thử bằng dry-run phía server (vẫn đi qua admission):

```bash
kubectl -n med-records run bad --image=nginx:1.27 --dry-run=server                    # bị từ chối
kubectl -n med-records run good --image=registry.k8s.io/pause:3.10 --dry-run=server   # được chấp nhận
kubectl -n default run other --image=nginx:1.27 --dry-run=server                      # được chấp nhận
```
@@traps
- Bỏ `matchResources` thì binding áp cho toàn cluster và chặn cả Pod ở những namespace không liên quan.
- `validationActions: ["Audit"]` hoặc `["Warn"]` không từ chối request; đề yêu cầu chặn thì phải là `Deny`.

@@@ cks-sc-registry-03
comp: sc-registry
level: 2
minutes: 7
title: Bắt buộc mọi image phải được tham chiếu bằng digest
context: namespace `treasury`
docs: Validating Admission Policy | https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: cks-study-guide
@@task
Namespace `treasury` chỉ được chạy image đã ghim bằng digest.

1. Tạo ValidatingAdmissionPolicy `require-digest` áp cho Pod khi tạo và cập nhật: mọi container và initContainer phải có image chứa `@sha256:`. Thông báo lỗi là `image phai dung digest`.
2. Tạo binding `require-digest-treasury` từ chối Pod vi phạm, chỉ trong namespace `treasury`.
@@setup
```bash
kubectl create namespace treasury
```
@@solution
Lấy khung YAML từ trang tài liệu Validating Admission Policy. `initContainers` là trường tuỳ chọn nên phải kiểm bằng `has()` trước khi duyệt.

```bash
kubectl apply -f - <<'EOF'
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: require-digest
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: >-
      object.spec.containers.all(c, c.image.contains('@sha256:')) &&
      (!has(object.spec.initContainers) ||
      object.spec.initContainers.all(c, c.image.contains('@sha256:')))
    message: "image phai dung digest"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: require-digest-treasury
spec:
  policyName: require-digest
  validationActions: ["Deny"]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: treasury
EOF
```
@@check
Digest giả dưới đây đủ 64 ký tự hex; dry-run không kéo image nên dùng để kiểm chính sách được.

```bash
D=sha256:$(printf '0%.0s' $(seq 64))
kubectl -n treasury run a --image=nginx:1.27 --dry-run=server            # bị từ chối: image phai dung digest
kubectl -n treasury run b --image="nginx@$D" --dry-run=server            # được chấp nhận
kubectl -n treasury run c --image="nginx@$D" --dry-run=server \
  --overrides='{"apiVersion":"v1","spec":{"initContainers":[{"name":"i","image":"busybox:1.36"}]}}'   # bị từ chối
```
@@traps
- Duyệt `object.spec.initContainers` mà không kiểm `has()` làm biểu thức lỗi với Pod không có initContainer, và `failurePolicy: Fail` từ chối cả Pod hợp lệ.
- Chỉ kiểm `containers` thì initContainer dùng tag vẫn lọt qua.

@@@ cks-sc-registry-04
comp: sc-registry
level: 2
minutes: 7
title: Xác minh chữ ký của manifest trước khi triển khai
context: thư mục `/opt/course/34`, máy có sẵn `cosign`
docs: Sigstore Documentation | https://docs.sigstore.dev/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trong `/opt/course/34/` có ba manifest `api.yaml`, `worker.yaml`, `report.yaml`, mỗi tệp kèm chữ ký dạng bundle cùng tên (ví dụ `api.yaml.bundle`). Khoá công khai của đội phát hành là `/opt/course/34/cosign.pub`.

1. Xác minh từng manifest bằng `cosign`.
2. Chỉ apply vào namespace `release-gate` những manifest có chữ ký hợp lệ.
3. Ghi tên các tệp manifest không xác minh được vào `/opt/course/34/rejected.txt`.
@@setup
```bash
kubectl create namespace release-gate
sudo mkdir -p /opt/course/34 && sudo chown "$USER" /opt/course/34
cd /opt/course/34
export COSIGN_PASSWORD=""
cosign generate-key-pair
for n in api worker report; do
  kubectl create deployment "$n" --image=nginx:1.27 --dry-run=client -o yaml > "$n.yaml"
  cosign sign-blob --yes --key cosign.key --bundle "$n.yaml.bundle" "$n.yaml"
done
sed -i.orig 's/nginx:1.27/nginx:1.27-alpine/' worker.yaml && rm worker.yaml.orig
rm cosign.key
```
@@solution
`cosign verify-blob` kiểm một tệp bất kỳ bằng khoá công khai và chữ ký; mã thoát khác 0 nghĩa là không đạt. Dùng vòng lặp để chỉ apply tệp đạt.

```bash
cd /opt/course/34
: > rejected.txt
for f in api.yaml worker.yaml report.yaml; do
  if cosign verify-blob --key cosign.pub --bundle "$f.bundle" "$f"; then
    kubectl -n release-gate apply -f "$f"
  else
    echo "$f" >> rejected.txt
  fi
done
```
@@check
```bash
cat /opt/course/34/rejected.txt           # worker.yaml
kubectl -n release-gate get deployments   # chỉ có api và report
```
@@traps
- Apply cả thư mục (`kubectl apply -f /opt/course/34/`) triển khai luôn tệp đã bị sửa.
- Chữ ký gắn với đúng nội dung tệp: chỉ cần mở ra sửa một ký tự rồi lưu lại là tệp hợp lệ cũng không xác minh được nữa.

@@@ cks-sc-registry-05
comp: sc-registry
level: 2
minutes: 8
title: Tìm workload dùng image ngoài danh sách được phép
context: namespace `retail-a` và `retail-b`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: cks-cheat-sheet
@@task
Quy định mới: chỉ được dùng image từ `registry.k8s.io` hoặc image chính thức của Docker Hub (`docker.io/library/...`, kể cả viết tắt như `redis:7`).

1. Rà mọi Deployment trong `retail-a` và `retail-b`, tính cả initContainer.
2. Ghi mỗi Deployment vi phạm vào `/opt/course/35/violations.txt`, mỗi dòng dạng `<namespace>/<deployment>`.
3. Scale các Deployment vi phạm về `0`, giữ nguyên các Deployment còn lại.
@@setup
```bash
kubectl create namespace retail-a
kubectl create namespace retail-b
kubectl -n retail-a create deployment cart --image=nginx:1.27
kubectl -n retail-a create deployment probe --image=curlimages/curl:8.10.1 -- sleep 86400
kubectl -n retail-b create deployment edge --image=public.ecr.aws/nginx/nginx:1.27
kubectl -n retail-b create deployment pause --image=registry.k8s.io/pause:3.10
kubectl -n retail-b create deployment stock --image=docker.io/library/redis:7
sudo mkdir -p /opt/course/35 && sudo chown "$USER" /opt/course/35
```
@@solution
In một bảng gồm namespace, tên Deployment và toàn bộ image (cả init) để xét bằng mắt hoặc lọc.

```bash
for ns in retail-a retail-b; do
  kubectl -n "$ns" get deployments -o jsonpath='{range .items[*]}{.metadata.namespace}/{.metadata.name}{"\t"}{.spec.template.spec.initContainers[*].image}{" "}{.spec.template.spec.containers[*].image}{"\n"}{end}'
done
```

Image không có hostname registry và không có dấu `/` là image chính thức của Docker Hub. `curlimages/curl` thuộc Docker Hub nhưng không nằm trong `library`, còn `public.ecr.aws/...` là registry khác.

```bash
printf '%s\n' retail-a/probe retail-b/edge > /opt/course/35/violations.txt
kubectl -n retail-a scale deployment probe --replicas=0
kubectl -n retail-b scale deployment edge --replicas=0
```
@@check
```bash
cat /opt/course/35/violations.txt       # retail-a/probe và retail-b/edge
kubectl -n retail-a get deployments     # probe 0/0, cart 1/1
kubectl -n retail-b get deployments     # edge 0/0, pause 1/1, stock 1/1
```
@@traps
- `curlimages/curl` không ghi registry nên trông giống image chính thức, nhưng phần trước dấu `/` là tài khoản người dùng, không phải `library`.
- Kết luận theo tên `nginx` sẽ cho `public.ecr.aws/nginx/nginx` lọt, trong khi registry của nó không được phép.

@@@ cks-sc-registry-06
comp: sc-registry
level: 2
minutes: 8
title: Chính sách registry lấy danh sách được phép từ ConfigMap
context: namespace `gov-portal`
docs: Validating Admission Policy | https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
refs: cks-study-guide
@@task
Đội nền tảng muốn đổi danh sách registry được phép mà không phải sửa chính sách. ConfigMap `allowed-registries` trong `gov-portal` có khoá `prefixes` chứa các tiền tố cách nhau bằng dấu phẩy.

1. Tạo ValidatingAdmissionPolicy `registry-from-config` nhận tham số là ConfigMap: image của mọi container trong Pod phải bắt đầu bằng một trong các tiền tố đó.
2. Tạo binding `registry-from-config-gov` dùng ConfigMap trên, từ chối Pod vi phạm chỉ trong `gov-portal`. Nếu không tìm thấy ConfigMap thì cũng phải từ chối.
@@setup
```bash
kubectl create namespace gov-portal
kubectl -n gov-portal create configmap allowed-registries \
  --from-literal=prefixes=registry.k8s.io/,public.ecr.aws/nginx/
```
@@solution
Policy khai `paramKind`, binding chỉ ra đối tượng tham số bằng `paramRef`; trong CEL đối tượng đó là `params`. Trường `parameterNotFoundAction: Deny` đáp ứng yêu cầu cuối.

```bash
kubectl apply -f - <<'EOF'
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: registry-from-config
spec:
  failurePolicy: Fail
  paramKind:
    apiVersion: v1
    kind: ConfigMap
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: >-
      object.spec.containers.all(c,
      params.data.prefixes.split(',').exists(p, c.image.startsWith(p)))
    message: "image khong thuoc registry duoc phep"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: registry-from-config-gov
spec:
  policyName: registry-from-config
  validationActions: ["Deny"]
  paramRef:
    name: allowed-registries
    namespace: gov-portal
    parameterNotFoundAction: Deny
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: gov-portal
EOF
```
@@check
```bash
kubectl -n gov-portal run a --image=nginx:1.27 --dry-run=server                         # bị từ chối
kubectl -n gov-portal run b --image=registry.k8s.io/pause:3.10 --dry-run=server         # được chấp nhận
kubectl -n gov-portal run c --image=public.ecr.aws/nginx/nginx:1.27 --dry-run=server    # được chấp nhận
```
@@traps
- `paramRef` thiếu `parameterNotFoundAction` bị API server từ chối; giá trị `Allow` sẽ cho Pod đi qua khi ConfigMap bị xoá.
- Giá trị trong ConfigMap là một chuỗi, không phải danh sách: phải `split(',')`, và không để dấu cách sau dấu phẩy.

@@@ cks-sc-registry-07
comp: sc-registry
level: 3
minutes: 12
title: Hoàn thiện cấu hình ImagePolicyWebhook trên API server
context: node control plane của cluster kubeadm, có quyền `sudo`
docs: Admission Controllers | https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trên control plane, thư mục `/etc/kubernetes/policywebhook/` chứa cấu hình dở dang cho ImagePolicyWebhook: `admission_config.yaml` và `kubeconf` (đã đúng, trỏ tới dịch vụ quét image).

1. Sửa `admission_config.yaml`: dùng tệp `/etc/kubernetes/policywebhook/kubeconf`, và khi webhook không liên lạc được thì **từ chối** Pod.
2. Bật admission plugin `ImagePolicyWebhook` trên kube-apiserver, giữ nguyên các plugin đang bật.
3. Bảo đảm kube-apiserver chạy lại bình thường. Dịch vụ quét hiện chưa hoạt động, nên tạo Pod mới phải bị từ chối.
@@setup
Chạy trên control plane của cluster kubeadm dùng để tập. Sau khi làm xong bài, hãy khôi phục manifest cũ, nếu không cluster sẽ không tạo được Pod mới.

```bash
sudo mkdir -p /etc/kubernetes/policywebhook
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.orig
sudo tee /etc/kubernetes/policywebhook/admission_config.yaml >/dev/null <<'EOF'
apiVersion: apiserver.config.k8s.io/v1
kind: AdmissionConfiguration
plugins:
- name: ImagePolicyWebhook
  configuration:
    imagePolicy:
      kubeConfigFile: /changeme
      allowTTL: 50
      denyTTL: 50
      retryBackoff: 500
      defaultAllow: true
EOF
sudo tee /etc/kubernetes/policywebhook/kubeconf >/dev/null <<'EOF'
apiVersion: v1
kind: Config
clusters:
- name: scanner
  cluster:
    certificate-authority: /etc/kubernetes/pki/ca.crt
    server: https://image-scanner.invalid:8443/image_policy
users:
- name: apiserver
  user: {}
contexts:
- name: scanner
  context:
    cluster: scanner
    user: apiserver
current-context: scanner
EOF
```
@@solution
Sửa tệp cấu hình trước: hai dòng cần đổi là `kubeConfigFile` và `defaultAllow`.

```bash
sudo sed -i 's#kubeConfigFile: .*#kubeConfigFile: /etc/kubernetes/policywebhook/kubeconf#; s#defaultAllow: true#defaultAllow: false#' \
  /etc/kubernetes/policywebhook/admission_config.yaml
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo vi /etc/kubernetes/manifests/kube-apiserver.yaml
```

Bản sao lưu phải nằm ngoài thư mục `manifests`. Trong manifest, thêm `ImagePolicyWebhook` vào dòng `--enable-admission-plugins` đã có (ví dụ `NodeRestriction,ImagePolicyWebhook`) và thêm cờ:

```text
- --admission-control-config-file=/etc/kubernetes/policywebhook/admission_config.yaml
```

API server chạy trong container nên phải mount thư mục cấu hình. Thêm phần tử sau vào `volumeMounts` của container:

```yaml
- name: policywebhook
  mountPath: /etc/kubernetes/policywebhook
  readOnly: true
```

và phần tử sau vào `volumes` của Pod:

```yaml
- name: policywebhook
  hostPath:
    path: /etc/kubernetes/policywebhook
    type: Directory
```

Lưu lại, kubelet tự tạo lại static Pod. Theo dõi tới khi container ổn định; nếu không lên, đọc log trong `/var/log/pods/`.

```bash
sudo crictl ps -a --name kube-apiserver
kubectl get nodes
```
@@check
```bash
kubectl get nodes                                    # API server trả lời
kubectl -n default run scan-test --image=nginx:1.27  # bị Forbidden, lỗi gọi tới image-scanner.invalid
sudo grep -E 'ImagePolicyWebhook|admission-control-config-file' /etc/kubernetes/manifests/kube-apiserver.yaml
```
@@traps
- Thêm cờ mà quên `volumeMounts`/`volumes` thì API server không đọc được tệp cấu hình và không khởi động.
- Ghi đè dòng `--enable-admission-plugins` chỉ còn `ImagePolicyWebhook` làm mất `NodeRestriction`.
- Để `defaultAllow: true` thì webhook chết là mọi image đều được chạy.

@@@ cks-sc-registry-08
comp: sc-registry
level: 3
minutes: 10
title: Chính sách registry đang có vẫn cho lọt image lạ
context: namespace `insurance`
docs: Validating Admission Policy | https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: cks-study-guide
@@task
ValidatingAdmissionPolicy `only-k8s-registry` và binding của nó phải bảo đảm Pod trong `insurance` chỉ dùng image từ registry `registry.k8s.io`. Kiểm thử cho thấy vẫn có thể tạo Pod dùng image từ host `registry.k8s.io.mirror.example`, hoặc nhét image khác vào initContainer.

1. Sửa policy để chặn cả hai đường lách. Pod hợp lệ, có hoặc không có initContainer, vẫn phải tạo được.
2. Không đổi tên policy và không xoá binding.
@@setup
```bash
kubectl create namespace insurance
kubectl apply -f - <<'EOF'
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: only-k8s-registry
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: "object.spec.containers.all(c, c.image.startsWith('registry.k8s.io'))"
    message: "chi cho phep registry.k8s.io"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: only-k8s-registry-insurance
spec:
  policyName: only-k8s-registry
  validationActions: ["Deny"]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: insurance
EOF
```
@@solution
Đọc biểu thức hiện tại: tiền tố thiếu dấu `/` nên khớp cả host dài hơn, và chỉ duyệt `containers`. Sửa trực tiếp policy.

```bash
kubectl get validatingadmissionpolicy only-k8s-registry -o yaml
kubectl edit validatingadmissionpolicy only-k8s-registry
```

Thay phần `validations` bằng:

```yaml
validations:
- expression: "object.spec.containers.all(c, c.image.startsWith('registry.k8s.io/'))"
  message: "chi cho phep registry.k8s.io"
- expression: >-
    !has(object.spec.initContainers) ||
    object.spec.initContainers.all(c, c.image.startsWith('registry.k8s.io/'))
  message: "initContainer chi cho phep registry.k8s.io"
```
@@check
Chờ vài giây để policy mới có hiệu lực.

```bash
OK=registry.k8s.io/pause:3.10
kubectl -n insurance run a --image=$OK --dry-run=server                                       # được chấp nhận
kubectl -n insurance run b --image=registry.k8s.io.mirror.example/pause:3.10 --dry-run=server # bị từ chối
kubectl -n insurance run c --image=$OK --dry-run=server \
  --overrides='{"apiVersion":"v1","spec":{"initContainers":[{"name":"i","image":"busybox:1.36"}]}}'             # bị từ chối
```
@@traps
- `startsWith('registry.k8s.io')` không có dấu `/` cuối sẽ khớp mọi hostname bắt đầu bằng chuỗi đó, kể cả domain của kẻ tấn công.
- Viết `object.spec.initContainers.all(...)` không kèm `has()` khiến Pod không có initContainer bị từ chối vì biểu thức lỗi.
