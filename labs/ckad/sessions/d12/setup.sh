# d12 — chạy bởi `./labs/lab begin ckad d12` (sau khi verify d11 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# chờ cert-manager sau khi VM bật lại (s39/files/wait-cm.sh, tối đa 240 giây) để webhook đã lên trước khi tạo CR; tạo
# ~/ckad/d12 và ~/drills/d12, xoá answers.env của lần trước; chép bản manifest hỏng ~/ckad/d12/ckad-api-cert.yaml (luôn ghi
# đè). Certificate ckad-api (files/ckad-api-cert.yaml, issuerRef sai ckad-selfsign): đã có thì giữ nguyên (begin lần hai
# không xoá bản bạn đã sửa). Chưa có thì xoá Secret ckad-api-tls còn sót (của một ckad-api đã xoá: còn nó thì cert-manager
# báo reason khác, IncorrectIssuer thay cho DoesNotExist, đo), tạo bằng create_keep (webhook chưa nhận, `failed calling
# webhook`, thì thử lại tối đa 120 giây), và ghi lại tệp reason. Tệp reason (/root/.lab/ckad-d12/reason, thư mục 700, tệp
# root 0600) ghi khi vừa tạo ckad-api hay khi chưa có tệp: chờ (tối đa 120 giây) tới khi ckad-api có condition Ready=False
# kèm reason rồi chép đúng reason đó; ckad-api có sẵn và đã có tệp thì giữ nguyên, không chờ. ckad-api đã Ready mà chưa có
# tệp thì dừng, chỉ cách dựng lại. Không tạo Issuer, Certificate ckad-web hay ShopFeature (việc của người
# học); không tạo Pod; không đụng namespace shop, cert-manager hay object của d01–d11. Nạp bởi `lab` trên Mac (bash 3.2,
# set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s39/files/wait-cm.sh")" >/dev/null 2>&1 || true
vm_put "$SESSION_DIR/files/ckad-api-cert.yaml" "$cp" /tmp/d12-ckad-api-cert.yaml
body='set -e
mkdir -p ~/ckad/d12 ~/drills/d12
install -m 644 /tmp/d12-ckad-api-cert.yaml ~/ckad/d12/ckad-api-cert.yaml
rm -f ~/drills/d12/answers.env
R=/root/.lab/ckad-d12/reason
sudo -n install -d -m 700 /root/.lab/ckad-d12
have=$(kubectl --request-timeout=15s -n ckad get certificate ckad-api --ignore-not-found -o name) || exit 1
fresh=0
if [ -z "$have" ]; then
  kubectl --request-timeout=15s -n ckad delete secret ckad-api-tls --ignore-not-found || exit 1
  # Webhook của cert-manager có thể chưa nhận dù Pod đã Ready vài giây: chỉ lỗi đó mới thử lại, lỗi khác thì dừng.
  e=$(mktemp); end=$((SECONDS + 120))
  until create_keep /tmp/d12-ckad-api-cert.yaml 2>"$e"; do
    if grep -q "failed calling webhook" "$e" && [ "$SECONDS" -lt "$end" ]; then sleep 3; continue; fi
    cat "$e" >&2; rm -f "$e"; exit 1
  done
  rm -f "$e"; fresh=1
fi
rm -f /tmp/d12-ckad-api-cert.yaml
if [ "$fresh" = 1 ] || ! sudo -n test -s $R; then
  end=$((SECONDS + 120))
  while :; do
    st=$(kubectl --request-timeout=15s -n ckad get certificate ckad-api -o jsonpath="{range .status.conditions[?(@.type==\"Ready\")]}{.status}/{.reason}{end}" 2>/dev/null) || st=""
    case "$st" in
      False/?*) printf "%s\n" "${st#False/}" | sudo -n tee $R >/dev/null; sudo -n chmod 600 $R; break ;;
      True/*) echo "d12: Certificate ckad-api đã Ready mà chưa có tệp reason của setup: k -n ckad delete certificate ckad-api rồi begin lại" >&2; exit 1 ;;
    esac
    [ "$SECONDS" -lt "$end" ] || { echo "d12: ckad-api chưa có condition Ready=False kèm reason sau 120 giây (k -n ckad describe certificate ckad-api; k -n cert-manager get pod), chạy lại begin sau" >&2; exit 1; }
    sleep 2
  done
fi'
vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
$body"
echo "d12: Certificate ckad-api (issuerRef hỏng) có trong ckad (tạo nếu chưa có, đã có thì giữ nguyên); ~/ckad/d12/ckad-api-cert.yaml là bản setup đã tạo; reason lúc hỏng đã ghi (root, verify dùng); đã xoá ~/drills/d12/answers.env của lần trước (nếu có)."
