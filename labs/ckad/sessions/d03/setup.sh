# d03 — chạy bởi `./labs/lab begin ckad d03` (sau khi verify d02 đạt): tạo ~/ckad/d03 và ~/drills/d03, xoá answers.env của
# lần trước (DEADLINE_REASON phải đo lại). Không đụng Job, CronJob hay tệp bằng chứng đã có trong ~/drills/d03.
cp="$LAB_CP"
vm "$cp" "mkdir -p ~/ckad/d03 ~/drills/d03 && rm -f ~/drills/d03/answers.env"
echo "d03: ~/ckad/d03 sẵn sàng (sinh khung Job bằng \`k create job … \$do\`); đã xoá ~/drills/d03/answers.env của lần trước (nếu có)."
