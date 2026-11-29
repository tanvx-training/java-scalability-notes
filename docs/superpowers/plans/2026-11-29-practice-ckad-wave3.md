# Thực hành CKAD — Đợt 3 (chặng d2 Triển khai và d3 Quan sát, d05–d08, mốc `ckad-mid`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phát hành bốn buổi `d05`–`d08` của chương trình `ckad` (nội dung đầy đủ cộng script lab chạy thật trên 3 VM `cka-*`), khai mốc `ckad-mid` sau d08, trả hai món nợ của đợt 2 (phần Python dùng chung cho `facts.sh`, cảnh báo dựng lại VM liệt kê mọi snapshot). Số buổi học được của CKAD tăng từ 30 lên 34/43.

**Architecture:**
- Cùng khuôn đợt 2: bảng "người học làm / `verify.sh` kiểm" → script đỏ rồi xanh trên VM thật → nội dung đầy đủ trong `webapp/js/data/practice/ckad/stage-02.js` (d05, d06) và `stage-03.js` (d07, d08) → tăng `practice-published:ckad`.
- Mọi buổi làm trong namespace `ckad`, không đụng release `shop`, namespace `shop`, NetworkPolicy của nó, release `demo`.
- `facts.sh` của mọi buổi CKAD ghép một phần mở đầu Python chung (`labs/ckad/common/prelude.py`) qua dòng đánh dấu `#@prelude`, ghép trên Mac trước khi gửi vào VM.
- Thay đổi `labs/lib/` duy nhất: nhánh xoá và dựng lại VM liệt kê mọi snapshot sẽ mất, không chỉ mốc của chương trình đang chạy.

**Tech Stack:** bash 3.2 (macOS) + Multipass 1.16.3, Kubernetes 1.37 kubeadm (trạng thái gốc sau CKA s42), containerd, Helm v4.3.2 và repo `podinfo` có sẵn trên `cka-cp` từ CKA s37, Kustomize trong kubectl, ingress-nginx (NodePort 30080, từ CKA s29), metrics-server (từ CKA s20), plugin `kubectl-convert` từ `dl.k8s.io`, image `registry.k8s.io/e2e-test-images/agnhost`, python3 trên `cka-cp` cho facts, dữ liệu ES module của `webapp/`.

**Spec:** `docs/superpowers/specs/2026-11-28-practice-ckad-design.md`:
- §5.2: bảng buổi d05–d08;
- §6: lab có gốc, mốc `ckad-mid` sau d08, ngưỡng đĩa;
- §8: đợt 3 là d05–d08 cộng mốc `ckad-mid`;
- §9: an toàn VM.

Khuôn nội dung một buổi đầy đủ theo `docs/superpowers/specs/2026-11-13-practice-module-cka-design.md` §5.4. Buổi mẫu: `webapp/js/data/practice/ckad/stage-01.js` d01–d04 với `labs/ckad/sessions/d01..d04/`. Plan mẫu: `docs/superpowers/plans/2026-11-29-practice-ckad-wave2.md`.

## Global Constraints

- Nhánh `feat/practice-ckad-wave3` tách từ `feat/ckad-study-guide` (3b65080). Không push, không merge.
- **An toàn VM (spec §9), chép nguyên vào mọi lần giao việc:**
  - Chỉ chạm VM `cka-cp`, `cka-w1`, `cka-w2`, qua `./labs/lab …` hoặc hàm `vm`/`vm_put`/`mp` của `labs/lib/multipass.sh`. Không bật, tắt, sửa, chụp, xoá hay **nhắc tên trong bất kỳ lệnh nào** một VM Multipass nào khác của chủ máy. `multipass list` chỉ được đọc và lọc `^cka-`.
  - Không đụng container hay tiến trình OrbStack/Docker/Java của chủ máy. Cần máy yên thì báo BLOCKED và nhờ chủ máy thoát OrbStack.
  - Không bao giờ `./labs/lab destroy`. Không `selftest` thiếu `--from`. Không nối `restore` và `selftest` bằng `;`: chỉ chạy bước sau khi bước trước trả 0.
- **Cổng máy chủ:**
  - Trước khi bật VM, lấy ba mẫu cách nhau 30 giây: tải 1 phút < 4 và 5 phút < 5. Kiểm thêm bằng `ps` (chỉ đọc) xem không có OrbStack Helper hay java ngốn CPU. Chờ tối đa 10 phút.
  - **Cửa sổ khởi động:** sau `up`/`restore`, tải trong VM tự nhiên lên 30–60 khoảng 10 phút. Chỉ chấm khi `kubectl get --raw /readyz` = `ok` và tải VM < 4; dòng đỏ trong cửa sổ đó không tính.
  - **Luật dừng:** tải Mac > 10 kéo dài quá 10 phút, hoặc `multipass exec`/kubectl hết giờ lặp lại → commit `wip(practice): …` phần đã đo, chạy `./labs/lab down ckad` (chạy lần hai nếu `cka-w2` hết giờ QEMU), báo BLOCKED.
  - multipass 1.16.3 đôi khi trả 139 sau khi phía VM đã xong: chạy lại bước đó một lần, ghi vào báo cáo.
  - Lệnh dài ghi log ra tệp trong scratchpad. Kết thúc mỗi task có VM: `./labs/lab down ckad`.
- **Đĩa:** chỉ Task 7 được chụp snapshot (mốc `ckad-mid`, qua `selftest`). Trước mỗi task có VM, ghi `df -h ~` vào báo cáo. Còn dưới 8 GiB thì dừng và báo BLOCKED; lúc chụp phải ≥ 10 GiB (code đã ép).
- **Khoá dpkg:** mọi script gửi `apt`/`dpkg` vào VM ghép `labs/cka/sessions/s42/files/aptlock.sh` lên trước và dùng `apt_get`/`sudo_lock`.
- **Không đụng CKA:**
  - Không sửa `labs/cka/`, `webapp/js/data/practice/cka/`.
  - Không sửa namespace `shop`, `demo`, release `shop`, `demo`, NetworkPolicy, PV `postgres`, etcd, Ingress/Gateway của shop. Phép thử "làm lỏng" chỉ làm trong namespace `ckad` (bộ phân loại quyền chặn `kubectl -n shop scale`).
  - `labs/lib/` chỉ sửa đúng Task 1 và không chứa chuỗi `cka`/`kubernetes`. Không sửa `webapp/js/lib/`, `webapp/js/views/`.
- **Id bất biến:** id buổi, chặng, kỹ năng (`skills.js`) và mảnh project giữ nguyên.
  - Được sửa `title`, `goals`, `stateIn`, `stateOut`, `durationMin`, `label` kỹ năng, `label` của mảnh `canary` trong `program.js`; được **thêm** id kỹ năng đã có vào `uses`.
  - Mọi kỹ năng trong `skills` của buổi phải được luyện thật trong buổi.
  - Id nhiệm vụ `t1`…, một khi phát hành, là khoá lưu tiến độ.
- **Quy ước lab của CKAD** (như đợt 2):
  - Manifest người học ở `~/ckad/<id>/` trên `cka-cp`, đáp án ở `~/drills/<id>/answers.env`; `setup.sh` tạo `~/drills/<id>` và xoá `answers.env` cũ.
  - Dữ kiện thu trong một lần gọi VM: `files/facts.sh` in `KHOÁ=giá-trị`, mỗi lệnh có timeout, kubectl có `--request-timeout`. Từ Task 2, phần Python của mọi `facts.sh` bắt đầu bằng `#@prelude` và không định nghĩa lại hàm của prelude.
  - Vòng chờ giới hạn theo đồng hồ (`SECONDS`/`time.monotonic()`), không theo số lần.
  - Chờ sau khi VM khởi động lại dùng `labs/cka/sessions/s26/files/wait.sh`. Dòng "gốc khoẻ" gọi `labs/ckad/sessions/d01/files/base-facts.sh` (`BASE_NODES`, `BASE_SHOP`, `BASE_CRDS`).
  - `apply.sh` chạy lại nhiều lần được, kể cả chạy trên chính đầu ra của nó sau khi restore về mốc (Task 7 khôi phục `ckad-mid` rồi chạy lại `d08/apply.sh`).
  - Pod đang terminating (`deletionTimestamp`) không được tính khi chấm.
- **Trạng thái chấm phải bền:** `verify.sh` của buổi N là đầu vào của buổi N+1 và phải đạt sau `./labs/lab down ckad` + `up`. Thứ không bền chấm qua dấu vết bền trên cluster (ReplicaSet cũ, lịch sử Helm, `ephemeralContainers` của Pod) hoặc qua tệp bằng chứng trong `~/drills/<id>/`.
- **Mỗi dòng `verify.sh` đỏ trên trạng thái đầu vào** (đo thật, ghi output vào báo cáo). Có ít nhất hai phép thử "làm lỏng" mỗi buổi cho thấy verify không bị qua mặt. Mọi yêu cầu của nhiệm vụ đều có dòng chấm. Đáp án chấm theo sự thật đo trên cluster hoặc ghi lúc `setup.sh`, không theo chuỗi đoán được từ đề.
- **Mỗi buổi phát hành:**
  - dài 60–90 phút;
  - đủ mọi khối của spec CKA §5.4 và mọi trường PR7/PR8 (`mindset`, `refs` có ≥ 1 link trong app và trang kubernetes.io, `tasks` ≥ 3, `hints` ≥ 2, `solution`, `tips` ≥ 2, `outcome.md`/`verifyOutput`/`projectDelta`, `review` 3–5, `exam.patterns`, `exam.timeTargetMin`, `exam.drills`);
  - có ít nhất một tình huống hỏng;
  - `outcome.verifyOutput` chép từ output thật;
  - task cuối là "`./labs/lab verify ckad <id>` phải đạt N/N".
- **Góc nhìn CKAD:**
  - Phần `exam` viết theo đề CKAD: câu ngắn, namespace cho sẵn, đường dẫn tệp đáp án, `timeTargetMin` 4–8 phút mỗi dạng câu. Mỗi buổi có ≥ 2 `drills` có `timeLimitMin`.
  - Phần Tư duy nối Java/Spring khi tự nhiên.
  - `refs` có chương CKAD Study Guide (đã có trong khung) và bài lộ trình `#/roadmap/ckad/...` liên quan (kiểm id thật).
  - d06 không lặp CKA s37/s38 (đã mượn): s37/s38 dạy Helm và Kustomize cho shop; d06 là bản bấm giờ, góc developer, trên release và overlay riêng trong `ckad`. Tương tự d08 so với s13/s16/s20 (đã mượn): d08 chỉ dạy phần CKAD có mà các buổi đó không có (startup và grpc/exec probe, probe trên sidecar native, `kubectl debug`, `logs -p` trên CrashLoopBackOff có ConfigMap sai key).
- Văn bản tiếng Việt, xưng "bạn", giữ thuật ngữ tiếng Anh của Kubernetes.
- **Tài nguyên:**
  - Mọi Pod mới trong `ckad` có requests/limits nhỏ: ≤ 50m CPU và ≤ 64Mi. Đợt này **không thêm Pod JVM mới** (`cka-w2` chỉ còn khoảng 600–700 MiB trống); `hello` (đã có) chỉ được rollout.
  - Đo `free -m` ba node trước và sau mỗi buổi, ghi vào `labs/ckad/README.md`.
  - Image mới ghim phiên bản, có arm64; ghi nguồn và kích thước vào README.
- **Lệnh:**
  - **CHECK** `webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs`
  - **UNIT** `node --test "webapp/scripts/tests/*.test.mjs"`
  - **LABTEST** `/bin/bash labs/tests/run.sh`
- Commit tiếng Việt kiểu `feat(practice): …`, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Quyết định của plan

- **Image dùng chung của đợt: `registry.k8s.io/e2e-test-images/agnhost:<tag>`.** Ghim tag mới nhất có arm64 (implementer đo bằng `ctr`/`crictl pull` trên một worker, ghi tag, digest, kích thước vào README). d05, d07 dùng `agnhost serve-hostname --port 8080` (trả tên Pod, nhờ đó biết request tới Deployment nào); d08 dùng `agnhost grpc-health-checking`. Không thêm Pod JVM.
- **d05 (blue/green, canary, rolling) trong `ckad`, không đụng `deploy/hello`:**
  - Blue/green: Deployment `web-blue` và `web-green` (2 replica mỗi cái, nhãn `app=web`, `color=blue|green`), Service `web` (8080) chọn `app=web,color=blue` lúc đầu (setup tạo `web-blue` và Service), người học tạo `web-green` rồi đổi selector sang `color=green`. `web-blue` giữ 2/2 Available để rollback.
  - Canary: `api-stable` (4 replica, `app=api,track=stable`) và `api-canary` (1 replica, `app=api,track=canary`), Service `api` chọn chỉ `app=api`.
  - Rolling trên `api-stable`: `strategy.rollingUpdate` `maxSurge: 1`, `maxUnavailable: 0`; `rollout pause` → `set env API_VERSION=v2` và `set resources` (limits CPU `40m`) → `rollout resume`, ra **đúng một** ReplicaSet mới mang cả hai thay đổi.
  - **Tình huống hỏng:** `set image` sang tag agnhost không tồn tại (`<tag>-missing`) → rollout kẹt, 4 Pod cũ vẫn Ready nhờ `maxUnavailable: 0`. Đáp án `STUCK_READY` chấm bằng `spec.replicas − maxUnavailable` tính từ cluster; rồi `rollout undo`. Dấu vết bền: ReplicaSet tag sai của `api-stable` còn đó với 0 replica.
  - Verify tự gọi Service bằng `curl` từ `cka-cp` tới ClusterIP: 20 request cho `web` (mọi phản hồi bắt đầu bằng `web-green-`); 200 request cho `api`, tỷ lệ canary nằm trong khoảng implementer đo được qua ≥ 5 lần chạy (mặc định 8–35%, kỳ vọng 20%). Ghi các lần đo vào README.
- **d06 (Helm và Kustomize, bấm giờ) trong `ckad`:**
  - Helm: release `ckad-web` của chart `podinfo/podinfo` (repo có sẵn từ CKA s37; nếu `helm repo list` không có thì task đầu là `repo add`). Lịch sử đòi:
    1. install `--version 6.16.0 -f ~/ckad/d06/values.yaml` (`replicaCount: 1`, requests/limits nhỏ, `ui.message` do đề cho);
    2. upgrade `--version 6.17.0 --reuse-values --set ui.color=<mã đề cho>`;
    3. **tình huống hỏng:** upgrade `--set image.tag=6.99.0 --wait --timeout 45s` → `failed`;
    4. `helm rollback ckad-web 2`.

    Đáp án `FAILED_REVISION` chấm theo `helm history` thật. Thêm `helm template ckad-web podinfo/podinfo --version 6.17.0 -f values.yaml > ~/ckad/d06/rendered.yaml`; verify kiểm tệp có Deployment của release, đúng image 6.17.0.
  - Kustomize: `setup.sh` đặt `~/ckad/d06/kz/base/` (Deployment `kz-web` agnhost với tag giữ chỗ không chạy được, Service `kz-web`, Deployment đọc `envFrom` ConfigMap `kz-config`). Người học viết `~/ckad/d06/kz/overlays/dev/kustomization.yaml`: `namespace: ckad`, `namePrefix: dev-`, `images` (đặt tag đã ghim), `patches` (2 replica, limits nhỏ), `configMapGenerator` `kz-config` literal `GREETING=xin-chao`, rồi `kubectl apply -k`. Đáp án `HASHED_CM` là tên ConfigMap thật.
  - Helm 4 và SSA: release mới trong `ckad`, không object nào tạo bằng `kubectl apply` trước, nên không cần `--force-conflicts` (đọc mục Helm 4 trong `labs/cka/README.md`).
- **d07 (API deprecation) trong `ckad`:**
  - `setup.sh` đặt `~/ckad/d07/legacy/` gồm sáu manifest dùng API đã bị gỡ, cùng tên `legacy-web`: Deployment `extensions/v1beta1` (không có selector), Service `v1`, Ingress `extensions/v1beta1` (`serviceName`/`servicePort`, host `legacy.ckad.local`), CronJob `legacy-report` `batch/v1beta1` (`suspend: true`), PDB `policy/v1beta1` (`minAvailable: 1`), HPA `autoscaling/v2beta2` (1–2 replica, CPU 80%).
  - `setup.sh` cũng tạo CRD `notices.ckad.devprep.io` (kind `Notice`, cluster-scoped hay namespaced do implementer chọn): `v1alpha1` served, `deprecated: true`, có `deprecationWarning`; `v1` served và storage; cùng schema, conversion `None`. Đặt `~/ckad/d07/notice-old.yaml` dùng `v1alpha1`.
  - Người học: `apply` thư mục cũ → đọc lỗi `no matches for kind`; `api-resources`/`api-versions`/`explain` để tìm bản hiện hành; cài `kubectl-convert` (theo trang kubernetes.io, có kiểm sha256), chạy nó trên từng tệp; tệp nào convert không xử lý được thì sửa tay; lưu bản đã sửa ở `~/ckad/d07/fixed/`, `apply -f fixed/`. Apply `notice-old.yaml` → đọc cảnh báo → sửa sang `v1` và apply lại.
  - Implementer **đo** tệp nào `kubectl-convert` 1.37 nâng được và tệp nào không (lỗi in ra), rồi viết nội dung đúng như đo. Có ít nhất một tệp phải sửa tay (Deployment thiếu selector luôn cần sửa tay).
  - Đáp án: `NOT_SERVED` (danh sách `apiVersion` trong `legacy/` mà cluster không phục vụ, verify tính từ `api-versions`), `DEPRECATION_WARNING` (khớp `deprecationWarning` của CRD).
  - Verify: sáu object ở API hiện hành với đúng trường đề cho; mỗi tệp trong `fixed/` có `apiVersion` được phục vụ và `kubectl diff -f fixed/` không khác; Ingress phục vụ thật: `curl -H 'Host: legacy.ckad.local' http://<InternalIP cka-w1>:30080/` trả tên một Pod `legacy-web-`; `kubectl-convert` có trên `cka-cp` và đúng sha256 của bản 1.37.x; Notice `welcome` có `last-applied` ở `v1`.
- **d08 (probe và debug) trong `ckad`:**
  - Probe trên `deploy/hello` (đầu ra d02, d04 không đổi hello): `startupProbe` httpGet `/healthz` (`periodSeconds: 2`, `failureThreshold: 30`), `livenessProbe` httpGet `/healthz`, `readinessProbe` tcpSocket 8080; sidecar native `log-shipper` có `livenessProbe` exec (`pidof tail`, implementer đo lệnh có trong busybox:1.37).
  - Pod `grpc-health` (agnhost `grpc-health-checking`, cổng gRPC 5000) có readiness và liveness `grpc`.
  - **Tình huống hỏng:** `setup.sh` tạo Deployment `crashy` (busybox:1.37) đọc `/config/app.conf` từ ConfigMap `crashy-config`, nhưng ConfigMap có key `app.cfg` → in một dòng `FATAL: …` rồi thoát mã 3, CrashLoopBackOff. Người học: `get events --sort-by=.lastTimestamp`, `logs -p`, `kubectl debug <pod> --copy-to=crashy-debug --container=crashy -- sleep 3600` để `ls /config`, sửa ConfigMap. Đáp án `CRASH_EXIT` chấm theo mã thoát trong lệnh của template `crashy` (đọc từ cluster lúc verify, hay từ `lastState` của bản sao); `crashy-debug` giữ tới khi verify.
  - Ephemeral: `kubectl debug -it <Pod hello> --image=busybox:1.37 --target=hello` rồi `ps`. Dấu vết bền: `spec.ephemeralContainers` của Pod hello hiện tại có một container `busybox:1.37` với `targetContainerName: hello`. Nhiệm vụ probe phải làm **trước** (rollout tạo Pod mới làm mất ephemeral container).
  - `logs --all-containers` (hello có `log-shipper`) và `logs -c`: dạy trong Tư duy và một drill, không chấm trên lab (không để lại dấu vết bền).
  - `top`: `setup.sh` tạo năm Pod trần `load-<4 hex ngẫu nhiên>` (busybox, limits 30m), đúng một Pod chạy vòng lặp bận, ghi tên Pod đó vào `/root/.lab/ckad-d08/burner` (root, `0600`). Đáp án `TOP_CPU_POD` so với tệp đó (không so với `top` lúc verify, để không phụ thuộc metrics-server sau khi khởi động); rồi người học xoá năm Pod `load-*`, verify kiểm đã xoá.
- **Mốc `ckad-mid`:** Task 7 tạo `labs/ckad/milestones` với đúng dòng `d08 ckad-mid`. Không task nào trước đó tạo tệp này.
- **Trang web:** `stage-02.js`/`stage-03.js` viết đầy đủ bốn buổi (không dùng `skeleton()` cho d05–d08), `status: "published"`; `requires` giữ như khung. `stateOut` của d05, d06, d08 sửa cho khớp lab (không nói catalog hay shop). Nhãn mảnh `canary` → "Canary bằng tỷ lệ replica".

## Review Focus

1. **Restore qua mốc rồi chạy lại `apply.sh` của buổi mốc:** `restore ckad d08` khôi phục `ckad-mid` (chụp lúc VM dừng), rồi chạy lại `d08/apply.sh` trên chính đầu ra của nó. Kỳ vọng: không tạo thêm ephemeral container trùng, không tạo lại Pod `load-*`, verify d08 xanh → Task 6 chạy `apply.sh` lần hai trên đầu ra của nó; Task 7 đo đường mốc thật.
2. **Tỷ lệ canary dao động:** 200 request qua kube-proxy chia ngẫu nhiên; một lần chạy selftest không được đỏ vì xui → Task 3 đo ≥ 5 lần, đặt khoảng chấm rộng gấp ≥ 3 độ lệch chuẩn quanh 20%, ghi số đo.
3. **Người học làm đúng mà khác đường:** đổi selector bằng `patch`, `edit` hay `apply`; Helm dùng `-f` thay cho `--reuse-values`; Kustomize dùng `patchesStrategicMerge` (cũ, vẫn chạy) thay cho `patches`; nâng manifest bằng tay thay cho `kubectl-convert`; tạo bản sao debug bằng `--copy-to` với `--share-processes`. Verify chấm trạng thái, không chấm cách làm → mỗi task thử ít nhất một đường khác và ghi kết quả.
4. **Qua mặt:**
   - Service `web` chọn chỉ `app=web` (trộn blue và green) → đỏ;
   - canary qua Service riêng → đỏ;
   - đổi env và resources bằng hai lệnh không pause (hai ReplicaSet mới) → đỏ;
   - áp YAML thường có ConfigMap tên `dev-kz-config` không hash → đỏ;
   - tệp `fixed/` đúng nhưng object trên cluster tạo khác → đỏ (`kubectl diff`);
   - xoá `crashy` thay vì sửa ConfigMap → đỏ;
   - `TOP_CPU_POD` đoán bừa → đỏ, trừ khi trúng (1/5, ghi rõ trong nội dung là giới hạn).
5. **VM khởi động lại giữa hai buổi:** metrics-server và HPA cần 1–2 phút; ingress-nginx ở `cka-cp`; Pod `grpc-health` và `crashy-debug` là Pod trần (sống qua reboot vì node không bị xoá) → Task 6 đo verify d07, d08 sau `down` + `up`.

---

### Task 1: Lab — cảnh báo dựng lại VM liệt kê mọi snapshot

**Files:**
- Modify: `labs/lib/snapshot.sh` (`cmd_restore` nhánh xoá và dựng lại, `cmd_selftest` nhánh không `--from` không có gốc), thêm `vm_snapshot_names <vm>`
- Modify: `labs/tests/run.sh`, stub `labs/tests/stubs/multipass` (trả danh sách snapshot cho `info <vm> --snapshots --format csv`)

**Interfaces:**
- Produces: `vm_snapshot_names <vm>` in mỗi dòng một tên snapshot của VM (đọc `mp info <vm> --snapshots --format csv`, bỏ dòng tiêu đề); mã khác 0 hoặc không đọc được thì `die` (fail-closed, không xoá VM khi không biết sẽ mất gì).
- Lời cảnh báo hiện có (`gồm cả mốc: …`) giữ nguyên; thêm một dòng `Snapshot khác cũng mất: <tên…>` cho snapshot không nằm trong `milestones` của chương trình này (ví dụ `ckad-mid` khi chạy `restore cka …` trên nhánh dựng lại). `cmd_selftest` nhánh dựng sạch in cùng hai dòng đó.

- [ ] **Step 1: Viết test hỏng** trong `labs/tests/run.sh`:
  - `restore tst <buổi>` khi không mốc nào dùng được, VM có snapshot `ckad-mid` và `own-1` (khai trong `milestones` của fixture): output có `gồm cả mốc: own-1` và `Snapshot khác cũng mất: ckad-mid`, rồi huỷ ở lời hỏi (không `--yes`) → trace không có `delete`;
  - `selftest tst` (không `--from`, không `LAB_BASE`) cũng in dòng `Snapshot khác cũng mất: ckad-mid`;
  - stub trả mã 1 cho `info --snapshots` → `RC≠0`, `ERR` có `không liệt kê được snapshot`, trace không có `delete`.
- [ ] **Step 2:** Chạy LABTEST, xác nhận ca mới FAIL.
- [ ] **Step 3:** Viết `vm_snapshot_names` và hai chỗ in cảnh báo.
- [ ] **Step 4:** LABTEST, UNIT, CHECK xanh. `grep -n -iE 'cka|kubernetes' labs/lib/snapshot.sh` không có dòng mới.
- [ ] **Step 5:** Commit `fix(lab): cảnh báo dựng lại VM liệt kê cả snapshot của chương trình khác`.

### Task 2: Phần Python dùng chung cho `facts.sh` của CKAD, đo lại d01–d04 trên VM

**Files:**
- Create: `labs/ckad/common/prelude.py`, `labs/ckad/common/facts.sh`
- Modify: `labs/ckad/sessions/d01/files/{base-facts.sh,facts.sh}`, `d02..d04/files/facts.sh`, mọi `verify.sh`/`check.sh`/`apply.sh`/`solve.sh` của d01–d04 đang gửi các tệp đó vào VM
- Modify: `labs/tests/run.sh` (ca kiểm ghép prelude), `labs/ckad/README.md`

**Interfaces:**
- Produces:
  - `labs/ckad/common/prelude.py` gồm các hàm hiện bị chép: `run(*args, timeout=30, stdin=None)`, `js(rc, out)`, `k(*a, timeout=30, stdin=None)`, `kj(*a)`, `say(key, bad)`, `first(s)`, `cpu_m(q)`, `UNITS`, `mem_b(q)`, `cmdline(c)`, `by_name(lst, n)`, `ts(s)`, `load_yaml(path)` (bản có dự phòng của d04). Không có import hay hằng riêng của buổi nào.
  - `labs/ckad/common/facts.sh` (nạp bằng `.` trong script chạy trên Mac) định nghĩa `ckad_facts <tệp>`: in tệp, thay dòng đúng bằng `#@prelude` bằng nội dung `prelude.py`; tệp không có dòng đó hoặc có hai dòng thì báo lỗi ra stderr và trả mã 2.
  - Mọi chỗ gửi facts vào VM dùng `vm "$cp" "$(ckad_facts <tệp>)"`.

- [ ] **Step 1: Viết test hỏng** trong `labs/tests/run.sh`:
  - với mỗi `labs/ckad/sessions/*/files/*facts.sh`: `ckad_facts` trả 0; phần thân Python ghép xong (giữa `<<'PY'` và `PY`) qua `python3 -c 'import ast,sys; ast.parse(sys.stdin.read())'`;
  - không tệp facts nào còn `def <tên>(` trùng một hàm của `prelude.py`;
  - `ckad_facts` trên tệp thiếu `#@prelude` → mã 2.
- [ ] **Step 2:** Chạy LABTEST, xác nhận FAIL.
- [ ] **Step 3:** Viết `prelude.py` và `facts.sh` chung. Chuyển năm tệp facts sang prelude, giữ nguyên **hành vi** (cùng khoá, cùng lý do đỏ); chỗ hai bản cũ khác nhau thì giữ bản rộng hơn và ghi vào báo cáo.
- [ ] **Step 4:** LABTEST, UNIT, CHECK xanh.
- [ ] **Step 5:** Qua cổng máy chủ, ghi `df -h ~`. Chạy `./labs/lab up ckad`, rồi `./labs/lab restore cka s42 --yes` (log ra scratchpad). Chỉ khi trả 0 mới chạy `./labs/lab selftest ckad --from d01` (log). Kỳ vọng d01 8/8, d02–d04 7/7. Lần này cũng xác nhận trên VM hai bản sửa cuối của đợt 2 (vòng chờ `solve.sh` d01; `load_yaml`/`dd_bytes` của d04). Ghi danh sách snapshot của ba VM trước và sau (phải giống hệt, 11 mốc CKA).
- [ ] **Step 6:** Ghi README (prelude, kết quả selftest). `./labs/lab down ckad`. Commit `refactor(practice): ckad — phần Python dùng chung cho facts.sh, selftest d01–d04 xanh`.

### Task 3: d05 — Blue/green, canary, maxSurge/maxUnavailable, pause/resume

**Files:**
- Create: `labs/ckad/sessions/d05/{setup.sh,verify.sh,apply.sh}`, `d05/files/{web-blue.yaml,facts.sh,solve.sh}`
- Modify: `webapp/js/data/practice/ckad/stage-02.js` (d05 đầy đủ), `program.js` (nhãn mảnh `canary`), `webapp/scripts/check-data.mjs` (`practice-published:ckad` → 31), `labs/ckad/README.md` (agnhost, tỷ lệ canary đo được, `free -m`)

**Interfaces:**
- Consumes: đầu ra d04 (`verify ckad d04` xanh sau `up`; nếu đỏ thì `./labs/lab restore ckad d04 --yes`); `ckad_facts`; `base-facts.sh`.
- Produces: Deployment `web-blue`, `web-green`, `api-stable`, `api-canary`, Service `web`, `api` trong `ckad`; image agnhost đã ghim trên hai worker; `~/ckad/d05/`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| Đọc `web-blue` và Service `web` có sẵn; tạo `web-green` bằng `create deploy … $do` rồi sửa nhãn; đổi selector Service sang green, gọi thử; tạo `api-stable` 4 replica + `api-canary` 1 replica dưới Service `api`, gọi 50 lần và đếm; đặt `maxSurge`/`maxUnavailable`; pause, đổi env + resources, resume; tình huống hỏng tag sai → `rollout status` kẹt, đếm Pod Ready, ghi `STUCK_READY`, `rollout undo` | Như mục d05 trong Quyết định của plan: `BG` (hai Deployment 2/2, nhãn đúng, Service chọn green, 20/20 phản hồi `web-green-`); `CANARY` (4 + 1 Pod, Service chọn chỉ `app=api`, 5 endpoint, tỷ lệ canary trong khoảng); `ROLLING` (1/0, không paused, đúng một ReplicaSet có cả `API_VERSION=v2` và limit CPU mới, đó là ReplicaSet hiện tại); `STUCK` (ReplicaSet tag sai còn với 0 replica, `STUCK_READY` khớp); tài nguyên nhỏ; gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `./labs/lab up ckad`, `./labs/lab verify ckad d04` (xanh, hoặc restore như Interfaces). Ghi `free -m` ba node.
- [ ] **Step 2:** Đo và ghim tag agnhost (Quyết định của plan). Viết `setup.sh`, chạy `./labs/lab begin ckad d05`. Viết `verify.sh`, chạy ngay sau `begin`: mọi dòng đỏ (ghi output).
- [ ] **Step 3:** Viết `solve.sh`/`apply.sh` → xanh; `apply.sh` lần hai vẫn xanh; `begin` hai lần liền đi được. Chạy verify 5 lần, ghi tỷ lệ canary từng lần (Review Focus 2).
- [ ] **Step 4:** Phép thử qua mặt (Review Focus 4, ba ca đầu) → đỏ, trả lại → xanh. Một đường khác: đổi selector bằng `kubectl patch` → xanh.
- [ ] **Step 5:** Viết d05 đầy đủ trong `stage-02.js`. Tư duy:
  - Service là bộ cân bằng tải theo nhãn, đổi selector là đổi cả đội (như đổi bean trong Spring profile, không khởi động lại);
  - canary bằng tỷ lệ replica chỉ thô (20% là xác suất, không phải hạn ngạch; muốn chia chính xác cần Ingress/Gateway, nối CKA s29/s30);
  - `maxUnavailable: 0` giữ sức phục vụ khi image lỗi;
  - pause gom nhiều thay đổi vào một revision.
- [ ] **Step 6:** Tăng `practice-published:ckad` lên 31. CHECK, UNIT, LABTEST. `./labs/lab down ckad`. Commit `feat(practice): ckad d05 — blue/green, canary bằng replica, maxSurge/maxUnavailable, pause/resume`.

### Task 4: d06 — Helm và Kustomize góc developer, bấm giờ

**Files:**
- Create: `labs/ckad/sessions/d06/{setup.sh,verify.sh,apply.sh}`, `d06/files/{kz-base/…,facts.sh,solve.sh}`
- Modify: `stage-02.js` (d06), `check-data.mjs` (→ 32), `labs/ckad/README.md` (podinfo 6.16.0/6.17.0 image, Helm 4 đo được)

**Interfaces:**
- Consumes: đầu ra d05; `ckad_facts`; `base-facts.sh`; Helm và repo `podinfo` trên `cka-cp`.
- Produces: release `ckad/ckad-web` (4 revision, hiện tại là bản rollback về 2), Deployment `dev-kz-web`, Service `dev-kz-web`, ConfigMap `dev-kz-config-<hash>` trong `ckad`; `~/ckad/d06/{values.yaml,rendered.yaml,kz/}`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| `helm search repo podinfo --versions`; install với `-f`; upgrade với `--reuse-values --set`; upgrade hỏng `--wait --timeout`, đọc `helm status`/`history`, ghi `FAILED_REVISION`, rollback; `helm template` ra tệp; viết overlay Kustomize, `kubectl kustomize` xem trước, `apply -k`, ghi `HASHED_CM` | `HELM_HIST` (đúng 4 revision: install 6.16.0, upgrade 6.17.0, `failed` với tag 6.99.0, rollback về 2 đang `deployed`); `HELM_NOW` (chart podinfo-6.17.0, `ui.message` và `ui.color` đúng đề, Pod Ready, tài nguyên nhỏ); `TEMPLATE` (`rendered.yaml` có Deployment của release với image 6.17.0); `KZ_FILE` (`kubectl diff -k ~/ckad/d06/kz/overlays/dev` không khác); `KZ_STATE` (`dev-kz-web` 2/2 với tag đã ghim, `envFrom` trỏ ConfigMap có hash chứa `GREETING=xin-chao`, `HASHED_CM` khớp); gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d05` xanh. Kiểm `helm repo list` trên `cka-cp` (ghi kết quả). Ghi `free -m`.
- [ ] **Step 2:** Như Task 3 Step 2–3 cho d06. Đo thời gian mỗi bước Helm (kéo image `ghcr.io/stefanprodan/podinfo:6.17.0` lần đầu trên worker) để đặt `timeTargetMin`.
- [ ] **Step 3:** Qua mặt (Review Focus 4, ca ConfigMap không hash) → đỏ; Helm: release thứ hai tên khác cũng podinfo → `HELM_HIST` vẫn chấm đúng `ckad-web`, không nhầm. Đường khác: overlay dùng `patchesStrategicMerge` → xanh (ghi cảnh báo kustomize in ra).
- [ ] **Step 4:** Viết d06 đầy đủ. Tư duy:
  - Helm là `mvn` của manifest: chart = artifact có phiên bản, values = profile;
  - Helm nhớ values của revision trước (`--reuse-values` so với `--reset-values`);
  - Kustomize là overlay không template (như `application-dev.yaml` đè lên `application.yaml`);
  - hash của configMapGenerator làm Pod rollout khi config đổi.

  Nhắc rõ s37/s38 đã dạy phần chart riêng và overlay cho shop; d06 chỉ luyện tốc độ.
- [ ] **Step 5:** Tăng lên 32. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d06 — Helm install/upgrade/rollback/template, Kustomize overlay bấm giờ`.

### Task 5: d07 — API deprecation

**Files:**
- Create: `labs/ckad/sessions/d07/{setup.sh,verify.sh,apply.sh}`, `d07/files/{legacy/*.yaml,notice-crd.yaml,notice-old.yaml,facts.sh,solve.sh}`
- Modify: `stage-03.js` (d07), `check-data.mjs` (→ 33), `labs/ckad/README.md` (`kubectl-convert` bản, sha256, tệp nào convert được)

**Interfaces:**
- Consumes: đầu ra d06; `ckad_facts`; `base-facts.sh`; ingress-nginx NodePort 30080.
- Produces: CRD `notices.ckad.devprep.io`, Notice `welcome`; `legacy-web` (Deployment, Service, Ingress, PDB, HPA), CronJob `legacy-report` trong `ckad`; `/usr/local/bin/kubectl-convert` trên `cka-cp`; `~/ckad/d07/fixed/`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| `apply -f legacy/` đọc lỗi; `api-resources | grep`, `api-versions`, `explain ingress.spec.rules.http.paths --recursive`; cài `kubectl-convert` có kiểm sha256; convert từng tệp, sửa tay tệp còn lại; `apply -f fixed/`; gọi Ingress; apply `notice-old.yaml`, đọc cảnh báo, ghi `DEPRECATION_WARNING`, sửa sang v1; ghi `NOT_SERVED` | Như mục d07 trong Quyết định của plan: `CONVERT` (plugin có, sha256 đúng bản 1.37.x); `FIXED` (mọi tệp `fixed/` dùng `apiVersion` được phục vụ, đủ sáu object, `kubectl diff -f` không khác); `OBJECTS` (trường đề cho của sáu object, Deployment có selector khớp nhãn, Ingress `pathType` và backend `service.port`); `INGRESS` (curl qua 30080 trả `legacy-web-`); `NOTICE` (`welcome` last-applied `v1`, `DEPRECATION_WARNING` khớp CRD); `NOT_SERVED` khớp; gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d06` xanh. Ghi `free -m`.
- [ ] **Step 2:** Đo `kubectl-convert` 1.37.x (bản khớp `kubectl version` trên `cka-cp`, nguồn `https://dl.k8s.io/release/<v>/bin/linux/arm64/kubectl-convert` và `.sha256`) trên từng tệp `legacy/`, ghi lỗi và kết quả vào báo cáo. Chỉ sau đó mới chốt nội dung tasks.
- [ ] **Step 3:** Như Task 3 Step 2–3 cho d07. `apply.sh` cài `kubectl-convert` chạy lại được (có rồi và đúng sha256 thì bỏ qua).
- [ ] **Step 4:** Qua mặt (Review Focus 4, ca `fixed/` khác cluster) → đỏ; Ingress `pathType` đúng nhưng `port` sai → dòng `INGRESS` đỏ. Đường khác: sửa tay hết, không dùng convert → mọi dòng trừ `CONVERT` xanh (nội dung nói rõ đề có thể bắt cài plugin).
- [ ] **Step 5:** Viết d07 đầy đủ. Tư duy:
  - chính sách deprecation của Kubernetes (beta bị gỡ sau 3 bản, GA không bị gỡ) so với `@Deprecated(forRemoval = true)` của Java;
  - API server phục vụ nhiều phiên bản cùng một object, lưu ở một bản (storage version);
  - cảnh báo deprecation đến từ server, kubectl chỉ in ra.
- [ ] **Step 6:** Tăng lên 33. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d07 — api-resources/explain, kubectl convert, nâng manifest đã bị gỡ, cảnh báo deprecation của CRD`.

### Task 6: d08 — Probe đủ loại, debug kiểu developer

**Files:**
- Create: `labs/ckad/sessions/d08/{setup.sh,verify.sh,apply.sh}`, `d08/files/{crashy.yaml,grpc-health.yaml,load.sh,facts.sh,solve.sh}`
- Modify: `stage-03.js` (d08), `check-data.mjs` (→ 34), `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d07 (`deploy/hello` từ d02); `ckad_facts`; `base-facts.sh`; metrics-server.
- Produces: `deploy/hello` có ba probe và probe exec trên `log-shipper`; Pod `grpc-health`, Deployment `crashy` (đã sửa), Pod `crashy-debug`; Pod hello hiện tại có ephemeral container; không còn Pod `load-*`; `/root/.lab/ckad-d08/burner`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| Thêm startup/liveness/readiness cho hello và liveness exec cho sidecar, theo dõi rollout; viết Pod `grpc-health` với probe grpc; `get events --sort-by`, `logs -p` trên `crashy`, ghi `CRASH_EXIT`; `kubectl debug --copy-to` để xem `/config`, sửa ConfigMap; `kubectl debug -it` ephemeral vào Pod hello với `--target`; `top pod --sort-by=cpu`, ghi `TOP_CPU_POD`, xoá Pod `load-*` | `PROBES` (đúng loại, đúng đường dẫn/cổng, `failureThreshold × periodSeconds` của startup ≥ 60 giây, Pod hello Ready 2/2, `restartCount` của hello không tăng trong lúc verify); `SIDECAR_PROBE`; `GRPC` (probe grpc cổng 5000, Ready); `CRASHY` (Deployment `crashy` Available, ConfigMap có key `app.conf`, `CRASH_EXIT` khớp, `crashy-debug` là bản sao của Pod `crashy`); `EPHEMERAL`; `TOP` (`TOP_CPU_POD` khớp tệp burner, không còn Pod `load-*`); gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d07` xanh. Ghi `free -m`.
- [ ] **Step 2:** Như Task 3 Step 2–3 cho d08. Đo: thời gian khởi động JVM của hello (để chọn startup probe), message thật của `crashy`, `kubectl debug --copy-to` 1.37 giữ hay bỏ nhãn (ghi vào nội dung), lệnh exec probe chạy được trong busybox:1.37.
- [ ] **Step 3:** `apply.sh` lần hai trên chính đầu ra của nó (Review Focus 1): không thêm ephemeral container thứ hai, không tạo lại `load-*`, xanh.
- [ ] **Step 4:** Qua mặt: xoá `crashy` → đỏ; liveness dùng `tcpSocket` thay cho httpGet → `PROBES` đỏ; `TOP_CPU_POD` là một Pod `load-*` khác → đỏ.
- [ ] **Step 5:** `./labs/lab down ckad` rồi `up`, chờ; `verify ckad d07` và `verify ckad d08` vẫn xanh (Review Focus 5). Ghi thời gian.
- [ ] **Step 6:** Viết d08 đầy đủ. Tư duy:
  - startup probe thay cho `initialDelaySeconds` dài (JVM khởi động chậm, Spring Boot Actuator `liveness`/`readiness` group);
  - liveness sai giết app khoẻ;
  - probe trên sidecar native;
  - ephemeral container cho image không có shell (distroless/JRE tối giản);
  - `--copy-to` để thử mà không đụng Pod thật.
- [ ] **Step 7:** Tăng lên 34. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d08 — startup/grpc/exec probe, sidecar probe, kubectl debug, logs -p, top`.

### Task 7: Mốc `ckad-mid`, nghiệm thu đợt 3 và tài liệu

**Files:**
- Create: `labs/ckad/milestones` (một dòng `d08 ckad-mid`)
- Modify: `labs/ckad/README.md` (mốc, thời gian, kết quả nghiệm thu, bảng tài nguyên), `docs/superpowers/specs/2026-11-28-practice-ckad-design.md` (dòng `Trạng thái:` → `đợt 1–3 đã triển khai trên nhánh feat/ckad-study-guide`)

- [ ] **Step 1:** Tạo `labs/ckad/milestones`. LABTEST, CHECK xanh.
- [ ] **Step 2:** Qua cổng máy chủ, ghi `df -h ~` (phải ≥ 10 GiB, không đủ thì dừng và báo BLOCKED nhờ chủ máy dọn đĩa).
  - `up`, ghi danh sách snapshot ba VM.
  - `./labs/lab restore cka s42 --yes`; chỉ khi trả 0 mới chạy `./labs/lab selftest ckad --from d01` (log). Kỳ vọng d01…d08 đều đạt, có dòng chụp `ckad-mid`.
- [ ] **Step 3:** `./labs/lab restore ckad d08 --yes`: log cho thấy đi đường mốc (`khôi phục các VM về mốc 'ckad-mid'`), chạy lại `d08/apply.sh`, verify d08 xanh. Ghi thời gian.
- [ ] **Step 4:** `./labs/lab restore ckad d06 --yes`: đi đường gốc (mốc ở sau d06), verify d06 xanh.
- [ ] **Step 5:** Danh sách snapshot của ba VM: đúng 11 mốc CKA cũ cộng `ckad-mid`, không mất mốc nào. Đọc log: không có lệnh `delete`/`launch` VM nào.
- [ ] **Step 6:** Kiểm bằng `node`: import `webapp/js/data/practice/index.js` và in số buổi `published` của `ckad`: phải là 34.
- [ ] **Step 7:** Ghi README và dòng trạng thái của spec. Chạy CHECK, UNIT, LABTEST. `./labs/lab down ckad`.
- [ ] **Step 8:** Commit `docs: mốc ckad-mid, nghiệm thu đợt 3 thực hành CKAD`.
- [ ] **Step 9:** Liệt kê cho chủ máy những trang cần xem trên trình duyệt: `#/practice/ckad/d05` đến `d08`; hai theme; 380px.
