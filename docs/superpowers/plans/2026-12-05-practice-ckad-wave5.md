# Thực hành CKAD — Đợt 5 (chặng d6 Tốc độ và d7 Mock, d14–d17, mốc `ckad-done`, nghiệm thu cuối) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đợt này phát hành bốn buổi cuối `d14`–`d17` của chương trình `ckad`:
- `d14` là bộ 15 câu ngắn bấm giờ;
- `d15` là sáu sự cố ẩn do `lab break ckad` gây ra;
- `d16` và `d17` là hai đề mock 16 câu chấm theo domain.

Đợt này cũng chụp mốc `ckad-done` sau d15, trả các món nợ đợt 4 và nghiệm thu cả chương trình theo spec §8. Chương trình đạt 43/43 buổi.

**Architecture:**
- Hai buổi d14, d15 theo khuôn đợt 4: bảng "người học làm / `verify.sh` kiểm" → script đỏ rồi xanh trên VM thật → nội dung đầy đủ trong `webapp/js/data/practice/ckad/stage-06.js` → tăng `practice-published:ckad`.
- Lỗi có chủ ý nằm ở `labs/ckad/breaks/<id>/run.sh` và dùng lại được ở cả d15 lẫn mock. Hai đề mock theo khuôn mock CKA:
  - dữ liệu `mocks.js`;
  - `labs/ckad/mocks/<id>/{setup.sh,score.sh,files/}`;
  - buổi `kind: "mock"` có `apply.sh` (dựng đề, chạy lời giải chuẩn, chấm tới 100/100) và `verify.sh` (đề đã dựng, điểm đạt ngưỡng, gốc khoẻ).
- Chấm mock dùng lại thư viện của mock CKA, chỉ đọc, không sửa: `labs/cka/mocks/m1/files/qlib.sh` (python trên `cka-cp`: `run`, `kj`, `API`, `add`, `emit`, hạn chót chung) và `labs/cka/mocks/m1/files/scorelib.sh` (`mock_lines`, `mock_total`).
- Không sửa `labs/lib/`. `lab break` và `lab mock … start|score` đã có trong `labs/lib/session.sh`.

**Tech Stack:**
- Máy và VM: bash 3.2 (macOS), Multipass 1.16.3.
- Cluster: Kubernetes 1.37 kubeadm (gốc CKA s42), Calico v3.33.0, cert-manager v1.21.3, CRD `ShopFeature`, ingress-nginx NodePort 30080, metrics-server, local-path StorageClass.
- Công cụ trên `cka-cp`: podman (cài ở d01), repo Helm `podinfo` (CKA s37) và image podinfo 6.16.0/6.17.0 đã kéo ở d06.
- Image: agnhost 2.67.0, `busybox:1.37`, `curlimages/curl:8.23.0`.
- python3 + PyYAML trên `cka-cp`; dữ liệu ES module của `webapp/`.

**Spec:** `docs/superpowers/specs/2026-11-28-practice-ckad-design.md`:
- §5.2: d14–d17;
- §6: mốc `ckad-done` sau d15, hợp đồng mock, `breaks/`;
- §8: đợt 5 và điều kiện nghiệm thu đợt cuối;
- §9: an toàn VM;
- §10: danh sách câu mock do builder quyết, trọng số domain lệch ≤ 5 điểm %, PR10.

Khuôn một buổi đầy đủ theo `docs/superpowers/specs/2026-11-13-practice-module-cka-design.md` §5.4. Buổi mẫu: `stage-04.js`/`stage-05.js` (d09–d13). Buổi mock mẫu: `webapp/js/data/practice/cka/stage-10.js` (s52, s53), `webapp/js/data/practice/cka/mocks.js`, `labs/cka/mocks/m1/`, `labs/cka/sessions/s52/`. Plan mẫu: `docs/superpowers/plans/2026-11-30-practice-ckad-wave4.md`.

## Global Constraints

- Nhánh `feat/practice-ckad-wave5` tách từ `feat/ckad-study-guide` (105c86d, đang có PR #3 vào `main`). Plan này commit trên nhánh đợt 5. Không push, không merge.
- **An toàn VM (spec §9), chép nguyên vào mọi lần giao việc:**
  - Chỉ chạm VM `cka-cp`, `cka-w1`, `cka-w2`, qua `./labs/lab …` hoặc hàm `vm`/`vm_put`/`mp` của `labs/lib/multipass.sh`. **Không gọi `multipass exec` trực tiếp**, kể cả lệnh chỉ đọc. Không bật, tắt, sửa, chụp, xoá hay **nhắc tên trong bất kỳ lệnh nào** một VM Multipass nào khác của chủ máy. `multipass list` chỉ được đọc và lọc `^cka-`; `multipass info cka-… --snapshots` chỉ để đọc danh sách mốc.
  - Không đụng container hay tiến trình OrbStack/Docker/Java của chủ máy, cũng không đụng tiến trình của dự án khác. Cần máy yên thì chờ, rồi báo BLOCKED và nhờ chủ máy tắt OrbStack.
  - Không bao giờ `./labs/lab destroy`. Không `selftest` thiếu `--from`. Không nối `restore` và `selftest` bằng `;`: chỉ chạy bước sau khi bước trước trả 0.
- **Cổng máy chủ:**
  - Trước khi bật VM, lấy ba mẫu cách nhau 30 giây: tải 1 phút < 4 và 5 phút < 5. Chờ theo từng đoạn ≤ 25 phút; quá 45 phút vẫn chưa qua thì báo BLOCKED (không bật VM).
  - **Cửa sổ khởi động:** sau `up`/`restore`, chỉ chấm khi `kubectl get --raw /readyz` = `ok` và tải Mac < 10. Dòng đỏ trong cửa sổ đó không tính.
  - **Luật dừng:** tải Mac > 10 kéo dài quá 10 phút khi VM đang chạy, hoặc kubectl hết giờ lặp lại → commit `wip(practice): …` phần đã đo, `./labs/lab down ckad` (chạy lại nếu QEMU hết giờ), báo BLOCKED.
  - Không chạy LABTEST khi VM đang bật. multipass 1.16.3 đôi khi trả 139 sau khi phía VM đã xong: chạy lại bước đó một lần, ghi vào báo cáo.
  - Lệnh dài ghi log ra tệp trong scratchpad. Kết thúc mỗi task có VM: `./labs/lab down ckad`. Scratchpad có thể bị dọn giữa các ngày: thứ gì cần giữ thì commit.
- **Đĩa và snapshot:**
  - Trước mỗi task có VM, ghi `df -h ~`; dưới 8 GiB thì dừng, báo BLOCKED.
  - Chỉ Task 3 và Task 7 được chụp mốc, và chỉ qua `selftest`, cần ≥ 10 GiB trống (code ép).
  - `labs/ckad/milestones` có đúng hai dòng: `d08 ckad-mid` và `d15 ckad-done`. Không thêm mốc nào khác.
- **Khoá dpkg:** script nào gửi `apt`/`dpkg` vào VM ghép `labs/cka/sessions/s42/files/aptlock.sh` lên trước.
- **Không đụng CKA và hạ tầng dùng chung:**
  - Không sửa `labs/cka/` (chỉ được đọc và ghép tệp của nó vào script), `labs/lib/`, `webapp/js/data/practice/cka/`, `webapp/js/lib/`, `webapp/js/views/`.
  - Không sửa namespace `shop`, `demo`, `cert-manager`, `ingress-nginx`, `kube-system`; release Helm `shop`, `demo`, `cert-manager`; NetworkPolicy, PV `postgres`, etcd, Ingress/Gateway của shop; CRD của s39. Không gắn nhãn PSA `enforce` lên `ckad`.
  - Namespace mới chỉ được tên `ckad-<…>`; đề mock dùng `ckad-m1-qNN` và `ckad-m2-qNN`. Phép thử "làm lỏng" chỉ làm trong `ckad` và `ckad-*`.
  - **Pod mới trong `ckad` phải đạt PSA restricted**, vì `PSA_VIOLATIONS` của d09 đếm sống. Namespace `ckad-*` khác thì không cần.
- **Id bất biến:**
  - Id buổi, chặng, kỹ năng và mảnh project giữ nguyên. Được sửa `title`, `goals`, `stateIn`, `stateOut`, `durationMin`, `label`; được thêm id kỹ năng đã có vào `uses`.
  - Id nhiệm vụ `t1`…, id đề `m1`/`m2` và id câu `q1`… là khoá lưu tiến độ: đặt một lần, không đổi.
- **Quy ước lab của CKAD (như đợt 4):**
  - Manifest người học ở `~/ckad/<id>/` trên `cka-cp`, đáp án ở `~/drills/<id>/answers.env`.
  - `facts.sh` ghép prelude qua `#@prelude`, đọc đáp án bằng `load_answers`, bọc `load_yaml` trong `docs_of`. Khoá đáp án đòi vô điều kiện; lỗi đọc hiện thành lý do đỏ.
  - Mọi kubectl có `--request-timeout` hoặc `timeout`. Vòng chờ giới hạn theo đồng hồ.
  - "Tạo nếu chưa có" dùng `create_keep`. Dòng "gốc khoẻ" gọi `labs/ckad/sessions/d01/files/base-facts.sh`.
  - `apply.sh` chạy lại nhiều lần được. Pod đang terminating không được tính.
- **Trạng thái chấm phải bền:** verify của buổi N đạt sau `./labs/lab down ckad` + `up`.
- **Mỗi dòng verify phải đỏ trên trạng thái đầu vào** (đo thật). Mỗi buổi có ≥ 2 phép thử "làm lỏng" ra đỏ, có một đường khác ra xanh. Mọi yêu cầu của nhiệm vụ đều có dòng chấm.
- **Lời đỏ không lộ đáp án.** Không in giá trị mong đợi, ánh xạ lỗi ↔ namespace của d15, hay YAML lời giải. Test offline phải đi tới nhánh đỏ và grep không thấy đáp án.
- **Mỗi buổi phát hành:**
  - đủ mọi khối của spec CKA §5.4 và mọi trường PR7/PR8, như đợt 4;
  - `outcome.verifyOutput` và output của drill chép từ lần chạy thật;
  - YAML trên trang khớp từng byte với `solve.sh`;
  - shell backslash trong template literal viết đôi (`\\n`), do `webapp/scripts/tests/practice-shell.test.mjs` canh;
  - task cuối là "`./labs/lab verify ckad <id>` phải đạt N/N".

  Buổi mock theo khuôn s52/s53: tasks t1–t5, mindset, refs, hints, solution trỏ sang trang đề, outcome chép output thật của `mock … score` trước và sau lời giải.
- **Đề mock:**
  - 16 câu, 120 phút, tổng weight 100, mỗi domain đúng tỉ lệ đề (design 20, deployment 20, observability 15, environment 25, networking 20).
  - `score.sh` in đúng 16 dòng `<câu> <domain> <got> <max>`, bảng `TABLE` trùng `mocks.js` (PR11), chấm từng phần theo tiêu chí là sự thật trên cluster.
  - `solution` của từng câu là đúng các lệnh của `files/solve.sh` (solve.sh chỉ thêm `--dry-run=client -o yaml | kubectl apply -f -` và vòng chờ).
  - Tệp đáp án ghi ở `/opt/ckad-m1/`, `/opt/ckad-m2/`. Mốc "đã dựng" ở `/opt/ckad-mN/started`; điểm chỉ tính cho việc làm sau mốc này.
- **Góc nhìn CKAD:**
  - Câu ngắn, namespace cho sẵn, đường dẫn tệp đáp án; `timeTargetMin` cho từng dạng câu.
  - Mỗi buổi d14/d15 có ≥ 2 `drills` có `timeLimitMin`.
  - Phần Tư duy nối Java/Spring khi tự nhiên.
  - `refs` có chương CKAD Study Guide và bài lộ trình `#/roadmap/ckad/...` (kiểm id thật).
- Văn bản tiếng Việt, xưng "bạn", giữ thuật ngữ tiếng Anh của Kubernetes.
- **Tài nguyên:**
  - Mọi Pod mới có requests/limits ≤ 50m CPU và ≤ 64Mi. Pod JVM duy nhất là `deploy/hello`, có sẵn.
  - Image chỉ dùng loại đã có trên node (agnhost 2.67.0, `busybox:1.37`, `curlimages/curl:8.23.0`, podinfo 6.16.0/6.17.0). Image cố ý sai trong sự cố dùng tag không tồn tại của agnhost.
  - Đo `free -m` ba node trước và sau mỗi buổi, ghi vào `labs/ckad/README.md`. `cka-w2` chỉ còn khoảng 515 MiB available sau d13.
  - Nếu `cka-w2` available < 300 MiB, `setup.sh` của d15 và `setup.sh` của mock được thu về 0 replica các object sau, ghi rõ trong `stateIn`:
    - `web-*`, `api-*` (d05);
    - `dev-kz-web` (d06);
    - `front`, `api`, `db` (d13).

    Verify của d15–d17 không đọc các object đó.
- **Lệnh:**
  - **CHECK** `webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs`
  - **UNIT** `node --test "webapp/scripts/tests/*.test.mjs"`
  - **LABTEST** `/bin/bash labs/tests/run.sh` (377/377 ở đầu đợt)
- Commit tiếng Việt kiểu `feat(practice): …`, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Quyết định của plan

- **d14 (kỹ năng phòng thi, 15 câu ngắn):**
  - `setup.sh` xoá rồi tạo lại namespace `ckad-speed`, chỉ khi chưa có dấu `ckad.devprep.io/d14-setup`, như d11. Nó ghi `~/ckad/d14/README.txt` (đề 15 câu và giá trị token của s05) và lưu token vào `/root/.lab/ckad-d14/token` (root 0600).
  - Mỗi câu một object tên `sNN` trong `ckad-speed`:

    | Câu | Việc | Kỹ năng |
    |---|---|---|
    | s01 | Pod busybox `sleep 3600`, nhãn `tier=tools` | `run --labels --command` |
    | s02 | Deployment agnhost `serve-hostname` 2 replica, requests 10m/16Mi, limits 50m/32Mi | `create deploy` + `set resources` |
    | s03 | Service `s02` cổng 80 → cổng container của s02 | `expose` |
    | s04 | ConfigMap `MODE=fast`, `LEVEL=3` | `create cm --from-literal` |
    | s05 | Secret `token=<giá trị trong README.txt>` | `create secret generic` |
    | s06 | Job busybox `echo done`, completions 3, parallelism 3 | `create job` dry-run + sửa YAML |
    | s07 | CronJob `*/30 * * * *`, `suspend: true` | `create cronjob` + `patch` |
    | s08 | Pod busybox `envFrom` ConfigMap s04 | dry-run + sửa YAML |
    | s09 | ServiceAccount `s09`, Pod `s09` dùng nó | `create sa`, `serviceAccountName` |
    | s10 | ResourceQuota `pods=10`, `requests.cpu=1` | `create quota --hard` |
    | s11 | Role get/list pods và RoleBinding cho SA s09 | `create role`/`rolebinding` |
    | s12 | Nhãn `checked=yes` và annotation `owner=exam` trên Pod s01 | `label`, `annotate` |
    | s13 | `set env deploy/s02 MODE=exam`, rollout xong ở revision ≥ 2 | `set env`, `rollout status` |
    | s14 | Context mới `speed` (cluster và user của context hiện tại, namespace `ckad-speed`) trong kubeconfig của ubuntu; current-context vẫn là context ban đầu | `config set-context` |
    | s15 | `EXPLAIN_TYPE` = kiểu của `pod.spec.securityContext.runAsUser`; verify tự đọc từ `kubectl explain` | `explain` |

  - Mọi Pod của d14 có requests/limits như s02.
  - Verify có 6 dòng: `SPEED_A` (s01–s05), `SPEED_B` (s06–s10), `SPEED_C` (s11–s13), `CONTEXT` (s14), `EXPLAIN` (s15), và gốc khoẻ.
  - Lời đỏ chỉ nêu tên câu và yêu cầu còn thiếu, không in giá trị token.
- **d15 (sáu sự cố ẩn):**
  - Sáu lỗi ở `labs/ckad/breaks/`. Mỗi `run.sh` đọc namespace đích từ biến `INC_NS`; thiếu biến thì dùng `ckad-inc-drill`.
  - Mỗi lỗi tự dựng app nền bằng `create_keep` nếu chưa có: Deployment `web` (agnhost `serve-hostname`, 2 replica, `app=web`, readinessProbe đúng) và Service `web`. Rồi nó gây lỗi và **không in gì** về lỗi:

    | Lỗi | Cách gây |
    |---|---|
    | `inc-image` | `set image` sang tag agnhost không tồn tại. Rollout kẹt, Pod cũ vẫn phục vụ (maxUnavailable 0). |
    | `inc-probe` | readinessProbe sang cổng sai. Pod mới không bao giờ Ready, rollout kẹt. |
    | `inc-selector` | selector của Service `web` lệch một chữ. Endpoints rỗng. |
    | `inc-secret` | Deployment đọc `API_KEY` từ Secret `web-cred` với key không có. Pod mới `CreateContainerConfigError`. |
    | `inc-quota` | ResourceQuota `pods: "2"` cộng một rollout (đổi env). Pod surge bị từ chối, rollout kẹt. |
    | `inc-netpol` | NetworkPolicy tên trung tính `baseline` chặn mọi ingress vào `app=web`. |

  - `setup.sh` xoá và tạo lại `ckad-inc-1`…`ckad-inc-6`. Nó trộn ngẫu nhiên sáu lỗi vào sáu namespace, ghi ánh xạ vào `/root/.lab/ckad-d15/map` (root 0600), rồi gọi `lab_break` từng lỗi với `INC_NS` tương ứng. Nó cũng ghi giá trị gốc của `web-cred` cho `inc-secret`.
  - Người học, với mỗi namespace:
    - đi theo thứ tự get pod → describe → logs → events rồi mới sửa;
    - ghi `INC_1`…`INC_6`, mỗi khoá một giá trị trong `image|probe|selector|secret|quota|netpol`;
    - sửa tận gốc.
  - Sửa đúng nghĩa là:
    - `web` rollout xong, 2/2 Ready và Service có 2 endpoint;
    - một Pod tạm trong chính namespace đó gọi được `web` qua Service;
    - `API_KEY` trong container bằng giá trị gốc;
    - quota vẫn còn, `hard.pods` ≥ 3;
    - readinessProbe vẫn còn.

    Xoá quota hay xoá probe không tính là sửa. Bỏ NetworkPolicy `baseline` thì được, mà sửa nó cho phép đúng `app=web` nhận từ Pod cùng namespace cũng được.
  - Verify có 7 dòng: `INC_1`…`INC_6`, mỗi dòng gồm app khoẻ cộng loại lỗi khớp ánh xạ, và gốc khoẻ.
  - Lời đỏ nói app chưa khoẻ ở điểm nào ("rollout chưa xong", "endpoints rỗng"…) và "loại lỗi ghi chưa khớp". Nó không in loại đúng.
  - Pod tạm của verify tên `d15-probe-<4 hex>` trong `ckad-inc-N`, có resources nhỏ, luôn bị xoá (`finally` và `trap`).
  - `solve.sh` đọc ánh xạ trong tệp root rồi sửa từng namespace.
  - `labs/ckad/milestones` thêm `d15 ckad-done`.
- **Mock m1 (d16) và m2 (d17):**
  - Namespace `ckad-mN-qNN`, tệp đáp án `/opt/ckad-mN/`, `/opt/ckad-mN/started`.
  - `setup.sh` làm lần lượt:
    1. kiểm gốc khoẻ, cert-manager, CRD ShopFeature, podman, repo Helm `podinfo`; thiếu thì dừng, gợi ý `./labs/lab restore ckad d15`;
    2. xoá lần làm trước của chính đề đó;
    3. dựng các câu;
    4. ghi mốc started.

    Câu sự cố gọi lỗi ở `breaks/` với `INC_NS` của câu.
  - Danh sách câu (domain:weight) dưới đây. Lời câu, tiêu chí chấm từng phần và YAML do implementer viết theo từng dòng:

    | Câu | m1 | m2 |
    |---|---|---|
    | q1 | design:7 Pod init container ghi tệp + sidecar native đọc qua `emptyDir` | design:7 PVC local-path + volume projected (ConfigMap + downwardAPI) |
    | q2 | design:6 CronJob `concurrencyPolicy: Forbid`, giới hạn history | design:6 Job Indexed, completions/parallelism, `ttlSecondsAfterFinished` |
    | q3 | design:7 Containerfile → `podman build`, `podman save` ra `/opt/ckad-m1/q3/app.tar` | design:7 sidecar adapter đọc log qua `emptyDir` chung |
    | q4 | deployment:7 rolling update maxSurge/maxUnavailable, `set image`, `rollout undo --to-revision` | deployment:7 Kustomize overlay (namePrefix, images, configMapGenerator), `apply -k` |
    | q5 | deployment:6 canary hai Deployment chung Service, tỉ lệ 4:1 | deployment:6 blue/green: đổi selector Service sang bản green |
    | q6 | deployment:7 `helm install` podinfo 6.16.0 với `--set` | deployment:7 `helm upgrade -f values.yaml` rồi `helm rollback` |
    | q7 | observability:5 thêm liveness và readiness cho Deployment có sẵn | observability:5 sửa manifest dùng apiVersion đã gỡ (`kubectl convert` hoặc tay) |
    | q8 | observability:5 sự cố `inc-image` hoặc `inc-secret`, ghi nguyên nhân ra tệp | observability:5 sự cố `inc-probe`, ghi nguyên nhân ra tệp |
    | q9 | observability:5 Pod tốn CPU nhất theo nhãn (`top`) và dòng lỗi từ `logs -p` ra tệp | observability:5 startupProbe cho app khởi động chậm |
    | q10 | environment:7 SecurityContext: runAsNonRoot, rootfs chỉ đọc, drop ALL | environment:7 namespace PSA restricted + sửa Pod cho qua |
    | q11 | environment:6 ConfigMap từ tệp + Secret literal, nạp env và volume | environment:6 dùng CR: ShopFeature mới và đọc `status` của Certificate ra tệp |
    | q12 | environment:6 SA + Role + RoleBinding, ghi kết quả `can-i --as` ra tệp | environment:6 Secret immutable + mount `subPath` |
    | q13 | environment:6 ResourceQuota + LimitRange, Pod vừa quota | environment:6 đọc lỗi admission (quota hoặc LimitRange) và sửa manifest |
    | q14 | networking:6 sửa Service sai selector/targetPort | networking:6 Service + gọi DNS chéo namespace, ghi FQDN ra tệp |
    | q15 | networking:7 Ingress host/path, class nginx, kiểm qua 30080 | networking:7 Ingress hai path ở hai namespace cùng host |
    | q16 | networking:7 NetworkPolicy mở đúng một cặp | networking:7 NetworkPolicy egress chỉ DNS và một backend |

  - Ngưỡng: d16 đạt khi ≥ 66%, d17 khi ≥ 75% (như s52/s53).
  - `apply.sh` của d16/d17 chạy `setup.sh` của đề, rồi `files/solve.sh`, rồi chấm tới 100/100: tối đa 3 lần, cách nhau 30 giây. Lần thứ ba vẫn thiếu thì dừng lỗi.
  - Verify có 3 dòng: đề đã dựng; điểm ≥ ngưỡng (in điểm và các câu chưa đủ); câu sự cố đã sửa và gốc khoẻ.
- **Trang web:**
  - `stage-06.js` viết đầy đủ d14, d15. `stage-07.js` viết d16, d17 theo khuôn s52/s53, `status: "published"`.
  - `mocks.js` có hai đề, mỗi đề 16 câu: `id`, `domain`, `weight`, `context`, `text`, `solution`.
  - `program.js` cập nhật dòng chú thích "phát hành ở đợt sau" (không đổi id).

## Review Focus

1. **Mock bắt đầu trên trạng thái sai hoặc chạy lại giữa chừng:**
   - `mock ckad m1 start` ngay sau d13 (thiếu d15) hay khi cert-manager chưa sẵn: kỳ vọng dừng, không dựng nửa chừng, gợi ý `restore ckad d15`.
   - Chạy `start` hai lần: lần làm trước bị xoá sạch, điểm về đúng mức chưa làm.

   → Task 4 Step 3 (test offline nhánh dừng; đo `start` hai lần trên VM).
2. **Chấm mock khi apiserver chậm hoặc trong cửa sổ khởi động:** `score.sh` vẫn in đủ 16 dòng, câu thiếu dữ kiện được 0 kèm lý do khi `MOCK_WHY=1`, không treo quá hạn chót. → Task 4 Step 1 (test offline với dữ kiện rỗng và dữ kiện cắt nửa chừng).
3. **"Sửa" sự cố bằng cách xoá thứ đang chặn:** xoá quota, xoá readinessProbe, xoá Secret rồi bỏ env `API_KEY`. Kỳ vọng verify d15 đỏ, lời đỏ nói đó không phải sửa tận gốc. → Task 3 Step 4.
4. **Lộ đáp án của d15:**
   - `lab break` in ra gì đó;
   - lời đỏ của verify nhắc loại lỗi đúng;
   - tệp ánh xạ đọc được bằng user `ubuntu`;
   - tên object tiết lộ lỗi (vd. quota tên `block-pods`).

   Kỳ vọng không lộ gì. → Task 3 Step 1 (test offline grep output) và Step 4 (kiểm quyền tệp trên VM).
5. **d14 câu s14 đổi context của người học:** người học `use-context speed` rồi quên đổi lại, hoặc đổi namespace của context admin. Script lab sau đó vẫn phải chạy đúng. Kỳ vọng verify d14 đỏ với gợi ý đổi lại context ban đầu. → Task 2 Step 4.

---

### Task 1: Nợ đợt 4 và lần chạy VM đầu tiên của luật chấm egress mới

**Files:**
- Modify: `labs/ckad/sessions/d13/files/facts.sh`, `webapp/js/data/practice/ckad/stage-04.js` (drill d09), `labs/tests/run.sh`, `labs/ckad/README.md`

- [ ] **Step 1: Viết test hỏng** trong `labs/tests/run.sh`, theo `d13_case` sẵn có:
  - `front-egress` có rule DNS đúng tới kube-system **cộng** một rule cổng 53 không có `to` → `NETPOL` đỏ: "DNS mở ra mọi đích".
  - namespaceSelector `kubernetes.io/metadata.name NotIn [kube-system]` ở `api-from-front` hay ở rule tới api → đỏ: "namespaceSelector phải chọn đúng ckad-back hoặc ckad-front".
  - `api-from-front` không có `ports` → đỏ, cùng luật với rule tới api (đòi cổng 8080).
  - Grep `stage-04.js`: drill d09 không còn `items[0]` khi chọn Pod của `app=hello`.
- [ ] **Step 2:** LABTEST, xác nhận các ca mới FAIL.
- [ ] **Step 3:** Sửa `d13/files/facts.sh`. Sửa drill d09 dùng bộ lọc không terminating như `d09/files/solve.sh`, chỉ đổi dòng lệnh; output đã đo giữ nguyên nếu không đổi.
- [ ] **Step 4:** LABTEST, UNIT, CHECK xanh.
- [ ] **Step 5:** Qua cổng máy chủ, ghi `df -h ~`. `./labs/lab up ckad`, `./labs/lab restore ckad d13 --yes` (đường `ckad-mid` rồi d09–d13). Rồi `verify ckad d13` 4/4: đây là lần chạy VM đầu tiên của luật chấm hình dạng egress tới api. Thử hai đường khác trên VM:
  - rule tới api viết bằng `matchExpressions` → xanh;
  - gộp rule DNS và rule api trong một egress entry → xanh.

  Ghi output.
- [ ] **Step 6:** `./labs/lab down ckad`. Ghi README. Commit `fix(practice): ckad d13 — chặn DNS mở mọi đích, namespaceSelector NotIn, ports của api-from-front; drill d09 bỏ items[0]`.

### Task 2: d14 — kỹ năng phòng thi, 15 câu ngắn bấm giờ

**Files:**
- Create: `labs/ckad/sessions/d14/{setup.sh,verify.sh,apply.sh}`, `d14/files/{facts.sh,solve.sh}`
- Modify: `webapp/js/data/practice/ckad/stage-06.js` (d14 đầy đủ), `webapp/scripts/check-data.mjs` (`practice-published:ckad` → 40), `labs/tests/run.sh`, `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d13 (`verify ckad d13` xanh); `ckad_facts`; `create_keep`; `base-facts.sh`.
- Produces: namespace `ckad-speed` với s01–s13; context `speed` trong kubeconfig của ubuntu; `/root/.lab/ckad-d14/token`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| `alias k=kubectl`, `export do="--dry-run=client -o yaml"`; làm 15 câu trong `~/ckad/d14/README.txt` theo bảng Quyết định, bấm giờ cả bộ; ghi `EXPLAIN_TYPE` | `SPEED_A`, `SPEED_B`, `SPEED_C`, `CONTEXT`, `EXPLAIN` như Quyết định; gốc khoẻ |

- [ ] **Step 1:** Test offline trước (`d14_case` với kubectl giả):
  - mỗi dòng đỏ trên trạng thái trống;
  - lời đỏ không chứa token;
  - `CONTEXT` đỏ khi current-context là `speed` (Review Focus 5);
  - `EXPLAIN` đỏ khi khoá thiếu.

  LABTEST: FAIL.
- [ ] **Step 2:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d13` xanh. Ghi `free -m`. Viết `setup.sh`, `begin ckad d14`. Viết `verify.sh`, chạy ngay: mọi dòng đỏ (ghi output).
- [ ] **Step 3:** Viết `solve.sh`/`apply.sh` → xanh; `apply.sh` lần hai vẫn xanh; `begin` hai lần liền đi được. Bấm giờ từng câu theo lời giải để đặt `timeTargetMin` (cả bộ và từng nhóm).
- [ ] **Step 4:** Thử qua mặt:
  - để current-context là `speed` → `CONTEXT` đỏ có gợi ý `use-context` về context ban đầu;
  - s06 chỉ `completions: 3` mà thiếu `parallelism` → `SPEED_B` đỏ.

  Đường khác: s04 viết bằng YAML → xanh.
- [ ] **Step 5:** `down` + `up`, rồi verify d14 xanh. LABTEST xanh sau `down`.
- [ ] **Step 6:** Viết d14 đầy đủ. Tư duy:
  - phòng thi là ngân sách thời gian, imperative trước rồi mới YAML;
  - `$do` và `explain` thay cho trí nhớ;
  - đổi context và namespace là điểm mất ngớ ngẩn nhất.

  Mỗi câu trong bảng là một `tasks` hoặc gộp theo nhóm; drills là hai bộ 5 câu khác (`timeLimitMin`).
- [ ] **Step 7:** Tăng lên 40. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d14 — kỹ năng phòng thi: imperative, dry-run, explain, context, 15 câu bấm giờ`.

### Task 3: d15 — sáu sự cố ẩn, `lab break ckad`, mốc `ckad-done`

**Files:**
- Create:
  - `labs/ckad/breaks/{inc-image,inc-probe,inc-selector,inc-secret,inc-quota,inc-netpol}/run.sh`
  - `labs/ckad/breaks/common/app.yaml` (app nền dùng chung; check-data không quét thư mục không có `run.sh`, implementer kiểm PR11 chấp nhận)
  - `labs/ckad/sessions/d15/{setup.sh,verify.sh,apply.sh}`, `d15/files/{facts.sh,solve.sh}`
- Modify: `labs/ckad/milestones` (`d15 ckad-done`), `stage-06.js` (d15), `check-data.mjs` (→ 41), `labs/tests/run.sh`, `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d14; `create_keep`; `base-facts.sh`; `lab_break` (`labs/lib/session.sh`, chạy `run.sh` trong subshell với `set -e`).
- Produces:
  - `INC_NS=<ns> lab_break inc-<x>` dùng được từ `setup.sh` của mock;
  - `./labs/lab break ckad inc-<x>` gây lỗi trong `ckad-inc-drill`;
  - namespace `ckad-inc-1`…`6`, `/root/.lab/ckad-d15/{map,api-key}`;
  - mốc `ckad-done`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| Với từng `ckad-inc-N`: `get pod,rs,svc,ep,quota,netpol`, `describe`, `logs`, `get events --sort-by=.lastTimestamp`; xác định loại lỗi, ghi `INC_N`, sửa tận gốc; bấm giờ mỗi sự cố | `INC_1`…`INC_6` như Quyết định; gốc khoẻ |

- [ ] **Step 1:** Test offline trước:
  - mỗi `run.sh` không in gì ra stdout;
  - verify với kubectl giả: mỗi loại "sửa bằng xoá" ra đỏ (Review Focus 3);
  - lời đỏ không chứa loại lỗi đúng (Review Focus 4);
  - `INC_N` sai giá trị → đỏ "loại lỗi ghi chưa khớp".

  LABTEST: FAIL.
- [ ] **Step 2:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d14` xanh. Ghi `free -m`.
  - Đo từng lỗi riêng bằng `./labs/lab break ckad inc-<x>` trong `ckad-inc-drill`: triệu chứng thật (status, events, message) ghi vào README, và "Pod cũ vẫn phục vụ" đúng như bảng.
  - Viết `setup.sh`, `begin ckad d15`. Viết `verify.sh`, chạy ngay: mọi dòng đỏ.
- [ ] **Step 3:** Viết `solve.sh`/`apply.sh` → 7/7; `apply.sh` lần hai vẫn xanh. `begin` lần hai đổi ánh xạ và vẫn đi được. Bấm giờ mỗi sự cố theo lời giải.
- [ ] **Step 4:** Thử qua mặt:
  - xoá quota → `INC` đỏ;
  - xoá readinessProbe → `INC` đỏ;
  - ghi `INC_N` theo thứ tự đoán → đỏ khi lệch.

  Kiểm `/root/.lab/ckad-d15/map` là root 0600, user ubuntu không đọc được (Review Focus 4). Đường khác: sửa `baseline` cho phép cùng namespace thay vì xoá → xanh.
- [ ] **Step 5:** `down` + `up`, rồi verify d15 xanh.
- [ ] **Step 6:** Thêm `d15 ckad-done` vào milestones. Kiểm `df -h ~` ≥ 10 GiB. Chạy `./labs/lab restore ckad d13 --yes`; chỉ khi rc 0 mới chạy `./labs/lab selftest ckad --from d14` (log): d14, d15 đạt và chụp `ckad-done`. Rồi `./labs/lab restore ckad d15 --yes`: log đi đường `ckad-done`, verify d15 xanh. Ghi danh sách snapshot ba VM: 11 mốc CKA + `ckad-mid` + `ckad-done`.
- [ ] **Step 7:** Viết d15 đầy đủ. Tư duy:
  - triage là thuật toán cố định, không phải trực giác;
  - lỗi ẩn (rollout kẹt mà Pod cũ vẫn phục vụ) như canary hỏng mà load balancer vẫn trả 200;
  - events là log của control plane.

  Drills dùng `./labs/lab break ckad inc-<x>` (mỗi drill một lỗi, `timeLimitMin`).
- [ ] **Step 8:** Tăng lên 41. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d15 — sáu sự cố ẩn bấm giờ, lab break ckad, mốc ckad-done`.

### Task 4: Mock m1 và buổi d16

**Files:**
- Create: `labs/ckad/mocks/m1/{setup.sh,score.sh}`, `m1/files/{stage.sh,facts.sh,solve.sh}`, `labs/ckad/sessions/d16/{apply.sh,verify.sh}`
- Modify: `webapp/js/data/practice/ckad/mocks.js` (m1), `stage-07.js` (d16 đầy đủ), `check-data.mjs` (→ 42), `labs/tests/run.sh`, `labs/ckad/README.md`

**Interfaces:**
- Consumes: mốc `ckad-done`; `labs/cka/mocks/m1/files/qlib.sh` và `scorelib.sh` (chỉ ghép, không sửa); `INC_NS=… lab_break inc-…` (Task 3); `base-facts.sh`.
- Produces:
  - `./labs/lab mock ckad m1 start|score`;
  - `labs/ckad/mocks/m1/score.sh` với `TABLE="q1:design:7 …"` trùng `mocks.js`;
  - `files/stage.sh` dùng lại được cho m2 nếu tiện (m2 ghép theo đường `../m1/files/…` như CKA).

- [ ] **Step 1:** Test offline trước:
  - `score.sh` với dữ kiện rỗng in đúng 16 dòng, tất cả 0, `mock_total` = `0 100`;
  - dữ kiện cắt nửa chừng vẫn đủ 16 dòng (Review Focus 2);
  - `TABLE` trùng `mocks.js` (CHECK PR11 bắt);
  - tổng weight = 100 và mỗi domain đúng tỉ lệ (PR10);
  - `setup.sh` với base-facts giả thiếu ShopFeature thì dừng trước khi dựng, in gợi ý `restore ckad d15` (Review Focus 1).

  LABTEST/CHECK: FAIL.
- [ ] **Step 2:** Viết 16 câu trong `mocks.js` theo bảng Quyết định. Mỗi `solution` ghi thời gian mục tiêu, lệnh, và cách chấm từng phần. Viết `stage.sh`, `facts.sh`, `solve.sh`, `score.sh`, `setup.sh`.
- [ ] **Step 3:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `restore ckad d15 --yes` (đường `ckad-done`). Ghi `free -m`.
  - `mock ckad m1 start`, rồi `mock ckad m1 score`: ghi output, mọi câu 0 hoặc gần 0.
  - Chạy `start` lần hai: điểm về như cũ (Review Focus 1).
  - Chạy `solve.sh`, `MOCK_WHY=1 … score`: 100/100.
  - Mỗi câu thử một cách làm sai thường gặp → mất đúng phần điểm đó; ghi bảng vào báo cáo.
- [ ] **Step 4:** Viết `d16/apply.sh`, `d16/verify.sh` theo khuôn s52 (ngưỡng 66%). `verify` ngay sau `start` → đỏ; `apply.sh` → 3/3; `down` + `up` → verify 3/3.
- [ ] **Step 5:** Viết d16 đầy đủ theo khuôn s52. Outcome chép output thật: score trước lời giải, score sau lời giải, dòng `devprep-mock:v1:ckad:m1:…`.
- [ ] **Step 6:** Tăng lên 42. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad mock m1 — 16 câu chấm theo domain, buổi d16`.

### Task 5: Mock m2 và buổi d17

**Files:**
- Create: `labs/ckad/mocks/m2/{setup.sh,score.sh}`, `m2/files/{stage.sh,facts.sh,solve.sh}`, `labs/ckad/sessions/d17/{apply.sh,verify.sh}`
- Modify: `mocks.js` (m2), `stage-07.js` (d17 đầy đủ), `check-data.mjs` (→ 43), `labs/tests/run.sh`, `labs/ckad/README.md`, `program.js` (chú thích)

**Interfaces:**
- Consumes: như Task 4; `labs/ckad/mocks/m1/files/*` dùng chung nếu Task 4 tách ra.
- Produces: `./labs/lab mock ckad m2 start|score`.

- [ ] **Step 1:** Test offline như Task 4 Step 1 cho m2.
- [ ] **Step 2:** Viết 16 câu m2 theo bảng Quyết định, khó hơn m1 một bậc: nhiều câu có bước "đọc rồi sửa". Viết script.
- [ ] **Step 3:** Qua cổng máy chủ. `up`, `restore ckad d15 --yes`. Đo như Task 4 Step 3. Thêm hai phép đo:
  - `mock ckad m1 start` sau m2 không làm hỏng m2, và ngược lại (hai đề không dọn nhầm của nhau);
  - q7 (apiVersion đã gỡ) chạy được bằng `kubectl convert` có sẵn từ d07.
- [ ] **Step 4:** `d17/apply.sh`, `d17/verify.sh` (ngưỡng 75%). Đo như Task 4 Step 4.
- [ ] **Step 5:** Viết d17 đầy đủ theo khuôn s53. Đây là buổi cuối, nên `stateOut` nói chương trình đã xong và đường quay về CKA.
- [ ] **Step 6:** Tăng lên 43. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad mock m2 — 16 câu khó hơn, buổi d17`.

### Task 6: Kiểm chéo dữ liệu chương trình

**Files:**
- Modify: `webapp/js/data/practice/ckad/program.js`, `labs/ckad/README.md`, `webapp/scripts/tests/` (một test mới nếu thiếu)

- [ ] **Step 1:** Test UNIT mới `practice-ckad-final.test.mjs`. Nó import `webapp/js/data/practice/index.js` và khẳng định:
  - `ckad` có 43 buổi, cả 43 `published`;
  - hai đề mock, mỗi đề 16 câu, tổng weight 100;
  - mọi buổi d01–d17 có thư mục lab và `ORDER` đủ 17 dòng;
  - không buổi nào còn `status: "skeleton"`.
- [ ] **Step 2:** Sửa mọi chú thích còn nói "đợt sau" hay "buổi khung" trong `program.js`, `skeleton.js` (giữ hàm nếu còn dùng), README. UNIT, CHECK xanh.
- [ ] **Step 3:** Commit `chore(practice): ckad — dữ liệu chương trình đủ 43 buổi, bỏ chú thích khung`.

### Task 7: Nghiệm thu đợt cuối (spec §8)

**Files:**
- Modify: `labs/ckad/README.md` (nghiệm thu cuối: thời gian, kết quả, bảng tài nguyên, danh sách mốc), `docs/superpowers/specs/2026-11-28-practice-ckad-design.md` (dòng `Trạng thái:` → `đã triển khai đủ (đợt 1–5) trên nhánh feat/ckad-study-guide`)

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`, phải ≥ 10 GiB vì selftest chụp lại `ckad-mid` và `ckad-done`. `up`, ghi danh sách snapshot ba VM.
- [ ] **Step 2:** `./labs/lab restore cka s42 --yes`. Chỉ khi rc 0 mới chạy `./labs/lab selftest ckad --from d01` (log, chạy nền, mẫu tải mỗi phút). Kỳ vọng:
  - d01…d17 đều đạt;
  - đúng hai lần chụp mốc (`ckad-mid` sau d08, `ckad-done` sau d15);
  - không có lệnh `delete`/`launch` VM nào trong log.

  Selftest dừng giữa chừng vì luật dừng thì ghi buổi đã đạt, `down`, báo BLOCKED kèm lệnh `--from` để chạy tiếp.
- [ ] **Step 3:** `./labs/lab restore ckad d08 --yes`: log đi đường `ckad-mid`, rồi `verify ckad d08` xanh. `./labs/lab restore ckad d15 --yes`: log đi đường `ckad-done`, rồi `verify ckad d15` xanh.
- [ ] **Step 4:** `mock ckad m1 start` rồi `mock ckad m1 score`: in dòng `devprep-mock:v1:ckad:m1:<ngày>:design=…`. Làm như vậy với m2.
- [ ] **Step 5:** Danh sách snapshot ba VM: đúng 11 mốc CKA cộng `ckad-mid` và `ckad-done`, không thêm, không mất.
- [ ] **Step 6:** Ghi README và dòng trạng thái của spec. `./labs/lab down ckad`, ba VM Stopped. CHECK, UNIT, LABTEST.
- [ ] **Step 7:** Commit `docs: nghiệm thu cuối chương trình thực hành CKAD (43/43)`.
- [ ] **Step 8:** Liệt kê cho chủ máy những trang cần xem trên trình duyệt:
  - `#/practice/ckad/d14` đến `d17`;
  - `#/practice/ckad/mock/m1`, `m2` (dán dòng `devprep-mock` thử);
  - hai theme, bề ngang 380px.
