# Phụ lục B. Hướng dẫn ôn thi

Cuốn sách này bao quát tất cả các mục tiêu liên quan đến kỳ thi, và còn nhiều hơn thế. Các bảng trong phụ lục này ánh xạ từng mục tiêu của đề thi tới chương tương ứng trong sách. Ngoài ra, bạn cũng sẽ tìm thấy tham chiếu tới tài liệu Kubernetes. Một số mục tiêu nền tảng quan trọng đối với kỳ thi, chẳng hạn như Pod và namespace, không được liệt kê rõ ràng trong chương trình thi (curriculum); tuy nhiên, sách vẫn đề cập đến chúng. Bạn có thể dùng bảng ánh xạ này làm tài liệu tham khảo để ôn lại chi tiết hơn từng mục tiêu cụ thể.

## Application Design and Build (Thiết kế và build ứng dụng)

| Mục tiêu đề thi | Chương | Tài liệu tham khảo | Tutorial |
|---|---|---|---|
| Define, build, and modify container images (Định nghĩa, build và chỉnh sửa container image) | Chương 4 | Containers | N/A |
| Understand Jobs and CronJobs (Hiểu về Job và CronJob) | Chương 6 | Job, CronJob | Indexed Job for Parallel Processing with Static Work Assignment, Automatic Cleanup for Finished Jobs, Running Automated Tasks with a CronJob |
| Understand multi-container Pod design patterns (Hiểu các design pattern cho multi-container Pod) | Chương 8 | Init Containers, How Pods manage multiple containers | N/A |
| Utilize persistent and ephemeral volumes (Sử dụng persistent volume và ephemeral volume) | Chương 7 | Ephemeral Volumes, Persistent Volumes, Storage Classes | N/A |

## Application Deployment (Triển khai ứng dụng)

| Mục tiêu đề thi | Chương | Tài liệu tham khảo | Tutorial |
|---|---|---|---|
| Use Kubernetes primitives to implement common deployment strategies (Dùng các primitive của Kubernetes để triển khai các deployment strategy phổ biến) | Chương 11 | Deployment Spec Strategy, Canary Deployment | Zero-downtime Deployment in Kubernetes with Jenkins |
| Understand Deployments and how to perform rolling updates (Hiểu về Deployment và cách thực hiện rolling update) | Chương 10 | Deployments | Using kubectl to Create a Deployment, Performing a Rolling Update, Running Multiple Instances of Your App |
| Use the Helm package manager to deploy existing packages (Dùng trình quản lý package Helm để triển khai các package có sẵn) | Chương 12 | Helm Project | Helm Charts: making it simple to package and deploy common applications on Kubernetes |

## Application Observability and Maintenance (Khả năng quan sát và bảo trì ứng dụng)

| Mục tiêu đề thi | Chương | Tài liệu tham khảo | Tutorial |
|---|---|---|---|
| Understand API deprecations (Hiểu về API deprecation) | Chương 13 | Kubernetes Deprecation Policy, Deprecated API Migration Guide | N/A |
| Implement probes and health checks (Triển khai probe và health check) | Chương 14 | Container probes | Configure Liveness, Readiness and Startup Probes |
| Use provided tools to monitor Kubernetes applications (Dùng các công cụ được cung cấp để giám sát ứng dụng Kubernetes) | Chương 15 | Metrics Server Project | Metrics Server |
| Utilize container logs (Sử dụng logs của container) | Chương 15 | Interacting with running Pods | Examining Pod Logs |
| Debugging in Kubernetes (Debug trong Kubernetes) | Chương 15 | N/A | Troubleshooting Applications, Debug Running Pods, Debug Pods, Use Port Forwarding to Access Applications in a Cluster |

## Application Environment, Configuration, and Security (Môi trường, cấu hình và bảo mật ứng dụng)

| Mục tiêu đề thi | Chương | Tài liệu tham khảo | Tutorial |
|---|---|---|---|
| Discover and use resources that extend Kubernetes (CRD) (Tìm hiểu và sử dụng các resource mở rộng Kubernetes (CRD)) | Chương 16 | Custom Resources | Use Custom Resources |
| Understand authentication, authorization and admission control (Hiểu về authentication, authorization và admission control) | Chương 17 | Controlling Access to the Kubernetes API, Authenticating, Using RBAC Authorization, Admission Controllers Reference | N/A |
| Understand and defining resource requirements, limits and quotas (Hiểu và định nghĩa resource requirement, limit và quota) | Chương 18 | Resource Management for Pods and Containers, Limit Ranges, Resource Quotas | N/A |
| Understand ConfigMaps (Hiểu về ConfigMap) | Chương 19 | ConfigMaps | Configure a Pod to Use a ConfigMap |
| Create and consume Secrets (Tạo và sử dụng Secret) | Chương 19 | Secrets | Managing Secrets using kubectl, Managing Secrets using Configuration File |
| Understand ServiceAccounts (Hiểu về ServiceAccount) | Chương 17 | Service Accounts, ServiceAccount permissions | Configure Service Accounts for Pods |
| Understand SecurityContext (Hiểu về SecurityContext) | Chương 20 | N/A | Configure a Security Context for a Pod or Container |

## Services and Networking (Service và networking)

| Mục tiêu đề thi | Chương | Tài liệu tham khảo | Tutorial |
|---|---|---|---|
| Demonstrate basic understanding of NetworkPolicies (Thể hiện hiểu biết cơ bản về NetworkPolicy) | Chương 23 | Network Policies | Declare Network Policy |
| Provide and troubleshoot access to applications via services (Cung cấp và troubleshoot quyền truy cập tới ứng dụng thông qua Service) | Chương 21 | Service, DNS for Services and Pods | Connecting Applications with Services, Debug Services |
| Use Ingress rules to expose applications (Dùng Ingress rule để expose ứng dụng) | Chương 22 | Ingress, Ingress Controllers | Set up Ingress on Minikube with the NGINX Ingress Controller |
