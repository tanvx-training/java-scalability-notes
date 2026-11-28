# Chương trình `ckad` — ghi chú bộ lab

Phần chung của bộ lệnh `lab` ở [`../README.md`](../README.md). Tệp này chỉ ghi những gì riêng của chương trình CKAD.

- **Dùng chung VM với CKA.** `ckad` không có VM riêng: nó dùng ba VM `cka-cp`, `cka-w1`, `cka-w2` và image của `cka` (`env.sh` nạp `labs/cka/env.sh`). Trạng thái gốc là cluster CKA sau buổi s42 (`LAB_BASE="cka s42"`, mốc `st8-upgraded`).
- **`restore` và `selftest` không xoá VM.** Với chương trình có trạng thái gốc, mọi đường khôi phục đi qua snapshot; không có lệnh nào của `ckad` dựng lại VM từ đầu. Buổi `d01`, `d02` đã phát hành; d03–d17 còn là buổi khung, chưa có thư mục.
- **Mốc phải mang tiền tố `ckad-`.** Khi thêm `milestones`, mọi tên snapshot bắt đầu bằng `ckad-` để không đè lên mốc của CKA (`st0-done` … `st9-done`).
- **Namespace `ckad`.** Mọi buổi CKAD làm trong namespace `ckad` (tạo ở `d01/apply.sh`, nhãn `app.kubernetes.io/part-of=ckad`), không đụng namespace hay release `shop`, NetworkPolicy, PV `postgres`, etcd. Dữ kiện "gốc còn khoẻ" (`BASE_NODES`, `BASE_SHOP`, `BASE_CRDS`) nằm ở `sessions/d01/files/base-facts.sh`; `d01/check.sh` và verify của d01–d04 gọi lại tệp này.
- **podman chỉ có trên `cka-cp`.** `d01/setup.sh` và `d01/apply.sh` cài nó bằng apt (`files/podman.sh`, chờ khoá dpkg bằng `labs/cka/sessions/s42/files/aptlock.sh`): podman 4.9.3 của Ubuntu 24.04, đo 56–61 giây lần đầu. Mốc `st8-upgraded` của CKA không có podman, nên sau mỗi `restore` chuỗi `apply.sh` cài lại.

## Image và tài nguyên

| Buổi | Image | Nguồn | Kích thước (arm64) |
|---|---|---|---|
| d01 | `eclipse-temurin:21.0.13_9-jdk-alpine-3.24` | Docker Hub (`docker.io/library`), đẩy 2026-11-05 | 182 MB nén, 370 MB trong podman |
| d01 | `eclipse-temurin:21.0.13_9-jre-alpine-3.24` | Docker Hub (`docker.io/library`), đẩy 2026-11-05 | 74 MB nén, 210 MB trong podman |
| d01 (drill 1), d02 (init `wait-catalog`, sidecar `log-shipper`, hai drill) | `busybox:1.37` | Docker Hub (`docker.io/library`), đẩy 2026-10-28, có arm64 | 1.9 MB nén (arm64v8) |
| d01 | `localhost/shop/hello:1.0` (một stage, JDK) | build bằng podman trên `cka-cp` | 370 MB |
| d01 | `localhost/shop/hello:1.1` (multi-stage, JRE, `USER 10001`) | build trên `cka-cp`, `ctr import` vào `cka-w1`, `cka-w2` | 210 MB; tar oci-archive 73 MB; 76 MB trong containerd |

Biến thể alpine có bản arm64 nên được chọn (nhỏ hơn noble: JDK noble 216 MB nén, JRE noble 104 MB nén). Pod `hello`: requests 50m/128Mi, limits 100m/192Mi, `JAVA_TOOL_OPTIONS=-Xmx64m`; `kubectl top` đo 4m CPU, 34Mi.

`free -m` (cột used/available, MiB) đo 2026-11-29 trong lần chạy lại của vòng sửa (ba dòng cùng một chuỗi: `restore cka s42` → `begin` → `apply.sh` → `down` + `up`):

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| sau `restore cka s42` + `begin ckad d01` (podman vừa cài, chưa build) | 1541 / 1414 | 1160 / 794 | 1222 / 732 |
| sau d01 (`apply.sh`, Pod `hello` chạy) | 1566 / 1389 | 1183 / 771 | 1276 / 678 |
| sau `down` + `up`, verify d01 8/8 | 1395 / 1560 | 1112 / 842 | 1368 / 586 |

Đĩa sau d01: `cka-cp` 8.3G/19G (image podman 571 MB), `cka-w1` 6.5G/14G, `cka-w2` 6.0G/14G.

### d02 — init container, sidecar native, emptyDir chung

Pod `hello` sau d02 có ba container, mọi container có requests/limits:

- `wait-catalog` (`busybox:1.37`, init): requests 10m/16Mi, limits 50m/32Mi;
- `log-shipper` (`busybox:1.37`, sidecar native): requests 10m/16Mi, limits 50m/32Mi; `kubectl top` đo 1m CPU, 0Mi;
- `hello`: như d01 (50m/128Mi, limits 100m/192Mi); `kubectl top` đo 3m CPU, 17Mi.

`emptyDir` `applog` lớn thêm khoảng 60 byte mỗi 5 giây (readinessProbe `/healthz` cũng ghi access log), tức cỡ 1 MB/ngày, và mất khi Pod được tạo lại. Sau d02, `deploy/hello` có 4 ReplicaSet (2 của d01, bản đúng và bản tên sai của d02); `apply.sh` chạy lại dùng lại chúng, không sinh thêm.

`free -m` (used/available, MiB), 2026-11-29, một chuỗi: `restore ckad d01` → `begin ckad d02` → `apply.sh` (ba lần, kèm các phép thử qua mặt) → `down` + `up`:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d02 (sau `restore ckad d01`, verify d01 8/8) | 1419 / 1537 | 1145 / 809 | 1216 / 738 |
| sau d02 (Pod `hello` 2/2) | 1481 / 1474 | 1206 / 748 | 1269 / 685 |
| sau `down` + `up`, verify d02 7/7 | 1402 / 1553 | 1125 / 829 | 1368 / 586 |

Đĩa sau d02: `cka-cp` 8.3G/19G, `cka-w1` 6.6G/14G, `cka-w2` 6.1G/14G.
