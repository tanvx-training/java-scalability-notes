// Danh mục kỹ năng mới của chương trình CKAD (17 buổi khung d01–d17). Mỗi kỹ năng được HỌC ở đúng một buổi.
// kind: command | yaml | procedure | concept | docs | path
// area: kubernetes (k-) | container (ct-) | exam (ex-)

export const skills = [
  // ── d01 Container image ──
  { id: "ct-dockerfile-write", kind: "yaml", area: "container", label: "Dockerfile: FROM, COPY, RUN, USER, ENTRYPOINT cho service Spring Boot" },
  { id: "ct-podman-build-save", kind: "command", area: "container", label: "podman build -t shop/catalog:1.1 . && podman save -o catalog.tar shop/catalog:1.1" },
  { id: "ct-ctr-import", kind: "command", area: "container", label: "sudo ctr -n k8s.io images import catalog.tar — nạp image vào containerd" },
  { id: "ct-multistage-build", kind: "yaml", area: "container", label: "Dockerfile multi-stage: stage build rồi COPY --from=build sang image chạy" },
  { id: "ct-nonroot-user", kind: "procedure", area: "container", label: "Đổi image sang user non-root: USER 10001 và kiểm bằng `id` trong container" },

  // ── d02 Multi-container ──
  { id: "k-init-container", kind: "yaml", area: "kubernetes", label: "spec.initContainers: chờ phụ thuộc rồi mới chạy container chính" },
  { id: "k-sidecar-native", kind: "yaml", area: "kubernetes", label: "initContainers[].restartPolicy: Always — sidecar native" },
  { id: "k-shared-emptydir", kind: "yaml", area: "kubernetes", label: "emptyDir gắn chung cho hai container để chia dữ liệu" },
  { id: "k-adapter-ambassador", kind: "concept", area: "kubernetes", label: "Mẫu adapter (chuẩn hoá đầu ra) và ambassador (đại diện kết nối ra ngoài)" },

  // ── d03 Workload và Job ──
  { id: "k-pick-workload", kind: "concept", area: "kubernetes", label: "Chọn Deployment, StatefulSet, DaemonSet, Job hay CronJob theo mô tả bài toán" },
  { id: "k-job-completions", kind: "yaml", area: "kubernetes", label: "Job: completions, parallelism, backoffLimit" },
  { id: "k-job-indexed", kind: "yaml", area: "kubernetes", label: "Job completionMode: Indexed và biến JOB_COMPLETION_INDEX" },
  { id: "k-job-deadline-ttl", kind: "yaml", area: "kubernetes", label: "Job: activeDeadlineSeconds và ttlSecondsAfterFinished" },
  { id: "k-cronjob-policy", kind: "yaml", area: "kubernetes", label: "CronJob: concurrencyPolicy, suspend, successfulJobsHistoryLimit; kubectl create job --from=cronjob/<tên>" },

  // ── d04 Volume tạm và projected ──
  { id: "k-emptydir-memory", kind: "yaml", area: "kubernetes", label: "emptyDir: medium: Memory và sizeLimit" },
  { id: "k-ephemeral-volume", kind: "yaml", area: "kubernetes", label: "Generic ephemeral volume: volumeClaimTemplate trong spec.volumes[].ephemeral" },
  { id: "k-projected-volume", kind: "yaml", area: "kubernetes", label: "projected volume: configMap, secret, downwardAPI và serviceAccountToken trong một mount" },
  { id: "k-downward-api", kind: "yaml", area: "kubernetes", label: "env[].valueFrom.fieldRef (metadata.name, status.podIP) và resourceFieldRef" },

  // ── d05 Deployment strategy ──
  { id: "k-bluegreen-selector", kind: "procedure", area: "kubernetes", label: "Blue/green: hai Deployment, đổi selector của Service sang bản mới" },
  { id: "k-canary-replicas", kind: "procedure", area: "kubernetes", label: "Canary: bản mới ít replica hơn dưới cùng label của Service" },
  { id: "k-surge-unavailable", kind: "yaml", area: "kubernetes", label: "strategy.rollingUpdate: maxSurge và maxUnavailable" },
  { id: "k-rollout-pause", kind: "command", area: "kubernetes", label: "kubectl rollout pause|resume deployment/<tên>" },

  // ── d06 Helm và Kustomize ──
  { id: "k-helm-install-values", kind: "command", area: "kubernetes", label: "helm repo add; helm search repo; helm install <tên> <chart> --set k=v -f values.yaml" },
  { id: "k-helm-rollback-template", kind: "command", area: "kubernetes", label: "helm upgrade, helm rollback <tên> <rev>, helm template" },
  { id: "k-kustomize-patches", kind: "yaml", area: "kubernetes", label: "kustomization.yaml: resources, patches, images; kubectl apply -k <thư mục>" },
  { id: "k-kustomize-generator", kind: "yaml", area: "kubernetes", label: "configMapGenerator và secretGenerator trong kustomization.yaml" },

  // ── d07 API deprecation ──
  { id: "k-api-versions", kind: "command", area: "kubernetes", label: "kubectl api-resources; kubectl api-versions" },
  { id: "k-explain-api", kind: "command", area: "kubernetes", label: "kubectl explain <resource>.spec --recursive" },
  { id: "k-kubectl-convert", kind: "command", area: "kubernetes", label: "kubectl convert -f cu.yaml --output-version <group/version>" },

  // ── d08 Probe và debug ──
  { id: "k-probe-startup", kind: "yaml", area: "kubernetes", label: "startupProbe cho app khởi động chậm, đi trước liveness và readiness" },
  { id: "k-probe-grpc-exec", kind: "yaml", area: "kubernetes", label: "Probe kiểu exec, tcpSocket và grpc" },
  { id: "k-logs-previous", kind: "command", area: "kubernetes", label: "kubectl logs -p; kubectl logs --all-containers; kubectl logs -c <container>" },
  { id: "k-kubectl-debug", kind: "command", area: "kubernetes", label: "kubectl debug -it <pod> --image=busybox --target=<container>; kubectl debug --copy-to" },
  { id: "k-events-sorted", kind: "command", area: "kubernetes", label: "kubectl get events --sort-by=.lastTimestamp" },

  // ── d09 SecurityContext ──
  { id: "k-securitycontext-pod", kind: "yaml", area: "kubernetes", label: "spec.securityContext: runAsUser, runAsGroup, runAsNonRoot, fsGroup" },
  { id: "k-securitycontext-container", kind: "yaml", area: "kubernetes", label: "container securityContext: readOnlyRootFilesystem, allowPrivilegeEscalation: false" },
  { id: "k-capabilities", kind: "yaml", area: "kubernetes", label: "securityContext.capabilities: drop [ALL], add [NET_BIND_SERVICE]; seccompProfile: RuntimeDefault" },
  { id: "k-psa-labels", kind: "command", area: "kubernetes", label: "kubectl label ns <ns> pod-security.kubernetes.io/enforce=restricted" },

  // ── d10 ServiceAccount và authz ──
  { id: "k-sa-token-automount", kind: "yaml", area: "kubernetes", label: "ServiceAccount, spec.serviceAccountName, automountServiceAccountToken: false" },
  { id: "k-auth-can-i-as", kind: "command", area: "kubernetes", label: "kubectl auth can-i get pods --as system:serviceaccount:<ns>:<tên>" },
  { id: "k-role-minimal", kind: "command", area: "kubernetes", label: "kubectl create role/rolebinding với đúng verb và resource cần" },
  { id: "k-admission-errors", kind: "concept", area: "kubernetes", label: "Đọc lỗi từ chối admission: PSA, ResourceQuota, LimitRange" },

  // ── d11 ConfigMap, Secret, resources ──
  { id: "k-cm-from-file", kind: "command", area: "kubernetes", label: "kubectl create configmap --from-literal | --from-file | --from-env-file" },
  { id: "k-secret-envfrom", kind: "yaml", area: "kubernetes", label: "envFrom và env[].valueFrom.secretKeyRef; kubectl create secret generic" },
  { id: "k-subpath-immutable", kind: "yaml", area: "kubernetes", label: "volumeMounts[].subPath, items của volume và immutable: true" },
  { id: "k-quota-new-namespace", kind: "command", area: "kubernetes", label: "kubectl create quota; LimitRange; requests và limits ở namespace mới" },

  // ── d12 CRD ──
  { id: "k-cr-discover", kind: "command", area: "kubernetes", label: "kubectl api-resources --api-group=<nhóm>; kubectl get crd" },
  { id: "k-cr-create-edit", kind: "yaml", area: "kubernetes", label: "Viết và sửa một CR (Certificate, ShopFeature) sau khi `explain` spec" },
  { id: "k-cr-status-events", kind: "command", area: "kubernetes", label: "kubectl describe <cr> để đọc status.conditions và events của operator" },

  // ── d13 Mạng ──
  { id: "k-svc-selector-fix", kind: "procedure", area: "kubernetes", label: "Sửa Service: so selector với `--show-labels`, kiểm `get endpoints`" },
  { id: "k-ingress-host-path", kind: "yaml", area: "kubernetes", label: "Ingress: rules[].host, paths[].pathType, backend.service.name và port" },
  { id: "k-netpol-one-pair", kind: "yaml", area: "kubernetes", label: "NetworkPolicy: podSelector, ingress.from, egress.to và cổng 53 cho DNS" },
  { id: "k-cross-ns-dns", kind: "command", area: "kubernetes", label: "curl <svc>.<ns>.svc.cluster.local từ Pod ở namespace khác" },

  // ── d14 Kỹ năng phòng thi ──
  { id: "ex-imperative-dryrun", kind: "command", area: "exam", label: "kubectl run|create|expose ... --dry-run=client -o yaml > tep.yaml" },
  { id: "ex-explain-fields", kind: "command", area: "exam", label: "kubectl explain pod.spec.containers.securityContext" },
  { id: "ex-context-namespace", kind: "command", area: "exam", label: "kubectl config use-context; kubectl config set-context --current --namespace=<ns>" },
  { id: "ex-docs-lookup", kind: "docs", area: "exam", label: "Tra kubernetes.io/docs nhanh: tìm đúng trang task và copy mẫu YAML" },

  // ── d15 Sự cố ──
  { id: "k-triage-order", kind: "procedure", area: "kubernetes", label: "Thứ tự triage: get pod, describe, logs, events, rồi mới sửa" },
  { id: "k-find-hidden-fault", kind: "procedure", area: "kubernetes", label: "Tìm lỗi ẩn: image sai, probe sai, selector lệch, Secret thiếu key, quota hoặc policy chặn" },
];
