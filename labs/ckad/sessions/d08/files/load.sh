# d08 — năm Pod trần load-<4 hex ngẫu nhiên> (busybox:1.37, nhãn app=load, limits CPU 30m) cho nhiệm vụ `kubectl top`:
# đúng một Pod chạy vòng lặp bận, bốn Pod còn lại ngủ. Tên Pod bận ghi vào /root/.lab/ckad-d08/burner (thư mục 700, tệp
# 0600, chỉ root đọc), verify so TOP_CPU_POD với tệp đó, không với `kubectl top` lúc chấm (metrics-server cần 1–2 phút sau
# khi VM bật). Chạy trên cka-cp bằng user ubuntu (kubectl, python3, sudo), gọi từ setup.sh. Mỗi lệnh có timeout.
#   - Bộ hiện có còn nguyên (đủ năm Pod chưa bị xoá, Pod bận trong bản ghi là một trong số đó): giữ, không tạo lại.
#   - D08_KEEP_DONE=1 (apply.sh) và bản ghi có mà không còn Pod load-* nào: người học (hay solve.sh) đã làm xong nhiệm vụ
#     top và xoá chúng: giữ nguyên trạng thái đó (Review Focus 1: apply.sh chạy lại trên chính đầu ra của nó).
#   - Còn lại (chưa có bản ghi, `begin` sau khi đã xoá, bộ dở dang): xoá Pod load-* còn sót, tạo năm Pod mới, ghi bản ghi mới.
set -e
k() { kubectl --request-timeout=15s "$@"; }
REC=/root/.lab/ckad-d08/burner
sudo -n install -d -m 700 /root/.lab/ckad-d08
burner=$(sudo -n timeout 10 cat $REC 2>/dev/null || true)
live=$(k -n ckad get pod -o json | python3 -c '
import json, sys
for p in json.load(sys.stdin)["items"]:
    if p["metadata"]["name"].startswith("load-") and not p["metadata"].get("deletionTimestamp"): print(p["metadata"]["name"])')
n=$(printf '%s\n' "$live" | grep -c . || true)
if [ -n "$burner" ] && [ "$n" = 5 ] && printf '%s\n' "$live" | grep -qx "$burner"; then
  echo "d08: năm Pod load-* còn nguyên: giữ"
  exit 0
fi
if [ -n "$burner" ] && [ "$n" = 0 ] && [ "${D08_KEEP_DONE:-0}" = 1 ]; then
  echo "d08: Pod load-* đã được xoá sau nhiệm vụ top (bản ghi còn): không tạo lại"
  exit 0
fi
if [ "$n" != 0 ]; then
  k -n ckad delete pod $live --wait=false >/dev/null
  end=$((SECONDS + 90))
  while k -n ckad get pod -o name | grep -q '^pod/load-'; do
    [ "$SECONDS" -lt "$end" ] || { echo "d08: Pod load-* cũ chưa biến mất sau 90 giây" >&2; exit 1; }
    sleep 2
  done
fi
python3 - <<'PY' > /tmp/d08-load.json
import json, secrets
names = set()
while len(names) < 5: names.add("load-" + secrets.token_hex(2))
names = sorted(names)
hot = secrets.choice(names)
IDLE = "trap 'exit 0' TERM; while :; do sleep 3600 & wait $!; done"
BUSY = "trap 'exit 0' TERM; while :; do :; done"
items = [{
    "apiVersion": "v1", "kind": "Pod",
    "metadata": {"name": n, "namespace": "ckad", "labels": {"app": "load"}},
    "spec": {
        "terminationGracePeriodSeconds": 5,
        "containers": [{
            "name": "work", "image": "busybox:1.37",
            "command": ["sh", "-c", BUSY if n == hot else IDLE],
            "resources": {"requests": {"cpu": "10m", "memory": "16Mi"}, "limits": {"cpu": "30m", "memory": "32Mi"}},
        }],
    },
} for n in names]
print(json.dumps({"apiVersion": "v1", "kind": "List", "items": items, "hot": hot}))
PY
hot=$(python3 -c 'import json; print(json.load(open("/tmp/d08-load.json"))["hot"])')
python3 -c 'import json; d = json.load(open("/tmp/d08-load.json")); d.pop("hot"); print(json.dumps(d))' | k create -f - >/dev/null
rm -f /tmp/d08-load.json
printf '%s\n' "$hot" | sudo -n tee $REC >/dev/null
sudo -n chmod 600 $REC
echo "d08: đã tạo năm Pod load-* mới (một Pod bận, tên ghi ở $REC)"
