# d09 — kiểm đầu vào (`./labs/lab check|begin ckad d09`): chính verify của d08 (sessions/d08/verify.sh, 6 dòng, không chép
# lại), với một ngoại lệ. Dòng "Pod hello hiện tại có ephemeral container" chỉ đúng tới lần rollout đầu của d09: siết
# securityContext tạo Pod hello mới, Pod mới không mang ephemeral container của d08 (không thêm lại được bằng rollout). Nên khi
# template của deploy/hello đã có securityContext (cấp Pod hay bất kỳ container nào; đầu ra d08 không có chỗ nào), dòng đó
# được tính đạt với nhãn nói rõ vì sao; năm dòng còn lại (probe, sidecar, grpc-health, crashy, top + gốc) vẫn chấm như d08.
# Nhờ vậy `begin ckad d09` chạy lại được sau khi đã làm buổi (lấy lại psa-web.yaml, xoá answers.env). Nhãn của dòng d08 đổi
# thì phép so tiền tố bên dưới hết khớp và dòng đó lại đỏ như cũ (không bao giờ xanh nhầm). Chỉ đọc. Nạp bởi `lab` (bash 3.2).
d08="$SESSION_DIR/../d08"
hardened="$(vm "$LAB_CP" 'kubectl --request-timeout=15s -n ckad get deploy hello -o json 2>/dev/null | python3 -c "
import json, sys
s = json.load(sys.stdin)[\"spec\"][\"template\"][\"spec\"]
cs = (s.get(\"initContainers\") or []) + (s.get(\"containers\") or [])
print(\"yes\" if s.get(\"securityContext\") or any(c.get(\"securityContext\") for c in cs) else \"no\")"' 2>/dev/null)" || true
if [ "$hardened" = yes ]; then
  eval "$(declare -f expect_eq | sed '1s/^expect_eq/_d08_expect_eq/')"
  expect_eq() {
    case "$1" in
      "Pod hello hiện tại có ephemeral container"*)
        _d08_expect_eq "Pod hello hiện tại có ephemeral container: bỏ qua, deploy/hello đã siết securityContext ở d09 (Pod mới không mang nó)" "đạt" echo "đạt" ;;
      *) _d08_expect_eq "$@" ;;
    esac
  }
fi
SESSION_DIR="$d08"
. "$d08/verify.sh"
