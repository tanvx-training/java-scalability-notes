# d08 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (crashy đã tạo, năm Pod load-* hay bản ghi đã xong) và
# sau khi apply.sh chép grpc-health.yaml vào /tmp/d08-grpc-health.yaml. Chạy lại được, kể cả trên chính đầu ra của nó
# (Review Focus 1: sau restore mốc ckad-mid, apply.sh chạy lại d08):
#   1. probe cho deploy/hello bằng `kubectl patch --patch-file` (strategic merge): template đã có đúng probe thì patch là
#      "no change", không có rollout mới, Pod hiện tại (và ephemeral container của nó) được giữ;
#   2. ephemeral container busybox:1.37 --target=hello chạy `ps` trong Pod hello hiện tại, chỉ khi Pod chưa có (mỗi lần
#      `kubectl debug` thêm một container mới, không xoá được);
#   3. Pod grpc-health (apply: unchanged nếu đã đúng);
#   4. crashy: chưa sửa thì đọc events, log của lần crash, mã thoát, tạo bản sao crashy-debug bằng --copy-to, `ls /config`,
#      sửa key của ConfigMap (JSON patch `move`), `rollout restart`; đã sửa thì chỉ ghi lại CRASH_EXIT (begin xoá answers.env; thiếu
#      crash-exit.txt thì lấy `exit N` của template) và tạo lại crashy-debug từ Pod crashy đang chạy nếu nó bị xoá;
#   5. top: còn Pod load-* thì chờ metrics (theo đồng hồ, tối đa 240 giây), lấy Pod đầu của `top --sort-by=cpu`, lưu bảng vào
#      ~/ckad/d08/top-cpu.txt, xoá năm Pod; không còn thì đọc lại tên từ tệp đó.
# Không đụng shop/demo hay object của d01–d07 ngoài deploy/hello. Mọi lệnh có timeout.
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d08
mkdir -p $D ~/drills/d08
cd $D
# Pod hiện tại của một Deployment: Pod chưa bị xoá, thuộc ReplicaSet của revision hiện tại; in tên khi có đúng một.
cur_pod() {
  k -n ckad get deploy "$1" -o json > /tmp/d08-dep.json
  k -n ckad get rs,pod -l app="$1" -o json | python3 -c '
import json, sys
d = json.load(open("/tmp/d08-dep.json")); items = json.load(sys.stdin)["items"]
rev = d["metadata"]["annotations"].get("deployment.kubernetes.io/revision")
own = lambda o, uid: any(r.get("controller") and r.get("uid") == uid for r in o["metadata"].get("ownerReferences") or [])
rs = {r["metadata"]["uid"] for r in items if r["kind"] == "ReplicaSet" and own(r, d["metadata"]["uid"])
      and r["metadata"].get("annotations", {}).get("deployment.kubernetes.io/revision") == rev}
ps = [p for p in items if p["kind"] == "Pod" and not p["metadata"].get("deletionTimestamp")]
mine = [p for p in ps if any(own(p, u) for u in rs)]
if len(ps) == 1 and len(mine) == 1: print(mine[0]["metadata"]["name"])'
  rm -f /tmp/d08-dep.json
}
wait_cur_pod() {
  local end=$((SECONDS + 120)) p=""
  until p=$(cur_pod "$1") && [ -n "$p" ]; do
    [ "$SECONDS" -lt "$end" ] || { echo "d08: chưa có đúng một Pod $1 của template hiện tại sau 120 giây" >&2; return 1; }
    sleep 2
  done
  echo "$p"
}

echo "== 1. probe cho deploy/hello"
cat > hello-probes.yaml <<'EOF'
# strategic merge patch: initContainers và containers trộn theo name. readinessProbe dùng `$patch: replace` để thay nguyên
# probe httpGet của d02 thay vì trộn (trộn thì httpGet cộng tcpSocket mới bị từ chối: `may not specify more than 1 handler
# type`, đo). Probe chưa có trên template (startupProbe, livenessProbe của hello và log-shipper) KHÔNG đặt `$patch: replace`:
# với key chưa có, apiserver bỏ luôn khối đó và patch thành no-op cho probe ấy (đo trên chuỗi d01–d08 từ gốc, 2026-11-30).
# Patch giả định template là đầu ra của d07 (chưa có startup/liveness) hay của chính nó (đã có đúng các probe này). Nếu người
# học đã tự đặt startupProbe/livenessProbe kiểu khác (exec, tcpSocket) cho hello, trộn thường thêm httpGet bên cạnh và bị từ
# chối `may not specify more than 1 handler type`: khi đó sửa tay bằng `kubectl edit` rồi chạy lại.
spec:
  template:
    spec:
      initContainers:
      - name: log-shipper
        livenessProbe:
          exec:
            command: ["pidof", "tail"]
          periodSeconds: 10
          failureThreshold: 3
      containers:
      - name: hello
        startupProbe:
          httpGet:
            path: /healthz
            port: 8080
          periodSeconds: 2
          failureThreshold: 30
        livenessProbe:
          httpGet:
            path: /healthz
            port: 8080
          periodSeconds: 10
          failureThreshold: 3
        readinessProbe:
          $patch: replace
          tcpSocket:
            port: 8080
          periodSeconds: 5
EOF
k -n ckad patch deploy hello --patch-file hello-probes.yaml
k -n ckad rollout status deploy/hello --timeout=180s
P=$(wait_cur_pod hello)
k -n ckad get pod $P
k -n ckad get pod $P -o jsonpath='{range .status.containerStatuses[*]}{.name} started={.started} ready={.ready} at={.state.running.startedAt}{"\n"}{end}{range .status.conditions[?(@.type=="Ready")]}Ready={.lastTransitionTime}{"\n"}{end}'

echo "== 2. ephemeral container trong Pod $P"
has=$(k -n ckad get pod $P -o json | python3 -c '
import json, sys
p = json.load(sys.stdin)
print(sum(1 for e in p["spec"].get("ephemeralContainers") or [] if e.get("image") in ("busybox:1.37", "docker.io/library/busybox:1.37") and e.get("targetContainerName") == "hello"))')
if [ "$has" != 0 ]; then
  echo "Pod $P đã có ephemeral container busybox:1.37 --target=hello: không thêm cái thứ hai"
else
  timeout 60 kubectl -n ckad debug $P --image=busybox:1.37 --target=hello -- ps
fi
name=$(k -n ckad get pod $P -o jsonpath='{.spec.ephemeralContainers[?(@.targetContainerName=="hello")].name}' | awk '{print $1}')
end=$((SECONDS + 60))
until k -n ckad get pod $P -o jsonpath="{.status.ephemeralContainerStatuses[?(@.name==\"$name\")].state.terminated.exitCode}" | grep -q .; do
  [ "$SECONDS" -lt "$end" ] || { echo "d08: ephemeral container $name chưa chạy xong" >&2; break; }
  sleep 2
done
k -n ckad logs $P -c "$name" 2>&1 | head -8 || true

echo "== 3. Pod grpc-health"
install -m 644 /tmp/d08-grpc-health.yaml grpc-health.yaml
rm -f /tmp/d08-grpc-health.yaml
k apply -f grpc-health.yaml
k -n ckad wait --for=condition=Ready pod/grpc-health --timeout=90s

echo "== 4. crashy"
if k -n ckad get cm crashy-config -o jsonpath='{.data.app\.conf}' | grep -q .; then
  echo "ConfigMap crashy-config đã có key app.conf: đã sửa ở lần trước"
  if [ -s crash-exit.txt ]; then
    code=$(cat crash-exit.txt)
  else
    # Không còn ghi chú của lần trước: lấy mã `exit N` trong lệnh của template (cùng nguồn verify dùng).
    code=$(k -n ckad get deploy crashy -o jsonpath='{.spec.template.spec.containers[?(@.name=="crashy")].command}' | grep -o 'exit [0-9]*' | head -n1 | cut -d' ' -f2)
    [ -n "$code" ] || { echo "d08: không có crash-exit.txt và không đọc được exit N trong template crashy" >&2; exit 1; }
    echo "$code" > crash-exit.txt
    echo "không có crash-exit.txt: mã thoát lấy từ lệnh của template ($code)"
  fi
else
  C=$(wait_cur_pod crashy)
  # Chờ (theo đồng hồ) tới khi Pod đã crash và có sự kiện BackOff.
  end=$((SECONDS + 180))
  until k -n ckad get events --field-selector involvedObject.name=$C,reason=BackOff -o name | grep -q .; do
    [ "$SECONDS" -lt "$end" ] || { echo "d08: chưa thấy BackOff của $C sau 180 giây" >&2; exit 1; }
    sleep 3
  done
  k -n ckad get events --sort-by=.lastTimestamp > ~/drills/d08/events.txt
  grep crashy ~/drills/d08/events.txt | tail -6
  # `logs -p` đọc container trước đó; kubelet chỉ giữ một container đã chết mỗi Pod, nên lúc container hiện tại cũng đã
  # chết (STATUS Error) thì bản trước đã bị dọn và -p báo `unable to retrieve container logs` (đo). Khi đó `logs` đọc chính
  # lần crash vừa rồi.
  if k -n ckad logs -p $C > /tmp/d08-crash.log 2>/dev/null && grep -q '^FATAL' /tmp/d08-crash.log; then echo "(logs -p)"
  else k -n ckad logs $C > /tmp/d08-crash.log; echo "(logs: -p không đọc được container trước)"; fi
  mv /tmp/d08-crash.log ~/drills/d08/crashy.log
  cat ~/drills/d08/crashy.log
  code=$(k -n ckad get pod $C -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode}')
  [ -n "$code" ] || code=$(k -n ckad get pod $C -o jsonpath='{.status.containerStatuses[0].state.terminated.exitCode}')
  echo "$code" > crash-exit.txt
  echo "mã thoát: $code"
  if ! k -n ckad get pod crashy-debug >/dev/null 2>&1; then
    timeout 60 kubectl -n ckad debug $C --copy-to=crashy-debug --container=crashy -- sleep 3600
  fi
  k -n ckad wait --for=condition=Ready pod/crashy-debug --timeout=90s
  k -n ckad exec crashy-debug -c crashy -- ls /config
  k -n ckad patch cm crashy-config --type=json -p '[{"op":"move","from":"/data/app.cfg","path":"/data/app.conf"}]'
  k -n ckad rollout restart deploy/crashy
fi
k -n ckad rollout status deploy/crashy --timeout=120s
# crashy đã sửa mà bản sao chưa có (bị xoá): sao chép Pod crashy đang chạy cũng cho cùng spec (volume, resources).
if ! k -n ckad get pod crashy-debug >/dev/null 2>&1; then
  C=$(wait_cur_pod crashy)
  timeout 60 kubectl -n ckad debug $C --copy-to=crashy-debug --container=crashy -- sleep 3600
  k -n ckad wait --for=condition=Ready pod/crashy-debug --timeout=90s
fi
k -n ckad get pod crashy-debug

echo "== 5. top"
# Pod load-* chưa bị xoá (Pod đang kết thúc không tính, như load.sh).
live_load() {
  k -n ckad get pod -o json | python3 -c '
import json, sys
for p in json.load(sys.stdin)["items"]:
    if p["metadata"]["name"].startswith("load-") and not p["metadata"].get("deletionTimestamp"): print(p["metadata"]["name"])'
}
if live_load | grep -q .; then
  end=$((SECONDS + 240)); top=""
  while [ "$SECONDS" -lt "$end" ]; do
    # Đủ năm Pod có số liệu và Pod đầu bảng ≥ 10m CPU (Pod vừa tạo cần một chu kỳ scrape của metrics-server).
    out=$(k -n ckad top pod -l app=load --sort-by=cpu --no-headers 2>/dev/null || true)
    if [ "$(printf '%s\n' "$out" | grep -c '^load-')" = 5 ] && [ "$(printf '%s\n' "$out" | awk 'NR==1{sub("m","",$2); print ($2>=10)}')" = 1 ]; then
      top=$(printf '%s\n' "$out" | awk 'NR==1{print $1}'); break
    fi
    sleep 5
  done
  if [ -n "$top" ]; then
    printf '%s\n' "$out" | tee top-cpu.txt     # đúng bảng đã kiểm ở trên (đủ năm Pod, đầu bảng ≥ 10m), không gọi top lần nữa
  else
    echo "d08: metrics-server chưa cho số liệu của năm Pod load-* sau 240 giây" >&2; exit 1
  fi
  k -n ckad delete pod $(live_load) --timeout=60s
else
  [ -s top-cpu.txt ] || { echo "d08: không còn Pod load-* và không có ~/ckad/d08/top-cpu.txt của lần chạy trước" >&2; exit 1; }
  top=$(grep -m1 '^load-' top-cpu.txt | awk '{print $1}')
  [ -n "$top" ] || { echo "d08: ~/ckad/d08/top-cpu.txt không có dòng load-*" >&2; exit 1; }
  echo "Pod load-* đã xoá ở lần trước; Pod ngốn CPU nhất (top-cpu.txt): $top"
fi

printf 'CRASH_EXIT=%s\nTOP_CPU_POD=%s\n' "$code" "$top" > ~/drills/d08/answers.env
cat ~/drills/d08/answers.env
