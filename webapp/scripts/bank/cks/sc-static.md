@@@ cks-sc-static-01
comp: sc-static
level: 1
minutes: 4
title: Soát Dockerfile và sửa đúng hai chỉ thị kém an toàn
context: máy làm bài, tệp `/opt/course/301/Dockerfile`
docs: Dockerfile best practices | https://docs.docker.com/build/building/best-practices/
refs: cks-study-guide
@@task
Tệp `/opt/course/301/Dockerfile` đóng gói một script báo cáo. Kiểm tra tĩnh tệp này (không cần build) và sửa đúng **hai** chỉ thị đang vi phạm thực hành bảo mật:

- Image nền phải được ghim vào tag `3.20` của `alpine`.
- Tiến trình của container khi chạy không được dùng quyền root; dùng UID `10001`.

Chỉ sửa giá trị của chỉ thị có sẵn, không thêm, không xoá dòng nào.
@@setup
```bash
sudo mkdir -p /opt/course/301 && sudo chown "$USER" /opt/course/301
cat > /opt/course/301/Dockerfile <<'EOF'
FROM alpine:latest
RUN apk add --no-cache curl
COPY --chmod=0755 report.sh /usr/local/bin/report.sh
USER root
ENTRYPOINT ["/usr/local/bin/report.sh"]
EOF
```
@@solution
Đọc từ trên xuống: `FROM` dùng `latest` nên mỗi lần build có thể ra một image khác; `USER root` là chỉ thị `USER` cuối cùng nên container chạy bằng root. `RUN` vẫn chạy bằng root lúc build vì đứng trước `USER`, không cần đụng tới.

```bash
cd /opt/course/301
sed -i 's/^FROM alpine:latest$/FROM alpine:3.20/; s/^USER root$/USER 10001/' Dockerfile
cat Dockerfile
```
@@check
```bash
grep -nE '^(FROM|USER)' /opt/course/301/Dockerfile   # FROM alpine:3.20 và USER 10001
wc -l < /opt/course/301/Dockerfile                   # 5, không thêm bớt dòng
```
@@traps
- Thêm một dòng `USER 10001` mới thay vì sửa dòng `USER root` là làm sai yêu cầu "không thêm dòng", dù container vẫn chạy bằng UID đó.
- Đặt `USER 10001` lên trước `RUN apk add` sẽ làm build hỏng vì user thường không cài được gói.

@@@ cks-sc-static-02
comp: sc-static
level: 2
minutes: 5
title: Sửa hai trường nguy hiểm trong manifest Deployment trước khi triển khai
context: namespace `audit-pay`, tệp `/opt/course/302/deploy.yaml`
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: cks-study-guide, ckadbook-20
@@task
Manifest `/opt/course/302/deploy.yaml` mô tả Deployment `ledger-sync` trong namespace `audit-pay`, chưa được apply. Phân tích tĩnh manifest, tìm đúng **hai** trường cấp cho container nhiều quyền hơn cần thiết về đặc quyền và danh tính người dùng, rồi sửa:

- Container không được chạy ở chế độ privileged.
- Container không được chạy bằng UID `0`; dùng UID `10001`.

Chỉ sửa giá trị, không thêm hay xoá trường. Sau đó apply manifest.
@@setup
```bash
kubectl create namespace audit-pay
sudo mkdir -p /opt/course/302 && sudo chown "$USER" /opt/course/302
cat > /opt/course/302/deploy.yaml <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ledger-sync
  namespace: audit-pay
spec:
  replicas: 1
  selector:
    matchLabels:
      app: ledger-sync
  template:
    metadata:
      labels:
        app: ledger-sync
    spec:
      securityContext:
        runAsUser: 10001
      containers:
      - name: sync
        image: busybox:1.36
        command: ["sleep", "1d"]
        securityContext:
          privileged: true
          runAsUser: 0
          allowPrivilegeEscalation: true
EOF
```
@@solution
Đọc cả `securityContext` cấp Pod lẫn cấp container: giá trị ở container ghi đè giá trị ở Pod, nên `runAsUser: 10001` phía trên không có tác dụng với container này. Hai trường cần sửa là `privileged` và `runAsUser` của container.

```bash
cd /opt/course/302
sed -i 's/privileged: true/privileged: false/; s/runAsUser: 0$/runAsUser: 10001/' deploy.yaml
grep -nE 'privileged|runAsUser' deploy.yaml
kubectl apply -f deploy.yaml
```
@@check
```bash
kubectl -n audit-pay rollout status deploy/ledger-sync            # successfully rolled out
kubectl -n audit-pay exec deploy/ledger-sync -- id -u             # 10001
kubectl -n audit-pay get deploy ledger-sync \
  -o jsonpath='{.spec.template.spec.containers[0].securityContext.privileged}'   # false
```
@@traps
- Chỉ nhìn `securityContext` cấp Pod thấy `runAsUser: 10001` rồi bỏ qua: container khai `runAsUser: 0` ghi đè và vẫn chạy bằng root.
- `allowPrivilegeEscalation: true` cũng đáng chú ý, nhưng đề chỉ hỏi đặc quyền và UID; sửa thêm trường ngoài yêu cầu có thể bị tính sai.

@@@ cks-sc-static-03
comp: sc-static
level: 2
minutes: 8
title: Dùng kubesec chấm một Pod và sửa cho đạt ngưỡng điểm
context: namespace `scan-kb`, tệp `/opt/course/303/pod.yaml`, máy có sẵn `kubesec`
docs: Kubesec | https://kubesec.io/
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: cks-study-guide, cks-cheat-sheet
@@task
Manifest `/opt/course/303/pod.yaml` mô tả Pod `batch-worker` trong namespace `scan-kb`.

1. Chạy `kubesec` trên manifest ban đầu và ghi toàn bộ kết quả vào `/opt/course/303/before.json`.
2. Sửa manifest (giữ nguyên tên, image, command) sao cho `kubesec` không còn mục `critical` nào và điểm `score` ít nhất là `5`.
3. Ghi kết quả quét lần sau vào `/opt/course/303/after.json`, rồi apply manifest; Pod phải ở trạng thái `Running`.
@@setup
```bash
kubectl create namespace scan-kb
sudo mkdir -p /opt/course/303 && sudo chown "$USER" /opt/course/303
cat > /opt/course/303/pod.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: batch-worker
  namespace: scan-kb
spec:
  hostPID: true
  containers:
  - name: worker
    image: busybox:1.36
    command: ["sleep", "1d"]
    securityContext:
      privileged: true
EOF
```
@@solution
Quét trước để có tệp `before.json` và biết chính xác mục nào bị trừ điểm (`scoring.critical`), mục nào được cộng thêm (`scoring.advise`).

```bash
cd /opt/course/303
kubesec scan pod.yaml > before.json
cat before.json
```

Bỏ `hostPID` và `privileged`, sau đó thêm các mục gợi ý rẻ nhất: chạy non-root với UID cao, root filesystem chỉ đọc, bỏ mọi capability, khai requests và limits.

```bash
cat > pod.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: batch-worker
  namespace: scan-kb
spec:
  containers:
  - name: worker
    image: busybox:1.36
    command: ["sleep", "1d"]
    securityContext:
      runAsNonRoot: true
      runAsUser: 10001
      readOnlyRootFilesystem: true
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
    resources:
      requests:
        cpu: 50m
        memory: 32Mi
      limits:
        cpu: 100m
        memory: 64Mi
EOF
kubesec scan pod.yaml > after.json
kubectl apply -f pod.yaml
```
@@check
```bash
jq '.[0].score' /opt/course/303/after.json                              # >= 5
jq '.[0].scoring.critical // [] | length' /opt/course/303/after.json     # 0
kubectl -n scan-kb get pod batch-worker                      # Running 1/1
```
@@traps
- Sửa manifest trước khi quét lần đầu thì `before.json` không còn phản ánh trạng thái ban đầu và mất điểm ý 1.
- Chỉ thêm các mục được cộng điểm mà giữ `privileged: true` hay `hostPID: true` thì điểm vẫn âm, vì mỗi mục critical bị trừ rất nặng.
- `runAsNonRoot: true` với image `busybox` mà không đặt `runAsUser` khiến kubelet từ chối tạo container (`CreateContainerConfigError`).

@@@ cks-sc-static-04
comp: sc-static
level: 2
minutes: 8
title: Làm sạch mọi cảnh báo của kube-linter cho một Deployment
context: namespace `lint-ops`, tệp `/opt/course/304/app.yaml`, máy có sẵn `kube-linter`
docs: KubeLinter | https://docs.kubelinter.io/
docs: Configure a Security Context | https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
refs: cks-study-guide, cks-cheat-sheet
@@task
Đội vận hành yêu cầu manifest `/opt/course/304/app.yaml` (Deployment `queue-poller`, namespace `lint-ops`) phải qua được `kube-linter` với bộ kiểm mặc định.

1. Ghi báo cáo lint của manifest ban đầu vào `/opt/course/304/report.txt`.
2. Sửa manifest cho tới khi `kube-linter lint` không còn lỗi. Giữ 1 replica; nếu cần tag cụ thể cho image, dùng `busybox:1.36`; nếu cần UID, dùng `10001`.
3. Apply manifest và bảo đảm Deployment chạy được. Không tắt hay loại trừ bất kỳ kiểm nào.
@@setup
```bash
kubectl create namespace lint-ops
sudo mkdir -p /opt/course/304 && sudo chown "$USER" /opt/course/304
cat > /opt/course/304/app.yaml <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: queue-poller
  namespace: lint-ops
spec:
  replicas: 1
  selector:
    matchLabels:
      app: queue-poller
  template:
    metadata:
      labels:
        app: queue-poller
    spec:
      containers:
      - name: poller
        image: busybox:latest
        command: ["sleep", "1d"]
EOF
```
@@solution
Chạy lint một lần, lưu lại, rồi đọc tên kiểm ở cuối mỗi dòng lỗi (`check: ...`) và phần `remediation`. Lệnh thoát với mã khác 0 khi còn lỗi, điều này là bình thường.

```bash
cd /opt/course/304
kube-linter lint app.yaml > report.txt 2>&1
cat report.txt
```

Các lỗi thường gặp với manifest này là tag `latest`, chạy bằng root, root filesystem ghi được, thiếu requests/limits và còn capability `NET_RAW`. Sửa phần `containers` như sau (dùng `vim app.yaml`):

```yaml
      containers:
      - name: poller
        image: busybox:1.36
        command: ["sleep", "1d"]
        securityContext:
          runAsNonRoot: true
          runAsUser: 10001
          readOnlyRootFilesystem: true
          allowPrivilegeEscalation: false
          capabilities:
            drop: ["ALL"]
        resources:
          requests:
            cpu: 50m
            memory: 32Mi
          limits:
            cpu: 100m
            memory: 64Mi
```

```bash
kube-linter lint app.yaml
kubectl apply -f app.yaml
```

Nếu bản `kube-linter` trên máy báo thêm kiểm khác, làm theo dòng `remediation` của nó rồi lint lại.
@@check
```bash
kube-linter lint /opt/course/304/app.yaml                 # No lint errors found!
test -s /opt/course/304/report.txt && echo co-bao-cao     # co-bao-cao
kubectl -n lint-ops rollout status deploy/queue-poller    # successfully rolled out
```
@@traps
- `kube-linter` thoát mã 1 khi có lỗi; nối `&&` sau lệnh lint đầu tiên sẽ làm các lệnh phía sau không chạy.
- Đặt `capabilities` hay `readOnlyRootFilesystem` ở `securityContext` cấp Pod bị API từ chối: hai trường này chỉ có ở cấp container.

@@@ cks-sc-static-05
comp: sc-static
level: 2
minutes: 7
title: Xử lý các lỗi mức cao mà trivy config báo trên một Dockerfile
context: máy làm bài, thư mục `/opt/course/305`, có sẵn `trivy`
docs: Trivy | https://trivy.dev/
docs: Dockerfile best practices | https://docs.docker.com/build/building/best-practices/
refs: cks-study-guide, cks-cheat-sheet
@@task
Dùng `trivy` quét cấu hình (không quét image) tệp `/opt/course/305/Dockerfile`.

1. Ghi kết quả quét ban đầu, chỉ gồm mức `HIGH` và `CRITICAL`, vào `/opt/course/305/scan.txt`.
2. Sửa Dockerfile cho tới khi không còn phát hiện nào ở hai mức đó. Image nền giữ nguyên, gói `curl` vẫn phải được cài, container chạy bằng UID `10001`.
@@setup
```bash
sudo mkdir -p /opt/course/305 && sudo chown "$USER" /opt/course/305
cat > /opt/course/305/Dockerfile <<'EOF'
FROM debian:12-slim
RUN apt-get update
RUN apt-get install -y curl
CMD ["curl", "--version"]
EOF
```
@@solution
`trivy config` phân tích tĩnh tệp cấu hình, không cần build image. Lọc mức độ bằng `--severity`.

```bash
cd /opt/course/305
trivy config --severity HIGH,CRITICAL Dockerfile > scan.txt
cat scan.txt
```

Báo cáo chỉ ra ba vấn đề: không có `USER` khác root, `apt-get update` đứng riêng một lớp, và `apt-get install` thiếu `--no-install-recommends`. Gộp hai `RUN` làm một và thêm `USER` trước `CMD`.

```bash
cat > Dockerfile <<'EOF'
FROM debian:12-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
USER 10001
CMD ["curl", "--version"]
EOF
trivy config --severity HIGH,CRITICAL Dockerfile
```
@@check
```bash
trivy config --severity HIGH,CRITICAL --exit-code 1 /opt/course/305/Dockerfile; echo $?   # 0
grep -E '^USER' /opt/course/305/Dockerfile                                                # USER 10001
test -s /opt/course/305/scan.txt && echo co-bao-cao                                       # co-bao-cao
```
@@traps
- Dùng `trivy image` hay `trivy fs` mặc định sẽ quét lỗ hổng gói, không kiểm chỉ thị Dockerfile; lệnh đúng cho phân tích cấu hình là `trivy config`.
- `--no-install-recommends` bỏ luôn `ca-certificates`: không cài kèm thì `curl` gọi HTTPS sẽ lỗi chứng chỉ.

@@@ cks-sc-static-06
comp: sc-static
level: 3
minutes: 10
title: Quét image đang chạy và dừng workload dùng image có lỗ hổng nghiêm trọng
context: namespace `shop-scan`, máy có sẵn `trivy`
docs: Trivy | https://trivy.dev/
docs: List All Container Images | https://kubernetes.io/docs/tasks/access-application-cluster/list-all-running-container-images/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trong namespace `shop-scan` đang chạy nhiều Deployment, một số dùng image rất cũ.

1. Quét mọi image mà các Deployment trong namespace đang dùng.
2. Ghi tên các image có ít nhất một lỗ hổng mức `CRITICAL` vào `/opt/course/306/vulnerable.txt`, mỗi dòng một image, đúng như ghi trong manifest.
3. Scale về `0` những Deployment dùng các image đó. Không đụng tới Deployment còn lại.
@@setup
```bash
kubectl create namespace shop-scan
kubectl -n shop-scan create deployment catalog --image=nginx:1.16
kubectl -n shop-scan create deployment checkout --image=registry.k8s.io/pause:3.10
kubectl -n shop-scan create deployment banner --image=httpd:2.4.39
sudo mkdir -p /opt/course/306 && sudo chown "$USER" /opt/course/306
```
@@solution
Lấy danh sách Deployment kèm image trước, để sau khi quét biết ngay phải scale cái nào.

```bash
kubectl -n shop-scan get deploy \
  -o custom-columns='NAME:.metadata.name,IMAGE:.spec.template.spec.containers[*].image'
```

Quét từng image, chỉ lọc `CRITICAL`. `--exit-code 1` làm `trivy` trả mã 1 khi có phát hiện, nên vòng lặp tự ghi tệp kết quả.

```bash
: > /opt/course/306/vulnerable.txt
for img in $(kubectl -n shop-scan get deploy \
    -o jsonpath='{.items[*].spec.template.spec.containers[*].image}'); do
  trivy image --severity CRITICAL --exit-code 1 --quiet "$img" >/dev/null
  [ $? -eq 1 ] && echo "$img" >> /opt/course/306/vulnerable.txt
done
cat /opt/course/306/vulnerable.txt
```

Mã 1 cũng xuất hiện khi `trivy` lỗi (không tải được image hay cơ sở dữ liệu), nên đối chiếu lại một image bằng cách chạy không giấu output. Sau đó scale hai Deployment dùng image bị ghi tên.

```bash
trivy image --severity CRITICAL nginx:1.16
kubectl -n shop-scan scale deploy catalog banner --replicas=0
```
@@check
```bash
sort /opt/course/306/vulnerable.txt      # httpd:2.4.39 và nginx:1.16
kubectl -n shop-scan get deploy          # catalog 0/0, banner 0/0, checkout 1/1
```
@@traps
- Xoá Deployment thay vì scale về 0 làm mất workload mà đề yêu cầu giữ lại, không còn gì để chấm.
- Quên `--severity CRITICAL` thì image nào có lỗ hổng mức thấp cũng bị tính, dẫn tới dừng nhầm workload.

@@@ cks-sc-static-07
comp: sc-static
level: 3
minutes: 10
title: Rà soát tĩnh một bộ Dockerfile và manifest để tìm tệp vi phạm
context: namespace `review-hr`, thư mục `/opt/course/307`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
docs: Dockerfile best practices | https://docs.docker.com/build/building/best-practices/
refs: cks-study-guide
@@task
Thư mục `/opt/course/307` chứa hai Dockerfile và ba manifest. Không dùng công cụ quét, hãy rà soát thủ công. Một tệp bị coi là vi phạm nếu có ít nhất một trong hai điều:

- thông tin đăng nhập (mật khẩu, token) viết thẳng trong tệp;
- có container (kể cả init container) chạy privileged.

1. Ghi tên các tệp vi phạm (chỉ tên tệp, mỗi dòng một tên) vào `/opt/course/307/bad-files.txt`.
2. Sửa `payroll.yaml`: đưa mật khẩu vào Secret `payroll-db` (khoá `password`, giữ nguyên giá trị) trong namespace `review-hr`, cho biến `DB_PASSWORD` đọc từ Secret đó, rồi apply tệp.
@@setup
```bash
kubectl create namespace review-hr
sudo mkdir -p /opt/course/307 && sudo chown "$USER" /opt/course/307
cd /opt/course/307
cat > api.Dockerfile <<'EOF'
FROM alpine:3.20
ENV API_TOKEN=tk-93hd72ks
USER 10001
CMD ["sleep", "1d"]
EOF
cat > web.Dockerfile <<'EOF'
FROM alpine:3.20
ENV TOKEN_FILE=/run/secrets/token
USER 10001
CMD ["sleep", "1d"]
EOF
cat > payroll.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: payroll
  namespace: review-hr
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sleep", "1d"]
    env:
    - name: DB_PASSWORD
      value: "S3cr3t-hr"
EOF
cat > mailer.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: mailer
  namespace: review-hr
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sleep", "1d"]
    env:
    - name: SMTP_PASSWORD
      valueFrom:
        secretKeyRef:
          name: smtp
          key: password
EOF
cat > indexer.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: indexer
  namespace: review-hr
spec:
  initContainers:
  - name: tune
    image: busybox:1.36
    command: ["true"]
    securityContext:
      privileged: true
  containers:
  - name: app
    image: busybox:1.36
    command: ["sleep", "1d"]
    securityContext:
      privileged: false
EOF
```
@@solution
`grep` nhanh các từ khoá, rồi mở từng tệp để phân biệt giá trị thật với tham chiếu (đường dẫn tệp token, `secretKeyRef`).

```bash
cd /opt/course/307
grep -niE 'password|token|secret|privileged' *
```

`api.Dockerfile` và `payroll.yaml` ghi thẳng giá trị; `indexer.yaml` có init container privileged.

```bash
printf '%s\n' api.Dockerfile payroll.yaml indexer.yaml > bad-files.txt
kubectl -n review-hr create secret generic payroll-db --from-literal=password='S3cr3t-hr'
vim payroll.yaml
```

Thay mục `env` của container thành:

```yaml
    env:
    - name: DB_PASSWORD
      valueFrom:
        secretKeyRef:
          name: payroll-db
          key: password
```

```bash
kubectl apply -f payroll.yaml
```
@@check
```bash
sort /opt/course/307/bad-files.txt                       # api.Dockerfile, indexer.yaml, payroll.yaml
grep -c 'S3cr3t-hr' /opt/course/307/payroll.yaml         # 0
kubectl -n review-hr exec payroll -- printenv DB_PASSWORD   # S3cr3t-hr
```
@@traps
- Chỉ xem `containers` sẽ bỏ sót `indexer.yaml`: init container privileged vẫn có toàn quyền trên node trong lúc chạy.
- `web.Dockerfile` và `mailer.yaml` có chữ token, password nhưng chỉ là đường dẫn và tham chiếu Secret; ghi nhầm chúng vào danh sách sẽ mất điểm.

@@@ cks-sc-static-08
comp: sc-static
level: 1
minutes: 4
title: Chạy kube-linter với đúng hai kiểm và ghi lại đối tượng vi phạm
context: máy làm bài, thư mục `/opt/course/308/manifests`, có sẵn `kube-linter`
docs: KubeLinter | https://docs.kubelinter.io/
refs: cks-study-guide, cks-cheat-sheet
@@task
Thư mục `/opt/course/308/manifests` chứa manifest của ba Deployment.

1. Chạy `kube-linter` trên cả thư mục nhưng **chỉ** bật hai kiểm `privileged-container` và `run-as-non-root`; ghi báo cáo vào `/opt/course/308/report.txt`.
2. Ghi tên các Deployment vi phạm ít nhất một trong hai kiểm vào `/opt/course/308/names.txt`, mỗi dòng một tên.
@@setup
```bash
sudo mkdir -p /opt/course/308/manifests && sudo chown -R "$USER" /opt/course/308
cd /opt/course/308/manifests
gen() {
cat > "$1.yaml" <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: $1
spec:
  selector:
    matchLabels:
      app: $1
  template:
    metadata:
      labels:
        app: $1
    spec:
      containers:
      - name: app
        image: busybox:1.36
        command: ["sleep", "1d"]
        securityContext: $2
EOF
}
gen geo-cache '{privileged: true, runAsNonRoot: true, runAsUser: 10001}'
gen geo-api '{allowPrivilegeEscalation: false}'
gen geo-feed '{runAsNonRoot: true, runAsUser: 10001}'
```
@@solution
Mặc định `kube-linter` chạy nhiều kiểm; tắt bộ mặc định bằng `--do-not-auto-add-defaults` rồi chỉ thêm hai kiểm cần dùng.

```bash
cd /opt/course/308
kube-linter lint manifests/ --do-not-auto-add-defaults \
  --include privileged-container,run-as-non-root > report.txt 2>&1
cat report.txt
printf '%s\n' geo-cache geo-api > names.txt
```

`geo-cache` vi phạm `privileged-container`, `geo-api` vi phạm `run-as-non-root`.
@@check
```bash
sort /opt/course/308/names.txt                               # geo-api, geo-cache
grep -oE 'check: [a-z-]+' /opt/course/308/report.txt | sort -u
# chỉ có privileged-container và run-as-non-root
```
@@traps
- Chỉ dùng `--include` mà không tắt bộ mặc định thì báo cáo lẫn hàng loạt kiểm khác (requests, root filesystem) và `geo-feed` cũng bị liệt kê.
- Chuyển hướng quên `2>&1` có thể làm dòng tổng kết lỗi không vào tệp mà chỉ hiện trên màn hình.
