# Chương trình `ckad` — ghi chú bộ lab

Phần chung của bộ lệnh `lab` ở [`../README.md`](../README.md). Tệp này chỉ ghi những gì riêng của chương trình CKAD.

- **Dùng chung VM với CKA.** `ckad` không có VM riêng: nó dùng ba VM `cka-cp`, `cka-w1`, `cka-w2` và image của `cka` (`env.sh` nạp `labs/cka/env.sh`). Trạng thái gốc là cluster CKA sau buổi s42 (`LAB_BASE="cka s42"`, mốc `st8-upgraded`).
- **`restore` và `selftest` không xoá VM.** Với chương trình có trạng thái gốc, mọi đường khôi phục đi qua snapshot; không có lệnh nào của `ckad` dựng lại VM từ đầu. Chưa có buổi nào phát hành nên chưa có thư mục buổi ngoài `ORDER`.
- **Mốc phải mang tiền tố `ckad-`.** Khi thêm `milestones`, mọi tên snapshot bắt đầu bằng `ckad-` để không đè lên mốc của CKA (`st0-done` … `st9-done`).
