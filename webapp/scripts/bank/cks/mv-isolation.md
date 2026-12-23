@@@ cks-mv-isolation-01
comp: mv-isolation
level: 1
minutes: 4
title: Chạy một Pod trong sandbox gVisor
context: namespace `untrusted-01`, node đã cài `runsc`
docs: Runtime Class | https://kubernetes.io/docs/concepts/containers/runtime-class/
docs: gVisor containerd Quick Start | https://gvisor.dev/docs/user_guide/containerd/quick_start/
refs: cks-study-guide
@@task
containerd trên các node đã được cấu hình sẵn runtime handler `runsc` (gVisor).

1. Tạo RuntimeClass `gvisor` dùng handler `runsc`.
2. Trong namespace `untrusted-01`, tạo Pod `sandbox-web` image `nginx:1.27-alpine` chạy bằng RuntimeClass này.
3. Ghi output của `dmesg` chạy bên trong Pod vào `/opt/course/21/dmesg.txt`.
@@setup
Cần cluster tập mà containerd trên node đã cài gVisor với handler `runsc` (ví dụ minikube bật addon `gvisor`, hoặc cài `runsc` theo trang gVisor). Nếu đã có RuntimeClass `gvisor` thì xoá trước.

```bash
kubectl create namespace untrusted-01
sudo mkdir -p /opt/course/21 && sudo chown "$USER" /opt/course/21
```
@@solution
RuntimeClass không có lệnh imperative nên viết YAML ngắn. `handler` nằm ở cấp cao nhất, không nằm trong `spec`.

```bash
cat <<EOF | kubectl apply -f -
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: gvisor
handler: runsc
EOF
kubectl -n untrusted-01 run sandbox-web --image=nginx:1.27-alpine \
  --overrides='{"spec":{"runtimeClassName":"gvisor"}}'
kubectl -n untrusted-01 wait --for=condition=Ready pod/sandbox-web --timeout=90s
kubectl -n untrusted-01 exec sandbox-web -- dmesg > /opt/course/21/dmesg.txt
```
@@check
```bash
kubectl get runtimeclass gvisor -o jsonpath='{.handler}'; echo                                      # runsc
kubectl -n untrusted-01 get pod sandbox-web -o jsonpath='{.spec.runtimeClassName}'; echo            # gvisor
grep -i gvisor /opt/course/21/dmesg.txt                                                             # có dòng Starting gVisor
```
@@traps
- `runtimeClassName` không sửa được trên Pod đang tồn tại; tạo Pod quên trường này thì phải xoá và tạo lại.
- Nhầm tên RuntimeClass với handler: Pod tham chiếu `gvisor` (tên), còn `runsc` là giá trị của `handler`.

@@@ cks-mv-isolation-02
comp: mv-isolation
level: 2
minutes: 6
title: Chuyển các workload không tin cậy sang sandbox
context: namespace `tenant-ml`, RuntimeClass `gvisor` đã có
docs: Runtime Class | https://kubernetes.io/docs/concepts/containers/runtime-class/
refs: cks-study-guide
@@task
Namespace `tenant-ml` chạy nhiều Deployment, trong đó những Deployment có label `trust=untrusted` thực thi mã do khách hàng gửi lên.

1. Cấu hình mọi Deployment có label `trust=untrusted` chạy bằng RuntimeClass `gvisor` (đã có sẵn).
2. Không thay đổi các Deployment còn lại.
3. Ghi tên các Deployment đã sửa, mỗi tên một dòng, vào `/opt/course/22/sandboxed.txt`.
@@setup
Cần node đã cài gVisor với handler `runsc`. Nếu RuntimeClass `gvisor` đã có từ bài trước thì lệnh `apply` không đổi gì.

```bash
cat <<EOF | kubectl apply -f -
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: gvisor
handler: runsc
EOF
kubectl create namespace tenant-ml
for d in scorer notebook dashboard; do
  kubectl -n tenant-ml create deployment $d --image=nginx:1.27-alpine
done
kubectl -n tenant-ml label deployment scorer notebook trust=untrusted
sudo mkdir -p /opt/course/22 && sudo chown "$USER" /opt/course/22
```
@@solution
Lọc Deployment theo label rồi patch template của từng cái; đổi template sẽ tự tạo rollout mới. Label nằm trên Deployment nên dùng `-l` với `deployment`.

```bash
kubectl -n tenant-ml get deployment -l trust=untrusted
kubectl -n tenant-ml get deployment -l trust=untrusted \
  -o jsonpath='{range .items[*]}{.metadata.name}{"\n"}{end}' > /opt/course/22/sandboxed.txt
for d in $(cat /opt/course/22/sandboxed.txt); do
  kubectl -n tenant-ml patch deployment $d \
    -p '{"spec":{"template":{"spec":{"runtimeClassName":"gvisor"}}}}'
  kubectl -n tenant-ml rollout status deployment/$d
done
```
@@check
```bash
kubectl -n tenant-ml get deployment -o custom-columns=NAME:.metadata.name,RC:.spec.template.spec.runtimeClassName
# notebook và scorer: gvisor; dashboard: <none>
kubectl -n tenant-ml get pods          # mọi Pod Running
sort /opt/course/22/sandboxed.txt      # notebook, scorer
```
@@traps
- Đặt `runtimeClassName` trong container hoặc ở `spec` của Deployment là sai chỗ; trường này thuộc `spec.template.spec`.
- Chỉ xoá hoặc sửa Pod do Deployment tạo ra thì ReplicaSet dựng lại Pod cũ không có sandbox.

@@@ cks-mv-isolation-03
comp: mv-isolation
level: 1
minutes: 3
title: Giới hạn tài nguyên cho namespace của một tenant
context: namespace `team-orchid`
docs: Resource Quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/
docs: Multi-tenancy | https://kubernetes.io/docs/concepts/security/multi-tenancy/
refs: ckabook-13
@@task
Cluster dùng chung cho nhiều đội. Để đội `orchid` không chiếm hết tài nguyên, hãy tạo ResourceQuota `orchid-quota` trong namespace `team-orchid` với các giới hạn:

- tổng `requests.cpu` 2, `requests.memory` 2Gi
- tổng `limits.cpu` 4, `limits.memory` 4Gi
- tối đa 10 Pod
- tối đa 10 Secret
@@setup
```bash
kubectl create namespace team-orchid
```
@@solution
`kubectl create quota` nhận đủ mọi giới hạn trong `--hard`, không cần viết YAML.

```bash
kubectl -n team-orchid create quota orchid-quota \
  --hard=requests.cpu=2,requests.memory=2Gi,limits.cpu=4,limits.memory=4Gi,pods=10,secrets=10
```
@@check
```bash
kubectl -n team-orchid describe quota orchid-quota   # đủ sáu dòng Hard đúng giá trị
kubectl -n team-orchid run t --image=nginx:1.27 --dry-run=server
# bị từ chối (failed quota) vì Pod không khai requests và limits
```
@@traps
- Khi quota giới hạn `requests` và `limits` CPU, memory, Pod không khai các giá trị này bị từ chối, trừ khi có LimitRange đặt mặc định.
- Viết `memory=2G` thay cho `2Gi` cho ra hạn mức khác (2 tỷ byte), không khớp yêu cầu.

@@@ cks-mv-isolation-04
comp: mv-isolation
level: 2
minutes: 8
title: Cô lập mạng giữa hai tenant
context: namespace `tenant-red` và `tenant-blue`, CNI có hỗ trợ NetworkPolicy
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
docs: Multi-tenancy | https://kubernetes.io/docs/concepts/security/multi-tenancy/
refs: ckabook-20
@@task
Hai tenant đang gọi qua lại nhau tự do. Tạo một NetworkPolicy tên `tenant-isolation` trong namespace `tenant-red` áp dụng cho mọi Pod, sao cho:

1. Ingress chỉ được nhận từ Pod trong chính `tenant-red`.
2. Egress chỉ được đi tới Pod trong `tenant-red`, và tới DNS của cluster (Pod có label `k8s-app=kube-dns` trong `kube-system`, cổng 53 UDP và TCP).

Không tạo policy trong `tenant-blue`.
@@setup
```bash
for ns in tenant-red tenant-blue; do
  kubectl create namespace $ns
  kubectl -n $ns run web --image=nginx:1.27 --port=80 --expose
  kubectl -n $ns run client --image=busybox:1.36 -- sleep 1d
done
```
@@solution
Một policy với cả `Ingress` và `Egress` trong `policyTypes`. `podSelector: {}` đứng một mình trong `from`/`to` nghĩa là mọi Pod trong cùng namespace.

```bash
cat <<EOF | kubectl apply -f -
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: tenant-isolation
  namespace: tenant-red
spec:
  podSelector: {}
  policyTypes: ["Ingress", "Egress"]
  ingress:
  - from:
    - podSelector: {}
  egress:
  - to:
    - podSelector: {}
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: kube-system
      podSelector:
        matchLabels:
          k8s-app: kube-dns
    ports:
    - protocol: UDP
      port: 53
    - protocol: TCP
      port: 53
EOF
```
@@check
```bash
kubectl -n tenant-red exec client -- wget -qO- -T 3 http://web.tenant-red     # trả trang nginx
kubectl -n tenant-blue exec client -- wget -qO- -T 3 http://web.tenant-red    # timeout
kubectl -n tenant-red exec client -- wget -qO- -T 3 http://web.tenant-blue    # timeout
kubectl -n tenant-blue exec client -- wget -qO- -T 3 http://web.tenant-blue   # trả trang nginx
```
@@traps
- Tách `namespaceSelector` và `podSelector` của DNS thành hai phần tử (thêm dấu `-`) biến AND thành OR, mở egress tới cả `kube-system`.
- Khai `Egress` mà quên rule DNS thì gọi Service bằng tên thất bại, dù rule giữa các Pod đã đúng.

@@@ cks-mv-isolation-05
comp: mv-isolation
level: 2
minutes: 7
title: Dành riêng một node cho tenant tài chính
context: cluster có ít nhất một worker node, namespace `finance`
docs: Taints and Tolerations | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
docs: Assigning Pods to Nodes | https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/
refs: ckabook-14
@@task
Node có label `practice/slot=a` phải được dành riêng cho tenant tài chính.

1. Gắn cho node đó label `tenant=finance` và taint `tenant=finance:NoSchedule`.
2. Sửa Deployment `ledger` trong namespace `finance` để mọi Pod của nó chỉ chạy trên node này.
3. Đảm bảo rollout hoàn tất. Pod của namespace khác không khai toleration thì không được xếp lên node này.
@@setup
Lệnh sau chọn worker đầu tiên làm node bài tập. Sau khi tập xong hãy gỡ taint và label.

```bash
NODE=$(kubectl get nodes -l '!node-role.kubernetes.io/control-plane' -o jsonpath='{.items[0].metadata.name}')
kubectl label node "$NODE" practice/slot=a
kubectl create namespace finance
kubectl -n finance create deployment ledger --image=nginx:1.27-alpine --replicas=2
```
@@solution
Taint chặn Pod khác, còn `nodeSelector` kéo Pod của tenant về node; cần cả hai. Toleration không tự ép Pod phải lên node đó.

```bash
kubectl get nodes -l practice/slot=a
kubectl label node -l practice/slot=a tenant=finance
kubectl taint node -l practice/slot=a tenant=finance:NoSchedule
kubectl -n finance edit deployment ledger
```

Thêm vào `spec.template.spec`:

```yaml
nodeSelector:
  tenant: finance
tolerations:
- key: tenant
  operator: Equal
  value: finance
  effect: NoSchedule
```

```bash
kubectl -n finance rollout status deployment/ledger
```
@@check
```bash
kubectl get node -l practice/slot=a -o jsonpath='{.items[0].spec.taints}'; echo   # có tenant=finance NoSchedule
kubectl -n finance get pods -o wide                                               # hai Pod Running trên node đó
kubectl get nodes -l tenant=finance                                               # đúng một node, là node practice/slot=a
```
@@traps
- Chỉ thêm toleration thì Pod của `ledger` vẫn có thể được xếp lên node khác, tenant không thật sự được cô lập.
- Chỉ thêm `nodeSelector` mà thiếu toleration thì Pod mới ở trạng thái Pending vì bị taint chặn, rollout treo.

@@@ cks-mv-isolation-06
comp: mv-isolation
level: 2
minutes: 6
title: Đưa quyền của một nhóm lập trình về đúng namespace
context: namespace `team-violet` và `team-amber`
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
docs: Multi-tenancy | https://kubernetes.io/docs/concepts/security/multi-tenancy/
refs: ckabook-06
@@task
Nhóm `violet-devs` chỉ phụ trách namespace `team-violet`, nhưng ClusterRoleBinding `violet-devs-edit` đang cho nhóm này quyền `edit` trên toàn cluster.

1. Gỡ quyền toàn cluster đó.
2. Trong `team-violet`, tạo RoleBinding `violet-devs-edit` cấp ClusterRole `edit` cho nhóm `violet-devs`.
3. Không sửa ClusterRole `edit`.
@@setup
```bash
kubectl create namespace team-violet
kubectl create namespace team-amber
kubectl create clusterrolebinding violet-devs-edit --clusterrole=edit --group=violet-devs
```
@@solution
`roleRef` và loại binding không đổi từ ClusterRoleBinding sang RoleBinding được, nên xoá cái cũ rồi tạo mới. RoleBinding tham chiếu ClusterRole chỉ cấp quyền trong namespace của nó.

```bash
kubectl delete clusterrolebinding violet-devs-edit
kubectl -n team-violet create rolebinding violet-devs-edit \
  --clusterrole=edit --group=violet-devs
```
@@check
```bash
kubectl auth can-i create deployments -n team-violet --as=mai --as-group=violet-devs   # yes
kubectl auth can-i create deployments -n team-amber --as=mai --as-group=violet-devs    # no
kubectl auth can-i get secrets -n team-amber --as=mai --as-group=violet-devs           # no
kubectl get clusterrolebinding violet-devs-edit                                        # NotFound
```
@@traps
- Tạo RoleBinding mà không xoá ClusterRoleBinding thì quyền toàn cluster vẫn còn, vì RBAC chỉ cộng quyền.
- Dùng `--user=violet-devs` thay cho `--group` cấp quyền cho một user trùng tên, thành viên của nhóm không được gì.

@@@ cks-mv-isolation-07
comp: mv-isolation
level: 3
minutes: 10
title: Deployment chạy trong sandbox không khởi động được
context: namespace `sandbox-lab`, node có gVisor, ssh sẵn
docs: Runtime Class | https://kubernetes.io/docs/concepts/containers/runtime-class/
docs: gVisor containerd Quick Start | https://gvisor.dev/docs/user_guide/containerd/quick_start/
refs: cks-study-guide
@@task
Deployment `renderer` trong namespace `sandbox-lab` phải chạy bằng RuntimeClass `sandboxed` (gVisor), nhưng không Pod nào lên được.

Hãy làm cho Deployment đạt 2/2 Pod Ready với các ràng buộc:

1. `renderer` vẫn dùng RuntimeClass tên `sandboxed`.
2. RuntimeClass vẫn giữ `scheduling.nodeSelector` là `sandbox.example.com/runtime: gvisor`.
3. Chỉ node thật sự cài gVisor được mang label đó.
@@setup
Cần một node đã cài gVisor, containerd khai handler `runsc`, và node đó chưa có label `sandbox.example.com/runtime`.

```bash
cat <<EOF | kubectl apply -f -
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: sandboxed
handler: gvisor
scheduling:
  nodeSelector:
    sandbox.example.com/runtime: gvisor
EOF
kubectl create namespace sandbox-lab
cat <<EOF | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: renderer
  namespace: sandbox-lab
spec:
  replicas: 2
  selector:
    matchLabels:
      app: renderer
  template:
    metadata:
      labels:
        app: renderer
    spec:
      runtimeClassName: sandboxed
      containers:
      - name: nginx
        image: nginx:1.27-alpine
EOF
```
@@solution
Bắt đầu từ sự kiện của Pod. Pod Pending với thông báo không node nào khớp node selector; selector này do RuntimeClass chèn vào.

```bash
kubectl -n sandbox-lab get pods
kubectl -n sandbox-lab describe pod -l app=renderer
kubectl get runtimeclass sandboxed -o yaml
kubectl get nodes --show-labels
```

Trên node có gVisor, xem containerd khai handler tên gì (ở đây là `runsc`), rồi gắn label cho đúng node đó. Thay `node-gvisor` bằng tên thật.

```bash
sudo grep -n 'runtimes' /etc/containerd/config.toml
kubectl label node node-gvisor sandbox.example.com/runtime=gvisor
```

Pod được xếp lịch nhưng kẹt ở ContainerCreating với `FailedCreatePodSandBox` vì không có handler `gvisor`. Trường `handler` là bất biến nên phải xoá và tạo lại RuntimeClass.

```bash
kubectl delete runtimeclass sandboxed
cat <<EOF | kubectl apply -f -
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: sandboxed
handler: runsc
scheduling:
  nodeSelector:
    sandbox.example.com/runtime: gvisor
EOF
kubectl -n sandbox-lab rollout restart deployment/renderer
kubectl -n sandbox-lab rollout status deployment/renderer
```
@@check
```bash
kubectl get runtimeclass sandboxed -o jsonpath='{.handler}'; echo      # runsc
kubectl -n sandbox-lab get deployment renderer                        # READY 2/2
kubectl get nodes -l sandbox.example.com/runtime=gvisor               # chỉ node cài gVisor
kubectl -n sandbox-lab exec deploy/renderer -- dmesg | grep -i gvisor # có dòng gVisor
```
@@traps
- Sửa `handler` bằng `kubectl edit` hay `apply` đè lên bị từ chối vì trường này bất biến; phải xoá rồi tạo lại.
- Gắn label cho mọi node để Pod hết Pending sẽ đẩy Pod lên node không có `runsc` và lỗi ở bước tạo sandbox.
- Bỏ `runtimeClassName` khỏi Deployment thì Pod chạy được nhưng mất sandbox, bài bị chấm sai.
