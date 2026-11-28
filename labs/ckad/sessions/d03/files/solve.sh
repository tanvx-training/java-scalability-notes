# d03 — phần lời giải chạy trên cka-cp bằng user ubuntu (apply.sh đã đặt bốn manifest của files/ vào /tmp/d03/).
# Chạy lại được: Job đã Complete/Failed đúng spec thì apply là `unchanged` và dùng lại; Job khác spec (template bất biến) thì
# xoá rồi tạo lại; export-once chạy lại mỗi lần (TTL dọn nó sau 60 giây) và tệp bằng chứng được ghi mới; reason đo lại.
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d03
mkdir -p $D ~/drills/d03
for f in report-indexed.yaml export-once.yaml slow.yaml ckad-cleanup.yaml; do install -m 644 /tmp/d03/$f $D/$f; done
rm -rf /tmp/d03

# ensure_job <tên> <tệp>: apply; spec bất biến của Job khác tệp thì xoá Job (cả Pod) rồi apply lại.
ensure_job() {
  if ! k apply -f "$2" 2>/tmp/d03-apply.err; then
    grep -q 'immutable' /tmp/d03-apply.err || { cat /tmp/d03-apply.err >&2; return 1; }
    k -n ckad delete job "$1" --wait=true --timeout=90s
    k apply -f "$2"
  fi
  rm -f /tmp/d03-apply.err
}

echo "== Job Indexed report-indexed: 3 phần, 2 Pod song song"
ensure_job report-indexed $D/report-indexed.yaml
k -n ckad wait --for=condition=complete job/report-indexed --timeout=180s
k -n ckad get job report-indexed
k -n ckad get pod -l batch.kubernetes.io/job-name=report-indexed \
  -o custom-columns=POD:.metadata.name,INDEX:.metadata.annotations.batch\\.kubernetes\\.io/job-completion-index,STATUS:.status.phase,NODE:.spec.nodeName
for i in 0 1 2; do k -n ckad logs -l batch.kubernetes.io/job-name=report-indexed,batch.kubernetes.io/job-completion-index=$i; done

echo "== Job export-once: TTL 60 giây; lưu bằng chứng trước khi bị dọn"
k -n ckad delete job export-once --ignore-not-found --wait=true --timeout=90s
k apply -f $D/export-once.yaml
k -n ckad wait --for=condition=complete job/export-once --timeout=120s
k -n ckad get job export-once -o yaml > ~/drills/d03/export-once.yaml
grep -E '^  (uid|creationTimestamp|ttlSecondsAfterFinished|completionTime):' ~/drills/d03/export-once.yaml
t0=$SECONDS; end=$((SECONDS + 150))   # vòng chờ giới hạn theo đồng hồ (mỗi kubectl có --request-timeout=15s)
while [ "$SECONDS" -lt "$end" ] && k -n ckad get job export-once >/dev/null 2>&1; do sleep 3; done
if k -n ckad get job export-once >/dev/null 2>&1; then echo "d03: Job export-once chưa bị TTL dọn sau 150 giây" >&2; exit 1; fi
echo "Job export-once đã bị dọn khoảng $((SECONDS - t0)) giây sau khi Complete"

echo "== tình huống hỏng: Job slow cần 60 giây, activeDeadlineSeconds 20"
ensure_job slow $D/slow.yaml
k -n ckad wait --for=condition=failed job/slow --timeout=120s
reason=$(k -n ckad get job slow -o jsonpath='{.status.conditions[?(@.type=="Failed")].reason}')
k -n ckad get job slow
k -n ckad get job slow -o jsonpath='{range .status.conditions[*]}{.type} {.status} {.reason}: {.message}{"\n"}{end}'
[ "$reason" = DeadlineExceeded ] || { echo "d03: Job slow Failed vì '$reason', không phải DeadlineExceeded" >&2; exit 1; }

echo "== CronJob ckad-cleanup (suspend) và Job cleanup-manual tạo từ nó"
k apply -f $D/ckad-cleanup.yaml
cj_uid=$(k -n ckad get cronjob ckad-cleanup -o jsonpath='{.metadata.uid}')
own=$(k -n ckad get job cleanup-manual -o jsonpath='{.metadata.ownerReferences[0].uid}' 2>/dev/null || true)
if [ "$own" != "$cj_uid" ]; then
  k -n ckad delete job cleanup-manual --ignore-not-found --wait=true --timeout=90s
  k -n ckad create job cleanup-manual --from=cronjob/ckad-cleanup
fi
k -n ckad wait --for=condition=complete job/cleanup-manual --timeout=120s
k -n ckad get job cleanup-manual -o yaml > ~/drills/d03/cleanup-manual.yaml
k -n ckad logs job/cleanup-manual
k -n ckad get cronjob,job

printf 'DEADLINE_REASON=%s\nPICK_1=DaemonSet\nPICK_2=StatefulSet\nPICK_3=Job\n' "$reason" > ~/drills/d03/answers.env
cat ~/drills/d03/answers.env
