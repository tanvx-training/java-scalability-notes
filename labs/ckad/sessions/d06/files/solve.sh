# d06 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (base Kustomize ở ~/ckad/d06/kz/base, image podinfo
# có trên hai worker). Chạy lại được, kể cả trên chính đầu ra của nó: bốn revision cuối của release ckad-web đã đúng chuỗi của
# đề (cài 6.16.0, nâng 6.17.0, nâng hỏng 6.99.0 failed, rollback về bản nâng; đang chạy 6.17.0) thì giữ nguyên; khác thì
# làm lại đủ chuỗi trên chính release đó (bước "cài" là `helm upgrade --version 6.16.0 -f values.yaml --reset-values`;
# lịch sử Helm chỉ thêm, không sửa), chỉ `helm uninstall` khi release kẹt pending-* (không upgrade được). Overlay và
# `apply -k` không đổi gì khi tệp không đổi (`unchanged`). answers.env ghi lại từ cluster mỗi lần (begin xoá nó). Mọi lệnh
# helm có timeout.
set -e
k() { kubectl --request-timeout=15s "$@"; }
h() { timeout 60 helm "$@"; }            # helm đọc (list, show, status, history, get): tối đa 60 giây
D=~/ckad/d06
REL=ckad-web
COLOR='#2e8b57'
mkdir -p $D/kz/overlays/dev ~/drills/d06
cd $D

echo "== repo podinfo (có sẵn từ CKA s37; thiếu thì thêm)"
h repo list 2>/dev/null | grep -q '^podinfo[[:space:]]' || timeout 120 helm repo add podinfo https://stefanprodan.github.io/podinfo
h search repo podinfo/podinfo --version 6.17.0 | grep -q 6.17.0 || timeout 120 helm repo update podinfo
h search repo podinfo/podinfo --versions > /tmp/d06-search.txt; head -4 /tmp/d06-search.txt; rm -f /tmp/d06-search.txt
h show values podinfo/podinfo --version 6.16.0 > /tmp/d06-values.txt; grep -A2 '^ui:' /tmp/d06-values.txt; rm -f /tmp/d06-values.txt

cat > values.yaml <<'EOF'
replicaCount: 1
ui:
  message: "Xin chào từ d06"
resources:
  requests: {cpu: 10m, memory: 16Mi}
  limits: {cpu: 50m, memory: 64Mi}
EOF

window_ok() {  # bốn revision cuối đúng chuỗi của đề (như HELM_HIST của verify) và Deployment chạy 6.17.0
  h history $REL -n ckad --max 100 -o json 2>/dev/null > /tmp/d06-hist.json || { rm -f /tmp/d06-hist.json; return 1; }
  python3 - /tmp/d06-hist.json "$REL" "$COLOR" <<'PYW'
import json, subprocess, sys
try: h = {r["revision"]: r for r in json.load(open(sys.argv[1]))}
except ValueError: sys.exit(1)
rel, color = sys.argv[2], sys.argv[3]
n = max(h) if h else 0
def vals(r):
    try: return json.loads(subprocess.run(["helm", "get", "values", rel, "-n", "ckad", "--revision", str(r), "-a", "-o", "json"],
                                          capture_output=True, timeout=60).stdout or b"{}")
    except Exception: return {}
if any(r not in h for r in (n - 3, n - 2, n - 1, n)): sys.exit(1)
ok = h[n]["status"] == "deployed" and h[n].get("rollback_revision") == n - 2 and h[n - 1]["status"] == "failed" \
     and h[n - 2]["chart"] == "podinfo-6.17.0" and h[n - 3]["chart"] == "podinfo-6.16.0"
vb, va = (vals(n - 2), vals(n - 3)) if ok else ({}, {})
ok = ok and vb.get("image", {}).get("tag") == "6.17.0" and vb.get("ui", {}).get("color") == color \
     and va.get("ui", {}).get("message") == "Xin chào từ d06" and va.get("image", {}).get("tag") == "6.16.0"
sys.exit(0 if ok else 1)
PYW
  local rc=$?; rm -f /tmp/d06-hist.json; [ $rc = 0 ] || return 1
  [ "$(k -n ckad get deploy $REL-podinfo -o jsonpath='{.spec.template.spec.containers[0].image}')" = ghcr.io/stefanprodan/podinfo:6.17.0 ]
}
rev() { h history $REL -n ckad --max 1 -o json | python3 -c 'import json, sys; print(json.load(sys.stdin)[-1]["revision"])'; }

if window_ok; then
  echo "== release $REL: bốn revision cuối đã đúng chuỗi của đề, giữ nguyên"
else
  st=$(h status $REL -n ckad -o json 2>/dev/null | python3 -c 'import json, sys; print(json.load(sys.stdin)["info"]["status"])' 2>/dev/null || true)
  case "$st" in
    "") echo "== 1. install chart 6.16.0 với -f values.yaml"
        timeout 240 helm install $REL podinfo/podinfo --version 6.16.0 -n ckad -f values.yaml --wait --timeout 3m > /tmp/d06-helm.log ;;
    deployed|failed|superseded)
        echo "== release $REL có lịch sử khác đề ($st): làm lại chuỗi, bước 1 là upgrade về chart 6.16.0 với đúng values.yaml"
        timeout 240 helm upgrade $REL podinfo/podinfo --version 6.16.0 -n ckad -f values.yaml --reset-values --wait --timeout 3m > /tmp/d06-helm.log ;;
    *)  echo "== release $REL kẹt ($st): gỡ rồi cài lại"
        timeout 180 helm uninstall $REL -n ckad --wait
        timeout 240 helm install $REL podinfo/podinfo --version 6.16.0 -n ckad -f values.yaml --wait --timeout 3m > /tmp/d06-helm.log ;;
  esac
  head -6 /tmp/d06-helm.log
  echo "== 2. upgrade lên chart 6.17.0, giữ values đã có, thêm ui.color"
  timeout 240 helm upgrade $REL podinfo/podinfo --version 6.17.0 -n ckad --reset-then-reuse-values \
    --set ui.color="$COLOR" --wait --timeout 3m > /tmp/d06-helm.log
  head -6 /tmp/d06-helm.log; rm -f /tmp/d06-helm.log
  good=$(rev)
  h get values $REL -n ckad
  echo "== 3. tình huống hỏng: tag không tồn tại, --wait --timeout 45s"
  if timeout 120 helm upgrade $REL podinfo/podinfo --version 6.17.0 -n ckad --reuse-values --set image.tag=6.99.0 \
      --wait --timeout 45s; then
    echo "d06: upgrade tag 6.99.0 không lỗi" >&2; exit 1
  fi
  h status $REL -n ckad > /tmp/d06-helm.log; head -6 /tmp/d06-helm.log; rm -f /tmp/d06-helm.log
  h history $REL -n ckad
  k -n ckad get pod -l app.kubernetes.io/name=$REL-podinfo
  echo "== 4. rollback về revision $good (bản 6.17.0 trước lần hỏng)"
  timeout 240 helm rollback $REL "$good" -n ckad --wait --timeout 3m
  window_ok || { echo "d06: lịch sử sau rollback chưa đúng chuỗi của đề" >&2; exit 1; }
fi
h history $REL -n ckad
failed=$(( $(rev) - 1 ))     # revision failed ngay trước rollback (window_ok đã kiểm nó failed)
ip=$(k -n ckad get svc $REL-podinfo -o jsonpath='{.spec.clusterIP}')
end=$((SECONDS + 60))   # Pod 6.17.0 vừa Ready sau rollback: chờ Service trả lời (giới hạn theo đồng hồ)
until curl -s --max-time 3 "http://$ip:9898/" | grep -q '"version": "6.17.0"'; do
  [ "$SECONDS" -lt "$end" ] || { echo "d06: podinfo không trả version 6.17.0" >&2; exit 1; }
  sleep 2
done
curl -s --max-time 3 "http://$ip:9898/" | grep -E '"(version|color|message)"'

echo "== helm template ra tệp"
timeout 60 helm template $REL podinfo/podinfo --version 6.17.0 -n ckad -f values.yaml > rendered.yaml
grep -n 'image:' rendered.yaml

echo "== overlay Kustomize dev"
cat > kz/overlays/dev/kustomization.yaml <<'EOF'
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: ckad
namePrefix: dev-
resources:
- ../../base
images:
- name: registry.k8s.io/e2e-test-images/agnhost
  newTag: "2.67.0"
patches:
- path: web-patch.yaml
configMapGenerator:
- name: kz-config
  literals:
  - GREETING=xin-chao
EOF
cat > kz/overlays/dev/web-patch.yaml <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kz-web
spec:
  replicas: 2
  template:
    spec:
      containers:
      - name: web
        resources:
          limits: {cpu: 50m, memory: 32Mi}
EOF
k kustomize kz/overlays/dev | grep -E '^kind:|^  name:|image:'
k apply -k kz/overlays/dev
k -n ckad rollout status deploy/dev-kz-web --timeout=180s
rc=0; k diff -k kz/overlays/dev >/dev/null || rc=$?
[ "$rc" = 0 ] || { echo "d06: kubectl diff -k còn khác (mã $rc)" >&2; exit 1; }
cm=$(k -n ckad get deploy dev-kz-web -o jsonpath='{.spec.template.spec.containers[0].envFrom[0].configMapRef.name}')
k -n ckad get cm "$cm" -o jsonpath='{.data}'; echo
printf 'FAILED_REVISION=%s\nHASHED_CM=%s\n' "$failed" "$cm" > ~/drills/d06/answers.env
cat ~/drills/d06/answers.env
