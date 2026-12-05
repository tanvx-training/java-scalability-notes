# ckad — phần chung của sáu lỗi inc-* (nạp bằng `.` từ breaks/inc-*/run.sh, trên Mac, bash 3.2, set -e).
#   inc_break <thân gây lỗi>   kiểm INC_NS, rồi gửi vào cka-cp một script: create_keep (common/vm-create-keep.sh), app.yaml,
#                              base.sh (chờ apiserver, chờ namespace đang xoá biến mất, dựng app nền nếu chưa có, chờ web
#                              rollout xong), rồi thân gây lỗi. Trong thân có sẵn NS (namespace đích) và hàm k.
# Namespace đích: biến INC_NS (setup.sh của d15 và đề mock gọi `INC_NS=ckad-inc-3 lab_break inc-quota`); thiếu thì
# ckad-inc-drill (drill trên trang: `./labs/lab break ckad inc-<x>`). Chỉ nhận tên ckad-inc-<chữ thường, số, gạch>.
# Không in gì khi thành công (đây là đề bài sự cố: lỗi nào ở đâu là việc của người học); đầu vào sai thì in một dòng `lab: …`
# ra stderr và trả 1 trước khi gửi gì vào VM.
inc_break() {
  local ns="${INC_NS:-ckad-inc-drill}" c="$SESSION_DIR/../common"
  case "$ns" in
    ckad-inc-?*) ;;
    *) echo "lab: INC_NS='$ns' không hợp lệ: cần tên ckad-inc-<chữ thường, số, gạch ngang>" >&2; return 1 ;;
  esac
  case "${ns#ckad-inc-}" in
    *[!a-z0-9-]*|-*|*-) echo "lab: INC_NS='$ns' không hợp lệ: cần tên ckad-inc-<chữ thường, số, gạch ngang>" >&2; return 1 ;;
  esac
  [ "${#ns}" -le 63 ] || { echo "lab: INC_NS='$ns' dài quá 63 ký tự" >&2; return 1; }
  vm "$LAB_CP" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
NS=$ns
APP_YAML=\$(cat <<'INC_APP_EOF'
$(cat "$c/app.yaml")
INC_APP_EOF
)
$(cat "$c/base.sh")
$1"
}
