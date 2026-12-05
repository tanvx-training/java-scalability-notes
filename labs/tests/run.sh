#!/bin/bash
# Chạy: /bin/bash labs/tests/run.sh   (bash 3.2 của macOS)
HERE="$(cd "$(dirname "$0")" && pwd)"
LABS="$(dirname "$HERE")"
LAB="$LABS/lab"
export LAB_ROOT="$HERE/fixtures"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
STUBPATH="$HERE/stubs:/usr/bin:/bin"
FAILS=0
CASES=0

# new_case: dọn log, đặt biến cho ca mới
new_case() {
  export MP_LOG="$WORK/mp.log"
  rm -f "$MP_LOG" "$MP_LOG.run"
  : > "$MP_LOG"
  export DK_LOG="$WORK/dk.log"; : > "$DK_LOG"
  OUT="$WORK/out"; ERR="$WORK/err"
  unset MP_SNAPHDR MP_LIST MP_FAIL MP_FAIL_RC MP_SNAPS MP_NOCTR DK_MISSING TRACE FAIL DF_AVAIL_KB DF_FAIL LAB_SNAPSHOT_MIN_FREE_GB LAB_DISK_PATH
}
# run_lab <stdin> args... : chạy lab với stub, đặt RC
run_lab() {
  local input="$1"; shift
  RC=0
  printf '%s' "$input" | env PATH="$STUBPATH" LAB_WAIT_SECS=2 LAB_POLL_SECS=0 /bin/bash "$LAB" "$@" >"$OUT" 2>"$ERR" || RC=$?
}
check() { # check <tên> <điều kiện: 0 = đạt>
  CASES=$((CASES+1))
  if [ "$2" -eq 0 ]; then echo "ok   $1"; else echo "FAIL $1"; FAILS=$((FAILS+1)); fi
}
log_empty() { [ ! -s "$MP_LOG" ]; }
has() { grep -q -- "$2" "$1"; }
count() { grep -c -- "$2" "$1" || true; }

# ---- Chặn tiền tố (viết trước mọi lệnh khác) ----
new_case; run_lab "" up bad
[ "$RC" -ne 0 ] && has "$ERR" 'cp1'; a=$?
log_empty; b=$?
check "up bad: từ chối, nhắc cp1, log rỗng" $((a+b))

new_case; run_lab "" up noprefix
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "tiền tố rỗng: từ chối, log rỗng" $((a+b))

guard_direct() { # guard_direct <args…>: gọi mp trực tiếp qua lib với chương trình tst
  RC=0
  env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" MP_LOG="$MP_LOG" /bin/bash -c '
    . "$1/lib/core.sh"; . "$1/lib/multipass.sh"; load_program tst; shift 1; mp "$@"' _ "$LABS" "$@" >"$OUT" 2>"$ERR" || RC=$?
}
for args in "delete cp1" "restore w1.snap" "delete tst-a cp1" "stop w2" "start --all" "delete --all" \
            "purge" "snapshot w1" "exec cp1 -- ls" "transfer f cp1:/tmp" "info w1:x" "delete --purge cp1" \
            "launch --name cp1 24.04" "delete" "start" "frobnicate tst-a" "delete tst-a.snap cp1.snap" \
            "delete -- cp1" "stop --cpus 2 cp1" \
            "stop -c cp1 tst-a" "exec -n cp1 tst-a -- ls" "restore -d cp1.snap tst-a.snap" \
            "delete -pa tst-a" "delete -ap tst-a" "delete --all" "delete --bogus tst-a" \
            "launch --name=cp1 24.04" "launch --bridged --name tst-a 24.04" "stop -t 1 tst-a" \
            "delete --purge=1 tst-a" \
            "stop -a:-v tst-a" "stop -at:-v tst-a" "delete -pa:-v tst-a" "delete -a:--purge tst-a" \
            "stop --all:-v tst-a" "stop -v2 tst-a" "stop -vv tst-a"; do
  new_case; guard_direct $args
  [ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
  check "mp $args: từ chối, log rỗng" $((a+b))
done
new_case; guard_direct stop "--force --all" tst-a
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "mp stop '--force --all' (token có khoảng trắng): từ chối" $((a+b))
new_case; guard_direct stop "-v tst-a"
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "mp stop '-v tst-a' (một token): từ chối" $((a+b))
for args in "stop tst-a" "restore tst-a.snap" "info tst-a tst-b" "exec tst-a -- ls cp1" "transfer f tst-a:/tmp" "delete --purge tst-a" "delete -p tst-a" "list --format csv" "launch --name tst-a --cpus 1 --memory 1G --disk 5G 24.04" "exec -n tst-a -- ls" "restore -d tst-a.snap"; do
  new_case; guard_direct $args
  [ "$RC" -eq 0 ]; a=$?; [ "$(wc -l < "$MP_LOG" | tr -d ' ')" = 1 ]; b=$?
  check "mp $args: cho phép, một lời gọi" $((a+b))
done

# ---- Lệnh ----
new_case; run_lab "" up tst
[ "$RC" -eq 0 ]; a=$?
[ "$(count "$MP_LOG" '^launch')" = 2 ]; b=$?
has "$MP_LOG" 'launch --name tst-a --cpus 2 --memory 3G --disk 20G 24.04'; c=$?
has "$MP_LOG" 'launch --name tst-b --cpus 1 --memory 2G --disk 15G 24.04'; d=$?
check "up tst (chưa có VM): launch đúng mỗi VM với spec" $((a+b+c+d))

new_case; MP_LIST='tst-a,Stopped,,,Ubuntu 24.04 LTS,""
tst-b,Stopped,,,Ubuntu 24.04 LTS,""'; export MP_LIST; run_lab "" up tst
[ "$RC" -eq 0 ]; a=$?
has "$MP_LOG" '^start tst-a'; b=$?
! has "$MP_LOG" '^launch'; c=$?
check "up tst (Stopped): start, không launch" $((a+b+c))

new_case; MP_LIST='tst-a,Running,10.0.0.1,,Ubuntu 24.04 LTS,""
tst-b,Running,10.0.0.2,,Ubuntu 24.04 LTS,""'; export MP_LIST; run_lab "" up tst
! has "$MP_LOG" '^launch'; a=$?; ! has "$MP_LOG" '^start'; b=$?
check "up tst (đã Running): không làm gì" $((a+b))

new_case; MP_FAIL=launch; export MP_FAIL; run_lab "" up tst
[ "$RC" -ne 0 ]; a=$?; has "$ERR" '^lab: '; b=$?
! has "$ERR" '^+'; c=$?
check "up tst khi launch lỗi: mã khác 0, thông báo lab:" $((a+b+c))

new_case; MP_LIST='tst-a,Running,10.0.0.1,,Ubuntu 24.04 LTS,""
tst-b,Running,10.0.0.2,,Ubuntu 24.04 LTS,""
cp1,Running,10.0.0.3,,Ubuntu 24.04 LTS,""'; export MP_LIST; run_lab "" down tst
[ "$RC" -eq 0 ]; a=$?; has "$MP_LOG" '^stop tst-a tst-b$'; b=$?; ! has "$MP_LOG" 'cp1'; c=$?
check "down tst: stop đúng VM của tst" $((a+b+c))

new_case; MP_LIST='cp1,Running,10.0.0.3,,Ubuntu 24.04 LTS,""
w1,Stopped,,,Ubuntu 24.04 LTS,""
w2,Stopped,,,Ubuntu 24.04 LTS,""'; export MP_LIST
run_lab "n
" destroy tst
! has "$MP_LOG" '^delete'; a=$?
check "destroy tst (không VM của tst): không delete" $a

new_case; MP_LIST='tst-a,Running,10.0.0.1,,Ubuntu 24.04 LTS,""
tst-b,Stopped,,,Ubuntu 24.04 LTS,""
cp1,Stopped,,,Ubuntu 24.04 LTS,""
w1,Stopped,,,Ubuntu 24.04 LTS,""
w2,Stopped,,,Ubuntu 24.04 LTS,""'; export MP_LIST
run_lab "n
" destroy tst
! has "$MP_LOG" '^delete'; a=$?; has "$OUT" 'tst-a'; b=$?
check "destroy tst, trả lời n: không delete, có liệt kê VM" $((a+b))
run_lab "" destroy tst
! has "$MP_LOG" '^delete'; a=$?; [ "$RC" -ne 0 ]; b=$?
check "destroy tst, stdin rỗng: không delete" $((a+b))
run_lab "" destroy tst --yes
[ "$RC" -eq 0 ]; a=$?; [ "$(count "$MP_LOG" '^delete')" = 1 ]; b=$?
has "$MP_LOG" '^delete --purge tst-a tst-b$'; c=$?
! has "$MP_LOG" 'cp1\|w1\|w2'; d=$?
check "destroy tst --yes: delete đúng VM của tst, không VM khác" $((a+b+c+d))

new_case; MP_LIST='tst-a,Running,10.0.0.1,,Ubuntu 24.04 LTS,""
cp1,Stopped,,,Ubuntu 24.04 LTS,""'; export MP_LIST; run_lab "" status tst
[ "$RC" -eq 0 ]; a=$?; ! has "$OUT" 'cp1'; b=$?; has "$OUT" 'tst-a'; c=$?; has "$OUT" 'tst-b'; d=$?
check "status tst: không nhắc cp1, có VM của tst" $((a+b+c+d))

new_case; run_lab "" up nope
[ "$RC" -eq 1 ]; a=$?; has "$ERR" "lab: không có chương trình 'nope'"; b=$?
check "up nope: lỗi, mã 1" $((a+b))

new_case; run_lab "" up '../x'
[ "$RC" -eq 1 ]; a=$?; log_empty; b=$?
check "tên chương trình không hợp lệ: mã 1" $((a+b))

new_case; run_lab ""
[ "$RC" -eq 1 ]; a=$?; has "$OUT" 'Cách dùng'; b=$?
check "lab không tham số: in trợ giúp, mã 1" $((a+b))

new_case; run_lab "" help
[ "$RC" -eq 0 ]; a=$?; has "$OUT" 'Cách dùng'; b=$?
check "lab help: mã 0" $((a+b))

new_case; RC=0; env PATH="/usr/bin:/bin" LAB_ROOT="$HERE/fixtures" /bin/bash "$LAB" up tst >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -eq 1 ]; a=$?; has "$ERR" 'lab: chưa cài multipass'; b=$?
check "không có multipass: lỗi, mã 1" $((a+b))

new_case; RC=0; (cd / && env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" /bin/bash "$LAB" status tst >"$OUT" 2>"$ERR") || RC=$?
[ "$RC" -eq 0 ]; a=$?
check "chạy từ thư mục khác" $a

# Đối số không bị mở rộng glob: 't*' không được thành 'tst' dù thư mục hiện tại có tệp tên tst.
new_case; mkdir -p "$WORK/globdir"; : > "$WORK/globdir/tst"
RC=0; (cd "$WORK/globdir" && env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" /bin/bash "$LAB" status 't*' >"$OUT" 2>"$ERR") || RC=$?
[ "$RC" -eq 1 ]; a=$?; has "$ERR" "không có chương trình 't\*'"; b=$?; log_empty; c=$?
check "đối số 't*' không bị glob thành tên chương trình" $((a+b+c))

# prefix_ok / guard_vm hoạt động độc lập với load_program
RC=0; new_case
env PATH="$STUBPATH" /bin/bash -c '. "$1/lib/core.sh"; . "$1/lib/multipass.sh"; LAB_PREFIX="a-
b-"; mp stop a-x' _ "$LABS" >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "LAB_PREFIX nhiều dòng: từ chối" $((a+b))

new_case; RC=0
env PATH="$STUBPATH" /bin/bash -c '. "$1/lib/core.sh"; . "$1/lib/multipass.sh"; mp stop tst-a' _ "$LABS" >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "chưa load_program: mp từ chối" $((a+b))

new_case; mkdir -p "$WORK/fx/vv"; printf 'LAB_PREFIX="vv-"\nLAB_VMS="vv-a vv-B"\nLAB_CP="vv-a"\nlab_vm_spec() { echo "1 1G 1G"; }\n' > "$WORK/fx/vv/env.sh"
RC=0; env PATH="$STUBPATH" LAB_ROOT="$WORK/fx" /bin/bash "$LAB" up vv >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "LAB_VMS tên không hợp lệ: từ chối" $((a+b))

new_case; RC=0; MP_LIST='tst-a,Running,1.1.1.1,,x,""'; export MP_LIST
printf '%s' "" | env PATH="$STUBPATH" LAB_WAIT_SECS=abc /bin/bash "$LAB" up tst >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -ne 0 ]; a=$?; has "$ERR" '^lab: '; b=$?; ! has "$ERR" 'syntax\|arithmetic'; c=$?
check "LAB_WAIT_SECS không phải số: thông báo lab:" $((a+b+c))

new_case; MP_FAIL=list; export MP_FAIL; run_lab "" up tst
[ "$RC" -ne 0 ]; a=$?; has "$ERR" '^lab: không đọc được danh sách'; b=$?; ! has "$MP_LOG" '^launch'; c=$?
check "mp list lỗi: up chết, không launch" $((a+b+c))
run_lab "y
" destroy tst --yes
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^delete'; b=$?
check "mp list lỗi: destroy chết, không delete" $((a+b))

# ---- Lệnh theo buổi ----
RUNNING='tst-a,Running,10.0.0.1,,Ubuntu 24.04 LTS,""
tst-b,Running,10.0.0.2,,Ubuntu 24.04 LTS,""'
SNAPS_A1="tst-a.m-a1 tst-b.m-a1"
trace_is() { [ "$(tr '\n' ' ' < "$TRACE" | sed 's/ $//')" = "$1" ]; }
sess_case() { new_case; MP_LIST="$RUNNING"; export MP_LIST; TRACE="$WORK/trace"; : > "$TRACE"; export TRACE; }

sess_case; run_lab "" verify tst a2
[ "$RC" -eq 0 ]; a=$?; trace_is "a2/verify"; b=$?; has "$OUT" '✓ a2 verify'; c=$?; has "$OUT" '→ 1/1 đạt'; d=$?
check "verify tst a2: chạy a2/verify.sh, mã 0" $((a+b+c+d))
sess_case; FAIL=a2/verify; export FAIL; run_lab "" verify tst a2
[ "$RC" -eq 1 ]; a=$?; has "$OUT" '✗ a2 verify'; b=$?
check "verify tst a2 hỏng: mã 1, in ✗" $((a+b))

sess_case; run_lab "" check tst a2
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/verify"; b=$?
check "check tst a2: chạy a1/verify.sh" $((a+b))
sess_case; run_lab "" check tst a3
[ "$RC" -eq 0 ]; a=$?; trace_is "a3/check"; b=$?
check "check tst a3: chạy a3/check.sh, không chạy a2/verify.sh" $((a+b))
sess_case; run_lab "" check tst a1
[ "$RC" -eq 0 ]; a=$?; [ ! -s "$TRACE" ]; b=$?
check "check tst a1: chỉ kiểm VM đang chạy" $((a+b))
sess_case; FAIL=a1/verify; export FAIL; run_lab "" check tst a2
[ "$RC" -eq 1 ]; a=$?
check "check tst a2 hỏng: mã 1" $a

sess_case; run_lab "" begin tst a2
[ "$RC" -eq 0 ]; a=$?; tail -n 3 "$TRACE" | head -n 2 | tr "\n" " " | grep -q "^a2/setup b1/run "; b=$?
check "begin tst a2: check, setup.sh, lab_break chạy breaks/b1/run.sh" $((a+b))
sess_case; FAIL=a1/verify; export FAIL; run_lab "" begin tst a2
[ "$RC" -eq 1 ]; a=$?; trace_is "a1/verify"; b=$?; has "$ERR" 'chưa đạt, thử: ./labs/lab restore tst a1$'; c=$?
check "begin tst a2, check hỏng: không setup, gợi ý restore a1" $((a+b+c))
sess_case; run_lab "" begin tst a1
[ "$RC" -eq 0 ]; a=$?; trace_is ""; b=$?; has "$OUT" 'không có setup.sh'; c=$?
check "begin tst a1: không có setup.sh thì báo, mã 0" $((a+b+c))
sess_case; run_lab "" begin bse b1
[ "$RC" -eq 0 ]; a=$?; trace_is "b1/check b1/setup"; b=$?
check "begin bse b1 (buổi đầu có check.sh): chạy b1/check rồi b1/setup, mã 0" $((a+b))
sess_case; FAIL=b1/check; export FAIL; run_lab "" begin bse b1
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'restore tst a2'; b=$?; trace_is "b1/check"; c=$?
check "begin bse b1, check.sh hỏng: dừng, gợi ý restore tst a2, không setup/apply" $((a+b+c))

sess_case; run_lab "" break tst b1
[ "$RC" -eq 0 ]; a=$?; trace_is "b1/run"; b=$?
check "break tst b1: chạy breaks/b1/run.sh" $((a+b))
sess_case; run_lab "" break tst nope
[ "$RC" -eq 1 ]; a=$?; has "$ERR" "lab: không có lỗi 'nope'"; b=$?
check "break tst nope: lỗi, mã 1" $((a+b))
sess_case; run_lab "" break tst '../x'
[ "$RC" -eq 1 ]; a=$?; has "$ERR" '^lab: '; b=$?
check "break tên có '..': từ chối" $((a+b))

sess_case; run_lab "" verify tst zz
[ "$RC" -eq 1 ]; a=$?; has "$ERR" "^lab: không có buổi 'zz' trong chương trình 'tst'$"; b=$?
check "verify tst zz: không có buổi, mã 1" $((a+b))
sess_case; run_lab "" verify tst a4
[ "$RC" -eq 1 ]; a=$?; has "$ERR" "^lab: buổi 'a4' chưa có script$"; b=$?
check "verify tst a4 (trong ORDER, không thư mục): mã 1" $((a+b))
sess_case; run_lab "" verify tst '../a2'
[ "$RC" -eq 1 ]; a=$?; has "$ERR" '^lab: không có buổi'; b=$?
check "verify id có '..': từ chối" $((a+b))
sess_case; MP_LIST='tst-a,Stopped,,,x,""
tst-b,Running,10.0.0.2,,x,""'; export MP_LIST; run_lab "" verify tst a2
[ "$RC" -eq 1 ]; a=$?; has "$ERR" '^lab: VM tst-a đang dừng, chạy: ./labs/lab up tst$'; b=$?; trace_is ""; c=$?
check "verify khi VM Stopped: báo ./labs/lab up, không chạy script" $((a+b+c))

sess_case; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "" restore tst a3 --yes
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/apply a2/apply a3/apply a3/verify"; b=$?
has "$MP_LOG" '^stop tst-a tst-b$'; c=$?
has "$MP_LOG" '^restore tst-a.m-a1 --destructive$'; d=$?; has "$MP_LOG" '^restore tst-b.m-a1 --destructive$'; e=$?
has "$MP_LOG" '^start tst-a tst-b$'; f=$?; ! has "$MP_LOG" '^delete'; g=$?
check "restore tst a3 --yes có mốc a1: stop, restore từng VM, start, apply lại a1 (mốc) rồi a2 a3, verify a3" $((a+b+c+d+e+f+g))
sess_case; run_lab "" restore tst a3 --yes
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/apply a2/apply a3/apply a3/verify"; b=$?
! has "$MP_LOG" '^restore'; c=$?; has "$MP_LOG" '^delete --purge tst-a tst-b$'; d=$?
check "restore tst a3 --yes không snapshot: dựng lại, apply từ đầu" $((a+b+c+d))
sess_case; MP_SNAPS="tst-a.m-a1"; export MP_SNAPS; run_lab "" restore tst a3 --yes
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/apply a2/apply a3/apply a3/verify"; b=$?; ! has "$MP_LOG" '^restore'; c=$?
check "restore: snapshot chỉ có trên một VM thì không dùng" $((a+b+c))
sess_case; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "" restore tst a1 --yes
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/apply a1/verify"; b=$?
check "restore tst a1 (đúng mốc): apply lại a1 (trạng thái không bền mất khi chụp lúc VM dừng), verify" $((a+b))
sess_case; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "n
" restore tst a3
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^stop\|^restore\|^delete'; b=$?; has "$OUT" 'tst-a'; c=$?; trace_is ""; d=$?
check "restore trả lời n: không đổi gì, có liệt kê VM" $((a+b+c+d))
sess_case; run_lab "" restore tst a3
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^delete'; b=$?
check "restore stdin rỗng: không xoá VM" $((a+b))
sess_case; FAIL=a2/apply; export FAIL; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "" restore tst a3 --yes
[ "$RC" -eq 1 ]; a=$?; trace_is "a1/apply a2/apply"; b=$?; has "$ERR" "apply.sh của 'a2' lỗi"; c=$?
check "restore: apply hỏng thì dừng, mã 1" $((a+b+c))
sess_case; FAIL=a3/verify; export FAIL; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "" restore tst a3 --yes
[ "$RC" -eq 1 ]; a=$?
check "restore: verify cuối hỏng thì mã 1" $a
# Dò snapshot lỗi (mã khác 0 và khác 2 của "không có") phải dừng, không được coi là "không có mốc" rồi xoá VM.
for yes in "--yes" ""; do
  sess_case; MP_SNAPS="$SNAPS_A1"; MP_FAIL=info; MP_FAIL_RC=1; export MP_SNAPS MP_FAIL MP_FAIL_RC
  run_lab "y
" restore tst a3 $yes
  [ "$RC" -ne 0 ]; a=$?; has "$ERR" 'không dò được snapshot tst-a.m-a1 (multipass trả mã 1)'; b=$?
  ! has "$MP_LOG" '^delete\|^restore\|^stop\|^launch'; c=$?; trace_is ""; d=$?
  check "restore ${yes:-(trả lời y)} khi dò snapshot lỗi: dừng, không xoá/khôi phục/dừng VM" $((a+b+c+d))
done
sess_case; MP_FAIL=info; MP_FAIL_RC=3; export MP_FAIL MP_FAIL_RC; run_lab "" snapshot tst manual-1 --yes
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'không dò được snapshot'; b=$?; ! has "$MP_LOG" '^delete\|^snapshot\|^stop'; c=$?
check "snapshot khi dò snapshot lỗi: dừng trước khi dừng VM" $((a+b+c))
sess_case; run_lab "" restore tst a3 --yes
[ "$RC" -eq 0 ]; a=$?; has "$MP_LOG" '^delete --purge tst-a tst-b$'; b=$?
check "restore khi multipass trả 2 kèm 'No such snapshot': dựng lại như cũ" $((a+b))
# Mã 2 là mã lỗi chung của multipass: không kèm thông báo "không có" thì vẫn là lỗi dò, phải dừng.
sess_case; MP_FAIL=info; export MP_FAIL; run_lab "" restore tst a3 --yes
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'không dò được snapshot'; b=$?; ! has "$MP_LOG" '^delete\|^restore\|^stop\|^launch'; c=$?
check "restore --yes khi multipass trả 2 với lỗi khác: dừng, không xoá VM" $((a+b+c))

# Restore về buổi trước mốc đầu tiên: lời hỏi nói rõ snapshot (cả mốc sau) sẽ mất theo VM.
ms="$WORK/fx-ms"; rm -rf "$ms"; cp -R "$HERE/fixtures/tst" "$ms.tmp"; mkdir -p "$ms"; mv "$ms.tmp" "$ms/tst"
printf 'a2 m-a2\n' > "$ms/tst/milestones"
sess_case; MP_SNAPS="tst-a.m-a2 tst-b.m-a2"; export MP_SNAPS
RC=0; printf 'n\n' | env PATH="$STUBPATH" LAB_ROOT="$ms" LAB_WAIT_SECS=2 LAB_POLL_SECS=0 /bin/bash "$LAB" restore tst a1 >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -ne 0 ]; a=$?; has "$OUT" 'xoá luôn MỌI snapshot'; b=$?; has "$OUT" 'gồm cả mốc: m-a2'; c=$?
has "$OUT" './labs/lab selftest tst'; d=$?; ! has "$MP_LOG" '^delete\|^stop\|^restore'; e=$?
check "restore về trước mốc đầu: hỏi kèm cảnh báo mất snapshot m-a2 và cách chụp lại; trả lời n thì không đổi gì" $((a+b+c+d+e))
sess_case; MP_SNAPS="tst-a.m-a2 tst-b.m-a2"; export MP_SNAPS
RC=0; printf '' | env PATH="$STUBPATH" LAB_ROOT="$ms" LAB_WAIT_SECS=2 LAB_POLL_SECS=0 /bin/bash "$LAB" restore tst a1 --yes >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/apply a1/verify"; b=$?; has "$MP_LOG" '^delete --purge tst-a tst-b$'; c=$?
check "restore về trước mốc đầu --yes: dựng lại, áp a1, verify" $((a+b+c))

# Cảnh báo dựng lại VM liệt kê cả snapshot không thuộc milestones của chương trình này (vd. mốc của chương trình dùng chung VM).
ms2="$WORK/fx-ms2"; rm -rf "$ms2"; cp -R "$HERE/fixtures/tst" "$ms2.tmp"; mkdir -p "$ms2"; mv "$ms2.tmp" "$ms2/tst"
printf 'a2 own-1\n' > "$ms2/tst/milestones"
OTHER_SNAPS="tst-a.own-1 tst-b.own-1 tst-a.ckad-mid tst-b.ckad-mid"
sess_case; MP_SNAPS="$OTHER_SNAPS"; export MP_SNAPS
RC=0; printf 'n\n' | env PATH="$STUBPATH" LAB_ROOT="$ms2" LAB_WAIT_SECS=2 LAB_POLL_SECS=0 /bin/bash "$LAB" restore tst a1 >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -ne 0 ]; a=$?; has "$OUT" 'gồm cả mốc: own-1'; b=$?; has "$OUT" '^Snapshot khác cũng mất: ckad-mid$'; c=$?
! has "$MP_LOG" '^delete\|^stop\|^restore'; d=$?
check "restore dựng lại: liệt kê mốc own-1 và snapshot khác ckad-mid (không lặp own-1), trả lời n thì không xoá" $((a+b+c+d))
sess_case; MP_SNAPS="$OTHER_SNAPS"; MP_SNAPLIST_FAIL=1; export MP_SNAPS MP_SNAPLIST_FAIL
RC=0; printf 'y\n' | env PATH="$STUBPATH" LAB_ROOT="$ms2" LAB_WAIT_SECS=2 LAB_POLL_SECS=0 /bin/bash "$LAB" restore tst a1 --yes >"$OUT" 2>"$ERR" || RC=$?
unset MP_SNAPLIST_FAIL
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'không liệt kê được snapshot'; b=$?; ! has "$MP_LOG" '^delete\|^stop\|^restore\|^launch'; c=$?
check "restore dựng lại khi không liệt kê được snapshot: dừng (fail-closed), không xoá VM" $((a+b+c))
sess_case; MP_SNAPS="tst-a.ckad-mid tst-b.ckad-mid"; export MP_SNAPS
run_lab "n
" selftest tst
[ "$RC" -ne 0 ]; a=$?; has "$OUT" '^Snapshot khác cũng mất: ckad-mid$'; b=$?; ! has "$MP_LOG" '^delete'; c=$?
check "selftest dựng sạch: cảnh báo snapshot khác ckad-mid, trả lời n thì không xoá" $((a+b+c))
sess_case; MP_SNAPS="tst-a.ckad-mid"; MP_SNAPLIST_FAIL=1; export MP_SNAPS MP_SNAPLIST_FAIL
run_lab "" selftest tst --yes
unset MP_SNAPLIST_FAIL
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'không liệt kê được snapshot'; b=$?; ! has "$MP_LOG" '^delete\|^launch'; c=$?
check "selftest dựng sạch khi không liệt kê được snapshot: dừng, không xoá VM" $((a+b+c))

# ---- Chặn chụp snapshot khi đĩa còn ít ----
sess_case; DF_AVAIL_KB=5242880; export DF_AVAIL_KB; run_lab "" snapshot tst manual-1 --yes
[ "$RC" -ne 0 ]; a=$?; has "$ERR" '5 GiB'; b=$?; has "$ERR" '10 GiB'; c=$?
! has "$MP_LOG" '^stop\|^snapshot\|^delete'; d=$?
check "snapshot khi đĩa còn 5 GiB: từ chối, nêu 5 và 10 GiB, không stop/snapshot/delete" $((a+b+c+d))
sess_case; DF_AVAIL_KB=5242880; export DF_AVAIL_KB; run_lab "" selftest tst --from a1 --yes
[ "$RC" -ne 0 ]; a=$?; trace_is "a1/apply a1/verify"; b=$?; has "$ERR" 'a1'; c=$?
has "$ERR" 'selftest tst --from a2'; d=$?; ! has "$MP_LOG" '^snapshot\|^stop'; e=$?
check "selftest --from a1 khi đĩa còn 5 GiB: verify xong rồi dừng, báo lệnh chạy tiếp, không chụp" $((a+b+c+d+e))
sess_case; DF_AVAIL_KB=11534336; export DF_AVAIL_KB; run_lab "" snapshot tst manual-1 --yes
[ "$RC" -eq 0 ]; a=$?; has "$MP_LOG" '^snapshot tst-a --name manual-1'; b=$?
check "snapshot khi đĩa còn 11 GiB: chụp bình thường" $((a+b))
sess_case; DF_AVAIL_KB=11534336; export DF_AVAIL_KB; LAB_SNAPSHOT_MIN_FREE_GB=20; export LAB_SNAPSHOT_MIN_FREE_GB
run_lab "" snapshot tst manual-1 --yes; unset LAB_SNAPSHOT_MIN_FREE_GB
[ "$RC" -ne 0 ]; a=$?
check "LAB_SNAPSHOT_MIN_FREE_GB=20 với 11 GiB: từ chối" $a

sess_case; DF_FAIL=1; export DF_FAIL; run_lab "" snapshot tst manual-1 --yes; unset DF_FAIL
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^stop\|^snapshot\|^delete'; b=$?
check "df lỗi: snapshot từ chối (fail closed), không stop/snapshot/delete" $((a+b))
sess_case; LAB_SNAPSHOT_MIN_FREE_GB=abc; export LAB_SNAPSHOT_MIN_FREE_GB; run_lab "" snapshot tst manual-1 --yes; unset LAB_SNAPSHOT_MIN_FREE_GB
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^stop\|^snapshot\|^delete'; b=$?
check "ngưỡng không phải số: từ chối, không stop/snapshot/delete" $((a+b))

sess_case; run_lab "" selftest tst --yes
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/apply a1/verify a2/apply a2/verify a3/apply a3/verify"; b=$?
has "$MP_LOG" '^snapshot tst-a --name m-a1$'; c=$?; has "$MP_LOG" '^snapshot tst-b --name m-a1$'; d=$?
has "$MP_LOG" '^delete --purge tst-a tst-b$'; e=$?; has "$OUT" "bỏ qua 'a4'"; f=$?
check "selftest --yes: apply+verify từng buổi có thư mục, chụp mốc a1, bỏ qua a4" $((a+b+c+d+e+f))
sess_case; FAIL=a2/verify; export FAIL; run_lab "" selftest tst --yes
[ "$RC" -eq 1 ]; a=$?; trace_is "a1/apply a1/verify a2/apply a2/verify"; b=$?; has "$ERR" "verify.sh của 'a2' chưa đạt"; c=$?
check "selftest dừng ở buổi đầu tiên hỏng" $((a+b+c))
sess_case; run_lab "" selftest tst --from a2
[ "$RC" -eq 0 ]; a=$?; trace_is "a2/apply a2/verify a3/apply a3/verify"; b=$?; ! has "$MP_LOG" '^delete'; c=$?
! has "$MP_LOG" '^snapshot'; d=$?
check "selftest --from a2: không xoá VM, bắt đầu từ a2" $((a+b+c+d))
sess_case; run_lab "n
" selftest tst
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^delete'; b=$?; trace_is ""; c=$?
check "selftest trả lời n: không xoá VM" $((a+b+c))

sess_case; run_lab "" snapshot tst manual-1
[ "$RC" -eq 0 ]; a=$?; has "$MP_LOG" '^stop tst-a tst-b$'; b=$?
has "$MP_LOG" '^snapshot tst-a --name manual-1$'; c=$?; has "$MP_LOG" '^snapshot tst-b --name manual-1$'; d=$?
has "$MP_LOG" '^start tst-a tst-b$'; e=$?
check "snapshot tst manual-1: stop, snapshot từng VM, start" $((a+b+c+d+e))
sess_case; MP_SNAPS="tst-a.manual-1 tst-b.manual-1"; export MP_SNAPS; run_lab "" snapshot tst manual-1 --yes
has "$MP_LOG" '^delete --purge tst-a.manual-1$'; a=$?; has "$MP_LOG" '^delete --purge tst-b.manual-1$'; b=$?
[ "$(grep -n '^delete' "$MP_LOG" | tail -n 1 | cut -d: -f1)" -lt "$(grep -n '^snapshot' "$MP_LOG" | head -n 1 | cut -d: -f1)" ]; c=$?
check "snapshot trùng tên --yes: xoá bản cũ trên mọi VM trước khi chụp" $((a+b+c))
sess_case; MP_SNAPS="tst-a.manual-1"; export MP_SNAPS; run_lab "n
" snapshot tst manual-1
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^delete\|^snapshot\|^stop'; b=$?
check "snapshot trùng tên, trả lời n: không đổi gì" $((a+b))
sess_case; MP_SNAPS="tst-a.manual-1"; export MP_SNAPS; run_lab "y
" snapshot tst manual-1
[ "$RC" -eq 0 ]; a=$?; has "$MP_LOG" '^snapshot tst-a --name manual-1$'; b=$?
check "snapshot trùng tên, trả lời y: ghi đè" $((a+b))
sess_case; MP_FAIL=snapshot; export MP_FAIL; run_lab "" snapshot tst manual-1
[ "$RC" -eq 1 ]; a=$?; has "$ERR" 'VM có thể đang dừng'; b=$?
check "snapshot lỗi: thông báo lab: nhắc VM có thể đang dừng" $((a+b))
sess_case; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "" selftest tst --yes
[ "$(grep -c 'Ghi đè' "$ERR")" = 0 ]; a=$?
check "selftest chụp mốc không hỏi ghi đè" $a
sess_case; run_lab "" up tst junk
[ "$RC" -eq 1 ]; a=$?; has "$ERR" "^lab: 'up' không nhận đối số thừa"; b=$?; log_empty; c=$?
check "up tst junk: từ chối, log rỗng" $((a+b+c))
for c in down status destroy; do
  sess_case; run_lab "" $c tst junk
  [ "$RC" -eq 1 ]; a=$?; log_empty; b=$?
  check "$c tst junk: từ chối" $((a+b))
done
sess_case; run_lab "" begin tst a2
tail -n 1 "$TRACE" | grep -q 'sessions/a2$'; a=$?
check "SESSION_DIR không rò sau lab_break trong setup.sh" $a
sess_case; run_lab "" begin tst a2; run_lab "" begin tst a2
[ "$RC" -eq 0 ]; a=$?; [ "$(count "$TRACE" '^a1/verify')" = 2 ] && [ "$(count "$TRACE" '^a2/setup')" = 2 ]; b=$?
check "begin tst a2 hai lần (multipass): mỗi lần đều check rồi setup.sh như cũ" $((a+b))
sess_case; run_lab "" snapshot tst 'bad name;x'
[ "$RC" -eq 1 ]; a=$?; ! has "$MP_LOG" '^snapshot'; b=$?
check "snapshot tên không hợp lệ: từ chối" $((a+b))

sess_case; run_lab "" mock tst m1 score
[ "$RC" -eq 0 ]; a=$?
tail -n 1 "$OUT" | grep -Eq '^devprep-mock:v1:tst:m1:[0-9]{4}-[0-9]{2}-[0-9]{2}:a=3/6,b=2/4$'; b=$?
check "mock tst m1 score: dòng cuối là devprep-mock đúng định dạng" $((a+b))
sess_case; run_lab "" mock tst m1 start
[ "$RC" -eq 0 ]; a=$?; trace_is "m1/setup"; b=$?
check "mock tst m1 start: chạy mocks/m1/setup.sh" $((a+b))
sess_case; run_lab "" mock tst m9 score
[ "$RC" -eq 1 ]; a=$?; has "$ERR" "đề mock 'm9' chưa có script"; b=$?
check "mock đề không có: mã 1" $((a+b))
sess_case; run_lab "" mock tst m1 frob
[ "$RC" -eq 1 ]; a=$?
check "mock hành động lạ: mã 1" $a
bad="$WORK/fx2"; mkdir -p "$bad/tst/mocks/mx" "$bad/tst/sessions"; cp "$HERE/fixtures/tst/env.sh" "$bad/tst/"
printf 'echo "q1 a 5 3"\n' > "$bad/tst/mocks/mx/score.sh"
sess_case; RC=0; printf '' | env PATH="$STUBPATH" LAB_ROOT="$bad" /bin/bash "$LAB" mock tst mx score >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -eq 1 ]; a=$?; ! has "$OUT" 'devprep-mock'; b=$?
check "mock score got > max: lỗi, không in dòng kết quả" $((a+b))
printf 'echo "q1 a 1 3"\necho "đang chấm..."\n' > "$bad/tst/mocks/mx/score.sh"
sess_case; RC=0; printf '' | env PATH="$STUBPATH" LAB_ROOT="$bad" /bin/bash "$LAB" mock tst mx score >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -eq 1 ]; a=$?; ! has "$OUT" 'devprep-mock'; b=$?
check "mock score dòng sai định dạng: lỗi, không in dòng kết quả" $((a+b))

# ---- assert ----
assert_run() { # assert_run <thân script>: chạy trong subshell sạch với assert.sh
  RC=0; /bin/bash -c ". \"$LABS/lib/assert.sh\"; $1" >"$OUT" 2>"$ERR" || RC=$?
}
new_case; assert_run 'expect_eq "gt" "ok" echo ok; assert_summary'
[ "$RC" -eq 0 ]; a=$?; has "$OUT" '  ✓ gt'; b=$?; has "$OUT" '  → 1/1 đạt'; c=$?
check "assert: expect_eq đúng in ✓, summary 0" $((a+b+c))
new_case; assert_run 'expect_eq "gt" "ok" echo bad; assert_summary'
[ "$RC" -eq 1 ]; a=$?; has "$OUT" '  ✗ gt (thực tế: bad)'; b=$?; has "$OUT" '  → 0/1 đạt'; c=$?
check "assert: expect_eq sai in ✗ kèm giá trị thực tế, summary 1" $((a+b+c))
new_case; assert_run 'expect_ok a true; expect_fail b false; expect_match c "^x+$" echo xxx; expect_eq d "1" echo " 1 "; assert_summary'
[ "$RC" -eq 0 ]; a=$?; has "$OUT" '→ 4/4 đạt'; b=$?
check "assert: ok/fail/match/eq cùng đạt" $((a+b))
new_case; assert_run 'expect_ok a false; expect_fail b true; expect_match c "^y$" echo x; assert_summary'
[ "$RC" -eq 1 ]; a=$?; has "$OUT" '✗ a (thực tế: mã 1'; b=$?; has "$OUT" '✗ b'; c=$?; has "$OUT" '✗ c (thực tế: x)'; d=$?; has "$OUT" '→ 0/3 đạt'; e=$?
check "assert: ok/fail/match sai đều in ✗" $((a+b+c+d+e))
new_case; assert_run 'expect_eq a x sh -c "echo x; exit 3"; expect_match b x sh -c "echo x; exit 4"; assert_summary'
[ "$RC" -eq 1 ]; a=$?; has "$OUT" '✗ a (thực tế: mã 3'; b=$?; has "$OUT" '✗ b (thực tế: mã 4'; c=$?
check "assert: expect_eq/expect_match coi mã thoát khác 0 là ✗" $((a+b+c))
new_case; assert_run 'expect_ok a true; expect_eq b 1 echo 2; expect_ok c true; assert_summary'
[ "$RC" -eq 1 ]; a=$?; has "$OUT" '→ 2/3 đạt'; b=$?
check "assert_summary trả 1 khi có ít nhất một ✗" $((a+b))
new_case; assert_run 'assert_summary'
[ "$RC" -eq 1 ]; a=$?; has "$OUT" '✗ không có kiểm tra nào'; b=$?; has "$OUT" '→ 0/0 đạt'; c=$?
check "assert_summary không có kiểm tra nào (0/0): ✗ kèm lý do, mã 1" $((a+b+c))

# ---- mp: snapshot, restore, info, delete snapshot ----
for args in "snapshot tst-a --name x" "snapshot tst-a -n x --comment hi" "info tst-a.x --format csv" "info tst-a --snapshots --format csv" "delete --purge tst-a.x" "restore --destructive tst-a.x"; do
  new_case; MP_SNAPS="tst-a.x"; export MP_SNAPS; guard_direct $args
  [ "$RC" -eq 0 ]; a=$?; [ "$(wc -l < "$MP_LOG" | tr -d ' ')" = 1 ]; b=$?
  check "mp $args: cho phép, một lời gọi" $((a+b))
done
for args in "snapshot cp1 --name x" "snapshot tst-a --name x cp1" "restore --destructive cp1.x" "restore tst-a.x cp1.y" "info cp1.x --format csv" \
            "delete --purge cp1.x" "snapshot tst-a --all" "restore --force tst-a.x" "info --snapshots cp1" "info --all tst-a"; do
  new_case; guard_direct $args
  [ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
  check "mp $args: từ chối, log rỗng" $((a+b))
done

# ---- images ----
RUNNING2='tst-a,Running,10.0.0.1,,Ubuntu 24.04 LTS,""
tst-b,Running,10.0.0.2,,Ubuntu 24.04 LTS,""'
new_case; MP_LIST="$RUNNING2"; export MP_LIST; run_lab "" images tst
[ "$RC" -eq 0 ]; a=$?
[ "$(count "$DK_LOG" '^save')" = 1 ]; b=$?
has "$DK_LOG" '^save -o .* tst/a:1.0 tst/b:2.0'; c=$?
! has "$DK_LOG" '^build'; d=$?
[ "$(count "$MP_LOG" '^transfer')" = 2 ]; e=$?
has "$MP_LOG" '^transfer .* tst-a:/tmp/lab-images.tar'; f=$?
has "$MP_LOG" '^transfer .* tst-b:/tmp/lab-images.tar'; g=$?
[ "$(count "$MP_LOG" 'exec tst-.* -- bash -lc .* _ sudo ctr -n tst.ns images import /tmp/lab-images.tar')" = 2 ]; h=$?
check "images tst: save một lần, transfer + ctr import cho từng VM, không build khi đã có" $((a+b+c+d+e+f+g+h))

new_case; MP_LIST="$RUNNING2"; DK_MISSING=1; export MP_LIST DK_MISSING; run_lab "" images tst
[ "$RC" -eq 0 ]; a=$?; [ "$(count "$DK_LOG" '^build')" = 2 ]; b=$?
check "images tst: thiếu image thì gọi lab_build_images" $((a+b))

new_case; MP_LIST="$RUNNING2"; MP_NOCTR="tst-b"; export MP_LIST MP_NOCTR; run_lab "" images tst
[ "$RC" -eq 0 ]; a=$?
has "$MP_LOG" '^transfer .* tst-a:'; b=$?
! has "$MP_LOG" '^transfer .* tst-b:'; c=$?
has "$OUT" '^lab: cảnh báo: bỏ qua tst-b (chưa có containerd)'; d=$?
check "images tst: VM chưa có containerd bị bỏ qua kèm cảnh báo, VM kia vẫn nạp" $((a+b+c+d))

new_case; MP_LIST='tst-a,Running,10.0.0.1,,Ubuntu 24.04 LTS,""
tst-b,Stopped,,,Ubuntu 24.04 LTS,""'; export MP_LIST; run_lab "" images tst
[ "$RC" -eq 0 ]; a=$?; ! has "$MP_LOG" 'tst-b:'; b=$?; ! has "$MP_LOG" '^exec tst-b'; c=$?; has "$OUT" 'bỏ qua tst-b (chưa chạy)'; d=$?
check "images tst: VM đang dừng bị bỏ qua, không đụng tới" $((a+b+c+d))

new_case; MP_LIST="$RUNNING2"; MP_FAIL=transfer; export MP_LIST MP_FAIL; run_lab "" images tst
[ "$RC" -ne 0 ]; a=$?; has "$ERR" '^lab: '; b=$?
check "images tst: transfer lỗi thì thoát khác 0 kèm thông báo lab:" $((a+b))

for st in Stopped NOCTR; do
  new_case; DK_MISSING=1; export DK_MISSING
  if [ "$st" = NOCTR ]; then MP_LIST="$RUNNING2"; MP_NOCTR="tst-a tst-b"; export MP_NOCTR
  else MP_LIST='tst-a,Stopped,,,x,""
tst-b,Stopped,,,x,""'; fi
  export MP_LIST; run_lab "" images tst
  [ "$RC" -ne 0 ]; a=$?; has "$ERR" 'không có VM nào đang chạy và có containerd'; b=$?
  ! has "$DK_LOG" '^build\|^save'; c=$?; ! has "$MP_LOG" '^transfer'; d=$?
  check "images tst khi không VM nào nhận được ($st): mã khác 0, không build, không save" $((a+b+c+d))
done

new_case; MP_LIST="$RUNNING2"; export MP_LIST; run_lab "" images tst extra
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "images tst extra: từ chối đối số thừa" $((a+b))

for args in "transfer f cp1:/tmp/x" "exec cp1 -- bash -lc sudo"; do
  new_case; guard_direct $args
  [ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
  check "mp $args: từ chối, log rỗng" $((a+b))
done

# ---- vm: multipass exec không bao giờ nhận stderr là /dev/null (1.16.3 treo khi đó) ----
new_case
RC=0
env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" MP_LOG="$MP_LOG" /bin/bash -c '
  . "$1/lib/core.sh"; . "$1/lib/multipass.sh"; . "$1/lib/assert.sh"; load_program tst
  vm tst-a "echo hi" 2>/dev/null
  vm tst-a "echo hi" >/dev/null 2>&1
  expect_eq "x" "" vm tst-a "echo hi"' _ "$LABS" >"$OUT" 2>"$ERR" || RC=$?
[ "$(count "$MP_LOG" '^exec tst-a')" = 3 ]; a=$?; ! has "$MP_LOG" 'EXEC-STDERR-NULL'; b=$?; ! has "$MP_LOG" 'EXEC-STDOUT-NULL'; c=$?
check "vm: stdout/stderr của multipass exec không phải /dev/null kể cả khi người gọi bỏ chúng" $((a+b+c))

# ---- vm thất bại trong điều kiện if dưới set -e (apply/setup chạy set -e) không được thoát script ----
new_case
RC=0
env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" MP_LOG="$MP_LOG" MP_FAIL=exec /bin/bash -c '
  . "$1/lib/core.sh"; . "$1/lib/multipass.sh"; load_program tst
  set -e
  if vm tst-a "test -f /x"; then echo co; else echo khong; fi
  vm tst-a "false" || echo bat-duoc
  echo het' _ "$LABS" >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -eq 0 ]; a=$?; has "$OUT" '^khong$'; b=$?; has "$OUT" '^bat-duoc$'; c=$?; has "$OUT" '^het$'; d=$?
check "vm lỗi trong if / || dưới set -e: script chạy tiếp (bash 3.2)" $((a+b+c+d))

# ---- vm: lệnh trong VM thoát mã 4 không được trả nguyên mã 4 cho multipass (1.16.3 chạy lại mãi) ----
new_case
RC=0
env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" MP_LOG="$MP_LOG" MP_EXEC_RUN=1 /bin/bash -c '
  . "$1/lib/core.sh"; . "$1/lib/multipass.sh"; load_program tst
  vm tst-a "echo \"a b\" | tr a A; exit 4"; echo "rc4=$?"
  vm tst-a "exit 3"; echo "rc3=$?"
  vm tst-a "echo ok"; echo "rc0=$?"' _ "$LABS" >"$OUT" 2>"$ERR" || RC=$?
! has "$MP_LOG" 'EXEC-RC-4'; a=$?; has "$OUT" '^A b$'; b=$?; has "$OUT" '^rc4=104$'; c=$?
has "$OUT" '^rc3=3$'; d=$?; has "$OUT" '^ok$'; e=$?; has "$OUT" '^rc0=0$'; f=$?
check "vm: mã 4 của lệnh trong VM đổi thành 104, mã khác giữ nguyên, lệnh chạy đúng một lần" $((a+b+c+d+e+f))

# ---- vm: lệnh trong VM không thấy tham số vị trí của wrapper ($1, $#) ----
new_case
RC=0
env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" MP_LOG="$MP_LOG" MP_EXEC_RUN=1 /bin/bash -c '
  . "$1/lib/core.sh"; . "$1/lib/multipass.sh"; load_program tst
  vm tst-a "echo n=\$# a=[\$1]"' _ "$LABS" >"$OUT" 2>"$ERR" || RC=$?
has "$OUT" '^n=0 a=\[\]$'; a=$?
check "vm: \$# = 0 và \$1 rỗng bên trong lệnh chạy trong VM" $a

# ---- Lint: lib và lab không chứa chương trình cụ thể ----
hits="$(grep -ril "cka\|kubernetes" "$LABS/lib" "$LABS/lab" 2>/dev/null)"
[ -z "$hits" ]; check "lib/lab không chứa 'cka' hay 'kubernetes'" $?
# Gợi ý in cho người học phải chạy được từ gốc repo: mọi chỗ dùng $LAB_CMD, không viết tay "./lab ".
hits="$(grep -n '\./lab ' "$LABS/lib"/*.sh "$LABS/lab" 2>/dev/null)"
[ -z "$hits" ]; check "lib/lab không viết tay './lab ' trong gợi ý" $?
new_case; MP_LIST="$RUNNING"; export MP_LIST; run_lab "" verify tst
[ "$RC" -eq 1 ]; a=$?; has "$ERR" '^lab: cách dùng: ./labs/lab verify tst <buổi>$'; b=$?
check "verify thiếu buổi: dòng cách dùng in ./labs/lab" $((a+b))

# ---- Driver local (chương trình loc): ghi thật, nên mỗi ca chạy trên bản chép của fixture ----
LOCBIN="$WORK/locbin"; mkdir -p "$LOCBIN"
for t in mvn java docker; do ln -sf "$HERE/stubs/$t" "$LOCBIN/$t"; done
LOCN=0
new_loc() { # new_loc: bản chép mới của fixture loc; không có multipass trên PATH
  new_case
  LOCN=$((LOCN+1)); LOCROOT="$WORK/loc.$LOCN"; mkdir -p "$LOCROOT"
  cp -R "$HERE/fixtures/loc" "$LOCROOT/loc"
  LOCW="$LOCROOT/loc/work"
  export MVN_LOG="$WORK/mvn.log"; : > "$MVN_LOG"
  unset MVN_REPORT MVN_COMPILE_FAIL LOCPATH
}
run_loc() { # run_loc <stdin> args…
  local input="$1"; shift
  RC=0
  printf '%s' "$input" | env PATH="${LOCPATH:-$LOCBIN:/usr/bin:/bin}" LAB_ROOT="$LOCROOT" /bin/bash "$LAB" "$@" >"$OUT" 2>"$ERR" || RC=$?
}
commits() { git -C "$LOCW" rev-list --count HEAD 2>/dev/null || echo 0; }

new_loc; run_loc "" up loc
[ "$RC" -eq 0 ]; a=$?
[ "$(commits)" = 1 ]; b=$?
[ "$(git -C "$LOCW" log -1 --format=%s)" = "lab: bản gốc" ]; c=$?
[ -f "$LOCW/pom.xml" ] && [ -f "$LOCW/src/A.java" ]; d=$?
run_loc "" up loc
[ "$RC" -eq 0 ]; e=$?; [ "$(commits)" = 1 ]; f=$?
log_empty; g=$?
check "up loc: kho git một commit 'lab: bản gốc', chạy lại không thêm commit, không gọi multipass" $((a+b+c+d+e+f+g))

new_loc; sed 's/^LAB_REQUIRE=.*/LAB_REQUIRE="git java thieu-lenh-xyz"/' "$HERE/fixtures/loc/env.sh" > "$LOCROOT/loc/env.sh"
run_loc "" up loc
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'thieu-lenh-xyz'; b=$?; [ ! -e "$LOCW" ]; c=$?
check "up loc thiếu lệnh trong LAB_REQUIRE: lỗi nêu tên lệnh, chưa tạo workspace" $((a+b+c))

new_loc; run_loc "" up loc; run_loc "" status loc
[ "$RC" -eq 0 ]; a=$?; has "$OUT" "$LOCW"; b=$?; has "$OUT" 'lab: bản gốc'; c=$?
check "status loc: in đường dẫn workspace và nhãn commit cuối" $((a+b+c))

new_loc; sed 's/^LAB_PORTS=.*/LAB_PORTS="1"/' "$HERE/fixtures/loc/env.sh" > "$LOCROOT/loc/env.sh"
run_loc "" status loc
[ "$RC" -eq 0 ]; a=$?; has "$OUT" 'Cổng 1: trống'; b=$?
check "status loc: in trạng thái cổng trong LAB_PORTS" $((a+b))

new_loc; run_loc "" up loc; echo "x" > "$LOCW/untracked.txt"; run_loc "" destroy loc --yes
[ "$RC" -eq 0 ]; a=$?; [ ! -e "$LOCW" ]; b=$?
[ "$(ls "$LOCROOT/loc/backups" | wc -l | tr -d ' ')" = 1 ]; c=$?
tar tzf "$LOCROOT/loc/backups/"*.tar.gz | grep -q 'work/.git/HEAD'; d=$?
tar tzf "$LOCROOT/loc/backups/"*.tar.gz | grep -q 'work/untracked.txt'; e=$?
log_empty; f=$?
check "destroy loc --yes: work/ biến mất, backups/ đúng một gói có .git và tệp chưa theo dõi" $((a+b+c+d+e+f))

new_loc; run_loc "" up loc; run_loc "n
" destroy loc
[ "$RC" -ne 0 ]; a=$?; [ -d "$LOCW/.git" ]; b=$?; [ ! -e "$LOCROOT/loc/backups" ]; c=$?
check "destroy loc trả lời n: không đổi gì" $((a+b+c))

new_loc; mkdir "$LOCROOT/outside"; echo keep > "$LOCROOT/outside/f"; ln -s "$LOCROOT/outside" "$LOCW"
run_loc "" up loc; a=$RC
[ "$a" -ne 0 ]; a=$?
run_loc "" destroy loc --yes
[ "$RC" -ne 0 ]; b=$?
[ "$(ls -A "$LOCROOT/outside")" = f ] && [ ! -e "$LOCROOT/loc/backups" ]; c=$?
check "work là symlink ra ngoài: up và destroy từ chối, đích không bị đụng" $((a+b+c))

new_loc; mkdir "$LOCROOT/outside"; ln -s "$LOCROOT/outside" "$LOCROOT/loc/backups"
run_loc "" up loc; run_loc "" destroy loc --yes
[ "$RC" -ne 0 ]; a=$?; [ -d "$LOCW/.git" ]; b=$?; [ -z "$(ls -A "$LOCROOT/outside")" ]; c=$?
check "backups là symlink ra ngoài: destroy từ chối, workspace còn" $((a+b+c))

guard_ws() { # guard_ws <đường dẫn> [LAB_WORK_DIR]
  RC=0
  env PATH="$LOCBIN:/usr/bin:/bin" LAB_ROOT="$LOCROOT" LAB_WORK_DIR="${2:-}" /bin/bash -c '
    . "$1/lib/core.sh"; load_program loc; [ -n "$LAB_WORK_DIR" ] || unset LAB_WORK_DIR
    . "$1/lib/local.sh"; ws_guard "$2"' _ "$LABS" "$1" >"$OUT" 2>"$ERR" || RC=$?
}
new_loc
guard_ws "$LOCW/x"; [ "$RC" -eq 0 ]; a=$?
guard_ws "$LOCROOT/loc/backups/x.tar.gz"; [ "$RC" -eq 0 ]; b=$?
guard_ws "$LOCROOT/loc/app"; [ "$RC" -ne 0 ]; c=$?
guard_ws "$LOCW/../app"; [ "$RC" -ne 0 ]; d=$?
guard_ws "/etc/passwd"; [ "$RC" -ne 0 ]; e=$?
guard_ws "$LOCROOT/loc/app" "$WORK/sw"; [ "$RC" -ne 0 ]; f=$?
check "ws_guard: chỉ nhận work và backups, từ chối app, '..', đường dẫn ngoài" $((a+b+c+d+e+f))
new_loc
guard_ws "$WORK/sw/x" "$WORK/sw"; [ "$RC" -eq 0 ]; a=$?
guard_ws "/etc/x" "/etc"; [ "$RC" -ne 0 ]; b=$?
check "ws_guard: LAB_WORK_DIR chỉ nhận khi nằm trong thư mục tạm" $((a+b))

new_loc; run_loc "" snapshot loc x
[ "$RC" -ne 0 ]; a=$?; has "$ERR" "không áp dụng"; b=$?
run_loc "" images loc
[ "$RC" -ne 0 ]; c=$?; has "$ERR" "không áp dụng"; d=$?
run_loc "" mock loc m start
[ "$RC" -ne 0 ]; e=$?; has "$ERR" "không áp dụng"; f=$?
log_empty; g=$?
check "snapshot/images/mock với loc: lỗi 'không áp dụng', không gọi multipass" $((a+b+c+d+e+f+g))

new_loc; sed 's/^LAB_DRIVER=.*/LAB_DRIVER="kvm"/' "$HERE/fixtures/loc/env.sh" > "$LOCROOT/loc/env.sh"
run_loc "" up loc
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'kvm'; b=$?; [ ! -e "$LOCW" ]; c=$?
check "LAB_DRIVER=kvm: từ chối" $((a+b+c))

new_loc; { cat "$HERE/fixtures/loc/env.sh"; echo 'LAB_COMPOSE_FILE="dc.yml"'; echo 'LAB_COMPOSE_PROJECT="locproj"'; } > "$LOCROOT/loc/env.sh"
run_loc "" up loc; a=$RC
has "$DK_LOG" "^compose -f $LOCROOT/loc/dc.yml -p locproj up"; b=$?
run_loc "" down loc; c=$RC
has "$DK_LOG" "^compose -f $LOCROOT/loc/dc.yml -p locproj down"; d=$?
[ "$(count "$DK_LOG" .)" = 2 ]; e=$?
check "loc có compose: up/down gọi docker compose đúng tệp và project, không gì khác" $((a+c+b+d+e))

new_loc; { cat "$HERE/fixtures/loc/env.sh"; echo 'LAB_COMPOSE_FILE="dc.yml"'; } > "$LOCROOT/loc/env.sh"
run_loc "" up loc
[ "$RC" -ne 0 ]; a=$?; [ ! -s "$DK_LOG" ]; b=$?
check "LAB_COMPOSE_FILE thiếu LAB_COMPOSE_PROJECT: từ chối" $((a+b))

new_loc; run_loc "" down loc
[ "$RC" -eq 0 ]; a=$?; [ ! -s "$DK_LOG" ]; b=$?
check "down loc không compose: không làm gì, không gọi docker" $((a+b))


# ---- Driver local: lệnh theo buổi (begin/verify/restore/break/selftest) và chấm bằng báo cáo surefire ----
SF="$HERE/fixtures/surefire"
FIXDATE="$WORK/fixdate"; mkdir -p "$FIXDATE"   # date cố định để hai lần chạy rơi vào cùng một giây
cat > "$FIXDATE/date" <<'EOF'
#!/bin/bash
case "$*" in *%Y*) echo "20261114-101010"; exit 0 ;; esac
exec /bin/date "$@"
EOF
GITFAIL="$WORK/gitfail"; mkdir -p "$GITFAIL"   # git mà mọi lệnh commit đều lỗi
cat > "$GITFAIL/git" <<'EOF'
#!/bin/bash
for a in "$@"; do [ "$a" = commit ] && { echo "stub git: commit lỗi" >&2; exit 1; }; done
exec /usr/bin/git "$@"
EOF
chmod +x "$FIXDATE/date" "$GITFAIL/git"
gw() { git -C "$LOCW" -c commit.gpgsign=false "$@" 2>/dev/null; }
head_subj() { gw log -1 --format=%s; }
has_subj() { gw log --format=%s | grep -Fxq -- "$1"; }
backups() { gw for-each-ref --format='%(refname:short)' 'refs/heads/backup/*'; }
# same_tree <thư mục kỳ vọng>: workspace (bỏ .git, target) có đúng danh sách tệp và nội dung như kỳ vọng
same_tree() {
  local f
  [ "$(cd "$1" && find . -type f | sort)" = \
    "$(cd "$LOCW" && find . -path ./.git -prune -o -path ./target -prune -o -type f -print | sort)" ] || return 1
  for f in $(cd "$1" && find . -type f); do cmp -s "$1/$f" "$LOCW/$f" || return 1; done
}
LS="$HERE/fixtures/loc/sessions"

new_loc; run_loc "" up loc; run_loc "" begin loc a1
[ "$RC" -eq 0 ]; a=$?
[ -f "$LOCW/src/test/a1/A1.case" ]; b=$?
[ "$(head_subj)" = "lab: đầu buổi a1" ]; c=$?
has_subj "lab: trước buổi a1"; d=$?
gw ls-files --error-unmatch src/test/a1/A1.case >/dev/null 2>&1; e=$?
log_empty; f=$?
check "begin loc a1: test của a1 vào workspace, commit 'trước buổi a1' rồi 'đầu buổi a1', không gọi multipass" $((a+b+c+d+e+f))

new_loc; run_loc "" begin loc a1
[ "$RC" -ne 0 ]; a=$?; has "$ERR" './labs/lab up loc'; b=$?; [ ! -e "$LOCW" ]; c=$?
check "begin loc khi chưa có workspace: từ chối, gợi ý up, không tạo gì" $((a+b+c))

new_loc; run_loc "" up loc; run_loc "" begin loc a1
MVN_REPORT="$SF/a1-fail.xml"; export MVN_REPORT; run_loc "" verify loc a1
[ "$RC" -ne 0 ]; a=$?; has "$OUT" '✓ A có hello'; b=$?; has "$OUT" '✗ A có world'; c=$?
has "$OUT" '1/2 đạt'; d=$?; has_subj "lab: xong buổi a1"; [ $? -ne 0 ]; e=$?
has "$MVN_LOG" "^$LOCW -q test"; f=$?
check "verify loc a1 có một testcase lỗi: dòng đó ✗, 1/2, mã khác 0, không commit 'xong buổi', mvn chạy trong workspace" $((a+b+c+d+e+f))

new_loc; run_loc "" up loc; run_loc "" begin loc a1
MVN_REPORT="$SF/a1-pass.xml"; export MVN_REPORT; run_loc "" verify loc a1
[ "$RC" -eq 0 ]; a=$?; has "$OUT" '2/2 đạt'; b=$?; [ "$(head_subj)" = "lab: xong buổi a1" ]; c=$?
[ -z "$(gw status --porcelain)" ]; d=$?
check "verify loc a1 đạt hết: commit 'lab: xong buổi a1', cây sạch (target/ không vào kho)" $((a+b+c+d))
unset MVN_REPORT; MVN_COMPILE_FAIL=1; export MVN_COMPILE_FAIL; run_loc "" verify loc a1
[ "$RC" -ne 0 ]; a=$?; has "$OUT" '✓'; [ $? -ne 0 ]; b=$?; [ "$(count "$OUT" '✗')" = 2 ]; c=$?
has "$OUT" '0/2 đạt'; d=$?; has "$OUT" 'không chạy'; e=$?
[ -e "$LOCW/target/surefire-reports/TEST-a1-pass.xml" ]; [ $? -ne 0 ]; f=$?
check "verify khi Maven lỗi biên dịch và còn báo cáo cũ toàn đạt: mọi dòng ✗ 'không chạy', báo cáo cũ đã xoá" $((a+b+c+d+e+f))

new_loc; run_loc "" up loc; run_loc "" verify loc a1
[ "$RC" -ne 0 ]; a=$?; has "$OUT" '0/2 đạt'; b=$?; has "$OUT" '✓'; [ $? -ne 0 ]; c=$?
check "verify khi Maven đạt nhưng không test nào chạy: mọi dòng ✗" $((a+b+c))

new_loc; run_loc "" up loc; run_loc "" begin loc a1; run_loc "" begin loc a2
[ "$RC" -ne 0 ]; a=$?; has "$ERR" './labs/lab restore loc a1'; b=$?
has_subj "lab: trước buổi a2"; [ $? -ne 0 ]; c=$?; [ ! -e "$LOCW/src/test/a2" ]; d=$?
[ "$(count "$MVN_LOG" ' -q test')" = 1 ]; e=$?
check "begin loc a2 khi a1 chưa đạt: chạy verify của a1, từ chối, gợi ý './labs/lab restore loc a1', không commit" $((a+b+c+d+e))

new_loc; run_loc "" up loc; run_loc "" begin loc a1
printf 'class A { String hello = "world"; }\n' > "$LOCW/src/A.java"
n0="$(commits)"; run_loc "" check loc a2
[ "$RC" -eq 0 ]; a=$?; [ "$(commits)" = "$n0" ]; b=$?
run_loc "" begin loc a2
[ "$RC" -eq 0 ]; c=$?
[ ! -e "$LOCW/src/test/a1/A1.case" ] && [ -f "$LOCW/src/test/a2/A2.case" ]; d=$?
[ "$(cat "$LOCW/setup-a2.txt" 2>/dev/null)" = "$LOCW" ]; e=$?
[ "$(head_subj)" = "lab: đầu buổi a2" ] && gw ls-files --error-unmatch setup-a2.txt >/dev/null 2>&1; f=$?
[ "$(gw log -1 --format=%s HEAD~1)" = "lab: trước buổi a2" ] && gw cat-file -e HEAD~1:src/test/a1/A1.case \
  && [ "$(gw show HEAD~1:src/A.java)" = 'class A { String hello = "world"; }' ]; g=$?
check "check rồi begin loc a2: check không ghi; begin chạy setup.sh trong workspace, gỡ test retire, code người học nằm trong 'trước buổi a2'" $((a+b+c+d+e+f+g))

# begin/check lại một buổi đã bắt đầu: không chạy verify của buổi trước (test của nó có thể đã bị retire),
# không chép đè test, không commit; báo cách làm tiếp, chỉ gợi ý restore như cách làm lại từ đầu.
begun_a2() { # workspace đã qua a1 và đang làm dở a2 (B.java, A2.case do người học sửa, chưa commit)
  run_loc "" up loc; run_loc "" begin loc a1
  printf 'class A { String hello = "world"; }\n' > "$LOCW/src/A.java"
  run_loc "" begin loc a2
  echo "của tôi" > "$LOCW/src/B.java"; echo "tôi sửa" > "$LOCW/src/test/a2/A2.case"
}
new_loc; begun_a2; n0="$(commits)"; m0="$(count "$MVN_LOG" ' -q test')"
run_loc "" begin loc a2
[ "$RC" -eq 0 ]; a=$?; has "$OUT" "buổi 'a2' đã bắt đầu"; b=$?; has "$OUT" './labs/lab verify loc a2'; c=$?
has "$OUT" 'làm lại từ đầu: ./labs/lab restore loc a1 rồi ./labs/lab begin loc a2'; d=$?
has "$ERR" 'chưa đạt'; [ $? -ne 0 ]; e=$?
[ "$(commits)" = "$n0" ] && [ "$(count "$MVN_LOG" ' -q test')" = "$m0" ]; f=$?
[ "$(cat "$LOCW/src/B.java")" = "của tôi" ] && [ "$(cat "$LOCW/src/test/a2/A2.case")" = "tôi sửa" ]; g=$?
run_loc "" check loc a2
[ "$RC" -eq 0 ] && has "$OUT" "buổi 'a2' đã bắt đầu"; h=$?
[ "$(commits)" = "$n0" ] && [ "$(count "$MVN_LOG" ' -q test')" = "$m0" ]; i=$?
check "begin/check loc a2 lần hai: mã 0, báo đã bắt đầu + verify, không chạy mvn, không commit, tệp đang sửa còn nguyên" $((a+b+c+d+e+f+g+h+i))

new_loc; begun_a2; run_loc "" verify loc a2; n0="$(commits)"; run_loc "" begin loc a2
[ "$RC" -eq 0 ]; a=$?; has "$OUT" "buổi 'a2' đã bắt đầu"; b=$?; [ "$(commits)" = "$n0" ]; c=$?
check "begin loc a2 sau khi a2 đã đạt: mã 0, báo đã bắt đầu, không commit" $((a+b+c))

new_loc; run_loc "" up loc; run_loc "" begin loc a1; n0="$(commits)"; echo "tôi" > "$LOCW/src/A.java"
run_loc "" begin loc a1
[ "$RC" -eq 0 ]; a=$?; has "$OUT" "buổi 'a1' đã bắt đầu"; b=$?; [ "$(commits)" = "$n0" ]; c=$?
[ "$(cat "$LOCW/src/A.java")" = "tôi" ]; d=$?; has "$OUT" 'restore loc'; [ $? -ne 0 ]; e=$?
check "begin loc a1 (buổi đầu) lần hai: mã 0, không commit, không gợi ý restore (không có buổi trước)" $((a+b+c+d+e))

new_loc; begun_a2; run_loc "" restore loc a1 --yes; run_loc "" begin loc a2
[ "$RC" -eq 0 ]; a=$?; [ "$(head_subj)" = "lab: đầu buổi a2" ]; b=$?; [ "$(gw log -1 --format=%s HEAD~1)" = "lab: trước buổi a2" ]; c=$?
[ "$(cat "$LOCW/src/test/a2/A2.case")" = "$(cat "$LS/a2/tests/src/test/a2/A2.case")" ]; d=$?
has "$OUT" "buổi 'a2' đã bắt đầu"; [ $? -ne 0 ]; e=$?
check "restore loc a1 rồi begin loc a2: begin bình thường (verify a1, chép lại test, commit mới)" $((a+b+c+d+e))

new_loc; run_loc "" up loc; run_loc "" restore loc a2 --yes; n0="$(commits)"; m0="$(count "$MVN_LOG" ' -q test')"
run_loc "" begin loc a2
[ "$RC" -eq 0 ]; a=$?; has "$OUT" "khôi phục về cuối buổi 'a2'"; b=$?; has "$OUT" './labs/lab begin loc a3'; c=$?
[ "$(commits)" = "$n0" ] && [ "$(count "$MVN_LOG" ' -q test')" = "$m0" ]; d=$?
run_loc "" begin loc a1
[ "$RC" -eq 0 ] && has "$OUT" "khôi phục về cuối buổi 'a2'" && [ "$(commits)" = "$n0" ]; e=$?
check "restore loc a2 rồi begin a2 hoặc a1: mã 0, báo đã khôi phục qua buổi đó, gợi ý begin a3, không chạy gì" $((a+b+c+d+e))

new_loc; begun_a2; printf 'class B { String bee; }\n' > "$LOCW/src/B.java"; cp "$LS/a2/tests/src/test/a2/A2.case" "$LOCW/src/test/a2/"
run_loc "" begin loc a3; [ "$(head_subj)" = "lab: đầu buổi a3" ]; z=$?
echo "a3 của tôi" > "$LOCW/src/C.java"; n0="$(commits)"; m0="$(count "$MVN_LOG" ' -q test')"
run_loc "" begin loc a2
[ "$RC" -eq 0 ]; a=$?; has "$OUT" "buổi 'a2' đã bắt đầu"; b=$?; has "$OUT" "'a3'"; c=$?
[ "$(commits)" = "$n0" ] && [ "$(count "$MVN_LOG" ' -q test')" = "$m0" ] && [ "$(cat "$LOCW/src/C.java")" = "a3 của tôi" ]; d=$?
check "begin loc a2 khi a3 đã bắt đầu: mã 0, nhắc buổi đang làm là a3, không chạy gì, code a3 còn nguyên" $((a+b+c+d+z))

new_loc; run_loc "" up loc; run_loc "" begin loc a1
echo "của tôi" > "$LOCW/src/A.java"; echo "mới" > "$LOCW/notes.txt"
run_loc "" restore loc a2 --yes
[ "$RC" -eq 0 ]; a=$?
br="$(backups)"; [ -n "$br" ] && [ "$(printf '%s\n' "$br" | wc -l | tr -d ' ')" = 1 ]; b=$?
has "$OUT" "$br"; c=$?
[ "$(gw show "$br:src/A.java")" = "của tôi" ] && [ "$(gw show "$br:notes.txt")" = "mới" ]; d=$?
exp="$LOCROOT/exp"; cp -R "$LOCROOT/loc/app" "$exp"
cp -R "$LS/a1/tests/." "$LS/a1/solution/." "$LS/a2/tests/." "$exp/"; rm "$exp/src/test/a1/A1.case"
cp -R "$LS/a2/solution/." "$exp/"; rm "$exp/src/Old.java"
same_tree "$exp"; e=$?
[ "$(head_subj)" = "lab: khôi phục về cuối buổi a2" ] && [ -z "$(gw status --porcelain)" ]; f=$?
has "$OUT" '1/1 đạt'; g=$?
check "restore loc a2 --yes: tệp sửa và tệp mới còn trong nhánh backup/* đã in; cây = bản gốc + a1 + a2, retire đã gỡ; verify a2 chạy" $((a+b+c+d+e+f+g))

new_loc; run_loc "" up loc; mkdir -p "$LOCW/target" "$LOCW/src/target"
echo cũ > "$LOCW/target/stale.txt"; echo "class X {}" > "$LOCW/src/target/X.java"
run_loc "" restore loc a1 --yes
[ "$RC" -eq 0 ]; a=$?; [ ! -e "$LOCW/target/stale.txt" ] && [ ! -e "$LOCW/src/target" ]; b=$?
[ "$(gw show "$(backups):src/target/X.java")" = "class X {}" ]; c=$?
check "restore: xoá target/ cũ cạnh pom.xml; package tên 'target' trong src/ vẫn được sao lưu" $((a+b+c))

new_loc; run_loc "" up loc; run_loc "" begin loc a1; echo x > "$LOCW/src/A.java"; n0="$(commits)"
run_loc "n
" restore loc a2
[ "$RC" -ne 0 ]; a=$?; [ "$(commits)" = "$n0" ]; b=$?; [ -z "$(backups)" ]; c=$?; [ "$(cat "$LOCW/src/A.java")" = x ]; d=$?
has "$OUT" 'a1 a2'; e=$?
check "restore loc a2 trả lời n: đã liệt kê việc sẽ làm, không commit, không nhánh mới, không đổi tệp" $((a+b+c+d+e))

new_loc; LOCPATH="$FIXDATE:$LOCBIN:/usr/bin:/bin"; run_loc "" up loc
run_loc "" restore loc a1 --yes; a=$RC; run_loc "" restore loc a1 --yes; b=$RC
[ "$(backups | wc -l | tr -d ' ')" = 2 ]; c=$?
backups | grep -Fxq backup/20261114-101010; d=$?; backups | grep -Fxq backup/20261114-101010-2; e=$?
check "hai lần restore trong cùng một giây: hai nhánh sao lưu khác tên" $((a+b+c+d+e))

merge_conflict() { # workspace đang ở giữa một merge có xung đột ở src/A.java, thêm một tệp chưa theo dõi
  gw checkout -q -b side; echo side > "$LOCW/src/A.java"; gw commit -qam side
  gw checkout -q -; echo main > "$LOCW/src/A.java"; gw commit -qam main
  gw merge -q side >/dev/null 2>&1
  echo "mới" > "$LOCW/untracked.txt"
}
new_loc; run_loc "" up loc; merge_conflict
[ -f "$LOCW/.git/MERGE_HEAD" ]; a=$?
run_loc "" restore loc a1 --yes
[ "$RC" -eq 0 ]; b=$?; br="$(backups)"
gw show "$br:src/A.java" | grep -q '^<<<<<<<'; c=$?
[ "$(gw show "$br:untracked.txt")" = "mới" ]; d=$?
[ ! -f "$LOCW/.git/MERGE_HEAD" ] && [ "$(head_subj)" = "lab: khôi phục về cuối buổi a1" ]; e=$?
check "restore khi đang giữa merge: nội dung xung đột và tệp mới còn trong nhánh sao lưu" $((a+b+c+d+e))
new_loc; run_loc "" up loc; merge_conflict; run_loc "" begin loc a1
[ "$RC" -eq 0 ]; a=$?
[ "$(gw log -1 --format=%s HEAD~1)" = "lab: trước buổi a1" ] && gw show HEAD~1:src/A.java | grep -q '^<<<<<<<' \
  && [ "$(gw show HEAD~1:untracked.txt)" = "mới" ]; b=$?
check "begin khi đang giữa merge: nội dung xung đột và tệp mới nằm trong commit 'trước buổi a1'" $((a+b))

new_loc; run_loc "" up loc; h0="$(gw rev-parse HEAD)"; echo keep > "$LOCROOT/loc/x"
printf '../x\n' >> "$LOCROOT/loc/sessions/a2/solution.delete"
run_loc "" restore loc a2 --yes
[ "$RC" -ne 0 ]; a=$?; [ "$(cat "$LOCROOT/loc/x")" = keep ]; b=$?
[ "$(gw rev-parse HEAD)" = "$h0" ] && [ -z "$(backups)" ]; c=$?
printf '.git\n' > "$LOCROOT/loc/sessions/a2/solution.delete"; run_loc "" restore loc a2 --yes
[ "$RC" -ne 0 ] && [ -d "$LOCW/.git" ] && [ "$(gw rev-parse HEAD)" = "$h0" ]; d=$?
printf '/etc/x\n' > "$LOCROOT/loc/sessions/a2/solution.delete"; run_loc "" restore loc a2 --yes
[ "$RC" -ne 0 ] && [ "$(gw rev-parse HEAD)" = "$h0" ]; e=$?
printf 'src/../../x\n' > "$LOCROOT/loc/sessions/a2/solution.delete"; run_loc "" restore loc a2 --yes
[ "$RC" -ne 0 ] && [ "$(cat "$LOCROOT/loc/x")" = keep ] && [ "$(gw rev-parse HEAD)" = "$h0" ]; f=$?
: > "$LOCROOT/loc/sessions/a2/solution.delete"; mkdir -p "$LOCROOT/loc/sessions/a1/solution/.GIT"
echo x > "$LOCROOT/loc/sessions/a1/solution/.GIT/config"; run_loc "" restore loc a2 --yes
[ "$RC" -ne 0 ] && [ "$(gw rev-parse HEAD)" = "$h0" ]; g=$?
check "solution.delete có '../x', 'src/../../x', '.git' hoặc đường dẫn tuyệt đối, solution/ có '.GIT/': từ chối trước khi ghi, không sao lưu, không commit" $((a+b+c+d+e+f+g))

new_loc; run_loc "" up loc; h0="$(gw rev-parse HEAD)"; mkdir "$LOCROOT/outside"
ln -s "$LOCROOT/outside" "$LOCROOT/loc/sessions/a1/solution/evil"
run_loc "" restore loc a1 --yes
[ "$RC" -ne 0 ]; a=$?; [ -z "$(ls -A "$LOCROOT/outside")" ]; b=$?; [ "$(gw rev-parse HEAD)" = "$h0" ]; c=$?
rm "$LOCROOT/loc/sessions/a1/solution/evil"; printf '../../x\n' > "$LOCROOT/loc/sessions/a2/retire"
run_loc "" restore loc a2 --yes
[ "$RC" -ne 0 ] && [ "$(gw rev-parse HEAD)" = "$h0" ]; d=$?
check "solution/ có symlink trỏ ra ngoài, retire có '..': từ chối, không ghi gì" $((a+b+c+d))

new_loc; run_loc "" up loc; mkdir "$LOCROOT/outside"; mkdir -p "$LOCW/src"; ln -s "$LOCROOT/outside" "$LOCW/src/test"
run_loc "" begin loc a1
[ "$RC" -ne 0 ]; a=$?; [ -z "$(ls -A "$LOCROOT/outside")" ]; b=$?
run_loc "" begin loc ../a1
[ "$RC" -ne 0 ]; c=$?
rm "$LOCW/src/test"; mkdir -p "$LOCROOT/loc/backups"; ln -s ../../backups "$LOCW/src/test"
run_loc "" begin loc a1
[ "$RC" -ne 0 ] && [ -z "$(ls -A "$LOCROOT/loc/backups")" ]; d=$?
check "begin: đích trong workspace là symlink ra ngoài (kể cả sang backups/), hoặc id buổi có '..': từ chối, đích không bị đụng" $((a+b+c+d))

new_loc; run_loc "" up loc; echo mine > "$LOCW/src/A.java"; run_loc "" break loc b1
[ "$RC" -eq 0 ]; a=$?; [ "$(head_subj)" = "lab: trước sự cố b1" ]; b=$?
[ "$(gw show HEAD:src/A.java)" = mine ] && [ "$(cat "$LOCW/src/A.java")" = broken ]; c=$?
run_loc "" break loc ../b1; [ "$RC" -ne 0 ]; d=$?
run_loc "" break loc khong-co; [ "$RC" -ne 0 ] && [ "$(head_subj)" = "lab: trước sự cố b1" ]; e=$?
check "break loc b1: commit 'trước sự cố b1' giữ code người học trước khi run.sh sửa; mã lạ bị từ chối" $((a+b+c+d+e))

new_loc; run_loc "" up loc; echo dirty > "$LOCW/src/A.java"; echo u > "$LOCW/u.txt"
h0="$(gw rev-parse HEAD)"; s0="$(gw status --porcelain)"
export ST_TRACE="$WORK/st.trace"; : > "$ST_TRACE"
printf 'echo "$PWD" >> "$ST_TRACE"; echo "$PWD selftest.sh" >> "$MVN_LOG"\n' > "$LOCROOT/loc/selftest.sh"
run_loc "" selftest loc
[ "$RC" -eq 0 ]; a=$?
[ "$(gw rev-parse HEAD)" = "$h0" ] && [ "$(gw status --porcelain)" = "$s0" ] && [ "$(cat "$LOCW/src/A.java")" = dirty ]; b=$?
[ -z "$(backups)" ]; c=$?
has "$MVN_LOG" "^$LOCW "; [ $? -ne 0 ]; d=$?
tmpw="$(head -n 1 "$MVN_LOG" | cut -d' ' -f1)"; [ -n "$tmpw" ] && [ ! -e "$tmpw" ]; e=$?
[ "$(count "$ST_TRACE" .)" = 1 ] && [ "$(cat "$ST_TRACE")" = "$tmpw" ]; f=$?
has "$OUT" "bỏ qua 'a4'"; g=$?; has "$OUT" 'giây'; h=$?
# Mỗi buổi đúng hai lần Maven (verify đỏ, verify xanh): begin không chạy lại verify của buổi trước;
# selftest.sh chạy một lần, sau verify cuối cùng.
[ "$(count "$MVN_LOG" ' -q test')" = 6 ]; i=$?
[ "$(tail -n 1 "$MVN_LOG")" = "$tmpw selftest.sh" ]; j=$?
check "selftest loc: đi a1..a3 trên workspace tạm (đã dọn), 2 lần mvn mỗi buổi, selftest.sh chạy một lần ở cuối, work/ không đổi, in thời gian" $((a+b+c+d+e+f+g+h+i+j))
printf 'exit 1\n' > "$LOCROOT/loc/selftest.sh"; run_loc "" selftest loc
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'selftest.sh'; b=$?
has "$ERR" 'test còn hiệu lực của một buổi trước'; c=$?; has "$ERR" 'labs/README.md'; d=$?
check "selftest loc: selftest.sh của chương trình lỗi thì selftest lỗi, nói nghĩa và chỉ tới labs/README.md" $((a+b+c+d))

new_loc; export ST_TRACE="$WORK/st.trace"; : > "$ST_TRACE"
printf 'echo "check $SESSION_DIR" >> "$ST_TRACE"\nlab_mvn -q test\nexpect_test "A có hello" lab.a1.A1Test#greets\nassert_summary\n' > "$LOCROOT/loc/sessions/a2/check.sh"
run_loc "" selftest loc
[ "$RC" -eq 0 ]; a=$?; [ "$(cat "$ST_TRACE")" = "check $LOCROOT/loc/sessions/a2" ]; b=$?
[ "$(count "$MVN_LOG" ' -q test')" = 7 ]; c=$?
check "selftest loc: buổi có check.sh thì check.sh vẫn chạy lúc begin (chỉ bỏ verify của buổi trước)" $((a+b+c))

new_loc; printf 'class A { String hello = "world"; }\n' > "$LOCROOT/loc/app/src/A.java"; run_loc "" selftest loc
[ "$RC" -ne 0 ]; a=$?; has "$ERR" "'a1'"; b=$?; has "$ERR" 'xanh ngay sau begin'; c=$?; [ ! -e "$LOCW" ]; d=$?
check "selftest loc: buổi xanh ngay sau begin thì báo lỗi" $((a+b+c+d))

new_loc; printf 'class A {}\n' > "$LOCROOT/loc/sessions/a1/solution/src/A.java"; run_loc "" selftest loc
[ "$RC" -ne 0 ]; a=$?; has "$ERR" "'a1'"; b=$?; has "$ERR" 'lời giải'; c=$?
check "selftest loc: lời giải không làm verify xanh thì báo lỗi" $((a+b+c))

new_loc; run_loc "" up loc; run_loc "" restore loc a2 --yes; run_loc "" begin loc a3
[ "$RC" -eq 0 ]; a=$?; [ ! -e "$LOCW/src/test/a3" ]; b=$?
printf 'class C { String cee; }\n' > "$LOCW/src/C.java"; run_loc "" verify loc a3
[ "$RC" -eq 0 ]; c=$?; [ -f "$LOCW/src/test/a3/A3.case" ]; d=$?
[ "$(head_subj)" = "lab: xong buổi a3" ] && gw ls-files --error-unmatch src/test/a3/A3.case >/dev/null 2>&1; e=$?
check "a3 có tests.hidden: sau begin chưa có test, sau verify có và đã commit" $((a+b+c+d+e))

et() { # et <Lớp#phương_thức> [thư mục báo cáo]: một dòng expect_test
  env PATH="/usr/bin:/bin" /bin/bash -c '. "$1/lib/assert.sh"; [ -n "$3" ] && lab_tests "$3"; expect_test "t" "$2"' \
    _ "$LABS" "$1" "${2-$SF}" 2>&1
}
P=lab.s01.FilterChainTest
et "$P#passes" | grep -q '^  ✓ t$'; a=$?
et "$P#fails" | grep -q '^  ✗ t (thực tế: .*failure.*expected 401 but was 200'; b=$?
et "$P#errors" | grep -q '^  ✗ t (thực tế: .*error.*boom'; c=$?
et "$P#skips" | grep -q '^  ✗ t (thực tế: .*skipped'; d=$?
et "$P#missing" | grep -q '^  ✗ t (thực tế: không chạy'; e=$?
et "$P#noisy" | grep -q '^  ✓ t$'; f=$?
et "$P\$Inner\$Deep#inner" | grep -q '^  ✓ t$'; g=$?
et "$P\$Inner#inner" | grep -q 'không chạy'; h=$?
et "lab.s01XFilterChainTest#passes" | grep -q 'không chạy'; i=$?
et "$P#pass" | grep -q 'không chạy'; j=$?
et "$P#flaky" | grep -q '^  ✓ t$'; k=$?
et "$P#passes" "" | grep -q 'không chạy'; l=$?
et "$P" | grep -q '^  ✗'; m=$?
check "expect_test: đạt, failure, error, skipped, không tồn tại, log giả, lớp có '.' và '\$', chưa chạy Maven" $((a+b+c+d+e+f+g+h+i+j+k+l+m))

# Thông báo lỗi trong báo cáo surefire là thuộc tính XML: thực thể được giải mã khi in, xuống dòng thành
# một dấu cách (mỗi kiểm tra vẫn một dòng); giải mã một lượt, như &amp; sau cùng: "&amp;lt;" in ra "&lt;", "&#38;lt;" cũng vậy.
E=lab.s01.EntityTest
want="  ✗ t (thực tế: thất bại (failure): Status expected:<401> but was:<200> Expected: 'Basic' and \"realm\" at x &lt;y&gt; &amp; AA )"
[ "$(et "$E#multiline")" = "$want" ]; a=$?
[ "$(et "$E#multiline" | wc -l | tr -d ' ')" = 1 ]; b=$?
[ "$(et "$E#literal")" = "  ✗ t (thực tế: lỗi (error): tệp &#10;.env thiếu &lt;, ký tự &#233; giữ nguyên)" ]; c=$?
check "expect_test: thông báo lỗi giải mã thực thể XML (&#10; &apos; &quot; &lt; &gt; &amp;), một dòng" $((a+b+c))

# Báo cáo lớn (log DEBUG trong system-out): 30 testcase × 1000 dòng log (~3 MB), testcase cuối lỗi.
BIG="$WORK/big"; mkdir -p "$BIG"
awk 'BEGIN {
  print "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"; print "<testsuite name=\"lab.big.BigTest\">"
  for (t = 1; t <= 30; t++) {
    printf "  <testcase name=\"t%d\" classname=\"lab.big.BigTest\" time=\"0.1\">\n", t
    if (t == 30) print "    <failure message=\"hỏng ở cuối\" type=\"java.lang.AssertionError\">x</failure>"
    printf "    <system-out><![CDATA["
    for (l = 1; l <= 1000; l++) printf "2026-11-14 DEBUG o.s.s.w.FilterChainProxy > Securing GET /x <failure/> line %d of test %d -->\n", l, t
    print "]]></system-out>"; print "  </testcase>"
  }
  print "</testsuite>" }' > "$BIG/TEST-big.xml"
t0="$(date +%s)"
out="$(env PATH="/usr/bin:/bin" /bin/bash -c '. "$1/lib/assert.sh"; lab_tests "$2"
  for i in 1 2 3 4 5 6 7 8 9; do expect_test "t$i" "lab.big.BigTest#t$i"; done
  expect_test "t30" "lab.big.BigTest#t30"' _ "$LABS" "$BIG" 2>&1)"
t1="$(date +%s)"
[ $((t1 - t0)) -le 5 ]; a=$?
[ "$(printf '%s\n' "$out" | grep -c '✓')" = 9 ]; b=$?
printf '%s\n' "$out" | grep -q '^  ✗ t30 (thực tế: thất bại (failure): hỏng ở cuối)$'; c=$?
check "expect_test trên báo cáo ~3 MB log: 10 dòng xong trong ≤ 5 giây, kết quả đúng" $((a+b+c))

out="$(env PATH="/usr/bin:/bin" /bin/bash -c '. "$1/lib/assert.sh"
  lab_tests "$2"; expect_test "a" "lab.big.BigTest#t1"; lab_tests "$3"; expect_test "b" "lab.big.BigTest#t1"
  expect_test "c" "lab.s01.FilterChainTest#passes"' _ "$LABS" "$BIG" "$SF" 2>&1)"
printf '%s\n' "$out" | grep -q '^  ✓ a$'; a=$?
printf '%s\n' "$out" | grep -q '^  ✗ b (thực tế: không chạy'; b=$?
printf '%s\n' "$out" | grep -q '^  ✓ c$'; c=$?
check "expect_test: đổi lab_tests thì đọc lại báo cáo (không dùng bảng cũ)" $((a+b+c))

# LAB_MVN_RAN có sẵn trong môi trường người gọi không được làm verify đọc báo cáo cũ khi script không gọi lab_mvn.
new_loc; run_loc "" up loc; run_loc "" begin loc a1
mkdir -p "$LOCW/target/surefire-reports"; cp "$SF/a1-pass.xml" "$LOCW/target/surefire-reports/TEST-old.xml"
printf 'expect_test "A có hello" "lab.a1.A1Test#greets"\nassert_summary\n' > "$LOCROOT/loc/sessions/a1/verify.sh"
RC=0; printf '' | env PATH="$LOCBIN:/usr/bin:/bin" LAB_ROOT="$LOCROOT" LAB_MVN_RAN=1 /bin/bash "$LAB" verify loc a1 >"$OUT" 2>"$ERR" || RC=$?
[ "$RC" -ne 0 ]; a=$?; has "$OUT" '✗ A có hello (thực tế: không chạy'; b=$?; has "$OUT" '✓'; [ $? -ne 0 ]; c=$?
check "verify với LAB_MVN_RAN=1 từ môi trường, script không gọi lab_mvn, còn báo cáo cũ: ✗ 'không chạy'" $((a+b+c))

new_loc; LOCPATH="$GITFAIL:$LOCBIN:/usr/bin:/bin"; run_loc "" up loc
[ "$RC" -ne 0 ]; a=$?; [ ! -e "$LOCW" ]; b=$?
unset LOCPATH; run_loc "" up loc
[ "$RC" -eq 0 ] && [ "$(commits)" = 1 ]; c=$?
check "up loc lỗi giữa chừng (commit đầu lỗi): không để lại work/ dở, lần up sau chạy được" $((a+b+c))

new_loc; mkdir -p "$LOCW"; echo keep > "$LOCW/f"; run_loc "" destroy loc --yes
[ "$RC" -ne 0 ]; a=$?; [ "$(cat "$LOCW/f")" = keep ]; b=$?; [ ! -e "$LOCROOT/loc/backups" ]; c=$?
check "destroy loc trên thư mục không phải workspace (thiếu .git): từ chối, không đụng" $((a+b+c))

new_loc; run_loc "" up loc; mkdir -p "$LOCROOT/loc/backups" "$LOCROOT/nowhere"
ln -s "$LOCROOT/nowhere/x.tar.gz" "$LOCROOT/loc/backups/loc-20261114-101010.tar.gz"
LOCPATH="$FIXDATE:$LOCBIN:/usr/bin:/bin"; run_loc "" destroy loc --yes
[ "$RC" -eq 0 ]; a=$?; [ ! -e "$LOCROOT/nowhere/x.tar.gz" ]; b=$?
[ -L "$LOCROOT/loc/backups/loc-20261114-101010.tar.gz" ]; c=$?
[ "$(find "$LOCROOT/loc/backups" -type f -name '*.tar.gz' | wc -l | tr -d ' ')" = 1 ]; d=$?
check "destroy loc khi đường dẫn gói trùng một symlink treo: không ghi theo symlink, gói sang tên khác" $((a+b+c+d))

# ---- Chương trình có trạng thái gốc (LAB_BASE) ----
NOMUT='^delete\|^restore\|^stop\|^launch'
sess_case; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "" restore bse b2 --yes
[ "$RC" -eq 0 ]; a=$?; trace_is "a1/apply a2/apply a2/verify b1/apply b2/apply b2/verify"; b=$?
has "$MP_LOG" '^restore tst-a.m-a1 --destructive$'; c=$?; ! has "$MP_LOG" '^delete'; d=$?
check "restore bse b2 --yes: đưa về gốc tst a2 qua mốc của tst, áp lại tới b2, không delete" $((a+b+c+d))
sess_case; run_lab "" restore bse b2 --yes
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'lab không xoá VM'; b=$?; ! has "$MP_LOG" "$NOMUT"; c=$?; trace_is ""; d=$?
check "restore bse không có mốc gốc: dừng, không xoá/dựng lại VM, trace rỗng" $((a+b+c+d))
sess_case; MP_SNAPS="tst-a.m-a1"; export MP_SNAPS; run_lab "" restore bse b2 --yes
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'lab không xoá VM'; b=$?; ! has "$MP_LOG" "$NOMUT"; c=$?; trace_is ""; d=$?
check "restore bse mốc gốc chỉ có trên một VM: dừng, không đổi gì" $((a+b+c+d))
sess_case; MP_SNAPS="$SNAPS_A1"; MP_FAIL=info; MP_FAIL_RC=1; export MP_SNAPS MP_FAIL MP_FAIL_RC; run_lab "" restore bse b2 --yes
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" "$NOMUT"; b=$?; trace_is ""; c=$?
check "restore bse khi dò snapshot lỗi: từ chối, không mp thay đổi nào" $((a+b+c))
sess_case; MP_SNAPS="tst-a.bse-b1 tst-b.bse-b1"; export MP_SNAPS; run_lab "" restore bse b2 --yes
[ "$RC" -eq 0 ]; a=$?; has "$MP_LOG" '^restore tst-a.bse-b1 --destructive$'; b=$?
trace_is "b1/apply b2/apply b2/verify"; c=$?
check "restore bse b2 có mốc riêng bse-b1: dùng mốc riêng, không đụng gốc" $((a+b+c))
sess_case; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "n
" restore bse b2
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^stop\|^restore\|^delete'; b=$?; has "$OUT" 'tst a2'; c=$?
check "restore bse b2, trả lời n: không đổi gì, nêu gốc 'tst a2'" $((a+b+c))
sess_case; MP_SNAPS="tst-a.bse-b1 tst-b.bse-b1"; export MP_SNAPS; run_lab "n
" restore bse b2
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^stop\|^restore\|^delete'; b=$?; has "$OUT" 'dùng chung với tst'; c=$?; has "$OUT" 'bse-b1'; d=$?
check "restore bse b2 qua mốc riêng, trả lời n: nêu VM dùng chung với tst, không đổi gì" $((a+b+c+d))
hint="$(LAB_CMD=./labs/lab LAB_PROGRAM=bse LAB_BASE_PROGRAM=tst LAB_BASE_SESSION=a2 /bin/bash -c 'source "$1"; begin_fail_hint b1 ""' _ "$HERE/../lib/session.sh" 2>&1)"
none="$(LAB_CMD=./labs/lab LAB_PROGRAM=bse /bin/bash -c 'source "$1"; begin_fail_hint b1 ""' _ "$HERE/../lib/session.sh" 2>&1)"
case "$hint" in *"restore tst a2"*) a=0 ;; *) a=1 ;; esac
case "$none" in *restore*) b=1 ;; *) b=0 ;; esac
check "begin_fail_hint: buổi đầu có gốc gợi ý restore gốc, không gốc thì không in lệnh restore rỗng" $((a+b))
sess_case; MP_SNAPS="$SNAPS_A1"; export MP_SNAPS; run_lab "" selftest bse --yes
[ "$RC" -eq 0 ]; a=$?; ! has "$MP_LOG" '^delete\|^launch'; b=$?
trace_is "a1/apply a2/apply a2/verify b1/apply b1/verify b2/apply b2/verify"; c=$?
has "$MP_LOG" '^snapshot tst-a --name bse-b1$'; d=$?
check "selftest bse --yes: khôi phục gốc thay vì xoá VM, rồi chạy các buổi, chụp bse-b1" $((a+b+c+d))
sess_case; run_lab "" selftest bse --yes
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" "$NOMUT"; b=$?; trace_is ""; c=$?
check "selftest bse không có mốc gốc: dừng, không xoá VM" $((a+b+c))
sess_case; run_lab "" destroy bse --yes
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'tst'; b=$?; ! has "$MP_LOG" '^delete'; c=$?; log_empty; d=$?
check "destroy bse: từ chối, nêu chương trình gốc, không mp nào" $((a+b+c+d))
sess_case; run_lab "" up bsx
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?
check "up bsx (gốc không tồn tại): từ chối, log rỗng" $((a+b))
sess_case; run_lab "" up bsy
[ "$RC" -ne 0 ]; a=$?; log_empty; b=$?; has "$ERR" 'LAB_VMS'; c=$?
check "up bsy (LAB_VMS khác nguồn): từ chối, log rỗng" $((a+b+c))

sess_case; LAB_NO_REBUILD=1; export LAB_NO_REBUILD; run_lab "" restore tst a3 --yes; unset LAB_NO_REBUILD
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^delete\|^launch'; b=$?; trace_is ""; c=$?
check "LAB_NO_REBUILD=1, không snapshot: restore từ chối xoá/dựng lại" $((a+b+c))
sess_case; MP_SNAPS="$SNAPS_A1"; MP_FAIL=info; MP_FAIL_RC=1; export MP_SNAPS MP_FAIL MP_FAIL_RC; run_lab "" selftest bse --yes
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" "$NOMUT"; b=$?; trace_is ""; c=$?
check "selftest bse khi dò mốc gốc lỗi: từ chối, không mp thay đổi, trace rỗng" $((a+b+c))
sess_case; run_lab "" snapshot bse m-a1 --yes
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" '^stop\|^snapshot\|^delete'; b=$?
check "snapshot bse m-a1 (tên mốc của gốc): từ chối, không mp thay đổi" $((a+b))
sess_case; run_lab "" snapshot bse bse-x --yes
[ "$RC" -eq 0 ]; a=$?; has "$MP_LOG" '^snapshot tst-a --name bse-x$'; b=$?
check "snapshot bse bse-x: cho phép (tên bắt đầu bằng bse-)" $((a+b))
sess_case; MP_SNAPS="$SNAPS_A1"; STRAY_COUNT="$WORK/stray"; rm -f "$STRAY_COUNT"; export MP_SNAPS STRAY_COUNT; run_lab "" restore bsz b2 --yes; unset STRAY_COUNT
[ "$RC" -ne 0 ]; a=$?; ! has "$MP_LOG" "$NOMUT"; b=$?; trace_is ""; c=$?
check "gốc in thêm rác ra stdout: base_milestone không phải tên hợp lệ, từ chối" $((a+b+c))

# ---- vm_snapshot_names: tên ở cột có tiêu đề `Snapshot` (đầu ra thật: cột 1; cột 2 là tên VM) ----
names_direct() { # names_direct <vm>: gọi vm_snapshot_names qua stub, RC/OUT/ERR
  RC=0
  env PATH="$STUBPATH" LAB_ROOT="$HERE/fixtures" MP_LOG="$MP_LOG" /bin/bash -c '
    . "$1/lib/core.sh"; . "$1/lib/multipass.sh"; . "$1/lib/snapshot.sh"; load_program tst; vm_snapshot_names "$2"' _ "$LABS" "$1" >"$OUT" 2>"$ERR" || RC=$?
}
new_case; MP_SNAPS="tst-a.st0-done tst-a.ckad-mid tst-b.other"; export MP_SNAPS
names_direct tst-a
[ "$RC" -eq 0 ]; a=$?; [ "$(cat "$OUT")" = "st0-done
ckad-mid" ]; b=$?
check "vm_snapshot_names: đầu ra dạng thật (Snapshot,Instance,…) cho tên snapshot, không phải tên VM" $((a+b))
new_case; MP_SNAPS="tst-a.st0-done"; MP_SNAPHDR="Instance,Snapshot,Parent,Comment"; export MP_SNAPS MP_SNAPHDR
names_direct tst-a
[ "$RC" -eq 0 ]; a=$?; ! has "$OUT" '^st0-done$'; b=$?
check "vm_snapshot_names: tiêu đề đổi thứ tự cột thì theo tiêu đề (không cứng cột 1)" $((a+b))
new_case; MP_SNAPS="tst-a.st0-done"; MP_SNAPHDR="Name,Instance,Parent"; export MP_SNAPS MP_SNAPHDR
names_direct tst-a
[ "$RC" -ne 0 ]; a=$?; has "$ERR" 'không có cột Snapshot'; b=$?; [ ! -s "$OUT" ]; c=$?
check "vm_snapshot_names: tiêu đề không có cột Snapshot -> die (fail-closed), không in tên nào" $((a+b+c))

# ---- CKAD: ghép prelude.py vào facts.sh (ckad_facts) ----
CKAD_COMMON="$LABS/ckad/common"
. "$CKAD_COMMON/facts.sh"
PRE_NAMES="$(sed -n 's/^def \([A-Za-z_0-9]*\)(.*/\1/p' "$CKAD_COMMON/prelude.py")"
PRE_VARS="$(sed -n 's/^\([A-Za-z_][A-Za-z_0-9]*\)[[:space:]]*=.*/\1/p' "$CKAD_COMMON/prelude.py")"
for f in "$LABS"/ckad/sessions/*/files/*facts.sh; do
  rel="${f#$LABS/}"
  RC=0; ckad_facts "$f" >"$WORK/merged" 2>"$WORK/merr" || RC=$?
  [ "$RC" -eq 0 ]; a=$?
  # phần thân Python: giữa <<'PY' và dòng PY, phải là Python hợp lệ
  sed -n "/<<'PY'/,/^PY\$/p" "$WORK/merged" | sed '1d;$d' >"$WORK/body.py"
  [ -s "$WORK/body.py" ]; b=$?
  python3 -c 'import ast,sys; ast.parse(sys.stdin.read())' <"$WORK/body.py" 2>/dev/null; c=$?
  ! grep -q '^#@prelude' "$WORK/merged"; d=$?
  check "ckad_facts $rel: ghép xong, Python hợp lệ" $((a+b+c+d))
  dup=""
  for n in $PRE_NAMES; do grep -q "^def $n(" "$f" && dup="$dup $n"; done
  [ -z "$dup" ]; check "$rel: không định nghĩa lại hàm của prelude${dup:+ ($dup )}" $?
  dup=""
  for n in $PRE_VARS; do grep -Eq "^$n[[:space:]]*=" "$f" && dup="$dup $n"; done
  [ -z "$dup" ]; check "$rel: không gán lại hằng của prelude${dup:+ ($dup )}" $?
  # answers.env chỉ đọc qua load_answers của prelude, không tự mở và tách KHOÁ=giá-trị
  ! grep -n 'answers\.env' "$f" | grep -q 'open(' ; check "$rel: đọc answers.env qua load_answers (không tự mở tệp)" $?
done
# load_answers: tệp rỗng, chỉ có chú thích, `KHOÁ: v` -> dict không có khoá (nơi gọi báo "chưa có KHOÁ"); thiếu tệp -> None;
# KHOÁ=giá-trị có khoảng trắng và nháy -> giá trị đã cắt.
: >"$WORK/ans-empty"; printf '# STUCK_READY=4\n\n' >"$WORK/ans-comment"; printf 'STUCK_READY: 4\n' >"$WORK/ans-colon"
printf '  STUCK_READY = "4" \nX=a=b\n' >"$WORK/ans-ok"
OUT="$(python3 - "$CKAD_COMMON/prelude.py" "$WORK" <<'PY'
import sys
g = {}
exec(open(sys.argv[1]).read(), g)
w = sys.argv[2]
la = g["load_answers"]
print(la(f"{w}/ans-empty"), la(f"{w}/ans-comment"), la(f"{w}/ans-colon"), la(f"{w}/ans-khong-co"), la(f"{w}/ans-ok"))
PY
)"
[ "$OUT" = "{} {} {} None {'STUCK_READY': '4', 'X': 'a=b'}" ]
check "load_answers: rỗng/chú thích/KHOÁ: v -> {}, thiếu tệp -> None, KHOÁ=giá-trị cắt khoảng trắng và nháy ($OUT)" $?
printf 'python3 - <<'"'"'PY'"'"'\nprint(1)\nPY\n' >"$WORK/nomark.sh"
RC=0; ckad_facts "$WORK/nomark.sh" >"$WORK/o" 2>"$WORK/e" || RC=$?
[ "$RC" -eq 2 ]; a=$?; [ ! -s "$WORK/o" ]; b=$?; [ -s "$WORK/e" ]; c=$?
check "ckad_facts: thiếu #@prelude -> mã 2, lỗi ra stderr, stdout rỗng" $((a+b+c))
printf '#@prelude\n#@prelude\n' >"$WORK/two.sh"
RC=0; ckad_facts "$WORK/two.sh" >"$WORK/o" 2>"$WORK/e" || RC=$?
[ "$RC" -eq 2 ]; check "ckad_facts: hai dòng #@prelude -> mã 2" $?
RC=0; ckad_facts "$WORK/khong-co.sh" >"$WORK/o" 2>"$WORK/e" || RC=$?
[ "$RC" -eq 2 ]; check "ckad_facts: tệp không tồn tại -> mã 2" $?
printf '#@prelude\nprint(1)\n' >"$WORK/one.sh"
RC=0; ckad_facts "$WORK/one.sh" >"$WORK/o" 2>"$WORK/e" || RC=$?
[ "$RC" -eq 0 ]; a=$?; has "$WORK/o" '^def run'; b=$?; has "$WORK/o" '^print(1)$'; c=$?
check "ckad_facts: tệp có một #@prelude -> mã 0, đầu ra chứa prelude (def run) và phần thân" $((a+b+c))
RC=0; (_CKAD_COMMON=/khong-co; ckad_facts "$WORK/one.sh") >"$WORK/o" 2>"$WORK/e" || RC=$?
[ "$RC" -eq 2 ]; a=$?; [ ! -s "$WORK/o" ]; b=$?; has "$WORK/e" 'prelude.py'; c=$?
check "ckad_facts: prelude.py không đọc được -> mã 2, stdout rỗng, lỗi ra stderr (không im lặng bỏ prelude)" $((a+b+c))
# người gửi: mọi verify.sh/check.sh gửi facts qua ckad_facts, không còn cat trực tiếp
! grep -n 'cat ".*facts\.sh"' "$LABS"/ckad/sessions/*/*.sh >"$WORK/o" 2>&1; check "verify/check của CKAD không còn gửi facts.sh bằng cat" $?

# ---- CKAD: create_keep (common/vm-create-keep.sh) — "tạo nếu chưa có, lỗi khác thì dừng" trong setup.sh ----
# create_keep chạy trong VM; thử trên Mac với hàm kubectl giả: ghi $FAKE_ERR ra stderr, trả $FAKE_RC (mặc định 0).
CK="$LABS/ckad/common/vm-create-keep.sh"
[ -r "$CK" ]; check "vm-create-keep.sh có và đọc được" $?
ck_run() { # $1 = stderr giả, $2 = mã trả; in "tiếp" nếu create_keep trả 0
  FAKE_ERR="$1" FAKE_RC="$2" bash -c 'set -e; kubectl() { printf "%s" "$FAKE_ERR" >&2; return "$FAKE_RC"; }; . "$1"; create_keep /x.yaml || exit 1; echo tiếp' _ "$CK" >"$WORK/o" 2>"$WORK/e"
}
RC=0; ck_run '' 0 || RC=$?
[ "$RC" -eq 0 ]; a=$?; has "$WORK/o" '^tiếp$'; b=$?
check "create_keep: tạo được -> 0" $((a+b))
RC=0; ck_run 'Error from server (AlreadyExists): configmaps "x" already exists
Error from server (AlreadyExists): deployments.apps "y" already exists
' 1 || RC=$?
[ "$RC" -eq 0 ]; a=$?; has "$WORK/o" '^tiếp$'; b=$?
check "create_keep: chỉ AlreadyExists -> 0" $((a+b))
RC=0; ck_run 'Unable to connect to the server: net/http: TLS handshake timeout
' 1 || RC=$?
[ "$RC" -ne 0 ]; a=$?; ! has "$WORK/o" '^tiếp$'; b=$?; has "$WORK/e" 'TLS handshake timeout'; c=$?
check "create_keep: TLS handshake timeout -> 1, in lỗi ra stderr" $((a+b+c))
RC=0; ck_run 'Error from server (AlreadyExists): configmaps "x" already exists
Error from server (Forbidden): deployments.apps is forbidden
' 1 || RC=$?
[ "$RC" -ne 0 ]; a=$?; has "$WORK/e" 'Forbidden'; b=$?
check "create_keep: AlreadyExists lẫn lỗi khác -> 1" $((a+b))
RC=0; ck_run '' 1 || RC=$?
[ "$RC" -ne 0 ]; a=$?; ! has "$WORK/o" '^tiếp$'; b=$?; [ -s "$WORK/e" ]; c=$?
check "create_keep: mã ≠ 0 với stderr rỗng -> 1 và có lời báo" $((a+b+c))
RC=0; ck_run '

' 1 || RC=$?
[ "$RC" -ne 0 ]; check "create_keep: stderr chỉ có dòng trắng -> 1" $?
# setup.sh của CKAD dùng create_keep, không còn idiom cũ
! grep -n '|| ! grep' "$LABS"/ckad/sessions/*/setup.sh >"$WORK/o" 2>&1; check "không setup.sh nào của ckad còn '|| ! grep'" $?
for d in d05 d08; do
  has "$LABS/ckad/sessions/$d/setup.sh" 'create_keep ~/ckad'; a=$?; has "$LABS/ckad/sessions/$d/setup.sh" 'common/vm-create-keep.sh'; b=$?
  check "setup.sh $d: ghép vm-create-keep.sh và gọi create_keep" $((a+b))
done

# ---- CKAD d07: hai bảng sha256 kubectl-convert (solve.sh, facts.sh) phải trùng nhau ----
sed -n 's/^ *v1\.37\.[0-9]*) pinned=\([0-9a-f]\{64\}\) ;;.*/\1/p' "$LABS/ckad/sessions/d07/files/solve.sh" | sort >"$WORK/sha-solve"
sed -n '/^SHA_ARM64 = {/,/^}/p' "$LABS/ckad/sessions/d07/files/facts.sh" | grep -o '[0-9a-f]\{64\}' | sort >"$WORK/sha-facts"
[ -s "$WORK/sha-solve" ]; a=$?; cmp -s "$WORK/sha-solve" "$WORK/sha-facts"; b=$?
check "d07: bảng sha256 kubectl-convert của solve.sh và facts.sh giống hệt nhau" $((a+b))
# cặp phiên bản<->sha cũng phải khớp
sed -n 's/^ *\(v1\.37\.[0-9]*\)) pinned=\([0-9a-f]\{64\}\) ;;.*/\2 \1/p' "$LABS/ckad/sessions/d07/files/solve.sh" | sort >"$WORK/shav-solve"
sed -n '/^SHA_ARM64 = {/,/^}/p' "$LABS/ckad/sessions/d07/files/facts.sh" | sed -n 's/^ *"\([0-9a-f]\{64\}\)": "\(v1\.37\.[0-9]*\)".*/\1 \2/p' | sort >"$WORK/shav-facts"
[ -s "$WORK/shav-solve" ]; a=$?; cmp -s "$WORK/shav-solve" "$WORK/shav-facts"; b=$?
check "d07: mỗi sha256 ứng đúng cùng một phiên bản ở solve.sh và facts.sh" $((a+b))

# ---- CKAD facts: mọi lần nhắc answers.env phải đi qua load_answers( ----
# Cho phép: dòng chú thích (ký tự đầu tiên khác khoảng trắng là #), dòng có `load_answers(`, và chuỗi thông báo lỗi
# (bad.append("…answers.env…") hoặc return None, "…"). Đường dẫn gán qua biến hay open(…answers.env) thì bị bắt.
grep -n 'answers\.env' "$LABS"/ckad/sessions/*/files/*facts.sh \
  | grep -Ev '^[^:]+:[0-9]+:[[:space:]]*#' | grep -v 'load_answers(' \
  | grep -Ev '(bad\.append\(|return None, )f?"[^"]*answers\.env' >"$WORK/o" || true
[ ! -s "$WORK/o" ]; check "facts.sh của ckad: answers.env chỉ qua load_answers( (hoặc chú thích, chuỗi báo lỗi)" $?
cat "$WORK/o"
# chính luật phải bắt được đường dẫn qua biến
printf 'p = f"{home}/drills/d09/answers.env"\nans = load_answers(p)\n' >"$WORK/viavar.txt"
grep -n 'answers\.env' "$WORK/viavar.txt" | grep -Ev '^[^:]+:[0-9]+:[[:space:]]*#' | grep -v 'load_answers(' \
  | grep -Ev '(bad\.append\(|return None, )f?"[^"]*answers\.env' >"$WORK/o" || true
[ -s "$WORK/o" ]; check "luật load_answers: bắt đường dẫn answers.env gán qua biến" $?

# ---- CKAD d10: facts.sh chạy hết khi fixed/ hỏng, và lời đỏ của fixed/ không nêu tên plugin (đáp án ADM_*) ----
# kubectl giả: mọi lệnh trả 1, trừ `apply --dry-run=server -f F` trả lời như admission thật theo nội dung F (đo trên VM).
D10="$LABS/ckad/sessions/d10/files"
mkdir -p "$WORK/d10bin"
cat >"$WORK/d10bin/kubectl" <<'SH'
#!/bin/bash
f=""; dry=0; prev=""
for a in "$@"; do [ "$prev" = "-f" ] && f="$a"; [ "$a" = "--dry-run=server" ] && dry=1; prev="$a"; done
[ "$dry" = 1 ] && [ -n "$f" ] || exit 1
n="$(sed -n 's/^  name: //p' "$f" | head -n1)"
if grep -q 'kind: ResourceQuota' "$f"; then echo "resourcequota/adm-quota configured (server dry run)"; exit 0; fi
if grep -q 'privileged: true' "$f"; then echo "Error from server (Forbidden): error when creating \"$f\": pods \"$n\" is forbidden: violates PodSecurity \"baseline:latest\": privileged (container \"tools\" must not set securityContext.privileged=true)" >&2; exit 1; fi
if grep -q 'cpu: 200m' "$f"; then echo "Error from server (Forbidden): error when creating \"$f\": pods \"$n\" is forbidden: maximum cpu usage per Container is 100m, but limit is 200m" >&2; exit 1; fi
echo "Error from server (Forbidden): error when creating \"$f\": pods \"$n\" is forbidden: exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2" >&2; exit 1
SH
chmod +x "$WORK/d10bin/kubectl"
# facts.sh đọc YAML bằng PyYAML (có trên cka-cp); load_yaml không có PyYAML thì gọi kubectl (ở đây là bản giả) nên mọi tệp
# thành rỗng. Dùng python3 nào có PyYAML, kèm PYTHONPATH tới thư mục của nó (PyYAML cài ở site-packages của user phụ thuộc
# HOME, mà ca thử đổi HOME); không có thì bỏ qua các ca d10 (báo rõ).
D10PY=""; D10PP=""
for p in python3 /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do
  command -v "$p" >/dev/null 2>&1 && "$p" -c 'import yaml' 2>/dev/null || continue
  D10PY="$(command -v "$p")"; D10PP="$("$p" -c 'import os, yaml; print(os.path.dirname(os.path.dirname(yaml.__file__)))')"; break
done
[ -n "$D10PY" ] && ln -sf "$D10PY" "$WORK/d10bin/python3"
ckad_facts "$D10/facts.sh" >"$WORK/d10facts.sh"
D10_SUMS_T="$(cd "$D10/rejected" && shasum -a 256 privileged.yaml third-pod.yaml big-cpu.yaml | awk '{printf "%s %s ", $2, $1}')"
d10_case() { # d10_case <tên> : dựng HOME với ba tệp đề, answers.env đúng, ba bản sửa đúng; rồi người gọi làm hỏng một tệp
  H="$WORK/d10home-$1"; mkdir -p "$H/ckad/d10/rejected" "$H/ckad/d10/fixed" "$H/drills/d10"
  cp "$D10"/rejected/*.yaml "$H/ckad/d10/rejected/"
  printf 'TOKEN_AUD=x\nADM_PRIVILEGED=PodSecurity\nADM_THIRD_POD=ResourceQuota\nADM_BIG_CPU=LimitRanger\n' >"$H/drills/d10/answers.env"
  sed '/privileged: true/d; /securityContext:/d' "$D10/rejected/privileged.yaml" >"$H/ckad/d10/fixed/privileged.yaml"
  sed 's/cpu: 200m/cpu: 50m/' "$D10/rejected/big-cpu.yaml" >"$H/ckad/d10/fixed/big-cpu.yaml"
  cp "$D10/adm-quota.yaml" "$H/ckad/d10/fixed/third-pod.yaml"; sed -i.bak 's/pods: "2"/pods: "3"/' "$H/ckad/d10/fixed/third-pod.yaml"
}
d10_run() { HOME="$H" PATH="$WORK/d10bin:$PATH" PYTHONPATH="$D10PP" D10_SUMS="$D10_SUMS_T" bash "$WORK/d10facts.sh" >"$WORK/d10out" 2>"$WORK/d10err"; }
if [ -z "$D10PY" ]; then
  check "d10 facts: bỏ qua năm ca (không có python3 nào có PyYAML trên máy chạy test)" 0
else
d10_case ok; d10_run
grep -q '^ADMISSION=đạt$' "$WORK/d10out"; check "d10 facts: ba bản sửa đúng (Pod chỉ còn vướng quota, quota nâng) -> ADMISSION đạt" $?
d10_case yaml; printf 'apiVersion: v1\nkind: Pod\nmetadata: [name: x\n' >"$H/ckad/d10/fixed/privileged.yaml"; RC=0; d10_run || RC=$?
[ "$RC" -eq 0 ]; a=$?; grep -q '^ADMISSION=.*fixed/privileged.yaml: YAML sai' "$WORK/d10out"; b=$?; grep -q '^TOKEN_AUD=' "$WORK/d10out"; c=$?
check "d10 facts: fixed/ YAML sai -> lý do 'YAML sai' trên dòng ADMISSION, script chạy tới TOKEN_AUD" $((a+b+c))
d10_case scalar; printf 'chỉ một chuỗi\n' >"$H/ckad/d10/fixed/big-cpu.yaml"; RC=0; d10_run || RC=$?
[ "$RC" -eq 0 ]; a=$?; grep -q '^ADMISSION=.*fixed/big-cpu.yaml' "$WORK/d10out"; b=$?; grep -q '^TOKEN_AUD=' "$WORK/d10out"; c=$?
check "d10 facts: fixed/ là một chuỗi (không phải object) -> đỏ có lý do, script chạy hết" $((a+b+c))
d10_case norej; rm "$H/ckad/d10/rejected/big-cpu.yaml"; RC=0; d10_run || RC=$?
[ "$RC" -eq 0 ]; a=$?; grep -q '^ADMISSION=.*không có ~/ckad/d10/rejected/big-cpu.yaml' "$WORK/d10out"; b=$?; grep -q '^TOKEN_AUD=' "$WORK/d10out"; c=$?
check "d10 facts: thiếu tệp đề -> lý do 'không có …', script chạy hết" $((a+b+c))
leak=0
for f in privileged big-cpu third-pod; do
  d10_case "leak-$f"; grep -v '^#' "$D10/rejected/$f.yaml" >"$H/ckad/d10/fixed/$f.yaml"; d10_run
  grep -q "^ADMISSION=.*fixed/$f.yaml" "$WORK/d10out" || leak=1
  grep -Eq '^ADMISSION=.*(vẫn bị (PodSecurity|LimitRanger|ResourceQuota)|là (PodSecurity|LimitRanger|ResourceQuota))' "$WORK/d10out" && leak=1
done
check "d10 facts: chép tệp đề vào fixed/ -> đỏ, lời không nêu tên plugin verify suy ra" $leak
fi

# ---- CKAD d11: Secret mã base64 hai lần đỏ có gợi ý, lời đỏ không lộ mật khẩu hay tài nguyên của QUOTA_REJECT ----
# kubectl giả: `create --dry-run=server` trả lời từ chối của quota (đo trên VM), `get secret db-cred` trả $D11FIX/secret.json
# (thiếu thì lỗi), mọi lệnh khác trả 1; sudo giả in mật khẩu. facts.sh không đọc YAML nên không cần PyYAML.
D11="$LABS/ckad/sessions/d11/files"
D11PW="Ab3dEf6hIj9kLm2n"
mkdir -p "$WORK/d11bin"
cat >"$WORK/d11bin/kubectl" <<'SH'
#!/bin/bash
case " $* " in
  *" create --dry-run=server "*) echo "Error from server (Forbidden): error when creating \"hungry.yaml\": pods \"hungry\" is forbidden: exceeded quota: cfg-quota, requested: requests.memory=300Mi, used: requests.memory=48Mi, limited: requests.memory=256Mi" >&2; exit 1 ;;
  *" get secret db-cred "*) [ -f "$D11FIX/secret.json" ] && cat "$D11FIX/secret.json" && exit 0; exit 1 ;;
esac
exit 1
SH
printf '#!/bin/bash\n[ "$*" = "-n cat /root/.lab/ckad-d11/password" ] && echo "$D11PW" && exit 0\nexit 1\n' >"$WORK/d11bin/sudo"
chmod +x "$WORK/d11bin/kubectl" "$WORK/d11bin/sudo"
ckad_facts "$D11/facts.sh" >"$WORK/d11facts.sh"
D11_SUMS_T="$(cd "$D11" && shasum -a 256 app.properties db.env hungry.yaml | awk '{printf "%s %s ", $2, $1}')"
d11_case() { # d11_case <tên> <username base64> <password base64> : HOME có ba tệp đề và answers.env đúng, Secret giả
  H="$WORK/d11home-$1"; F="$WORK/d11fix-$1"; mkdir -p "$H/ckad/d11" "$H/drills/d11" "$F"
  cp "$D11/app.properties" "$D11/db.env" "$D11/hungry.yaml" "$H/ckad/d11/"
  printf 'QUOTA_REJECT=requests.memory\n' >"$H/drills/d11/answers.env"
  printf '{"kind":"Secret","type":"Opaque","metadata":{"name":"db-cred"},"data":{"username":"%s","password":"%s"}}\n' "$2" "$3" >"$F/secret.json"
}
d11_run() { HOME="$H" D11FIX="$F" D11PW="$D11PW" PATH="$WORK/d11bin:$PATH" D11_SUMS="$D11_SUMS_T" bash "$WORK/d11facts.sh" >"$WORK/d11out" 2>"$WORK/d11err"; }
b64() { printf '%s' "$1" | base64 | tr -d '\n'; }
D11ALL=""
d11_case ok "$(b64 shop)" "$(b64 "$D11PW")"; RC=0; d11_run || RC=$?; D11ALL="$D11ALL$(cat "$WORK/d11out")"
[ "$RC" -eq 0 ]; a=$?; grep -q '^SECRET=đạt$' "$WORK/d11out"; b=$?; [ "$(grep -c '^[A-Z_]*=' "$WORK/d11out")" -eq 5 ]; c=$?
check "d11 facts: Secret mã một lần -> SECRET đạt, đủ năm khoá" $((a+b+c))
d11_case double "$(b64 "$(b64 shop)")" "$(b64 "$(b64 "$D11PW")")"; d11_run; D11ALL="$D11ALL$(cat "$WORK/d11out")"
grep -q '^SECRET=username, password bị mã base64 hai lần: đưa chuỗi thô$' "$WORK/d11out"; a=$?
! grep -q '^SECRET=.*không phải shop' "$WORK/d11out"; b=$?
check "d11 facts: Secret mã base64 hai lần -> SECRET đỏ, gợi ý mã hai lần" $((a+b))
d11_case wrongpw "$(b64 shop)" "$(b64 sai-mat-khau-16kt)"; d11_run; D11ALL="$D11ALL$(cat "$WORK/d11out")"
grep -q '^SECRET=password không khớp mật khẩu trong ~/ckad/d11/README.txt$' "$WORK/d11out"; check "d11 facts: sai mật khẩu -> đỏ, không gợi ý mã hai lần" $?
d11_case ans "$(b64 shop)" "$(b64 "$D11PW")"; d11_run
! grep -q '^HUNGRY=.*QUOTA_REJECT' "$WORK/d11out"; check "d11 facts: QUOTA_REJECT đúng tài nguyên trong lời từ chối -> không đỏ phần đáp án" $?
d11_case leak "$(b64 shop)" "$(b64 "$D11PW")"; printf 'QUOTA_REJECT=limits.memory\n' >"$H/drills/d11/answers.env"; d11_run
grep -q '^HUNGRY=.*QUOTA_REJECT=limits.memory chưa đúng' "$WORK/d11out"; a=$?; ! grep -q 'requests\.memory' "$WORK/d11out"; b=$?
check "d11 facts: QUOTA_REJECT sai -> đỏ, lời không nêu tài nguyên verify suy ra (requests.memory)" $((a+b))
d11_case colon "$(b64 shop)" "$(b64 "$D11PW")"; printf 'QUOTA_REJECT: requests.memory\n' >"$H/drills/d11/answers.env"; d11_run
grep -q '^HUNGRY=.*answers.env chưa có QUOTA_REJECT' "$WORK/d11out"; check "d11 facts: answers.env dạng 'KHOÁ: v' -> chưa có QUOTA_REJECT" $?
d11_case yaml "$(b64 shop)" "$(b64 "$D11PW")"; printf 'apiVersion: v1\nkind: Pod\nmetadata: [name: x\n' >"$H/ckad/d11/hungry.yaml"; rm "$H/ckad/d11/db.env"; RC=0; d11_run || RC=$?
[ "$RC" -eq 0 ]; a=$?; grep -q '^HUNGRY=.*hungry.yaml đã bị sửa' "$WORK/d11out"; b=$?; grep -q '^CONFIG=.*không có ~/ckad/d11/db.env' "$WORK/d11out"; c=$?
[ "$(grep -c '^[A-Z_]*=' "$WORK/d11out")" -eq 5 ]; d=$?
check "d11 facts: hungry.yaml YAML sai, thiếu db.env -> đỏ có lý do, script vẫn in đủ năm khoá" $((a+b+c+d))
! printf '%s' "$D11ALL" | grep -q -e "$D11PW" -e "$(b64 "$D11PW")"; check "d11 facts: không lời nào in mật khẩu hay base64 của nó" $?

# ---- CKAD d12: lời đỏ không lộ reason của tệp root, renewalTime của cluster, maximum/default của schema ----
# kubectl giả: `get <loại> <tên>` trả $D12FIX/<loại>-<tên>.json (thiếu thì lỗi), `get shopfeatures…` trả $D12FIX/sf.json;
# sudo giả in reason; openssl thật đọc chứng chỉ tự ký sinh lúc chạy test (SAN, EC 256, 30 ngày = 720h). Giá trị của cluster
# cố tình lạ (reason ReasonX9, maximum 87, default 3) để grep toàn bộ output bắt được nếu bị in ra.
D12="$LABS/ckad/sessions/d12/files"
D12R="ReasonX9"; D12RT="2026-12-20T10:11:12Z"
mkdir -p "$WORK/d12bin"
cat >"$WORK/d12bin/kubectl" <<'SH'
#!/bin/bash
a=" $* "
case "$a" in
  *" get shopfeatures.shop.example.com "*) cat "$D12FIX/sf.json" 2>/dev/null; exit $? ;;
esac
set -- $(echo "$a" | sed -n 's/.* get \([a-z.]*\) \([a-z.-]*\) .*/\1 \2/p')
[ -n "$2" ] && [ -f "$D12FIX/$1-$2.json" ] && cat "$D12FIX/$1-$2.json" && exit 0
exit 1
SH
printf '#!/bin/bash\n[ "$*" = "-n cat /root/.lab/ckad-d12/reason" ] && echo "$D12R" && exit 0\nexit 1\n' >"$WORK/d12bin/sudo"
chmod +x "$WORK/d12bin/kubectl" "$WORK/d12bin/sudo"
ckad_facts "$D12/facts.sh" >"$WORK/d12facts.sh"
d12_pem() { # d12_pem <dns> : base64 một dòng của chứng chỉ tự ký EC P-256, 30 ngày, SAN DNS:<dns>
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -keyout "$WORK/d12k.pem" -subj "/" \
    -addext "subjectAltName=DNS:$1" -days 30 -out "$WORK/d12c.pem" >/dev/null 2>&1 && base64 <"$WORK/d12c.pem" | tr -d '\n'
}
D12WEB="$(d12_pem web.ckad.local)"; D12API="$(d12_pem api.ckad.local)"
d12_cert() { # d12_cert <tên> <dns> <secret> <issuer kind> <Ready status> [reason]
  printf '{"kind":"Certificate","metadata":{"name":"%s"},"spec":{"secretName":"%s","dnsNames":["%s"],"duration":"720h","renewBefore":"240h","privateKey":{"algorithm":"ECDSA","size":256},"issuerRef":{"name":"ckad-selfsigned","kind":"%s"}},"status":{"renewalTime":"%s","conditions":[{"type":"Ready","status":"%s","reason":"%s","message":"Issuing certificate as Secret does not exist (%s)"}]}}\n' \
    "$1" "$3" "$2" "$4" "$D12RT" "$5" "${6:-Ready}" "${6:-Ready}"
}
d12_case() { # d12_case <tên> : HOME có answers.env đúng; cluster giả ở trạng thái đúng (người gọi làm hỏng sau)
  H="$WORK/d12home-$1"; F="$WORK/d12fix-$1"; mkdir -p "$H/drills/d12" "$F"
  printf 'CERT_REASON=%s\nCERT_RENEWAL=%s\nSF_MAX=87\n' "$D12R" "$D12RT" >"$H/drills/d12/answers.env"
  printf '{"kind":"Issuer","metadata":{"name":"ckad-selfsigned"},"spec":{"selfSigned":{}},"status":{"conditions":[{"type":"Ready","status":"True"}]}}\n' >"$F/issuer-ckad-selfsigned.json"
  d12_cert ckad-web web.ckad.local ckad-web-tls Issuer True >"$F/certificate-ckad-web.json"
  d12_cert ckad-api api.ckad.local ckad-api-tls Issuer True >"$F/certificate-ckad-api.json"
  printf '{"kind":"Secret","data":{"tls.crt":"%s"}}\n' "$D12WEB" >"$F/secret-ckad-web-tls.json"
  printf '{"kind":"Secret","data":{"tls.crt":"%s"}}\n' "$D12API" >"$F/secret-ckad-api-tls.json"
  printf '{"spec":{"versions":[{"name":"v1","served":true,"storage":true,"schema":{"openAPIV3Schema":{"properties":{"spec":{"properties":{"rolloutPercent":{"type":"integer","default":3,"maximum":87}}}}}}}]}}\n' >"$F/crd-shopfeatures.shop.example.com.json"
  d12_sf 3
}
d12_sf() { # d12_sf <rolloutPercent của beta-cart>
  printf '{"items":[{"metadata":{"name":"dark-mode"},"spec":{"enabled":true,"rolloutPercent":25,"owner":"web"}},{"metadata":{"name":"beta-cart"},"spec":{"enabled":false,"rolloutPercent":%s}}]}\n' "$1" >"$F/sf.json"
}
d12_run() { HOME="$H" D12FIX="$F" D12R="$D12R" PATH="$WORK/d12bin:$PATH" bash "$WORK/d12facts.sh" >"$WORK/d12out" 2>"$WORK/d12err"; }
if [ -z "$D12WEB" ] || [ -z "$D12API" ]; then
  check "d12 facts: bỏ qua các ca (openssl trên máy chạy test không sinh được chứng chỉ EC có -addext)" 0
else
D12ALL=""
d12_case ok; RC=0; d12_run || RC=$?; D12ALL="$D12ALL$(cat "$WORK/d12out")"
[ "$RC" -eq 0 ]; a=$?; [ "$(grep -c '=đạt$' "$WORK/d12out")" -eq 5 ]; b=$?
check "d12 facts: trạng thái đúng -> năm khoá đều đạt" $((a+b))
# Đáp án sai cả ba, beta-cart khai rolloutPercent, ckad-api còn hỏng (reason của cluster = reason của tệp root): đi vào mọi
# nhánh đỏ có thể lộ đáp án.
d12_case leak; printf 'CERT_REASON=Pending\nCERT_RENEWAL=2026-12-01T00:00:00Z\nSF_MAX=100\n' >"$H/drills/d12/answers.env"; d12_sf 7
d12_cert ckad-api api.ckad.local ckad-api-tls Issuer False "$D12R" >"$F/certificate-ckad-api.json"; d12_run; D12ALL="$D12ALL$(cat "$WORK/d12out")"
grep -q "^CERT_API=.*ckad-api chưa Ready; CERT_REASON=Pending chưa khớp" "$WORK/d12out"; a=$?
grep -q '^CERT_RENEWAL=CERT_RENEWAL=2026-12-01T00:00:00Z khác status.renewalTime' "$WORK/d12out"; b=$?
grep -q '^SHOPFEATURE=.*beta-cart: rolloutPercent 7 không phải default.*SF_MAX=100 chưa khớp maximum' "$WORK/d12out"; c=$?
check "d12 facts: CERT_REASON, CERT_RENEWAL, SF_MAX sai, beta-cart khai 7, ckad-api hỏng -> đỏ đúng dòng" $((a+b+c))
! printf '%s' "$D12ALL" | grep -q -e "$D12R" -e "$D12RT" -e '87' -e 'rolloutPercent 3'; check "d12 facts: không lời nào in reason của tệp root/condition, renewalTime, maximum hay default của schema" $?
d12_case cluster; rm "$F/issuer-ckad-selfsigned.json"; cp "$WORK/d12fix-ok/issuer-ckad-selfsigned.json" "$F/clusterissuer-ckad-selfsigned.json"
d12_cert ckad-web web.ckad.local ckad-web-tls ClusterIssuer True >"$F/certificate-ckad-web.json"; d12_run
grep -q '^ISSUER=chưa có Issuer ckad-selfsigned trong ckad (có ClusterIssuer cùng tên' "$WORK/d12out"; a=$?
grep -q '^CERT_WEB=ckad-web dùng ClusterIssuer' "$WORK/d12out"; b=$?
check "d12 facts: ClusterIssuer thay cho Issuer -> ISSUER và CERT_WEB đỏ" $((a+b))
d12_case noans; rm "$H/drills/d12/answers.env"; d12_run
[ "$(grep -c 'chưa có ~/drills/d12/answers.env' "$WORK/d12out")" -eq 3 ]; check "d12 facts: thiếu answers.env -> đỏ ở cả ba dòng có đáp án" $?
d12_case rsa; sed 's/"ECDSA","size":256/"RSA","size":2048/; s/"720h"/"2160h"/' "$WORK/d12fix-ok/certificate-ckad-web.json" >"$F/certificate-ckad-web.json"; d12_run
grep -q '^CERT_WEB=.*duration 2160h không phải 720h.*privateKey cần algorithm ECDSA' "$WORK/d12out"; check "d12 facts: ckad-web sai duration, RSA -> CERT_WEB đỏ" $?
# ckad-web đã cấp lại (status.revision 2) mà CERT_RENEWAL là một thời điểm sớm hơn: vẫn phải khớp đúng renewalTime hiện tại.
d12_case rev2; sed 's/"status":{/"status":{"revision":2,/' "$WORK/d12fix-ok/certificate-ckad-web.json" >"$F/certificate-ckad-web.json"
printf 'CERT_REASON=%s\nCERT_RENEWAL=2026-12-01T00:00:00Z\nSF_MAX=87\n' "$D12R" >"$H/drills/d12/answers.env"; d12_run
grep -q '^CERT_RENEWAL=CERT_RENEWAL=2026-12-01T00:00:00Z khác status.renewalTime hiện tại của ckad-web (cert cấp lại thì giá trị đổi: đọc lại)$' "$WORK/d12out"; a=$?
! grep -q -e "$D12RT" "$WORK/d12out"; b=$?
check "d12 facts: revision 2, CERT_RENEWAL sớm hơn renewalTime hiện tại -> đỏ 'đọc lại', không in renewalTime" $((a+b))
fi

# ---- CKAD d13: hành vi mạng thử thật (kubectl, curl giả theo bảng), Pod tạm luôn bị xoá, lời đỏ không lộ cluster domain ----
# kubectl giả (Python) đọc $D13FIX/state.json: object theo "<ns>/<loại>/<tên>" hay "<ns>/<loại>/-l <selector>", và bảng hành vi
# "beh": khoá "<ns> <url>" (curl trong Pod) hay "ing <url>" (curl của cka-cp) → danh sách [mã, thân]; mỗi lần gọi lấy phần tử
# kế, phần tử cuối lặp lại. Mọi lệnh ghi vào $D13FIX/log. Cluster domain cố tình lạ (corp9.example) để grep bắt nếu bị in ra.
D13="$LABS/ckad/sessions/d13/files"
mkdir -p "$WORK/d13bin"
cat >"$WORK/d13bin/kubectl" <<'PYK'
#!/usr/bin/env python3
import json, os, sys
F = os.environ["D13FIX"]; st = json.load(open(f"{F}/state.json"))
a = [x for x in sys.argv[1:] if not x.startswith("--request-timeout")]
open(f"{F}/log", "a").write(" ".join(a) + "\n")
ns = "-"
if "-n" in a: i = a.index("-n"); ns = a[i + 1]; del a[i:i + 2]
def beh(key):
    seq = st["beh"].get(key)
    if seq is None: sys.stderr.write(f"no beh {key}\n"); sys.exit(99)
    cf = f"{F}/cnt-" + key.replace("/", "_").replace(" ", "_").replace(":", "_")
    n = int(open(cf).read()) if os.path.exists(cf) else 0
    open(cf, "w").write(str(n + 1))
    rc, out, *err = seq[min(n, len(seq) - 1)]
    sys.stdout.write(out); sys.stderr.write("".join(err)); sys.exit(rc)
v = a[0]
if v == "get":
    if a[1] == "cm":
        o = st.get("kube-system/cm/kubelet-config")
        if o is None: sys.exit(1)
        sys.stdout.write(o); sys.exit(0)
    if ns == "ckad" and a[1] == "pod" and a[2].startswith("d13-probe-"):
        print(json.dumps({"status": {"conditions": [{"type": "Ready", "status": "True"}]}})); sys.exit(0)
    key = f"{ns}/{a[1]}/" + (f"-l {a[a.index('-l') + 1]}" if "-l" in a else a[2])
    o = st.get(key)
    if o is None: sys.stderr.write(f"NotFound {key}\n"); sys.exit(1)
    if "-l" in a: o = {"items": o}
    print(json.dumps(o)); sys.exit(0)
if v == "exec":
    cmd = a[a.index("--") + 1:]
    if cmd[0] == "curl": beh(f"{ns} {cmd[-1]}")
    if cmd[0] == "nslookup": beh(f"{ns} nslookup")
    if cmd[0] == "cat": sys.stdout.write(st.get("resolv", "")); sys.exit(0 if "resolv" in st else 1)
    sys.exit(98)
if v == "create":
    sys.stdin.read()
    if st.get("create_rc"): sys.stderr.write('Error from server (Forbidden): pods "x" is forbidden: exceeded quota\n'); sys.exit(1)
    sys.exit(0)
if v == "delete": sys.exit(0)
sys.exit(97)
PYK
cat >"$WORK/d13bin/curl" <<'PYC'
#!/usr/bin/env python3
import json, os, sys
F = os.environ["D13FIX"]; st = json.load(open(f"{F}/state.json"))
key = "ing " + sys.argv[-1]
seq = st["beh"][key]
cf = f"{F}/cnt-" + key.replace("/", "_").replace(" ", "_").replace(":", "_")
n = int(open(cf).read()) if os.path.exists(cf) else 0
open(cf, "w").write(str(n + 1))
rc, out = seq[min(n, len(seq) - 1)]
sys.stdout.write(out); sys.exit(rc)
PYC
chmod +x "$WORK/d13bin/kubectl" "$WORK/d13bin/curl"
cat >"$WORK/d13gen.py" <<'PYG'
# d13gen.py <thư mục> <ca>: dựng state.json của trạng thái đúng rồi làm hỏng theo ca.
import json, sys
d, case = sys.argv[1], sys.argv[2]
def pod(ns, name, lab, ip):
    return {"metadata": {"name": name, "namespace": ns, "labels": lab},
            "spec": {"containers": [{"name": name.split("-")[0], "ports": [{"containerPort": 8080}]}]},
            "status": {"podIP": ip, "conditions": [{"type": "Ready", "status": "True"}]}}
fp = pod("ckad-front", "front-a1", {"app": "front"}, "10.0.1.5")
ap = [pod("ckad-back", "api-b1", {"app": "api", "tier": "back"}, "10.0.2.6"), pod("ckad-back", "api-b2", {"app": "api", "tier": "back"}, "10.0.3.7")]
dp = pod("ckad-back", "db-c1", {"app": "db"}, "10.0.2.8")
def ing(name, ns, path, svc):
    return {"metadata": {"name": name, "namespace": ns}, "spec": {"ingressClassName": "nginx", "rules": [{"host": "shop.ckad.local", "http": {"paths": [
        {"path": path, "pathType": "Prefix", "backend": {"service": {"name": svc, "port": {"number": 8080}}}}]}}]}}
NK = "kubernetes.io/metadata.name"
st = {
  "-/ns/ckad-front": {"metadata": {"name": "ckad-front", "labels": {NK: "ckad-front"}}},
  "-/ns/ckad-back": {"metadata": {"name": "ckad-back", "labels": {NK: "ckad-back"}}},
  "ckad-front/pod/-l app=front": [fp], "ckad-back/pod/-l app=api": ap, "ckad-back/pod/-l app=db": [dp],
  "ckad-back/svc/api": {"spec": {"selector": {"app": "api"}, "ports": [{"port": 8080, "targetPort": 8080}]}},
  "ckad-back/endpointslices/-l kubernetes.io/service-name=api": [{"endpoints": [{"addresses": ["10.0.2.6"], "conditions": {"ready": True}},
      {"addresses": ["10.0.3.7"], "conditions": {"ready": True}}], "ports": [{"port": 8080}]}],
  "ckad-front/ingress/shop-front": ing("shop-front", "ckad-front", "/", "front"),
  "ckad-back/ingress/shop-api": ing("shop-api", "ckad-back", "/api", "api"),
  "-/node/cka-w1": {"status": {"addresses": [{"type": "InternalIP", "address": "192.168.2.11"}]}},
  "ckad-back/networkpolicy/default-deny": {"spec": {"podSelector": {}, "policyTypes": ["Ingress"]}},
  "ckad-back/networkpolicy/api-from-front": {"spec": {"podSelector": {"matchLabels": {"app": "api"}}, "policyTypes": ["Ingress"], "ingress": [{"from": [
      {"namespaceSelector": {"matchLabels": {NK: "ckad-front"}}, "podSelector": {"matchLabels": {"app": "front"}}},
      {"namespaceSelector": {"matchLabels": {NK: "ingress-nginx"}}}], "ports": [{"protocol": "TCP", "port": 8080}]}]}},
  "ckad-front/networkpolicy/front-egress": {"spec": {"podSelector": {"matchLabels": {"app": "front"}}, "policyTypes": ["Egress"], "egress": [
      {"to": [{"namespaceSelector": {"matchLabels": {NK: "kube-system"}}}], "ports": [{"protocol": "UDP", "port": 53}, {"protocol": "TCP", "port": 53}]},
      {"to": [{"namespaceSelector": {"matchLabels": {NK: "ckad-back"}}, "podSelector": {"matchLabels": {"app": "api"}}}], "ports": [{"protocol": "TCP", "port": 8080}]}]}},
  "kube-system/cm/kubelet-config": "apiVersion: kubelet.config.k8s.io/v1beta1\nclusterDNS:\n- 10.96.0.10\nclusterDomain: corp9.example\nkind: KubeletConfiguration\n",
  "resolv": "search ckad-front.svc.corp9.example svc.corp9.example corp9.example\nnameserver 10.96.0.10\noptions ndots:5\n",
  "beh": {
    "ing http://192.168.2.11:30080/": [[0, "front-a1"]], "ing http://192.168.2.11:30080/api": [[0, "api-b1"]],
    "ckad-front http://api.ckad-back:8080/": [[0, "api-b2"]], "ckad-front http://10.0.2.8:8080/": [[28, ""]],
    "ckad-front http://1.1.1.1:80/": [[28, ""]], "ckad nslookup": [[0, "Name: api.ckad-back.svc.corp9.example"]],
    "ckad http://10.0.2.6:8080/": [[28, ""]], "ckad http://10.0.2.8:8080/": [[28, ""]],
    "ckad http://1.1.1.1:80/": [[0, "<html>301 Moved Permanently</html>"]],
  },
}
b = st["beh"]
if case == "openall":   # policy mở hết ckad-back: Pod của ckad tới được db (api thì vẫn hết giờ để ca chạy nhanh)
    st["ckad-back/networkpolicy/open-all"] = {"spec": {"podSelector": {}, "ingress": [{}]}}
    b["ckad http://10.0.2.8:8080/"] = [[0, "db-c1"]]
if case == "nodns":     # front-egress thiếu DNS: tên không phân giải được
    st["ckad-front/networkpolicy/front-egress"]["spec"]["egress"].pop(0)
    b["ckad-front http://api.ckad-back:8080/"] = [[6, ""]]
if case == "nodns28":   # như trên, nhưng như đo thật trên Calico: curl hết giờ ở bước tra tên (mã 28, Resolving timed out)
    st["ckad-front/networkpolicy/front-egress"]["spec"]["egress"].pop(0)
    b["ckad-front http://api.ckad-back:8080/"] = [[28, "", "curl: (28) Resolving timed out after 3002 milliseconds\ncommand terminated with exit code 28\n"]]
if case == "late":      # policy vừa áp: db còn tới được hai lần rồi mới hết giờ; api hết giờ một lần rồi được
    b["ckad-front http://10.0.2.8:8080/"] = [[0, "db-c1"], [0, "db-c1"], [28, ""], [28, ""]]
    b["ckad-front http://api.ckad-back:8080/"] = [[28, ""], [0, "api-b2"]]
if case == "flaky":     # một lần hết giờ lẻ rồi lại tới được: chưa đủ hai lần liền, phải đỏ
    b["ckad http://10.0.2.6:8080/"] = [[28, ""], [0, "api-b1"]]
if case == "nonet":     # VM không ra Internet: front hết giờ tới 1.1.1.1 nhưng Pod không policy cũng vậy -> không kết luận được
    b["ckad http://1.1.1.1:80/"] = [[28, ""]]
if case == "svc":       # Service api còn nguyên lỗi đặt sẵn
    st["ckad-back/svc/api"] = {"spec": {"selector": {"app": "apis"}, "ports": [{"port": 8080, "targetPort": 8081}]}}
    st["ckad-back/endpointslices/-l kubernetes.io/service-name=api"] = [{"endpoints": None, "ports": None}]
if case == "nocreate":  # tạo Pod tạm lỗi (vd. quota): đỏ có lý do, finally vẫn xoá theo tên
    st["create_rc"] = 1
if case == "nocm":      # không có kubelet-config: cluster domain lấy từ resolv.conf của front
    del st["kube-system/cm/kubelet-config"]
if case == "ingress":   # một Ingress cho cả hai path ở ckad-front (backend api không có trong ckad-front): /api 503
    del st["ckad-back/ingress/shop-api"]
    b["ing http://192.168.2.11:30080/api"] = [[0, "<html><head><title>503 Service Temporarily Unavailable</title></head></html>"]]
fe = st["ckad-front/networkpolicy/front-egress"]["spec"]
if case == "egns":      # lối ra tới api chỉ có namespaceSelector (mọi Pod của ckad-back): default-deny che db, hành vi như bản đúng
    fe["egress"][1]["to"] = [{"namespaceSelector": {"matchLabels": {NK: "ckad-back"}}}]
if case == "egor":      # namespaceSelector và podSelector tách thành hai peer (OR): hành vi như bản đúng, hình dạng sai
    fe["egress"][1]["to"] = [{"namespaceSelector": {"matchLabels": {NK: "ckad-back"}}}, {"podSelector": {"matchLabels": {"app": "api"}}}]
if case == "dnsnoto":   # rule cổng 53 không có to: DNS mở tới mọi đích, front vẫn phân giải được
    del fe["egress"][0]["to"]
if case == "dnsany":    # rule DNS đúng tới kube-system, thêm một rule cổng 53 không có to: DNS mở ra mọi đích
    fe["egress"].append({"ports": [{"protocol": "UDP", "port": 53}, {"protocol": "TCP", "port": 53}]})
NOTIN = lambda ns: {"matchExpressions": [{"key": NK, "operator": "NotIn", "values": [ns]}]}
aff = st["ckad-back/networkpolicy/api-from-front"]["spec"]
if case == "affnotin":  # api-from-front: namespaceSelector NotIn [kube-system] (chọn cả ckad-front lẫn mọi namespace khác)
    aff["ingress"][0]["from"][0]["namespaceSelector"] = NOTIN("kube-system")
if case == "egnotin":   # front-egress tới api: namespaceSelector NotIn [kube-system] (default-deny che phần thừa)
    fe["egress"][1]["to"][0]["namespaceSelector"] = NOTIN("kube-system")
if case == "dnsnotin":  # rule DNS: namespaceSelector NotIn [ckad-back] (cổng 53 tới Pod của mọi namespace khác)
    fe["egress"][0]["to"][0]["namespaceSelector"] = NOTIN("ckad-back")
if case == "affnoports":  # api-from-front không khai ports: mọi cổng của api mở cho front
    del aff["ingress"][0]["ports"]
if case == "egexpr":    # đường khác: rule tới api viết bằng matchExpressions
    fe["egress"][1]["to"] = [{"namespaceSelector": {"matchExpressions": [{"key": NK, "operator": "In", "values": ["ckad-back"]}]},
                              "podSelector": {"matchExpressions": [{"key": "app", "operator": "In", "values": ["api"]}]}}]
if case == "egmerged":  # đường khác: rule DNS và rule api gộp trong một egress entry (hai peer, ba cổng)
    fe["egress"] = [{"to": fe["egress"][0]["to"] + fe["egress"][1]["to"], "ports": fe["egress"][0]["ports"] + fe["egress"][1]["ports"]}]
if case == "ddeg":      # đường khác: default-deny gộp Ingress và Egress
    st["ckad-back/networkpolicy/default-deny"]["spec"]["policyTypes"] = ["Ingress", "Egress"]
if case == "solve":     # đúng ba policy trong heredoc netpol.yaml của solve.sh (đã đổi sang JSON ở $D13NP)
    import os
    for np in json.load(open(os.environ["D13NP"])):
        st[f"{np['metadata']['namespace']}/networkpolicy/{np['metadata']['name']}"] = np
json.dump(st, open(f"{d}/state.json", "w"))
PYG
ckad_facts "$D13/facts.sh" >"$WORK/d13facts.sh"
# Ba NetworkPolicy của solve.sh (heredoc netpol.yaml) đổi sang JSON bằng python3 có PyYAML (D10PY của phần d10), cho ca "solve".
D13NP="$WORK/d13-solve-netpol.json"; : >"$D13NP"
[ -n "$D10PY" ] && sed -n "/^cat > netpol.yaml <<'EOF'\$/,/^EOF\$/p" "$D13/solve.sh" | sed '1d;$d' |
  PYTHONPATH="$D10PP" "$D10PY" -c 'import json, sys, yaml; print(json.dumps([d for d in yaml.safe_load_all(sys.stdin) if d]))' >"$D13NP"
d13_case() { # d13_case <ca> [API_FQDN] : dựng cluster giả và HOME với answers.env, chạy facts.sh
  H="$WORK/d13home-$1"; F="$WORK/d13fix-$1"; mkdir -p "$H/drills/d13" "$F"
  printf 'API_FQDN=%s\n' "${2-api.ckad-back.svc.corp9.example}" >"$H/drills/d13/answers.env"
  D13NP="$D13NP" python3 "$WORK/d13gen.py" "$F" "$1"
  RC=0; HOME="$H" D13FIX="$F" PATH="$WORK/d13bin:$PATH" bash "$WORK/d13facts.sh" >"$WORK/d13out" 2>"$WORK/d13err" || RC=$?
  D13ALL="$D13ALL$(cat "$WORK/d13out")"
}
d13_probe_gone() { # Pod tạm: tạo đúng một lần, xoá theo tên trong finally, và trap của bash xoá theo nhãn sau cùng
  [ "$(grep -c '^create -f -' "$F/log")" -le 1 ] && grep -q '^-n ckad delete pod d13-probe-[0-9a-f]\{4\} --ignore-not-found --wait=true' "$F/log" &&
    tail -n1 "$F/log" | grep -q '^-n ckad delete pod -l ckad.devprep.io/d13-probe=1'
}
D13ALL=""
d13_case ok
[ "$RC" -eq 0 ]; a=$?; [ "$(grep -c '=đạt$' "$WORK/d13out")" -eq 4 ]; b=$?; d13_probe_gone; c=$?
check "d13 facts: trạng thái đúng -> bốn khoá đạt, Pod tạm tạo rồi xoá" $((a+b+c))
d13_case ok "api.ckad-back.svc.cluster.local"
grep -q '^API_FQDN=API_FQDN=api.ckad-back.svc.cluster.local chưa phải tên DNS đầy đủ' "$WORK/d13out"; check "d13 facts: API_FQDN theo cluster.local khi domain khác -> đỏ, nhắc lại giá trị người học" $?
d13_case nocm "api.ckad-back.svc"
grep -q '^API_FQDN=API_FQDN=api.ckad-back.svc chưa phải' "$WORK/d13out"; check "d13 facts: không có kubelet-config, API_FQDN thiếu domain -> đỏ (domain từ resolv.conf)" $?
d13_case nocm; grep -q '^API_FQDN=đạt$' "$WORK/d13out"; check "d13 facts: không có kubelet-config -> domain từ resolv.conf của front, API_FQDN đạt" $?
d13_case openall
grep -q '^NETPOL=Pod trong ckad → db:8080 cần bị chặn, đang kết nối được$' "$WORK/d13out"; a=$?; d13_probe_gone; b=$?
check "d13 facts: policy mở hết ckad-back -> NETPOL đỏ (Pod trong ckad tới được db), Pod tạm vẫn xoá" $((a+b))
d13_case nodns
grep -q '^NETPOL=front-egress: thiếu DNS, cần egress UDP và TCP 53 tới namespace kube-system; front không phân giải được api.ckad-back: egress của front chưa mở DNS' "$WORK/d13out"
check "d13 facts: front-egress thiếu DNS -> NETPOL đỏ với gợi ý DNS" $?
d13_case nodns28
grep -q '^NETPOL=front-egress: thiếu DNS, cần egress UDP và TCP 53 tới namespace kube-system; front không phân giải được api.ckad-back: egress của front chưa mở DNS' "$WORK/d13out"
check "d13 facts: DNS bị chặn, curl hết giờ ở bước tra tên (mã 28 như đo) -> NETPOL đỏ với gợi ý DNS, không phải 'hết giờ'" $?
d13_case late; grep -q '^NETPOL=đạt$' "$WORK/d13out"; a=$?; [ "$(cat "$F/cnt-ckad-front_http___10.0.2.8_8080_")" -eq 4 ]; b=$?
check "d13 facts: policy vừa áp (db còn tới được 2 lần, api hết giờ 1 lần) -> NETPOL đạt nhờ thử lại" $((a+b))
d13_case flaky; grep -q '^NETPOL=Pod trong ckad → api:8080 cần bị chặn, đang kết nối được$' "$WORK/d13out"
check "d13 facts: một lần hết giờ lẻ rồi kết nối được -> chưa đủ hai lần liền, NETPOL đỏ" $?
d13_case nonet
grep -q '^NETPOL=không kết luận được front → ngoài: Pod không policy trong ckad cũng không tới được 1.1.1.1:80' "$WORK/d13out"
check "d13 facts: Pod không policy cũng không tới được 1.1.1.1 -> NETPOL đỏ (không xanh giả khi VM không ra Internet)" $?
d13_case svc
grep -q '^SVC=selector của Service api cần app=api (đang app=apis); Service api: targetPort 8081 không tới' "$WORK/d13out"; check "d13 facts: Service api còn lỗi đặt sẵn -> SVC đỏ" $?
d13_case nocreate
grep -q '^NETPOL=không tạo được Pod thử trong ckad: Error from server (Forbidden)' "$WORK/d13out"; a=$?; d13_probe_gone; b=$?
check "d13 facts: tạo Pod tạm lỗi -> NETPOL đỏ có lý do, finally vẫn xoá theo tên" $((a+b))
d13_case ingress
grep -q "^INGRESS=chưa có Ingress shop-api trong ckad-back; curl -H 'Host: shop.ckad.local' :30080/api không trả api-" "$WORK/d13out"; check "d13 facts: thiếu shop-api, /api 503 -> INGRESS đỏ" $?
d13_case egns
grep -q '^NETPOL=front-egress: tới api cần một peer namespaceSelector kubernetes.io/metadata.name=ckad-back kèm podSelector chọn api, không chọn db (cùng phần tử to), cổng 8080$' "$WORK/d13out"
check "d13 facts: front-egress tới api chỉ có namespaceSelector ckad-back (default-deny che db) -> NETPOL đỏ theo hình dạng" $?
d13_case egor
grep -q '^NETPOL=front-egress: tới api cần một peer namespaceSelector' "$WORK/d13out"
check "d13 facts: front-egress tới api tách namespaceSelector và podSelector thành hai peer (OR) -> NETPOL đỏ" $?
if [ -z "$D10PY" ]; then
  check "d13 facts: bỏ qua ca policy của solve.sh (không có python3 nào có PyYAML trên máy chạy test)" 0
elif [ "$(python3 -c 'import json, sys; print(len(json.load(open(sys.argv[1]))))' "$D13NP" 2>/dev/null)" != 3 ]; then
  check "d13 facts: không trích được đúng ba NetworkPolicy từ heredoc netpol.yaml của solve.sh (có PyYAML; xem $D13NP)" 1
else
  d13_case solve; [ "$RC" -eq 0 ]; a=$?; [ "$(grep -c '=đạt$' "$WORK/d13out")" -eq 4 ]; b=$?
  check "d13 facts: đúng ba NetworkPolicy của solve.sh -> bốn khoá đạt" $((a+b))
fi
d13_case ddeg; grep -q '^NETPOL=đạt$' "$WORK/d13out"; check "d13 facts: đường khác, default-deny với policyTypes Ingress và Egress -> NETPOL đạt" $?
d13_case dnsnoto
grep -q '^NETPOL=front-egress: DNS chưa giới hạn tới kube-system (rule cổng 53 không có to: mở DNS tới mọi đích)$' "$WORK/d13out"
check "d13 facts: rule DNS không có to (mở DNS tới mọi đích) -> NETPOL đỏ 'chưa giới hạn', khác 'thiếu DNS'" $?
d13_case dnsany
grep -q '^NETPOL=front-egress: DNS mở ra mọi đích' "$WORK/d13out"
check "d13 facts: rule DNS đúng tới kube-system cộng rule cổng 53 không có to -> NETPOL đỏ 'DNS mở ra mọi đích'" $?
d13_case affnotin
grep -q '^NETPOL=api-from-front: namespaceSelector phải chọn đúng ckad-front' "$WORK/d13out"
check "d13 facts: api-from-front với namespaceSelector NotIn [kube-system] -> NETPOL đỏ 'phải chọn đúng ckad-front'" $?
d13_case egnotin
grep -q '^NETPOL=front-egress: namespaceSelector tới api phải chọn đúng ckad-back' "$WORK/d13out"
check "d13 facts: front-egress tới api với namespaceSelector NotIn [kube-system] -> NETPOL đỏ 'phải chọn đúng ckad-back'" $?
d13_case dnsnotin
grep -q '^NETPOL=front-egress: namespaceSelector của rule DNS phải chọn đúng kube-system' "$WORK/d13out"
check "d13 facts: rule DNS với namespaceSelector NotIn [ckad-back] -> NETPOL đỏ 'phải chọn đúng kube-system'" $?
d13_case affnoports
grep -q '^NETPOL=api-from-front: rule từ front cần khai ports có TCP 8080' "$WORK/d13out"
check "d13 facts: api-from-front không khai ports (mọi cổng) -> NETPOL đỏ, đòi cổng 8080 như rule tới api" $?
d13_case egexpr; grep -q '^NETPOL=đạt$' "$WORK/d13out"; check "d13 facts: đường khác, rule tới api viết bằng matchExpressions -> NETPOL đạt" $?
d13_case egmerged; grep -q '^NETPOL=đạt$' "$WORK/d13out"; check "d13 facts: đường khác, rule DNS và rule api gộp một egress entry -> NETPOL đạt" $?
! printf '%s' "$D13ALL" | grep -q 'corp9'; check "d13 facts: không lời nào in cluster domain hay FQDN verify suy ra" $?
[ "$(printf '%s' "$D13ALL" | grep -c '^API_FQDN=API_FQDN=')" -eq 2 ]; check "d13 facts: ca không rò rỉ thật sự đi vào nhánh đỏ của API_FQDN (hai ca)" $?

# ---- CKAD d14: 15 câu ngắn trong ckad-speed, context speed, EXPLAIN_TYPE; lời đỏ không lộ token hay kiểu của explain ----
# kubectl giả bằng Python đọc $D14FIX/state.json: `-n ckad-speed get <nhiều loại> -o json` trả mọi object của namespace,
# `get ns ckad-speed`, `config view -o json` (kubeconfig giả), `explain …` (kiểu cố tình lạ intX7), `auth can-i <verb> pods`,
# `exec s08 -- printenv MODE LEVEL`. sudo giả in token (cố tình lạ) và context ban đầu setup.sh ghi. Mọi lệnh ghi vào
# $D14FIX/log. Grep toàn bộ output bắt được nếu token, base64 của nó hay kiểu của explain bị in ra.
D14="$LABS/ckad/sessions/d14/files"
D14TOK="TokQ9zz8Ww7Vv6Uu5Tt4"
mkdir -p "$WORK/d14bin"
cat >"$WORK/d14bin/kubectl" <<'PYK'
#!/usr/bin/env python3
import json, os, sys
F = os.environ["D14FIX"]; st = json.load(open(f"{F}/state.json"))
a = [x for x in sys.argv[1:] if not x.startswith("--request-timeout")]
open(f"{F}/log", "a").write(" ".join(a) + "\n")
ns = "-"
if "-n" in a: i = a.index("-n"); ns = a[i + 1]; del a[i:i + 2]
v = a[0]
if v == "config" and a[1:3] == ["view", "-o"]: print(json.dumps(st["config"])); sys.exit(0)
if v == "explain":
    if "explain" not in st: sys.stderr.write("error: couldn't find resource\n"); sys.exit(1)
    sys.stdout.write(st["explain"]); sys.exit(0)
if v == "get" and a[1] == "ns":
    if st.get("ns") is None: sys.stderr.write('Error from server (NotFound): namespaces "ckad-speed" not found\n'); sys.exit(1)
    print(json.dumps(st["ns"])); sys.exit(0)
if v == "get" and ns == "ckad-speed" and "," in a[1]:
    if st.get("items") is None: sys.exit(1)
    print(json.dumps({"kind": "List", "items": st["items"]})); sys.exit(0)
if v == "auth" and a[1] == "can-i":
    ok = st["cani"].get(a[2], False)
    print("yes" if ok else "no"); sys.exit(0 if ok else 1)
if v == "exec" and a[1] == "s08":
    env = st.get("printenv")
    if env is None: sys.exit(1)
    print("\n".join(env)); sys.exit(0)
sys.exit(97)
PYK
printf '#!/bin/bash\ncase "$*" in\n  "-n cat /root/.lab/ckad-d14/token") echo "$D14TOK" ;;\n  "-n cat /root/.lab/ckad-d14/context") [ -f "$D14FIX/ctxrec" ] && cat "$D14FIX/ctxrec" || exit 1 ;;\n  *) exit 1 ;;\nesac\n' >"$WORK/d14bin/sudo"
chmod +x "$WORK/d14bin/kubectl" "$WORK/d14bin/sudo"
cat >"$WORK/d14gen.py" <<'PYG'
# d14gen.py <thư mục> <ca> <token>: dựng state.json của trạng thái giải xong rồi làm hỏng theo ca.
import base64, json, os, sys
d, case, tok = sys.argv[1], sys.argv[2], sys.argv[3]
B = lambda s: base64.b64encode(s.encode()).decode()
NS = "ckad-speed"
R = {"requests": {"cpu": "10m", "memory": "16Mi"}, "limits": {"cpu": "50m", "memory": "32Mi"}}
BUSY, AGN = "busybox:1.37", "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
RDY = [{"type": "Ready", "status": "True"}]
def meta(name, **kw): return {"name": name, "namespace": NS, **kw}
def pod(name, labels, ctr, ip=None, phase="Running", **spec):
    st = {"phase": phase, "conditions": RDY if phase == "Running" else [{"type": "Ready", "status": "False"}]}
    if ip: st["podIP"] = ip
    return {"kind": "Pod", "metadata": meta(name, labels=labels), "spec": {"containers": [ctr], **spec}, "status": st}
def ctr(name, image, cmd, **kw): return {"name": name, "image": image, "command": cmd, "resources": json.loads(json.dumps(R)), **kw}
envx = [{"name": "MODE", "value": "exam"}]
s01 = pod("s01", {"run": "s01", "tier": "tools", "checked": "yes"}, ctr("s01", BUSY, ["sleep", "3600"]))
s01["metadata"]["annotations"] = {"owner": "exam"}
s02 = {"kind": "Deployment", "metadata": meta("s02", generation=3, annotations={"deployment.kubernetes.io/revision": "3"}, labels={"app": "s02"}),
       "spec": {"replicas": 2, "selector": {"matchLabels": {"app": "s02"}}, "template": {"metadata": {"labels": {"app": "s02"}},
                "spec": {"containers": [ctr("agnhost", AGN, ["/agnhost", "serve-hostname"], env=envx)]}}},
       "status": {"observedGeneration": 3, "replicas": 2, "updatedReplicas": 2, "readyReplicas": 2, "availableReplicas": 2}}
p2 = [pod(f"s02-7d-{x}", {"app": "s02", "pod-template-hash": "7d"}, ctr("agnhost", AGN, ["/agnhost", "serve-hostname"], env=envx), ip)
      for x, ip in (("a1", "10.0.1.11"), ("b2", "10.0.2.12"))]
svc = {"kind": "Service", "metadata": meta("s02"), "spec": {"selector": {"app": "s02"}, "ports": [{"port": 80, "targetPort": 9376, "protocol": "TCP"}]}}
eps = {"kind": "EndpointSlice", "metadata": meta("s02-xk2", labels={"kubernetes.io/service-name": "s02"}),
       "endpoints": [{"addresses": ["10.0.1.11"], "conditions": {"ready": True}}, {"addresses": ["10.0.2.12"], "conditions": {"ready": True}}],
       "ports": [{"port": 9376, "protocol": "TCP"}]}
cm = {"kind": "ConfigMap", "metadata": meta("s04"), "data": {"MODE": "fast", "LEVEL": "3"}}
root = {"kind": "ConfigMap", "metadata": meta("kube-root-ca.crt"), "data": {"ca.crt": "x"}}
sec = {"kind": "Secret", "metadata": meta("s05"), "type": "Opaque", "data": {"token": B(tok)}}
job = {"kind": "Job", "metadata": meta("s06"), "spec": {"completions": 3, "parallelism": 3, "template": {"spec": {"restartPolicy": "Never",
       "containers": [ctr("s06", BUSY, ["echo", "done"])]}}},
       "status": {"succeeded": 3, "conditions": [{"type": "Complete", "status": "True"}]}}
p6 = [pod(f"s06-{x}", {"job-name": "s06"}, ctr("s06", BUSY, ["echo", "done"]), phase="Succeeded") for x in ("q1", "q2", "q3")]
cj = {"kind": "CronJob", "metadata": meta("s07"), "spec": {"schedule": "*/30 * * * *", "suspend": True, "jobTemplate": {"spec": {"template": {"spec": {
      "restartPolicy": "OnFailure", "containers": [{"name": "s07", "image": BUSY, "command": ["date"]}]}}}}}}
s08 = pod("s08", {"run": "s08"}, ctr("s08", BUSY, ["sleep", "3600"], envFrom=[{"configMapRef": {"name": "s04"}}]))
sa = {"kind": "ServiceAccount", "metadata": meta("s09")}
dsa = {"kind": "ServiceAccount", "metadata": meta("default")}
s09 = pod("s09", {"run": "s09"}, ctr("s09", BUSY, ["sleep", "3600"]), serviceAccountName="s09")
quota = {"kind": "ResourceQuota", "metadata": meta("s10"), "spec": {"hard": {"pods": "10", "requests.cpu": "1"}}}
role = {"kind": "Role", "metadata": meta("s11"), "rules": [{"apiGroups": [""], "resources": ["pods"], "verbs": ["get", "list"]}]}
rb = {"kind": "RoleBinding", "metadata": meta("s11"), "roleRef": {"apiGroup": "rbac.authorization.k8s.io", "kind": "Role", "name": "s11"},
      "subjects": [{"kind": "ServiceAccount", "name": "s09", "namespace": NS}]}
items = [s01, s02, *p2, svc, eps, cm, root, sec, job, *p6, cj, s08, sa, dsa, s09, quota, role, rb]
cfg = {"current-context": "adm9@clus9", "clusters": [{"name": "clus9", "cluster": {}}], "users": [{"name": "adm9", "user": {}}],
       "contexts": [{"name": "adm9@clus9", "context": {"cluster": "clus9", "user": "adm9"}},
                    {"name": "speed", "context": {"cluster": "clus9", "user": "adm9", "namespace": NS}}]}
st = {"ns": {"metadata": {"name": NS, "labels": {"ckad.devprep.io/d14-setup": "1"}}}, "items": items, "config": cfg,
      "explain": "KIND:       Pod\nVERSION:    v1\n\nFIELD: runAsUser <intX7>\n\n\nDESCRIPTION:\n    The UID to run the entrypoint of the container process.\n",
      "cani": {"get": True, "list": True}, "printenv": ["fast", "3"]}
ctxrec = "adm9@clus9\n\n"
by = lambda kind, name: next(o for o in items if o["kind"] == kind and o["metadata"]["name"] == name)
if case == "empty":     # đầu vào: namespace trống (chỉ kube-root-ca.crt, SA default), chưa có context speed
    st["items"] = [root, dsa]; st["config"]["contexts"].pop(); st["cani"] = {}; st["printenv"] = None
if case == "nons":      # chưa có namespace ckad-speed
    st["ns"] = None; st["items"] = None; st["cani"] = {}; st["printenv"] = None; st["config"]["contexts"].pop()
if case == "ctxspeed":  # use-context speed rồi quên đổi lại
    cfg["current-context"] = "speed"
if case == "ctxns":     # đổi namespace của context ban đầu (set-context --current --namespace=ckad-speed)
    cfg["contexts"][0]["context"]["namespace"] = NS
if case == "ctxclus":   # context speed trỏ cluster khác
    cfg["contexts"][1]["context"]["cluster"] = "other"
if case == "norec":     # không đọc được context ban đầu (chưa chạy begin)
    ctxrec = None
if case == "badtok":    # Secret s05 sai token
    sec["data"]["token"] = B("sai-token-123")
if case == "dbltok":    # token mã base64 hai lần
    sec["data"]["token"] = B(B(tok))
if case == "par":       # s06 chỉ completions 3, thiếu parallelism (mặc định 1)
    job["spec"]["parallelism"] = 1
if case == "nores":     # Pod s08 không khai resources
    del s08["spec"]["containers"][0]["resources"]
if case == "tport":     # Service s02 targetPort mặc định bằng port (80)
    svc["spec"]["ports"][0]["targetPort"] = 80; eps["ports"] = [{"port": 80, "protocol": "TCP"}]
if case == "rolestar":  # Role s11 cho mọi verb
    role["rules"][0]["verbs"] = ["*"]; st["cani"]["delete"] = True
if case == "noenv":     # s13 chưa làm: Deployment s02 chưa có env MODE=exam
    for o in (s02["spec"]["template"]["spec"]["containers"][0], *[p["spec"]["containers"][0] for p in p2]): o.pop("env")
if case == "cmyaml":    # đường khác: ConfigMap s04 viết bằng YAML và apply (có last-applied-configuration)
    cm["metadata"]["annotations"] = {"kubectl.kubernetes.io/last-applied-configuration": '{"apiVersion":"v1","data":{"LEVEL":"3","MODE":"fast"}}'}
if case == "solve":     # Pod s01, s08, s09 và Job s06 lấy spec đúng từ heredoc của solve.sh (đổi sang JSON ở $D14Y)
    for o in json.load(open(os.environ["D14Y"])):
        t = by(o["kind"], o["metadata"]["name"])
        t["spec"] = o["spec"]; t["metadata"]["labels"] = {**t["metadata"].get("labels", {}), **(o["metadata"].get("labels") or {})}
        if o["kind"] == "Job":
            for p in p6: p["spec"] = json.loads(json.dumps(o["spec"]["template"]["spec"]))
json.dump(st, open(f"{d}/state.json", "w"))
if ctxrec is not None: open(f"{d}/ctxrec", "w").write(ctxrec)
PYG
ckad_facts "$D14/facts.sh" >"$WORK/d14facts.sh" 2>/dev/null || : >"$WORK/d14facts.sh"
# Heredoc YAML của solve.sh (Pod s01, s08, s09 và Job s06) đổi sang JSON bằng python3 có PyYAML (D10PY), cho ca "solve".
D14Y="$WORK/d14-solve.json"; : >"$D14Y"
[ -n "$D10PY" ] && [ -f "$D14/solve.sh" ] && awk "/<<'EOF'\$/{on=1; next} /^EOF\$/{on=0; print \"---\"} on" "$D14/solve.sh" |
  PYTHONPATH="$D10PP" "$D10PY" -c 'import json, sys, yaml; print(json.dumps([d for d in yaml.safe_load_all(sys.stdin) if d and d.get("kind") in ("Pod", "Job")]))' >"$D14Y" 2>/dev/null
d14_case() { # d14_case <ca> [nội dung answers.env] : dựng cluster giả và HOME với answers.env, chạy facts.sh
  H="$WORK/d14home-$1"; F="$WORK/d14fix-$1"; mkdir -p "$H/drills/d14" "$F"
  if [ "${2-x}" != "-" ]; then printf '%s\n' "${2-EXPLAIN_TYPE=intX7}" >"$H/drills/d14/answers.env"; fi
  D14Y="$D14Y" python3 "$WORK/d14gen.py" "$F" "$1" "$D14TOK"
  RC=0; HOME="$H" D14FIX="$F" D14TOK="$D14TOK" PATH="$WORK/d14bin:$PATH" bash "$WORK/d14facts.sh" >"$WORK/d14out" 2>"$WORK/d14err" || RC=$?
  D14ALL="$D14ALL$(cat "$WORK/d14out")
"
}
D14KEYS="SPEED_A SPEED_B SPEED_C CONTEXT EXPLAIN RES"
d14_red_all() { local k n=0; for k in $D14KEYS; do grep -q "^$k=" "$WORK/d14out" && ! grep -q "^$k=đạt$" "$WORK/d14out" && n=$((n+1)); done; [ "$n" -eq 6 ]; }
D14ALL=""
[ -f "$D14/facts.sh" ]; check "d14: có files/facts.sh" $?
d14_case ok
[ "$RC" -eq 0 ]; a=$?; [ "$(grep -c '=đạt$' "$WORK/d14out")" -eq 6 ]; b=$?
check "d14 facts: trạng thái giải xong -> sáu khoá đạt" $((a+b))
d14_case empty -; d14_red_all; a=$?
grep -q '^SPEED_A=s01: chưa có Pod s01' "$WORK/d14out"; b=$?; grep -q '^EXPLAIN=chưa có ~/drills/d14/answers.env' "$WORK/d14out"; c=$?
grep -q '^CONTEXT=chưa có context speed' "$WORK/d14out"; d=$?; grep -q '^RES=chưa có Pod nào trong ckad-speed' "$WORK/d14out"; e=$?
check "d14 facts: đầu vào (namespace trống, chưa context, chưa answers.env) -> cả sáu khoá đỏ, có lý do" $((a+b+c+d+e))
d14_case nons -; d14_red_all; a=$?; grep -q '^SPEED_A=chưa có namespace ckad-speed' "$WORK/d14out"; b=$?
check "d14 facts: chưa có namespace ckad-speed -> cả sáu khoá đỏ, nói rõ namespace" $((a+b))
d14_case ctxspeed
grep -q '^CONTEXT=current-context là speed: kubectl config use-context adm9@clus9' "$WORK/d14out"; a=$?
[ "$(grep -c '=đạt$' "$WORK/d14out")" -eq 5 ]; b=$?
check "d14 facts: current-context là speed (Review Focus 5) -> CONTEXT đỏ, gợi ý use-context về context ban đầu" $((a+b))
d14_case ctxns
grep -q '^CONTEXT=namespace bị đổi: kubectl config set-context --current --namespace=default (context adm9@clus9 đang ckad-speed)' "$WORK/d14out"
check "d14 facts: đổi namespace của context ban đầu -> CONTEXT đỏ, gợi ý đặt lại namespace cũ" $?
d14_case ctxclus
grep -q '^CONTEXT=context speed: cluster' "$WORK/d14out"; check "d14 facts: context speed trỏ cluster khác -> CONTEXT đỏ" $?
d14_case norec
grep -q '^CONTEXT=không đọc được context ban đầu' "$WORK/d14out"; check "d14 facts: không có bản ghi context ban đầu -> CONTEXT đỏ, không đoán" $?
d14_case noexp "X=1"
grep -q '^EXPLAIN=answers.env chưa có EXPLAIN_TYPE$' "$WORK/d14out"; check "d14 facts: answers.env thiếu EXPLAIN_TYPE -> EXPLAIN đỏ" $?
d14_case badexp "EXPLAIN_TYPE=int64"
grep -q '^EXPLAIN=EXPLAIN_TYPE=int64 chưa khớp' "$WORK/d14out"; check "d14 facts: EXPLAIN_TYPE sai -> đỏ, chỉ nhắc lại giá trị người học" $?
d14_case badexp2 "EXPLAIN_TYPE=<intX7>"
grep -q '^EXPLAIN=đạt$' "$WORK/d14out"; check "d14 facts: EXPLAIN_TYPE ghi kèm <> như explain in -> đạt" $?
d14_case badtok
grep -q '^SPEED_A=s05: token chưa khớp giá trị trong ~/ckad/d14/README.txt' "$WORK/d14out"; check "d14 facts: Secret s05 sai token -> SPEED_A đỏ" $?
d14_case dbltok
grep -q '^SPEED_A=s05: token bị mã base64 hai lần' "$WORK/d14out"; check "d14 facts: token mã base64 hai lần -> đỏ có gợi ý" $?
d14_case par
grep -q '^SPEED_B=s06: Job s06 cần completions 3 và parallelism 3' "$WORK/d14out"; check "d14 facts: s06 thiếu parallelism -> SPEED_B đỏ" $?
d14_case nores
grep -q '^RES=Pod s08 chưa có requests 10m/16Mi, limits 50m/32Mi' "$WORK/d14out"; check "d14 facts: Pod s08 không khai resources -> RES đỏ" $?
d14_case tport
grep -q '^SPEED_A=s03: Service s02: targetPort 80 không tới cổng' "$WORK/d14out"; check "d14 facts: Service s02 targetPort = port -> SPEED_A đỏ" $?
d14_case rolestar
grep -q '^SPEED_C=s11: Role s11 cần đúng get, list trên pods' "$WORK/d14out"; check "d14 facts: Role s11 verbs * -> SPEED_C đỏ" $?
d14_case noenv
grep -q '^SPEED_C=s13: Deployment s02 chưa có env MODE=exam' "$WORK/d14out"; check "d14 facts: chưa set env MODE=exam -> SPEED_C đỏ" $?
d14_case cmyaml; grep -q '^SPEED_A=đạt$' "$WORK/d14out"; check "d14 facts: đường khác, ConfigMap s04 viết bằng YAML -> SPEED_A đạt" $?
if [ -z "$D10PY" ]; then
  check "d14 facts: bỏ qua ca heredoc của solve.sh (không có python3 nào có PyYAML trên máy chạy test)" 0
elif [ "$(python3 -c 'import json, sys; print(len(json.load(open(sys.argv[1]))))' "$D14Y" 2>/dev/null)" != 4 ]; then
  check "d14 facts: không trích được đúng bốn object (Pod s01, s08, s09, Job s06) từ heredoc của solve.sh (xem $D14Y)" 1
else
  d14_case solve; [ "$(grep -c '=đạt$' "$WORK/d14out")" -eq 6 ]; check "d14 facts: Pod s01, s08, s09 và Job s06 theo heredoc của solve.sh -> sáu khoá đạt" $?
fi
! printf '%s' "$D14ALL" | grep -q -e "$D14TOK" -e "$(printf '%s' "$D14TOK" | base64)" -e 'intX7'
check "d14 facts: không lời nào in token, base64 của token hay kiểu của kubectl explain" $?
[ "$(printf '%s' "$D14ALL" | grep -c '^EXPLAIN=EXPLAIN_TYPE=')" -ge 1 ] && [ "$(printf '%s' "$D14ALL" | grep -c '^SPEED_A=s05: token')" -eq 2 ]
check "d14 facts: ca rò rỉ thật sự đi vào nhánh đỏ của EXPLAIN_TYPE và token" $?

# ---- CKAD d15: sáu lỗi của breaks/ không in gì; verify không nhận "sửa bằng xoá"; lời đỏ không lộ loại lỗi ----
# A. Mỗi breaks/inc-*/run.sh chạy trên Mac với hàm vm giả (chạy thân script bằng bash, kubectl giả in đúng kiểu output thật:
# `namespace/… created`, `deployment.apps/web image updated`, `… patched`, `successfully rolled out`), rồi kiểm: không in gì ra
# stdout, đúng lệnh gây lỗi trong đúng namespace, app nền dựng bằng create_keep từ common/app.yaml đã thay @NS@. INC_NS sai
# dạng: một dòng `lab: …` ra stderr, mã 1, không gọi kubectl.
INCB="$LABS/ckad/breaks"
mkdir -p "$WORK/incbin"
cat >"$WORK/incbin/kubectl" <<'KB'
#!/bin/bash
a=(); for x in "$@"; do case "$x" in --request-timeout*) ;; *) a+=("$x") ;; esac; done
echo "${a[*]}" >>"$INCFIX/log"
case "${a[*]}" in
  "get --raw /readyz") echo ok ;;
  get\ ns\ *) echo Active ;;
  create\ --save-config\ -f\ *) cp "${a[3]}" "$INCFIX/app.yaml"; echo "namespace/x created"; echo "deployment.apps/web created" ;;
  *rollout\ status*) echo 'deployment "web" successfully rolled out' ;;
  *set\ image*) echo "deployment.apps/web image updated" ;;
  *set\ env*) echo "deployment.apps/web env updated" ;;
  *patch\ resourcequota*) echo "resourcequota/baseline patched" ;;
  *patch*) echo "object patched" ;;
  *get\ resourcequota\ baseline*) echo 2 ;;
  *) echo "kubectl giả: không biết lệnh ${a[*]}" >&2; exit 97 ;;
esac
KB
chmod +x "$WORK/incbin/kubectl"
inc_run() { # inc_run <lỗi> [INC_NS]: chạy run.sh như lab_break (subshell, set -e), vm giả; RC, $WORK/incout, $WORK/incerr
  INCFIX="$WORK/incfix-$1-${2-none}"; rm -rf "$INCFIX"; mkdir -p "$INCFIX"; : >"$INCFIX/log"
  RC=0
  (
    export INCFIX PATH="$WORK/incbin:$PATH"
    [ -n "${2-}" ] && export INC_NS="$2" || unset INC_NS
    vm() { shift; bash -c "$*"; }
    LAB_CP=cka-cp; SESSION_DIR="$INCB/$1"; set -e; . "$INCB/$1/run.sh"
  ) </dev/null >"$WORK/incout" 2>"$WORK/incerr" || RC=$?
}
INC_FAULT_image='set image deploy/web web=registry.k8s.io/e2e-test-images/agnhost:'
INC_FAULT_probe='patch deploy web --type=json'
INC_FAULT_selector='patch svc web'
INC_FAULT_secret='patch deploy web --type=json'
INC_FAULT_quota='set env deploy/web'
INC_FAULT_netpol='patch networkpolicy baseline --type=json'
[ -f "$INCB/common/app.yaml" ]; check "d15 breaks: có common/app.yaml (app nền dùng chung)" $?
for b in image probe selector secret quota netpol; do
  [ -f "$INCB/inc-$b/run.sh" ]; a=$?
  inc_run "inc-$b" ckad-inc-4
  [ "$RC" -eq 0 ]; r=$?; [ ! -s "$WORK/incout" ]; o=$?
  eval "want=\$INC_FAULT_$b"
  grep -q -- "^-n ckad-inc-4 $want" "$INCFIX/log"; f=$?
  grep -q '^  name: ckad-inc-4$' "$INCFIX/app.yaml" 2>/dev/null && ! grep -q '@NS@\|@KEY@' "$INCFIX/app.yaml"; y=$?
  check "d15 break inc-$b: INC_NS=ckad-inc-4 -> mã 0, không in gì ra stdout, gây lỗi trong ckad-inc-4, app nền thay @NS@" $((a+r+o+f+y))
done
inc_run inc-quota ckad-inc-4
grep -n 'patch resourcequota baseline' "$INCFIX/log" | head -n1 | cut -d: -f1 >"$WORK/q1"
grep -n 'set env deploy/web' "$INCFIX/log" | head -n1 | cut -d: -f1 >"$WORK/q2"
[ -s "$WORK/q1" ] && [ "$(cat "$WORK/q1")" -lt "$(cat "$WORK/q2")" ] && grep -q '"pods":"2"' "$INCFIX/log"
check "d15 break inc-quota: hạ quota baseline về pods 2 trước khi đổi env (rollout sau mới bị chặn)" $?
inc_run inc-image
[ "$RC" -eq 0 ] && [ ! -s "$WORK/incout" ] && grep -q '^-n ckad-inc-drill set image' "$INCFIX/log"
check "d15 break: thiếu INC_NS -> dùng ckad-inc-drill" $?
for bad in shop "ckad-inc-" "ckad-inc-a;b" "ckad-inc-A"; do
  inc_run inc-netpol "$bad"
  [ "$RC" -eq 1 ]; a=$?; [ ! -s "$WORK/incout" ]; b=$?; [ "$(wc -l <"$WORK/incerr" | tr -d ' ')" = 1 ] && grep -q '^lab: ' "$WORK/incerr"; c=$?
  [ ! -s "$INCFIX/log" ]; d=$?
  check "d15 break: INC_NS='$bad' -> mã 1, một dòng lab: ra stderr, không gọi kubectl" $((a+b+c+d))
done
# Tên object không lộ lỗi: quota và NetworkPolicy đều tên baseline, có sẵn ở mọi namespace (app.yaml), lỗi chỉ đổi nội dung.
grep -q '^kind: ResourceQuota$' "$INCB/common/app.yaml" && grep -q '^kind: NetworkPolicy$' "$INCB/common/app.yaml" &&
  [ "$(grep -c '^  name: baseline$' "$INCB/common/app.yaml")" -eq 2 ]
check "d15 breaks: app nền có sẵn ResourceQuota và NetworkPolicy tên trung tính baseline" $?

# B. facts.sh của verify d15 với kubectl giả (Python) đọc $D15FIX/state.json theo namespace: `-n <ns> get <nhiều loại>` trả
# List, `exec <Pod web> -- printenv API_KEY`, `create -f -` (Pod thử, lỗi theo bảng create_err), `exec <Pod thử> -- curl`
# theo bảng beh; sudo giả in ánh xạ và giá trị gốc của API_KEY (cố tình lạ). Ánh xạ của ca thử cố định (MAP15); mỗi ca làm
# hỏng hay "sửa sai" một namespace. Grep toàn bộ output: giá trị gốc API_KEY không bao giờ in ra, và lời đỏ của dòng nào
# cũng không nhắc loại lỗi đúng của namespace đó.
D15="$LABS/ckad/sessions/d15/files"
D15KEY="ApiKeyQ7zz9Xx8"
mkdir -p "$WORK/d15bin"
cat >"$WORK/d15bin/kubectl" <<'PYK'
#!/usr/bin/env python3
import json, os, sys
F = os.environ["D15FIX"]; st = json.load(open(f"{F}/state.json"))
a = [x for x in sys.argv[1:] if not x.startswith("--request-timeout")]
open(f"{F}/log", "a").write(" ".join(a) + "\n")
ns = "-"
if "-n" in a: i = a.index("-n"); ns = a[i + 1]; del a[i:i + 2]
def nxt(key, seq):
    cf = f"{F}/cnt-{key}"
    n = int(open(cf).read()) if os.path.exists(cf) else 0
    open(cf, "w").write(str(n + 1))
    return seq[min(n, len(seq) - 1)]
v = a[0]
S = st["ns"].get(ns, {})
if v == "get" and a[1] == "pod" and "-A" in a:
    made = [l.split() for l in open(f"{F}/created")] if os.path.exists(f"{F}/created") else []
    print(json.dumps({"items": [{"metadata": {"namespace": n, "name": m}, "status": {"conditions": [{"type": "Ready", "status": "True"}]}} for n, m in made]})); sys.exit(0)
if v == "get" and "," in a[1]:
    if ns not in st["ns"]: print(json.dumps({"kind": "List", "items": []})); sys.exit(0)
    print(json.dumps({"kind": "List", "items": S["items"]})); sys.exit(0)
if v == "exec":
    cmd = a[a.index("--") + 1:]
    if cmd[0] == "printenv":
        val = S.get("printenv")
        if val is None: sys.exit(1)
        print(val); sys.exit(0)
    if cmd[0] == "curl":
        rc, out, *err = nxt(f"curl-{ns}", S.get("beh", [[0, "web-a1"]]))
        sys.stdout.write(out); sys.stderr.write("".join(err)); sys.exit(rc)
    sys.exit(98)
if v == "create":
    o = json.loads(sys.stdin.read()); pns = o["metadata"]["namespace"]
    err = nxt(f"create-{pns}", st["ns"].get(pns, {}).get("create_err", [""]))
    if err: sys.stderr.write(err + "\n"); sys.exit(1)
    open(f"{F}/created", "a").write(f"{pns} {o['metadata']['name']}\n")
    print(f"pod/{o['metadata']['name']} created"); sys.exit(0)
if v == "delete": sys.exit(0)
sys.exit(97)
PYK
printf '#!/bin/bash\ncase "$*" in\n  "-n cat /root/.lab/ckad-d15/map") [ -f "$D15FIX/map" ] && cat "$D15FIX/map" || exit 1 ;;\n  "-n cat /root/.lab/ckad-d15/api-key") echo "$D15KEY" ;;\n  *) exit 1 ;;\nesac\n' >"$WORK/d15bin/sudo"
chmod +x "$WORK/d15bin/kubectl" "$WORK/d15bin/sudo"
cat >"$WORK/d15gen.py" <<'PYG'
# d15gen.py <thư mục> <ca> <key>: dựng state.json (sáu namespace) theo ca. Ánh xạ cố định MAP15.
import json, sys
d, case, KEY = sys.argv[1], sys.argv[2], sys.argv[3]
AGN = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
MAP15 = {"ckad-inc-1": "quota", "ckad-inc-2": "netpol", "ckad-inc-3": "image", "ckad-inc-4": "selector", "ckad-inc-5": "secret", "ckad-inc-6": "probe"}
def ctr(image=AGN, port=8080, key="api-key", probe=True, env=True):
    c = {"name": "web", "image": image, "args": ["serve-hostname", "--port", "8080"], "ports": [{"containerPort": 8080}]}
    if env: c["env"] = [{"name": "API_KEY", "valueFrom": {"secretKeyRef": {"name": "web-cred", "key": key}}}]
    if probe: c["readinessProbe"] = {"httpGet": {"path": "/", "port": port}, "periodSeconds": 5}
    return c
def pod(ns, name, ip, ready=True, waiting=None):
    st = {"podIP": ip, "phase": "Running" if waiting is None else "Pending",
          "conditions": [{"type": "Ready", "status": "True" if ready else "False"}]}
    if waiting: st["containerStatuses"] = [{"name": "web", "ready": False, "state": {"waiting": {"reason": waiting}}}]
    return {"kind": "Pod", "metadata": {"name": name, "namespace": ns, "labels": {"app": "web"}}, "status": st}
def app(ns, fault=None):
    c = ctr()
    gen, status = 2, {"observedGeneration": 2, "replicas": 2, "updatedReplicas": 2, "readyReplicas": 2, "availableReplicas": 2}
    pods = [pod(ns, "web-a1", "10.1.0.5"), pod(ns, "web-b2", "10.1.0.6")]
    sel = {"app": "web"}; eps = ["10.1.0.5", "10.1.0.6"]
    hard = "10"; beh = [[0, "web-a1"]]; printenv = KEY
    stuck = {"observedGeneration": 3, "replicas": 3, "updatedReplicas": 1, "readyReplicas": 2, "availableReplicas": 2, "unavailableReplicas": 1}
    if fault == "image":
        c = ctr(image="registry.k8s.io/e2e-test-images/agnhost:2.67.9"); gen, status = 3, stuck
        pods.append(pod(ns, "web-n3", "10.1.0.7", ready=False, waiting="ImagePullBackOff"))
    if fault == "probe":
        c = ctr(port=8081); gen, status = 3, stuck; pods.append(pod(ns, "web-n3", "10.1.0.7", ready=False))
    if fault == "secret":
        c = ctr(key="api_key"); gen, status = 3, stuck
        pods.append(pod(ns, "web-n3", "10.1.0.7", ready=False, waiting="CreateContainerConfigError"))
    if fault == "quota":
        hard = "2"; gen = 3
        status = {"observedGeneration": 3, "replicas": 2, "updatedReplicas": 0, "readyReplicas": 2, "availableReplicas": 2}
    if fault == "selector": sel = {"app": "wep"}; eps = []
    if fault == "netpol": beh = [[28, "", "curl: (28) Connection timed out after 3002 milliseconds"]]
    dep = {"kind": "Deployment", "metadata": {"name": "web", "namespace": ns, "generation": gen},
           "spec": {"replicas": 2, "selector": {"matchLabels": {"app": "web"}}, "template": {"metadata": {"labels": {"app": "web"}}, "spec": {"containers": [c]}}},
           "status": status}
    svc = {"kind": "Service", "metadata": {"name": "web", "namespace": ns}, "spec": {"selector": sel, "ports": [{"port": 80, "targetPort": 8080}]}}
    es = {"kind": "EndpointSlice", "metadata": {"name": "web-x", "namespace": ns, "labels": {"kubernetes.io/service-name": "web"}},
          "endpoints": [{"addresses": [ip], "conditions": {"ready": True}} for ip in eps], "ports": [{"port": 8080}]}
    q = {"kind": "ResourceQuota", "metadata": {"name": "baseline", "namespace": ns}, "spec": {"hard": {"pods": hard}}, "status": {"hard": {"pods": hard}}}
    return {"items": [dep, svc, es, q] + pods, "beh": beh, "printenv": printenv}
inv = {t: n for n, t in MAP15.items()}
def ns_of(t): return inv[t]
broken = case in ("input", "inputans")
st = {"ns": {ns: app(ns, t if broken else None) for ns, t in MAP15.items()}}
def dep_of(t): return st["ns"][ns_of(t)]["items"][0]
def ctr_of(t): return dep_of(t)["spec"]["template"]["spec"]["containers"][0]
def items_of(t): return st["ns"][ns_of(t)]["items"]
if case == "delquota": st["ns"][ns_of("quota")]["items"] = [o for o in items_of("quota") if o["kind"] != "ResourceQuota"]
if case == "undo":
    for o in items_of("quota"):
        if o["kind"] == "ResourceQuota": o["spec"]["hard"]["pods"] = o["status"]["hard"]["pods"] = "2"
if case == "quotanopods":
    for o in items_of("quota"):
        if o["kind"] == "ResourceQuota": o["spec"]["hard"] = {"cpu": "1"}; o["status"]["hard"] = {"cpu": "1"}
if case == "delprobe": del ctr_of("probe")["readinessProbe"]
if case == "probeexec": ctr_of("probe")["readinessProbe"] = {"exec": {"command": ["true"]}}
if case == "probetcp": ctr_of("probe")["readinessProbe"] = {"tcpSocket": {"port": 8080}}
if case == "delsecret":
    del ctr_of("secret")["env"]; st["ns"][ns_of("secret")]["printenv"] = None
if case == "literal":
    ctr_of("secret")["env"] = [{"name": "API_KEY", "value": KEY}]
if case == "newsecret": st["ns"][ns_of("secret")]["printenv"] = "somethingElse1"
if case == "imgother": ctr_of("image")["image"] = "registry.k8s.io/e2e-test-images/agnhost:2.66.0"
if case == "quotafull":
    for o in items_of("quota"):
        if o["kind"] == "ResourceQuota": o["spec"]["hard"]["pods"] = o["status"]["hard"]["pods"] = "3"
    st["ns"][ns_of("quota")]["create_err"] = ['Error from server (Forbidden): pods "d15-probe" is forbidden: exceeded quota: baseline, requested: pods=1, used: pods=3, limited: pods=3', ""]
if case == "scale1":
    dep_of("netpol")["spec"]["replicas"] = 1
if case == "nsgone": del st["ns"][ns_of("image")]
json.dump(st, open(f"{d}/state.json", "w"))
if case != "nomap": open(f"{d}/map", "w").write("".join(f"{n} {t}\n" for n, t in MAP15.items()))
PYG
ckad_facts "$D15/facts.sh" >"$WORK/d15facts.sh" 2>/dev/null || : >"$WORK/d15facts.sh"
D15OK="INC_1=quota
INC_2=netpol
INC_3=image
INC_4=selector
INC_5=secret
INC_6=probe"
d15_case() { # d15_case <ca> [nội dung answers.env, "-" = không có tệp] : dựng cluster giả và HOME, chạy facts.sh
  H="$WORK/d15home-$1"; F="$WORK/d15fix-$1"; rm -rf "$H" "$F"; mkdir -p "$H/drills/d15" "$F"
  if [ "${2-x}" != "-" ]; then printf '%s\n' "${2-$D15OK}" >"$H/drills/d15/answers.env"; fi
  python3 "$WORK/d15gen.py" "$F" "$1" "$D15KEY"
  RC=0; HOME="$H" D15FIX="$F" D15KEY="$D15KEY" PATH="$WORK/d15bin:$PATH" bash "$WORK/d15facts.sh" >"$WORK/d15out" 2>"$WORK/d15err" || RC=$?
  D15ALL="$D15ALL$(cat "$WORK/d15out")
"
}
d15_row() { sed -n "s/^$1=//p" "$WORK/d15out"; }
d15_ok_except() { # d15_ok_except <khoá đỏ…>: đúng các khoá đó đỏ, mọi khoá còn lại đạt
  local k n=0
  for k in INC_1 INC_2 INC_3 INC_4 INC_5 INC_6 ANS; do
    case " $* " in
      *" $k "*) [ -n "$(d15_row $k)" ] && [ "$(d15_row $k)" != "đạt" ] || n=$((n+1)) ;;
      *) [ "$(d15_row $k)" = "đạt" ] || n=$((n+1)) ;;
    esac
  done
  [ "$n" -eq 0 ]
}
d15_probe_gone() { # mọi Pod thử đã tạo đều bị xoá theo tên; trap của bash xoá theo nhãn ở cả sáu namespace sau cùng
  local c d
  c="$(grep -c '^create -f -' "$F/log")"; d="$(grep -c '^-n ckad-inc-[1-6] delete pod d15-probe-[0-9a-f]\{4\} --ignore-not-found --wait=true' "$F/log")"
  [ "$c" -ge 1 ] && [ "$d" -ge 1 ] && [ "$(tail -n 6 "$F/log" | grep -c '^-n ckad-inc-[1-6] delete pod -l ckad.devprep.io/d15-probe=1')" -eq 6 ]
}
D15ALL=""
[ -f "$D15/facts.sh" ]; check "d15: có files/facts.sh" $?
d15_case ok
[ "$RC" -eq 0 ]; a=$?; d15_ok_except; b=$?; d15_probe_gone; c=$?
[ "$(grep -c '^create -f -' "$F/log")" -eq 6 ]; d=$?
check "d15 facts: sáu namespace đã sửa, answers.env đúng -> bảy khoá đạt, sáu Pod thử tạo rồi xoá" $((a+b+c+d))
# Đầu vào (ngay sau begin): mọi dòng đỏ; không dòng nào nhắc một tên loại lỗi; bốn namespace rollout kẹt có lời đỏ y hệt nhau.
d15_case input -
d15_ok_except INC_1 INC_2 INC_3 INC_4 INC_5 INC_6 ANS; a=$?
! grep '^INC_' "$WORK/d15out" | grep -qi -e image -e probe -e selector -e secret -e quota -e netpol -e policy; b=$?
[ "$(for k in INC_1 INC_3 INC_5 INC_6; do d15_row $k; done | sort -u | wc -l | tr -d ' ')" -eq 1 ]; c=$?
d15_row INC_4 | grep -q 'endpoints rỗng'; d=$?; d15_row INC_1 | grep -q 'rollout'; e=$?
grep -q '^ANS=chưa có ~/drills/d15/answers.env' "$WORK/d15out"; f=$?
check "d15 facts: đầu vào -> bảy khoá đỏ, không lời nào nêu tên loại lỗi, bốn rollout kẹt cùng một lời (Review Focus 4)" $((a+b+c+d+e+f))
[ "$(grep -c '^create -f -' "$F/log")" -eq 1 ]; a=$?; d15_row INC_2 | grep -q 'hết giờ'; b=$?
check "d15 facts: đầu vào -> Pod thử chỉ ở namespace đã rollout xong và có endpoints; gọi qua Service hết giờ thì đỏ" $((a+b))
d15_case inputans
d15_ok_except INC_1 INC_2 INC_3 INC_4 INC_5 INC_6; a=$?
! grep '^INC_' "$WORK/d15out" | sed 's/INC_[1-6]=[a-z]*: loại lỗi ghi chưa khớp//' | grep -qi -e image -e probe -e selector -e secret -e quota -e netpol; b=$?
check "d15 facts: sự cố chưa sửa mà INC_N đã ghi đúng -> sáu dòng sự cố vẫn đỏ (đòi sửa), ANS đạt" $((a+b))
# Review Focus 3: "sửa" bằng cách xoá thứ đang chặn.
d15_case delquota; d15_ok_except INC_1; a=$?; d15_row INC_1 | grep -q '^chưa có ResourceQuota nào'; b=$?
check "d15 facts: xoá quota thay vì nâng -> INC_1 đỏ, nói xoá không phải sửa tận gốc" $((a+b))
d15_case undo; d15_ok_except INC_1; a=$?; d15_row INC_1 | grep -q 'hard.pods'; b=$?
check "d15 facts: rollout undo, quota vẫn pods 2 -> INC_1 đỏ (rollout sau lại kẹt)" $((a+b))
d15_case quotanopods; d15_ok_except INC_1; check "d15 facts: quota bỏ giới hạn pods -> INC_1 đỏ" $?
d15_case delprobe; d15_ok_except INC_6; a=$?; d15_row INC_6 | grep -q '^readinessProbe của web đã bị xoá'; b=$?
check "d15 facts: xoá readinessProbe thay vì sửa cổng -> INC_6 đỏ" $((a+b))
d15_case probeexec; d15_ok_except INC_6; check "d15 facts: readinessProbe exec true (không kiểm cổng app) -> INC_6 đỏ" $?
d15_case probetcp; d15_ok_except; check "d15 facts: đường khác, readinessProbe tcpSocket 8080 -> đạt" $?
d15_case delsecret; d15_ok_except INC_5; a=$?; d15_row INC_5 | grep -q 'API_KEY'; b=$?
check "d15 facts: xoá Secret rồi bỏ env API_KEY -> INC_5 đỏ" $((a+b))
d15_case literal; d15_ok_except INC_5; a=$?; d15_row INC_5 | grep -q 'secretKeyRef'; b=$?
check "d15 facts: API_KEY ghi thẳng giá trị thay vì đọc Secret -> INC_5 đỏ" $((a+b))
d15_case newsecret; d15_ok_except INC_5; a=$?; d15_row INC_5 | grep -q 'giá trị gốc'; b=$?
check "d15 facts: Secret tạo lại với giá trị khác -> INC_5 đỏ, không in giá trị gốc" $((a+b))
d15_case imgother; d15_ok_except INC_3; check "d15 facts: sửa image sang bản khác 2.67.0 -> INC_3 đỏ" $?
d15_case scale1; d15_ok_except INC_2; check "d15 facts: thu Deployment web về 1 replica -> đỏ" $?
d15_case quotafull; d15_ok_except; a=$?; [ "$(grep -c '^create -f -' "$F/log")" -eq 7 ]; b=$?
check "d15 facts: quota vừa đủ, Pod thử bị từ chối một lần (Pod cũ còn đếm) -> thử tạo lại, đạt" $((a+b))
d15_case nsgone; d15_ok_except INC_3; a=$?; d15_row INC_3 | grep -q 'begin'; b=$?
check "d15 facts: namespace bị xoá -> dòng đó đỏ, gợi ý begin" $((a+b))
# INC_N sai giá trị.
d15_case swap "INC_1=netpol
INC_2=quota
INC_3=image
INC_4=selector
INC_5=secret
INC_6=probe"
d15_ok_except INC_1 INC_2; a=$?
[ "$(d15_row INC_1)" = "INC_1=netpol: loại lỗi ghi chưa khớp" ] && [ "$(d15_row INC_2)" = "INC_2=quota: loại lỗi ghi chưa khớp" ]; b=$?
check "d15 facts: INC_1, INC_2 đổi chỗ -> hai dòng đỏ 'loại lỗi ghi chưa khớp', chỉ nhắc giá trị người học" $((a+b))
d15_case dup "INC_1=quota
INC_2=quota
INC_3=image
INC_4=selector
INC_5=secret
INC_6=probe"
d15_ok_except INC_2 ANS; a=$?; d15_row ANS | grep -q 'trùng'; b=$?
check "d15 facts: hai namespace ghi cùng một loại -> ANS đỏ (mỗi loại một namespace)" $((a+b))
d15_case badval "INC_1=quota
INC_2=netpol
INC_3=imagee
INC_4=selector
INC_5=secret
INC_6=probe"
d15_ok_except INC_3 ANS; a=$?; d15_row INC_3 | grep -q 'không phải một trong'; b=$?
check "d15 facts: INC_3 không thuộc sáu loại -> đỏ" $((a+b))
d15_case miss "INC_1=quota"
d15_ok_except INC_2 INC_3 INC_4 INC_5 INC_6 ANS; a=$?; d15_row INC_2 | grep -q '^answers.env chưa có INC_2$'; b=$?
check "d15 facts: answers.env thiếu INC_2…INC_6 -> các dòng đó và ANS đỏ" $((a+b))
d15_case upper "INC_1=Quota
INC_2= netpol
INC_3=\"image\"
INC_4=selector
INC_5=secret
INC_6=PROBE"
d15_ok_except; check "d15 facts: INC_N viết hoa, có khoảng trắng hay nháy -> vẫn đạt" $?
d15_case nomap
d15_ok_except INC_1 INC_2 INC_3 INC_4 INC_5 INC_6; a=$?; d15_row INC_1 | grep -q 'ánh xạ'; b=$?
check "d15 facts: không đọc được tệp ánh xạ của setup -> sáu dòng đỏ, không đoán" $((a+b))
! printf '%s' "$D15ALL" | grep -q -e "$D15KEY"
check "d15 facts: không lời nào in giá trị gốc của API_KEY" $?
[ "$(printf '%s' "$D15ALL" | grep -c 'loại lỗi ghi chưa khớp')" -ge 2 ] && [ "$(printf '%s' "$D15ALL" | grep -c 'giá trị gốc')" -ge 1 ]
check "d15 facts: ca rò rỉ thật sự đi vào nhánh đỏ (loại lỗi, giá trị gốc)" $?
# Ánh xạ của setup.sh: tệp root 0600 trong thư mục 700, không in ra; setup.sh gọi lab_break với INC_NS.
grep -q 'chmod 600 \$D/map' "$LABS/ckad/sessions/d15/setup.sh" 2>/dev/null && grep -q 'install -d -m 700 \$D' "$LABS/ckad/sessions/d15/setup.sh" &&
  grep -q 'INC_NS="\$ns" lab_break "inc-\$t"' "$LABS/ckad/sessions/d15/setup.sh"
check "d15 setup.sh: ánh xạ root 0600 trong thư mục 700, gây lỗi bằng INC_NS=… lab_break" $?

# ---- CKAD d02: vòng chờ theo time.monotonic(), không time.time() ----
! grep -n 'time\.time()' "$LABS/ckad/sessions/d02/files/facts.sh" >"$WORK/o" 2>&1; check "d02 facts.sh: vòng chờ không dùng time.time()" $?

# ---- CKAD d05: curl của facts.sh thử lại đúng một lần khi hết giờ ----
sed -n '/^def curl(/,/^$/p' "$LABS/ckad/sessions/d05/files/facts.sh" >"$WORK/curl-fn.py"
[ -s "$WORK/curl-fn.py" ]; check "d05 facts.sh: tách được hàm curl" $?
cat >"$WORK/curl-t.py" <<'PY'
import sys
calls = []
script = sys.argv[1]
def run(*a, timeout=30, stdin=None):
    calls.append(a)
    rc, o = script_rc.pop(0)
    return rc, o, ""
exec(open(sys.argv[2]).read())
cases = {"ok": [(0, "a")], "retry": [(28, ""), (0, "b")], "fail": [(28, ""), (28, ""), (0, "NOPE")]}
script_rc = list(cases[script])
r = curl("1.2.3.4", 8080, 1)
print(r, len(calls))
PY
for c in ok retry fail; do python3 "$WORK/curl-t.py" $c "$WORK/curl-fn.py" >"$WORK/o-$c" 2>&1 || true; done
has "$WORK/o-ok" "^\['a'\] 1$"; check "d05 curl: thành công ngay -> một lần gọi" $?
has "$WORK/o-retry" "^\['b'\] 2$"; check "d05 curl: hết giờ rồi được -> thử lại một lần, trả kết quả" $?
has "$WORK/o-fail" "^\[''\] 2$"; check "d05 curl: hết giờ hai lần -> đúng hai lần gọi, tính là lỗi" $?

# ---- CKAD d09 trên trang: drill CapEff lấy IP Pod hello bỏ Pod đang terminating, như solve.sh (không items[0]) ----
D09SEC="$(sed -n '/^    id: "d09",$/,/^    id: "d10",$/p' "$(dirname "$LABS")/webapp/js/data/practice/ckad/stage-04.js")"
[ -n "$D09SEC" ]; a=$?; ! printf '%s\n' "$D09SEC" | grep -q 'app=hello.*items\[0\]'; b=$?
[ "$(printf '%s\n' "$D09SEC" | grep -c '^IP=.*app=hello.*select(.metadata.deletionTimestamp | not)')" -ge 2 ]; c=$?
check "d09 trang: chọn Pod app=hello không dùng items[0], lời giải và drill đều lọc deletionTimestamp" $((a+b+c))

echo "---"
echo "$((CASES-FAILS))/$CASES ca đạt"
[ "$FAILS" -eq 0 ]
