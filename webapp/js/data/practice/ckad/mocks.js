// Đề mock của chương trình CKAD (nội dung thuần, không có lab tự dựng). Hình dạng: { id, title, durationMin,
//   questions: [{ id, domain, weight, context, text, solution }] } — check-data PR10.
// Id đề và id câu là khoá lưu tiến độ: đặt một lần, không đổi. Mỗi câu tự đủ trên cluster bất kỳ: câu nào cần đồ có sẵn
// thì có khối "Chuẩn bị" trong `text`. Tiêu chí chấm nằm ở dòng "Chấm: …" cuối `solution`; người học tự chấm trên trang đề,
// tổng điểm các tiêu chí của một câu bằng đúng trọng số.
// Tỉ lệ theo domain của mỗi đề (check-data PR10 đòi lệch ≤ 5 điểm so với đề thi): design 20, deployment 20,
// observability 15, environment 25, networking 20.

const M1_ALL = `Làm trên cluster bất kỳ có \`kubectl\` (cùng \`helm\` và \`podman\` cho câu cần), với tài khoản có quyền quản trị cluster. Namespace của câu là \`ckad-m1-qNN\` (ghi ở dòng "Làm việc trên"). Câu nào cần đồ có sẵn thì có khối **Chuẩn bị**: chạy khối đó trước khi bấm giờ câu. Tệp đáp án ghi vào \`/opt/ckad-m1/\` đúng tên câu yêu cầu. Mọi container ≤ 50m CPU và ≤ 64Mi bộ nhớ. Image chỉ dùng \`busybox:1.37\`, \`registry.k8s.io/e2e-test-images/agnhost:2.67.0\` (\`serve-hostname\` cần \`--port 8080\`), \`curlimages/curl:8.23.0\` và podinfo \`ghcr.io/stefanprodan/podinfo\` 6.16.0 / 6.17.0.

Chuẩn bị chung (một lần cho cả đề, trước khi bấm giờ):

\`\`\`bash
alias k=kubectl
export do="--dry-run=client -o yaml"
R="--requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=64Mi"
sudo mkdir -p /opt/ckad-m1 && sudo chown $USER /opt/ckad-m1
curlpod() { # curlpod <ns> <url> [nhãn] : Pod tạm gọi một URL rồi tự xoá
  k -n "$1" run probe --rm -i --restart=Never --image=curlimages/curl:8.23.0 -l "\${3:-app=probe}" \\
    --overrides='{"spec":{"containers":[{"name":"probe","image":"curlimages/curl:8.23.0","resources":{"requests":{"cpu":"10m","memory":"16Mi"},"limits":{"cpu":"50m","memory":"64Mi"}}}]}}' \\
    -- curl -sS -m 3 "$2"
}
\`\`\``;

const M2_ALL = `Làm trên cluster bất kỳ có \`kubectl\` (cùng \`helm\`, tuỳ chọn \`kubectl convert\`), với tài khoản có quyền quản trị cluster. Namespace của câu là \`ckad-m2-qNN\` (ghi ở dòng "Làm việc trên"). Mock 2 khó hơn Mock 1 một bậc: nhiều câu **đọc rồi sửa** (lỗi có sẵn, manifest bị từ chối) và nhiều câu có thứ tự bên trong. Câu nào cần đồ có sẵn thì có khối **Chuẩn bị**: chạy khối đó trước khi bấm giờ câu. Tệp đáp án ghi vào \`/opt/ckad-m2/\` đúng tên câu yêu cầu. Mọi container ≤ 50m CPU và ≤ 64Mi bộ nhớ. Image chỉ dùng \`busybox:1.37\`, \`registry.k8s.io/e2e-test-images/agnhost:2.67.0\` (\`serve-hostname\` cần \`--port 8080\`), \`curlimages/curl:8.23.0\` và podinfo \`ghcr.io/stefanprodan/podinfo\` 6.16.0 / 6.17.0 (chart 6.16.0 và 6.17.0, repo \`https://stefanprodan.github.io/podinfo\`).

Chuẩn bị chung (một lần cho cả đề, trước khi bấm giờ):

\`\`\`bash
alias k=kubectl
export do="--dry-run=client -o yaml"
R="--requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=64Mi"
sudo mkdir -p /opt/ckad-m2 && sudo chown $USER /opt/ckad-m2
curlpod() { # curlpod <ns> <url> [nhãn] : Pod tạm gọi một URL rồi tự xoá
  k -n "$1" run probe --rm -i --restart=Never --image=curlimages/curl:8.23.0 -l "\${3:-app=probe}" \\
    --overrides='{"spec":{"containers":[{"name":"probe","image":"curlimages/curl:8.23.0","resources":{"requests":{"cpu":"10m","memory":"16Mi"},"limits":{"cpu":"50m","memory":"64Mi"}}}]}}' \\
    -- curl -sS -m 3 "$2"
}
\`\`\``;

export const mocks = [
  {
    id: "m1",
    title: "Mock 1",
    durationMin: 120,
    questions: [
      {
        id: "q1",
        domain: "design",
        weight: 7,
        context: "namespace ckad-m1-q01",
        text: `${M1_ALL}

**Chuẩn bị:** \`k create ns ckad-m1-q01\`.

Trong namespace \`ckad-m1-q01\`, tạo Pod \`etl\` có volume \`emptyDir\` tên \`work\` mount ở \`/work\` trong mọi container, và ba container:

1. Init container thường \`seed\` (busybox:1.37) ghi chuỗi \`ok\` vào \`/work/ready\` rồi kết thúc.
2. Sidecar native \`reader\` (busybox:1.37, khai trong \`initContainers\` với \`restartPolicy: Always\`): cứ 5 giây in nội dung \`/work/ready\` ra log.
3. Container chính \`app\` (busybox:1.37) chạy \`sleep 3600\`.

Pod phải Running, và log của \`reader\` in \`ok\`. Mọi container có requests và limits.`,
        solution: `Thời gian mục tiêu: **7 phút**.

Sidecar native là một phần tử của \`initContainers\` có \`restartPolicy: Always\`: nó khởi động theo thứ tự (sau \`seed\`), chạy suốt đời Pod và không chặn container chính.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata: {name: etl, namespace: ckad-m1-q01}
spec:
  volumes:
  - {name: work, emptyDir: {}}
  initContainers:
  - name: seed
    image: busybox:1.37
    command: ["sh", "-c", "echo ok > /work/ready"]
    volumeMounts: [{name: work, mountPath: /work}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
  - name: reader
    image: busybox:1.37
    restartPolicy: Always
    command: ["sh", "-c", "while true; do cat /work/ready; sleep 5; done"]
    volumeMounts: [{name: work, mountPath: /work}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts: [{name: work, mountPath: /work}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
EOF
k -n ckad-m1-q01 wait --for=condition=Ready pod/etl --timeout=90s
k -n ckad-m1-q01 logs etl -c reader
\`\`\`

Nếu \`reader\` không Running: \`k describe pod etl\` — thiếu \`restartPolicy: Always\` thì nó chạy như init container thường và chặn Pod ở \`Init:1/3\`.

Chấm: \`seed\` ghi \`ok\` vào \`/work/ready\` rồi kết thúc (2), \`reader\` là sidecar native với \`restartPolicy: Always\` (2), một volume \`emptyDir\` mount ở cả ba container (1), log của \`reader\` in \`ok\` (1), Pod Running và mọi container có requests/limits (1).`,
      },
      {
        id: "q2",
        domain: "design",
        weight: 6,
        context: "namespace ckad-m1-q02",
        text: `${M1_ALL}

**Chuẩn bị:** \`k create ns ckad-m1-q02\`.

Trong namespace \`ckad-m1-q02\`, tạo CronJob \`report\` (busybox:1.37, lệnh \`date\`) chạy mỗi 10 phút, với:

- không cho hai lần chạy chồng nhau (\`concurrencyPolicy: Forbid\`);
- giữ 2 Job thành công và 1 Job thất bại gần nhất;
- container có requests/limits.

Rồi chạy tay một lần bằng Job tên \`report-now\` và xem log của nó.`,
        solution: `Thời gian mục tiêu: **4 phút**.

\`k create cronjob\` không có cờ cho chính sách chạy chồng hay history, nên tạo bằng đường ống (\`set resources --local\`) rồi \`patch\` ba trường.

\`\`\`bash
k -n ckad-m1-q02 create cronjob report --image=busybox:1.37 --schedule='*/10 * * * *' $do -- date | k set resources --local -f - $R -o yaml | k apply -f -
k -n ckad-m1-q02 patch cronjob report -p '{"spec":{"concurrencyPolicy":"Forbid","successfulJobsHistoryLimit":2,"failedJobsHistoryLimit":1}}'
k -n ckad-m1-q02 create job report-now --from=cronjob/report
k -n ckad-m1-q02 wait --for=condition=complete job/report-now --timeout=60s
k -n ckad-m1-q02 logs job/report-now
k -n ckad-m1-q02 get cronjob report -o jsonpath='{.spec.concurrencyPolicy} {.spec.successfulJobsHistoryLimit} {.spec.failedJobsHistoryLimit}{"\\n"}'
\`\`\`

Chấm: schedule \`*/10 * * * *\` và lệnh \`date\` (1), \`concurrencyPolicy: Forbid\` (2), \`successfulJobsHistoryLimit: 2\` (1), \`failedJobsHistoryLimit: 1\` (1), requests/limits trong template (1).`,
      },
      {
        id: "q3",
        domain: "design",
        weight: 7,
        context: "thư mục /opt/ckad-m1/q3 (không cần namespace)",
        text: `${M1_ALL}

**Chuẩn bị:** một thư mục có tập lệnh mẫu.

\`\`\`bash
mkdir -p /opt/ckad-m1/q3 && cd /opt/ckad-m1/q3
cat > hello.sh <<'EOF'
#!/bin/sh
echo "$GREETING"
EOF
\`\`\`

Trong \`/opt/ckad-m1/q3\`, viết \`Containerfile\` tạo image từ \`busybox:1.37\` để: chép \`hello.sh\` vào \`/usr/local/bin/hello.sh\` và cho phép chạy; đặt biến môi trường \`GREETING=ckad\`; lệnh mặc định chạy \`hello.sh\`. Build bằng \`podman\` với tên \`hello:1.0\`, chạy thử (phải in \`ckad\`), rồi lưu image ra tệp \`/opt/ckad-m1/q3/app.tar\`.`,
        solution: `Thời gian mục tiêu: **8 phút**.

\`\`\`bash
cd /opt/ckad-m1/q3
cat > Containerfile <<'EOF'
FROM busybox:1.37
COPY hello.sh /usr/local/bin/hello.sh
RUN chmod +x /usr/local/bin/hello.sh
ENV GREETING=ckad
CMD ["/usr/local/bin/hello.sh"]
EOF
podman build -t hello:1.0 .
podman run --rm hello:1.0
podman save -o /opt/ckad-m1/q3/app.tar hello:1.0
podman images | grep hello
tar -tf /opt/ckad-m1/q3/app.tar | head
\`\`\`

\`ENV\` đặt biến cho cả lúc build lẫn lúc chạy; \`CMD\` dạng mảng JSON chạy trực tiếp (không qua shell). Image đứng tên \`localhost/hello:1.0\` trong \`podman images\`: \`podman save hello:1.0\` vẫn nhận tên ngắn.

Chấm: \`Containerfile\` có \`FROM busybox:1.37\`, \`COPY\`, \`ENV GREETING=ckad\` và \`CMD\` đúng (2), image \`hello:1.0\` có trong \`podman images\` (2), \`podman run --rm hello:1.0\` in \`ckad\` (1), \`app.tar\` tồn tại và là archive hợp lệ của image (\`podman load -i\` ra \`hello:1.0\`) (2).`,
      },
      {
        id: "q4",
        domain: "deployment",
        weight: 7,
        context: "namespace ckad-m1-q04",
        text: `${M1_ALL}

**Chuẩn bị:** Deployment \`api\` 4 replica ở podinfo 6.16.0.

\`\`\`bash
k create ns ckad-m1-q04
k -n ckad-m1-q04 create deploy api --image=ghcr.io/stefanprodan/podinfo:6.16.0 --replicas=4 $do | k set resources --local -f - $R -o yaml | k apply -f -
k -n ckad-m1-q04 rollout status deploy/api
\`\`\`

Với Deployment \`api\` trong \`ckad-m1-q04\`:

1. Đặt chiến lược cập nhật: tối đa 1 Pod dư (\`maxSurge: 1\`), không Pod nào được thiếu (\`maxUnavailable: 0\`).
2. Cập nhật image lên \`ghcr.io/stefanprodan/podinfo:6.17.0\` và chờ rollout xong.
3. Bản mới có vấn đề: quay về **đúng revision 1** (không dùng \`rollout undo\` trần).
4. Ghi image đang chạy sau khi quay về vào \`/opt/ckad-m1/q4.txt\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Chỉnh \`strategy\` không đổi template nên không sinh revision mới; đổi image thì có. \`rollout undo\` trần quay về revision liền trước, ở đây cũng là 1, nhưng \`--to-revision=1\` nói rõ ý và đúng cả khi đã có nhiều revision.

\`\`\`bash
k -n ckad-m1-q04 patch deploy api -p '{"spec":{"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":1,"maxUnavailable":0}}}}'
k -n ckad-m1-q04 set image deploy/api '*=ghcr.io/stefanprodan/podinfo:6.17.0'
k -n ckad-m1-q04 rollout status deploy/api
k -n ckad-m1-q04 rollout history deploy/api
k -n ckad-m1-q04 rollout undo deploy/api --to-revision=1
k -n ckad-m1-q04 rollout status deploy/api
k -n ckad-m1-q04 get deploy api -o jsonpath='{.spec.template.spec.containers[0].image}' > /opt/ckad-m1/q4.txt
cat /opt/ckad-m1/q4.txt
\`\`\`

Chấm: \`maxSurge: 1\` và \`maxUnavailable: 0\` (2), đã cập nhật lên 6.17.0 (rollout history có revision của nó) (1), quay về revision 1 bằng \`--to-revision=1\`, image cuối cùng là 6.16.0 (2), \`q4.txt\` có đúng \`ghcr.io/stefanprodan/podinfo:6.16.0\` (1), Deployment 4/4 Ready sau khi quay về (1).`,
      },
      {
        id: "q5",
        domain: "deployment",
        weight: 6,
        context: "namespace ckad-m1-q05",
        text: `${M1_ALL}

**Chuẩn bị:** \`k create ns ckad-m1-q05\`.

Trong \`ckad-m1-q05\`, dựng canary theo tỉ lệ Pod 4:1 trên cùng một Service:

- Deployment \`shop-stable\`: 4 replica, nhãn Pod \`app=shop,track=stable\`.
- Deployment \`shop-canary\`: 1 replica, nhãn Pod \`app=shop,track=canary\`.
- Service \`shop\` cổng 80 tới cổng 8080, chọn Pod chỉ bằng \`app=shop\` (nhận cả hai bản).
- Cả hai dùng \`registry.k8s.io/e2e-test-images/agnhost:2.67.0\` chạy \`serve-hostname --port 8080\`; selector của hai Deployment không được chồng lên nhau.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Canary bằng Kubernetes thuần là tỉ lệ số Pod dưới một Service: 4 Pod stable và 1 Pod canary cho khoảng 20% request tới canary. Selector của Deployment phải gồm cả \`track\` để hai Deployment không tranh Pod của nhau; selector của Service chỉ \`app=shop\` để chọn cả hai.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: shop-stable, namespace: ckad-m1-q05}
spec:
  replicas: 4
  selector: {matchLabels: {app: shop, track: stable}}
  template:
    metadata: {labels: {app: shop, track: stable}}
    spec:
      containers:
      - name: web
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        args: ["serve-hostname", "--port", "8080"]
        ports: [{containerPort: 8080}]
        resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: shop-canary, namespace: ckad-m1-q05}
spec:
  replicas: 1
  selector: {matchLabels: {app: shop, track: canary}}
  template:
    metadata: {labels: {app: shop, track: canary}}
    spec:
      containers:
      - name: web
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        args: ["serve-hostname", "--port", "8080"]
        ports: [{containerPort: 8080}]
        resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Service
metadata: {name: shop, namespace: ckad-m1-q05}
spec:
  selector: {app: shop}
  ports: [{port: 80, targetPort: 8080}]
EOF
k -n ckad-m1-q05 rollout status deploy/shop-stable
k -n ckad-m1-q05 rollout status deploy/shop-canary
k -n ckad-m1-q05 get endpointslices -l kubernetes.io/service-name=shop
\`\`\`

Chấm: \`shop-stable\` 4 replica đúng nhãn (1), \`shop-canary\` 1 replica đúng nhãn (1), selector của Service chỉ có \`app=shop\` (2), Service có 5 endpoint (1), selector hai Deployment tách nhau bằng \`track\` (1).`,
      },
      {
        id: "q6",
        domain: "deployment",
        weight: 7,
        context: "namespace ckad-m1-q06",
        text: `${M1_ALL}

**Chuẩn bị:** repo Helm của podinfo.

\`\`\`bash
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
\`\`\`

Cài chart \`podinfo/podinfo\` phiên bản **6.16.0** với release tên \`web\` vào namespace \`ckad-m1-q06\` (tạo namespace khi cài), chỉ dùng \`--set\` (không \`-f\`):

- \`replicaCount=2\`;
- \`ui.message=hello-m1\`;
- requests \`cpu=10m,memory=16Mi\` và limits \`cpu=50m,memory=64Mi\` (\`resources.requests.*\`, \`resources.limits.*\`).

Chờ cả hai Pod Ready, rồi ghi các giá trị bạn đã ghi đè của release vào \`/opt/ckad-m1/q6.txt\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

\`helm get values\` chỉ in giá trị bạn ghi đè (không phải toàn bộ \`values.yaml\` của chart): đúng thứ đề cần.

\`\`\`bash
helm install web podinfo/podinfo --version 6.16.0 -n ckad-m1-q06 --create-namespace \\
  --set replicaCount=2 \\
  --set ui.message=hello-m1 \\
  --set resources.requests.cpu=10m,resources.requests.memory=16Mi \\
  --set resources.limits.cpu=50m,resources.limits.memory=64Mi
k -n ckad-m1-q06 rollout status deploy/web-podinfo
helm -n ckad-m1-q06 list
helm -n ckad-m1-q06 get values web > /opt/ckad-m1/q6.txt
cat /opt/ckad-m1/q6.txt
\`\`\`

Tên Deployment là \`<release>-<chart>\` (\`web-podinfo\`). Quên \`--version\` thì Helm cài bản mới nhất của chart: kiểm cột \`CHART\` của \`helm list\` ra \`podinfo-6.16.0\`.

Chấm: release \`web\` ở \`ckad-m1-q06\` với chart \`podinfo-6.16.0\` (2), \`replicaCount=2\` và hai Pod Ready (1), \`ui.message=hello-m1\` (1), resources đúng bốn giá trị (1), \`q6.txt\` có các giá trị ghi đè (\`replicaCount\`, \`ui.message\`, \`resources\`) (2).`,
      },
      {
        id: "q7",
        domain: "observability",
        weight: 5,
        context: "namespace ckad-m1-q07",
        text: `${M1_ALL}

**Chuẩn bị:** Deployment \`site\` chưa có probe.

\`\`\`bash
k create ns ckad-m1-q07
k -n ckad-m1-q07 create deploy site --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 -- /agnhost serve-hostname --port 8080
k -n ckad-m1-q07 set resources deploy site $R
k -n ckad-m1-q07 rollout status deploy/site
\`\`\`

Thêm vào Deployment \`site\` (một container) hai probe, cùng \`GET /\` cổng 8080:

- \`livenessProbe\`: bắt đầu sau 5 giây, kiểm mỗi 10 giây;
- \`readinessProbe\`: kiểm mỗi 5 giây.

Rollout phải xong, 2/2 Ready.`,
        solution: `Thời gian mục tiêu: **4 phút**.

\`\`\`bash
k -n ckad-m1-q07 patch deploy site --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/livenessProbe","value":{"httpGet":{"path":"/","port":8080},"initialDelaySeconds":5,"periodSeconds":10}},{"op":"add","path":"/spec/template/spec/containers/0/readinessProbe","value":{"httpGet":{"path":"/","port":8080},"periodSeconds":5}}]'
k -n ckad-m1-q07 rollout status deploy/site
k -n ckad-m1-q07 get deploy site -o jsonpath='{.spec.template.spec.containers[0].livenessProbe}{"\\n"}{.spec.template.spec.containers[0].readinessProbe}{"\\n"}'
\`\`\`

Làm bằng \`k edit deploy site\` cũng được; nhớ probe nằm trong \`containers[]\` của \`spec.template.spec\`, không ở \`spec\` của Deployment.

Chấm: \`livenessProbe\` httpGet \`/\` cổng 8080 (1), liveness có \`initialDelaySeconds: 5\` và \`periodSeconds: 10\` (1), \`readinessProbe\` httpGet \`/\` cổng 8080 (1), readiness \`periodSeconds: 5\` (1), rollout xong 2/2 Ready (1).`,
      },
      {
        id: "q8",
        domain: "observability",
        weight: 5,
        context: "namespace ckad-m1-q08",
        text: `${M1_ALL}

**Chuẩn bị:** một rollout bị kẹt. Chạy khối này, đợi khoảng 30 giây rồi bắt đầu.

\`\`\`bash
k create ns ckad-m1-q08
k -n ckad-m1-q08 create deploy web --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 -- /agnhost serve-hostname --port 8080
k -n ckad-m1-q08 set resources deploy web $R
k -n ckad-m1-q08 rollout status deploy/web
k -n ckad-m1-q08 set image deploy/web '*=registry.k8s.io/e2e-test-images/agnhost:2.67.9'
\`\`\`

Trong \`ckad-m1-q08\` Deployment \`web\` vừa được cập nhật và rollout không xong. **Trước khi sửa**, ghi vào \`/opt/ckad-m1/q8.txt\` tên image đầy đủ (kèm tag) mà Kubernetes không kéo được. Rồi sửa để Deployment dùng \`registry.k8s.io/e2e-test-images/agnhost:2.67.0\` và rollout xong 2/2.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Pod cũ vẫn phục vụ (rollout mặc định 25%/25% với 2 replica nghĩa là không Pod nào bị bỏ trước khi Pod mới Ready), nên không có dấu hiệu nào ngoài rollout. Thứ tự: nhìn, lấy bằng chứng, rồi sửa.

\`\`\`bash
k -n ckad-m1-q08 get pod
k -n ckad-m1-q08 rollout status deploy/web --timeout=10s
k -n ckad-m1-q08 describe pod -l app=web | grep -i -A1 'failed to pull'
k -n ckad-m1-q08 get events --sort-by=.lastTimestamp | tail -5
# Bằng chứng trước khi sửa: image trong template hiện tại
k -n ckad-m1-q08 get deploy web -o jsonpath='{.spec.template.spec.containers[0].image}' > /opt/ckad-m1/q8.txt
cat /opt/ckad-m1/q8.txt
# Sửa tận gốc
k -n ckad-m1-q08 set image deploy/web '*=registry.k8s.io/e2e-test-images/agnhost:2.67.0'
k -n ckad-m1-q08 rollout status deploy/web --timeout=120s
\`\`\`

\`k rollout undo deploy/web\` cũng đưa về bản đúng (revision trước dùng 2.67.0). Xoá Pod lỗi không giúp: ReplicaSet tạo lại y hệt.

Chấm: \`q8.txt\` có đúng \`registry.k8s.io/e2e-test-images/agnhost:2.67.9\` (2), ghi trước khi sửa (đối chiếu: tệp không phải image đúng) (1), image cuối cùng là \`agnhost:2.67.0\` (1), rollout xong 2/2 Ready (1).`,
      },
      {
        id: "q9",
        domain: "observability",
        weight: 5,
        context: "namespace ckad-m1-q09",
        text: `${M1_ALL}

Cần metrics-server trong cluster (\`k top\` hoạt động).

**Chuẩn bị:** hai Pod batch và một Pod hay chết. Chạy khối này, đợi 1–2 phút cho số liệu CPU và cho \`crasher\` khởi động lại ít nhất một lần.

\`\`\`bash
k create ns ckad-m1-q09
k apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata: {name: b1, namespace: ckad-m1-q09, labels: {tier: batch}}
spec:
  containers:
  - name: burn
    image: busybox:1.37
    command: ["sh", "-c", "while true; do :; done"]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Pod
metadata: {name: b2, namespace: ckad-m1-q09, labels: {tier: batch}}
spec:
  containers:
  - name: idle
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Pod
metadata: {name: crasher, namespace: ckad-m1-q09}
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "echo 'ERROR: db unreachable'; sleep 2; exit 1"]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
EOF
\`\`\`

1. Trong các Pod có nhãn \`tier=batch\` của \`ckad-m1-q09\`, tìm Pod dùng nhiều CPU nhất và ghi **chỉ tên Pod** vào \`/opt/ckad-m1/q9-cpu.txt\`.
2. Pod \`crasher\` đã khởi động lại. Lấy dòng lỗi (chứa \`ERROR\`) trong log của **lần chạy trước** của nó và ghi vào \`/opt/ckad-m1/q9-err.txt\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

\`k top\` đọc từ metrics-server (chậm vài chục giây sau khi Pod chạy); \`--sort-by=cpu\` xếp giảm dần. \`-p\` (\`--previous\`) đọc log của container đã chết, thứ duy nhất còn lại khi Pod đang chờ khởi động lại.

\`\`\`bash
k -n ckad-m1-q09 top pod -l tier=batch --sort-by=cpu --no-headers
k -n ckad-m1-q09 top pod -l tier=batch --sort-by=cpu --no-headers | head -1 | awk '{print $1}' > /opt/ckad-m1/q9-cpu.txt
cat /opt/ckad-m1/q9-cpu.txt
k -n ckad-m1-q09 get pod crasher
k -n ckad-m1-q09 logs crasher -p | grep ERROR > /opt/ckad-m1/q9-err.txt
cat /opt/ckad-m1/q9-err.txt
\`\`\`

\`top\` không có \`crasher\` trong kết quả vì nhãn \`tier=batch\` không áp cho nó: đó là cách đề tách hai việc. Nếu \`logs -p\` báo "previous terminated container not found" thì Pod chưa khởi động lại: chờ vài giây và thử lại.

Chấm: \`q9-cpu.txt\` có đúng một dòng \`b1\` (2), \`q9-err.txt\` có đúng dòng \`ERROR: db unreachable\` (2), hai tệp chỉ chứa phần đề yêu cầu (tên Pod trơn, không cột CPU; một dòng lỗi, không cả log) (1).`,
      },
      {
        id: "q10",
        domain: "environment",
        weight: 7,
        context: "namespace ckad-m1-q10",
        text: `${M1_ALL}

**Chuẩn bị:** Deployment \`vault\` đang chạy bằng root.

\`\`\`bash
k create ns ckad-m1-q10
k -n ckad-m1-q10 create deploy vault --image=busybox:1.37 -- sleep 3600
k -n ckad-m1-q10 set resources deploy vault $R
k -n ckad-m1-q10 rollout status deploy/vault
\`\`\`

Sửa Deployment \`vault\` để container của nó:

- chạy không phải root (\`runAsNonRoot\`) với UID 10001;
- có hệ thống tệp gốc chỉ đọc;
- bỏ **mọi** capability;
- không cho nâng quyền (\`allowPrivilegeEscalation: false\`).

Pod mới phải Running.`,
        solution: `Thời gian mục tiêu: **5 phút**.

Cả năm trường nằm trong \`securityContext\` của **container** (không phải của Pod, trừ \`runAsNonRoot\` và \`runAsUser\` có thể đặt ở cả hai).

\`\`\`bash
k -n ckad-m1-q10 patch deploy vault --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/securityContext","value":{"runAsNonRoot":true,"runAsUser":10001,"readOnlyRootFilesystem":true,"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]}}}]'
k -n ckad-m1-q10 rollout status deploy/vault
k -n ckad-m1-q10 exec deploy/vault -- id
k -n ckad-m1-q10 exec deploy/vault -- touch /x
\`\`\`

\`id\` phải ra \`uid=10001\`; \`touch /x\` phải báo \`Read-only file system\`.

Chấm: \`runAsNonRoot: true\` và \`runAsUser: 10001\` (2), \`readOnlyRootFilesystem: true\` (2), \`capabilities.drop: ["ALL"]\` (1), \`allowPrivilegeEscalation: false\` (1), Pod mới Running (1).`,
      },
      {
        id: "q11",
        domain: "environment",
        weight: 6,
        context: "namespace ckad-m1-q11",
        text: `${M1_ALL}

**Chuẩn bị:** một tệp cấu hình mẫu.

\`\`\`bash
k create ns ckad-m1-q11
mkdir -p /opt/ckad-m1/q11
printf 'mode=prod\\nlevel=3\\n' > /opt/ckad-m1/q11/app.properties
\`\`\`

Trong \`ckad-m1-q11\`:

1. ConfigMap \`app-config\` tạo **từ tệp** \`/opt/ckad-m1/q11/app.properties\`.
2. Secret \`app-secret\` với \`password=s3cr3t\` (từ giá trị chữ, không tự mã hoá base64).
3. Pod \`consumer\` (busybox:1.37, \`sleep 3600\`, có resources) với biến môi trường \`DB_PASS\` lấy từ key \`password\` của Secret, và ConfigMap mount thành thư mục \`/etc/app\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

\`\`\`bash
k -n ckad-m1-q11 create configmap app-config --from-file=/opt/ckad-m1/q11/app.properties
k -n ckad-m1-q11 create secret generic app-secret --from-literal=password=s3cr3t
k apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata: {name: consumer, namespace: ckad-m1-q11}
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    env:
    - name: DB_PASS
      valueFrom:
        secretKeyRef: {name: app-secret, key: password}
    volumeMounts:
    - {name: cfg, mountPath: /etc/app}
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
  volumes:
  - name: cfg
    configMap: {name: app-config}
EOF
k -n ckad-m1-q11 wait --for=condition=Ready pod/consumer --timeout=60s
k -n ckad-m1-q11 exec consumer -- sh -c 'cat /etc/app/app.properties; echo $DB_PASS'
\`\`\`

\`--from-file\` lấy tên tệp làm key (\`app.properties\`); mount ConfigMap thành thư mục thì mỗi key là một tệp trong thư mục đó.

Chấm: ConfigMap \`app-config\` có key \`app.properties\` với đúng nội dung tệp (1), Secret \`app-secret\` có \`password\` bằng \`s3cr3t\` (1), \`DB_PASS\` đọc từ \`secretKeyRef\` đúng key (2), ConfigMap mount ở \`/etc/app\` và \`cat /etc/app/app.properties\` ra nội dung (1), Pod \`consumer\` Running (1).`,
      },
      {
        id: "q12",
        domain: "environment",
        weight: 6,
        context: "namespace ckad-m1-q12",
        text: `${M1_ALL}

**Chuẩn bị:** \`k create ns ckad-m1-q12\`.

Trong \`ckad-m1-q12\`: tạo ServiceAccount \`auditor\`; Role \`pod-reader\` chỉ cho \`get\` và \`list\` trên \`pods\`; RoleBinding \`pod-reader\` gắn Role đó cho ServiceAccount \`auditor\`. Rồi, bằng chính danh tính của ServiceAccount (\`--as=system:serviceaccount:ckad-m1-q12:auditor\`), ghi kết quả của \`kubectl auth can-i list pods\` vào \`/opt/ckad-m1/q12-yes.txt\` và của \`kubectl auth can-i delete pods\` vào \`/opt/ckad-m1/q12-no.txt\`.`,
        solution: `Thời gian mục tiêu: **5 phút**.

\`\`\`bash
k -n ckad-m1-q12 create sa auditor
k -n ckad-m1-q12 create role pod-reader --verb=get,list --resource=pods
k -n ckad-m1-q12 create rolebinding pod-reader --role=pod-reader --serviceaccount=ckad-m1-q12:auditor
k auth can-i list pods -n ckad-m1-q12 --as=system:serviceaccount:ckad-m1-q12:auditor > /opt/ckad-m1/q12-yes.txt
k auth can-i delete pods -n ckad-m1-q12 --as=system:serviceaccount:ckad-m1-q12:auditor > /opt/ckad-m1/q12-no.txt
cat /opt/ckad-m1/q12-yes.txt /opt/ckad-m1/q12-no.txt
\`\`\`

\`--serviceaccount\` của \`create rolebinding\` nhận dạng \`<namespace>:<tên>\`. \`can-i\` ra \`no\` với mã thoát 1: dấu \`>\` vẫn ghi \`no\` vào tệp.

Chấm: ServiceAccount \`auditor\` (1), Role chỉ \`get\`, \`list\` trên \`pods\` (1), RoleBinding đúng Role và subject (1), \`q12-yes.txt\` là \`yes\` (1), \`q12-no.txt\` là \`no\` (1), không thừa quyền: \`create pods\` hay \`get secrets\` cũng \`no\` (1).`,
      },
      {
        id: "q13",
        domain: "environment",
        weight: 6,
        context: "namespace ckad-m1-q13",
        text: `${M1_ALL}

**Chuẩn bị:** \`k create ns ckad-m1-q13\`.

Trong \`ckad-m1-q13\`:

1. ResourceQuota \`team-quota\`: tối đa 3 Pod, tổng \`requests.cpu\` 100m, \`requests.memory\` 128Mi, \`limits.cpu\` 200m, \`limits.memory\` 256Mi.
2. LimitRange \`defaults\`: container không khai gì thì nhận request \`cpu=20m,memory=32Mi\` và limit \`cpu=40m,memory=64Mi\`.
3. Pod \`fits\` (busybox:1.37, \`sleep 3600\`) **không khai resources** mà vẫn được nhận và Running nhờ LimitRange.

Tạo theo thứ tự trên.`,
        solution: `Thời gian mục tiêu: **6 phút**.

ResourceQuota về tài nguyên tính toán đòi mọi Pod khai requests/limits; LimitRange điền giá trị mặc định lúc admission nên phải có **trước** Pod.

\`\`\`bash
k -n ckad-m1-q13 create quota team-quota --hard=pods=3,requests.cpu=100m,requests.memory=128Mi,limits.cpu=200m,limits.memory=256Mi
k apply -f - <<'EOF'
apiVersion: v1
kind: LimitRange
metadata: {name: defaults, namespace: ckad-m1-q13}
spec:
  limits:
  - type: Container
    defaultRequest: {cpu: 20m, memory: 32Mi}
    default: {cpu: 40m, memory: 64Mi}
EOF
k -n ckad-m1-q13 run fits --image=busybox:1.37 -- sleep 3600
k -n ckad-m1-q13 wait --for=condition=Ready pod/fits --timeout=60s
k -n ckad-m1-q13 get pod fits -o jsonpath='{.spec.containers[0].resources}{"\\n"}'
k -n ckad-m1-q13 describe quota team-quota
\`\`\`

Tên trường dễ nhầm: \`default\` là **limit** mặc định, \`defaultRequest\` là **request** mặc định.

Chấm: ResourceQuota có đủ năm giới hạn (2), LimitRange có \`default\` và \`defaultRequest\` đúng giá trị (2), Pod \`fits\` Running mà không khai resources (1), \`resources\` của Pod \`fits\` là giá trị mặc định của LimitRange và \`describe quota\` ghi \`pods 1/3\` (1).`,
      },
      {
        id: "q14",
        domain: "networking",
        weight: 6,
        context: "namespace ckad-m1-q14",
        text: `${M1_ALL}

**Chuẩn bị:** một Deployment khoẻ với Service sai hai chỗ.

\`\`\`bash
k create ns ckad-m1-q14
k apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: api, namespace: ckad-m1-q14}
spec:
  replicas: 2
  selector: {matchLabels: {app: api}}
  template:
    metadata: {labels: {app: api}}
    spec:
      containers:
      - name: api
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        args: ["serve-hostname", "--port", "8080"]
        ports: [{containerPort: 8080}]
        resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Service
metadata: {name: api, namespace: ckad-m1-q14}
spec:
  selector: {app: apii}
  ports: [{port: 80, targetPort: 80}]
EOF
k -n ckad-m1-q14 rollout status deploy/api
\`\`\`

Service \`api\` trong \`ckad-m1-q14\` không phục vụ được. Tìm và sửa **mọi** lỗi trong Service (không sửa Deployment) để một Pod tạm trong cùng namespace gọi \`http://api/\` được và nhận tên một Pod \`api-…\`.`,
        solution: `Thời gian mục tiêu: **4 phút**.

Hai lỗi chồng nhau: selector lệch (không có endpoint) che lỗi \`targetPort\`: sửa selector xong vẫn gọi hỏng vì cổng sai. Đọc \`describe svc\` rồi \`get ep\` sau mỗi lần sửa.

\`\`\`bash
k -n ckad-m1-q14 describe svc api
k -n ckad-m1-q14 get pod --show-labels
k -n ckad-m1-q14 get ep api
k -n ckad-m1-q14 patch svc api -p '{"spec":{"selector":{"app":"api"},"ports":[{"port":80,"targetPort":8080}]}}'
k -n ckad-m1-q14 get ep api
curlpod ckad-m1-q14 http://api/
\`\`\`

Chấm: selector sửa thành \`app=api\` (2), \`targetPort\` sửa thành 8080 (2), Service có 2 endpoint (1), gọi \`http://api/\` nhận tên Pod \`api-…\` (1).`,
      },
      {
        id: "q15",
        domain: "networking",
        weight: 7,
        context: "namespace ckad-m1-q15",
        text: `${M1_ALL}

Giả định cluster có Ingress controller với IngressClass \`nginx\` và NodePort HTTP \`30080\` (như ingress-nginx cài ở các buổi trước). Nếu cluster của bạn dùng cổng khác, đổi \`30080\` trong lệnh kiểm.

**Chuẩn bị:** một app và Service.

\`\`\`bash
k create ns ckad-m1-q15
k -n ckad-m1-q15 create deploy web --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 -- /agnhost serve-hostname --port 8080
k -n ckad-m1-q15 set resources deploy web $R
k -n ckad-m1-q15 expose deploy web --port 80 --target-port 8080
k -n ckad-m1-q15 rollout status deploy/web
\`\`\`

Tạo Ingress \`web\` trong \`ckad-m1-q15\`: class \`nginx\`, host \`shop.m1.local\`, đường dẫn \`/\` (kiểu \`Prefix\`) tới Service \`web\` cổng 80. Kiểm từ máy làm bài bằng \`curl\` tới NodePort \`30080\` của một node với header \`Host: shop.m1.local\`: phải trả tên một Pod \`web-…\`.`,
        solution: `Thời gian mục tiêu: **7 phút**.

Ingress chọn controller bằng \`spec.ingressClassName\`; \`pathType\` là trường bắt buộc ở \`networking.k8s.io/v1\`; \`backend.service.port\` có \`number\` (hay \`name\`) chứ không phải số trần.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: {name: web, namespace: ckad-m1-q15}
spec:
  ingressClassName: nginx
  rules:
  - host: shop.m1.local
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port: {number: 80}
EOF
k -n ckad-m1-q15 get ingress web
node=$(k get node -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
curl -s -H 'Host: shop.m1.local' http://$node:30080/
\`\`\`

Không có ADDRESS ngay là bình thường vài giây; \`k describe ingress web\` ghi backend và event của controller. Trả 404 của nginx nghĩa là host hay path không khớp.

Chấm: \`ingressClassName: nginx\` (1), host \`shop.m1.local\` (2), \`path: /\` với \`pathType: Prefix\` (2), backend Service \`web\` cổng 80 (1), \`curl\` với header Host trả tên Pod \`web-…\` (1).`,
      },
      {
        id: "q16",
        domain: "networking",
        weight: 7,
        context: "namespace ckad-m1-q16",
        text: `${M1_ALL}

Cần CNI có thực thi NetworkPolicy.

**Chuẩn bị:** ba Pod và một Service.

\`\`\`bash
k create ns ckad-m1-q16
k apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata: {name: db, namespace: ckad-m1-q16, labels: {app: db}}
spec:
  containers:
  - name: db
    image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
    args: ["serve-hostname", "--port", "8080"]
    ports: [{containerPort: 8080}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Pod
metadata: {name: api, namespace: ckad-m1-q16, labels: {app: api}}
spec:
  containers:
  - name: c
    image: curlimages/curl:8.23.0
    command: ["sleep", "3600"]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Pod
metadata: {name: other, namespace: ckad-m1-q16, labels: {app: other}}
spec:
  containers:
  - name: c
    image: curlimages/curl:8.23.0
    command: ["sleep", "3600"]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Service
metadata: {name: db, namespace: ckad-m1-q16}
spec:
  selector: {app: db}
  ports: [{port: 80, targetPort: 8080}]
EOF
k -n ckad-m1-q16 wait --for=condition=Ready pod --all --timeout=90s
\`\`\`

Tạo NetworkPolicy \`db-from-api\` trong \`ckad-m1-q16\` để Pod \`app=db\` chỉ nhận kết nối vào từ Pod \`app=api\` (cùng namespace) trên cổng TCP 8080, và từ **không ai khác**. Kiểm: \`k -n ckad-m1-q16 exec api -- curl -sS -m 3 http://db\` trả tên Pod; \`exec other -- curl -sS -m 3 http://db\` hết giờ.`,
        solution: `Thời gian mục tiêu: **7 phút**.

Policy chọn Pod đích bằng \`spec.podSelector\`; \`ingress[].from\` chọn nguồn; \`ports\` là cổng **của Pod** (8080), không phải cổng của Service (80). Một Pod bị chọn mà có \`policyTypes: [Ingress]\` thì mọi thứ không được \`ingress\` liệt kê đều bị chặn.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: db-from-api, namespace: ckad-m1-q16}
spec:
  podSelector: {matchLabels: {app: db}}
  policyTypes: [Ingress]
  ingress:
  - from:
    - podSelector: {matchLabels: {app: api}}
    ports:
    - {protocol: TCP, port: 8080}
EOF
k -n ckad-m1-q16 exec api -- curl -sS -m 3 http://db; echo
k -n ckad-m1-q16 exec other -- curl -sS -m 3 http://db; echo "rc=$?"
\`\`\`

Lệnh thứ hai báo \`Connection timed out\` (hết giờ, không phải bị từ chối): gói tin bị bỏ.

Chấm: \`podSelector\` chọn \`app=db\` và \`policyTypes\` có \`Ingress\` (1), \`from\` chọn đúng \`app=api\` bằng \`podSelector\` (2), \`ports\` chỉ TCP 8080 (1), \`api\` gọi được \`db\` (1), \`other\` bị chặn (hết giờ) (1), không có rule thừa (không \`from: [{}]\`, không thêm cổng khác) (1).`,
      },
    ],
  },
  {
    id: "m2",
    title: "Mock 2",
    durationMin: 120,
    questions: [
      {
        id: "q1",
        domain: "design",
        weight: 7,
        context: "namespace ckad-m2-q01",
        text: `${M2_ALL}

Cluster cần một StorageClass \`local-path\` (provisioner local-path). Cluster dùng lớp khác thì đọc tên lớp bằng \`k get sc\` và dùng tên đó.

**Chuẩn bị:**

\`\`\`bash
k create ns ckad-m2-q01
k -n ckad-m2-q01 create configmap app-cm --from-literal=greeting=hello
\`\`\`

Trong \`ckad-m2-q01\`:

1. PVC \`data\`: lớp \`local-path\`, \`ReadWriteOnce\`, 100Mi.
2. Pod \`reader\` (busybox:1.37, \`sleep 3600\`, nhãn \`app=reader\`, có resources) mount PVC \`data\` ở \`/data\`.
3. Cũng trong Pod \`reader\`, một volume **projected** \`cfg\` mount ở \`/etc/cfg\`, gộp hai nguồn: key \`greeting\` của ConfigMap \`app-cm\` thành tệp \`greeting\`, và nhãn của chính Pod (downward API \`metadata.labels\`) thành tệp \`labels\`.

Pod phải Running; \`cat /etc/cfg/greeting\` ra \`hello\`, \`cat /etc/cfg/labels\` có \`app="reader"\`.`,
        solution: `Thời gian mục tiêu: **7 phút**.

Volume \`projected\` gộp nhiều nguồn (\`configMap\`, \`secret\`, \`downwardAPI\`, \`serviceAccountToken\`) vào một thư mục; mỗi nguồn có \`items\` riêng để chọn tên tệp.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: data, namespace: ckad-m2-q01}
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: local-path
  resources: {requests: {storage: 100Mi}}
---
apiVersion: v1
kind: Pod
metadata: {name: reader, namespace: ckad-m2-q01, labels: {app: reader}}
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - {name: data, mountPath: /data}
    - {name: cfg, mountPath: /etc/cfg}
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
  volumes:
  - name: data
    persistentVolumeClaim: {claimName: data}
  - name: cfg
    projected:
      sources:
      - configMap:
          name: app-cm
          items: [{key: greeting, path: greeting}]
      - downwardAPI:
          items:
          - {path: labels, fieldRef: {fieldPath: metadata.labels}}
EOF
k -n ckad-m2-q01 wait --for=condition=Ready pod/reader --timeout=90s
k -n ckad-m2-q01 get pvc data
k -n ckad-m2-q01 exec reader -- sh -c 'cat /etc/cfg/greeting; echo; cat /etc/cfg/labels; echo; df /data | tail -1'
\`\`\`

PVC \`Pending\` với \`WaitForFirstConsumer\` là bình thường tới khi Pod được xếp lịch; nó sang \`Bound\` khi \`reader\` chạy.

Chấm: PVC \`data\` đúng lớp, \`ReadWriteOnce\`, 100Mi và Bound (2), volume \`projected\` có cả nguồn \`configMap\` và \`downwardAPI\` (2), downward API lấy \`metadata.labels\` thành tệp \`labels\` (1), PVC mount ở \`/data\` và Pod Running (1), \`greeting\` ra \`hello\` và \`labels\` có \`app="reader"\` (1).`,
      },
      {
        id: "q2",
        domain: "design",
        weight: 6,
        context: "namespace ckad-m2-q02",
        text: `${M2_ALL}

**Chuẩn bị:** \`k create ns ckad-m2-q02\`.

Trong \`ckad-m2-q02\`, tạo Job \`shards\` (busybox:1.37, có resources) chạy 6 phần việc, mỗi phần in \`idx=<chỉ số phần>\` (chỉ số do Kubernetes cấp qua biến \`JOB_COMPLETION_INDEX\`):

- chế độ Indexed, \`completions: 6\`, tối đa 2 Pod chạy cùng lúc (\`parallelism: 2\`);
- Job tự bị xoá 120 giây sau khi xong (\`ttlSecondsAfterFinished: 120\`);
- \`restartPolicy: Never\`.

Chờ Job hoàn thành và xem log đủ sáu chỉ số.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Không có cờ imperative cho \`completionMode\`, nên viết YAML. Chế độ \`Indexed\` cho mỗi Pod một chỉ số từ 0 tới \`completions - 1\` trong biến môi trường \`JOB_COMPLETION_INDEX\` và nhãn \`batch.kubernetes.io/job-completion-index\`.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: batch/v1
kind: Job
metadata: {name: shards, namespace: ckad-m2-q02}
spec:
  completions: 6
  parallelism: 2
  completionMode: Indexed
  ttlSecondsAfterFinished: 120
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: w
        image: busybox:1.37
        command: ["sh", "-c", "echo idx=$JOB_COMPLETION_INDEX"]
        resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
EOF
k -n ckad-m2-q02 wait --for=condition=complete job/shards --timeout=120s
k -n ckad-m2-q02 logs -l batch.kubernetes.io/job-name=shards --tail=1 --prefix
k -n ckad-m2-q02 get job shards
\`\`\`

Sau khoảng hai phút \`ttlSecondsAfterFinished\` xoá Job và các Pod của nó: chấm trước khi hết hạn.

Chấm: \`completionMode: Indexed\` (2), \`completions: 6\` và \`parallelism: 2\` (2), \`ttlSecondsAfterFinished: 120\` (1), Job hoàn thành 6/6 và log in đủ \`idx=0\` … \`idx=5\` (1).`,
      },
      {
        id: "q3",
        domain: "design",
        weight: 7,
        context: "namespace ckad-m2-q03",
        text: `${M2_ALL}

**Chuẩn bị:** \`k create ns ckad-m2-q03\`.

Trong \`ckad-m2-q03\`, tạo Pod \`producer\` theo mẫu **adapter**: hai container chung một \`emptyDir\` tên \`logs\` mount ở \`/var/log/app\`.

- \`app\` (busybox:1.37) cứ 2 giây ghi một dòng \`line <n>\` (n tăng dần từ 0) vào \`/var/log/app/app.log\`.
- \`adapter\` (busybox:1.37, sidecar; native hay thường đều được) đọc liên tục \`app.log\` bằng \`tail -F\` và in mỗi dòng ra stdout với tiền tố \`[adapter] \`.

Log của container \`adapter\` phải có các dòng \`[adapter] line 0\`, \`[adapter] line 1\`, … Mọi container có resources.`,
        solution: `Thời gian mục tiêu: **7 phút**.

Adapter chuẩn hoá đầu ra của app cho thứ bên ngoài đọc (ở đây: tiền tố). Hai container chỉ nói chuyện với nhau qua tệp trên volume chung. \`tail -F\` (hoa) đợi tệp xuất hiện, nên không phụ thuộc thứ tự khởi động.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata: {name: producer, namespace: ckad-m2-q03}
spec:
  volumes:
  - {name: logs, emptyDir: {}}
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c"]
    args:
    - |
      i=0
      while true; do echo "line $i" >> /var/log/app/app.log; i=$((i+1)); sleep 2; done
    volumeMounts: [{name: logs, mountPath: /var/log/app}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
  - name: adapter
    image: busybox:1.37
    command: ["sh", "-c"]
    args:
    - |
      tail -F /var/log/app/app.log | sed -u 's/^/[adapter] /'
    volumeMounts: [{name: logs, mountPath: /var/log/app}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
EOF
k -n ckad-m2-q03 wait --for=condition=Ready pod/producer --timeout=90s
sleep 6
k -n ckad-m2-q03 logs producer -c adapter
\`\`\`

\`sed -u\` ghi ngay từng dòng; không có \`-u\` thì \`sed\` đệm khi ghi ra ống và log của \`adapter\` hiện từng đợt.

Chấm: một volume \`emptyDir\` dùng chung mount ở \`/var/log/app\` cho cả hai container (1), \`app\` ghi \`line <n>\` tăng dần vào \`app.log\` (2), \`adapter\` đọc bằng \`tail\` và thêm tiền tố \`[adapter] \` (2), log của \`adapter\` có các dòng \`[adapter] line 0\`, \`[adapter] line 1\` … (1), Pod Running 2/2 và mọi container có resources (1).`,
      },
      {
        id: "q4",
        domain: "deployment",
        weight: 7,
        context: "namespace ckad-m2-q04; thư mục /opt/ckad-m2/q4",
        text: `${M2_ALL}

**Chuẩn bị:** một base Kustomize.

\`\`\`bash
k create ns ckad-m2-q04
mkdir -p /opt/ckad-m2/q4/base /opt/ckad-m2/q4/overlay
cat > /opt/ckad-m2/q4/base/deployment.yaml <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 1
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: ghcr.io/stefanprodan/podinfo:6.16.0
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 64Mi}
EOF
cat > /opt/ckad-m2/q4/base/kustomization.yaml <<'EOF'
resources:
- deployment.yaml
EOF
\`\`\`

Viết overlay ở \`/opt/ckad-m2/q4/overlay/kustomization.yaml\` (không sửa \`base/\`) dùng \`../base\` với:

- namespace \`ckad-m2-q04\`;
- tiền tố tên \`prod-\`;
- image \`ghcr.io/stefanprodan/podinfo\` đổi sang tag \`6.17.0\` (bằng \`images:\`);
- một ConfigMap sinh ra bằng \`configMapGenerator\` tên \`app-env\` với \`MODE=prod\`.

Áp bằng \`kubectl apply -k\` và chờ Deployment sẵn sàng.`,
        solution: `Thời gian mục tiêu: **7 phút**.

\`namePrefix\` đổi tên mọi object (và cả tham chiếu tới chúng): Deployment thành \`prod-web\`; ConfigMap sinh ra có tên \`prod-app-env-<băm>\`. \`images:\` đổi tag mà không đụng tệp base.

\`\`\`bash
cat > /opt/ckad-m2/q4/overlay/kustomization.yaml <<'EOF'
namespace: ckad-m2-q04
namePrefix: prod-
resources:
- ../base
images:
- name: ghcr.io/stefanprodan/podinfo
  newTag: 6.17.0
configMapGenerator:
- name: app-env
  literals:
  - MODE=prod
EOF
k kustomize /opt/ckad-m2/q4/overlay | head -40
k apply -k /opt/ckad-m2/q4/overlay
k -n ckad-m2-q04 rollout status deploy/prod-web
k -n ckad-m2-q04 get deploy,cm
k -n ckad-m2-q04 get deploy prod-web -o jsonpath='{.spec.template.spec.containers[0].image}{"\\n"}'
\`\`\`

\`k kustomize\` in kết quả mà không áp: bước đọc trước khi \`apply -k\`, bắt lỗi đường dẫn \`resources\`.

Chấm: \`kustomization.yaml\` của overlay có \`resources: [../base]\` và \`namespace: ckad-m2-q04\` (1), \`namePrefix: prod-\` (1), \`images\` đổi \`ghcr.io/stefanprodan/podinfo\` sang \`newTag: 6.17.0\` (1), \`configMapGenerator\` \`app-env\` với \`MODE=prod\` (1), \`apply -k\` thành công và Deployment \`prod-web\` chạy image \`6.17.0\` (2), ConfigMap \`prod-app-env-<băm>\` có trong namespace (1).`,
      },
      {
        id: "q5",
        domain: "deployment",
        weight: 6,
        context: "namespace ckad-m2-q05",
        text: `${M2_ALL}

**Chuẩn bị:** hai bản của app đang chạy, Service trỏ vào bản cũ.

\`\`\`bash
k create ns ckad-m2-q05
k apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: app-blue, namespace: ckad-m2-q05}
spec:
  replicas: 2
  selector: {matchLabels: {app: site, version: blue}}
  template:
    metadata: {labels: {app: site, version: blue}}
    spec:
      containers:
      - name: web
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        args: ["serve-hostname", "--port", "8080"]
        ports: [{containerPort: 8080}]
        resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: apps/v1
kind: Deployment
metadata: {name: app-green, namespace: ckad-m2-q05}
spec:
  replicas: 2
  selector: {matchLabels: {app: site, version: green}}
  template:
    metadata: {labels: {app: site, version: green}}
    spec:
      containers:
      - name: web
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        args: ["serve-hostname", "--port", "8080"]
        ports: [{containerPort: 8080}]
        resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Service
metadata: {name: site, namespace: ckad-m2-q05}
spec:
  selector: {app: site, version: blue}
  ports: [{port: 80, targetPort: 8080}]
EOF
k -n ckad-m2-q05 rollout status deploy/app-blue
k -n ckad-m2-q05 rollout status deploy/app-green
\`\`\`

Service \`site\` hiện chỉ phục vụ bản \`blue\`. Chuyển toàn bộ traffic sang \`green\`: **kiểm bản green đã sẵn sàng trước khi chuyển**, rồi chỉ sửa Service (không xoá, không sửa Deployment nào). Ghi vào \`/opt/ckad-m2/q5.txt\` tên Pod trả lời khi gọi \`http://site/\` từ một Pod tạm trong cùng namespace (phải là Pod \`app-green-…\`).`,
        solution: `Thời gian mục tiêu: **6 phút**.

Blue/green đổi cả hai bản cùng lúc ở tầng Service: bản cũ vẫn còn chạy để quay lại bằng một lệnh. Điều kiện chuyển là bản mới đã Ready (endpoint thật), nên kiểm trước.

\`\`\`bash
k -n ckad-m2-q05 get deploy app-green
k -n ckad-m2-q05 get pod -l version=green
k -n ckad-m2-q05 patch svc site -p '{"spec":{"selector":{"app":"site","version":"green"}}}'
k -n ckad-m2-q05 get endpointslices -l kubernetes.io/service-name=site
curlpod ckad-m2-q05 http://site/ 2>/dev/null | tee /opt/ckad-m2/q5.txt
\`\`\`

\`2>/dev/null\` bỏ dòng \`pod "probe" deleted\` của \`--rm\`, để \`q5.txt\` chỉ có tên Pod. Quay lại blue: đặt \`version\` về \`blue\`.

Chấm: đã kiểm \`app-green\` 2/2 Ready trước khi chuyển (1), selector của Service gồm \`version=green\` và \`app=site\` (2), endpoint của Service chỉ là các Pod green (1), \`app-blue\` còn nguyên 2 replica để quay lại (1), \`q5.txt\` có tên Pod bắt đầu bằng \`app-green-\` (1).`,
      },
      {
        id: "q6",
        domain: "deployment",
        weight: 7,
        context: "namespace ckad-m2-q06",
        text: `${M2_ALL}

**Chuẩn bị:** release podinfo bản 6.16.0.

\`\`\`bash
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
helm install web podinfo/podinfo --version 6.16.0 -n ckad-m2-q06 --create-namespace \\
  --set replicaCount=1 \\
  --set resources.requests.cpu=10m,resources.requests.memory=16Mi \\
  --set resources.limits.cpu=50m,resources.limits.memory=64Mi
\`\`\`

Với release \`web\` trong \`ckad-m2-q06\`:

1. Viết \`/opt/ckad-m2/q6/values.yaml\` với \`replicaCount: 2\` và \`ui.message: "v2"\`.
2. Nâng cấp release lên chart \`6.17.0\` bằng \`helm upgrade -f /opt/ckad-m2/q6/values.yaml\` (giữ resources hiện có bằng \`--reset-then-reuse-values\`, hay khai lại bằng \`--set\`; đừng dùng \`--reuse-values\`: khi đổi phiên bản chart nó mang theo giá trị đã tính của chart cũ nên mất mặc định mới của 6.17.0), chờ xong.
3. Bản mới không đạt yêu cầu: quay về **revision 1** bằng Helm.
4. Ghi \`helm history\` của release vào \`/opt/ckad-m2/q6.txt\`.`,
        solution: `Thời gian mục tiêu: **7 phút**.

\`helm upgrade\` mặc định **không** giữ giá trị \`--set\` của lần trước (chỉ giá trị trong chart và trong \`-f\` mới); \`--reset-then-reuse-values\` đặt lại về mặc định của chart mới rồi mới chồng giá trị đã ghi đè và \`-f\` lên, còn \`--reuse-values\` mang theo giá trị đã tính của chart 6.16.0 nên làm mất mặc định mới của 6.17.0 khi nâng chart. \`helm rollback\` tạo revision **mới** (3) mang nội dung của revision 1, không xoá revision 2.

\`\`\`bash
mkdir -p /opt/ckad-m2/q6
cat > /opt/ckad-m2/q6/values.yaml <<'EOF'
replicaCount: 2
ui:
  message: "v2"
EOF
helm upgrade web podinfo/podinfo --version 6.17.0 -n ckad-m2-q06 --reset-then-reuse-values -f /opt/ckad-m2/q6/values.yaml
k -n ckad-m2-q06 rollout status deploy/web-podinfo
helm -n ckad-m2-q06 history web
helm rollback web 1 -n ckad-m2-q06
k -n ckad-m2-q06 rollout status deploy/web-podinfo
helm -n ckad-m2-q06 history web > /opt/ckad-m2/q6.txt
cat /opt/ckad-m2/q6.txt
k -n ckad-m2-q06 get deploy web-podinfo
\`\`\`

Sau rollback \`helm list\` ghi \`REVISION 3\`, \`CHART podinfo-6.16.0\`, và Deployment về 1 replica (giá trị của revision 1).

Chấm: \`values.yaml\` có \`replicaCount: 2\` và \`ui.message\` (1), đã nâng cấp lên chart \`6.17.0\` bằng \`-f\` (revision 2) (2), quay về revision 1 bằng \`helm rollback\` (revision 3, chart \`podinfo-6.16.0\`) (2), Deployment về 1 replica sau rollback (1), \`q6.txt\` là \`helm history\` có ba revision (1).`,
      },
      {
        id: "q7",
        domain: "observability",
        weight: 5,
        context: "namespace ckad-m2-q07; thư mục /opt/ckad-m2/q7",
        text: `${M2_ALL}

**Chuẩn bị:** một manifest viết cho bản Kubernetes cũ.

\`\`\`bash
k create ns ckad-m2-q07
mkdir -p /opt/ckad-m2/q7
cat > /opt/ckad-m2/q7/old.yaml <<'EOF'
apiVersion: batch/v1beta1
kind: CronJob
metadata:
  name: nightly
  namespace: ckad-m2-q07
spec:
  schedule: "30 2 * * *"
  suspend: true
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
          - name: job
            image: busybox:1.37
            command: ["sh", "-c", "echo nightly"]
            resources:
              requests: {cpu: 10m, memory: 16Mi}
              limits: {cpu: 50m, memory: 64Mi}
EOF
\`\`\`

\`k apply -f /opt/ckad-m2/q7/old.yaml\` báo lỗi. Đọc lỗi, tìm phiên bản API cluster đang phục vụ cho \`CronJob\`, và tạo bản đã sửa \`/opt/ckad-m2/q7/new.yaml\` (giữ \`old.yaml\` nguyên), rồi áp nó. CronJob \`nightly\` phải có trong \`ckad-m2-q07\`.`,
        solution: `Thời gian mục tiêu: **4 phút**.

Lỗi \`no matches for kind "CronJob" in version "batch/v1beta1"\` nghĩa là cluster không còn phục vụ phiên bản đó. Hỏi cluster nó phục vụ gì, rồi đổi \`apiVersion\`; với CronJob \`batch/v1beta1\` sang \`batch/v1\` không đổi trường nào khác.

\`\`\`bash
k apply -f /opt/ckad-m2/q7/old.yaml
k api-resources | grep -i cronjob
k explain cronjob | head -3
# Cách 1: tay
sed 's#^apiVersion: batch/v1beta1#apiVersion: batch/v1#' /opt/ckad-m2/q7/old.yaml > /opt/ckad-m2/q7/new.yaml
# Cách 2: kubectl convert (plugin, nếu đã cài)
# kubectl convert -f /opt/ckad-m2/q7/old.yaml --output-version batch/v1 > /opt/ckad-m2/q7/new.yaml
head -2 /opt/ckad-m2/q7/new.yaml
k apply -f /opt/ckad-m2/q7/new.yaml
k -n ckad-m2-q07 get cronjob nightly
\`\`\`

\`kubectl convert\` thêm trường mặc định và đôi khi để lại \`status: {}\`; xoá chúng nếu cần. Đổi tay một dòng thường nhanh hơn khi chỉ \`apiVersion\` đổi.

Chấm: đọc lỗi và xác định \`batch/v1\` là phiên bản đang phục vụ (nhìn bằng chứng ở \`api-resources\`) (1), \`new.yaml\` có \`apiVersion: batch/v1\` (2), \`old.yaml\` còn nguyên \`batch/v1beta1\` (1), CronJob \`nightly\` tồn tại trong \`ckad-m2-q07\` (1).`,
      },
      {
        id: "q8",
        domain: "observability",
        weight: 5,
        context: "namespace ckad-m2-q08",
        text: `${M2_ALL}

**Chuẩn bị:** một rollout bị kẹt. Chạy khối này, đợi khoảng 30 giây rồi bắt đầu.

\`\`\`bash
k create ns ckad-m2-q08
k -n ckad-m2-q08 create deploy web --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 -- /agnhost serve-hostname --port 8080
k -n ckad-m2-q08 set resources deploy web $R
k -n ckad-m2-q08 patch deploy web --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/readinessProbe","value":{"httpGet":{"path":"/","port":8080},"periodSeconds":5}}]'
k -n ckad-m2-q08 rollout status deploy/web
k -n ckad-m2-q08 patch deploy web --type=json -p '[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":8081}]'
\`\`\`

Deployment \`web\` trong \`ckad-m2-q08\` có Pod mới không bao giờ Ready, nhưng ứng dụng vẫn trả lời qua các Pod cũ. Làm theo thứ tự:

1. Trước khi sửa, ghi vào \`/opt/ckad-m2/q8.txt\` **thông báo lỗi của probe** (dòng \`Readiness probe failed: …\` trong events của Pod mới).
2. Sửa tận gốc: rollout xong 2/2 Ready. **Không** xoá readinessProbe.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Pod mới \`Running 0/1\`: container chạy, log của nó khoẻ; lý do chỉ ở events (\`describe\`). Thứ tự: lấy bằng chứng, rồi sửa.

\`\`\`bash
k -n ckad-m2-q08 get pod
k -n ckad-m2-q08 rollout status deploy/web --timeout=10s
new=$(k -n ckad-m2-q08 get pod -l app=web --sort-by=.metadata.creationTimestamp -o name | tail -1)
k -n ckad-m2-q08 logs $new --tail=3
k -n ckad-m2-q08 describe $new | grep 'Readiness probe failed' | head -1 > /opt/ckad-m2/q8.txt
cat /opt/ckad-m2/q8.txt
k -n ckad-m2-q08 patch deploy web --type=json -p '[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":8080}]'
k -n ckad-m2-q08 rollout status deploy/web --timeout=120s
\`\`\`

Tệp có dạng \`Warning  Unhealthy … Readiness probe failed: Get "http://…:8081/": … connection refused\`: có cổng 8081 và \`connection refused\`. Cổng đúng là 8080 (\`args\` của app và \`containerPort\`). \`k get events\` cho cùng dòng.

Chấm: \`q8.txt\` có dòng \`Readiness probe failed\` (2), dòng đó nhắc cổng \`8081\` hoặc \`connection refused\` (1), probe được sửa về cổng 8080 và vẫn còn (1), rollout xong 2/2 Ready (1).`,
      },
      {
        id: "q9",
        domain: "observability",
        weight: 5,
        context: "namespace ckad-m2-q09",
        text: `${M2_ALL}

**Chuẩn bị:** một app khởi động chậm bị liveness giết.

\`\`\`bash
k create ns ckad-m2-q09
k apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata: {name: slow, namespace: ckad-m2-q09}
spec:
  replicas: 1
  selector: {matchLabels: {app: slow}}
  template:
    metadata: {labels: {app: slow}}
    spec:
      containers:
      - name: slow
        image: busybox:1.37
        command: ["sh", "-c", "sleep 40; touch /tmp/up; sleep 3600"]
        livenessProbe:
          exec: {command: ["cat", "/tmp/up"]}
          periodSeconds: 5
          failureThreshold: 2
        resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
EOF
\`\`\`

Deployment \`slow\` cần khoảng 40 giây để sẵn sàng (tệp \`/tmp/up\` xuất hiện) và liveness kiểm tệp đó, nên Pod bị khởi động lại liên tục (\`RESTARTS\` tăng). **Giữ** liveness, thêm \`startupProbe\` để app có tối thiểu 60 giây khởi động: cùng lệnh \`cat /tmp/up\`, kiểm mỗi 5 giây. Pod phải chạy ổn định, không tăng thêm \`RESTARTS\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Liveness bắt đầu kiểm ngay: 2 lần hụt cách nhau 5 giây thì container bị giết, lâu trước mốc 40 giây. \`startupProbe\` chặn liveness (và readiness) cho tới khi nó thành công: ngân sách khởi động là \`periodSeconds × failureThreshold\` (5 × 12 = 60 giây).

\`\`\`bash
k -n ckad-m2-q09 get pod
k -n ckad-m2-q09 describe pod -l app=slow | grep -i -A2 'liveness probe failed' | head
k -n ckad-m2-q09 patch deploy slow --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/startupProbe","value":{"exec":{"command":["cat","/tmp/up"]},"periodSeconds":5,"failureThreshold":12}}]'
k -n ckad-m2-q09 rollout status deploy/slow --timeout=120s
sleep 60
k -n ckad-m2-q09 get pod -l app=slow
\`\`\`

\`RESTARTS\` của Pod **mới** là 0 và giữ nguyên sau khi qua mốc 40 giây. Tăng \`initialDelaySeconds\` của liveness cũng làm app sống, nhưng đề đòi \`startupProbe\`: nó không phạt app nhanh.

Chấm: có \`startupProbe\` chạy \`cat /tmp/up\` (2), \`periodSeconds × failureThreshold\` ≥ 60 giây (1), \`livenessProbe\` còn nguyên (1), Pod mới Ready và \`RESTARTS\` không tăng sau 60 giây (1).`,
      },
      {
        id: "q10",
        domain: "environment",
        weight: 7,
        context: "namespace ckad-m2-q10; thư mục /opt/ckad-m2/q10",
        text: `${M2_ALL}

**Chuẩn bị:** một namespace và một manifest chưa đạt chuẩn bảo mật.

\`\`\`bash
k create ns ckad-m2-q10
mkdir -p /opt/ckad-m2/q10
cat > /opt/ckad-m2/q10/pod.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: app
  namespace: ckad-m2-q10
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources:
      requests: {cpu: 10m, memory: 16Mi}
      limits: {cpu: 50m, memory: 64Mi}
EOF
\`\`\`

1. Đặt Pod Security Admission cho namespace \`ckad-m2-q10\` ở mức \`restricted\` với chế độ **enforce**.
2. \`k apply -f /opt/ckad-m2/q10/pod.yaml\` bị từ chối. Đọc lỗi, sửa manifest (lưu thành \`/opt/ckad-m2/q10/pod-fixed.yaml\`, giữ \`pod.yaml\` nguyên) để Pod \`app\` được nhận và Running.`,
        solution: `Thời gian mục tiêu: **7 phút**.

Mức \`restricted\` đòi một bộ trường: lỗi liệt kê chúng (\`allowPrivilegeEscalation != false\`, \`unrestricted capabilities\`, \`runAsNonRoot != true\`, \`seccompProfile\`). Sửa đủ cả bốn một lần, không từng lỗi một.

\`\`\`bash
k label ns ckad-m2-q10 pod-security.kubernetes.io/enforce=restricted
k apply -f /opt/ckad-m2/q10/pod.yaml
cat > /opt/ckad-m2/q10/pod-fixed.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: app
  namespace: ckad-m2-q10
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
    resources:
      requests: {cpu: 10m, memory: 16Mi}
      limits: {cpu: 50m, memory: 64Mi}
EOF
k apply -f /opt/ckad-m2/q10/pod-fixed.yaml
k -n ckad-m2-q10 wait --for=condition=Ready pod/app --timeout=60s
\`\`\`

Nhãn \`pod-security.kubernetes.io/enforce\` chặn Pod mới; \`warn\` và \`audit\` chỉ cảnh báo. Pod đã có từ trước không bị xoá khi đặt nhãn.

Chấm: nhãn \`pod-security.kubernetes.io/enforce=restricted\` trên namespace (2), \`runAsNonRoot: true\` (1), \`seccompProfile.type: RuntimeDefault\` (1), \`allowPrivilegeEscalation: false\` (1), \`capabilities.drop: ["ALL"]\` (1), Pod \`app\` Running (1).`,
      },
      {
        id: "q11",
        domain: "environment",
        weight: 6,
        context: "namespace ckad-m2-q11",
        text: `${M2_ALL}

**Chuẩn bị:** một CRD tối thiểu (bỏ qua nếu cluster đã có CRD \`shopfeatures.shop.example.com\` từ các buổi trước).

\`\`\`bash
k create ns ckad-m2-q11
k apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: shopfeatures.shop.example.com
spec:
  group: shop.example.com
  scope: Namespaced
  names: {plural: shopfeatures, singular: shopfeature, kind: ShopFeature, shortNames: [sf]}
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
              enabled: {type: boolean}
              rolloutPercent: {type: integer, minimum: 0, maximum: 100}
              owner: {type: string}
EOF
k wait --for=condition=Established crd/shopfeatures.shop.example.com --timeout=60s
\`\`\`

1. Tạo tài nguyên \`ShopFeature\` tên \`m2-flag\` trong \`ckad-m2-q11\` với \`enabled: true\`, \`rolloutPercent: 50\`, \`owner: exam\`.
2. Đọc từ chính CRD \`shopfeatures.shop.example.com\` giá trị \`status\` của điều kiện (condition) \`Established\` và ghi **chỉ giá trị đó** vào \`/opt/ckad-m2/q11.txt\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Tài nguyên mở rộng dùng như tài nguyên thường: \`apply\`, \`get\`, \`-o jsonpath\`. CRD tự nó cũng là object có \`status.conditions\`, đọc bằng cùng cú pháp bộ lọc \`[?(@.type=="…")]\`.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: shop.example.com/v1
kind: ShopFeature
metadata: {name: m2-flag, namespace: ckad-m2-q11}
spec:
  enabled: true
  rolloutPercent: 50
  owner: exam
EOF
k -n ckad-m2-q11 get shopfeature m2-flag -o yaml
k get crd shopfeatures.shop.example.com -o jsonpath='{.status.conditions[?(@.type=="Established")].status}' > /opt/ckad-m2/q11.txt
cat /opt/ckad-m2/q11.txt
\`\`\`

Muốn biết các trường của CR: \`k explain shopfeature.spec\`. Giá trị ngoài miền (\`rolloutPercent: 150\`) bị API server từ chối theo schema của CRD.

Chấm: \`ShopFeature\` \`m2-flag\` đúng namespace và nhóm API \`shop.example.com/v1\` (1), \`spec.enabled: true\` (1), \`spec.rolloutPercent: 50\` (1), \`spec.owner: exam\` (1), \`q11.txt\` chứa \`True\` (1), tệp chỉ có giá trị đó (không thêm chữ khác) (1).`,
      },
      {
        id: "q12",
        domain: "environment",
        weight: 6,
        context: "namespace ckad-m2-q12",
        text: `${M2_ALL}

**Chuẩn bị:** \`k create ns ckad-m2-q12\`.

Trong \`ckad-m2-q12\`:

1. Secret \`tls-pin\` **bất biến** (\`immutable: true\`) với \`pin=abc123\`.
2. Pod \`pinned\` (busybox:1.37, \`sleep 3600\`, có resources) mount **chỉ** key \`pin\` thành tệp \`/etc/pin.txt\` (dùng \`subPath\`) mà **không che** phần còn lại của \`/etc\`: \`/etc/passwd\` vẫn phải đọc được.
3. Thử đổi giá trị \`pin\` của Secret và ghi thông báo lỗi nhận được vào \`/opt/ckad-m2/q12.txt\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Mount cả volume vào \`/etc\` sẽ che toàn bộ \`/etc\`; \`subPath\` mount một key vào đúng một đường dẫn tệp. Secret \`immutable\` không đổi được \`data\` (chỉ xoá và tạo lại); tệp mount bằng \`subPath\` cũng không tự cập nhật.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: v1
kind: Secret
metadata: {name: tls-pin, namespace: ckad-m2-q12}
immutable: true
stringData:
  pin: abc123
---
apiVersion: v1
kind: Pod
metadata: {name: pinned, namespace: ckad-m2-q12}
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - {name: pin, mountPath: /etc/pin.txt, subPath: pin}
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
  volumes:
  - name: pin
    secret: {secretName: tls-pin}
EOF
k -n ckad-m2-q12 wait --for=condition=Ready pod/pinned --timeout=60s
k -n ckad-m2-q12 exec pinned -- sh -c 'cat /etc/pin.txt; echo; head -1 /etc/passwd'
k -n ckad-m2-q12 patch secret tls-pin -p '{"stringData":{"pin":"changed"}}' > /opt/ckad-m2/q12.txt 2>&1
cat /opt/ckad-m2/q12.txt
\`\`\`

Thông báo của API server nói trường là bất biến (\`field is immutable when immutable is set\`). \`2>&1\` đưa stderr vào tệp.

Chấm: Secret \`tls-pin\` có \`immutable: true\` và \`pin\` đúng (2), Pod mount key \`pin\` bằng \`subPath\` ở \`/etc/pin.txt\` (2), \`/etc/passwd\` vẫn đọc được và Pod Running (1), \`q12.txt\` có thông báo \`immutable\` của lần đổi giá trị bị từ chối (1).`,
      },
      {
        id: "q13",
        domain: "environment",
        weight: 6,
        context: "namespace ckad-m2-q13; thư mục /opt/ckad-m2/q13",
        text: `${M2_ALL}

**Chuẩn bị:** một LimitRange và một manifest bị từ chối.

\`\`\`bash
k create ns ckad-m2-q13
mkdir -p /opt/ckad-m2/q13
k apply -f - <<'EOF'
apiVersion: v1
kind: LimitRange
metadata: {name: bounds, namespace: ckad-m2-q13}
spec:
  limits:
  - type: Container
    max: {cpu: 50m, memory: 64Mi}
    min: {cpu: 5m, memory: 32Mi}
EOF
cat > /opt/ckad-m2/q13/pod.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: heavy
  namespace: ckad-m2-q13
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources:
      requests: {cpu: 10m, memory: 16Mi}
      limits: {cpu: 200m, memory: 64Mi}
EOF
\`\`\`

\`k apply -f /opt/ckad-m2/q13/pod.yaml\` bị từ chối. Chép **dòng lỗi** của API server vào \`/opt/ckad-m2/q13-error.txt\`, rồi sửa manifest (thành \`/opt/ckad-m2/q13/pod-fixed.yaml\`, giữ \`pod.yaml\` nguyên) sao cho Pod \`heavy\` được nhận và Running, **không đổi LimitRange**.`,
        solution: `Thời gian mục tiêu: **6 phút**.

Lỗi admission của LimitRange liệt kê **mọi** vi phạm trong một thông báo. Có hai: \`limits.cpu\` 200m vượt \`max\` 50m, và \`requests.memory\` 16Mi dưới \`min\` 32Mi. Sửa cả hai trước khi áp lại; sửa từng lỗi một tốn một vòng cho mỗi lỗi.

\`\`\`bash
k apply -f /opt/ckad-m2/q13/pod.yaml 2> /opt/ckad-m2/q13-error.txt
cat /opt/ckad-m2/q13-error.txt
k -n ckad-m2-q13 describe limitrange bounds
sed -e 's/limits: {cpu: 200m, memory: 64Mi}/limits: {cpu: 50m, memory: 64Mi}/' \\
    -e 's/requests: {cpu: 10m, memory: 16Mi}/requests: {cpu: 10m, memory: 32Mi}/' \\
    /opt/ckad-m2/q13/pod.yaml > /opt/ckad-m2/q13/pod-fixed.yaml
k apply -f /opt/ckad-m2/q13/pod-fixed.yaml
k -n ckad-m2-q13 wait --for=condition=Ready pod/heavy --timeout=60s
\`\`\`

Đọc giới hạn bằng \`describe limitrange\`, không đoán: \`Max\`, \`Min\` hiện ngay theo từng loại tài nguyên.

Chấm: \`q13-error.txt\` có dòng lỗi từ chối của API server (nhắc \`maximum cpu\` hoặc \`minimum memory\`) (1), \`limits.cpu\` sửa về ≤ 50m (2), \`requests.memory\` sửa về ≥ 32Mi (2), Pod \`heavy\` Running và LimitRange không bị đổi (1).`,
      },
      {
        id: "q14",
        domain: "networking",
        weight: 6,
        context: "namespace ckad-m2-q14a và ckad-m2-q14b",
        text: `${M2_ALL}

**Chuẩn bị:** hai namespace.

\`\`\`bash
k create ns ckad-m2-q14a
k create ns ckad-m2-q14b
\`\`\`

1. Trong \`ckad-m2-q14a\`, tạo Deployment \`data\` (agnhost \`serve-hostname --port 8080\`, 2 replica, có resources) và Service \`data\` cổng 80 tới cổng 8080.
2. Ghi vào \`/opt/ckad-m2/q14-fqdn.txt\` tên miền **đầy đủ** (FQDN) mà một Pod ở namespace **khác** dùng để gọi Service \`data\`.
3. Từ một Pod tạm trong \`ckad-m2-q14b\`, gọi Service đó **bằng FQDN** và ghi câu trả lời (tên Pod \`data-…\`) vào \`/opt/ckad-m2/q14-reply.txt\`.`,
        solution: `Thời gian mục tiêu: **6 phút**.

DNS của Service: \`<service>.<namespace>.svc.<cluster-domain>\`. Tên ngắn \`data\` chỉ phân giải trong cùng namespace (nhờ dòng \`search\` trong \`/etc/resolv.conf\` của Pod); từ namespace khác cần ít nhất \`data.ckad-m2-q14a\`. Tên miền cụm (mặc định \`cluster.local\`) đọc ở dòng \`search\` của một Pod.

\`\`\`bash
k -n ckad-m2-q14a create deploy data --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 -- /agnhost serve-hostname --port 8080
k -n ckad-m2-q14a set resources deploy data $R
k -n ckad-m2-q14a expose deploy data --port 80 --target-port 8080
k -n ckad-m2-q14a rollout status deploy/data
k -n ckad-m2-q14a get endpointslices -l kubernetes.io/service-name=data
echo 'data.ckad-m2-q14a.svc.cluster.local' > /opt/ckad-m2/q14-fqdn.txt
curlpod ckad-m2-q14b "http://$(cat /opt/ckad-m2/q14-fqdn.txt)/" 2>/dev/null | tee /opt/ckad-m2/q14-reply.txt
\`\`\`

Kiểm tên miền cụm thật bằng \`k -n ckad-m2-q14b run probe --rm -i --restart=Never --image=busybox:1.37 -- cat /etc/resolv.conf\` (có dòng \`search … svc.cluster.local\`); cluster đặt khác \`cluster.local\` thì ghi theo đó.

Chấm: Deployment \`data\` 2 replica đúng image ở \`ckad-m2-q14a\` (1), Service \`data\` cổng 80 tới 8080 với 2 endpoint (1), \`q14-fqdn.txt\` là \`data.ckad-m2-q14a.svc.cluster.local\` (2), Pod tạm ở \`ckad-m2-q14b\` gọi được bằng FQDN (1), \`q14-reply.txt\` có tên Pod \`data-…\` (1).`,
      },
      {
        id: "q15",
        domain: "networking",
        weight: 7,
        context: "namespace ckad-m2-q15a và ckad-m2-q15b",
        text: `${M2_ALL}

Giả định cluster có Ingress controller với IngressClass \`nginx\` và NodePort HTTP \`30080\` (như ingress-nginx cài ở các buổi trước). Nếu cluster của bạn dùng cổng khác, đổi \`30080\` trong lệnh kiểm.

**Chuẩn bị:** hai app ở hai namespace.

\`\`\`bash
for x in a b; do
  k create ns ckad-m2-q15$x
  k -n ckad-m2-q15$x create deploy app-$x --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=1 -- /agnhost serve-hostname --port 8080
  k -n ckad-m2-q15$x set resources deploy app-$x $R
  k -n ckad-m2-q15$x expose deploy app-$x --name=app --port 80 --target-port 8080
done
k -n ckad-m2-q15a rollout status deploy/app-a
k -n ckad-m2-q15b rollout status deploy/app-b
\`\`\`

Cho cả hai app dùng chung **một host** \`m2.local\` qua IngressClass \`nginx\`: đường dẫn \`/a\` tới Service \`app\` của \`ckad-m2-q15a\`, đường dẫn \`/b\` tới Service \`app\` của \`ckad-m2-q15b\` (kiểu \`Prefix\`). Mỗi Ingress chỉ trỏ được Service cùng namespace, nên cần hai Ingress (đặt tên \`app\` ở mỗi namespace). Kiểm bằng \`curl\` tới NodePort \`30080\` với header \`Host: m2.local\`: \`/a\` phải trả tên Pod \`app-a-…\`, \`/b\` tên Pod \`app-b-…\`.`,
        solution: `Thời gian mục tiêu: **7 phút**.

Một Ingress chỉ tham chiếu Service cùng namespace (\`backend.service.name\` không có trường namespace). Hai Ingress cùng host và class khác path được controller gộp thành một cấu hình nginx duy nhất. App trả lời ở mọi path nên không cần viết lại đường dẫn.

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: {name: app, namespace: ckad-m2-q15a}
spec:
  ingressClassName: nginx
  rules:
  - host: m2.local
    http:
      paths:
      - path: /a
        pathType: Prefix
        backend:
          service:
            name: app
            port: {number: 80}
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: {name: app, namespace: ckad-m2-q15b}
spec:
  ingressClassName: nginx
  rules:
  - host: m2.local
    http:
      paths:
      - path: /b
        pathType: Prefix
        backend:
          service:
            name: app
            port: {number: 80}
EOF
k get ingress -A | grep m2.local
node=$(k get node -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
curl -s -H 'Host: m2.local' http://$node:30080/a; echo
curl -s -H 'Host: m2.local' http://$node:30080/b; echo
\`\`\`

Một đường dẫn trả 503 hay 404 nghĩa là backend sai: \`k describe ingress app -n <ns>\` ghi backend và có endpoint hay không.

Chấm: Ingress \`app\` ở \`ckad-m2-q15a\` với \`/a\` Prefix tới Service \`app:80\` (2), Ingress \`app\` ở \`ckad-m2-q15b\` với \`/b\` Prefix tới Service \`app:80\` (2), cả hai có \`ingressClassName: nginx\` và host \`m2.local\` (1), \`curl /a\` ra Pod \`app-a-…\` (1), \`curl /b\` ra Pod \`app-b-…\` (1).`,
      },
      {
        id: "q16",
        domain: "networking",
        weight: 7,
        context: "namespace ckad-m2-q16",
        text: `${M2_ALL}

Cần CNI có thực thi NetworkPolicy, và DNS của cluster (CoreDNS trong \`kube-system\`).

**Chuẩn bị:** một client và hai backend.

\`\`\`bash
k create ns ckad-m2-q16
k apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata: {name: client, namespace: ckad-m2-q16, labels: {app: client}}
spec:
  containers:
  - name: c
    image: curlimages/curl:8.23.0
    command: ["sleep", "3600"]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Pod
metadata: {name: backend, namespace: ckad-m2-q16, labels: {app: backend}}
spec:
  containers:
  - name: b
    image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
    args: ["serve-hostname", "--port", "8080"]
    ports: [{containerPort: 8080}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Pod
metadata: {name: other, namespace: ckad-m2-q16, labels: {app: other}}
spec:
  containers:
  - name: o
    image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
    args: ["serve-hostname", "--port", "8080"]
    ports: [{containerPort: 8080}]
    resources: {requests: {cpu: 10m, memory: 16Mi}, limits: {cpu: 50m, memory: 64Mi}}
---
apiVersion: v1
kind: Service
metadata: {name: backend, namespace: ckad-m2-q16}
spec:
  selector: {app: backend}
  ports: [{port: 80, targetPort: 8080}]
---
apiVersion: v1
kind: Service
metadata: {name: other, namespace: ckad-m2-q16}
spec:
  selector: {app: other}
  ports: [{port: 80, targetPort: 8080}]
EOF
k -n ckad-m2-q16 wait --for=condition=Ready pod --all --timeout=90s
\`\`\`

Tạo NetworkPolicy \`client-egress\` trong \`ckad-m2-q16\` cho Pod \`app=client\` chỉ được đi **ra**:

- DNS tới CoreDNS trong namespace \`kube-system\` (cổng 53, cả UDP lẫn TCP);
- Pod \`app=backend\` cùng namespace, cổng TCP 8080.

Mọi thứ khác bị chặn. Kiểm từ \`client\`: \`curl -m 3 http://backend\` trả tên Pod; \`curl -m 3 http://other\` hết giờ (tên phân giải được nhưng kết nối bị chặn).`,
        solution: `Thời gian mục tiêu: **7 phút**.

Policy egress chặn **mọi** đích không được liệt kê, kể cả DNS: thiếu rule DNS thì \`curl http://backend\` hỏng ở bước phân giải tên chứ không phải bước kết nối. Chọn namespace \`kube-system\` bằng nhãn tự gắn \`kubernetes.io/metadata.name\`. Cổng trong \`ports\` là cổng của Pod đích (8080), không phải cổng của Service (80).

\`\`\`bash
k apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: client-egress, namespace: ckad-m2-q16}
spec:
  podSelector: {matchLabels: {app: client}}
  policyTypes: [Egress]
  egress:
  - to:
    - namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: kube-system}}
    ports:
    - {protocol: UDP, port: 53}
    - {protocol: TCP, port: 53}
  - to:
    - podSelector: {matchLabels: {app: backend}}
    ports:
    - {protocol: TCP, port: 8080}
EOF
k -n ckad-m2-q16 exec client -- curl -sS -m 3 http://backend; echo
k -n ckad-m2-q16 exec client -- curl -sS -m 3 http://other; echo "rc=$?"
\`\`\`

Lệnh thứ hai báo \`Connection timed out\` sau 3 giây: tên \`other\` vẫn phân giải (DNS được mở) nhưng gói tin tới Pod \`other\` bị bỏ.

Chấm: \`podSelector\` chọn \`app=client\` và \`policyTypes\` có \`Egress\` (1), rule DNS tới \`kube-system\` bằng \`namespaceSelector\` cổng 53 UDP và TCP (2), rule tới \`app=backend\` cổng TCP 8080 (2), \`curl http://backend\` ra tên Pod \`backend\` (1), \`curl http://other\` hết giờ (1).`,
      },
    ],
  },
];
