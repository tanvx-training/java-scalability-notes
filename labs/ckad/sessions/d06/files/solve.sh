# d06 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (base Kustomize ở ~/ckad/d06/kz/base, image podinfo
# có trên hai worker). Chạy lại được, kể cả trên chính đầu ra của nó: release ckad-web đã có đúng lịch sử của đề (4 revision,
# revision 4 rollback về 2, chạy 6.17.0) thì giữ nguyên; lịch sử khác thì `helm uninstall` rồi làm lại cả bốn bước (lịch sử
# Helm chỉ thêm, không sửa được). Overlay và `apply -k` không đổi gì khi tệp không đổi (`unchanged`). answers.env ghi lại
# từ cluster mỗi lần (begin xoá nó).
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d06
REL=ckad-web
COLOR='#2e8b57'
mkdir -p $D/kz/overlays/dev ~/drills/d06
cd $D

echo "== repo podinfo (có sẵn từ CKA s37; thiếu thì thêm)"
helm repo list 2>/dev/null | grep -q '^podinfo[[:space:]]' || timeout 120 helm repo add podinfo https://stefanprodan.github.io/podinfo
timeout 60 helm search repo podinfo/podinfo --version 6.17.0 | grep -q 6.17.0 || timeout 120 helm repo update podinfo
helm search repo podinfo/podinfo --versions | head -4
helm show values podinfo/podinfo --version 6.16.0 | grep -A2 '^ui:'

cat > values.yaml <<'EOF'
replicaCount: 1
ui:
  message: "Xin chào từ d06"
resources:
  requests: {cpu: 10m, memory: 16Mi}
  limits: {cpu: 50m, memory: 64Mi}
EOF

hist_ok() {  # lịch sử của đề: 1 install 6.16.0, 2 upgrade 6.17.0, 3 failed, 4 deployed rollback về 2, đang chạy 6.17.0
  helm history $REL -n ckad -o json 2>/dev/null | python3 -c '
import json, sys
try: h = sorted(json.load(sys.stdin), key=lambda r: r["revision"])
except ValueError: sys.exit(1)           # chưa có release: helm history không in gì
ok = [r["revision"] for r in h] == [1, 2, 3, 4] and h[0]["chart"] == "podinfo-6.16.0" and h[2]["status"] == "failed" \
     and h[3]["status"] == "deployed" and h[3].get("rollback_revision") == 2
sys.exit(0 if ok else 1)' &&
  [ "$(k -n ckad get deploy $REL-podinfo -o jsonpath='{.spec.template.spec.containers[0].image}')" = ghcr.io/stefanprodan/podinfo:6.17.0 ]
}

if hist_ok; then
  echo "== release $REL đã đúng lịch sử của đề: giữ nguyên"
else
  if helm status $REL -n ckad >/dev/null 2>&1; then
    echo "== release $REL có lịch sử khác đề: gỡ rồi làm lại"
    timeout 180 helm uninstall $REL -n ckad --wait
  fi
  echo "== 1. install chart 6.16.0 với -f values.yaml"
  timeout 240 helm install $REL podinfo/podinfo --version 6.16.0 -n ckad -f values.yaml --wait --timeout 3m > /tmp/d06-helm.log
  head -6 /tmp/d06-helm.log
  echo "== 2. upgrade lên chart 6.17.0, giữ values đã có, thêm ui.color"
  timeout 240 helm upgrade $REL podinfo/podinfo --version 6.17.0 -n ckad --reset-then-reuse-values \
    --set ui.color="$COLOR" --wait --timeout 3m > /tmp/d06-helm.log
  head -6 /tmp/d06-helm.log; rm -f /tmp/d06-helm.log
  helm get values $REL -n ckad
  echo "== 3. tình huống hỏng: tag không tồn tại, --wait --timeout 45s"
  if timeout 120 helm upgrade $REL podinfo/podinfo --version 6.17.0 -n ckad --reuse-values --set image.tag=6.99.0 \
      --wait --timeout 45s; then
    echo "d06: upgrade tag 6.99.0 không lỗi" >&2; exit 1
  fi
  helm status $REL -n ckad | head -6
  helm history $REL -n ckad
  k -n ckad get pod -l app.kubernetes.io/name=$REL-podinfo
  echo "== 4. rollback về revision 2"
  timeout 240 helm rollback $REL 2 -n ckad --wait --timeout 3m
fi
helm history $REL -n ckad
failed=$(helm history $REL -n ckad -o json | python3 -c '
import json, sys
print(" ".join(str(r["revision"]) for r in json.load(sys.stdin) if r["status"] == "failed"))')
[ -n "$failed" ] && [ "${failed#* }" = "$failed" ] || { echo "d06: cần đúng một revision failed (có '$failed')" >&2; exit 1; }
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
