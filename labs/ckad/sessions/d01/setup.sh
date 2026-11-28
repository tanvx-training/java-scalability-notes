# d01 — chạy bởi `./labs/lab begin ckad d01` (sau khi check.sh thấy trạng thái gốc còn khoẻ): cài podman trên cka-cp nếu chưa
# có (files/podman.sh, chờ khoá dpkg bằng s42/files/aptlock.sh), tạo ~/ckad/d01 với nguồn app mẫu HelloShop.java, tạo
# ~/drills/d01 và xoá answers.env của lần trước (BROKEN_IMAGE_REASON phải đo lại). Không đụng image, tar hay Deployment đã có.
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s42/files/aptlock.sh" "$SESSION_DIR/files/podman.sh")"
vm_put "$SESSION_DIR/files/HelloShop.java" "$cp" /tmp/d01-HelloShop.java
vm "$cp" "mkdir -p ~/ckad/d01 ~/drills/d01 && install -m 644 /tmp/d01-HelloShop.java ~/ckad/d01/HelloShop.java \
  && rm -f /tmp/d01-HelloShop.java ~/drills/d01/answers.env"
echo "d01: ~/ckad/d01/HelloShop.java sẵn sàng; đã xoá ~/drills/d01/answers.env của lần trước (nếu có)."
