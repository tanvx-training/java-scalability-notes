// Ngân hàng đề — danh mục kỳ thi: domain, tỷ trọng và năng lực theo curriculum chính thức.
//
// CKA và CKAD lấy thẳng từ chương trình thực hành (data/practice/<id>/program.js) để curriculum chỉ
// khai một nơi. CKS chưa có chương trình thực hành nên khai ở đây.
//
// CKS đối chiếu ngày 2026-12-23 với trang kỳ thi của Linux Foundation (đề chạy Kubernetes v1.37)
// và github.com/cncf/curriculum (CKS_Curriculum.pdf, bản v1.37). Trang kỳ thi không ghi điểm đậu;
// 67% lấy theo data/kubernetes/certs.js của dự án, chưa đối chiếu lại với nguồn chính thức.

import { program as cka } from "../practice/cka/program.js";
import { program as ckad } from "../practice/ckad/program.js";

const cks = {
  k8sVersion: "1.37",
  curriculum: {
    version: "1.37",
    href: "https://github.com/cncf/curriculum/blob/master/CKS_Curriculum.pdf",
    checkedOn: "2026-12-23",
  },
  infoHref: "https://training.linuxfoundation.org/certification/certified-kubernetes-security-specialist/",
  passPct: 67,
  durationMin: 120,
  domains: [
    { id: "setup", label: "Cluster Setup", weight: 15 },
    { id: "hardening", label: "Cluster Hardening", weight: 15 },
    { id: "system", label: "System Hardening", weight: 10 },
    { id: "microservice", label: "Minimize Microservice Vulnerabilities", weight: 20 },
    { id: "supply", label: "Supply Chain Security", weight: 20 },
    { id: "runtime", label: "Monitoring, Logging and Runtime Security", weight: 20 },
  ],
  competencies: [
    { id: "cs-netpol", domain: "setup", text: "Use Network security policies to restrict cluster level access" },
    { id: "cs-cis", domain: "setup", text: "Use CIS benchmark to review the security configuration of Kubernetes components (etcd, kubelet, kubedns, kubeapi)" },
    { id: "cs-ingress-tls", domain: "setup", text: "Properly set up Ingress with TLS" },
    { id: "cs-metadata", domain: "setup", text: "Protect node metadata and endpoints" },
    { id: "cs-binaries", domain: "setup", text: "Verify platform binaries before deploying" },
    { id: "ch-rbac", domain: "hardening", text: "Use Role Based Access Controls to minimize exposure" },
    { id: "ch-sa", domain: "hardening", text: "Exercise caution in using service accounts e.g. disable defaults, minimize permissions on newly created ones" },
    { id: "ch-api", domain: "hardening", text: "Restrict access to Kubernetes API" },
    { id: "ch-upgrade", domain: "hardening", text: "Upgrade Kubernetes to avoid vulnerabilities" },
    { id: "sh-footprint", domain: "system", text: "Minimize host OS footprint (reduce attack surface)" },
    { id: "sh-iam", domain: "system", text: "Using least-privilege identity and access management" },
    { id: "sh-network", domain: "system", text: "Minimize external access to the network" },
    { id: "sh-kernel", domain: "system", text: "Appropriately use kernel hardening tools such as AppArmor, seccomp" },
    { id: "mv-pss", domain: "microservice", text: "Use appropriate pod security standards" },
    { id: "mv-secrets", domain: "microservice", text: "Manage Kubernetes secrets" },
    { id: "mv-isolation", domain: "microservice", text: "Understand and implement isolation techniques (multi-tenancy, sandboxed containers, etc.)" },
    { id: "mv-encryption", domain: "microservice", text: "Implement Pod-to-Pod encryption (Cilium, Istio)" },
    { id: "sc-image", domain: "supply", text: "Minimize base image footprint" },
    { id: "sc-sbom", domain: "supply", text: "Understand your supply chain (e.g. SBOM, CI/CD, artifact repositories)" },
    { id: "sc-registry", domain: "supply", text: "Secure your supply chain (permitted registries, sign and validate artifacts, etc.)" },
    { id: "sc-static", domain: "supply", text: "Perform static analysis of user workloads and container images (e.g. Kubesec, KubeLinter)" },
    { id: "rt-behavior", domain: "runtime", text: "Perform behavioral analytics to detect malicious activities" },
    { id: "rt-threats", domain: "runtime", text: "Detect threats within physical infrastructure, apps, networks, data, users and workloads" },
    { id: "rt-attack", domain: "runtime", text: "Investigate and identify phases of attack and bad actors within the environment" },
    { id: "rt-immutable", domain: "runtime", text: "Ensure immutability of containers at runtime" },
    { id: "rt-audit", domain: "runtime", text: "Use Kubernetes audit logs to monitor access" },
  ],
};

// Chủ đề của "Thử thách theo chủ đề": mỗi chủ đề gom vài năng lực gần nhau. Mọi năng lực của một kỳ thi
// phải thuộc đúng một chủ đề (check-data B3). `id` là khoá lưu thành tích: đặt một lần, không đổi.
const topic = (id, title, comps) => ({ id, title, comps });

const CKAD_TOPICS = [
  topic("workloads", "Workload và Pod nhiều container", ["de-workload", "de-multi"]),
  topic("images-volumes", "Image và volume", ["de-image", "de-volumes"]),
  topic("rollout", "Rollout và chiến lược triển khai", ["dp-strategy", "dp-rolling"]),
  topic("helm-kustomize", "Helm và Kustomize", ["dp-helm", "dp-kustomize"]),
  topic("observe", "Probe, log và debug", ["ob-probes", "ob-logs", "ob-debug", "ob-cli", "ob-deprecation"]),
  topic("config", "ConfigMap và Secret", ["en-configmap", "en-secret"]),
  topic("security", "ServiceAccount, RBAC và SecurityContext", ["en-sa", "en-authz", "en-security"]),
  topic("resources", "Tài nguyên, quota và CRD", ["en-resources", "en-quota", "en-crd"]),
  topic("services", "Service", ["nw-svc"]),
  topic("ingress", "Ingress", ["nw-ingress"]),
  topic("netpol", "NetworkPolicy", ["nw-netpol"]),
];

const CKA_TOPICS = [
  topic("rbac", "RBAC", ["ar-rbac"]),
  topic("kubeadm", "kubeadm và vòng đời cluster", ["ar-infra", "ar-kubeadm", "ar-lifecycle", "ar-ha"]),
  topic("extend", "Helm, Kustomize, CRD và giao diện mở rộng", ["ar-helm-kustomize", "ar-crd", "ar-ext"]),
  topic("workloads", "Deployment, cấu hình và tự phục hồi", ["wl-deploy-rollout", "wl-config", "wl-selfheal"]),
  topic("scheduling", "Lập lịch và autoscaling", ["wl-admission-sched", "wl-autoscale"]),
  topic("services", "Service, DNS và kết nối giữa Pod", ["nw-svc", "nw-dns", "nw-pod-conn"]),
  topic("ingress-gateway", "Ingress và Gateway API", ["nw-ingress", "nw-gateway"]),
  topic("netpol", "NetworkPolicy", ["nw-netpol"]),
  topic("storage", "Lưu trữ", ["st-sc-dynamic", "st-volume-types", "st-pv-pvc"]),
  topic("ts-nodes", "Sự cố node", ["ts-nodes"]),
  topic("ts-components", "Sự cố control plane", ["ts-components"]),
  topic("ts-net", "Sự cố Service và mạng", ["ts-net"]),
  topic("ts-observe", "Giám sát và log", ["ts-monitor", "ts-logs"]),
];

const CKS_TOPICS = [
  topic("netpol-tls", "NetworkPolicy và Ingress TLS", ["cs-netpol", "cs-ingress-tls"]),
  topic("cis", "CIS benchmark, metadata và kiểm binary", ["cs-cis", "cs-metadata", "cs-binaries"]),
  topic("rbac-sa", "RBAC và ServiceAccount", ["ch-rbac", "ch-sa"]),
  topic("api", "API server và nâng cấp", ["ch-api", "ch-upgrade"]),
  topic("host", "Làm cứng hệ điều hành", ["sh-footprint", "sh-iam", "sh-network", "sh-kernel"]),
  topic("pss", "Pod Security Standards và cô lập", ["mv-pss", "mv-isolation"]),
  topic("secrets", "Secret và mã hoá giữa các Pod", ["mv-secrets", "mv-encryption"]),
  topic("images", "Image, SBOM và registry", ["sc-image", "sc-sbom", "sc-registry"]),
  topic("static", "Phân tích tĩnh", ["sc-static"]),
  topic("falco", "Falco và điều tra tấn công", ["rt-behavior", "rt-threats", "rt-attack"]),
  topic("audit", "Audit log và container bất biến", ["rt-audit", "rt-immutable"]),
];

const cert = (id, label, name, exam, topics) => ({ id, label, name, exam, topics });

export const BANK_CERTS = [
  cert("ckad", "CKAD", "Certified Kubernetes Application Developer", ckad.exam, CKAD_TOPICS),
  cert("cka", "CKA", "Certified Kubernetes Administrator", cka.exam, CKA_TOPICS),
  cert("cks", "CKS", "Certified Kubernetes Security Specialist", cks, CKS_TOPICS),
];

export const bankCert = (id) => BANK_CERTS.find((c) => c.id === id) ?? null;
