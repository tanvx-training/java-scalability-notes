# d04 — chạy bởi `./labs/lab begin ckad d04` (sau khi verify d03 đạt): tạo ~/ckad/d04 và ~/drills/d04, xoá answers.env của
# lần trước (EVICT_REASON phải đo lại). Không đụng Pod hello-info hay tệp bằng chứng ~/drills/d04/cache-hog.yaml đã có.
cp="$LAB_CP"
vm "$cp" "mkdir -p ~/ckad/d04 ~/drills/d04 && rm -f ~/drills/d04/answers.env"
echo "d04: ~/ckad/d04 sẵn sàng (sinh khung Pod bằng \`k run hello-info --image=localhost/shop/hello:1.1 \$do\`); đã xoá ~/drills/d04/answers.env của lần trước (nếu có)."
