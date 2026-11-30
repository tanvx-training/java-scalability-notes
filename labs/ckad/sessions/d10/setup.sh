# d10 — chạy bởi `./labs/lab begin ckad d10` (sau khi verify d09 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kiểm image curlimages/curl:8.23.0 và busybox:1.37 trên cka-w1, cka-w2 (kéo nếu thiếu); tạo ~/ckad/d10/{rejected,fixed} và
# ~/drills/d10, xoá answers.env của lần trước; chép ba tệp đề ~/ckad/d10/rejected/{privileged,third-pod,big-cpu}.yaml (luôn
# ghi đè). Tạo bằng create_keep (đã có thì giữ nguyên, lỗi khác thì dừng): namespace ckad-adm (enforce=baseline) với LimitRange
# adm-limits (files/adm-ns.yaml); hai Pod busy-1, busy-2 rồi ResourceQuota adm-quota pods: 2 (files/adm-busy.yaml,
# adm-quota.yaml), chỉ khi quota chưa có: ResourceQuota chấm cả lần tạo trùng tên trước khi kiểm AlreadyExists, nên tạo lại
# Pod khi quota đã đầy bị từ chối. Rồi chờ quota đếm xong (used pods = 2, tối đa 90 giây; lệch, vd. người học đã apply
# bản sửa quota thật, thì dừng và chỉ cách dựng lại: xoá namespace ckad-adm rồi begin lại). Không đụng ServiceAccount, Role,
# deploy/hello hay object của d01–d09. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
for w in cka-w1 cka-w2; do
  vm "$w" 'for i in docker.io/curlimages/curl:8.23.0 docker.io/library/busybox:1.37; do
  sudo timeout 30 crictl inspecti $i >/dev/null 2>&1 || sudo timeout 300 crictl pull $i >/dev/null || exit 1
done'
done
for f in privileged third-pod big-cpu; do vm_put "$SESSION_DIR/files/rejected/$f.yaml" "$cp" "/tmp/d10-$f.yaml"; done
for f in adm-ns adm-busy adm-quota; do vm_put "$SESSION_DIR/files/$f.yaml" "$cp" "/tmp/d10-$f.yaml"; done
body='set -e
mkdir -p ~/ckad/d10/rejected ~/ckad/d10/fixed ~/drills/d10
for f in privileged third-pod big-cpu; do install -m 644 /tmp/d10-$f.yaml ~/ckad/d10/rejected/$f.yaml; done
rm -f ~/drills/d10/answers.env
# create (không apply): object đã có thì báo AlreadyExists và giữ nguyên; lỗi khác thì dừng.
create_keep /tmp/d10-adm-ns.yaml || exit 1
q=$(kubectl --request-timeout=15s -n ckad-adm get resourcequota adm-quota --ignore-not-found -o name) || exit 1
if [ -z "$q" ]; then
  create_keep /tmp/d10-adm-busy.yaml || exit 1
  create_keep /tmp/d10-adm-quota.yaml || exit 1
fi
rm -f /tmp/d10-*.yaml
# Quota mới tạo chưa có status: Pod tạo lúc đó bị từ chối với "status unknown for quota". Chờ controller đếm xong.
end=$((SECONDS + 90))
until [ "$(kubectl --request-timeout=15s -n ckad-adm get resourcequota adm-quota -o jsonpath="{.status.used.pods}/{.status.hard.pods}" 2>/dev/null)" = 2/2 ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "d10: quota adm-quota chưa là 2/2 Pod sau 90 giây (đang $(kubectl --request-timeout=15s -n ckad-adm get resourcequota adm-quota -o jsonpath="{.status.used.pods}/{.status.hard.pods}" 2>&1)). Đã apply bản sửa quota thật hay xoá Pod busy-*: k delete ns ckad-adm, chờ lệnh đó xong (namespace còn Terminating thì begin lỗi \"being terminated\"), rồi begin lại." >&2; exit 1; }
  sleep 2
done'
vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
$body"
echo "d10: ~/ckad/d10/rejected/{privileged,third-pod,big-cpu}.yaml sẵn sàng; namespace ckad-adm (enforce=baseline, LimitRange adm-limits, ResourceQuota adm-quota đã dùng 2/2 Pod: tạo nếu chưa có, đã có thì giữ nguyên); image curlimages/curl:8.23.0, busybox:1.37 có trên cka-w1, cka-w2; đã xoá ~/drills/d10/answers.env của lần trước (nếu có)."
