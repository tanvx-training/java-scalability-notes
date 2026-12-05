# Chương trình `ckad` — ghi chú bộ lab

Phần chung của bộ lệnh `lab` ở [`../README.md`](../README.md). Tệp này chỉ ghi những gì riêng của chương trình CKAD.

- **Dùng chung VM với CKA.** `ckad` không có VM riêng: nó dùng ba VM `cka-cp`, `cka-w1`, `cka-w2` và image của `cka` (`env.sh` nạp `labs/cka/env.sh`). Trạng thái gốc là cluster CKA sau buổi s42 (`LAB_BASE="cka s42"`, mốc `st8-upgraded`).
- **`restore` và `selftest` không xoá VM.** Với chương trình có trạng thái gốc, mọi đường khôi phục đi qua snapshot; không có lệnh nào của `ckad` dựng lại VM từ đầu. Buổi `d01`–`d13` đã phát hành; d14–d17 còn là buổi khung, chưa có thư mục.
- **Mốc `ckad-mid` (sau d08).** `labs/ckad/milestones` có đúng một dòng `d08 ckad-mid`: `selftest` chụp snapshot `ckad-mid` trên ba VM ngay sau khi verify d08 đạt (cần ≥ 10 GiB trống trên Mac, code ép). `restore ckad dN` với N ≥ d08 khôi phục `ckad-mid` rồi chạy lại `d08/apply.sh` trên chính đầu ra của nó; `restore ckad d01`…`d07` vẫn đi đường gốc (`restore cka s42` rồi áp d01…dN). Mọi tên mốc của `ckad` bắt đầu bằng `ckad-` (code ép) để không đè lên mốc của CKA (`st0-done` … `st9-done`, `st8-upgraded`).
- **Namespace `ckad`.** Mọi buổi CKAD làm trong namespace `ckad` (tạo ở `d01/apply.sh`, nhãn `app.kubernetes.io/part-of=ckad`), không đụng namespace hay release `shop`, NetworkPolicy, PV `postgres`, etcd. Dữ kiện "gốc còn khoẻ" (`BASE_NODES`, `BASE_SHOP`, `BASE_CRDS`) nằm ở `sessions/d01/files/base-facts.sh`; `d01/check.sh` và verify của d01–d04 gọi lại tệp này.
- **podman chỉ có trên `cka-cp`.** `d01/setup.sh` và `d01/apply.sh` cài nó bằng apt (`files/podman.sh`, chờ khoá dpkg bằng `labs/cka/sessions/s42/files/aptlock.sh`): podman 4.9.3 của Ubuntu 24.04, đo 56–61 giây lần đầu. Mốc `st8-upgraded` của CKA không có podman, nên sau mỗi `restore` chuỗi `apply.sh` cài lại.
- **Mỗi `restore ckad dN` đi đường gốc (N ≤ d07) tải lại image và podman.** Đường đó đi qua `restore cka s42`, lệnh này xoá kho podman và containerd của hai worker, nên mỗi lần restore phải kéo lại các image nền `eclipse-temurin` (~255 MB nén) và cài lại podman bằng apt. VM cần mạng tới Docker Hub và mirror apt của Ubuntu; mất mạng thì restore dừng giữa chừng.
- **`create_keep` cho "tạo nếu chưa có, lỗi khác thì dừng".** `labs/ckad/common/vm-create-keep.sh` định nghĩa `create_keep <manifest>` (`kubectl --request-timeout=15s create --save-config -f`), `setup.sh` ghép nó lên trước thân script gửi vào VM (như `aptlock.sh`) rồi gọi `create_keep F || exit 1`. Trả 0 khi tạo được hoặc khi stderr không rỗng và mọi dòng có `AlreadyExists`; mọi trường hợp khác (cả mã ≠ 0 với stderr rỗng, vd. `TLS handshake timeout` bị cắt) in lỗi ra stderr và trả 1. Mọi `setup.sh` mới của CKAD dùng nó; `labs/tests/run.sh` cấm idiom `|| ! grep`.
- **curl của verify d05 thử lại một lần.** `files/facts.sh` gọi lại một request `curl` hết giờ đúng một lần trước khi tính là lỗi (kube-proxy hay CPU bận làm rớt lẻ tẻ), nên 20/20 và 200 phản hồi không đỏ oan.
- **multipass 1.16.3 đôi khi thoát mã 139 (segfault) dù việc trong VM đã xong.** Đọc log trước, kiểm trạng thái bằng `./labs/lab verify ckad <id>`, rồi chạy lại đúng bước đó một lần.

## Image và tài nguyên

| Buổi | Image | Nguồn | Kích thước (arm64) |
|---|---|---|---|
| d01 | `eclipse-temurin:21.0.13_9-jdk-alpine-3.24` | Docker Hub (`docker.io/library`), đẩy 2026-11-05 | 182 MB nén, 370 MB trong podman |
| d01 | `eclipse-temurin:21.0.13_9-jre-alpine-3.24` | Docker Hub (`docker.io/library`), đẩy 2026-11-05 | 74 MB nén, 210 MB trong podman |
| d01 (drill 1), d02 (init `wait-catalog`, sidecar `log-shipper`, hai drill), d03 (mọi Job, CronJob, hai drill), d04 (`cache-hog`, hai drill) | `busybox:1.37` | Docker Hub (`docker.io/library`), đẩy 2026-10-28, có arm64 | 1.9 MB nén (arm64v8) |
| d05 (`web-blue`, `web-green`, `api-stable`, `api-canary`, hai drill) | `registry.k8s.io/e2e-test-images/agnhost:2.67.0` (`serve-hostname --port 8080`) | registry.k8s.io (image test e2e của Kubernetes), build 2026-11-16; index `sha256:dfdb3dcb0e7e6194b4df12ba3cfdd2ac77ec6260e9f966546ecee7ec2ce0b068`, bản arm64 `sha256:917a7c13f8f26785f08b687115cf8d47aee01600bcbee20ea5566ae4e8c3b4e9`; tag mới nhất lúc đo (2.67.0) | 60.1 MB nén (11 layer), 60.1 MB trong containerd; `crictl pull` 27 giây trên cka-w1 |
| d06 (`dev-kz-web`, drill 2) | agnhost 2.67.0 như d05 (base Kustomize đặt tag giữ chỗ `set-by-overlay`, overlay đổi bằng `images`) | như d05 | như d05 |
| d06 (release `ckad-web`, drill 1) | `ghcr.io/stefanprodan/podinfo:6.16.0`, `:6.17.0` (chart `podinfo/podinfo` 6.16.0, 6.17.0; `image.tag` mặc định của mỗi chart) | ghcr.io; repo chart `https://stefanprodan.github.io/podinfo` (thêm ở CKA s37); digest 6.16.0 `sha256:2c88592f2b8f51a9428c8039486fc41abac53c95dbbb884d03bebee0876a6d4d`, 6.17.0 `sha256:fa2f27c1a8561097e5144bfc0853eba6054d743b68b03de4cad4675616ddefb0`; arm64 | 33.6 MB mỗi bản trong containerd; `crictl pull` lần đầu 30–34 giây mỗi image trên mỗi worker |
| d07 (`legacy-web`, CronJob `legacy-report`) | agnhost 2.67.0 như d05; `busybox:1.37` cho CronJob (`suspend: true`, không chạy Job nào) | như trên | như trên |
| d08 (`grpc-health`, drill 2; `crashy`, `crashy-debug`, năm Pod `load-*`, ephemeral container trong Pod hello) | agnhost 2.67.0 (`grpc-health-checking`) như d05; `busybox:1.37` | như trên | như trên |
| d10 (`api-reader`) | `curlimages/curl:8.23.0` (Alpine, `sh` + curl, user `curl_user` uid 100 / gid 101) | Docker Hub (`docker.io/curlimages`), đẩy 2026-10-28; index `sha256:3fb7e13e5d179a845c97d78204f3f1064d1907037f26a3ebf91710571151fd93`, bản arm64 (v8) `sha256:77fbb9f773fffafe4b1f3bf8a58cf104d0f401f3f297ed6204e70ac2cd1d7a40`. Plan chọn `registry.k8s.io/kubectl:v1.37.2`: có arm64 (`sha256:1c652f3e…`, 19.5 MB nén) nhưng là distroless (go-runner, `ENTRYPOINT /bin/kubectl`, không có shell) nên không lặp mỗi 30 giây được | 11.1 MB nén (1 layer), 11.1 MB trong containerd; `k top` 0m CPU, 8Mi |
| d10 (`busy-1`, `busy-2` trong `ckad-adm`; ba tệp đề, hai drill) | `busybox:1.37` | như trên | như trên |
| d11 (`cfg-app`, `hungry` trong `ckad-cfg`; tệp đề `hungry.yaml`, hai drill) | `busybox:1.37` | như trên | như trên; `k top` 0m CPU, 0Mi mỗi Pod |
| d13 (`front` trong `ckad-front`; `api`, `db` trong `ckad-back`; Pod tạm `d13-probe-*` của verify trong `ckad`; hai drill) | agnhost 2.67.0 như d05 (`serve-hostname`, `pause`; có sẵn `curl`, `nslookup`, `nc`) | như d05 | như d05; `k top` 1m CPU, 8–10Mi mỗi Pod |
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

### d03 — Job Indexed, TTL, activeDeadlineSeconds, CronJob

Không có image mới (`busybox:1.37`). Mọi container của Job và CronJob: requests 10m/16Mi, limits 50m/32Mi. Sau d03 namespace `ckad` có Job `report-indexed` (3 Pod Completed, giữ lại để đọc log; log vẫn đọc được sau `down` + `up`), Job `slow` (Failed, Pod đã bị xoá khi hết hạn), CronJob `ckad-cleanup` (suspend) và Job `cleanup-manual` (1 Pod Completed). Job `export-once` bị TTL dọn 61–62 giây sau khi Complete; `apply.sh` chờ việc đó nên chạy khoảng 75–145 giây.

- Bằng chứng `~/drills/d03/export-once.yaml` được đối chiếu với Event của Job (sống một giờ) và với journal của node (lưu ở `/var/log/journal` nên còn sau khi VM khởi động lại; đọc bằng `sudo journalctl` qua ssh giữa các node): containerd `RunPodSandbox for name:"export-once-xxxxx" … namespace:"ckad"` cho lúc Pod chạy, kubelet `UnmountVolume started …/<pod uid>-kube-api-access…` cho lúc Pod xong và `Cleaned up orphaned pod volumes dir … podUID=<pod uid>` cho lúc Pod bị xoá khỏi apiserver. Khoảng xong → bị xoá đo trên cùng đồng hồ node: TTL 60 cho 59.9–61.7 giây (6 lần), TTL 30 cho 31.8, xoá tay cho đúng lúc xoá; verify cần 55–90 giây.
- Cluster không có audit log và kube-controller-manager (không `--v`) không ghi gì khi TTL xoá Job: không có dấu vết nào phân biệt TTL với một `k delete job` tay đúng khoảng 60 giây sau khi xong.
- CronJob có `successfulJobsHistoryLimit: 1` xoá Job tay cũ ngay khi có một Job tay mới thành công, kể cả khi đang suspend (đo trên lab); verify cần `cleanup-manual` còn trên cluster.

`free -m` (used/available, MiB), 2026-11-29, một chuỗi: `restore ckad d02` → `begin ckad d03` → `apply.sh` (bốn lần, kèm các phép thử qua mặt):

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d03 (sau `restore ckad d02`, verify d02 7/7) | 1506 / 1450 | 1195 / 760 | 1227 / 727 |
| sau d03 (verify d03 7/7) | 1436 / 1519 | 1208 / 747 | 1256 / 698 |

### d04 — emptyDir Memory, generic ephemeral volume, projected volume, Downward API

Không có image mới. Pod `hello-info` (`localhost/shop/hello:1.1`): requests 50m/128Mi, limits 100m/192Mi, `JAVA_TOOL_OPTIONS=-Xmx64m`; `kubectl top` đo 2–8m CPU, 21–22Mi. `memory.current` của container 35 MB, 52 MB khi `/cache` (tmpfs 16Mi) đầy: emptyDir Memory tính vào memory của container. Projected volume `/etc/shop` cũng là tmpfs (size 192Mi = memory limit, gần như trống). PVC ephemeral `hello-info-scratch` 64Mi theo `local-path` (thư mục trên ext4 của node, xoá cùng Pod). Pod nháp `cache-hog` (busybox, 10m/16Mi, limits 50m/32Mi) ghi 32Mi lên đĩa của node rồi bị evict sau 10–56 giây; tệp ghi mất cùng Pod.

- `emptyDir` `medium: Memory` có `sizeLimit` không bao giờ bị evict: tmpfs được mount với `size` bằng `sizeLimit` (`size=16384k`), ghi quá chỉ gặp `No space left on device` (đo: Pod vẫn Running hơn 3 phút). Vì thế tình huống hỏng của d04 dùng `emptyDir` trên đĩa.
- Bằng chứng `~/drills/d04/cache-hog.yaml` được đối chiếu với journal containerd/kubelet của node trong `spec.nodeName` (sandbox của đúng uid, rồi `Eviction manager: pod is evicted successfully` cho `ckad/cache-hog`).
- Trong lần chạy này scheduler xếp mọi Pod của `ckad` (d01–d04) lên cka-w2; cka-w2 còn 630–700 MiB available.

`free -m` (used/available, MiB), 2026-11-29, nối tiếp chuỗi của d03: `begin ckad d04` → `apply.sh` (bốn lần, kèm các phép thử qua mặt) → `down` + `up`:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d04 (verify d03 7/7) | 1485 / 1470 | 1212 / 742 | 1277 / 678 |
| sau d04 (verify d04 7/7) | 1607 / 1348 | 1257 / 698 | 1323 / 631 |
| sau `down` + `up`, verify d01–d04 đều đạt | 1539 / 1416 | 1153 / 801 | 1300 / 654 |

Đĩa sau d04: `cka-cp` 8.3G/19G, `cka-w1` 6.7G/14G, `cka-w2` 6.1G/14G.

### d05 — blue/green, canary bằng replica, maxSurge/maxUnavailable, pause/resume

Image mới: agnhost 2.67.0 (bảng trên). `setup.sh` kéo nó vào containerd của cka-w1, cka-w2 (`crictl pull`, bỏ qua nếu đã có); `apply.sh` gọi lại `setup.sh` vì `restore`/`selftest` chỉ chạy `apply.sh`. Không kéo lên cka-cp (taint control-plane, Pod không lên đó). `serve-hostname` trả về hostname, tức tên Pod, cho mọi đường dẫn: verify nhờ đó biết request tới Deployment nào. Mọi container: requests 10m/16Mi, limits 50m/32Mi (`api-stable` sau buổi: CPU limit 40m); `kubectl top` đo 1m CPU, 9Mi mỗi Pod. Sau d05 namespace `ckad` có thêm 9 Pod agnhost (2 `web-blue`, 2 `web-green`, 4 `api-stable`, 1 `api-canary`), chia trên cka-w1 và cka-w2.

- **Tỷ lệ canary.** kube-proxy chạy chế độ `iptables`: mỗi kết nối mới chọn ngẫu nhiên đều một trong 5 endpoint, nên 200 request (mỗi `curl` một kết nối) là Binomial(200, 0.2): kỳ vọng 40, độ lệch chuẩn lý thuyết 5,66 (2,83 điểm %). Đo 23 lần verify (2026-11-30, lần cuối sau `down` + `up`): 46, 37, 36, 43, 29, 29, 43, 34, 37, 53, 40, 40, 37, 42, 31, 50, 34, 34, 43, 44, 41, 39, 35 trên 200; nhỏ nhất 29 (14,5%), lớn nhất 53 (26,5%), trung bình 39,0 (19,5%), độ lệch chuẩn mẫu 6,1 (3,1 điểm %). Khoảng chấm 8–35% (16–70 trên 200) cách 20% hơn 4 độ lệch chuẩn về phía dưới và 5 về phía trên (Review Focus 2 đòi ≥ 3). 50 request của `solve.sh`: 18, 8, 12, 10, 11, 6, 11, 11 lần tới canary.
- **`kubectl wait pod -l` không dùng được để chờ:** ngay sau một lượt rolling, ReplicaSet cũ còn Pod `Terminating` (agnhost `serve-hostname` không thoát khi nhận SIGTERM: đo trên lab, `kubectl delete pod` một Pod `web-blue` tới lúc Pod biến mất mất 31,2 giây với `terminationGracePeriodSeconds: 30`, tức kubelet SIGKILL khi hết grace); `kubectl -n ckad wait --for=condition=Ready pod -l 'app in (web,api)' --timeout=180s` chờ đủ 180 giây vì Pod đó bị xoá giữa chừng (đo trên lab). verify chờ bằng vòng lặp theo đồng hồ, bỏ qua Pod có `deletionTimestamp`.
- **`apply.sh` chạy lại trên đầu ra của chính nó:** `api.yaml` đưa `api-stable` về bản v1/CPU 50m (dùng lại ReplicaSet gốc), rồi pause/`set env`/`set resources`/resume và `set image` tag sai cho ra đúng các template cũ nên Deployment dùng lại ReplicaSet đã có (cùng `pod-template-hash`): sau bốn lần `apply.sh` vẫn đúng ba ReplicaSet của `api-stable` (gốc, v2 + 40m, tag sai). Mỗi lần mất 50–62 giây.
- **`rollout undo` cảnh báo về `last-applied-configuration`:** annotation vẫn là bản trong `api.yaml` (v1); `apply.sh` không đổi gì vì nó luôn apply lại `api.yaml` trước rồi mới làm lại chuỗi thay đổi.

`free -m` (used/available, MiB), 2026-11-29/30, một chuỗi: `up` → verify d04 7/7 → `begin ckad d05` → `apply.sh` (bốn lần) → 22 lần verify, các phép thử qua mặt và hai drill → `down` + `up`:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d05 (sau `up`, verify d04 7/7) | 1557 / 1399 | 1163 / 792 | 1294 / 660 |
| sau d05 (verify d05 5/5) | 1609 / 1346 | 1302 / 652 | 1418 / 536 |
| sau `down` + `up`, verify d05 5/5 (1:19, trong cửa sổ khởi động) | 1421 / 1534 | 1224 / 731 | 1500 / 454 |

Đĩa sau d05: `cka-cp` 8.3G/19G, `cka-w1` 6.8G/14G, `cka-w2` 6.4G/14G.

### d06 — Helm và Kustomize góc developer, bấm giờ

Đo 2026-11-30, Kubernetes 1.37.2, Helm v4.3.2, Kustomize v5.8.1 (trong kubectl; lệnh `kustomize` riêng không có trên cka-cp). Repo `podinfo` có sẵn trên cka-cp từ CKA s37 (`helm repo list`: `podinfo`, `jetstack`), cache index (`~/.cache/helm/repository/podinfo-index.yaml`, ngày 2026-11-24) đã có chart 6.17.0 nên không cần `helm repo update`; `solve.sh` chỉ `repo add`/`repo update` khi thiếu. `setup.sh` kéo podinfo 6.16.0 và 6.17.0 vào hai worker (không kéo lên cka-cp: Pod không lên đó).

- **Pod mới:** `ckad-web-podinfo` (1 Pod, requests 10m/16Mi, limits 50m/64Mi; `kubectl top` 2m, 17Mi), `dev-kz-web` (2 Pod agnhost, requests 10m/16Mi, limits 50m/32Mi; 1–2m, 11–23Mi). Pod tag 6.99.0 của tình huống hỏng chỉ sống tới lúc rollback.
- **Thời gian Helm** (image đã có trên worker): `install --wait` 3,5–6,4 giây; `upgrade --wait` 4,0–4,2 giây; upgrade tag 6.99.0 `--wait --timeout 45s` thất bại sau 45,3 giây (`UPGRADE FAILED: resource Deployment/ckad/ckad-web-podinfo not ready. status: InProgress, message: Available: 0/1 … context deadline exceeded`); `rollback --wait` 3,6 giây; `uninstall --wait` 0,3 giây. `apply.sh` lần đầu 1 phút 36 giây (phần lớn là 45 giây của upgrade hỏng).
- **`--reuse-values` khi đổi phiên bản chart:** giữ values của revision trước **cùng values mặc định của chart cũ**. Cài chart 6.16.0 rồi `upgrade --version 6.17.0 --reuse-values` (có hay không `--set`): Deployment vẫn chạy `podinfo:6.16.0`, `helm get values -a` ghi `tag: 6.16.0`, `helm list` ghi chart `podinfo-6.17.0`. Các cách khác đo cùng lúc: không cờ và không values → 6.17.0, giữ `ui.message`; chỉ `--set ui.color=red` (không cờ) → 6.17.0 nhưng values chỉ còn `ui.color`; `--reset-values` → 6.17.0, mất `ui.message`; `--reset-then-reuse-values` (có hay không `--set`) → 6.17.0, giữ `ui.message`. Vì vậy bước nâng của d06 dùng `--reset-then-reuse-values` (hay `-f values.yaml --set`), và verify đỏ khi bản chạy là 6.16.0.
- **Upgrade hỏng mất phục vụ:** chart podinfo đặt `rollingUpdate.maxUnavailable: 1`; với 1 replica, Pod cũ bị xoá ngay khi rollout bắt đầu: trong lúc chờ Deployment `0/1`, `curl` tới Service thoát mã 7. Helm ghi revision hỏng `failed`, revision trước vẫn `deployed` cho tới rollback. `helm list -n ckad --failed` thấy release khi revision mới nhất là failed.
- **Helm 4 và SSA:** `managedFields` của `ckad-web-podinfo` có `helm Apply`; release mới, không có object nào tạo trước bằng `kubectl apply`, nên không cần `--force-conflicts` (đo: cả bốn bước không conflict). `dev-kz-web` (`kubectl apply -k`) có `kubectl-client-side-apply`.
- **Kustomize:** hash của `configMapGenerator` chỉ phụ thuộc dữ liệu (và tên generator `kz-config`) (đo: cùng `dev-kz-config-ht2mt4mmcm` với `literals` hay `envs`, có hay không `namespace`, `generatorOptions` labels/annotations; `nameSuffix` cũng giữ đúng đuôi hash). Verify dựa vào đó để tính lại hash từ dữ liệu của ConfigMap trên cluster (thư mục tạm trong `/tmp` của cka-cp) và bắt ConfigMap tự đặt tên. `patchesStrategicMerge` vẫn chạy, in `# Warning: 'patchesStrategicMerge' is deprecated. Please use 'patches' instead. Run 'kustomize edit fix' to update your Kustomization automatically.`; output giống hệt `patches`. `kubectl diff -k` trả 0 khi khớp, 1 khi khác. `newTag` không nháy kiểu số (`2.70`) làm kustomize báo `cannot unmarshal number into Go struct field Image.images.newTag of type string`. Đổi literal rồi `apply -k` tạo ConfigMap mới và ReplicaSet mới, ConfigMap cũ ở lại.
- **Hai overlay cùng namespace:** `namePrefix` không đổi nhãn; trong drill 2, Service `dev-kz-web` (selector `app=kz-web`) có cả Pod `prod-kz-web` trong EndpointSlice. Verify của d06 đỏ trong lúc overlay prod của drill còn chạy (đo: dòng cuối `Service dev-kz-web chưa có đúng hai Pod của dev-kz-web làm endpoint`), xanh lại khi dọn.
- **Lịch sử Helm chấm theo cửa sổ bốn revision cuối** (vòng sửa 1): với N là revision mới nhất, N−3 cài chart 6.16.0 với values của đề, N−2 nâng 6.17.0 (image 6.17.0, `ui.color`), N−1 `failed` với tag 6.99.0, N rollback về N−2; `FAILED_REVISION` phải là N−1. Đo: thêm một upgrade lạc sau rollback (revision 5) → đỏ `revision mới nhất không phải rollback …`; làm lại chuỗi trên cùng release (`upgrade --version 6.16.0 -f values.yaml --reset-values` 13,6 giây, nâng, nâng hỏng, `rollback 7`) → lịch sử 9 revision, `FAILED_REVISION=3` đỏ, `=8` đạt 5/5.
- **`apply.sh` chạy lại:** cửa sổ đã đúng thì giữ (đo: 3,7 giây, overlay `unchanged`); cửa sổ sai (đo: một upgrade lạc thành revision 10) thì làm lại chuỗi trên chính release, bước cài là upgrade về 6.16.0 (1 phút 00 giây, revision 11–14) → 5/5; chưa có release thì cài từ đầu (1 phút 03 giây) → 5/5. Chỉ gỡ release khi nó kẹt `pending-*`. Mọi lệnh helm trong `solve.sh` có `timeout`.
- **`rendered.yaml` phải là `helm template`:** `helm template` in ba Pod hook `helm.sh/hook: test-success`, `helm get manifest` và `kubectl get deploy -o yaml` thì không; verify đòi ít nhất một Pod hook test (đo: hai cách kia đỏ `thiếu Pod hook test: dùng helm template, không phải helm get manifest`).
- **resources chấm đúng số của đề** (vòng sửa 1): `ckad-web-podinfo` và `rendered.yaml` requests 10m/16Mi, limits 50m/64Mi; `dev-kz-web` limits 50m/32Mi (đo: patch 64Mi → đỏ `dev-kz-web: cần requests 10m/16Mi, limits 50m/32Mi`). Overlay sai cú pháp YAML in lý do thật (`kustomization.yaml: YAML sai: while parsing a flow node`).

`free -m` (used/available, MiB), 2026-11-30, một chuỗi: `up` → verify d05 5/5 → `begin ckad d06` → `apply.sh` (năm lần, kèm phép thử qua mặt, đường khác và hai drill) → `down` + `up`:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d06 (2 phút sau `up`, verify d05 5/5) | 1438 / 1518 | 1195 / 759 | 1516 / 438 |
| sau d06 (verify d06 5/5, 15 phút sau `up`) | 1523 / 1432 | 1285 / 669 | 1424 / 530 |
| cuối buổi (sau drill, verify 5/5) | 1533 / 1422 | 1323 / 631 | 1457 / 497 |
| sau `down` + `up`, verify d06 5/5 (1:22, trong cửa sổ khởi động) | 1479 / 1476 | 1254 / 700 | 1538 / 416 |

cka-w2 không xuống dưới 300 MiB available (thấp nhất 416, trong cửa sổ khởi động) nên `setup.sh` không thu nhỏ object của d05. Đĩa cuối buổi: `cka-cp` 8.5G/19G, `cka-w1` 7.2G/14G, `cka-w2` 6.7G/14G.

### d07 — API deprecation, kubectl convert, CRD deprecationWarning

Đo 2026-11-30, Kubernetes 1.37.2 (kubectl client v1.37.2; `stable.txt` lúc đo là v1.37.3). ingress-nginx của CKA s29: controller trên cka-cp, IngressClass `nginx`, Service `ingress-nginx-controller` NodePort http **30080** (https 30443), `externalTrafficPolicy: Cluster`; verify gọi `curl -H 'Host: legacy.ckad.local' http://<InternalIP của cka-w1>:30080/` từ cka-cp và không đụng ingress-nginx hay Ingress `shop`.

- **`kubectl-convert`:** v1.37.2 linux/arm64 từ `https://dl.k8s.io/release/v1.37.2/bin/linux/arm64/kubectl-convert`, sha256 `ace7710e25749a275e742dbdfb0bc510f0c2cdf2d5a207556063c4ecfee561b2` (tệp `.sha256` chính thức), 59 179 170 byte, cài ở `/usr/local/bin` (root, 0755). Lần tải đầu (binary + `.sha256`) 66 giây. `apply.sh` lấy bản theo `kubectl version --client`, luôn tải tệp `.sha256` (64 byte) rồi bỏ qua nếu binary đã có và đúng sha256 (lần hai: 4–5 giây cho cả `apply.sh`). Verify so với bảng sha256 arm64 của v1.37.0–v1.37.3 ghi trong `files/facts.sh` (đo cùng ngày; bản amd64 cũng có trong bảng để báo đúng lý do). v1.38.0 chưa có trên dl.k8s.io lúc đo. Bản amd64 trên VM: `cannot execute binary file: Exec format error`. `kubectl --request-timeout=15s convert` lỗi `flags cannot be placed before plugin name`, nên facts.sh gọi `kubectl convert --help` không qua hàm `k`.
- **`kubectl convert` trên sáu tệp của `legacy/`** (mỗi tệp một lần, không cờ):
  - `deployment.yaml` (`extensions/v1beta1`, không selector) → `apps/v1`, có `selector.matchLabels` suy từ nhãn template (defaulting của bản cũ), kèm `revisionHistoryLimit: 2147483647`, `progressDeadlineSeconds: 2147483647`, `maxSurge: 1`, `maxUnavailable: 1`, `replicas: 1`, `status: {}`.
  - `ingress.yaml` (`extensions/v1beta1`) → `networking.k8s.io/v1`, `backend.service.name`/`port.number: 80`, `pathType: ImplementationSpecific`, annotation `kubernetes.io/ingress.class: nginx` giữ nguyên, `status.loadBalancer: {}`.
  - `cronjob.yaml` (`batch/v1beta1`) → `batch/v1` cùng các default (`concurrencyPolicy: Allow`, `failedJobsHistoryLimit: 1`, `successfulJobsHistoryLimit: 3`…).
  - `pdb.yaml` (`policy/v1beta1`) → `policy/v1` (kèm khối `status` số 0).
  - `service.yaml` (`v1`) → `v1` với default.
  - `hpa.yaml` (`autoscaling/v2beta2`) → lỗi `error: unable to decode "legacy/hpa.yaml": no kind "HorizontalPodAutoscaler" is registered for version "autoscaling/v2beta2" in scheme "pkg/api/legacyscheme/scheme.go:30"` (mã 1; `--output-version autoscaling/v2` cũng vậy). Phải viết tay; `scaleTargetRef.apiVersion: extensions/v1beta1` không được convert đổi ở bất kỳ tệp nào, và HPA như thế báo `AbleToScale False FailedGetScale … no matches for kind "Deployment" in group "extensions"`.
  - `kubectl convert -f legacy/` (cả thư mục): chỉ in lỗi của `hpa.yaml`, stdout rỗng, mã 1. Thư mục chép từ macOS bằng `tar` có tệp AppleDouble `._*` làm cả `convert` lẫn `apply -f legacy/` lỗi parse; `setup.sh` chép từng tệp bằng `vm_put`.
  - Ngoài đề (drill 1): Role `rbac.authorization.k8s.io/v1beta1` → `v1` y nguyên; Ingress `networking.k8s.io/v1beta1` → `v1` với `pathType: ImplementationSpecific`.
- **Lỗi khi apply bộ cũ:** `kubectl apply -f legacy/` tạo Service `v1` và báo năm dòng `resource mapping not found for name: … no matches for kind "<Kind>" in version "<g/v>"` kèm `ensure CRDs are installed first`. `NOT_SERVED` của lời giải: `autoscaling/v2beta2,batch/v1beta1,extensions/v1beta1,policy/v1beta1` (verify tính lại từ `legacy/` và `kubectl api-versions` lúc chấm).
- **ingress-nginx dễ dãi hơn đề:** Ingress chỉ có annotation (không `ingressClassName`) vẫn được phục vụ, kèm cảnh báo server `annotation "kubernetes.io/ingress.class" is deprecated, please use 'spec.ingressClassName' instead`; thêm `ingressClassName` bằng `patch` vào Ingress đang có annotation không bị từ chối; `pathType: ImplementationSpecific` với `/` khớp cả `/foo`; backend `port.number: 8080` (targetPort) vẫn trả 200, cổng không có (`8081`, `9999`) trả 503; không có `Host` thì 404. Ngay sau `apply` Ingress mới, curl trả 404 khoảng một giây trước khi controller nạp lại. Verify chấm theo trường của object (`ingressClassName: nginx`, không annotation, `pathType: Prefix`, cổng 80 hay `http`) và gọi HTTP thật.
- **HPA và `replicas`:** có lần HPA nâng `legacy-web` lên 2 ngay sau khi tạo (`SuccessfulRescale New size: 2`, CPU lúc khởi động vượt 80% của 10m), lần khác giữ 1 (`cpu: 10%/80%`). Tệp còn `replicas: 1` thì `kubectl diff` ra `- replicas: 2 / + replicas: 1` (mã 1). Verify đòi `fixed/` không ghi `spec.replicas`; `scale --replicas=2` trong lúc verify vẫn đạt 6/6 (đo). `kubectl top`: 0–1m CPU, 8–26Mi mỗi Pod.
- **PDB và `apply`:** `kubectl apply` lần hai luôn in `poddisruptionbudget.policy/legacy-web configured` (patch `selector` không đổi gì: `resourceVersion` giữ nguyên, `diff` 0). Với 1 replica, `minAvailable: 1` cho 0 disruption.
- **CRD `notices.ckad.devprep.io`:** namespaced, short name `ntc`; `v1alpha1` served, `deprecated: true`, `deprecationWarning` cố định trong `files/notice-crd.yaml`; `v1` served, storage; cùng schema, conversion `None`; `status.storedVersions: ["v1"]` dù Notice được tạo bằng `v1alpha1`. Cảnh báo đi trong header `Warning: 299 - "…"` (đo bằng `-v=8`) ở mọi verb, cả `get`; `--warnings-as-errors` cho `error: 1 warning received`, mã 1. `managedFields` giữ một mục `kubectl-client-side-apply Update` cho mỗi apiVersion đã ghi (`v1alpha1` và `v1`); verify không chấm mục đó, chỉ chấm `last-applied-configuration` ở `v1`. CRD có hai version `storage: false` bị từ chối (`must have exactly one version marked as storage version`).
- **Đọc qua version khác:** `k get horizontalpodautoscalers.v1.autoscaling legacy-web` trả `autoscaling/v1` với `targetCPUUtilizationPercentage: 80`; viết tắt `hpa.v1.autoscaling` vẫn trả `autoscaling/v2`. `--dry-run=client` bắt `no matches for kind` nhưng bỏ qua trường sai (`port.numbr`), `--dry-run=server` báo `strict decoding error: unknown field …`.
- **Phép thử qua mặt** (đỏ đúng dòng, đo): `patch` Deployment khác `fixed/` → FIXED; Ingress cổng 8081 → OBJECTS + INGRESS (503); cổng 8080 → OBJECTS (INGRESS vẫn xanh nhờ controller); Ingress đúng như convert in → OBJECTS; HPA chỉ đổi `apiVersion` của object → OBJECTS; `replicas: 1` trong `fixed/` → FIXED; giữ hai default `2147483647` → OBJECTS; Notice chỉ áp `v1alpha1` hay tạo bằng `create` → NOTICE; `NOT_SERVED` thêm `v1` hay thiếu một bản, `DEPRECATION_WARNING` chung chung → hai dòng đáp án; `kubectl-convert` amd64 ở `~/.local/bin` → CONVERT. Đường khác: viết tay cả sáu object (tệp nhiều document, backend bằng tên cổng `http`) và không cài plugin → 5/6, chỉ CONVERT đỏ; plugin arm64 ở `~/.local/bin` thay cho `/usr/local/bin` → CONVERT xanh.
- **Vòng sửa 1 (2026-11-30):** dòng `fixed/` chạy cùng phép kiểm trường của đề trên **chính các document trong tệp** (Deployment selector/agnhost/resources, `revisionHistoryLimit`/`progressDeadlineSeconds` vắng hay 10/600; Service; Ingress class, không annotation, `/` Prefix, cổng 80 hay `http`; CronJob; PDB; HPA `scaleTargetRef` `apps/v1`, 1–2, CPU 80), vì `kubectl diff` của client-side apply chỉ so trường có trong tệp. Đo: tệp Ingress thiếu `ingressClassName` → apply → `fixed/` và trường của đề đỏ, Ingress 404; `kubectl patch` thêm `ingressClassName` trên cluster → `diff` 0 nhưng `fixed/` vẫn đỏ `fixed/ingress.yaml: Ingress: ingressClassName None, cần nginx`; sửa tệp và apply → 6/6. Vì vậy các ca tệp sai ở trên (cổng 8081/8080, Ingress như convert in, HPA `scaleTargetRef` cũ, default `2147483647`) nay đỏ cả dòng `fixed/`. Notice phải có mục `managedFields` ghi bằng `ckad.devprep.io/v1alpha1` (đo: apply `v1alpha1` rồi `v1` cùng spec giữ cả hai mục `kubectl-client-side-apply Update`; xoá rồi apply thẳng `v1` → đỏ). `setup.sh` ghi sha256 sáu tệp đề vào `/root/.lab/ckad-d07/legacy.sha256` (root 0600), verify đọc bằng `sudo -n cat` và đòi `legacy/` còn nguyên trước khi tính `NOT_SERVED` (đo: xoá hay sửa `hpa.yaml` → đỏ). Dòng Ingress đọc lại Pod Ready trước khi đỏ vì tên Pod lạ (HPA vừa nâng). Dòng `kubectl-convert` ngoài bảng nêu khoảng đã đo và `kubectl version --client`. `solve.sh`: không tải được `.sha256` thì so binary đã cài với sha256 ghim của bản đó (đo bằng URL hỏng: "so với sha256 đã ghim của v1.37.2 … bỏ qua"), thư mục tạm dọn bằng `trap` cả khi tải hỏng (đo: curl 404, mã 22, không còn `/tmp/tmp.*`).
- **Bộ nhớ:** cka-w2 không xuống dưới 300 MiB available (thấp nhất 398, trong cửa sổ khởi động) nên `setup.sh` không thu nhỏ object của d05. Pod mới: 1–2 Pod agnhost `legacy-web` (requests 10m/16Mi, limits 50m/32Mi); CronJob tạm dừng không tạo Pod.

`free -m` (used/available, MiB), 2026-11-30, một chuỗi: `up` → verify d06 5/5 → `begin ckad d07` → `apply.sh` (bốn lần, kèm phép thử qua mặt, đường khác và hai drill) → `down` + `up`:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d07 (6 phút sau `up`, verify d06 5/5) | 1654 / 1301 | 1272 / 682 | 1397 / 557 |
| giữa buổi (2 Pod `legacy-web`, sau phép thử) | 1560 / 1395 | 1314 / 640 | 1428 / 526 |
| sau d07 (verify d07 6/6) | 1630 / 1325 | 1330 / 624 | 1447 / 507 |
| sau `down` + `up`, verify d07 6/6 (1:18, trong cửa sổ khởi động) | 1461 / 1494 | 1253 / 701 | 1557 / 398 |

Đĩa sau d07: `cka-cp` 8.6G/19G, `cka-w1` 7.2G/14G, `cka-w2` 6.7G/14G; đĩa Mac còn 20 GiB.

### d08 — probe đủ loại, kubectl debug, logs của container đã chết, top

Đo 2026-11-30, Kubernetes 1.37.2 (kubectl v1.37.2), containerd, metrics-server của CKA s20 (`--metric-resolution=15s`). Không có image mới: agnhost 2.67.0 (`grpc-health-checking`) và `busybox:1.37` đã có trên hai worker; `setup.sh` chỉ kiểm (`crictl inspecti`) rồi kéo nếu thiếu. Không thêm Pod JVM: `deploy/hello` chỉ được rollout một lần (thêm probe).

- **JVM của hello:** container chạy → dòng `lắng nghe :8080` sau 1,5 giây (đo hai lần: lúc VM vừa bật và lúc rollout), Pod Ready 5 giây sau khi container chạy với startupProbe `periodSeconds: 2`. Một sự kiện `Startup probe failed: … context deadline exceeded` lúc JVM chưa nghe là bình thường. Cửa sổ startup 2 × 30 = 60 giây (verify đòi ≥ 60).
- **Probe:** hello có startupProbe và livenessProbe httpGet `/healthz` 8080, readinessProbe `tcpSocket` 8080; sidecar `log-shipper` có livenessProbe exec `pidof tail` (busybox:1.37 có `pidof`, `pgrep`, `ps`: `pidof` trả 0/1, đo). Init container thường không được có probe: `spec.initContainers[0].livenessProbe: Forbidden: may not be set for init containers without restartPolicy=Always`. Strategic merge patch trộn probe mới vào probe cũ: `tcpSocket` thêm vào readinessProbe có `httpGet` bị từ chối `may not specify more than 1 handler type`; `solve.sh` đặt `$patch: replace` trong readinessProbe của `--patch-file`; startupProbe và livenessProbe (chưa có trên template) trộn thường, vì `$patch: replace` trên key chưa có làm apiserver bỏ luôn khối đó (`patched`, rollout, mà template không có probe: lỗi của lần chạy chuỗi d01–d08 đầu tiên từ gốc, xem Nghiệm thu đợt 3). Patch chạy lại trên template đã đúng in `patched (no change)` và không rollout.
- **Liveness sai (đo):** exec `sh -c "pidof tail && exit 1"` trên `log-shipper` → `Init container log-shipper failed liveness probe, will be restarted` mỗi 30 giây; verify bắt bằng restartCount trong cửa sổ 15 giây và bằng sự kiện `Killing … failed liveness probe` của chính Pod (sự kiện sống một giờ).
- **gRPC:** `agnhost grpc-health-checking --help`: `--port` (mặc định 5000), `--http-port` (mặc định 8080, `/make-serving`, `/make-not-serving`), `--service`, `--delay-unhealthy-sec` (mặc định -1). Pod `grpc-health` Ready 3 giây sau khi tạo. Trên một Pod cùng spec: `/make-not-serving` → `0/1` sau 15 giây, khởi động lại sau 30 giây, SERVING lại sau khi khởi động lại.
- **crashy:** lệnh thiếu `/config/app.conf` in `FATAL: cannot load config /config/app.conf: no such file` rồi `exit 3`. Kubernetes 1.37.2 với containerd: phần lớn thời gian chờ back-off `kubectl get pod` ghi `Error` (container hiện tại `terminated`), chỉ thoáng qua `CrashLoopBackOff` (`waiting`, `back-off 1m20s …`); kubelet giữ một container chết mỗi container, nên lúc `Error` thì `logs -p` báo `unable to retrieve container logs for containerd://…` còn `logs` in dòng `FATAL`; lúc `CrashLoopBackOff` cả hai cùng in. Sửa key của ConfigMap: Pod tự chạy ở lần khởi động lại sau back-off (đo: 50 giây sau khi sửa, Available sau 61 giây), không cần rollout; `solve.sh` vẫn `rollout restart` cho nhanh.
- **`kubectl debug --copy-to` (1.37.2, đo):** bản sao không có nhãn, annotation (chỉ còn annotation Calico), `ownerReferences`; `shareProcessNamespace: true` (`--share-processes` mặc định true); lệnh của container chọn bằng `--container` được thay (`command: ["sleep","3600"]`, `args` bỏ); volume, resources, `terminationGracePeriodSeconds` giữ nguyên; probe bỏ (`--keep-liveness`… mặc định false); xếp lịch lại (không `--same-node`). Không `-it` thì lệnh tạo Pod rồi thoát ngay. `--keep-labels`: ReplicaSet của Deployment nhận bản sao rồi xoá nó cùng giây (`SuccessfulDelete … Deleted pod: x-crashy-debug2`). `--share-processes=false` vẫn đạt verify.
- **Ephemeral container (đo):** `kubectl debug <pod> --image=busybox:1.37 --target=hello -- ps` (không `-it`) in `Targeting container "hello"…`, `Defaulting debug container name to debugger-xxxxx.`, tạo container chạy `ps` rồi `Completed`; `ps` thấy `1 10001 java -cp /app HelloShop`. Spec có `securityContext.capabilities.add: [SYS_PTRACE]` (profile `general`), `resources: {}`; chạy bằng user của image debug (root với busybox, `ps` ghi `root`), Pod có `runAsUser: 10001` thì ephemeral cũng 10001 và đọc được `/proc/1/root/` của container đích (đo trên Pod thử); không tính vào READY (`2/2`). Mỗi lần `debug` thêm một container; `solve.sh` chỉ thêm khi Pod hiện tại chưa có cái nào `busybox:1.37` nhắm `hello`.
- **top:** năm Pod `load-*` (requests 10m/16Mi, limits 30m/32Mi): Pod bận `30m` (đúng limit), bốn Pod kia `0m`, mọi Pod `0Mi`. Pod vừa tạo có đủ số liệu trong `top` sau 25–35 giây (hai lần đo). Lần đo này scheduler xếp cả năm lên cka-w2. Tên Pod bận ở `/root/.lab/ckad-d08/burner` (root 0600); verify so với tệp đó, không gọi `top`.
- **Idempotent (Review Focus 1):** `apply.sh` lần hai trên chính đầu ra của nó (4 giây): `load.sh` in `Pod load-* đã được xoá sau nhiệm vụ top (bản ghi còn): không tạo lại`, patch `no change`, `deploy/hello` giữ generation/revision và Pod (vẫn đúng một ephemeral container `debugger-t9m94`), `pod/grpc-health unchanged`, crashy bỏ qua (ConfigMap đã có `app.conf`; `CRASH_EXIT` đọc lại từ `~/ckad/d08/crash-exit.txt`, `TOP_CPU_POD` từ `~/ckad/d08/top-cpu.txt`) → 6/6. `begin` hai lần liền sau khi xong: lần một tạo năm Pod `load-*` mới (bản ghi mới), lần hai giữ; verify 4/6 (chỉ dòng crashy và top đỏ vì `answers.env` bị xoá, còn Pod `load-*`), `apply.sh` → 6/6.
- **Phép thử qua mặt (đỏ đúng dòng, đo):** xoá Deployment `crashy` → crashy `chưa có Deployment crashy`; liveness `tcpSocket` thay httpGet → probe `livenessProbe cần httpGet /healthz cổng 8080 (đang tcpSocket)` (kèm dòng ephemeral vì Pod mới); `TOP_CPU_POD` tên lạ hay tên một Pod `load-*` khác → top `không phải Pod ngốn CPU nhất`; startupProbe 3 × 10 → `startupProbe chỉ chờ 30 giây`; liveness exec `pidof tailx` → sidecar; exec `pidof tail && exit 1` → `log-shipper khởi động lại trong 15 giây đo`; `crashy-debug` tạo bằng `kubectl run` → `crashy-debug không gắn ConfigMap crashy-config ở /config`; remap key bằng `items` trong Deployment → `volume config đặt items (remap key)`; `crashy.log` không có dòng `FATAL`, thiếu `events.txt` → crashy; sửa lệnh của `crashy` → `lệnh của container crashy đã bị sửa`. Đường khác: `--copy-to` với `--share-processes=false` → 6/6.

- **Sau `down` + `up`** (`down` 03:50–03:53, `up` 03:56:00 → 03:57:19): `verify ckad d07` 6/6 lúc 03:58:47, `verify ckad d08` 6/6 lúc 03:59:05 (18 giây; 1:46 sau `up`, trong cửa sổ khởi động, tải VM 3–4). Pod hello giữ nguyên uid (container khởi động lại, RESTARTS +1), ephemeral container `debugger-f29kd` còn trong spec và `ephemeralContainerStatuses` vẫn ghi `terminated … Completed`; Pod trần `grpc-health`, `crashy-debug` sống qua lần khởi động lại (RESTARTS 1), `crashy` chạy lại với ConfigMap đã sửa. `top` có số 2 phút sau `up`.

`free -m` (used/available, MiB), 2026-11-30, một chuỗi: `up` → verify d07 6/6 → `begin ckad d08` → `apply.sh` (11 lần, kèm phép thử qua mặt) → `down` + `up`:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d08 (2 phút sau `up`, verify d07 6/6) | 1452 / 1503 | 1228 / 726 | 1553 / 401 |
| sau d08 (verify d08 6/6) | 1627 / 1328 | 1331 / 623 | 1425 / 529 |
| cuối buổi (sau phép thử, trước `down`) | 1589 / 1366 | 1328 / 626 | 1480 / 474 |
| sau `down` + `up`, verify d07 6/6 và d08 6/6 (2 phút sau `up`) | 1482 / 1474 | 1371 / 583 | 1419 / 535 |

cka-w2 không xuống dưới 300 MiB available (thấp nhất 401, ngay sau `up`) nên `setup.sh` không thu nhỏ object nào của d05–d06. Đĩa cuối buổi: `cka-cp` 8.6G/19G, `cka-w1` 7.3G/14G, `cka-w2` 6.8G/14G; đĩa Mac còn 19 GiB.

### d09 — SecurityContext, capabilities, Pod Security Admission

Đo 2026-11-30, Kubernetes 1.37.2, containerd, Calico, sau `restore ckad d08` (mốc `ckad-mid`). Không có image mới: agnhost 2.67.0 và `busybox:1.37` đã có trên hai worker (`setup.sh` chỉ kiểm rồi kéo nếu thiếu). Không thêm Pod JVM: `deploy/hello` rollout một lần (siết securityContext). `setup.sh` không tạo object nào trên cluster (namespace `ckad-sec`, `psa-web`, `cap-ping` là việc của người học) nên không dùng `create_keep`.

- **hello trước/sau khi siết:** trước, `id` trong `hello` là `uid=10001 gid=0(root) groups=0(root)`, trong `log-shipper` là `uid=0(root)`, `touch /x` trong `hello` báo `Permission denied`. Sau patch (`files/solve.sh` bước 1, rollout 6 giây): cả hai `uid=10001 gid=10001 groups=10001`, `touch /x` và `touch /tmp/x` báo `Read-only file system`, `CapEff: 0000000000000000`, `Seccomp: 2`; emptyDir `applog` thành `drwxrwsrwx root 10001` (`fsGroup`), `access.log` `10001 10001`. Patch chạy lại: `patched (no change)`, không rollout.
- **JVM với rootfs chỉ đọc:** không cần `/tmp` ghi được. Log chỉ có `Picked up JAVA_TOOL_OPTIONS: -Xmx64m` và dòng lắng nghe; `/tmp` chỉ có `hsperfdata_root` của image (JVM lặng lẽ bỏ tệp perf data `hsperfdata_10001`); `/healthz` trả `ok`. Không thêm emptyDir `/tmp`. Init container `wait-catalog` cũng được siết (nếu không, Pod hello vẫn vi phạm restricted): `nslookup` chạy bằng uid 10001 được.
- **PSA (`ckad-sec`, `enforce=restricted`):** `apply` bản đề `psa-web.yaml` → `pods "psa-web" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (…), unrestricted capabilities (…), runAsNonRoot != true (…), seccompProfile (…)`. Chỉ `runAsNonRoot` không `runAsUser`: PSA nhận, kubelet `CreateContainerConfigError` `container has runAsNonRoot and image will run as root`. Bản sửa (uid/gid 65534, seccomp, `allowPrivilegeEscalation: false`, drop ALL): Ready 3 giây sau khi tạo, `uid=65534(nobody)`, cổng 8080 trả `psa-web`. `create --dry-run=server` bản đề khi `psa-web` đã có vẫn bị PodSecurity từ chối (PSA chấm trước khi kiểm trùng tên), bản sửa thì `AlreadyExists`. Pod root tạo trước khi gắn nhãn vẫn Running sau khi gắn (`kubectl label` chỉ in `existing pods … violate`).
- **Capabilities trên busybox:1.37 (Calico):** drop ALL + add NET_RAW → `CapPrm/CapEff/CapBnd 0000000000002000`, `ping` tới Pod hello được (`ttl=62`), `arping 169.254.1.1` nhận `ee:ee:ee:ee:ee:ee`, `traceroute -I` chạy. Drop ALL không add → `CapEff 0`, `ping: permission denied (are you root?)`, `arping`/`traceroute -I`: `socket: Operation not permitted`, dù `ping_group_range` trong Pod là `0 2147483647` (containerd bật ICMP không quyền; busybox chỉ dùng raw socket). Không securityContext → `00000000a80425fb`; `privileged: true` → `000001ffffffffff`; add NET_RAW với `runAsUser: 1000` → `CapBnd 2000`, `CapEff 0`, ping thất bại.
- **Đếm Pod vi phạm (PSA_VIOLATIONS):** `label --dry-run=server --overwrite ns ckad …enforce=restricted` lúc cluster bận (lần chạy trước, ngay sau `up`) in `only checked against the first 1 of 22 existing pods`; lúc yên kiểm đủ: đầu vào 22 Pod, `api-canary-… (and 21 other pods)` (Pod hello cũ cũng vi phạm); sau buổi 23 Pod, vẫn `(and 21 other pods)` = 22 (thêm `cap-ping`, Pod hello mới đạt). Verify không đọc cảnh báo đó: `files/facts.sh` gửi một List bản sao của mọi Pod không terminating (bỏ `nodeName`, `priority`, `preemptionPolicy`, `serviceAccountName`; ephemeral container thành container thường) bằng `create --dry-run=server` vào `ckad-sec` và đếm `violates PodSecurity`: 22 bị từ chối, 1 được nhận (hello), khớp dry-run nhãn. `solve.sh` đếm cùng cách bằng jq (có trên cka-cp).
- **check.sh:** đầu vào của d09 là verify d08, mà dòng ephemeral container của d08 đỏ ngay sau rollout của d09 (Pod mới không mang nó). `d09/check.sh` chạy chính `d08/verify.sh`, chỉ tính dòng đó là đạt khi template của hello đã có securityContext. Đo: trước khi có `check.sh`, `begin ckad d09` sau khi làm xong buổi bị chặn 5/6; có `check.sh` thì `begin` hai lần liền đi được (6/6, setup chạy), verify d09 sau đó 4/5 (chỉ thiếu `answers.env`), `apply.sh` → 5/5.
- **Đỏ trên đầu vào (0/5)** và các dòng đạt: xem báo cáo task; `verify` chạy khoảng 3 giây. `apply.sh` lần một 6 giây, lần hai 3 giây (`patched (no change)`, `ckad-sec not labeled`, `psa-web unchanged`, `cap-ping unchanged`), 5/5; `solve.sh` xoá rồi tạo lại `psa-web`/`cap-ping` khi spec khác (Pod gần như bất biến: `apply` bị từ chối), đo trên `psa-web` root tạo trước nhãn.
- **Phép thử qua mặt (đỏ đúng dòng, đo):** nhãn `enforce=restricted` trên `ckad` (một lần đo, gỡ ngay, `get ns ckad --show-labels` không còn nhãn Pod Security) → dòng namespace đỏ; `cap-ping` `privileged: true` → `privileged: true cho mọi capability`; `cap-ping` `runAsUser: 1000` → `CapEff … 0000000000000000`; `PSA_VIOLATIONS=21` → dòng cuối; `psa-web` root tạo trước khi gắn nhãn → `runAsUser hiệu lực None … không qua restricted`. Đường khác: securityContext chỉ ở cấp container (đủ trường, bỏ cấp Pod) → đỏ đúng một lý do `fsGroup chỉ có ở cấp Pod`; thêm cấp Pod chỉ `fsGroup: 10001` → 5/5.

`free -m` (used/available, MiB) và đĩa VM, 2026-11-30:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d09 (sau `restore ckad d08`, verify d08 6/6) | 1491 / 1464 | 1257 / 697 | 1383 / 571 |
| sau d09, `down` + `up`, verify d09 5/5 (3 phút sau `up`) | 1615 / 1341 | 1254 / 700 | 1572 / 383 |

Đĩa trước và sau buổi như nhau: `cka-cp` 8.4G/19G, `cka-w1` 7.1G/14G, `cka-w2` 6.5G/14G; đĩa Mac 18 GiB trống. cka-w2 thấp nhất 383 MiB available (ngay sau `up`), trên ngưỡng 300 MiB.

- **Sau `down` + `up`** (`down` 13:35, `up` 15:10:59 → 15:11:59): `verify ckad d09` 5/5 lúc 15:14:44 (2:38 sau `up`, gồm vòng chờ; tải cka-cp 5.8). Pod trần `cap-ping`, `psa-web` và Pod hello sống qua lần khởi động lại (RESTARTS +1), nhãn của `ckad-sec`, template hello và `answers.env` còn nguyên. Hai drill của trang chạy đúng như đã in (drill 1: `CreateContainerConfigError` 2 giây sau khi tạo, rồi Ready với `uid=65534`; drill 2: `cap-a` `a80425fb` và `cap-b` `1ffffffffff` ping được, `cap-c` `0` thì `permission denied`), rồi verify lại 5/5.

### d10 — ServiceAccount của app, token, `auth can-i --as`, lỗi admission

Đo 2026-11-30, Kubernetes 1.37.2, containerd, Calico, trên đầu ra d09 (verify d09 5/5 sau `up`). Không thêm Pod JVM: `deploy/hello` rollout một lần (`set serviceaccount`). Image mới `curlimages/curl:8.23.0` (bảng trên). `setup.sh` tạo bằng `create_keep`: namespace `ckad-adm` và LimitRange `adm-limits` (`files/adm-ns.yaml`); khi quota chưa có, hai Pod `busy-1`, `busy-2` (`files/adm-busy.yaml`, 5m/8Mi – 20m/16Mi) rồi ResourceQuota `adm-quota` (`files/adm-quota.yaml`), rồi chờ `status.used.pods` = 2/2 (tối đa 90 giây).

- **ResourceQuota chấm trước AlreadyExists (đo):** `kubectl create` lại `busy-1` khi quota đầy báo `pods "busy-1" is forbidden: exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2`, không phải `AlreadyExists`. Vì vậy `setup.sh` chỉ tạo hai Pod khi quota chưa có (create_keep trên Pod đã có sẽ dừng `begin`). Quota tạo sau hai Pod để đầy ngay; dry-run không đổi `used` (vẫn 2/2 sau mọi dry-run).
- **Thông báo admission thật và bảng ánh xạ** (`apply --dry-run=server` trên chính ba tệp đề, `files/rejected/`). Lời từ chối không ghi tên plugin; `files/facts.sh` và `files/solve.sh` suy plugin theo lý do:

| Tệp đề | Lời từ chối đo được | Plugin (đáp án) | Mẫu `facts.sh` nhận |
|---|---|---|---|
| `privileged.yaml` | `pods "privileged" is forbidden: violates PodSecurity "baseline:latest": privileged (container "tools" must not set securityContext.privileged=true)` | `PodSecurity` | `violates PodSecurity` |
| `third-pod.yaml` | `pods "third-pod" is forbidden: exceeded quota: adm-quota, requested: pods=1, used: pods=2, limited: pods=2` | `ResourceQuota` | `exceeded quota`, `status unknown for quota` |
| `big-cpu.yaml` | `pods "big-cpu" is forbidden: maximum cpu usage per Container is 100m, but limit is 200m` | `LimitRanger` | `usage per Container`, `usage per Pod`, `limit to request ratio` |

- **Thứ tự plugin (đo, để mỗi tệp chỉ vướng đúng một lời):** pha validating chạy LimitRanger → PodSecurity → ResourceQuota (cuối). Pod vừa privileged vừa limits 200m chỉ được báo LimitRanger; `privileged.yaml` (requests/limits nhỏ, trong max) gặp PodSecurity trước quota; `big-cpu.yaml` (không privileged) gặp LimitRanger trước quota; `third-pod.yaml` qua cả hai rồi gặp quota. Pod không khai resources: LimitRanger (mutating) điền mặc định = `max` 100m rồi quota chặn.
- **Bản sửa trong `fixed/` (ruling của task, xem báo cáo):** quota đầy là cố ý (để `third-pod.yaml` gốc luôn bị từ chối), nên mọi Pod dry-run vào `ckad-adm` đều vướng ResourceQuota. Đo: `fixed/privileged.yaml` (bỏ `privileged`) và `fixed/big-cpu.yaml` (limits 50m) đều đổi lời thành `exceeded quota: adm-quota …`. Verify nhận hai tệp này khi lời từ chối duy nhất còn lại là của ResourceQuota (PodSecurity và LimitRanger đã nhận) và Pod giữ tên, image của đề; `fixed/third-pod.yaml` sửa đúng chỗ là ResourceQuota `adm-quota` với `hard.pods` > số Pod đang dùng (`resourcequota/adm-quota configured (server dry run)`). Apply bản sửa quota thật thì `third-pod.yaml` gốc được nhận và dòng admission đỏ (đo).
- **Token:** `kubectl create token cfg-reader --duration=10m` → `aud` `["https://kubernetes.default.svc.cluster.local"]`, `exp - iat` = 600. Pod kube-apiserver có `--service-account-issuer=https://kubernetes.default.svc.cluster.local`, không có `--api-audiences`; `/.well-known/openid-configuration` cho cùng issuer. Verify đọc audience từ cờ của Pod kube-apiserver (kube-system, chỉ đọc). Token `--audience=drill` → apiserver trả `401` (drill 1); token đúng audience: `GET` Pod theo tên `200`, danh sách `403` với Role chỉ `get`.
- **can-i:** trên đầu vào (chưa có SA, Role) cả năm câu `--as system:serviceaccount:ckad:cfg-reader` trả `no` (SA chưa có cũng không lỗi). ClusterRoleBinding có sẵn cho group `system:serviceaccounts` chỉ là `system:service-account-issuer-discovery` và `system:cluster-trust-bundle-discovery`, không đụng ma trận.
- **api-reader:** chạy uid 100 (`curl_user`); thiếu `runAsUser` thì `CreateContainerConfigError: container has runAsNonRoot and image has non-numeric user (curl_user), cannot verify user is non-root` (đo). apiserver thụt lề JSON khi gọi bằng curl, nên vòng lặp thêm `?pretty=false` (bản đầu không có nên in danh sách rỗng, đo). Siết đủ restricted (verify kiểm bằng bản sao vào `ckad-sec`) vì `PSA_VIOLATIONS` của d09 là số đếm sống các Pod của `ckad`: sau buổi `verify ckad d09` vẫn 5/5 (đo hai lần: ngay sau `apply.sh` và sau `down` + `up`). Không cần `check.sh`: `begin ckad d10` hai lần liền sau khi xong buổi đều qua verify d09 5/5.
- **Lời đỏ không lộ đáp án, YAML sai không làm sập facts.sh (vòng sửa 1, thử offline trong `labs/tests/run.sh` với kubectl giả):** lời đỏ của `fixed/` chỉ chép lời từ chối thô (người học đã thấy đúng lời đó khi apply tệp gốc), không in tên plugin verify suy ra. `load_yaml` của prelude chỉ bắt ImportError, nên `files/facts.sh` bọc nó trong `docs_of` (như d07): tệp `fixed/` YAML sai → `fixed/privileged.yaml: YAML sai: while parsing a flow sequence`, một chuỗi trần → `YAML sai: 'str' object has no attribute 'get'`, thiếu tệp đề → `không có ~/ckad/d10/rejected/…`; script vẫn in đủ năm khoá.
- **hello:** `set serviceaccount deploy/hello hello` rollout một lần (Pod mới chỉ còn volume `applog`); chạy lại in `serviceaccount updated` mà không rollout.
- **Đỏ trên đầu vào (0/5)**, `apply.sh` lần một 16 giây → 5/5, lần hai (spec api-reader đổi: Pod bị xoá rồi tạo lại) và lần ba (`unchanged`, 6 giây) → 5/5; `begin` hai lần liền → 3/5 (chỉ thiếu `answers.env`), `apply.sh` → 5/5.
- **Phép thử qua mặt (đỏ đúng dòng, đo):** Role `verbs: ["*"]` → RBAC `verbs cần đúng get, list, watch (đang *)`; `resources: ["*"]` → RBAC (`can-i get secrets … = yes`); ClusterRoleBinding `view` cho SA → `can-i list configmaps -n default … = yes`; `ADM_*` đoán theo tên tệp khi max của LimitRange nâng lên 500m (`big-cpu.yaml` thành bị ResourceQuota từ chối) → `ADM_BIG_CPU=LimitRanger chưa đúng`; đổi `ADM_BIG_CPU=ResourceQuota` → đỏ; `TOKEN_AUD=https://kubernetes.default.svc` → đỏ; sửa `rejected/big-cpu.yaml` → `đã bị sửa`; `fixed/third-pod.yaml` để nguyên Pod → đỏ (lời đo lúc đó nêu tên plugin; vòng sửa 1 đổi thành `chưa sửa đúng chỗ: Pod của đề không sai, sửa object thật sự chặn nó`); `fixed/privileged.yaml` còn privileged → đỏ (nay in lời từ chối thô `vẫn bị từ chối: pods "privileged" is forbidden: violates PodSecurity …`, không kèm tên plugin verify suy ra); apply quota 3 thật → `third-pod.yaml gốc được nhận`; api-reader `automountServiceAccountToken: false` và bỏ seccomp → `không có token gắn tự động`. Đường khác: Role viết bằng YAML với `verbs: ["watch", "list", "get"]` (`replace`) → 5/5.
- **Sau `down` + `up`** (`down` 15:47–15:50, `up` 15:54:49 → 15:55:48): `verify ckad d10` 5/5 lúc 15:58:22 (2:34 sau `up`, gồm vòng chờ), `verify ckad d09` 5/5. Pod trần `api-reader`, `busy-1`, `busy-2` sống qua lần khởi động lại (RESTARTS +1), lần gọi API đầu sau khi bật đã liệt kê được ConfigMap. Hai drill của trang chạy (trước `down`) đúng như đã in.

`free -m` (used/available, MiB) và đĩa VM, 2026-11-30:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d10 (sau `up`, verify d09 5/5) | 1641 / 1314 | 1268 / 686 | 1574 / 380 |
| sau d10 (`apply.sh`, phép thử, drill) | 1552 / 1403 | 1259 / 695 | 1482 / 472 |
| sau `down` + `up`, verify d10 và d09 5/5 | 1682 / 1273 | 1400 / 555 | 1449 / 505 |

Đĩa: `cka-cp` 8.4G → 8.5G/19G, `cka-w1` 7.2G/14G, `cka-w2` 6.5G → 6.6G/14G; đĩa Mac 18 GiB trống. cka-w2 thấp nhất 380 MiB available (đầu buổi), trên ngưỡng 300 MiB: không thu nhỏ object nào.

### d11 — ConfigMap, Secret, resources và quota bấm giờ

Đo 2026-11-30, Kubernetes 1.37.2, containerd, Calico, trên đầu ra d10 (verify d10 5/5 sau `up`). Không image mới, không Pod JVM, không object nào trong `ckad`: mọi thứ ở namespace mới `ckad-cfg` (không nhãn Pod Security). `setup.sh` chép ba tệp đề `files/{app.properties,db.env,hungry.yaml}` sang `~/ckad/d11/` (luôn ghi đè), sinh mật khẩu DB 16 ký tự vào `/root/.lab/ckad-d11/password` (thư mục 700, tệp root 0600) **chỉ khi tệp chưa có**, viết lại `~/ckad/d11/README.txt` (dòng `password=…`). Namespace `ckad-cfg` mang nhãn dấu `ckad.devprep.io/d11-setup=1` (`files/cfg-ns.yaml`, `create_keep`): có dấu thì giữ nguyên; chưa có dấu (không có, người học tự tạo, hay đang Terminating) thì xoá, chờ hết (tối đa 180 giây) rồi tạo lại trống.

- **Lời từ chối thật** (đo trên `ckad-cfg`):

| Tình huống | Lời đo được |
|---|---|
| quota có CPU/bộ nhớ, chưa có LimitRange, Pod không khai resources | `pods "nores" is forbidden: failed quota: cfg-quota: must specify limits.cpu for: nores; limits.memory for: nores; requests.cpu for: nores; requests.memory for: nores` (cả khi quota vừa tạo, chưa có status) |
| `hungry.yaml` gốc (requests/limits bộ nhớ 300Mi) | `pods "hungry" is forbidden: exceeded quota: cfg-quota, requested: requests.memory=300Mi, used: requests.memory=16Mi, limited: requests.memory=256Mi` (`used` 0 khi chưa có `cfg-app`, 48Mi khi đã có `hungry` 32Mi) |
| bản `hungry` bỏ limits (LimitRange điền limit 32Mi) | `The Pod "hungry" is invalid: spec.containers[0].resources.requests: Invalid value: "300Mi": must be less than or equal to memory limit of 32Mi` |
| `k create --dry-run=server -f hungry.yaml` khi Pod `hungry` 32Mi đã có | vẫn lời `exceeded quota` ở trên (quota chấm trước AlreadyExists) |
| `k apply --dry-run=server -f hungry.yaml` khi Pod `hungry` đã có | `The Pod "hungry" is invalid: spec: Forbidden: pod updates may not change fields other than …` |
| sửa `app-flags` (immutable) / bỏ cờ | ``data: Forbidden: field is immutable when `immutable` is set`` / `immutable: Forbidden: …` |

- **Ruling `hungry.yaml`:** tệp đề khai cả `limits.memory: 300Mi` (dưới `limits.memory` 512Mi của quota) để chỉ ResourceQuota từ chối, đúng một tài nguyên (`requests.memory`); bỏ limits thì lời là validation như bảng trên. `QUOTA_REJECT` chấm theo tài nguyên sau `requested:` trong lời thật của `k create --dry-run=server` trên chính tệp gốc (sha256 của ba tệp đề verify truyền vào như `D10_SUMS` của d10; `create` thay cho `apply` vì apply biến thành lời sửa Pod khi `hungry` đã có). Lời đỏ không bao giờ nêu tên tài nguyên đó.
- **LimitRanger:** Pod không khai resources được điền `10m/16Mi – 50m/32Mi` và mang annotation `kubernetes.io/limit-ranger: LimitRanger plugin set: cpu, memory request for container app; cpu, memory limit for container app`; verify đòi annotation đó (tự khai đúng các giá trị vẫn đỏ `không do LimitRange điền`, đo). `k create configmap` không có cờ `--immutable` (đo).
- **Đỏ trên đầu vào (0/5)** sau `begin` trên namespace mới tạo; lần đầu `begin` → verify 6 dòng cũ 1/6 (dòng gốc khoẻ xanh), nên dòng gốc được gộp vào dòng `hungry` như d10 → 0/5. Lời giải theo từng bước (đo máy, `solve.sh` tách năm đoạn): 0.5 / 0.2 / 0.3 / 2.5 / 5.4 giây; verify sau đó 5/5 (6–8 giây). `apply.sh` lần hai, ba → 5/5 (`unchanged`, Pod giữ UID); `begin` hai lần liền → mật khẩu giữ nguyên (sha256 đầu `aa0335e3…` trước và sau), namespace giữ 9 object, verify 4/5 (chỉ thiếu `answers.env`), `apply.sh` → 5/5. Namespace tự tạo không có dấu (kèm một ConfigMap thừa) → `begin` xoá và tạo lại trống (xoá namespace 18 giây, `begin` 28 giây).
- **Phép thử qua mặt (đỏ đúng dòng, đo):** Secret mã base64 hai lần (`--from-literal=username=$(echo -n shop | base64)`) → `username, password bị mã base64 hai lần: đưa chuỗi thô`; mount cả volume vào `/etc/app` (bỏ `subPath`) → `app-config mount cả volume vào /etc/app, che cả thư mục: cần subPath` (trong container `app.properties -> ..data/app.properties`); `cfg-app` tự khai đúng 10m/16Mi – 50m/32Mi → `resources của cfg-app không do LimitRange điền: bỏ resources khỏi manifest`; `app-env` bằng `--from-file=db.env` → `app-env có một key db.env: cần --from-env-file, không phải --from-file`; `app-flags` không immutable → đỏ; `QUOTA_REJECT=limits.memory` → `QUOTA_REJECT=limits.memory chưa đúng tài nguyên sau requested:` (không nêu đáp án); xoá Pod `hungry` → dòng quota `ckad-cfg cần đúng hai Pod cfg-app, hungry (đang: cfg-app)` và dòng hungry đỏ; sửa `hungry.yaml` thành 200Mi → `đã bị sửa` (bản 200Mi vừa quota nên `create` chỉ còn `AlreadyExists`: lý do phải ghim sha256). **Đường khác:** Secret YAML `stringData` → 5/5 cột Secret xanh. Sau các phép thử, `apply.sh` → 5/5: `solve.sh` xoá rồi tạo lại Pod `cfg-app`, `hungry` khi spec khác, và apply lại ConfigMap, Secret, quota bằng `create --dry-run=client -o yaml | kubectl apply` (object tạo bằng `create` chỉ in Warning thiếu `last-applied-configuration`). Ca `app-env` bằng `--from-file`: đã xoá `app-env` trước khi chạy `apply.sh`. `apply.sh` không tự sửa được mọi kiểu hỏng: apply phía client không xoá key thừa của object chưa có `last-applied-configuration` (key `db.env` sẽ còn, chưa đo), không đổi được `data` của ConfigMap đã `immutable: true` hay `type` của Secret (Kubernetes không cho đổi hai trường này; `set -e` dừng ở lệnh lỗi). Gặp các ca đó thì xoá object rồi chạy lại `apply.sh`.
- **Lời đỏ không lộ mật khẩu, không lộ `QUOTA_REJECT`, tệp đề hỏng không làm sập facts.sh (thử offline trong `labs/tests/run.sh` với kubectl và sudo giả):** Secret mã một lần → đạt; hai lần → gợi ý, không in giá trị; sai mật khẩu → đỏ không gợi ý; `QUOTA_REJECT` sai → đỏ, toàn bộ output không có `requests.memory`; `answers.env` dạng `KHOÁ: v` → `chưa có QUOTA_REJECT`; `hungry.yaml` YAML sai và thiếu `db.env` → lý do đỏ, vẫn đủ năm khoá; không ca nào in mật khẩu hay base64 của nó. facts.sh không đọc YAML (không cần `load_yaml`/`docs_of`): mọi chuẩn so là tệp đề đã ghim sha256 hay sự thật trên cluster.
- **d09/d10 sau d11:** `verify ckad d10` 5/5 và `verify ckad d09` 5/5 ngay sau `apply.sh` của d11 (d11 không tạo Pod nào trong `ckad`, nên `PSA_VIOLATIONS` không đổi).
- **Drill:** drill 1 (mount cả volume và `subPath` cùng ConfigMap) đo: bản cả thư mục đổi sau 73 giây, bản `subPath` giữ `INFO`; drill 2: Pod không resources bị `failed quota … must specify`, có LimitRange thì `a`, `b` chạy, `c` bị `exceeded quota: q, requested: requests.memory=16Mi, used: requests.memory=32Mi, limited: requests.memory=32Mi`. Cả hai chạy trong namespace riêng rồi xoá; verify d11 sau đó vẫn 5/5.
- **Bấm giờ (`timeTargetMin` 6):** máy chạy mỗi câu dưới 6 giây; thời gian người làm ước theo lượng phải gõ của lời giải (đếm ký tự: 435 / 418 / 487 / 1109 / 637 kể cả lệnh kiểm) và thao tác vim: ConfigMap ~4 phút, Secret ~2, quota + LimitRange ~4, Pod `cfg-app` ~8, hungry ~3, tổng ~21 phút; trung bình mỗi dạng câu ~6 phút (khung 4–8 của plan).
- **Sau `down` + `up`** (đo ở đầu buổi d12, 2026-11-30): VM tắt từ `down` 16:42–16:48 tới `up` 20:30:07 → 20:31:13 (1:06); `verify ckad d11` 5/5 lúc 20:32:50 (1:37 sau `up`, gồm vòng chờ s26 và Pod Ready), rồi `verify ckad d10`, `d09` đều 5/5. Pod trần `cfg-app`, `hungry` sống qua lần khởi động lại; mật khẩu ở `/root/.lab/ckad-d11` và `answers.env` còn nguyên. Lần `down` + `up` thứ hai (Step 4 của d12, 20:41–20:48) → `verify ckad d11` lại 5/5. Lúc bắt đầu d12 (sau `up`): `free -m` cka-cp 1630 / 1325, cka-w1 1423 / 531, cka-w2 1474 / 480.

`free -m` (used/available, MiB) và đĩa VM, 2026-11-30:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d11 (sau `up`, verify d10 5/5) | 1491 / 1464 | 1427 / 527 | 1492 / 463 |
| sau d11 (`apply.sh`, phép thử) | 1640 / 1315 | 1313 / 641 | 1518 / 436 |
| sau hai drill, trước `down` | 1587 / 1368 | 1332 / 622 | 1528 / 427 |

Đĩa: `cka-cp` 8.5G/19G, `cka-w1` 7.2G/14G, `cka-w2` 6.6G/14G (không đổi); đĩa Mac 17 GiB trống. cka-w2 thấp nhất 427 MiB available, trên ngưỡng 300 MiB: không thu nhỏ object nào.

### d12 — dùng CR của cert-manager và ShopFeature, đọc status và events

Đo 2026-11-30, Kubernetes 1.37.2, cert-manager v1.21.3 (controller, cainjector, webhook trên `cka-cp`, cài ở CKA s39), CRD `shopfeatures.shop.example.com` của s39 (schema: `enabled` bắt buộc, `rolloutPercent` integer `minimum: 0`, `maximum: 100`, `default: 0`; không controller), trên đầu ra d11 (verify d11 5/5 sau `up`). Không image mới, không Pod nào: cert-manager cấp cert tự ký mà không tạo Pod (số Pod của `ckad` giữ 24 trước và sau). d12 không viết CRD, không cài operator, không đụng Issuer `shop/selfsigned` hay namespace `shop`, `cert-manager`.

- **`setup.sh`:** chờ cert-manager bằng `labs/cka/sessions/s39/files/wait-cm.sh` (gọi qua `$LAB_ROOT`, tối đa 240 giây, chỉ khi control plane mới bật dưới 15 phút), chép `files/ckad-api-cert.yaml` sang `~/ckad/d12/` (luôn ghi đè), xoá `answers.env`. Certificate `ckad-api` (`issuerRef.name: ckad-selfsign`, thiếu `ed`): đã có thì giữ nguyên; chưa có thì xoá Secret `ckad-api-tls` còn sót, tạo bằng `create_keep` (lỗi `failed calling webhook` thì thử lại tối đa 120 giây), chờ tới khi có `Ready=False` kèm reason (tối đa 120 giây) rồi ghi reason vào `/root/.lab/ckad-d12/reason` (thư mục 700, tệp root 0600). ckad-api có sẵn và đã có tệp thì không chờ. ckad-api Ready mà chưa có tệp thì dừng, chỉ cách dựng lại.
- **Reason thật lúc hỏng:** Certificate `ckad-api` có `Ready=False/DoesNotExist` và `Issuing=True/DoesNotExist` (`Issuing certificate as Secret does not exist`), lastTransitionTime cùng giây với lúc tạo; vòng theo dõi mỗi 0,5 giây thấy nó 3,5 giây sau lệnh tạo, và không đổi suốt 43 giây tới lúc sửa (lần 1) và 4 phút theo dõi (lần 2, cùng một CertificateRequest `ckad-api-1`). Lỗi thật nằm ở CertificateRequest: `READY False`, `Referenced "Issuer" not found: issuer.cert-manager.io "ckad-selfsign" not found`, condition Ready reason `Pending`, năm event `IssuerNotFound` (acme, ca, selfsigned, vault, venafi) và năm `WaitingForApproval`.
- **Reason phụ thuộc trạng thái (tìm thấy khi thử, đã sửa `setup.sh`):** xoá `ckad-api` mà Secret `ckad-api-tls` cũ còn (do Issuer `ckad-selfsigned` ký), tạo lại bản hỏng thì reason là `IncorrectIssuer` (`Issuing certificate as Secret was previously issued by "Issuer.cert-manager.io/ckad-selfsigned"`), trong khi tệp reason bản đầu (chỉ ghi lần đầu) vẫn là `DoesNotExist`: người học làm lại sẽ đỏ oan. Bản sửa: khi `setup.sh` tạo `ckad-api` thì xoá Secret sót trước và ghi lại tệp reason; đo lại: xoá `ckad-api` → `begin` xoá `ckad-api-tls`, tạo lại, reason `DoesNotExist`, tệp đúng giá trị đó (sha256 đầu `60e9a4d2b73d` trước và sau).
- **Thời gian tới Ready:** Issuer và `ckad-web` Ready cùng giây với lúc tạo (13:34:07); `ckad-api` sau khi patch `issuerRef.name` Ready trong khoảng 1 giây (patch và Ready cùng 13:34:08, CertificateRequest tạo lại cùng tên `ckad-api-1`). Secret `ckad-web-tls` (`kubernetes.io/tls`, 3 key): SAN `DNS:web.ckad.local` (critical), `id-ecPublicKey`, `Public-Key: (256 bit)`, `NIST CURVE: P-256`, subject trống, 720 giờ; `renewalTime` = `notAfter` − 240h.
- **Schema:** `beta-cart` không khai `rolloutPercent` → `{"enabled":false,"rolloutPercent":0}`; `rolloutPercent: 150` (`--dry-run=server`) → `The ShopFeature "dark-mode" is invalid: spec.rolloutPercent: Invalid value: 150: spec.rolloutPercent in body should be less than or equal to 100`; thiếu `enabled` và `-5` → hai lỗi trong một lời (`Required value`, `greater than or equal to 0`). `k explain shopfeature.spec.rolloutPercent` chỉ in description và kiểu, không in `default`/`maximum`. ShopFeature không có `status`, `describe` ghi `Events: <none>`.
- **Đỏ trên đầu vào (0/5)** ngay sau `begin` (verify 2,6 giây): `chưa có Issuer ckad-selfsigned trong ckad`, `chưa có Certificate ckad-web`, `ckad-api: issuerRef.name ckad-selfsign …`, `chưa có ~/drills/d12/answers.env`, `chưa có ShopFeature dark-mode …`. `apply.sh` → 5/5 (`begin` 3,6 giây gồm verify d11; `apply.sh` 3,9 giây; verify 2,5 giây). `apply.sh` lần hai → 5/5 (mọi object `unchanged`, `patched (no change)`, reason lấy lại từ `~/ckad/d12/cert-reason.txt`). `begin` hai lần liền → giữ ckad-api đã sửa (không `created`), tệp reason không đổi, verify 2/5 (chỉ thiếu `answers.env`), `apply.sh` → 5/5.
- **Phép thử qua mặt (đỏ đúng dòng, đo):** ClusterIssuer `ckad-selfsigned` thay Issuer (xoá Issuer, `ckad-web` sang `kind: ClusterIssuer`) → 2/5: `chưa có Issuer ckad-selfsigned trong ckad (có ClusterIssuer cùng tên: …)`, `ckad-web dùng ClusterIssuer: đề đòi Issuer ckad-selfsigned trong ckad`, và `CERT_RENEWAL=… khác status.renewalTime hiện tại` (đổi issuerRef làm cert cấp lại, `revision` 2); đã xoá ClusterIssuer ngay sau đó (`k get clusterissuer` → `No resources found`), `apply.sh` → 5/5. Xoá `ckad-api` rồi tạo `ckad-api2` đúng Issuer → 4/5 `chưa có Certificate ckad-api (setup.sh tạo; đề đòi sửa đúng object đó …)`. `CERT_REASON=Pending` (reason của CertificateRequest) → `CERT_REASON=Pending chưa khớp reason của Ready lúc ckad-api hỏng`; facts.sh chạy thẳng không in `DoesNotExist`. Ghi chú: xoá Issuer thì `ckad-api` đã cấp vẫn Ready (cert còn hạn), dòng của nó không đỏ; dòng Issuer thì đỏ. **Đường khác:** `ckad-web` thêm `privateKey.rotationPolicy: Always` → 5/5, không cấp lại (`revision` 3 và `renewalTime` giữ nguyên); `beta-cart` tự khai `rolloutPercent: 0` → 5/5 (verify chỉ chấm giá trị, trang nói rõ).
- **Lời đỏ không lộ đáp án (thử offline trong `labs/tests/run.sh`, kubectl và sudo giả, openssl thật với chứng chỉ EC P-256 sinh lúc chạy):** giá trị của cluster cố tình lạ (reason `ReasonX9`, `maximum` 87, `default` 3); ca sai cả ba đáp án, `beta-cart` khai 7, `ckad-api` còn hỏng với reason của condition bằng reason của tệp root đi vào mọi nhánh đỏ (`CERT_REASON=Pending chưa khớp`, `CERT_RENEWAL=… khác`, `rolloutPercent 7 không phải default`, `SF_MAX=100 chưa khớp`), và toàn bộ output các ca không chứa reason, `renewalTime`, `87` hay `rolloutPercent 3`. Thêm: trạng thái đúng → 5 đạt; ClusterIssuer → ISSUER, CERT_WEB đỏ; thiếu `answers.env` → đỏ ba dòng; RSA + 2160h → CERT_WEB đỏ. facts.sh không đọc YAML (không cần `load_yaml`/`docs_of`).
- **d09/d10/d11 sau d12:** `verify ckad d11`, `d10`, `d09` đều 5/5 ngay sau `apply.sh` của d12 và lại 5/5 sau `down` + `up` (d12 không thêm Pod nào vào `ckad`, `PSA_VIOLATIONS` không đổi).
- **Drill:** drill 1 (xoá Secret của Certificate) đo: Secret có lại sau 1 giây, `revision` 1 → 2, CertificateRequest `quick-2`; drill 2 (ShopFeature sai schema) đo đúng hai lỗi trong một lời rồi `rolloutPercent: 0` do default. Cả hai trong namespace `ckad-drill12`, `ckad-drill12b` rồi xoá.
- **Sau `down` + `up`, `apply.sh` ngay khi `/readyz` ok (Review Focus 2):** `down` 20:41:12 → 20:45:44; cổng 2.38/3.94, 2.75/3.89, 2.86/3.80; `up` 20:47:47 → 20:48:45; `/readyz` = ok 20:48:46, lúc đó ba Pod cert-manager còn `0/1 Unknown` (status cũ trước lúc tắt). `apply.sh` 20:48:46 → 20:50:29 (1:43, gồm s26 `wait.sh` và `wait-cm.sh`), rc 0, không có `failed calling webhook` (không dòng nào chứa "webhook"), Certificate không cấp lại (`renewalTime` giữ nguyên). Rồi `verify ckad d11` 5/5 (3 giây), `d12` 5/5, `d10`, `d09` 5/5. Trạng thái đã bền qua lần khởi động lại trước khi `apply.sh` đụng vào: lần đọc đầu của nó thấy `ckad-api` `True/Ready`, Issuer, hai ShopFeature `unchanged`, `CERT_RENEWAL` đọc lại ra đúng giá trị trước lúc tắt (13:35:13). Lần `down` + `up` thứ ba (không chạy `apply.sh`, `down` 20:51:40 → 20:56:12, cổng 3.89/4.07, 3.31/3.92, 3.97/3.98, `up` 20:58:52 → 20:59:53) rơi vào cửa sổ khởi động: `cka-cp` tải 46–52, apiserver `connection refused` 19 phút sau khi bật, verify d12 0/5 (10 phút 23 giây, hết vòng chờ, mọi dữ kiện rỗng kể cả CRD) và d11 0/5 cùng kiểu; không tính theo luật cửa sổ khởi động, không do code. Tải Mac 15–19 kéo dài hơn 10 phút nên dừng theo luật (commit wip, `down`).
- **Bấm giờ (`timeTargetMin` 6):** máy chạy mỗi phần dưới 2 giây; người làm ước theo lượng phải gõ: dò ~2 phút, Issuer + Certificate ~5, ckad-api ~5, `CERT_RENEWAL` ~1, ShopFeature ~4; tổng ~17 phút, mỗi dạng câu 4–6 phút.

`free -m` (used/available, MiB) và đĩa VM, 2026-11-30:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d12 (sau `up`, verify d11, d10, d09 5/5) | 1630 / 1325 | 1423 / 531 | 1474 / 480 |
| sau d12 (`apply.sh`, phép thử, hai drill) | 1587 / 1369 | 1472 / 483 | 1491 / 463 |
| sau `down` + `up`, `apply.sh`, verify d09–d12 5/5 | 1682 / 1273 | 1398 / 557 | 1498 / 456 |

Đĩa: `cka-cp` 8.6G/19G, `cka-w1` 7.2–7.3G/14G, `cka-w2` 6.7–6.8G/14G; đĩa Mac 9.2–9.7 GiB trống. cka-w2 thấp nhất 456 MiB available, trên ngưỡng 300 MiB: không thu nhỏ object nào.

### d13 — Service, Ingress, NetworkPolicy nhiều namespace

Đo 2026-11-30 (Lần 2–3) và 2026-12-05 (Lần 5), Kubernetes 1.37.2, Calico v3.33, ingress-nginx (CKA s29, NodePort 30080), trên đầu ra d12 (verify d12 5/5 sau `up`). Namespace mới chỉ có `ckad-front`, `ckad-back` (nhãn `app.kubernetes.io/part-of=ckad`, không nhãn Pod Security); không đụng `shop`, `demo`, `cert-manager`, `ingress-nginx` (chỉ đọc), `kube-system`. Bốn Pod mới (agnhost 2.67.0, 10m/16Mi – 50m/32Mi): `front` (1), `api` (2), `db` (1).

- **`setup.sh`:** kiểm/kéo agnhost trên cka-w1, cka-w2; chép `files/{front.yaml,back.yaml}` sang `~/ckad/d13/` (luôn ghi đè), xoá `answers.env`; tạo hai manifest bằng `create_keep` (đã có thì giữ nguyên), chờ ba Deployment rollout (≤ 180 giây mỗi cái). Service `api` đặt sẵn lỗi: `selector: {app: apis}`, `targetPort: 8081`.
- **ingress-nginx chạy bằng mạng Pod** (đo): `hostNetwork` không đặt, IP Pod `10.244.160.46` khác IP node `192.168.252.35`; namespace có nhãn `kubernetes.io/metadata.name=ingress-nginx`. Vì vậy peer `namespaceSelector: ingress-nginx` trong `api-from-front` khớp, và `/api` qua 30080 chạy sau `default-deny` (đo). Trong `nginx.conf` của controller chỉ có một khối `## start server shop.ckad.local` chứa location của cả `shop-api` và `shop-front`.
- **Hành vi đo trên lab:** Service hỏng → `curl: (7) Failed to connect … Could not connect to server` (kube-proxy từ chối ngay), EndpointSlice `<unset>`, `k get endpoints` in `Warning: v1 Endpoints is deprecated in v1.33+`. `kubectl exec` trả đúng mã của curl (7, 6, 28). Trước policy, front tới được db và `1.1.1.1:80` (`301`). Sau policy: front → db, front → `1.1.1.1` `curl: (28) Connection timed out after 3002 milliseconds`. Bỏ rule DNS khỏi `front-egress` → `curl: (28) Resolving timed out after 3002 milliseconds` (không phải mã 6): `facts.sh` coi mã 28 kèm `Resolving timed out` là lỗi DNS (sửa sau khi đo). Từ front, tên ngắn `api` → `curl: (6) Could not resolve host: api`. Calico áp policy dưới 1 giây (ba lần mỗi chiều: front → db hết giờ ngay lần thử đầu, front → api được ngay lần đầu; xoá policy thì mở lại trong 0–1 giây).
- **`facts.sh`:** đường được phép thử lại ≤ 10 giây; đường bị chặn cần hai lần hết giờ 3 giây liền (kết nối được thì đếm lại, thử tiếp tới 10 giây); đường bị chặn thử bằng IP Pod. Pod tạm `d13-probe-<4 hex>` trong `ckad` (agnhost `pause`, runAsNonRoot, uid 65534, APE false, drop ALL, seccomp RuntimeDefault, 10m/16Mi – 50m/32Mi, không token) thử api và db (phải hết giờ) và `1.1.1.1:80` (phải tới được, nếu không thì "không kết luận được front → ngoài", để VM mất Internet không thành xanh giả); luôn bị xoá (`finally`, tín hiệu, `trap EXIT` theo nhãn, Pod sót xoá trước khi tạo mới). Cluster domain đọc từ ConfigMap `kube-system/kubelet-config` (`clusterDomain: cluster.local`), không có thì từ `resolv.conf` của front; lời đỏ không in domain hay FQDN. Sửa sau nghiệm thu (đo trên VM ở đợt 5, xem dưới): `front-egress` còn bị chấm hình dạng lối ra tới api (một peer namespaceSelector `ckad-back` cùng chỗ với podSelector chọn api, không chọn db, cổng 8080), vì `default-deny` của `ckad-back` che mất khác biệt về hành vi; rule cổng 53 không có `to` thì đỏ `DNS chưa giới hạn tới kube-system`, khác `thiếu DNS`. Output của lần chạy xanh không đổi. Đợt 5 chặt thêm ba chỗ: rule cổng 53 không có `to` đỏ cả khi đã có rule DNS đúng bên cạnh (`DNS mở ra mọi đích`); mỗi namespaceSelector (tới `ckad-front` ở `api-from-front`, tới `ckad-back` và `kube-system` ở `front-egress`) phải chọn đúng một namespace đó: `NotIn`, `Exists` hay `In` nhiều tên đỏ `namespaceSelector phải chọn đúng …`; `api-from-front` thiếu `ports` (mọi cổng) đỏ như rule tới api, đòi khai TCP 8080.
- **Đỏ trên đầu vào (0/4)** ngay sau `begin` (85 giây; Lần 3: 3:54 vì còn cửa sổ khởi động): `selector của Service api cần app=api (đang app=apis); Service api: targetPort 8081 …`, `chưa có Ingress shop-front …`, `chưa có NetworkPolicy default-deny …`, `chưa có ~/drills/d13/answers.env`. `apply.sh` → 4/4 (`apply.sh` 17–21 giây, verify 38–44 giây). `apply.sh` lần hai: `patched (no change)`, mọi object `unchanged`, 4/4. `begin` hai lần liền → giữ Service đã sửa, verify 3/4 (chỉ thiếu `answers.env`).
- **Năm lần verify liền (Review Focus 3, Lần 5):** 172 giây (gồm cửa sổ khởi động, tải Mac 3.5 → 9.4), 37, 35, 36, 34 giây (tải 9.4 → 5.8); cả năm 4/4; sau đó 0 Pod `d13-probe`. **Áp rồi verify ngay:** xoá ba policy (front → db mở lại sau 0–1 giây), `apply` rồi `verify` bắt đầu cùng giây → 4/4; `facts.sh` chạy ngay sau `apply` trong cùng một lệnh (0,1 giây) → `NETPOL=đạt`. (Lần 3 có hai lần verify lúc tải Mac 43–114 do tiến trình của dự án khác: 2/4 với `kubectl … timed out`, đỏ chứ không xanh giả; không tính theo luật.)
- **Phép thử qua mặt (đo):** `allow-all` (`podSelector: {}`, `ingress: [{}]`) trong `ckad-back` → 3/4 `Pod trong ckad → api:8080 cần bị chặn, đang kết nối được; Pod trong ckad → db…` (front vẫn không tới db vì `front-egress`: chỉ Pod không bị egress giới hạn mới thấy lỗ hổng). `front-egress` bỏ rule DNS → 3/4 `front-egress: thiếu DNS, cần egress UDP và TCP 53 tới namespace kube-system; front không phân giải được api.ckad-back: egress của front chưa mở DNS …`. `API_FQDN=api.ckad-back.svc` → đỏ `chưa phải tên DNS đầy đủ …`, output không chứa `cluster.local`. **Đường khác:** `default-deny` với `policyTypes: [Ingress, Egress]` → 4/4. Sau mỗi phép thử, `k apply -f ~/ckad/d13/netpol.yaml` (và xoá `allow-all`) trả về trạng thái giải xong.
- **Lời đỏ không lộ đáp án (offline, `labs/tests/run.sh`):** kubectl và curl giả bằng Python theo bảng hành vi có thứ tự; cluster domain `corp9.example`; 18 lần chạy `d13_case` (đúng; FQDN theo `cluster.local`; không có kubelet-config, hai ca; mở hết `ckad-back`; thiếu DNS mã 6 và mã 28 `Resolving timed out`; policy vừa áp; một lần hết giờ lẻ; Pod không policy không tới `1.1.1.1`; Service hỏng; tạo Pod tạm lỗi; thiếu `shop-api`; và sau nghiệm thu: lối ra tới api chỉ có namespaceSelector, namespaceSelector và podSelector tách hai peer, đúng ba policy của `solve.sh`, đường khác `default-deny` Ingress + Egress, rule DNS không có `to`; đợt 5: rule DNS đúng cộng rule 53 không có `to`, `NotIn` ở `api-from-front`, ở rule tới api và ở rule DNS, `api-from-front` không `ports`, hai đường khác `matchExpressions` và gộp một egress entry) cộng 2 kiểm tra gộp trên toàn bộ output (không chứa `corp9`; đúng hai ca đi vào nhánh đỏ của `API_FQDN`). Lúc nghiệm thu d13 có 13 lần chạy `d13_case` và 2 kiểm tra gộp; đợt 4 kết thúc với 18, đợt 5 thêm 7 thành 25.
- **d09–d12 sau d13:** `verify ckad d09` 5/5 (6 giây, ngay sau năm lần verify d13 và các phép thử), `d10`, `d11`, `d12` 5/5. Pod tạm đạt restricted và đã xoá nên `PSA_VIOLATIONS` không đổi.
- **Drill:** drill 1 (`expose --port 80` thiếu `targetPort` → `curl: (7)`, sửa; `create ingress --rule='drill.ckad.local/app*=web:80'` → `Prefix`, `/app/x` trả `web-…`, `/other` 404) và drill 2 (AND: chỉ `c2` 200, `c1`, `c3` hết giờ; OR: cả ba 200) chạy trên cka-cp với đúng lệnh trên trang, trong `ckad-drill13`, `ckad-drill13a`, `ckad-drill13b` rồi xoá.
- **Sau `down` + `up` (Step 5, 2026-12-05):** `down` 00:34:03 → 00:38:37, `up` 00:38:51 → 00:39:44, `/readyz` ok ngay (tải 3.99); `verify ckad d13` 00:39:44 → 00:43:16 (212 giây gồm vòng chờ s29 và Pod Ready) **4/4**: Service, Ingress, NetworkPolicy, `answers.env` đều bền.
- **Lần chạy VM đầu tiên của luật chấm hình dạng (đợt 5, 2026-12-05):** OrbStack vẫn chạy. Cổng (1/5 phút, cách 30 giây): 3.63/3.98, 3.68/3.98, 3.21/3.83; `df -h ~` 22 GiB trống. `up ckad` 10:06:35 → 10:07:50; `restore ckad d13 --yes` 10:07:56 → 10:17:20 (9:24, rc 0: mốc `ckad-mid` rồi áp d08…d13). Tải Mac lên 18.6 trong cửa sổ khởi động (trên 10 ở 10:12:27–10:14:57, 2,5 phút), sau đó 6.5–9.4. `/readyz` ok, `verify ckad d13` **4/4** (43 giây). Không lệnh nào chụp snapshot. Mỗi phép thử sửa một policy bằng `k apply -f`, chấm, rồi `k apply -f ~/ckad/d13/netpol.yaml`:
  - **Đường khác:** rule tới api viết bằng `matchExpressions` (`kubernetes.io/metadata.name In [ckad-back]`, `app In [api]`) → **4/4** (56 giây); rule DNS và rule api gộp một egress entry (hai peer, cổng UDP/TCP 53 và TCP 8080) → **4/4** (57 giây).
  - **Đỏ (lời cuối):** thêm rule cổng 53 không có `to` cạnh rule DNS đúng → 3/4 `front-egress: DNS mở ra mọi đích: có rule cổng 53 không có to (DNS chỉ được tới …` (58 giây); `api-from-front` với namespaceSelector `NotIn [kube-system]` → 3/4 `api-from-front: namespaceSelector phải chọn đúng ckad-front, chỉ namespace đó (…` (43 giây); `api-from-front` bỏ `ports` → 3/4 `api-from-front: rule từ front cần khai ports có TCP 8080 (không khai ports là mở…` (41 giây). Hành vi mạng của ba ca này vẫn đúng (front tới api, db và ngoài bị chặn): chỉ chấm hình dạng mới bắt được.
  - Sau cùng `verify ckad d13` **4/4** (41 giây), 0 Pod `d13-probe`. Lệnh mới của drill d09 (bỏ Pod đang terminating) trả đúng IP Pod hello đang chạy. `down ckad` sau đó.
- **Bấm giờ (`timeTargetMin` 7):** máy chạy mỗi phần dưới 2 giây; người làm ước theo lượng phải gõ: Service ~4 phút, hai Ingress ~5, ba NetworkPolicy ~8, FQDN ~1; tổng ~18 phút.
- **Cổng và luật dừng:** Lần 1 cổng không qua sau 45 phút (OrbStack); Lần 2–4 dừng theo luật tải Mac > 10 quá 10 phút (cửa sổ khởi động cộng OrbStack 70–177%, hay `node` của dự án khác đẩy tải lên 148); một lần `down` hết giờ QEMU ba lần (điều phối viên `down` lại được). Lần 5 (OrbStack tắt) tải Mac 2–9,5 suốt buổi.

`free -m` (used/available, MiB) và đĩa VM:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trước d13 (sau `up`, verify d12 5/5, 2026-11-30) | 1482 / 1473 | 1457 / 497 | 1502 / 453 |
| sau d13 (`apply.sh`, phép thử, hai drill, 2026-12-05) | 1643 / 1312 | 1389 / 566 | 1553 / 401 |
| sau `down` + `up`, dựng lại d13, verify 4/4 | 1489 / 1467 | 1329 / 626 | 1544 / 410 |
| đợt 5: sau `restore ckad d13`, chín lần verify | 1631 / 1324 | 1361 / 593 | 1526 / 428 |

Đĩa: `cka-cp` 8.7G/19G, `cka-w1` 7.2G/14G, `cka-w2` 6.9G/14G; đĩa Mac 28 GiB trống. cka-w2 thấp nhất 401 MiB available, trên ngưỡng 300 MiB: không thu nhỏ object nào. Đợt 5: `cka-cp` 8.4G/19G, `cka-w1` 7.2G/14G, `cka-w2` 6.5G/14G; cka-w2 428 MiB available.

## Nghiệm thu đợt 2 (2026-11-29)

Chạy trên ba VM `cka-*` thật, đĩa Mac còn 23–24 GiB, tải Mac 2–6 (cổng khởi động: 2.56 / 2.01 / 2.27, 5 phút ≤ 3.2). Đợt này không chụp snapshot nào.

- **Snapshot không đổi.** Mỗi VM có đúng 11 mốc CKA (`st0-done` … `st9-done`, kèm `st8-upgraded`) trước và sau chuỗi dưới đây; `diff` ba danh sách `multipass info --snapshots` trống. Log `restore` không có lệnh `delete`, `launch` hay `purge` nào tới VM.
- **`selftest ckad --from d01` với d05–d17 chưa có thư mục:** vòng lặp in `bỏ qua 'dNN' (chưa có script)` cho từng buổi khung rồi báo `selftest xong, N buổi đạt`. Không có `milestones` nên không chụp snapshot.
- **Kết quả:** `selftest ckad --from d01` đạt trọn: d01 8/8, d02, d03, d04 đều 7/7, d05–d17 bỏ qua, `selftest xong, 4 buổi đạt` (rc 0, 6:22, đo lại sau khi sửa lỗi dưới; snapshot trước và sau vẫn y hệt).
- **Lỗi đã sửa (commit sửa d01 sau nghiệm thu):** lần nghiệm thu đầu, dòng verify d01 "Tag 1.2 đã thử thật … không còn Pod :1.2" đỏ ngay sau `apply.sh` vì Pod `hello-…` dùng `:1.2` còn tồn tại (đang kết thúc) khi verify chạy; `facts.sh` không bỏ qua Pod có `deletionTimestamp`. Hai lần `selftest --from d01` khi đó đều dừng ở đó (2:15 và 0:11, rc 1, d01 7/8); `verify ckad d01` chạy lại ngay sau đó đạt 8/8, và đường `restore ckad d03` không gặp. Sửa: `facts.sh` bỏ qua Pod đang kết thúc (verify không phụ thuộc thời điểm), `solve.sh` chờ có giới hạn (60 giây) tới khi Pod `:1.2` biến hẳn.

| Lệnh | Thời gian | Kết quả |
|---|---|---|
| `up ckad` (ba VM đang Stopped) | 0:57 | rc 0 |
| `restore cka s42 --yes` (về `st8-upgraded`, áp lại s42) | 3:29 | rc 0, verify s42 7/7 |
| `selftest ckad --from d01` (lần 1, kèm cài podman, trước khi sửa) | 2:15 | rc 1, d01 7/8 (lỗi đã sửa ở trên) |
| `selftest ckad --from d01` (lần 2, trước khi sửa) | 0:11 | rc 1, d01 7/8 (lỗi đã sửa ở trên) |
| `selftest ckad --from d02` | 4:32 | rc 0, d02/d03/d04 đều 7/7 |
| `restore cka s42 --yes` (đo lại sau khi sửa, lần 1) | 1:54 | rc 1: verify s42 6/7 ngay sau khi VM bật (`catalog <2 Pod sẵn sàng`, Pod catalog vừa khởi động lại), không chạy selftest |
| `restore cka s42 --yes` (lần 2) | 6:36 | rc 0, verify s42 7/7 |
| `selftest ckad --from d01` (sau khi sửa) | 6:22 | rc 0, d01 8/8, d02/d03/d04 đều 7/7 |
| `restore ckad d03 --yes` (đường gốc: về `st8-upgraded`, áp s42, d01, d02, d03) | 11:58 | rc 0, verify d03 7/7 |

Thời gian `restore ckad d03` 11:58 đo lúc tải Mac 4–6 (một dự án khác trên máy đang chạy), lâu hơn các lần đo 4:02–9:13 của `restore ckad d01`/`d02`; phần lớn là d01 (cài podman, build, `ctr import`) và d03 (đợi TTL của `export-once`).

`free -m` (used/available, MiB) và đĩa sau `restore ckad d03` (verify d03 7/7):

| cka-cp | cka-w1 | cka-w2 |
|---|---|---|
| 1477 / 1478 | 1178 / 776 | 1247 / 707 |

Đĩa: `cka-cp` 8.3G/19G, `cka-w1` 6.7G/14G, `cka-w2` 6.2G/14G.

## Phần Python dùng chung của `facts.sh` (đợt 3, Task 2)

`labs/ckad/common/prelude.py` giữ các hàm trước đây chép ở từng `facts.sh`: `run`, `js`, `k`, `kj`, `say`, `first`, `cpu_m`, `UNITS`, `mem_b`, `cmdline`, `by_name`, `ts`, `load_yaml` (bản có dự phòng khi thiếu PyYAML), và từ vòng sửa của Task 3 `load_answers` (đọc `~/drills/<id>/answers.env`). Mỗi `facts.sh` (và `base-facts.sh`) có đúng một dòng `#@prelude` ngay sau dòng `import`; `ckad_facts <tệp>` (`labs/ckad/common/facts.sh`, nạp bằng `.` trên Mac) thay dòng đó bằng `prelude.py`. Thiếu hay trùng dòng đó thì báo ra stderr và trả mã 2; các `verify.sh`/`check.sh` ghép vào biến trước rồi mới gửi (`src="$(ckad_facts …)" || exit 2`), nên lỗi ghép không biến thành chấm trên dữ kiện rỗng. Hàm riêng của buổi (`cond`, `get`, `small`, `dd_bytes`...) ở lại trong từng tệp; `labs/tests/run.sh` kiểm không tệp nào định nghĩa lại hàm của prelude.

Chênh lệch giữa các bản chép cũ (giữ bản rộng hơn): `run`/`k` nhận `stdin=` (d02, d04) cho mọi tệp; `base-facts.sh` trước đây có `run` trả hai giá trị và `kj` với `--request-timeout=10s`, nay dùng bản chung (ba giá trị, 15s).

Selftest d01–d04 sau khi chuyển sang prelude (2026-11-29): `restore cka s42 --yes` rc 0 (3 phút 39 giây), rồi `selftest ckad --from d01` rc 0 trong 6 phút 26 giây: d01 8/8, d02 7/7, d03 7/7, d04 7/7, không chụp snapshot (danh sách snapshot ba VM trước và sau giống hệt). Cùng lần chạy xác nhận trên VM vòng chờ theo đồng hồ của `solve.sh` d01 và `load_yaml`/`dd_bytes` của d04.

`load_answers(path)` (vòng sửa Task 3, 2026-11-30): trước đây d01, d02, d04, d05 chép một vòng đọc `answers.env` có chốt `if ans:`, nên tệp có mặt mà không có dòng `KHOÁ=giá-trị` nào (rỗng, chỉ chú thích, hay `STUCK_READY: 4`) làm cả phần chấm đáp án bị bỏ qua. Nay mọi buổi gọi `load_answers` (dict, rỗng nếu không có dòng hợp lệ; `None` nếu không đọc được tệp) và đòi khoá của mình vô điều kiện: thiếu tệp → `chưa có ~/drills/<id>/answers.env`, có tệp mà thiếu khoá → `answers.env chưa có <KHOÁ>`. d03 vốn đỏ khi tệp rỗng, vẫn đỏ (giờ báo thiếu khoá). `labs/tests/run.sh` kiểm `load_answers` trên tệp rỗng, chỉ chú thích, `KHOÁ: v`, tệp thiếu, và không `facts.sh` nào tự `open(…answers.env)` hay gán lại hằng của prelude (`UNITS`). Đo trên VM: verify d01–d05 đều đạt; `answers.env` rỗng làm đỏ đúng dòng đáp án của d01–d05 (`answers.env chưa có <KHOÁ>`), d05 còn đỏ với tệp chỉ chú thích và `STUCK_READY: 4`; trả tệp lại thì đạt.

## Mốc `ckad-mid` và nghiệm thu đợt 3 (2026-11-30)

Chạy trên ba VM `cka-*` thật, lần đầu d05–d08 chạy nối tiếp từ gốc. Lần đầu (`selftest --from d01`) d01–d07 đạt ngay, d08 đỏ 4/6 vì lỗi của `solve.sh` bên dưới; sửa xong, d08 đạt bằng `selftest --from d08`. Sau đó chạy lại một lần sạch từ gốc (`restore cka s42` rồi `selftest ckad --from d01`): d01–d08 đều đạt liền một mạch và chụp lại `ckad-mid` (07:01:27); mốc hiện có là của lần chạy sạch đó. Cổng khởi động lần đầu (ba mẫu cách 30 giây, tải 1/5 phút): 2.70/3.61, 3.29/3.66, 3.21/3.61; lần chạy sạch: 2.53/4.40, 2.88/4.30, 2.65/4.11, sau 45 phút chờ vì một bộ test của dự án khác đẩy tải Mac lên 2–22 theo chu kỳ; không có OrbStack hay java ngốn CPU. Tải Mac trong chuỗi 3–7, cao nhất 13–19 ngay sau `restore cka s42` (cửa sổ khởi động, hạ dưới 7 sau vài phút). Đĩa Mac: 19–20 GiB trong cả hai lần chụp `ckad-mid` (trước và sau khi chụp như nhau), 17–20 GiB ở cuối.

- **Snapshot.** Trước chuỗi mỗi VM có đúng 11 mốc CKA (`st0-done` … `st9-done`, kèm `st8-upgraded`). Sau chuỗi mỗi VM có 11 mốc đó cộng `ckad-mid` (cha `st8-upgraded`; lần chụp đầu 04:56:42, lần chạy sạch chụp lại 07:01:27 bằng `snapshot_take`, xoá và chụp lại đúng mốc của `ckad`); `diff` danh sách `multipass info --snapshots` chỉ khác ở dòng `ckad-mid` và cột Children của `st0-done`/`st8-upgraded`, 11 mốc CKA không đổi. Log không có lệnh `delete`, `launch` hay `purge` nào tới VM (mọi `delete` trong log là `kubectl delete` Pod/Job trong `ckad`).
- **Lỗi tìm được và đã sửa (commit `fix(practice): ckad d08 — bỏ $patch: replace …`):** lần `selftest --from d01` đầu, d01–d07 đều đạt, verify d08 4/6: `deploy/hello` không có startupProbe, livenessProbe, và `log-shipper` không có livenessProbe, dù `solve.sh` in `patched` và rollout. Nguyên nhân: strategic merge patch với `$patch: replace` trên key chưa có trong template làm apiserver bỏ luôn khối đó (đo bằng `kubectl patch --dry-run=server`: bản cũ ra template không có startup/liveness; bỏ `$patch: replace` ở ba probe chưa có, giữ cho readinessProbe, ra đủ cả bốn probe). Lúc soạn d08, template đã có các probe đó từ lần thử trước nên lỗi không lộ. Sửa `solve.sh`, lời giải và gợi ý của trang d08. Sau khi sửa: `selftest --from d08` (trên trạng thái sau d07 cộng lần d08 dở) đạt 6/6 và chụp `ckad-mid`; lần chạy sạch từ gốc sau đó đạt d08 6/6 ngay lần đầu và chụp lại mốc.
- **Đường mốc:** `restore ckad d08` in `Sẽ khôi phục các VM về mốc 'ckad-mid' (sau buổi 'd08')`, chạy lại `d08/apply.sh` trên chính đầu ra của nó: Pod `load-*` không tạo lại, `deployment.apps/hello patched (no change)` (không rollout), `Pod hello-… đã có ephemeral container …: không thêm cái thứ hai`, `pod/grpc-health unchanged`, ConfigMap `crashy-config` đã sửa, `TOP_CPU_POD` đọc lại từ `top-cpu.txt`; verify d08 6/6 (hai lần trên mốc đầu, một lần trên mốc của lần chạy sạch). Một lần `restore ckad d08` trên mốc mới đỏ 2/6 không do code: `start_all` mất khoảng 55 phút phía máy chủ (VM bật lúc 07:57 cho lệnh gọi lúc 07:02), verify rơi vào cửa sổ khởi động (`Unable to connect to the server: net/http: TLS handshake timeout`, container grpc-health khởi động lại, dữ kiện gốc rỗng), riêng phần `apply.sh` đúng (`patched (no change)`, ephemeral container còn). Một giờ sau `readyz` = ok, ba node Ready; chạy lại `restore ckad d08` đạt 6/6.
- **Đường gốc:** `restore ckad d06` (mốc duy nhất ở sau d06) in `Sẽ đưa VM về trạng thái gốc 'cka s42'` rồi `Sẽ khôi phục các VM về mốc 'st8-upgraded'`, verify s42 7/7, áp d01…d06, verify d06 5/5.

| Lệnh | Thời gian | Kết quả |
|---|---|---|
| `up ckad` (ba VM đang Stopped) | 1:20 | rc 0 |
| `restore cka s42 --yes` | 5:07 | rc 0, verify s42 7/7 |
| `selftest ckad --from d01` (trước khi sửa d08) | 12:41 | rc 1: d01 8/8, d02/d03/d04 7/7, d05 5/5, d06 5/5, d07 6/6, d08 4/6 (lỗi đã sửa ở trên) |
| `selftest ckad --from d08` (sau khi sửa) | 5:31 | rc 0, d08 6/6, chụp `ckad-mid` trên ba VM, d09–d17 bỏ qua, `selftest xong, 1 buổi đạt` |
| `restore ckad d08 --yes` (đường mốc) | 3:55 | rc 0, verify d08 6/6 |
| `restore ckad d06 --yes` (đường gốc) | 16:18 | rc 0, verify s42 7/7 rồi d06 5/5 |
| `restore ckad d08 --yes` (lần 2, để đo tài nguyên cuối chuỗi) | 6:56 | rc 0, verify d08 6/6 (tải Mac 5–7) |
| **Chạy sạch:** `up ckad` | 1:01 | rc 0 |
| `restore cka s42 --yes` | 7:58 | rc 0, verify s42 7/7 |
| `selftest ckad --from d01` | 17:57 | rc 0: d01 8/8, d02/d03/d04 7/7, d05 5/5, d06 5/5, d07 6/6, d08 6/6, chụp lại `ckad-mid`, `selftest xong, 8 buổi đạt` |
| `restore ckad d08 --yes` (đường mốc, mốc mới) | 58:37 | rc 1, verify d08 2/6: VM bật chậm khoảng 55 phút phía máy chủ, verify trong cửa sổ khởi động (TLS handshake timeout), không do code |
| `restore ckad d08 --yes` (chạy lại khi cluster đã khoẻ) | 7:08 | rc 0, verify d08 6/6 |

Chuỗi sạch d01–d08 kèm chụp mốc mất 17:57 (lần đầu tới d08 12:41, tải Mac khác nhau); d01–d04 khoảng 6 phút rưỡi như các lần đo trước, d05–d08 thêm 6–10 phút (kéo image agnhost, podinfo, chờ Helm `--wait`, rollout, metrics-server cho `top`). Đường gốc tới d06 lâu hơn đường mốc tới d08 bốn lần: mốc `ckad-mid` tiết kiệm khoảng 12 phút cho mọi buổi từ d08 trở đi.

`free -m` (used/available, MiB) và đĩa VM:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| sau `restore ckad d06` (verify d06 5/5) | 1497 / 1458 | 1266 / 688 | 1399 / 555 |
| sau `restore ckad d08` từ `ckad-mid` lần đầu (verify d08 6/6) | 1469 / 1486 | 1221 / 733 | 1566 / 388 |
| sau `restore ckad d08` từ `ckad-mid` của lần chạy sạch (verify d08 6/6) | 1490 / 1465 | 1239 / 716 | 1552 / 403 |

Đĩa: `cka-cp` 8.4G/19G, `cka-w1` 7.1G/14G, `cka-w2` 6.5G/14G. cka-w2 thấp nhất 359–403 MiB available ở trạng thái d08 (359 ngay sau lần khởi động chậm), vẫn trên ngưỡng 300 MiB.

## Nghiệm thu đợt 4 (2026-12-05)

Chạy trên ba VM `cka-*` thật, không chụp snapshot nào (log của các lệnh chạm VM, tức `up`, `restore`, `verify`, `selftest`, không có dòng chụp: `grep -ci snapshot` trên các log đó = 0; log của `labs/tests/run.sh` có dòng snapshot/delete của bản giả, không tính). Cổng khởi động (ba mẫu cách 20 giây, plan đòi cách 30 giây; tải 1/5 phút): 2.85/2.60, 2.65/2.56, 2.40/2.51; không có OrbStack. Tải Mac trong chuỗi 3–6.4, không lúc nào quá 10. Đĩa Mac (`df -h ~`): 28 GiB trống trước chuỗi, 30 GiB sau, không chụp nên không đổi đáng kể.

- **Snapshot.** Trước và sau mỗi VM có đúng 11 mốc CKA (`st0-done` … `st9-done`, kèm `st8-upgraded`) cộng `ckad-mid`; `diff` hai danh sách `multipass info --snapshots` giống hệt nhau. Log của `up`, `restore`, `verify`, `selftest` không có lệnh `delete`, `launch` hay `purge` nào tới VM.
- **Đường mốc.** `restore ckad d08` in `Sẽ khôi phục các VM về mốc 'ckad-mid' (sau buổi 'd08')`, verify d08 6/6. `restore ckad d11` cũng đi mốc `ckad-mid`, rồi `áp lời giải buổi 'd08'` (chạy lại `d08/apply.sh`), `d09`, `d10`, `d11`; `verify ckad d11` 5/5.
- **Selftest.** `selftest ckad --from d09` chạy khi `restore` đã trả 0: d09 5/5, d10 5/5, d11 5/5, d12 5/5, d13 4/4, d14–d17 bỏ qua (chưa có script), `selftest xong, 5 buổi đạt`. Không dòng chụp snapshot nào.
- **Dữ liệu.** `webapp/js/data/practice/index.js` cho 39 buổi `published` của `ckad` (43 buổi tổng).

| Lệnh | Thời gian | Kết quả |
|---|---|---|
| `up ckad` (ba VM đang Stopped) | 0:52 | rc 0 |
| `restore ckad d08 --yes` (đường mốc) | 5:14 | rc 0, verify d08 6/6 |
| `selftest ckad --from d09` | 2:11 | rc 0, d09–d13 đạt, 5 buổi |
| `restore ckad d11 --yes` (mốc + áp d08…d11) | 7:44 | rc 0 |
| `verify ckad d11` | 0:03 | rc 0, 5/5 |

`free -m` (used/available, MiB) sau `restore ckad d11` và verify d11 5/5:

| Thời điểm | cka-cp | cka-w1 | cka-w2 |
|---|---|---|---|
| trạng thái d11 | 1620 / 1335 | 1275 / 680 | 1439 / 515 |

cka-w2 thấp nhất 515 MiB available, trên ngưỡng 300 MiB.
