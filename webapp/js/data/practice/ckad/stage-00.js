// Chặng nền của CKAD: 26 buổi mượn từ CKA, theo đúng thứ tự trong CKA. Tiêu đề, trạng thái và `requires`
// lấy từ buổi nguồn (resolveBorrows); tiến độ ghi vào khoá của CKA nên không phải học lại khi quay về CKA.

const b = (sid, stage, domain, competencies, why) => ({
  id: `cka-${sid}`,
  stage,
  borrow: { program: "cka", session: sid },
  domain,
  competencies,
  why,
});

export const sessions = [
  b("s01", "st-b1", null, [], "Ba VM và ssh là nền của mọi buổi sau; làm một lần cho chắc, không cần bấm giờ."),
  b("s02", "st-b1", null, [], "vim, tmux và bash quyết định tốc độ gõ trong phòng thi CKAD; tập kỹ phần alias và `$do` vì đề CKAD cấp sẵn rất ít thời gian."),
  b("s03", "st-b1", null, [], "Mượn để chuỗi s01–s05 liền mạch và để các buổi bị bỏ vẫn có mốc restore an toàn phía trước; lướt nhanh phần quản trị hệ thống."),
  b("s04", "st-b1", null, [], "Nền cho debug Service và DNS ở các buổi mạng; lướt phần cấu hình interface, tập trung `ss`, `curl`, `dig`."),
  b("s05", "st-b1", null, [], "Nền cho `de-image`: bạn cần `crictl` và `ctr` để nạp và kiểm image trước khi sang d01."),
  b("s10", "st-b2", "design", ["de-workload"], "Pod đầu tiên: bấm giờ phần tạo Pod bằng `kubectl run --dry-run=client -o yaml`, đề CKAD luôn có ít nhất một câu như vậy."),
  b("s11", "st-b2", "deployment", ["dp-rolling"], "Deployment cộng Service là bộ đôi xuất hiện ở hầu hết các câu CKAD; tập `expose` và `scale` bằng lệnh imperative, bấm giờ mỗi câu dưới 4 phút."),
  b("s12", "st-b2", "environment", ["en-configmap", "en-secret"], "ConfigMap và Secret nạp qua env và volume là câu quen thuộc của CKAD; chú ý chỗ phân biệt `envFrom` với `valueFrom`."),
  b("s13", "st-b2", "observability", ["ob-probes"], "Probe là mục thi rõ ràng của CKAD; làm kỹ liveness và readiness, phần graceful shutdown của Spring Boot có thể lướt."),
  b("s14", "st-b2", "deployment", ["dp-rolling"], "Cập nhật và rollback là câu bấm giờ điển hình: `set image`, `rollout status`, `rollout undo` phải gõ không cần tra."),
  b("s15", "st-b2", "design", ["de-workload"], "Job và CronJob là câu thi CKAD thường gặp; tập tham số `completions`, `parallelism`, `schedule` rồi sang d03 để đào sâu."),
  b("s16", "st-b2", "observability", ["ob-debug", "ob-logs"], "Buổi sự cố Pod không chạy là bài tập debug sát đề nhất; luôn đọc `describe` và `logs` trước khi sửa."),
  b("s17", "st-b2", "environment", ["en-resources"], "Requests, limits và QoS: đề CKAD hay đòi đặt đúng giá trị cho container; phần phân tích JVM có thể lướt."),
  b("s18", "st-b2", "environment", ["en-quota"], "LimitRange và ResourceQuota là phần của `en-quota`; tập đọc lỗi khi Pod bị quota từ chối vì đề hay đưa lỗi này vào câu debug."),
  b("s20", "st-b2", "observability", ["ob-cli"], "Chỉ cần `kubectl top` cho `ob-cli`; phần HPA đọc để hiểu, đề CKAD hiếm khi bắt cấu hình HPA."),
  b("s21", "st-b2", "environment", ["en-quota"], "Pod Pending vì thiếu tài nguyên hay quota là lỗi ẩn quen thuộc; bấm giờ phần chẩn đoán, mỗi câu không quá 6 phút."),
  b("s22", "st-b3", "design", ["de-volumes"], "PV, PVC và gắn volume vào Pod là câu CKAD thường gặp; tập viết PVC bằng tay vì không có lệnh imperative để tạo."),
  b("s24", "st-b3", "design", ["de-volumes"], "StatefulSet với volumeClaimTemplates ít khi vào đề CKAD; làm để hiểu cách PVC bám vào Pod, không cần bấm giờ."),
  b("s27", "st-b3", "networking", ["nw-svc"], "Service là mảng thi chiếm tỷ trọng cao; tập `expose`, kiểm `endpoints` và sửa selector sai."),
  b("s29", "st-b3", "networking", ["nw-ingress"], "Ingress theo host và path là câu bấm giờ của CKAD; làm bấm giờ mỗi câu không quá 6 phút."),
  b("s31", "st-b3", "networking", ["nw-netpol"], "NetworkPolicy là câu khó nhất của domain mạng; bấm giờ mỗi câu không quá 6 phút và nhớ egress cho DNS."),
  b("s32", "st-b3", "networking", ["nw-svc"], "Sự cố Service (selector lệch, port sai, endpoint rỗng) là dạng lỗi CKAD rất hay ra; chẩn đoán theo thứ tự `get endpoints`, `describe svc`, `get pod --show-labels`."),
  b("s35", "st-b3", "environment", ["en-authz", "en-sa"], "Lướt phần Group và ClusterRole cho người dùng, tập trung ServiceAccount của app, Role và RoleBinding tối thiểu, vì CKAD hỏi phần này."),
  b("s37", "st-b3", "deployment", ["dp-helm"], "Helm góc người dùng chart có sẵn: `install`, `upgrade`, `rollback`; phần viết chart có thể lướt vì CKAD không bắt viết chart."),
  b("s38", "st-b3", "deployment", ["dp-kustomize"], "Kustomize xuất hiện rõ trong đề CKAD 1.37; tập `kubectl apply -k`, patches và images, bấm giờ mỗi câu không quá 5 phút."),
  b("s39", "st-b3", "environment", ["en-crd"], "Phần CKAD cần là dò và dùng CR có sẵn (`api-resources`, `explain`); phần viết operator có thể lướt."),
];
