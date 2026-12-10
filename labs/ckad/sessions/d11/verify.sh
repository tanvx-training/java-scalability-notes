# d11 — kiểm (5 dòng) trong namespace ckad-cfg, theo dữ kiện đọc từ cluster, từ `exec` vào cfg-app, từ `create
# --dry-run=server` trên tệp đề (không ghi gì), từ ~/drills/d11/answers.env và mật khẩu setup.sh đã sinh: ba ConfigMap,
# Secret db-cred, quota và LimitRange (used khớp hai Pod), Pod cfg-app (env, subPath, resources do LimitRange điền), Pod
# hungry và QUOTA_REJECT (suy từ lời từ chối thật của hungry.yaml gốc), trạng thái gốc còn khoẻ (d01/files/base-facts.sh).
# Chỉ đọc. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây), Pod cfg-app, hungry Ready (tối đa 180 giây), cộng
# facts.sh (~15 lệnh kubectl, 2 exec, 1 dry-run, chờ quota đếm lại tối đa 30 giây) và base-facts.sh: chậm nhất ~11 phút,
# thường dưới 10 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod cfg-app, hungry, nếu đang khởi động: tối đa ~11 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc; Pod chưa có thì không chờ (đầu vào: chưa có gì, chờ là phí).
vm "$cp" 'end=$((SECONDS + 180))
until kubectl --request-timeout=15s -n ckad-cfg get pod -o json 2>/dev/null | python3 -c "
import json, sys
ps = [p for p in json.load(sys.stdin)[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)" || [ "$SECONDS" -ge "$end" ]; do sleep 3; done' >/dev/null 2>&1 || true
# sha256 của ba tệp đề (bản trong repo): facts.sh đòi ~/ckad/d11/* còn y nguyên trước khi dùng làm chuẩn.
sums="$(cd "$SESSION_DIR/files" && shasum -a 256 app.properties db.env hungry.yaml | awk '{printf "%s %s ", $2, $1}')"
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "D11_SUMS='$sums'
$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom HUNGRY và ba khoá gốc: đỏ trên đầu vào (chưa có Pod hungry, answers.env), đỏ cả khi buổi làm hỏng shop,
# node hay CRD.
hungry_base_row() {
  local r="" k
  for k in HUNGRY BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "ConfigMap app-config (--from-file), app-env (--from-env-file), app-flags (FEATURE_X=on, immutable) khớp tệp đề" \
  "đạt" echo "$(fact CONFIG)"
expect_eq "Secret db-cred: username shop, password đúng mật khẩu của đề" \
  "đạt" echo "$(fact SECRET)"
expect_eq "ResourceQuota cfg-quota, LimitRange cfg-limits đúng giá trị; used khớp hai Pod cfg-app, hungry" \
  "đạt" echo "$(fact QUOTA)"
expect_eq "Pod cfg-app: envFrom (DB_), valueFrom, app.properties bằng items + subPath, resources do LimitRange điền" \
  "đạt" echo "$(fact CFG_APP)"
expect_eq "QUOTA_REJECT khớp lời từ chối thật của hungry.yaml; Pod hungry chạy với 32Mi; gốc còn khoẻ" \
  "đạt" hungry_base_row
assert_summary
