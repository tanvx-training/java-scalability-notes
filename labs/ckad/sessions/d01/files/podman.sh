# d01 — cài podman trên cka-cp nếu chưa có (setup.sh và apply.sh cùng dùng; chuỗi restore chạy lại apply.sh nên phần này phải
# chạy lại được). Bên gửi ghép labs/cka/sessions/s42/files/aptlock.sh lên trước trong cùng một lệnh `vm`: apt_get chờ khoá dpkg
# (unattended-upgrade sau khi VM bật lại). Chạy trên cka-cp bằng user ubuntu (sudo không hỏi mật khẩu). Chỉ cka-cp có podman.
if command -v podman >/dev/null 2>&1; then
  echo "d01: podman đã có ($(podman --version))"
else
  t0=$(date +%s)
  echo "d01: cài podman bằng apt trên cka-cp (lần đầu mất vài phút)"
  # needrestart in ra bảng "Running kernel…" sau mỗi lần cài: giữ output trong tệp tạm, chỉ in khi lỗi.
  log=$(mktemp)
  { apt_get update -qq && apt_get install -y -qq podman; } >"$log" 2>&1 || { tail -n 20 "$log" >&2; rm -f "$log"; exit 1; }
  rm -f "$log"
  echo "d01: đã cài $(podman --version) trong $(( $(date +%s) - t0 )) giây"
fi
