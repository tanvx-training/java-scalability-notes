# d02 — chạy bởi `./labs/lab begin ckad d02` (sau khi verify d01 đạt): tạo ~/ckad/d02 và ~/drills/d02, xoá answers.env của
# lần trước (INIT_STUCK_STATUS phải đo lại). Không đụng Deployment hello hay tệp ~/ckad/d02/hello-multi.yaml đã có.
cp="$LAB_CP"
vm "$cp" "mkdir -p ~/ckad/d02 ~/drills/d02 && rm -f ~/drills/d02/answers.env"
echo "d02: ~/ckad/d02 sẵn sàng (chép ~/ckad/d01/hello.yaml làm điểm xuất phát); đã xoá ~/drills/d02/answers.env của lần trước (nếu có)."
