# `originals/` — bản gốc, không lên web

Thư mục này giữ tư liệu gốc của các nguồn trong [`../sources/`](../sources/README.md): PDF sách từng
chương và zip mã nguồn lab. Cây thư mục **trùng** với `sources/`:

```
originals/<nhóm>/<nguồn>/*.pdf        ↔  sources/<nhóm>/<nguồn>/*.md
originals/java/under-hood/src/        mã nguồn lab bài 14–26 của series Java Under the Hood
```

- Không có gì ở đây vào `webapp/content/`, GitHub Pages hay image Docker: `build-content.sh` chỉ sao chép
  `sources/`, và `.dockerignore` loại cả `originals/`.
- Nguồn không có bản gốc (series tự biên, kế hoạch cá nhân, `kubernetes/certs`, `java/sysprog`,
  `java/scalability`) thì không có thư mục tương ứng.
- Phần lớn là sách có bản quyền thương mại, giữ để học cá nhân; xem `README.md` của từng nguồn trong
  `sources/` để biết tác giả, ấn bản và giấy phép.
