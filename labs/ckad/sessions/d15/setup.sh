# d15 — chạy bởi `./labs/lab begin ckad d15` (sau khi verify d14 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kiểm image agnhost 2.67.0 trên cka-w1, cka-w2 (kéo nếu thiếu); tạo ~/ckad/d15 và ~/drills/d15, xoá answers.env của lần
# trước, viết ~/ckad/d15/README.txt (đề). Xoá sáu namespace ckad-inc-1…6 (chờ hết hẳn, tối đa 180 giây) rồi dựng lại từ đầu
# mỗi lần: lần begin nào cũng là một bộ sự cố mới. Sinh giá trị gốc của API_KEY (24 hex) vào /root/.lab/ckad-d15/api-key và
# trộn ngẫu nhiên sáu lỗi (image, probe, selector, secret, quota, netpol) vào sáu namespace, ghi ánh xạ "<namespace> <loại>"
# vào /root/.lab/ckad-d15/map (thư mục 700, tệp root 0600: user ubuntu không đọc được). Dựng app nền của breaks/common/app.yaml
# trong cả sáu namespace cùng lúc (Secret web-cred mang giá trị gốc ở trên), chờ sáu Deployment web rollout xong (tối đa 180
# giây mỗi cái), rồi gây lỗi bằng `INC_NS=<namespace> lab_break inc-<loại>` theo ánh xạ (mỗi lỗi không in gì). Không in ánh
# xạ ra đâu cả. Không đụng namespace ckad, ckad-speed, shop hay object của d01–d14. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
img="registry.k8s.io/e2e-test-images/agnhost:2.67.0"
for w in cka-w1 cka-w2; do
  vm "$w" "sudo timeout 30 crictl inspecti $img >/dev/null 2>&1 || sudo timeout 300 crictl pull $img >/dev/null"
done
body='set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/ckad/d15 ~/drills/d15
rm -f ~/drills/d15/answers.env
cat > ~/ckad/d15/README.txt <<EOF
d15 — sáu sự cố ẩn, bấm giờ. Sáu namespace ckad-inc-1 … ckad-inc-6, mỗi namespace một app web (Deployment web 2 replica,
Service web cổng 80) và đúng một sự cố; sáu sự cố là sáu loại khác nhau:
  image | probe | selector | secret | quota | netpol

Với từng namespace: get → describe → logs → events, rồi mới sửa. Sửa tận gốc: rollout xong, 2/2 Ready, Service có 2 endpoint,
Pod cùng namespace gọi được http://web, API_KEY bằng giá trị gốc của Secret web-cred, quota và readinessProbe vẫn còn.
Ghi loại lỗi vào ~/drills/d15/answers.env, mỗi dòng INC_<N>=<loại> (vd. INC_1=…).
Đề đầy đủ ở trang d15 của webapp. Xong thì trên Mac: ./labs/lab verify ckad d15
EOF
chmod 644 ~/ckad/d15/README.txt
for n in 1 2 3 4 5 6; do k delete ns ckad-inc-$n --ignore-not-found --wait=false >/dev/null; done
end=$((SECONDS + 180))
until [ -z "$(k get ns ckad-inc-1 ckad-inc-2 ckad-inc-3 ckad-inc-4 ckad-inc-5 ckad-inc-6 --ignore-not-found -o name)" ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "d15: namespace ckad-inc-* chưa xoá xong sau 180 giây (k get ns -o yaml xem finalizers), chạy lại begin sau" >&2; exit 1; }
  sleep 3
done
D=/root/.lab/ckad-d15
sudo -n install -d -m 700 $D
key=$(head -c 12 /dev/urandom | od -An -tx1 | tr -d " \n")
[ ${#key} -eq 24 ] || { echo "d15: không sinh được giá trị API_KEY 24 hex" >&2; exit 1; }
printf "%s\n" "$key" | sudo -n tee $D/api-key >/dev/null
sudo -n chmod 600 $D/api-key
i=0
for t in $(printf "%s\n" image probe selector secret quota netpol | shuf); do
  i=$((i + 1)); echo "ckad-inc-$i $t"
done | sudo -n tee $D/map >/dev/null
sudo -n chmod 600 $D/map
[ "$(sudo -n cat $D/map | wc -l)" -eq 6 ] || { echo "d15: ánh xạ sự cố không đủ sáu dòng" >&2; exit 1; }
for n in 1 2 3 4 5 6; do
  printf "%s\n" "$APP_YAML" | sed -e "s/@NS@/ckad-inc-$n/g" -e "s/@KEY@/$key/g" > /tmp/d15-app-$n.yaml
  create_keep /tmp/d15-app-$n.yaml >/dev/null || exit 1
  rm -f /tmp/d15-app-$n.yaml
done
for n in 1 2 3 4 5 6; do
  k -n ckad-inc-$n rollout status deploy/web --timeout=180s >/dev/null || { echo "d15: web của ckad-inc-$n chưa rollout xong sau 180 giây" >&2; exit 1; }
done'
vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
APP_YAML=\$(cat <<'D15_APP_EOF'
$(cat "$LAB_ROOT/ckad/breaks/common/app.yaml")
D15_APP_EOF
)
$body"
map="$(vm "$cp" 'sudo -n cat /root/.lab/ckad-d15/map')"
[ "$(printf '%s\n' "$map" | grep -c '^ckad-inc-[1-6] [a-z]*$')" -eq 6 ] || { echo "d15: không đọc lại được ánh xạ sự cố" >&2; exit 1; }
while read -r ns t; do
  INC_NS="$ns" lab_break "inc-$t"
done <<EOF
$map
EOF
map=""
echo "d15: sáu namespace ckad-inc-1…ckad-inc-6 dựng lại từ đầu, mỗi namespace một sự cố ẩn (sáu loại khác nhau, trộn ngẫu nhiên mỗi lần begin; ánh xạ chỉ root đọc được); đề ở ~/ckad/d15/README.txt; image $img có trên cka-w1, cka-w2; đã xoá ~/drills/d15/answers.env của lần trước (nếu có)."
