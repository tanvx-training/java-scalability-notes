# Chương trình thực hành CKAD — thiết kế

Ngày: 2026-11-28
Trạng thái: đợt 1–4 đã triển khai trên nhánh feat/ckad-study-guide. Chương trình nay chỉ còn nội dung, không có VM lab; xem `2026-12-10-practice-content-only-design.md`.
Liên quan: [`2026-11-13-practice-module-cka-design.md`](2026-11-13-practice-module-cka-design.md) (module Thực hành + chương trình CKA),
[`2026-11-28-ckad-study-guide-integration-design.md`](2026-11-28-ckad-study-guide-integration-design.md) (sách CKAD).

## 1. Ý định

Anh (chủ dự án, cũng là người học) sẽ **thi CKAD trước, CKA sau**. Module Thực hành đã có chương trình
`cka` 53 buổi, mọi buổi đã phát hành và đã qua selftest trên 3 VM `cka-*`. Chưa có chương trình CKAD.
Mục tiêu là một lộ trình thực hành đưa anh tới ngày thi CKAD:

- phủ đủ 25 năng lực của đề cương CKAD v1.37, theo góc nhìn developer;
- luyện **tốc độ**, vì CKAD là đề nhiều câu ngắn (khoảng 15–20 câu trong 120 phút);
- không bắt anh học kubeadm, etcd, upgrade trước khi thi CKAD;
- không dạy lại thứ CKA đã dạy tốt, và không phải viết lại chúng;
- sau khi thi CKAD, quay về CKA mà không mất tiến độ hay phải làm lại buổi nào.

### Mục tiêu / Không phải mục tiêu / Phản mục tiêu

| | |
|---|---|
| Mục tiêu | Chương trình `ckad` trong module Thực hành; bộ lab chạy được trên VM sẵn có; 2 đề mock CKAD chấm theo domain. |
| Không phải mục tiêu | Viết lại hay sửa nội dung 53 buổi CKA; dựng bộ VM mới; dạy kubeadm/etcd/upgrade; app mới (vẫn dùng shop). |
| Phản mục tiêu (làm xong mà vẫn coi là hỏng) | `ckad` restore/selftest làm **xoá VM** hoặc xoá snapshot mốc của CKA. Tiến độ một buổi CKA đã học lại hiện "chưa xong" bên CKAD, hoặc ngược lại. Một bài lab CKAD phụ thuộc trạng thái mà người học không có cách nào tái tạo. |

## 2. Ràng buộc

- **Đĩa:** máy còn 13 GiB trống (đo `df -h ~` ngày 2026-11-28, 94% đã dùng). Một bộ VM riêng (~30 GB)
  không vừa. Quy tắc hiện hành: chỉ chụp snapshot khi còn ≥ 10 GiB trống.
- **Máy dùng chung:** đã hai lần nghiệm thu CKA hỏng vì tải máy. Mọi lần chạy VM áp nguyên bộ quy tắc ở §9.
- **VM sẵn có:** `cka-cp`, `cka-w1`, `cka-w2` (Ubuntu 24.04, đang Stopped). Cả ba có đủ snapshot mốc của CKA
  `st0-done` … `st9-done`, gồm `st8-upgraded` (sau buổi s42: cluster đã lên **1.37**, đúng bản đề thi).
- `labs/lib/core.sh` `load_program`: mọi VM trong `LAB_VMS` phải bắt đầu bằng `LAB_PREFIX`. `LAB_PREFIX="cka-"`
  cho chương trình `ckad` là hợp lệ, không cần đổi luật.
- `check-data.mjs` PR12: `lib/practice.js` và `views/practice.js` không được nhắc tên chương trình. Mọi cơ chế mới phải chung.

## 3. Đề thi (đã đối chiếu nguồn ngày 2026-11-28)

Nguồn: `CKAD_Curriculum_v1.37.pdf` (github.com/cncf/curriculum, đã đọc trang 2 của PDF) và trang kỳ thi
CKAD của Linux Foundation ("The exam is based on Kubernetes v1.37", 2 giờ). Trang LF không ghi ngưỡng đậu.
Ghi **66%** theo Candidate Handbook; builder xác nhận lại trước khi phát hành.

Domain và năng lực, chép nguyên văn từ PDF (id do thiết kế này đặt):

| Domain (id) | % | Năng lực |
|---|---:|---|
| Application Design and Build (`design`) | 20 | `de-image` Define, build and modify container images · `de-workload` Choose and use the right workload resource (Deployment, DaemonSet, CronJob, etc.) · `de-multi` Understand multi-container Pod design patterns (e.g. sidecar, init and others) · `de-volumes` Utilize persistent and ephemeral volumes |
| Application Deployment (`deployment`) | 20 | `dp-strategy` Use Kubernetes primitives to implement common deployment strategies (e.g. blue/green or canary) · `dp-rolling` Understand Deployments and how to perform rolling updates · `dp-helm` Use the Helm package manager to deploy existing packages · `dp-kustomize` Kustomize |
| Application Observability and Maintenance (`observability`) | 15 | `ob-deprecation` Understand API deprecations · `ob-probes` Implement probes and health checks · `ob-cli` Use built-in CLI tools to monitor Kubernetes applications · `ob-logs` Utilize container logs · `ob-debug` Debugging in Kubernetes |
| Application Environment, Configuration and Security (`environment`) | 25 | `en-crd` Discover and use resources that extend Kubernetes (CRD, Operators) · `en-authz` Understand authentication, authorization and admission control · `en-quota` Understand requests, limits, quotas · `en-configmap` Understand ConfigMaps · `en-resources` Define resource requirements · `en-secret` Create & consume Secrets · `en-sa` Understand ServiceAccounts · `en-security` Understand Application Security (SecurityContexts, Capabilities, etc.) |
| Services and Networking (`networking`) | 20 | `nw-netpol` Demonstrate basic understanding of NetworkPolicies · `nw-svc` Provide and troubleshoot access to applications via services · `nw-ingress` Use Ingress rules to expose applications |

## 4. Các hướng đã cân nhắc

| Hướng | Đánh đổi | Kết luận |
|---|---|---|
| **1. Mượn buổi CKA + chương trình bổ sung CKAD** | Xây mới ít nhất (khoảng 15 buổi + 2 mock), phần mượn đã qua selftest. Cần cơ chế "mượn buổi" và "trạng thái gốc" mới cho module và bộ lab. Các buổi mượn vẫn mang mẹo thi và nhãn domain của CKA (bù bằng ghi chú góc CKAD trên trang mượn). | **Anh chọn.** |
| 2. Chương trình CKAD độc lập ~32–36 buổi | Sạch về khái niệm. Nhưng phải viết lại khoảng 25 buổi gần trùng CKA, kèm script và selftest, trên máy từng hai lần hỏng nghiệm thu vì tải. | Loại: tốn công gấp đôi mà không thêm năng lực nào. |
| 3. Chương trình CKAD gọn ~20 buổi, độc lập | Xây nhanh hơn hướng 2, nhưng mỏng phần tốc độ và sự cố, đúng chỗ đề CKAD đánh mạnh. | Loại. |

Bộ VM `ckad-*` riêng bị loại ở mọi hướng vì không đủ đĩa (§2).

## 5. Hình dạng chương trình

Ba phần nối tiếp nhau:

1. **Nền từ CKA** (26 buổi mượn): anh học ngay trong chương trình CKA, trên các trang buổi đã có.
   Lab chạy bằng lệnh `cka`, tiến độ ghi vào khoá của CKA, nên khi quay lại CKA các buổi này đã xong sẵn.
2. **Chuyên đề CKAD** (13 buổi mới): chạy bằng lệnh `ckad`, trên cùng 3 VM, bắt đầu từ **trạng thái gốc
   = CKA sau buổi s42** (snapshot `st8-upgraded`, cluster 1.37 khớp đề thi).
3. **Tốc độ và mock** (2 buổi luyện bấm giờ + 2 buổi mock).

Tổng cộng 43 buổi, khoảng 15 tuần nếu học 3 buổi/tuần.

### 5.1 Buổi mượn (chặng `st0`… của `ckad`, theo đúng thứ tự trong CKA)

| Buổi CKA | Domain CKAD | Năng lực | Ghi chú |
|---|---|---|---|
| s01 VM + ssh | — | — | |
| s02 vim/tmux/bash | — | — | |
| s03 Linux quản trị | — | — | Mượn để chuỗi s01–s05 liền mạch (xem dưới) |
| s04 Linux network | — | — | Như trên; nền cho debug Service/DNS |
| s05 containerd/crictl/image | — | — | Nền cho `de-image` |
| s10 Pod đầu tiên | design | `de-workload`, `ob-logs` | Trước buổi này: `restore cka s09` (bỏ s06–s09) |
| s11 Deployment + Service | deployment | `dp-rolling` | |
| s12 ConfigMap/Secret | environment | `en-configmap`, `en-secret` | |
| s13 Probe, graceful shutdown | observability | `ob-probes` | |
| s14 Rolling update/rollback | deployment | `dp-rolling` | |
| s15 DaemonSet/Job/CronJob | design | `de-workload` | |
| s16 Sự cố: Pod không chạy | observability | `ob-debug`, `ob-logs` | |
| s17 Requests/limits/QoS | environment | `en-resources` | |
| s18 LimitRange/ResourceQuota | environment | `en-quota` | |
| s20 metrics-server, top, HPA | observability | `ob-cli` | Trước buổi này: `restore cka s19` |
| s21 Sự cố: Pending | environment | `en-quota` | |
| s22 Volume, PV, PVC | design | `de-volumes` | |
| s24 StatefulSet PostgreSQL | design | `de-volumes` | Trước buổi này: `restore cka s23` |
| s27 Service | networking | `nw-svc` | Trước buổi này: `restore cka s26` |
| s29 Ingress | networking | `nw-ingress` | Trước buổi này: `restore cka s28` |
| s31 NetworkPolicy | networking | `nw-netpol` | Trước buổi này: `restore cka s30` |
| s32 Sự cố: Service | networking | `nw-svc` | |
| s35 RBAC + ServiceAccount | environment | `en-authz`, `en-sa` | Trước buổi này: `restore cka s34` |
| s37 Helm | deployment | `dp-helm` | Trước buổi này: `restore cka s36` |
| s38 Kustomize | deployment | `dp-kustomize` | |
| s39 CRD + operator | environment | `en-crd` | |

Không mượn: s06–s09 (kubeadm), s19 (scheduling), s23 (StorageClass), s26 (CNI),
s28 (CoreDNS), s30 (Gateway API), s33–s34 (PKI, kubeconfig), s36, s40, và s41 trở đi. Ghi chú "trước buổi
này" **không viết tay**: trang buổi mượn tự suy ra từ thứ tự buổi trong CKA (§7.2).

**Vì sao mượn cả s03–s04:**
- `check.sh` của s05 đòi đầu ra của s03/s04.
- CKA không có mốc nào trước s05 (mốc đầu tiên là `st0-done` ở s05).
- Bỏ s03–s04 thì gợi ý buổi trước s05 sẽ thành `restore cka s04`. Lệnh đó rơi vào nhánh xoá rồi dựng lại VM, mất cả 11 mốc
  CKA, gồm `st8-upgraded` mà CKAD dựa vào.
- Lúc quay về CKA cũng vậy: học s03 sẽ cần `restore cka s02`, cũng là nhánh phá huỷ.
- Mượn liền s01–s05 thì mọi buổi bị bỏ (s06–s09, s19, s23, …) đều có mốc an toàn đứng trước.

**Quay về CKA sau kỳ thi:**
- Tiến độ đã liền nhờ `doneKey` (§7.2).
- Lab dùng đúng luồng CKA hiện có, tức gợi ý `restore cka <buổi trước>` khi `begin` thất bại. Với danh sách mượn ở trên, mọi
  gợi ý đó đều đi qua mốc, không xoá VM. PR13 giữ bất biến này (§7.5).
- Không sửa gì phía trang CKA.

### 5.2 Buổi mới (id `d01`…, lab `labs/ckad/`)

| Id | Chặng | Buổi | Domain | Năng lực chính |
|---|---|---|---|---|
| d01 | Build & thiết kế | Container image: Dockerfile, build/tag/save bằng podman trên node, nạp vào containerd, sửa image (multi-stage, user non-root) | design | `de-image` |
| d02 | | Multi-container: init, sidecar native (`restartPolicy: Always` trong initContainers), adapter, ambassador, chia `emptyDir` | design | `de-multi` |
| d03 | | Chọn đúng workload; Job nâng cao (completions/parallelism, Indexed, backoffLimit, activeDeadlineSeconds, ttl), CronJob (concurrencyPolicy, suspend, history) | design | `de-workload` |
| d04 | | Volume tạm và projected: emptyDir `Memory`/`sizeLimit`, generic ephemeral volume, projected (ConfigMap + Secret + downwardAPI + token), Downward API qua env | design | `de-volumes` |
| d05 | Triển khai | Blue/green và canary bằng primitive (label, selector, tỷ lệ replica), maxSurge/maxUnavailable, pause/resume | deployment | `dp-strategy`, `dp-rolling` |
| d06 | | Helm và Kustomize góc dev, bấm giờ: repo/search/install `--set`/`-f`/upgrade/rollback/template; patches, images, configMapGenerator, `apply -k` | deployment | `dp-helm`, `dp-kustomize` |
| d07 | Quan sát & bảo trì | API deprecation: api-resources/api-versions/explain, cảnh báo deprecation, `kubectl convert`, sửa manifest bản cũ | observability | `ob-deprecation` |
| d08 | | Probe đủ loại (startup/liveness/readiness; exec/http/tcp/grpc) và debug kiểu dev: `logs -p`/`--all-containers`, events, `kubectl debug` (ephemeral, copy), `top` | observability | `ob-probes`, `ob-debug`, `ob-cli` |
| d09 | Môi trường, cấu hình, bảo mật | SecurityContext và capabilities: runAsUser/Group, runAsNonRoot, fsGroup (cấp Pod), readOnlyRootFilesystem, allowPrivilegeEscalation, capabilities add/drop, seccomp; Pod Security Admission | environment | `en-security`, `en-authz` |
| d10 | | ServiceAccount của app và authn/authz/admission góc dev: automount, token, `auth can-i --as system:serviceaccount:…`, Role tối thiểu, đọc lỗi admission (PSA, quota, LimitRange) | environment | `en-sa`, `en-authz` |
| d11 | | ConfigMap/Secret/resources bấm giờ: tạo từ literal/file/env-file, envFrom, items, subPath, immutable; requests/limits/quota ở namespace mới | environment | `en-configmap`, `en-secret`, `en-resources`, `en-quota` |
| d12 | | CRD và operator góc dev: dò CR có sẵn (api-resources, explain), tạo và sửa CR của operator đã cài (cert-manager, ShopFeature từ s39 có trong trạng thái gốc) | environment | `en-crd` |
| d13 | Mạng | Service, Ingress, NetworkPolicy dạng đề CKAD: nhiều namespace, sửa selector/port sai, Ingress theo host/path, policy mở đúng một cặp | networking | `nw-svc`, `nw-ingress`, `nw-netpol` |
| d14 | Tốc độ | Kỹ năng phòng thi CKAD: lệnh imperative + `--dry-run=client -o yaml`, `explain`, đổi context/namespace, alias, tra docs; một bộ khoảng 15 câu ngắn bấm giờ | — | (nhắc lại) |
| d15 | | Bộ sự cố app bấm giờ: mỗi câu một lỗi ẩn do `lab break ckad` gây ra (image sai, probe sai, selector lệch, Secret thiếu key, quota chặn, policy chặn) | observability | `ob-debug`, `nw-svc` |
| d16 | Mock | Mock 1: khoảng 16 câu, 120 phút, chấm theo domain | — | |
| d17 | | Mock 2 | — | |

Cân domain (PR9, lệch ≤ 8 điểm %), tính trên các buổi có domain (mượn + mới, không tính d14/d16/d17):
design 8 (22,9%), deployment 6 (17,1%), observability 6 (17,1%), environment 10 (28,6%),
networking 5 (14,3%). Mọi năng lực đều có ít nhất một buổi (PR6). Builder được đổi bảng 5.2 nếu
vẫn đạt PR6/PR9 và giữ nguyên ranh giới §5.

Ngôn ngữ của buổi mới giống CKA: tiếng Việt, gọi người học là "bạn", cùng các khối task, mẫu đề, drill,
`timeTargetMin`. Mỗi buổi mới dẫn tới chương tương ứng của CKAD Study Guide (`#/docs/ckadbook-NN`).

## 6. Bộ lab: chương trình có trạng thái gốc

`labs/ckad/env.sh` dùng chung VM với CKA:

```sh
LAB_PREFIX="cka-"
LAB_CP="cka-cp"
LAB_VMS="cka-cp cka-w1 cka-w2"
LAB_BASE="cka s42"          # mới: chương trình và buổi tạo ra trạng thái gốc
# image shop: dùng lại labs/cka/app (LAB_IMAGES, LAB_CTR_NAMESPACE, lab_build_images như CKA)
```

Thay đổi chung ở `labs/lib/`, kích hoạt khi chương trình khai `LAB_BASE`:

| Lệnh | Hành vi với chương trình có gốc |
|---|---|
| `restore ckad <d>` | Tìm mốc riêng của `ckad` như hiện nay. **Không có mốc thì không bao giờ xoá VM**. Trước tiên kiểm (đọc thôi) xem có mốc CKA nào ở hoặc trước s42 có mặt trên mọi VM. Không có thì **dừng**, chỉ cách khôi phục mốc phía CKA, không gọi gì. Có thì gọi tiến trình con `labs/lab restore cka s42` (truyền `--yes` nếu có; đường này chắc chắn đi qua mốc), rồi áp chuỗi `apply.sh` của `ckad` tới `<d>`. |
| `selftest ckad` (không `--from`) | Không xoá VM. Kiểm mốc gốc như dòng trên, gọi `restore cka s42`, rồi apply + verify từng buổi `ckad` và chụp mốc. `--from` giữ nguyên như cũ. |
| `destroy ckad` | Từ chối, kèm lời nhắn VM thuộc `cka`. |
| `up` / `down` / `status` / `images` | Như CKA, trên cùng VM. |
| Lời hỏi xác nhận của restore/selftest | Ghi rõ VM dùng chung với `cka` và trạng thái lab CKA hiện tại sẽ bị ghi đè. |

- **Mốc:** tên phải bắt đầu bằng `ckad-` để không bao giờ trùng mốc của CKA. Tối đa 2 mốc: `ckad-mid` (sau d08)
  và `ckad-done` (sau d15, làm nền cho mock). Không có mốc thì restore đi đường gốc + chuỗi, chậm hơn nhưng đúng.
- **Đĩa:** `snapshot_take` (chung cho mọi chương trình multipass) kiểm dung lượng trống trước khi chụp.
  - Dưới 10 GiB thì **dừng có thông báo**, không bỏ qua trong im lặng. Thông báo ghi rõ buổi đã verify xong và lệnh `--from` để chạy tiếp sau khi dọn đĩa.
  - CKA cũng theo luật này. Đây là quy tắc sẵn có của anh, nay được ép trong code.
  - Ngưỡng nằm trong một biến, mặc định 10.
- **Buổi đầu d01:** có `check.sh` kiểm trạng thái gốc (node 1.37 Ready, shop chạy qua Helm, các CRD từ s39 có
  mặt). Trang d01 trên web hướng dẫn `./labs/lab restore cka s42` rồi `./labs/lab begin ckad d01`.
- **podman** cho d01: cài trên `cka-cp` trong `setup.sh`/`apply.sh` của d01, chờ khoá dpkg bằng
  `labs/cka/sessions/s42/files/aptlock.sh`.
- **Mock:** `labs/ckad/mocks/m1`, `m2` với `setup.sh`/`score.sh` theo hợp đồng hiện có
  (`<câu> <domain> <got> <max>`, domain là id CKAD). Đề tạo namespace riêng trên trạng thái `ckad-done`.
- **Lỗi có chủ ý:** `labs/ckad/breaks/<id>/run.sh` cho d15 và cho mock.

## 7. Module Thực hành trên web

### 7.1 Dữ liệu

`webapp/js/data/practice/ckad/`: `program.js` (meta, exam như §3, `env.commands` cho `ckad`, mảng mới
`env.base: { program: "cka", session: "s42" }`, stages, project dùng lại mô tả shop), `skills.js` (chỉ kỹ năng
của buổi mới), `mocks.js`, `stage-00.js` (các buổi mượn), `stage-01.js`… (buổi mới).

Một buổi mượn:

```js
{ id: "cka-s12", stage: "st0b", borrow: { program: "cka", session: "s12" },
  domain: "environment", competencies: ["en-configmap", "en-secret"],
  why: "Đề CKAD hay bắt tạo ConfigMap/Secret từ literal rồi nạp bằng envFrom — làm phần t3–t5 với đồng hồ bấm." }
```

`practice/index.js` ráp hai lượt. Lượt 1 ráp từng chương trình như hiện nay. Lượt 2 phân giải buổi mượn
từ chương trình nguồn: lấy `title`, `minutes`, `status` (mượn chỉ phát hành khi buổi nguồn đã phát hành),
đặt `kind: "borrow"` và `requires` = buổi đứng trước trong `ckad`.

### 7.2 Logic (`lib/practice.js`, chung)

- `doneKey(program, session)`: buổi mượn → `cka:s12`, buổi thường → `ckad:d01`. `isDone`, đánh dấu xong và bỏ
  đánh dấu đều đi qua hàm này. Đánh dấu ở bên nào cũng hiện ở cả hai chương trình.
- `restoreHint(program, session)`: với buổi mượn, nếu buổi đứng ngay trước nó trong chương trình nguồn không phải
  buổi mượn liền trước, trả lệnh `restore <nguồn> <buổi ngay trước trong nguồn>`.
- Kỹ năng, độ phủ domain, mảnh project: buổi mượn tính vào độ phủ domain và năng lực; không mang kỹ năng.

### 7.3 Giao diện (`views/practice.js`, chung)

- Danh sách chặng: buổi mượn có chip tên chương trình nguồn (lấy từ `label` của nguồn, không viết cứng).
- Trang buổi mượn là trang mỏng, giống buổi mock: tiêu đề, domain/năng lực CKAD, khối "Góc CKAD" (`why`),
  lệnh restore nếu có `restoreHint`, nút "Mở buổi đầy đủ →" sang `#/practice/cka/s12`, nút đánh dấu xong.
- Buổi mới đầu tiên sau phần mượn hiện lệnh `restore` về `env.base` trong khối khởi động.

### 7.4 Nối vào lĩnh vực

Thêm một bước "Thực hành CKAD" vào hướng dẫn lĩnh vực `kubernetes` trong `guides.js`, đặt cạnh giáo trình CKAD.
Cập nhật mô tả lĩnh vực và README nếu hai nơi này có liệt kê các chương trình thực hành.

### 7.5 `check-data.mjs`

- Luật mới PR13 cho buổi mượn:
  - trỏ tới buổi có thật của chương trình khác, và buổi đó không phải mock;
  - các buổi mượn đi đúng thứ tự của nguồn (logic `restoreHint` dựa vào điều này);
  - có đủ `id`, `stage`, `borrow`, `domain`, `competencies`, `why`.
  - **An toàn restore:** đọc `labs/<nguồn>/milestones`. Đích của mọi `restoreHint` phải có mốc ở hoặc trước nó. Với mọi buổi
    nguồn KHÔNG được mượn (đường quay về), buổi đứng trước nó cũng phải có mốc ở hoặc trước. Như vậy không gợi ý nào đi vào
    nhánh xoá VM.
- Luật mới PR14 cho `env.base`:
  - trỏ tới buổi có thật;
  - chương trình nguồn có cùng `env.vms`;
  - mốc của chương trình có gốc bắt đầu bằng `<id>-` và không trùng tên mốc của nguồn.
- PR6 và PR9 tính cả buổi mượn. PR7, PR8 và PR11 bỏ qua buổi mượn (không có script lab, không có khối bài học).
- Cập nhật `EXPECTED` theo số liệu mới.
- Thêm unit test (`webapp/scripts/tests/`) cho `doneKey`, `restoreHint` và phân giải buổi mượn.

## 8. Thứ tự xây (đề xuất cho kế hoạch)

1. **Nền tảng:**
   - cơ chế mượn trên web: dữ liệu, `lib`, `views`, check-data, test;
   - cơ chế gốc trong `labs/lib`, có stub test trong `labs/tests` cho nhánh "thiếu mốc gốc thì dừng";
   - `program.js` và 26 buổi mượn;
   - khung buổi mới ở trạng thái chưa phát hành.
   Kiểm tra không cần VM. Việc kiểm trên VM thật "một lần `restore ckad` chạy đường gốc" dời sang đợt 2, vì `restore ckad dNN` cần `labs/ckad/sessions/<id>/` đã tồn tại (`require_session`).
2. d01–d04.
3. d05–d08, mốc `ckad-mid`.
4. d09–d13.
5. d14–d15, mock m1/m2, mốc `ckad-done`, nghiệm thu.

Nghiệm thu đợt cuối gồm:
- `restore cka s42` rồi `selftest ckad --from d01` xanh;
- `restore ckad d08` dùng mốc `ckad-mid`;
- `restore ckad d15`;
- mock start/score in dòng `devprep-mock:v1:ckad:…`;
- sau tất cả, mốc của CKA vẫn còn đủ 11 cái;
- check-data và unit test xanh.

Mỗi lần chụp mốc cần ≥ 10 GiB trống. Hôm nay còn 13 GiB, và podman cùng các image build ở d01 sẽ ăn thêm. Nếu tới lúc chụp
`ckad-mid`/`ckad-done` không đủ chỗ, builder dừng và nhờ anh dọn đĩa. Không bỏ bước nghiệm thu đó.

## 9. Quy tắc an toàn khi chạy VM (chép nguyên vào mọi lần giao việc có thể chạm VM)

- Chỉ chạm VM `cka-*`, qua `./labs/lab` hoặc helper trong `labs/lib`. Không start/stop/sửa/snapshot/xoá hay
  thậm chí gọi tên trong lệnh bất kỳ VM Multipass nào khác của anh.
- Không đụng container hay tiến trình OrbStack/Docker của anh, kể cả java. Cần máy rảnh thì nhờ anh tự thoát OrbStack.
- Không bao giờ `./labs/lab destroy`. Không `selftest` khi thiếu `--from`. Không nối restore và selftest bằng `;`
  (chỉ chạy bước sau khi bước trước trả 0).
- Cổng tải trước khi bật VM: load 1 phút < 4, 5 phút < 5, đo ba lần. Load > 10 kéo dài quá 10 phút thì commit
  wip, chạy `./labs/lab down cka`, báo lại. Chỉ chụp snapshot khi `df -h ~` còn ≥ 10 GiB.
- Script gửi apt/dpkg vào VM phải chờ khoá dpkg (dùng lại `labs/cka/sessions/s42/files/aptlock.sh`).
- Không push/merge khi chưa hỏi anh.

## 10. Để builder quyết

- Nội dung chi tiết từng buổi mới (task, YAML, verify), theo khuôn buổi CKA.
- Tên và tách chặng cụ thể; id chặng; nhãn chip.
- Chi tiết code của tiến trình con gọi `restore` nguồn và của luật check-data, miễn giữ đúng các hành vi trong bảng §6.
- Danh sách câu và lỗi gây ra của hai mock (khoảng 16 câu, trọng số domain lệch ≤ 5 điểm %, PR10).
