#!/bin/bash
# Checkpoint (snapshot Multipass), restore, selftest. Nạp sau session.sh.
#
# Thử trên VM thật (Multipass 1.16.3, macOS), qua `mp`:
#   stop VM; snapshot VM --name probe; restore VM.probe --destructive; delete --purge VM.probe
# đều chạy đúng. Hành vi cần biết:
#   - snapshot chỉ lấy khi VM đã Stopped; restore --destructive đưa VM về đúng trạng thái lúc chụp và để VM Stopped.
#   - `info <VM>.<snapshot> --format csv` trả 0 nếu snapshot có, 2 nếu không: dùng để dò sự tồn tại.
# Vì vậy mốc luôn được chụp cho mọi VM của chương trình, khi tất cả đã dừng, và được khôi phục cùng nhau.
#
# milestones: mỗi dòng "<id buổi> <tên snapshot>"; snapshot chụp sau khi buổi đó qua verify trong selftest.
# Vì chụp lúc VM dừng, phần KHÔNG bền của đầu ra buổi mốc (netns, container chạy bằng tay…) không có trong
# snapshot: restore về mốc xong thì áp lại apply.sh của chính buổi mốc (apply.sh chạy lại được theo hợp đồng).

snap_name_ok() { case "$1" in ''|-*|*[!a-z0-9-]*) return 1 ;; esac; return 0; }

# milestone_names <id buổi>: tên các snapshot khai báo cho buổi đó
milestone_names() {
  local f="$LAB_ROOT/$LAB_PROGRAM/milestones" sid name rest
  [ -f "$f" ] || return 0
  while read -r sid name rest || [ -n "$sid" ]; do
    case "$sid" in ''|'#'*) continue ;; esac
    [ "$sid" = "$1" ] && [ -n "$name" ] && echo "$name"
  done < "$f"
  return 0
}

# snap_exists <vm> <tên>: 0 nếu có snapshot, 1 nếu không có (multipass trả 2: "No such snapshot" hoặc
# instance chưa tồn tại). Mã khác (daemon không trả lời, lỗi lạ) là lỗi dò: dừng hẳn, không đoán là "không có",
# vì "không có mốc" dẫn tới nhánh xoá và dựng lại VM.
snap_exists() {
  local rc=0 out
  out="$(mp info "$1.$2" --format csv 2>&1)" || rc=$?
  case "$rc" in
    0) return 0 ;;
    2) # mã 2 là mã lỗi chung của multipass: chỉ tin là "không có" khi chính thông báo nói vậy
       case "$out" in *"No such snapshot"*|*"does not exist"*) return 1 ;; esac ;;
  esac
  die "không dò được snapshot $1.$2 (multipass trả mã $rc), dừng lại, không đổi gì"
}

# vm_snapshot_names <vm>: in mỗi dòng một tên snapshot của VM (`info <vm> --snapshots --format csv`: dòng tiêu đề
# `Snapshot,Instance,CPU(s),…` rồi mỗi snapshot một dòng). Tên lấy ở cột có tiêu đề đúng là `Snapshot` (multipass 1.16:
# cột 1, cột 2 là tên VM). Fail-closed: lỗi, tiêu đề không có cột `Snapshot` hoặc đầu ra lạ thì die, vì không biết sẽ
# mất gì thì không được xoá VM. Gọi trong $(…) thì người gọi PHẢI kiểm mã thoát.
vm_snapshot_names() {
  local out rc=0 line name n=0 col=0 i f
  local -a fields
  out="$(mp info "$1" --snapshots --format csv 2>&1)" || rc=$?
  [ "$rc" -eq 0 ] || die "không liệt kê được snapshot của $1 (multipass trả mã $rc), dừng lại, không xoá gì"
  while IFS= read -r line || [ -n "$line" ]; do
    n=$((n+1))
    if [ "$n" -eq 1 ]; then
      i=0; IFS=, read -r -a fields <<< "$line"
      for f in "${fields[@]}"; do
        i=$((i+1))
        [ "$f" = "Snapshot" ] && { col=$i; break; }
      done
      [ "$col" -gt 0 ] || die "không liệt kê được snapshot của $1 (tiêu đề không có cột Snapshot), dừng lại, không xoá gì"
      continue
    fi
    [ -n "$line" ] || continue
    name="$(printf '%s\n' "$line" | awk -F, -v c="$col" '{print $c}')"
    snap_name_ok "$name" || die "không liệt kê được snapshot của $1 (tên lạ '$name' trong đầu ra), dừng lại, không xoá gì"
    echo "$name"
  done <<< "$out"
}

# warn_other_snapshots <vm…>: in "Snapshot khác cũng mất: …" cho snapshot trên các VM đó mà không khai trong
# milestones của chương trình này (vd. mốc của chương trình dùng chung VM). Lỗi liệt kê thì thoát mã 1.
warn_other_snapshots() {
  local v n own other="" names
  own=" $(milestone_all_names | tr '\n' ' ')"
  for v in "$@"; do
    names="$(vm_snapshot_names "$v")" || return 1
    for n in $names; do
      case "$own" in *" $n "*) continue ;; esac
      case " $other " in *" $n "*) continue ;; esac
      other="$other $n"
    done
  done
  [ -z "$other" ] || echo "Snapshot khác cũng mất:$other"
  return 0
}

# warn_rebuild_loss <vm…>: cảnh báo mất gì khi xoá hẳn các VM đó. Xoá VM là mất luôn snapshot của nó, kể cả mốc
# của các buổi SAU buổi đích: in mốc khai trong milestones đang có, rồi snapshot khác (warn_other_snapshots).
# Lỗi liệt kê/dò thì thoát mã khác 0: người gọi PHẢI `|| exit 1` trước mọi lệnh xoá.
warn_rebuild_loss() {
  local gone="" name v
  for name in $(milestone_all_names); do
    for v in "$@"; do
      if snap_exists "$v" "$name"; then gone="$gone $name"; break; fi
    done
  done
  echo "Xoá hẳn VM là xoá luôn MỌI snapshot của các VM đó${gone:+, gồm cả mốc:$gone}."
  warn_other_snapshots "$@"
}

# no_rebuild_guard: die khi tiến trình này là con của restore_base (LAB_NO_REBUILD=1) mà sắp xoá/dựng lại VM
no_rebuild_guard() {
  [ -z "${LAB_NO_REBUILD:-}" ] \
    || die "đang khôi phục trạng thái gốc: không có mốc dùng được và lab không xoá/dựng lại VM của '$LAB_PROGRAM' ở đường này, dừng, không đổi gì"
}

# milestone_all_names: tên mọi snapshot mốc khai trong milestones (theo thứ tự tệp)
milestone_all_names() {
  local f="$LAB_ROOT/$LAB_PROGRAM/milestones" sid name rest
  [ -f "$f" ] || return 0
  while read -r sid name rest || [ -n "$sid" ]; do
    case "$sid" in ''|'#'*) continue ;; esac
    snap_name_ok "$name" && echo "$name"
  done < "$f"
  return 0
}

# snapshot_everywhere <tên>: có snapshot này trên mọi VM của chương trình
snapshot_everywhere() {
  local v
  for v in $LAB_VMS; do
    snap_exists "$v" "$1" || return 1
  done
}

# stop_running: dừng các VM đang chạy (nếu có)
stop_running() {
  local list="" v
  for v in $LAB_VMS; do
    [ "$(vm_state "$v")" = Running ] && list="$list $v"
  done
  [ -z "$list" ] || mp stop $list >/dev/null || die "không dừng được VM"
  return 0
}

start_all() {
  mp start $LAB_VMS >/dev/null || die "không khởi động được VM"
  wait_running
}

# disk_free_gb: số nguyên GiB còn trống của ${LAB_DISK_PATH:-$HOME} (df -Pk, cột 4 chia 1048576, làm tròn xuống)
disk_free_gb() {
  local kb
  kb="$(df -Pk "${LAB_DISK_PATH:-$HOME}" | awk 'NR==2 {print $4}')"
  case "$kb" in ''|*[!0-9]*) die "không đọc được dung lượng đĩa trống của ${LAB_DISK_PATH:-$HOME}" ;; esac
  echo $((kb / 1048576))
}

# require_disk_for_snapshot <tên mốc> [<thông báo thêm>]: die khi đĩa trống dưới ${LAB_SNAPSHOT_MIN_FREE_GB:-10} GiB
require_disk_for_snapshot() {
  local free min="${LAB_SNAPSHOT_MIN_FREE_GB:-10}"
  case "$min" in ''|*[!0-9]*) die "LAB_SNAPSHOT_MIN_FREE_GB='$min' không phải số nguyên" ;; esac
  free="$(disk_free_gb)" || exit 1
  case "$free" in ''|*[!0-9]*) die "không đọc được dung lượng đĩa trống, không chụp snapshot '$1'" ;; esac
  if [ "$free" -lt "$min" ]; then
    die "đĩa chỉ còn $free GiB trống, dưới ngưỡng $min GiB để chụp snapshot '$1'${2:+; $2}"
  fi
}

# snapshot_take <tên>: dừng, xoá snapshot cùng tên trên mọi VM, chụp mọi VM, bật lại.
# Xoá hết bản cũ trước khi chụp để một lần lỗi giữa chừng không để lại tên mốc chứa các trạng thái lẫn lộn.
snapshot_take() {
  local name="$1" v hint
  hint="VM có thể đang dừng, chạy: $LAB_CMD up $LAB_PROGRAM"
  snap_name_ok "$name" || die "tên snapshot '$name' không hợp lệ (chỉ chữ thường, số, dấu gạch)"
  if [ -n "${LAB_BASE_PROGRAM:-}" ]; then
    case "$name" in
      "$LAB_PROGRAM"-?*) ;;
      *) die "chương trình '$LAB_PROGRAM' dùng chung VM với '$LAB_BASE_PROGRAM': tên snapshot phải bắt đầu bằng '$LAB_PROGRAM-' để không ghi đè mốc của '$LAB_BASE_PROGRAM'" ;;
    esac
  fi
  require_disk_for_snapshot "$name"
  for v in $LAB_VMS; do
    [ -n "$(vm_state "$v")" ] || die "VM $v chưa tạo, chạy: $LAB_CMD up $LAB_PROGRAM"
  done
  info "chụp snapshot '$name' cho:$(printf ' %s' $LAB_VMS)"
  stop_running
  for v in $LAB_VMS; do
    if snap_exists "$v" "$name"; then
      mp delete --purge "$v.$name" >/dev/null || die "không xoá được snapshot cũ $v.$name ($hint)"
    fi
  done
  for v in $LAB_VMS; do
    mp snapshot "$v" --name "$name" >/dev/null || die "không chụp được snapshot $v.$name, mốc '$name' có thể chưa đủ ($hint)"
  done
  mp start $LAB_VMS >/dev/null || die "không khởi động lại được VM sau khi chụp ($hint)"
  wait_running
}

cmd_snapshot() {
  [ $# -eq 1 ] || die "cách dùng: $LAB_CMD snapshot $LAB_PROGRAM <tên>"
  local v old=""
  check_list
  snap_name_ok "$1" || die "tên snapshot '$1' không hợp lệ (chỉ chữ thường, số, dấu gạch)"
  for v in $LAB_VMS; do
    if snap_exists "$v" "$1"; then old="$old $v"; fi
  done
  if [ -n "$old" ] && [ "$YES" -ne 1 ]; then
    echo "Snapshot '$1' đã có trên:$old"
    confirm "Ghi đè snapshot '$1'?" || die "đã huỷ, không đổi gì"
  fi
  snapshot_take "$1"
  info "đã chụp snapshot '$1'"
}

# sessions_through <đích> [<sau mốc>]: id từ đầu (hoặc sau mốc) đến đích
sessions_through() {
  order_list | awk -v t="$1" -v m="${2:-}" 'BEGIN{f=(m=="")} f{print} $0==m{f=1} $0==t{exit}'
}

# apply_chain <id…>: chạy apply.sh từng buổi; buổi chưa có thư mục thì báo và bỏ qua
apply_chain() {
  local sid rc
  for sid in "$@"; do
    if [ ! -d "$(session_dir "$sid")" ]; then
      info "bỏ qua '$sid' (chưa có script)"
      continue
    fi
    info "áp lời giải buổi '$sid'"
    rc=0
    run_session_file "$sid" apply.sh e || rc=$?
    [ "$rc" -eq 0 ] || die "apply.sh của '$sid' lỗi (mã $rc)"
  done
}

# base_milestone: in tên mốc của chương trình gốc, ở hoặc trước LAB_BASE_SESSION, có mặt trên MỌI VM; rỗng nếu không có.
# Chạy trong subshell nạp chương trình gốc: lỗi dò (die) làm subshell thoát mã khác 0 và in rỗng.
# Người gọi PHẢI kiểm cả mã thoát lẫn kết quả rỗng; không bao giờ coi lỗi là "đã có mốc".
base_milestone() {
  [ -n "${LAB_BASE_PROGRAM:-}" ] && [ -n "${LAB_BASE_SESSION:-}" ] || return 1
  (
    LAB_LOADING_BASE=1
    load_program "$LAB_BASE_PROGRAM" || exit 1
    rev="$(sessions_through "$LAB_BASE_SESSION" | awk '{a[NR]=$0} END{for(i=NR;i>=1;i--) print a[i]}')" || exit 1
    [ -n "$rev" ] || exit 1
    for sid in $rev; do
      for name in $(milestone_names "$sid"); do
        snap_name_ok "$name" || continue
        if snapshot_everywhere "$name"; then echo "$name"; exit 0; fi
      done
    done
    exit 0
  )
}

# restore_base: đưa các VM về trạng thái gốc bằng cách restore chương trình gốc (qua mốc của nó), không xoá VM.
# Fail-closed: không có mốc (hoặc không dò được) thì die TRƯỚC mọi lệnh mp thay đổi.
restore_base() {
  local ms="" rc=0
  ms="$(base_milestone)" || rc=$?
  [ "$rc" -eq 0 ] && [ -n "$ms" ] && snap_name_ok "$ms" \
    || die "trạng thái gốc cần mốc của '$LAB_BASE_PROGRAM' ở hoặc trước '$LAB_BASE_SESSION' trên mọi VM; chưa có — lab không xoá VM thay bạn. Đưa $LAB_BASE_PROGRAM tới buổi đó rồi chụp mốc phía $LAB_BASE_PROGRAM ($LAB_CMD snapshot $LAB_BASE_PROGRAM <tên>)"
  rc=0
  # LAB_NO_REBUILD chỉ đặt cho tiến trình con: con không bao giờ được xoá/dựng lại VM của chương trình gốc.
  LAB_NO_REBUILD=1 /bin/bash "$LAB_SELF" restore "$LAB_BASE_PROGRAM" "$LAB_BASE_SESSION" --yes || rc=$?
  [ "$rc" -eq 0 ] || die "không đưa được VM về trạng thái gốc '$LAB_BASE_PROGRAM $LAB_BASE_SESSION' (mã $rc)"
}

cmd_restore() {
  [ $# -eq 1 ] || die "cách dùng: $LAB_CMD restore $LAB_PROGRAM <buổi>"
  local target="$1" sid name ms_sid="" ms_name="" rev list v rc=0
  require_session "$target"
  check_list
  # mốc gần nhất tại hoặc trước buổi đích mà mọi VM đều có snapshot
  rev="$(sessions_through "$target" | awk '{a[NR]=$0} END{for(i=NR;i>=1;i--) print a[i]}')"
  for sid in $rev; do
    for name in $(milestone_names "$sid"); do
      snap_name_ok "$name" || continue
      if snapshot_everywhere "$name"; then ms_sid="$sid"; ms_name="$name"; break 2; fi
    done
  done

  if [ -n "$ms_name" ]; then
    echo "Sẽ khôi phục các VM về mốc '$ms_name' (sau buổi '$ms_sid'), rồi áp lại tới '$target':"
    for v in $LAB_VMS; do echo "  $v"; done
    [ -z "${LAB_BASE_PROGRAM:-}" ] || echo "Lưu ý: VM dùng chung với $LAB_BASE_PROGRAM, trạng thái lab $LAB_BASE_PROGRAM hiện tại bị ghi đè."
  elif [ -n "${LAB_BASE_PROGRAM:-}" ]; then
    echo "Sẽ đưa VM về trạng thái gốc '$LAB_BASE_PROGRAM $LAB_BASE_SESSION' (dùng chung VM với $LAB_BASE_PROGRAM, trạng thái lab $LAB_BASE_PROGRAM hiện tại bị ghi đè), rồi áp lại tới '$target':"
    for v in $LAB_VMS; do echo "  $v"; done
  else
    no_rebuild_guard
    list="$(existing_vms)" || exit 1
    echo "Không có mốc dùng được. Sẽ xoá hẳn và dựng lại VM, rồi áp lại từ đầu tới '$target':"
    for v in $LAB_VMS; do echo "  $v"; done
    if [ -n "$list" ]; then
      warn_rebuild_loss $list || exit 1
      echo "Mốc đã mất thì restore về buổi sau mốc sẽ phải dựng lại từ đầu, cho tới khi bạn chụp lại mốc:"
      echo "  $LAB_CMD selftest $LAB_PROGRAM   (dựng sạch và chụp mọi mốc), hoặc"
      echo "  $LAB_CMD snapshot $LAB_PROGRAM <tên mốc>   (sau khi tự đi tới buổi mốc)"
    fi
  fi
  if [ "$YES" -ne 1 ]; then
    confirm "Tiếp tục?" || die "đã huỷ, không đổi gì"
  fi

  if [ -n "$ms_name" ]; then
    stop_running
    for v in $LAB_VMS; do
      mp restore "$v.$ms_name" --destructive >/dev/null || die "không khôi phục được $v.$ms_name"
    done
    start_all
  elif [ -n "${LAB_BASE_PROGRAM:-}" ]; then
    restore_base
    apply_chain $(sessions_through "$target")
    info "kiểm '$target'"
    run_session_file "$target" verify.sh n || rc=$?
    return "$rc"
  else
    [ -z "$list" ] || mp delete --purge $list >/dev/null || die "không xoá được VM"
    cmd_up
  fi
  if [ -n "$ms_sid" ]; then
    apply_chain "$ms_sid" $(sessions_through "$target" "$ms_sid")
  else
    apply_chain $(sessions_through "$target")
  fi
  info "kiểm '$target'"
  run_session_file "$target" verify.sh n || rc=$?
  return "$rc"
}

cmd_selftest() {
  local from="" sid name next started n=0 rc list v
  while [ $# -gt 0 ]; do
    case "$1" in
      --from) [ $# -ge 2 ] || die "--from cần một id buổi"; from="$2"; shift 2 ;;
      *) die "đối số '$1' không hợp lệ, cách dùng: $LAB_CMD selftest $LAB_PROGRAM [--from <buổi>]" ;;
    esac
  done
  check_list
  if [ -n "$from" ]; then
    id_ok "$from" && order_list | grep -Fxq -- "$from" || die "không có buổi '$from' trong chương trình '$LAB_PROGRAM'"
    require_running
  elif [ -n "${LAB_BASE_PROGRAM:-}" ]; then
    echo "Selftest đưa VM về trạng thái gốc '$LAB_BASE_PROGRAM $LAB_BASE_SESSION' (dùng chung VM với $LAB_BASE_PROGRAM, trạng thái lab $LAB_BASE_PROGRAM hiện tại bị ghi đè), không xoá VM:"
    for v in $LAB_VMS; do echo "  $v"; done
    if [ "$YES" -ne 1 ]; then
      confirm "Tiếp tục?" || die "đã huỷ, không đổi gì"
    fi
    restore_base
  else
    no_rebuild_guard
    list="$(existing_vms)" || exit 1
    echo "Selftest dựng VM sạch. Sẽ xoá hẳn rồi tạo lại:"
    for v in $LAB_VMS; do echo "  $v"; done
    if [ -n "$list" ]; then
      warn_rebuild_loss $list || exit 1
    fi
    if [ "$YES" -ne 1 ]; then
      confirm "Tiếp tục?" || die "đã huỷ, không đổi gì"
    fi
    [ -z "$list" ] || mp delete --purge $list >/dev/null || die "không xoá được VM"
    cmd_up
  fi
  started=0; [ -z "$from" ] && started=1
  for sid in $(order_list); do
    [ "$started" -eq 1 ] || { [ "$sid" = "$from" ] && started=1; }
    [ "$started" -eq 1 ] || continue
    if [ ! -d "$(session_dir "$sid")" ]; then
      info "bỏ qua '$sid' (chưa có script)"
      continue
    fi
    info "selftest '$sid'"
    rc=0; run_session_file "$sid" apply.sh e || rc=$?
    [ "$rc" -eq 0 ] || die "selftest dừng: apply.sh của '$sid' lỗi (mã $rc)"
    rc=0; run_session_file "$sid" verify.sh n || rc=$?
    [ "$rc" -eq 0 ] || die "selftest dừng: verify.sh của '$sid' chưa đạt"
    n=$((n+1))
    for name in $(milestone_names "$sid"); do
      next="$(order_list | awk -v t="$sid" 'f { print; exit } $0 == t { f = 1 }')"
      require_disk_for_snapshot "$name" "buổi '$sid' đã verify xong; dọn đĩa rồi chạy: $LAB_CMD snapshot $LAB_PROGRAM $name${next:+ rồi $LAB_CMD selftest $LAB_PROGRAM --from $next}"
      snapshot_take "$name"
    done
  done
  info "selftest xong, $n buổi đạt"
}
