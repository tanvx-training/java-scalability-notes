# d15 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (sáu namespace ckad-inc-1…6 có sự cố, ánh xạ ở
# /root/.lab/ckad-d15/map). Người học tìm loại lỗi bằng triage; bản tự động đọc thẳng ánh xạ (sudo) rồi sửa tận gốc từng
# namespace bằng đúng lệnh trên trang: image về agnhost 2.67.0, readinessProbe về cổng 8080, selector của Service về app=web,
# API_KEY trỏ lại key có thật của Secret web-cred, quota nâng hard.pods lên 4 (2 replica + 1 surge + 1 Pod debug), NetworkPolicy
# baseline về bản cho app=web nhận từ mọi Pod cùng namespace. Chờ rollout (tối đa 180 giây mỗi namespace), in thời gian máy
# mỗi sự cố, rồi ghi ~/drills/d15/answers.env. Lệnh sửa không đổi gì khi đã đúng: chạy lại được. Không in ánh xạ ngoài
# đúng các dòng INC_N của answers.env.
set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/ckad/d15 ~/drills/d15
cd ~/ckad/d15
map=$(sudo -n cat /root/.lab/ckad-d15/map)
[ "$(printf '%s\n' "$map" | grep -c '^ckad-inc-[1-6] [a-z]*$')" -eq 6 ] || { echo "d15: không đọc được ánh xạ sự cố (chạy lại begin)" >&2; exit 1; }
cat > baseline.yaml <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: baseline
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector: {}
EOF
fix() { # fix <namespace> <loại>
  case "$2" in
    image) k -n "$1" set image deploy/web web=registry.k8s.io/e2e-test-images/agnhost:2.67.0 ;;
    probe) k -n "$1" patch deploy web --type=json -p '[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":8080}]' ;;
    selector) k -n "$1" patch svc web -p '{"spec":{"selector":{"app":"web"}}}' ;;
    secret) k -n "$1" set env deploy/web --from=secret/web-cred --keys=api-key ;;
    quota) k -n "$1" patch quota baseline -p '{"spec":{"hard":{"pods":"4"}}}' ;;
    netpol) k -n "$1" apply -f baseline.yaml ;;
    *) echo "d15: loại lỗi lạ: $2" >&2; return 1 ;;
  esac
}
ans=""
while read -r ns t; do
  t0=$(date +%s%N)
  echo "== $ns"
  fix "$ns" "$t"
  k -n "$ns" rollout status deploy/web --timeout=180s
  awk -v a="$t0" -v b="$(date +%s%N)" 'BEGIN { printf "   (máy: %.1f giây)\n", (b - a) / 1e9 }'
  ans="${ans}INC_${ns#ckad-inc-}=$t
"
done <<EOF
$map
EOF
printf '%s' "$ans" > ~/drills/d15/answers.env
