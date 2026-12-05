d14 — kỹ năng phòng thi: 15 câu ngắn, bấm giờ cả bộ (mục tiêu 30 phút). Làm trên cka-cp.

Chuẩn bị (10 giây):
  alias k=kubectl
  export do="--dry-run=client -o yaml"

Luật chung:
  - Mọi object ở namespace ckad-speed (trừ s14). Tên object đúng như đề.
  - Mọi Pod (kể cả Pod do Deployment, Job tạo) có requests cpu=10m,memory=16Mi và limits cpu=50m,memory=32Mi.
  - Image: busybox:1.37 và registry.k8s.io/e2e-test-images/agnhost:2.67.0 (đã có trên hai worker).
  - Imperative trước, cần thì $do ra YAML rồi sửa. Tra trường bằng kubectl explain.

Nhóm A (mục tiêu 8 phút)
  s01  Pod s01: busybox:1.37 chạy lệnh sleep 3600, nhãn tier=tools.
  s02  Deployment s02: agnhost 2.67.0 chạy /agnhost serve-hostname, 2 replica.
  s03  Service s02 (expose Deployment s02): cổng 80, targetPort là cổng serve-hostname đang nghe (tự tìm).
  s04  ConfigMap s04: MODE=fast, LEVEL=3.
  s05  Secret generic s05: key token, giá trị là chuỗi sau dấu = ở dòng dưới:
       token=@TOKEN@

Nhóm B (mục tiêu 10 phút)
  s06  Job s06: busybox:1.37 chạy echo done, completions 3, parallelism 3.
  s07  CronJob s07: busybox:1.37 chạy date, schedule */30 * * * *, rồi tạm dừng nó (suspend: true).
  s08  Pod s08: busybox:1.37 chạy sleep 3600, nạp mọi khoá của ConfigMap s04 làm biến môi trường (envFrom).
  s09  ServiceAccount s09; Pod s09 (busybox:1.37, sleep 3600) chạy bằng ServiceAccount đó.
  s10  ResourceQuota s10: pods=10, requests.cpu=1.

Nhóm C (mục tiêu 12 phút)
  s11  Role s11 cho get, list pods; RoleBinding s11 gắn Role đó cho ServiceAccount s09.
       Kiểm: k auth can-i list pods -n ckad-speed --as=system:serviceaccount:ckad-speed:s09
  s12  Thêm nhãn checked=yes và annotation owner=exam vào Pod s01.
  s13  Đặt biến MODE=exam cho Deployment s02; chờ rollout xong.
  s14  Trong kubeconfig của bạn, tạo context speed: cluster và user giống context hiện tại, namespace ckad-speed.
       KHÔNG chuyển sang nó: current-context phải vẫn là context hiện tại.
  s15  Kiểu dữ liệu của trường pod.spec.securityContext.runAsUser là gì? Ghi vào ~/drills/d14/answers.env dạng
       EXPLAIN_TYPE=<kiểu> (đọc từ cluster, đừng đoán).

Đề đầy đủ ở trang d14 của webapp. Xong thì trên Mac: ./labs/lab verify ckad d14
