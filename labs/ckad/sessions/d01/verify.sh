# d01 — kiểm (8 dòng): podman có trên cka-cp với localhost/shop/hello:1.0 và :1.1, :1.1 nhỏ hơn; :1.1 chạy bằng User 10001
# và không có javac (multi-stage, JRE); ~/ckad/d01/hello-1.1.tar là oci-archive của đúng :1.1; :1.1 có trong containerd
# k8s.io của cka-w1 và cka-w2 (cùng image ID); Deployment ckad/hello Available với :1.1, imagePullPolicy Never, limits nhỏ,
# tiến trình uid 10001; Service hello trả `hello-shop 1.1 uid=10001`; deploy/hello có ReplicaSet :1.2 (0 replica: t6 làm thật),
# BROKEN_IMAGE_REASON khớp reason thật, không còn Pod :1.2; namespace ckad có nhãn và trạng thái gốc còn khoẻ
# (files/base-facts.sh: node, shop, CRD s39). Chỉ đọc. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây) và rollout của hello (tối đa 180 giây), cộng facts.sh
# (~20 lệnh podman/kubectl/ssh, mỗi lệnh tối đa 15–60 giây) và base-facts.sh: chậm nhất ~20 phút.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Deployment hello, nếu đang khởi động: tối đa ~20 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" "kubectl --request-timeout=15s -n ckad get deploy hello >/dev/null 2>&1 && kubectl --request-timeout=15s -n ckad rollout status deploy/hello --timeout=180s" >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom namespace ckad và ba khoá gốc: đỏ trên đầu vào (chưa có ckad), đỏ cả khi buổi làm hỏng shop, node hay CRD.
ns_base_row() {
  local r="" k
  for k in NS BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "podman trên cka-cp có localhost/shop/hello:1.0 và :1.1; :1.1 nhỏ hơn :1.0" "đạt" echo "$(fact IMAGES)"
expect_eq ":1.1 chạy bằng User 10001, không có javac trong image (multi-stage: chạy trên JRE)" "đạt" echo "$(fact NONROOT)"
expect_eq "~/ckad/d01/hello-1.1.tar: oci-archive mang tên :1.1, đúng image :1.1 của podman" "đạt" echo "$(fact TAR)"
expect_eq "containerd k8s.io của cka-w1 và cka-w2 có localhost/shop/hello:1.1, cùng image ID với podman" "đạt" echo "$(fact WORKERS)"
expect_eq "Deployment ckad/hello: 1 replica Available, image :1.1, imagePullPolicy Never, limits ≤ 100m/192Mi, exec id -u = 10001" \
  "đạt" echo "$(fact DEPLOY)"
expect_eq "Service ckad/hello (ClusterIP, 8080): GET / trả 'hello-shop 1.1 uid=10001'" "đạt" echo "$(fact SVC)"
expect_eq "Tag 1.2 đã thử thật (ReplicaSet :1.2 của hello, nay 0 replica); BROKEN_IMAGE_REASON khớp reason thật; không còn Pod :1.2" "đạt" echo "$(fact ANS)"
expect_eq "Namespace ckad có nhãn app.kubernetes.io/part-of=ckad; trạng thái gốc còn khoẻ (node 1.37, shop, CRD s39)" "đạt" ns_base_row
assert_summary
