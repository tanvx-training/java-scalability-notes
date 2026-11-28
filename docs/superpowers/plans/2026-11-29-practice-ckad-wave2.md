# Thực hành CKAD — Đợt 2 (chặng d1: Build và thiết kế, d01–d04) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phát hành bốn buổi `d01`–`d04` của chương trình `ckad`: nội dung đầy đủ cộng script lab chạy thật trên 3 VM `cka-*`, bắt đầu từ trạng thái gốc `cka s42`. Số buổi học được của CKAD tăng từ 26 lên 30/43. Đợt này cũng là lần đầu chạy `restore ckad` qua đường gốc trên VM thật.

**Architecture:** Cùng khuôn các đợt nội dung của CKA:
- bảng "người học làm / `verify.sh` kiểm" → script đỏ rồi xanh trên VM thật → nội dung đầy đủ trong `webapp/js/data/practice/ckad/stage-01.js` → tăng `practice-published:ckad`;
- buổi khung d05–d17 giữ nguyên (`skeleton()`);
- mọi buổi CKAD làm trong namespace riêng `ckad`, không đụng release `shop`, namespace `shop` hay NetworkPolicy của nó.

Thay đổi `labs/lib/` duy nhất: buổi đầu của chương trình có `check.sh` thì chạy nó (món nợ đợt 1).

**Tech Stack:** bash 3.2 (macOS) + Multipass, Kubernetes 1.37 kubeadm (trạng thái gốc sau CKA s42), containerd, podman từ apt của Ubuntu 24.04 trên `cka-cp`, Helm (release `shop`), local-path-provisioner (StorageClass mặc định từ CKA s23), python3 trên `cka-cp` cho facts, dữ liệu ES module của `webapp/`.

**Spec:** `docs/superpowers/specs/2026-11-28-practice-ckad-design.md`:
- §5.2: bảng buổi d01–d04;
- §6: lab có gốc;
- §8: đợt 2 gồm d01–d04 và lần chạy thật `restore ckad` qua đường gốc;
- §9: an toàn VM.

Khuôn nội dung một buổi đầy đủ (các khối và trường PR8) theo `docs/superpowers/specs/2026-11-13-practice-module-cka-design.md` §5.4. Buổi mẫu: `webapp/js/data/practice/cka/stage-02.js` s15 với `labs/cka/sessions/s15/`. Plan mẫu: `docs/superpowers/plans/2026-11-24-practice-cka-wave5.md`.

## Global Constraints

- Nhánh `feat/practice-ckad-wave2` tách từ `feat/ckad-study-guide`. Không push, không merge.
- **An toàn VM (spec §9), chép nguyên vào mọi lần giao việc:**
  - Chỉ chạm VM `cka-cp`, `cka-w1`, `cka-w2`, qua `./labs/lab …` hoặc hàm `vm`/`vm_put`/`mp` của `labs/lib/multipass.sh`. Không bật, tắt, sửa, chụp, xoá hay **nhắc tên trong bất kỳ lệnh nào** một VM Multipass nào khác của chủ máy. `multipass list` chỉ được đọc và lọc `^cka-`.
  - Không đụng container hay tiến trình OrbStack/Docker/Java của chủ máy. Cần máy yên thì báo BLOCKED và nhờ chủ máy thoát OrbStack.
  - Không bao giờ `./labs/lab destroy`. Không `selftest` thiếu `--from`. Không nối `restore` và `selftest` bằng `;`: chỉ chạy bước sau khi bước trước trả 0.
- **Cổng máy chủ:**
  - Trước khi bật VM, lấy ba mẫu cách nhau 30 giây: tải 1 phút < 4 và 5 phút < 5. Kiểm thêm bằng `ps` (chỉ đọc) xem không có OrbStack Helper hay java ngốn CPU. Chờ tối đa 10 phút.
  - **Cửa sổ khởi động:** sau `up`/`restore`, tải trong VM tự nhiên lên 30–60 khoảng 10 phút. Chỉ chấm khi `kubectl get --raw /readyz` = `ok` và tải VM < 4; dòng đỏ trong cửa sổ đó không tính.
  - **Luật dừng:** tải Mac > 10 kéo dài quá 10 phút, hoặc `multipass exec`/kubectl hết giờ lặp lại → commit `wip(practice): …` phần đã đo, chạy `./labs/lab down ckad` (chạy lần hai nếu `cka-w2` hết giờ QEMU), báo BLOCKED.
  - Lệnh dài ghi log ra tệp trong scratchpad. Kết thúc mỗi task: `./labs/lab down ckad`.
- **Đĩa:** đợt này không chụp snapshot nào. Trước mỗi task có VM, ghi `df -h ~` vào báo cáo. Còn dưới 8 GiB thì dừng và báo BLOCKED (image JDK/JRE trong VM làm đĩa ảo phình ra).
- **Khoá dpkg:** mọi script gửi `apt`/`dpkg` vào VM ghép `labs/cka/sessions/s42/files/aptlock.sh` lên trước và dùng `apt_get`/`sudo_lock`.
- **Không đụng CKA:**
  - Không sửa `labs/cka/`, `webapp/js/data/practice/cka/`.
  - Không sửa namespace `shop`, release `shop`, NetworkPolicy, PV `postgres`, etcd.
  - `labs/lib/` chỉ sửa đúng Task 1. Không sửa `webapp/js/lib/`, `webapp/js/views/`.
  - `labs/lib/` không chứa chuỗi `cka`/`kubernetes`.
- **Id bất biến:** id buổi, chặng, kỹ năng (`skills.js`) và mảnh project giữ nguyên.
  - Được sửa `title`, `goals`, `stateIn`, `stateOut`, `durationMin`, `label` kỹ năng; được **thêm** id kỹ năng đã có vào `uses`.
  - Mọi kỹ năng trong `skills` của buổi phải được luyện thật trong buổi.
  - Id nhiệm vụ `t1`…, một khi phát hành, là khoá lưu tiến độ.
- **Quy ước lab của CKAD:**
  - Manifest người học ở `~/ckad/<id>/` trên `cka-cp`, đáp án ở `~/drills/<id>/answers.env`.
  - `setup.sh` tạo `~/drills/<id>` và xoá `answers.env` cũ.
  - Dữ kiện thu trong một lần gọi VM: `files/facts.sh`, chạy python3 hoặc sh, in `KHOÁ=giá-trị`, mỗi lệnh có timeout, kubectl có `--request-timeout`.
  - Vòng chờ giới hạn theo đồng hồ.
  - Chờ sau khi VM khởi động lại dùng `labs/cka/sessions/s26/files/wait.sh`, không viết bản mới.
  - `apply.sh` chạy lại nhiều lần được.
- **Trạng thái chấm phải bền:** `verify.sh` của buổi N là đầu vào của buổi N+1 và phải đạt sau `./labs/lab down ckad` + `up`. Thứ không bền (Job đã bị TTL dọn, Pod đã bị evict) chấm qua tệp bằng chứng trong `~/drills/<id>/`.
- **Mỗi dòng `verify.sh` đỏ trên trạng thái đầu vào** (đo thật, ghi output vào báo cáo). Có ít nhất một phép thử "làm lỏng" cho thấy verify không bị qua mặt. Mọi yêu cầu của nhiệm vụ đều có dòng chấm. Đáp án chấm theo sự thật đo trên cluster, không theo chuỗi đoán được.
- **Mỗi buổi phát hành:**
  - dài 60–90 phút;
  - đủ mọi khối của spec CKA §5.4 và mọi trường PR7/PR8 (`mindset`, `refs` có ≥ 1 link trong app và trang kubernetes.io, `tasks` ≥ 3, `hints` ≥ 2, `solution`, `tips` ≥ 2, `outcome.md`/`verifyOutput`/`projectDelta`, `review` 3–5, `exam.patterns`, `exam.timeTargetMin`, `exam.drills`);
  - có ít nhất một tình huống hỏng;
  - `outcome.verifyOutput` chép từ output thật;
  - task cuối là "`./labs/lab verify ckad <id>` phải đạt N/N".
- **Góc nhìn CKAD:**
  - Phần `exam` viết theo đề CKAD: câu ngắn, namespace cho sẵn, đường dẫn tệp đáp án, `timeTargetMin` 4–8 phút mỗi dạng câu.
  - Mỗi buổi có ≥ 2 `drills` có `timeLimitMin`.
  - Phần Tư duy nối Java/Spring khi tự nhiên.
  - `refs` có chương CKAD Study Guide của buổi (`#/docs/ckadbook-NN`, đã có trong khung) và bài lộ trình `#/roadmap/ckad/...` liên quan (kiểm id thật).
- Văn bản tiếng Việt, xưng "bạn", giữ thuật ngữ tiếng Anh của Kubernetes.
- **Tài nguyên:**
  - Mọi Pod trong `ckad` có requests/limits nhỏ: ≤ 50m CPU và ≤ 64Mi, riêng Pod JVM ≤ 100m và ≤ 192Mi kèm `-Xmx64m` qua `JAVA_TOOL_OPTIONS`.
  - Đo `free -m` ba node trước và sau mỗi buổi, ghi vào `labs/ckad/README.md`.
  - Image mới ghim phiên bản, có arm64; ghi nguồn và kích thước vào README.
- **Lệnh:**
  - **CHECK** `webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs`
  - **UNIT** `node --test "webapp/scripts/tests/*.test.mjs"`
  - **LABTEST** `/bin/bash labs/tests/run.sh`
- Commit tiếng Việt kiểu `feat(practice): …`, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Quyết định của plan

- **Namespace `ckad`:** tạo ở `d01/apply.sh`, có nhãn `app.kubernetes.io/part-of=ckad`. Không NetworkPolicy, không quota ở chặng d1 (quota thuộc d11).
- **Dữ kiện "gốc khoẻ" dùng chung:** viết một lần ở `labs/ckad/sessions/d01/files/base-facts.sh` (chạy trên `cka-cp`). Nó in:
  - `BASE_NODES`: 3 node Ready, kubelet v1.37.x;
  - `BASE_SHOP`: release `shop` `deployed`, các Deployment của shop Available, `postgres-0` Ready.

  Mỗi khoá in `đạt` hoặc lý do ≤ 170 ký tự. `d01/check.sh` và mọi `verify.sh` d01–d04 gọi lại tệp này qua `$SESSION_DIR/../d01/files/base-facts.sh`, không chép lại.
- **App mẫu `hello` (d01):**
  - `setup.sh` của d01 đặt `~/ckad/d01/HelloShop.java` (nguồn ở `labs/ckad/sessions/d01/files/HelloShop.java`). Đây là một tệp Java dùng `com.sun.net.httpserver`, không cần Maven:
    - cổng 8080;
    - `GET /` trả `hello-shop <APP_VERSION> uid=<uid>`;
    - `GET /healthz` trả `ok`;
    - nếu có biến `LOG_FILE` thì ghi mỗi request một dòng access log vào tệp đó (d02 dùng).
  - Người học viết Dockerfile, trong 3 bước:
    - `1.0` một stage chạy `java HelloShop.java` trên image JDK;
    - `1.1` multi-stage: `javac` trên JDK rồi chạy trên JRE, `USER 10001`;
    - lưu `podman save --format oci-archive -o ~/ckad/d01/hello-1.1.tar localhost/shop/hello:1.1`.
  - Image gốc ghim tag `eclipse-temurin:21-jdk-*` và `eclipse-temurin:21-jre-*`, bản có arm64. Implementer đo và chọn biến thể nhỏ nhất chạy được (alpine nếu có arm64, không thì noble); ghi tag chính xác và kích thước vào README.
  - Nạp vào containerd của `cka-w1` và `cka-w2`: chép tar sang node bằng ssh giữa các node (thiết lập từ CKA s01), rồi `sudo ctr -n k8s.io images import`.
  - Deployment `hello` trong `ckad` dùng `localhost/shop/hello:1.1`, `imagePullPolicy: Never`.
  - **Tình huống hỏng:** đổi sang tag `1.2` không tồn tại → Pod `ErrImageNeverPull`. Đáp án `BROKEN_IMAGE_REASON` chấm theo reason thật mà `apply.sh` đo được trên VM.
  - podman chỉ cài trên `cka-cp`.
- **d02 (multi-container) trên Deployment `hello`:**
  - initContainer `wait-catalog` (`busybox:1.37`) chờ `nslookup catalog.shop.svc.cluster.local`. Chỉ cần DNS: NetworkPolicy của `shop` chặn ingress, không chặn DNS.
  - Sidecar native `log-shipper` (`initContainers[].restartPolicy: Always`, `busybox:1.37`) chạy `tail -F` access log trên `emptyDir` `applog`, gắn chung với container `hello` (`LOG_FILE=/var/log/app/access.log`).
  - Adapter và ambassador: dạy ở Tư duy, kèm một drill và một câu review, không chấm trên lab.
  - **Tình huống hỏng:** init container chờ sai tên (`catalog.shop.svc.cluster.loca`) → Pod kẹt ở trạng thái `Init:` (implementer đo chuỗi STATUS thật). Đáp án `INIT_STUCK_STATUS` theo giá trị đo được, rồi sửa.
  - Verify gồm:
    - thứ tự initContainers (`wait-catalog` trước, `log-shipper` sau, có `restartPolicy: Always`);
    - mount chung;
    - `kubectl logs -c log-shipper` có dòng của một request vừa gọi (verify tự gọi `/` qua `kubectl exec` hoặc port-forward có timeout);
    - Pod Ready 2/2.
- **d03 (Job, CronJob) trong `ckad`, image `busybox:1.37`:**
  - Job `report-indexed`: `completionMode: Indexed`, `completions: 3`, `parallelism: 2`, in `JOB_COMPLETION_INDEX`.
  - Job `export-once`: `ttlSecondsAfterFinished: 60`. Bằng chứng: người học lưu `k get job -o yaml` vào `~/drills/d03/export-once.yaml` trước khi Job bị dọn.
  - **Tình huống hỏng:** Job `slow` với `activeDeadlineSeconds: 20` chạy `sleep 60` → condition Failed, reason `DeadlineExceeded`. Đáp án `DEADLINE_REASON`.
  - CronJob `ckad-cleanup`: `*/10 * * * *`, `concurrencyPolicy: Replace`, `suspend: true`, history 1/1; chạy thử bằng `create job cleanup-manual --from=cronjob/ckad-cleanup`.
  - Câu chọn workload: `answers.env` có `PICK_1`…`PICK_3` cho ba mô tả bài toán ghi trong `tasks`. Đáp án cố định, chấm theo bảng trong verify; mô tả phải đủ rõ để chỉ có một đáp án đúng.
- **d04 (volume tạm, projected, Downward API):** Pod `hello-info` trong `ckad` (image `localhost/shop/hello:1.1`, ghim `cka-w1` hoặc `cka-w2` bằng nodeSelector nếu cần image cục bộ) gồm:
  - env `POD_NAME`, `POD_IP` (fieldRef) và `MEM_LIMIT_MI` (resourceFieldRef `limits.memory`, divisor `1Mi`);
  - projected volume tại `/etc/shop`: ConfigMap `hello-config`, Secret `hello-secret`, downwardAPI `labels`, `serviceAccountToken` (audience `shop`, `expirationSeconds: 3600`);
  - `emptyDir` `cache`: `medium: Memory`, `sizeLimit: 16Mi`, tại `/cache`;
  - generic ephemeral volume `scratch`, 64Mi, StorageClass mặc định, tại `/scratch`.

  **Tình huống hỏng:** một Pod nháp `cache-hog` ghi 32Mi vào emptyDir Memory `sizeLimit: 16Mi` → kubelet evict. Implementer đo reason và message thật. Đáp án `EVICT_REASON`; người học lưu `k get pod cache-hog -o yaml` vào `~/drills/d04/` rồi xoá Pod.

  Verify:
  - env có giá trị đúng (so với tên và IP thật của Pod, limit thật);
  - bốn nguồn có mặt trong `/etc/shop`;
  - token có `aud` = `shop` (giải mã payload JWT bằng python3 trên `cka-cp`);
  - `/cache` là tmpfs;
  - PVC ephemeral `hello-info-scratch` Bound và bị xoá theo Pod (ownerReference);
  - bằng chứng evict trong tệp;
  - không còn Pod Failed trong `ckad`.
- **Trang web:**
  - `stage-01.js` viết đầy đủ bốn buổi (không dùng `skeleton()` cho d01–d04), `status: "published"`.
  - `requires` giữ như khung (`d01` → `cka-s39`).
  - `d01.stateIn` nói rõ phải chạy `./labs/lab restore cka s42` trước. Khối "đưa lab về trạng thái gốc" do view tự hiện từ `env.base`.
- **Thứ tự lab:** `labs/ckad/sessions/ORDER` giữ nguyên d01…d17. Đợt này chưa có `milestones` (mốc `ckad-mid` thuộc đợt 3).

## Review Focus

1. **`begin ckad d01` khi lab đang ở trạng thái khác gốc** (ví dụ vẫn ở cuối CKA s39 sau phần mượn). `check.sh` của d01 phải đỏ và in gợi ý `restore cka s42` (gợi ý begin của đợt 1), không chạy setup → Task 1 có test stub; Task 2 đo trên VM.
2. **VM khởi động lại giữa hai buổi:** image `localhost/shop/hello:*` nạp bằng `ctr import` phải còn trong containerd sau `down`/`up`; Pod `hello` với `imagePullPolicy: Never` lên lại được → Task 2 đo sau `down`+`up`.
3. **Người học làm đúng mà khác đường:** build bằng `buildah` hoặc `podman build -f`; tag thêm tên khác; chép tar bằng `multipass transfer` qua Mac thay vì ssh; đặt sidecar bằng `kubectl edit` hay `patch`. Verify chấm trạng thái, không chấm cách làm.
4. **Qua mặt:**
   - đặt `USER 10001` mà vẫn single-stage → đỏ, vì 1.1 phải nhỏ hơn 1.0 và chạy bằng JRE (không có `javac` trong image);
   - sidecar để trong `containers` thay vì native → đỏ;
   - ghi tệp bằng chứng tay mà Job không tồn tại hay chưa từng chạy → đỏ (kiểm `uid`/`ownerReferences`/`creationTimestamp` hợp lệ trong YAML);
   - token tự viết vào ConfigMap → đỏ (kiểm `aud` và chữ ký issuer của cluster qua TokenReview hoặc trường `iss`).
5. **`restore ckad <d>` qua đường gốc trên VM thật** (lần đầu): không lệnh `delete`/`launch` nào tới VM; danh sách snapshot của ba VM y hệt trước và sau → Task 5.

---

### Task 1: Lab — buổi đầu chạy `check.sh` của nó

**Files:**
- Modify: `labs/lib/session.sh` (`check_input`)
- Modify: `labs/tests/run.sh`, `labs/tests/fixtures/bse/sessions/b1/` (thêm `check.sh` ghi trace `b1/check`, trả lỗi khi `FAIL=b1/check`)

**Interfaces:**
- Produces: `check_input <id>`. Khi buổi không có buổi trước mà **có** `check.sh` thì chạy `check.sh`, và mã khác 0 làm `begin` dừng với gợi ý của `begin_fail_hint` (đợt 1). Không có `check.sh` thì giữ hành vi cũ ("chỉ cần VM đang chạy").

- [ ] **Step 1: Viết test hỏng** trong `labs/tests/run.sh` (`sess_case`):
  - `begin bse b1`: trace bắt đầu bằng `b1/check`, `RC=0`;
  - `begin bse b1` với `FAIL=b1/check`: `RC≠0`, `ERR` chứa `restore tst a2`, trace không có `b1/setup` hay `b1/apply`;
  - `begin tst a1` (không có `check.sh`): hành vi cũ, `RC=0`.
- [ ] **Step 2:** Chạy LABTEST, xác nhận ca mới FAIL.
- [ ] **Step 3:** Sửa `check_input`.
- [ ] **Step 4:** LABTEST, UNIT, CHECK xanh.
- [ ] **Step 5:** Commit `fix(lab): buổi đầu của chương trình chạy check.sh nếu có (trạng thái gốc của ckad)`.

### Task 2: d01 — Container image (podman, multi-stage, non-root, nạp containerd)

**Files:**
- Create: `labs/ckad/sessions/d01/{setup.sh,check.sh,verify.sh,apply.sh}`, `d01/files/{HelloShop.java,Dockerfile.single,Dockerfile,hello.yaml,base-facts.sh,facts.sh,solve.sh}`
- Modify: `webapp/js/data/practice/ckad/stage-01.js` (d01 đầy đủ), `webapp/scripts/check-data.mjs` (`practice-published:ckad` → 27), `labs/ckad/README.md` (image, kích thước, `free -m`)

**Interfaces:**
- Consumes: trạng thái gốc (mốc `st8-upgraded` qua `./labs/lab restore cka s42 --yes`); `aptlock.sh`; `wait.sh`.
- Produces: `d01/files/base-facts.sh` (`BASE_NODES`, `BASE_SHOP`); namespace `ckad`; image `localhost/shop/hello:1.0`, `:1.1` (podman trên `cka-cp`), `:1.1` trong containerd `k8s.io` của `cka-w1`, `cka-w2`; Deployment `ckad/hello` (1 replica, image 1.1, Service ClusterIP `hello:8080`); `~/ckad/d01/`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| Cài podman (`apt`), viết Dockerfile một stage → build `localhost/shop/hello:1.0`, `podman images` đọc kích thước; viết lại multi-stage + `USER 10001` → `:1.1`; `podman run --rm -d -p 18080:8080` thử `curl` rồi dừng; `podman save --format oci-archive` vào đường dẫn cho sẵn; chép tar sang hai worker và `ctr import`; viết Deployment + Service `hello` trong `ckad`; tình huống hỏng tag 1.2 → đọc reason, ghi `answers.env`, trả về 1.1 | podman có trên `cka-cp`; `:1.0` và `:1.1` tồn tại, `:1.1` nhỏ hơn `:1.0`; config của `:1.1` có `User` 10001 và không có `javac` trong image; tar là oci-archive chứa tag `:1.1`; image `:1.1` có trong containerd `k8s.io` của `cka-w1` và `cka-w2`; Deployment `hello` Available với image `:1.1`, `imagePullPolicy: Never`, tiến trình chạy uid 10001 (`exec id -u`), `GET /` qua Service trả `hello-shop 1.1 uid=10001`; `BROKEN_IMAGE_REASON` khớp reason thật; gốc khoẻ (`BASE_NODES`, `BASE_SHOP`) |

- [ ] **Step 1:** Qua cổng máy chủ và ghi `df -h ~`. Chạy `./labs/lab up ckad`, rồi `./labs/lab restore cka s42 --yes` (log ra scratchpad). Chờ hết cửa sổ khởi động. Ghi `free -m` ba node.
- [ ] **Step 2:** Viết `base-facts.sh` và `check.sh`. `check.sh` đạt trên trạng thái gốc. Thử làm lỏng: `kubectl -n shop scale deploy gateway --replicas=0` → `BASE_SHOP` đỏ; trả lại → xanh.
- [ ] **Step 3:** Viết `setup.sh`, chạy `./labs/lab begin ckad d01`.
  - Ghi output đo được: thời gian cài podman, kích thước hai image, reason thật của tag 1.2.
  - Viết `verify.sh`, chạy ngay sau `begin`: mọi dòng đỏ (ghi output).
  - Viết `solve.sh`/`apply.sh` → xanh; `apply.sh` lần hai vẫn xanh; `begin` hai lần liền đi được.
  - Phép thử qua mặt: `:1.1` single-stage có `USER 10001` → đỏ; Deployment dùng `:1.0` → đỏ.
- [ ] **Step 4:** `./labs/lab down ckad` rồi `up`, chờ, `verify ckad d01` vẫn xanh (image còn trong containerd).
- [ ] **Step 5:** Viết d01 đầy đủ trong `stage-01.js`. Tư duy gồm:
  - layer và cache;
  - image JDK so với JRE (như `mvn package` so với chạy jar);
  - non-root;
  - `imagePullPolicy` khi không có registry;
  - đề CKAD hay bắt `save` ra tệp.
- [ ] **Step 6:** Tăng `practice-published:ckad` lên 27. Chạy CHECK, UNIT, LABTEST. `./labs/lab down ckad`.
- [ ] **Step 7:** Commit `feat(practice): ckad d01 — image podman, multi-stage, non-root, nạp containerd`.

### Task 3: d02 — Multi-container Pod

**Files:**
- Create: `labs/ckad/sessions/d02/{setup.sh,verify.sh,apply.sh}`, `d02/files/{hello-multi.yaml,facts.sh,solve.sh}`
- Modify: `stage-01.js` (d02), `check-data.mjs` (→ 28), `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d01 (verify d01 là đầu vào); `d01/files/base-facts.sh`.
- Produces: Deployment `ckad/hello` có initContainers `wait-catalog`, `log-shipper` (native) và container `hello` với `LOG_FILE`, emptyDir `applog`; `~/ckad/d02/hello-multi.yaml`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| Thêm init container chờ DNS, sidecar native `log-shipper` và emptyDir chung bằng `kubectl edit` hoặc sửa tệp rồi apply; gọi `/` vài lần, `k logs deploy/hello -c log-shipper`; tình huống hỏng: tên DNS sai → đọc STATUS và `logs -c wait-catalog`, ghi `INIT_STUCK_STATUS`, sửa; trả lời câu adapter/ambassador ở review | Như mục d02 trong Quyết định của plan; tệp `~/ckad/d02/hello-multi.yaml` qua `apply --dry-run=server` khớp cluster; `INIT_STUCK_STATUS` khớp chuỗi `apply.sh` đo được; gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. Chạy `up`, rồi `./labs/lab restore ckad d01 --yes`. Đây là lần chạy đường gốc thật đầu tiên:
  - ghi log;
  - chụp danh sách snapshot của `cka-cp`, `cka-w1`, `cka-w2` (`multipass info <vm> --snapshots --format csv`, đúng ba tên này) trước và sau, hai danh sách phải giống hệt;
  - nếu lệnh đi vào nhánh khác đường gốc thì dừng và báo BLOCKED.
- [ ] **Step 2:** Làm như Task 2 Step 3 cho d02, kèm hai phép thử qua mặt:
  - sidecar để trong `containers` → đỏ;
  - không mount chung → đỏ.
- [ ] **Step 3:** Viết d02 đầy đủ. Tư duy:
  - init container giống `@PostConstruct` chặn khởi động, nhưng nằm ngoài JVM;
  - sidecar native so với container thường (thứ tự khởi động và dừng);
  - adapter và ambassador.
- [ ] **Step 4:** Tăng `practice-published:ckad` lên 28. Chạy CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d02 — init container, sidecar native, emptyDir chung`.

### Task 4: d03 và d04 — Job/CronJob; volume tạm, projected, Downward API

**Files:**
- Create: `labs/ckad/sessions/d03/{setup.sh,verify.sh,apply.sh}`, `d03/files/{report-indexed.yaml,export-once.yaml,slow.yaml,ckad-cleanup.yaml,facts.sh,solve.sh}`; `labs/ckad/sessions/d04/{setup.sh,verify.sh,apply.sh}`, `d04/files/{hello-info.yaml,cache-hog.yaml,facts.sh,solve.sh}`
- Modify: `stage-01.js` (d03, d04), `check-data.mjs` (→ 30), `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d02; `base-facts.sh`.
- Produces: đối tượng d03 và d04 như trong Quyết định của plan; `~/drills/d03/export-once.yaml`, `~/drills/d04/cache-hog.yaml`.

| Buổi | Người học làm | `verify.sh` kiểm |
|---|---|---|
| d03 | `create job … $do`, thêm `completionMode`/`completions`/`parallelism`, đọc log theo index; Job TTL và lưu bằng chứng trước khi bị dọn; Job `slow` chạm deadline (tình huống hỏng), đọc condition; CronJob suspend + `create job --from`; ba câu chọn workload | `report-indexed` Complete 3/3, Indexed, parallelism 2, log có index 0,1,2; bằng chứng `export-once` hợp lệ (Job thật đã Complete, có `ttlSecondsAfterFinished: 60`) và Job không còn hoặc còn với TTL; `DEADLINE_REASON=DeadlineExceeded` đúng như đo; CronJob đúng 5 trường cấu hình; `cleanup-manual` thuộc CronJob (bằng chứng qua tệp nếu bị dọn); `PICK_1..3` đúng; gốc khoẻ |
| d04 | Viết `hello-info` với env Downward API, projected volume bốn nguồn, emptyDir Memory, ephemeral volume; đọc `/etc/shop`, `df /cache`, `k get pvc`; tình huống hỏng `cache-hog` bị evict; ghi `EVICT_REASON` | Như mục d04 trong Quyết định của plan; gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. Chạy `up`, rồi `./labs/lab restore ckad d02 --yes` (đường gốc). So danh sách snapshot trước và sau như Task 3.
- [ ] **Step 2:** Làm như Task 2 Step 3 cho d03, rồi d04. Phép thử qua mặt:
  - tệp `export-once.yaml` sửa tay với `uid` giả → đỏ;
  - token tự tạo không do cluster cấp → đỏ;
  - `/cache` không phải tmpfs → đỏ.
- [ ] **Step 3:** Viết d03 và d04 đầy đủ. Tư duy:
  - d03: Indexed Job so với chia việc theo partition trong Spring Batch; `activeDeadlineSeconds` so với `backoffLimit`; TTL dọn rác.
  - d04: emptyDir Memory tính vào memory limit của container (như off-heap của JVM tính vào RSS); token có thời hạn so với Secret token cũ; Downward API thay cho việc app gọi API server để biết tên Pod.
- [ ] **Step 4:** Tăng `practice-published:ckad` lên 30. Chạy CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d03, d04 — Job Indexed/TTL/deadline, CronJob; projected volume, Downward API, emptyDir Memory`.

### Task 5: Nghiệm thu đợt 2 và tài liệu

**Files:**
- Modify: `labs/ckad/README.md` (bảng tài nguyên, thời gian `restore ckad` qua gốc, kết quả nghiệm thu), `docs/superpowers/specs/2026-11-28-practice-ckad-design.md` (dòng `Trạng thái:` → `đợt 1–2 đã triển khai trên nhánh feat/ckad-study-guide`)

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`.
  - Chạy `up`, ghi danh sách snapshot ba VM.
  - Chạy `./labs/lab restore cka s42 --yes`; chỉ khi trả 0 mới chạy `./labs/lab selftest ckad --from d01`. Kỳ vọng d01…d04 đều đạt, log ra scratchpad.
- [ ] **Step 2:** `./labs/lab restore ckad d03 --yes` (đường gốc) → verify d03 xanh. Danh sách snapshot giống hệt Step 1, không lệnh `delete`/`launch` nào (đọc log).
- [ ] **Step 3:** Kiểm bằng `node`: import `webapp/js/data/practice/index.js` và in số buổi `published` của `ckad`: phải là 30. Với d01, `todayRestoreTarget` phải là null và `baseRestoreFor` phải là `cka s42`.
- [ ] **Step 4:** Ghi README và dòng trạng thái của spec. Chạy CHECK, UNIT, LABTEST. `./labs/lab down ckad`.
- [ ] **Step 5:** Commit `docs: nghiệm thu đợt 2 thực hành CKAD`.
- [ ] **Step 6:** Liệt kê cho chủ máy những trang cần xem trên trình duyệt: `#/practice/ckad/d01` (khối trạng thái gốc, bốn buổi có nội dung) đến `d04`; hai theme; 380px.
