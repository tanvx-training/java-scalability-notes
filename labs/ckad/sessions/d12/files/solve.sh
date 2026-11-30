# d12 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (Certificate ckad-api hỏng đã có, cert-manager đã lên).
# Chạy lại được, kể cả trên chính đầu ra của nó:
#   1. dò CR của cert-manager (api-resources, explain);
#   2. Issuer ckad-selfsigned, Certificate ckad-web; chờ Ready, đọc Secret ckad-web-tls bằng openssl;
#   3. ckad-api: đọc reason của condition Ready lúc hỏng (lưu ở ~/ckad/d12/cert-reason.txt để lần chạy sau, khi ckad-api đã
#      Ready, vẫn có), CertificateRequest, events; sửa issuerRef; CERT_RENEWAL từ status.renewalTime của ckad-web;
#   4. ShopFeature dark-mode, beta-cart; rolloutPercent 150 bị từ chối (--dry-run=server), SF_MAX đọc từ lời từ chối;
#   5. ghi ~/drills/d12/answers.env.
# Không tạo Pod, không đụng namespace shop, cert-manager hay object của d01–d11. Mọi lệnh có timeout.
set -e
k() { kubectl --request-timeout=15s "$@"; }
# apply có thử lại khi webhook của cert-manager chưa nhận (ngay sau khi VM bật lại), tối đa 120 giây; lỗi khác thì dừng.
kapply() {
  local out end=$((SECONDS + 120))
  until out=$(k apply -f "$1" 2>&1); do
    echo "$out" | grep -q "failed calling webhook" && [ "$SECONDS" -lt "$end" ] || { echo "$out" >&2; return 1; }
    sleep 3
  done
  echo "$out"
}
mkdir -p ~/drills/d12 ~/ckad/d12
cd ~/ckad/d12

echo "== 1. Dò CR"
k api-resources --api-group=cert-manager.io
k explain certificate.spec.privateKey | sed -n '/^FIELDS:/,$p' | grep -E '^  [a-zA-Z]'

echo "== 2. Issuer và Certificate ckad-web"
cat > issuer.yaml <<'EOF'
apiVersion: cert-manager.io/v1
kind: Issuer
metadata:
  name: ckad-selfsigned
  namespace: ckad
spec:
  selfSigned: {}
EOF
kapply issuer.yaml
cat > ckad-web.yaml <<'EOF'
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: ckad-web
  namespace: ckad
spec:
  secretName: ckad-web-tls
  dnsNames:
  - web.ckad.local
  duration: 720h
  renewBefore: 240h
  privateKey:
    algorithm: ECDSA
    size: 256
  issuerRef:
    name: ckad-selfsigned
    kind: Issuer
EOF
kapply ckad-web.yaml
k -n ckad wait --for=condition=Ready issuer/ckad-selfsigned --timeout=60s
k -n ckad wait --for=condition=Ready certificate/ckad-web --timeout=90s
k -n ckad get certificate ckad-web
k -n ckad get secret ckad-web-tls -o jsonpath='{.data.tls\.crt}' | base64 -d | openssl x509 -noout -ext subjectAltName -dates

echo "== 3. ckad-api hỏng"
st=$(k -n ckad get certificate ckad-api -o jsonpath='{range .status.conditions[?(@.type=="Ready")]}{.status}/{.reason}{end}')
echo "Ready của ckad-api: $st"
# Còn hỏng thì ghi lại reason; đã sửa (lần chạy sau) thì dùng bản đã ghi.
case "$st" in False/?*) echo "${st#False/}" > cert-reason.txt ;; esac
[ -s cert-reason.txt ] || { echo "d12: ckad-api không ở Ready=False và chưa có ~/ckad/d12/cert-reason.txt" >&2; exit 1; }
k -n ckad get certificaterequest -o wide
k -n ckad get events --field-selector involvedObject.name=ckad-api --sort-by=.lastTimestamp | tail -n 5
k -n ckad patch certificate ckad-api --type merge -p '{"spec":{"issuerRef":{"name":"ckad-selfsigned"}}}'
k -n ckad wait --for=condition=Ready certificate/ckad-api --timeout=90s
k -n ckad get certificate
# Lần chạy lại sau khi ckad-web bị đổi spec (vd. issuerRef): `apply` cho cấp lại, `wait` ở trên có thể đã thấy Ready cũ.
# Chờ hết condition Issuing (cert-manager gỡ nó khi cấp xong) rồi mới đọc renewalTime.
end=$((SECONDS + 60))
while [ -n "$(k -n ckad get certificate ckad-web -o jsonpath='{.status.conditions[?(@.type=="Issuing")].status}')" ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "d12: ckad-web vẫn đang cấp lại sau 60 giây" >&2; exit 1; }
  sleep 2
done
k -n ckad wait --for=condition=Ready certificate/ckad-web --timeout=60s
renewal=$(k -n ckad get certificate ckad-web -o jsonpath='{.status.renewalTime}')

echo "== 4. ShopFeature"
k explain shopfeature.spec | sed -n '/^FIELDS:/,$p' | grep -E '^  [a-zA-Z]'
cat > shopfeatures.yaml <<'EOF'
apiVersion: shop.example.com/v1
kind: ShopFeature
metadata:
  name: dark-mode
  namespace: ckad
spec:
  enabled: true
  rolloutPercent: 25
  owner: web
---
apiVersion: shop.example.com/v1
kind: ShopFeature
metadata:
  name: beta-cart
  namespace: ckad
spec:
  enabled: false
EOF
k apply -f shopfeatures.yaml
k -n ckad get shopfeature
k -n ckad get shopfeature beta-cart -o jsonpath='{.spec}{"\n"}'
# --dry-run=server: apiserver chấm schema mà không ghi gì, nên chạy lại được.
msg=$(sed 's/rolloutPercent: 25/rolloutPercent: 150/' shopfeatures.yaml | k apply --dry-run=server -f - 2>&1 || true)
echo "$msg"
max=$(echo "$msg" | sed -n 's/.*should be less than or equal to \([0-9]*\).*/\1/p' | head -n1)
[ -n "$max" ] || { echo "d12: rolloutPercent 150 không bị schema từ chối như đề" >&2; exit 1; }

echo "== 5. answers.env"
printf 'CERT_REASON=%s\nCERT_RENEWAL=%s\nSF_MAX=%s\n' "$(cat cert-reason.txt)" "$renewal" "$max" > ~/drills/d12/answers.env
cat ~/drills/d12/answers.env
