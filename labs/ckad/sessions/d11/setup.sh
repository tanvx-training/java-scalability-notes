# d11 — chạy bởi `./labs/lab begin ckad d11` (sau khi verify d10 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kiểm image busybox:1.37 trên cka-w1, cka-w2 (kéo nếu thiếu); tạo ~/ckad/d11 và ~/drills/d11, xoá answers.env của lần
# trước; chép ba tệp đề ~/ckad/d11/{app.properties,db.env,hungry.yaml} (luôn ghi đè). Mật khẩu DB: chỉ sinh khi
# /root/.lab/ckad-d11/password chưa có (16 ký tự chữ và số, thư mục 700, tệp root 0600), đã có thì giữ nguyên; rồi viết lại
# ~/ckad/d11/README.txt (đề, có mật khẩu). Namespace ckad-cfg: có nhãn dấu ckad.devprep.io/d11-setup=1 thì giữ nguyên (begin
# hay apply.sh lần sau không xoá việc đã làm); chưa có dấu (chưa có namespace, người học tự tạo trước, hay đang Terminating)
# thì xoá, chờ hết hẳn (tối đa 180 giây) rồi tạo lại trống với dấu (files/cfg-ns.yaml, create_keep). Không tạo object nào
# khác (ConfigMap, Secret, quota, LimitRange, Pod là việc của người học); không đụng namespace ckad hay object của d01–d10.
# Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
for w in cka-w1 cka-w2; do
  vm "$w" 'i=docker.io/library/busybox:1.37
sudo timeout 30 crictl inspecti $i >/dev/null 2>&1 || sudo timeout 300 crictl pull $i >/dev/null || exit 1'
done
for f in app.properties db.env hungry.yaml cfg-ns.yaml; do vm_put "$SESSION_DIR/files/$f" "$cp" "/tmp/d11-$f"; done
body='set -e
mkdir -p ~/ckad/d11 ~/drills/d11
for f in app.properties db.env hungry.yaml; do install -m 644 /tmp/d11-$f ~/ckad/d11/$f; done
rm -f ~/drills/d11/answers.env
P=/root/.lab/ckad-d11/password
sudo -n install -d -m 700 /root/.lab/ckad-d11
if ! sudo -n test -s $P; then
  pw=$(tr -dc A-Za-z0-9 </dev/urandom | head -c 16)
  [ ${#pw} -eq 16 ] || { echo "d11: không sinh được mật khẩu 16 ký tự" >&2; exit 1; }
  printf "%s\n" "$pw" | sudo -n tee $P >/dev/null
  sudo -n chmod 600 $P
fi
pw=$(sudo -n cat $P)
cat > ~/ckad/d11/README.txt <<EOF
d11 — ConfigMap, Secret, resources và quota (bấm giờ). Mọi thứ làm trong namespace ckad-cfg.

Tệp đề trong ~/ckad/d11/: app.properties, db.env, hungry.yaml (đừng sửa ba tệp này).

Secret db-cred: key username là shop, key password là chuỗi sau dấu = ở dòng dưới (16 ký tự):
password=$pw

Đáp án ghi vào ~/drills/d11/answers.env (dòng KHOÁ=giá-trị): QUOTA_REJECT.
Đề đầy đủ ở trang d11 của webapp. Xong thì trên Mac: ./labs/lab verify ckad d11
EOF
chmod 644 ~/ckad/d11/README.txt
# Namespace ckad-cfg: "Phase/dấu" ("" khi chưa có). Lỗi kubectl (vd. hết giờ) thì dừng, không đoán.
ns_state() { kubectl --request-timeout=15s get ns ckad-cfg --ignore-not-found -o jsonpath="{.status.phase}/{.metadata.labels.ckad\.devprep\.io/d11-setup}"; }
s=$(ns_state) || exit 1
if [ "$s" != "Active/1" ]; then
  if [ -n "$s" ]; then
    [ "${s%%/*}" = Terminating ] || kubectl --request-timeout=15s delete ns ckad-cfg --wait=false || exit 1
    end=$((SECONDS + 180))
    until s2=$(ns_state) && [ -z "$s2" ]; do
      [ "$SECONDS" -lt "$end" ] || { echo "d11: namespace ckad-cfg chưa xoá xong sau 180 giây (k get ns ckad-cfg -o yaml xem finalizers), chạy lại begin sau" >&2; exit 1; }
      sleep 3
    done
  fi
  create_keep /tmp/d11-cfg-ns.yaml || exit 1
fi
rm -f /tmp/d11-*'
vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
$body"
echo "d11: ~/ckad/d11/{app.properties,db.env,hungry.yaml,README.txt} sẵn sàng (README.txt có mật khẩu DB, giữ nguyên qua các lần begin); namespace ckad-cfg có dấu setup (tạo trống nếu chưa có dấu, đã có thì giữ nguyên); image busybox:1.37 có trên cka-w1, cka-w2; đã xoá ~/drills/d11/answers.env của lần trước (nếu có)."
