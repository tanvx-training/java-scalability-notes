# d14 — chạy bởi `./labs/lab begin ckad d14` (sau khi verify d13 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kiểm image busybox:1.37 và agnhost 2.67.0 trên cka-w1, cka-w2 (kéo nếu thiếu); tạo ~/ckad/d14 và ~/drills/d14, xoá
# answers.env của lần trước. Token của s05: chỉ sinh khi /root/.lab/ckad-d14/token chưa có (24 ký tự chữ và số, thư mục
# 700, tệp root 0600), đã có thì giữ nguyên; rồi viết lại ~/ckad/d14/README.txt (đề 15 câu từ files/README.txt, thay
# @TOKEN@ bằng token). Context ban đầu: ghi tên và namespace của current-context vào /root/.lab/ckad-d14/context (root
# 0600) chỉ khi tệp chưa có; current-context đang là speed (người học `use-context speed` rồi quên đổi lại) thì đổi lại về
# context ban đầu; xoá context speed của lần trước (nếu có). Chỉ đụng context speed và current-context khi nó là speed:
# không sửa cluster, user hay context nào khác trong kubeconfig. Namespace ckad-speed: có nhãn dấu
# ckad.devprep.io/d14-setup=1 thì giữ nguyên (begin hay apply.sh lần sau không xoá việc đã làm); chưa có dấu (chưa có
# namespace, người học tự tạo trước, hay đang Terminating) thì xoá, chờ hết hẳn (tối đa 180 giây) rồi tạo lại trống với dấu
# (files/speed-ns.yaml, create_keep). Không tạo object nào khác (15 câu là việc của người học); không đụng namespace ckad
# hay object của d01–d13. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
for w in cka-w1 cka-w2; do
  vm "$w" 'for i in docker.io/library/busybox:1.37 registry.k8s.io/e2e-test-images/agnhost:2.67.0; do
  sudo timeout 30 crictl inspecti $i >/dev/null 2>&1 || sudo timeout 300 crictl pull $i >/dev/null || exit 1
done'
done
for f in README.txt speed-ns.yaml; do vm_put "$SESSION_DIR/files/$f" "$cp" "/tmp/d14-$f"; done
body='set -e
mkdir -p ~/ckad/d14 ~/drills/d14
rm -f ~/drills/d14/answers.env
D=/root/.lab/ckad-d14
sudo -n install -d -m 700 $D
if ! sudo -n test -s $D/token; then
  tok=$(tr -dc A-Za-z0-9 </dev/urandom | head -c 24)
  [ ${#tok} -eq 24 ] || { echo "d14: không sinh được token 24 ký tự" >&2; exit 1; }
  printf "%s\n" "$tok" | sudo -n tee $D/token >/dev/null
  sudo -n chmod 600 $D/token
fi
tok=$(sudo -n cat $D/token)
sed "s/@TOKEN@/$tok/" /tmp/d14-README.txt > ~/ckad/d14/README.txt
chmod 644 ~/ckad/d14/README.txt
# Context ban đầu (đọc kubeconfig, không gọi API). Ghi một lần; current-context là speed mà chưa có bản ghi thì không đoán.
cur=$(kubectl config current-context)
if ! sudo -n test -s $D/context; then
  [ "$cur" != speed ] || { echo "d14: current-context đang là speed mà chưa có bản ghi context ban đầu: kubectl config use-context <context admin> rồi chạy lại begin" >&2; exit 1; }
  cns=$(kubectl config view -o jsonpath="{.contexts[?(@.name==\"$cur\")].context.namespace}")
  printf "%s\n%s\n" "$cur" "$cns" | sudo -n tee $D/context >/dev/null
  sudo -n chmod 600 $D/context
fi
orig=$(sudo -n sed -n 1p $D/context)
if [ "$cur" = speed ]; then
  kubectl config use-context "$orig" >/dev/null
  echo "d14: current-context đang là speed, đã đổi lại về $orig"
fi
if kubectl config get-contexts speed >/dev/null 2>&1; then kubectl config delete-context speed >/dev/null; fi
# Namespace ckad-speed: "Phase/dấu" ("" khi chưa có). Lỗi kubectl (vd. hết giờ) thì dừng, không đoán.
ns_state() { kubectl --request-timeout=15s get ns ckad-speed --ignore-not-found -o jsonpath="{.status.phase}/{.metadata.labels.ckad\.devprep\.io/d14-setup}"; }
s=$(ns_state) || exit 1
if [ "$s" != "Active/1" ]; then
  if [ -n "$s" ]; then
    [ "${s%%/*}" = Terminating ] || kubectl --request-timeout=15s delete ns ckad-speed --wait=false || exit 1
    end=$((SECONDS + 180))
    until s2=$(ns_state) && [ -z "$s2" ]; do
      [ "$SECONDS" -lt "$end" ] || { echo "d14: namespace ckad-speed chưa xoá xong sau 180 giây (k get ns ckad-speed -o yaml xem finalizers), chạy lại begin sau" >&2; exit 1; }
      sleep 3
    done
  fi
  create_keep /tmp/d14-speed-ns.yaml || exit 1
fi
rm -f /tmp/d14-README.txt /tmp/d14-speed-ns.yaml'
vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
$body"
echo "d14: ~/ckad/d14/README.txt sẵn sàng (đề 15 câu, có token của s05, giữ nguyên qua các lần begin); namespace ckad-speed có dấu setup (tạo trống nếu chưa có dấu, đã có thì giữ nguyên); context speed của lần trước đã xoá, current-context là context ban đầu; image busybox:1.37, agnhost 2.67.0 có trên cka-w1, cka-w2; đã xoá ~/drills/d14/answers.env của lần trước (nếu có)."
