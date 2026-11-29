# d07 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (đề ở ~/ckad/d07/legacy/ và notice-old.yaml, CRD
# notices.ckad.devprep.io đã Established). Chạy lại được, kể cả trên chính đầu ra của nó:
#   - kubectl-convert: bản khớp `kubectl version --client` (linux/arm64) từ dl.k8s.io, kiểm bằng tệp .sha256 chính thức; đã có ở
#     /usr/local/bin và đúng sha256 thì bỏ qua (chỉ tải tệp .sha256, 64 byte; không tải được thì so với sha256 đã ghim);
#   - fixed/: convert từng tệp (convert cả thư mục thì một tệp hỏng làm hỏng cả lần chạy, đo), rồi sửa tay đúng những chỗ đo được
#     là cần sửa (Deployment: bỏ replicas do HPA quản lý, bỏ hai default của extensions/v1beta1; Ingress: ingressClassName thay
#     annotation, pathType Prefix); HPA convert không đọc được (autoscaling/v2beta2 không còn trong scheme, đo) nên viết lại tay;
#     `kubectl apply -f fixed/` (unchanged khi đã đúng);
#   - Notice: apply notice-old.yaml (đọc cảnh báo), rồi bản v1 ở ~/ckad/d07/notice.yaml;
#   - answers.env ghi lại từ cluster mỗi lần (begin xoá nó).
# Không đụng ingress-nginx, Ingress shop hay object của d01–d06. Mọi lệnh mạng và kubectl có timeout.
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d07
cd $D
mkdir -p fixed ~/drills/d07

echo "== 1. kubectl-convert khớp kubectl trên cka-cp"
v=$(kubectl version --client -o json | python3 -c 'import json, sys; print(json.load(sys.stdin)["clientVersion"]["gitVersion"])')
url=https://dl.k8s.io/release/$v/bin/linux/arm64/kubectl-convert
case "$v" in   # sha256 chính thức đã ghim (đo 2026-11-30, như bảng của facts.sh): dùng khi không tải được tệp .sha256
  v1.37.0) pinned=36bada2f09dd6dc62305e3922d213114c750a5efd093d8766d55f18964d274ea ;;
  v1.37.1) pinned=9ca8dc5a9585be53cf81eb8204bfe5f978bf717bc3e21401c4880ea70c8362c0 ;;
  v1.37.2) pinned=ace7710e25749a275e742dbdfb0bc510f0c2cdf2d5a207556063c4ecfee561b2 ;;
  v1.37.3) pinned=ad95295e2d5872019641ba2bc07328eee4e7c79114c08723017d4591182a6e30 ;;
  *) pinned= ;;
esac
want=$(curl -fsSL --retry 3 -m 30 $url.sha256 2>/dev/null || true)
case "$want" in [0-9a-f]*) ;; *) want= ;; esac
if [ -z "$want" ]; then
  [ -n "$pinned" ] || { echo "d07: không đọc được $url.sha256 và không có sha256 ghim cho $v" >&2; exit 1; }
  echo "không tải được $url.sha256 (mạng?): so với sha256 đã ghim của $v"
  want=$pinned
fi
if [ -x /usr/local/bin/kubectl-convert ] && echo "$want  /usr/local/bin/kubectl-convert" | sha256sum --check --status; then
  echo "kubectl-convert $v đã có ở /usr/local/bin, đúng sha256: bỏ qua"
else
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT          # tải hỏng hay sha256 sai (set -e) cũng dọn thư mục tạm
  curl -fsSL --retry 3 -m 300 -o $tmp/kubectl-convert $url
  echo "$want  $tmp/kubectl-convert" | sha256sum --check
  sudo install -o root -g root -m 0755 $tmp/kubectl-convert /usr/local/bin/kubectl-convert
  rm -rf $tmp; trap - EXIT
fi
sha256sum /usr/local/bin/kubectl-convert

echo "== 2. đọc lỗi của bộ manifest cũ (server dry-run: không tạo gì)"
k apply -f legacy/ --dry-run=server 2>&1 | grep -E 'no matches|created|unchanged|configured' || true
k api-versions > /tmp/d07-served.txt
nots=""
for f in legacy/*.yaml; do
  a=$(sed -n 's/^apiVersion:[[:space:]]*//p' $f | head -n1)
  grep -qx "$a" /tmp/d07-served.txt || nots="$nots $a"
done
rm -f /tmp/d07-served.txt
nots=$(printf '%s\n' $nots | sort -u | paste -sd, -)
echo "NOT_SERVED=$nots"
k api-resources --api-group=autoscaling; k explain ingress.spec.rules.http.paths.pathType | sed -n '1,4p'

echo "== 3. convert từng tệp vào fixed/, rồi sửa những chỗ convert không làm"
for f in deployment service ingress cronjob pdb; do
  timeout 60 kubectl convert -f legacy/$f.yaml > fixed/$f.yaml
done
if timeout 60 kubectl convert -f legacy/hpa.yaml > /dev/null 2>/tmp/d07-hpa.err; then
  echo "d07: kubectl convert đọc được hpa.yaml (đo trước đây: không)" >&2
fi
cat /tmp/d07-hpa.err; rm -f /tmp/d07-hpa.err
python3 - fixed <<'PY'
import sys, yaml
d = sys.argv[1]
def edit(name, fn):
    o = yaml.safe_load(open(f"{d}/{name}.yaml"))
    o.pop("status", None)
    fn(o)
    yaml.safe_dump(o, open(f"{d}/{name}.yaml", "w"), sort_keys=False)
def dep(o):
    s = o["spec"]
    s.pop("replicas", None)                       # HPA legacy-web quản lý số replica
    s.pop("revisionHistoryLimit", None)           # 2147483647: default của extensions/v1beta1 → mặc định apps/v1 (10)
    s.pop("progressDeadlineSeconds", None)        # 2147483647 → mặc định apps/v1 (600)
def ing(o):
    o["metadata"].get("annotations", {}).pop("kubernetes.io/ingress.class", None)
    if not o["metadata"].get("annotations"): o["metadata"].pop("annotations", None)
    o["spec"] = {"ingressClassName": "nginx", **o["spec"]}
    for r in o["spec"]["rules"]:
        for p in r["http"]["paths"]: p["pathType"] = "Prefix"
for n, fn in (("deployment", dep), ("ingress", ing), ("service", None), ("cronjob", None), ("pdb", None)):
    edit(n, fn or (lambda o: None))
PY
cat > fixed/hpa.yaml <<'EOF'
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: legacy-web
  namespace: ckad
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: legacy-web
  minReplicas: 1
  maxReplicas: 2
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 80
EOF
grep -H '^apiVersion' fixed/*.yaml

echo "== 4. apply fixed/ và gọi Ingress"
k apply -f fixed/
k -n ckad rollout status deploy/legacy-web --timeout=180s
rc=0; k diff -f fixed/ >/dev/null || rc=$?
[ "$rc" = 0 ] || { echo "d07: kubectl diff -f fixed/ còn khác (mã $rc)" >&2; exit 1; }
w1=$(k get node cka-w1 -o jsonpath='{.status.addresses[?(@.type=="InternalIP")].address}')
end=$((SECONDS + 90))    # ingress-nginx nạp lại cấu hình sau khi Ingress mới có endpoint: chờ theo đồng hồ
until curl -s --max-time 3 -H 'Host: legacy.ckad.local' "http://$w1:30080/" | grep -q '^legacy-web-'; do
  [ "$SECONDS" -lt "$end" ] || { echo "d07: Ingress legacy.ckad.local không trả tên Pod legacy-web" >&2; exit 1; }
  sleep 2
done
curl -s --max-time 3 -H 'Host: legacy.ckad.local' "http://$w1:30080/"; echo

echo "== 5. Notice: bản cũ (đọc cảnh báo), rồi v1"
warn=$(k apply -f notice-old.yaml 2>&1 >/dev/null | sed -n 's/^Warning: //p' | head -n1)
echo "cảnh báo: $warn"
[ -n "$warn" ] || { echo "d07: apply notice-old.yaml không in cảnh báo" >&2; exit 1; }
sed 's#^apiVersion: ckad.devprep.io/v1alpha1$#apiVersion: ckad.devprep.io/v1#' notice-old.yaml > notice.yaml
k apply -f notice.yaml
k -n ckad get notice welcome -o jsonpath='{.metadata.annotations.kubectl\.kubernetes\.io/last-applied-configuration}' | head -c 60; echo

printf 'NOT_SERVED=%s\nDEPRECATION_WARNING=%s\n' "$nots" "$warn" > ~/drills/d07/answers.env
cat ~/drills/d07/answers.env
