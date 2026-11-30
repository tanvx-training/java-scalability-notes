# Thực hành CKAD — Đợt 4 (chặng d4 Môi trường và d5 Mạng, d09–d13) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phát hành năm buổi `d09`–`d13` của chương trình `ckad` (nội dung đầy đủ cộng script lab chạy thật trên 3 VM `cka-*`), trả các món nợ nhỏ của đợt 3. Số buổi học được của CKAD tăng từ 34 lên 39/43. Đợt này không chụp mốc mới (`ckad-done` thuộc đợt 5).

**Architecture:**
- Cùng khuôn đợt 3: bảng "người học làm / `verify.sh` kiểm" → script đỏ rồi xanh trên VM thật → nội dung đầy đủ trong `webapp/js/data/practice/ckad/stage-04.js` (d09–d12) và `stage-05.js` (d13) → tăng `practice-published:ckad`.
- Buổi nào cũng làm trong namespace `ckad` hoặc namespace mới tên `ckad-<…>`. Không đụng `shop`, `demo`, `cert-manager`, `ingress-nginx`, NetworkPolicy của shop, Issuer `shop/selfsigned`, CRD `shopfeatures.shop.example.com`.
- `facts.sh` ghép prelude chung qua `#@prelude` (đợt 3). Lệnh "tạo nếu chưa có" trong `setup.sh` dùng một hàm chung mới (Task 1), không chép idiom.
- Không sửa `labs/lib/`.

**Tech Stack:** bash 3.2 (macOS) + Multipass 1.16.3, Kubernetes 1.37 kubeadm (trạng thái gốc sau CKA s42), Calico v3.33.0 (thực thi NetworkPolicy), cert-manager v1.21.3 (từ CKA s39, controller trên `cka-cp`), CRD `ShopFeature` (s39, không có controller), ingress-nginx NodePort 30080 (s29), Pod Security Admission có sẵn trong kube-apiserver, image `registry.k8s.io/e2e-test-images/agnhost:2.67.0` và `busybox:1.37` (đã có trên hai worker), python3 trên `cka-cp` cho facts, dữ liệu ES module của `webapp/`.

**Spec:** `docs/superpowers/specs/2026-11-28-practice-ckad-design.md`:
- §5.2: bảng buổi d09–d13;
- §6: lab có gốc, mốc (đợt này không thêm);
- §8: đợt 4 là d09–d13;
- §9: an toàn VM.

Khuôn nội dung một buổi đầy đủ theo `docs/superpowers/specs/2026-11-13-practice-module-cka-design.md` §5.4. Buổi mẫu: `stage-02.js`/`stage-03.js` d05–d08 với `labs/ckad/sessions/d05..d08/`. Plan mẫu: `docs/superpowers/plans/2026-11-29-practice-ckad-wave3.md`.

## Global Constraints

- Nhánh `feat/practice-ckad-wave4` tách từ `feat/ckad-study-guide` (commit chứa plan này). Không push, không merge.
- **An toàn VM (spec §9), chép nguyên vào mọi lần giao việc:**
  - Chỉ chạm VM `cka-cp`, `cka-w1`, `cka-w2`, qua `./labs/lab …` hoặc hàm `vm`/`vm_put`/`mp` của `labs/lib/multipass.sh`. **Không gọi `multipass exec` trực tiếp**, kể cả lệnh chỉ đọc. Không bật, tắt, sửa, chụp, xoá hay **nhắc tên trong bất kỳ lệnh nào** một VM Multipass nào khác của chủ máy. `multipass list` chỉ được đọc và lọc `^cka-`.
  - Không đụng container hay tiến trình OrbStack/Docker/Java của chủ máy, cũng không đụng tiến trình của dự án khác (vd. `vitest`). Cần máy yên thì chờ, rồi báo BLOCKED.
  - Không bao giờ `./labs/lab destroy`. Không `selftest` thiếu `--from`. Không nối `restore` và `selftest` bằng `;`: chỉ chạy bước sau khi bước trước trả 0.
- **Cổng máy chủ:**
  - Trước khi bật VM, lấy ba mẫu cách nhau 30 giây: tải 1 phút < 4 và 5 phút < 5. Chờ theo từng đoạn ≤ 25 phút; quá 45 phút vẫn chưa qua thì báo BLOCKED (không bật VM).
  - **Cửa sổ khởi động:** sau `up`/`restore`, chỉ chấm khi `kubectl get --raw /readyz` = `ok` và tải VM < 4; dòng đỏ trong cửa sổ đó không tính. Multipass từng mất ~55 phút mới bật xong VM: thấy `TLS handshake timeout` ngay sau restore thì chờ rồi chạy lại verify, ghi vào báo cáo.
  - **Luật dừng:** tải Mac > 10 kéo dài quá 10 phút khi VM đang chạy, hoặc kubectl hết giờ lặp lại → commit `wip(practice): …` phần đã đo, `./labs/lab down ckad` (chạy lần hai nếu QEMU hết giờ), báo BLOCKED.
  - multipass 1.16.3 đôi khi trả 139 sau khi phía VM đã xong: chạy lại bước đó một lần, ghi vào báo cáo.
  - Lệnh dài ghi log ra tệp trong scratchpad. Kết thúc mỗi task có VM: `./labs/lab down ckad`.
- **Đĩa và snapshot:** không task nào chụp snapshot (không thêm dòng vào `labs/ckad/milestones`). Trước mỗi task có VM, ghi `df -h ~`; dưới 8 GiB thì dừng, báo BLOCKED.
- **Khoá dpkg:** script nào gửi `apt`/`dpkg` vào VM ghép `labs/cka/sessions/s42/files/aptlock.sh` lên trước (đợt này không dự kiến cài gói).
- **Không đụng CKA và hạ tầng dùng chung:**
  - Không sửa `labs/cka/`, `labs/lib/`, `webapp/js/data/practice/cka/`, `webapp/js/lib/`, `webapp/js/views/`.
  - Không sửa namespace `shop`, `demo`, `cert-manager`, `ingress-nginx`, `kube-system`; release Helm `shop`, `demo`, `cert-manager`; NetworkPolicy, PV `postgres`, etcd, Ingress/Gateway của shop; CRD của s39.
  - Không gắn nhãn Pod Security `enforce` lên namespace `ckad` (Pod luyện tập của d02–d08 không đạt restricted; bản dry-run `--dry-run=server` thì được).
  - Namespace mới chỉ được tên `ckad-<…>`. Phép thử "làm lỏng" chỉ làm trong các namespace đó và `ckad` (bộ phân loại quyền chặn `kubectl -n shop scale`).
- **Id bất biến:** id buổi, chặng, kỹ năng (`skills.js`) và mảnh project giữ nguyên.
  - Được sửa `title`, `goals`, `stateIn`, `stateOut`, `durationMin`, `label` kỹ năng; được **thêm** id kỹ năng đã có vào `uses`.
  - Mọi kỹ năng trong `skills` của buổi phải được luyện thật trong buổi.
  - Id nhiệm vụ `t1`…, một khi phát hành, là khoá lưu tiến độ.
- **Quy ước lab của CKAD** (như đợt 3):
  - Manifest người học ở `~/ckad/<id>/` trên `cka-cp`, đáp án ở `~/drills/<id>/answers.env`; `setup.sh` tạo `~/drills/<id>` và xoá `answers.env` cũ.
  - Dữ kiện thu trong một lần gọi VM: `files/facts.sh` in `KHOÁ=giá-trị`, mỗi lệnh có timeout, kubectl có `--request-timeout`. Phần Python bắt đầu bằng `#@prelude`, đọc đáp án bằng `load_answers`, không định nghĩa lại hàm hay hằng của prelude. Khoá đáp án đòi vô điều kiện; lỗi đọc YAML/JSON hiện thành lý do đỏ.
  - Vòng chờ giới hạn theo đồng hồ (`SECONDS`/`time.monotonic()`), không theo số lần.
  - Chờ sau khi VM khởi động lại dùng `labs/cka/sessions/s26/files/wait.sh`; chờ cert-manager dùng `labs/cka/sessions/s39/files/wait-cm.sh`. Dòng "gốc khoẻ" gọi `labs/ckad/sessions/d01/files/base-facts.sh`.
  - "Tạo nếu chưa có, lỗi khác thì dừng" trong `setup.sh` dùng `create_keep` (Task 1).
  - `apply.sh` chạy lại nhiều lần được, kể cả trên chính đầu ra của nó.
  - Pod đang terminating (`deletionTimestamp`) không được tính khi chấm.
- **Trạng thái chấm phải bền:** `verify.sh` của buổi N là đầu vào của buổi N+1 và phải đạt sau `./labs/lab down ckad` + `up`. Thứ không bền chấm qua dấu vết bền trên cluster hoặc tệp bằng chứng trong `~/drills/<id>/`. Tệp bằng chứng do người học tự ghi thì nội dung trang phải nói rõ verify chỉ kiểm hình dạng.
- **Mỗi dòng `verify.sh` đỏ trên trạng thái đầu vào** (đo thật, ghi output vào báo cáo). Có ít nhất hai phép thử "làm lỏng" mỗi buổi cho thấy verify không bị qua mặt. Mọi yêu cầu của nhiệm vụ đều có dòng chấm. Đáp án chấm theo sự thật đo trên cluster hoặc ghi lúc `setup.sh`, không theo chuỗi đoán được từ đề.
- **Mỗi buổi phát hành:**
  - dài 60–90 phút;
  - đủ mọi khối của spec CKA §5.4 và mọi trường PR7/PR8 (`mindset`, `refs` có ≥ 1 link trong app và trang kubernetes.io, `tasks` ≥ 3, `hints` ≥ 2, `solution`, `tips` ≥ 2, `outcome.md`/`verifyOutput`/`projectDelta`, `review` 3–5, `exam.patterns`, `exam.timeTargetMin`, `exam.drills`);
  - có ít nhất một tình huống hỏng;
  - `outcome.verifyOutput` chép từ output thật, và YAML lời giải trên trang khớp `solve.sh`;
  - task cuối là "`./labs/lab verify ckad <id>` phải đạt N/N".
- **Góc nhìn CKAD:**
  - Phần `exam` viết theo đề CKAD: câu ngắn, namespace cho sẵn, đường dẫn tệp đáp án, `timeTargetMin` 4–8 phút mỗi dạng câu. Mỗi buổi có ≥ 2 `drills` có `timeLimitMin`.
  - Phần Tư duy nối Java/Spring khi tự nhiên.
  - `refs` có chương CKAD Study Guide (đã có trong khung) và bài lộ trình `#/roadmap/ckad/...` liên quan (kiểm id thật).
  - Không lặp buổi đã mượn: d10 so với s35 (RBAC: d10 chỉ làm automount, token, `can-i --as`, đọc lỗi admission); d11 so với s12/s17/s18 (d11 là bản bấm giờ với literal/file/env-file, `items`, `subPath`, `immutable`, namespace mới); d12 so với s39 (d12 dùng CR, không viết CRD hay cài operator); d13 so với s27/s29/s31/s32 (d13 là đề nhiều namespace trên namespace riêng, không đụng shop).
- Văn bản tiếng Việt, xưng "bạn", giữ thuật ngữ tiếng Anh của Kubernetes.
- **Tài nguyên:**
  - Mọi Pod mới có requests/limits nhỏ: ≤ 50m CPU và ≤ 64Mi. Không thêm Pod JVM; `deploy/hello` (JVM có sẵn) chỉ được rollout.
  - `cka-w2` chỉ còn khoảng 360–400 MiB available sau d08. Đo `free -m` ba node trước và sau mỗi buổi, ghi vào `labs/ckad/README.md`. Nếu `cka-w2` available < 300 MiB, `setup.sh`/`apply.sh` của buổi đó được thu `web-*`, `api-*` (d05) và `dev-kz-web` (d06) về 0 replica, ghi rõ trong `stateIn` (verify của các buổi sau không đọc các object đó).
  - Image mới (nếu có) ghim phiên bản, có arm64; ghi nguồn, digest và kích thước vào README.
- **Lệnh:**
  - **CHECK** `webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs`
  - **UNIT** `node --test "webapp/scripts/tests/*.test.mjs"`
  - **LABTEST** `/bin/bash labs/tests/run.sh`
- Commit tiếng Việt kiểu `feat(practice): …`, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Quyết định của plan

- **d09 (SecurityContext, capabilities, PSA):**
  - Siết `deploy/hello` trong `ckad`. Cấp Pod: `runAsNonRoot: true`, `runAsUser: 10001`, `runAsGroup: 10001`, `fsGroup: 10001`, `seccompProfile.type: RuntimeDefault`. Cấp container (cả `hello` và sidecar `log-shipper`): `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: ["ALL"]`. Image đã có `USER 10001` từ d01. Implementer đo JVM có cần `/tmp` ghi được không. Nếu cần, thêm emptyDir `/tmp` và để nội dung kể đúng điều đo được.
  - Namespace `ckad-sec` có nhãn `pod-security.kubernetes.io/enforce=restricted` (người học gắn). `setup.sh` đặt `~/ckad/d09/psa-web.yaml`: Pod `psa-web`, agnhost `serve-hostname`, chạy root và không có securityContext.
  - **Tình huống hỏng:** apply vào `ckad-sec` bị PSA từ chối. Người học đọc danh sách vi phạm, sửa (`runAsNonRoot`, `runAsUser: 65534`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]`, seccomp), rồi Pod chạy Ready. Implementer đo agnhost chạy được với uid 65534 trên cổng 8080.
  - Thêm capability: Pod `cap-ping` (busybox:1.37, ở `ckad`) drop ALL rồi add đúng `NET_RAW`. Bằng chứng: verify `exec` chạy `ping -c1 <IP Pod khác>` thành công. Bản drop ALL mà không add thì ping thất bại; implementer đo trên Calico để nội dung kể đúng.
  - Đáp án `PSA_VIOLATIONS`: số Pod trong `ckad` sẽ vi phạm `restricted`. Verify tự tính bằng `kubectl label --dry-run=server --overwrite ns ckad pod-security.kubernetes.io/enforce=restricted`, đọc cảnh báo.
  - Verify: spec hello đúng như trên; Pod hello Ready 2/2; `exec` vào hello thấy `id -u` = 10001 và `touch /x` thất bại; `ckad-sec` có nhãn enforce; `psa-web` Ready với securityContext đạt; `cap-ping`; `ckad` **không** có nhãn enforce; gốc khoẻ.
- **d10 (ServiceAccount, can-i, admission):**
  - ServiceAccount `cfg-reader` trong `ckad`, Role `cfg-reader` đúng `get`/`list`/`watch` trên `configmaps` (không gì khác), RoleBinding. Pod `api-reader` dùng SA đó và gọi API bằng token gắn tự động, liệt kê ConfigMap của `ckad` mỗi 30 giây.
  - Image: `registry.k8s.io/kubectl:v1.37.<patch khớp cluster>`. Nếu không có arm64 thì dùng `curlimages/curl:<tag ghim>`; implementer đo và ghi README.
  - `deploy/hello` dùng SA riêng `hello` với `automountServiceAccountToken: false`; verify thấy Pod hello không có volume token.
  - Người học chạy `kubectl create token cfg-reader --duration=10m` và ghi `TOKEN_AUD` (audience đọc từ payload JWT). Verify so với audience thật của cluster (`--service-account-issuer`/`api-audiences` đọc từ manifest kube-apiserver trên `cka-cp` hoặc từ `/.well-known/openid-configuration`).
  - Ma trận `auth can-i --as system:serviceaccount:ckad:cfg-reader`: verify tự chạy. Phải được: `list configmaps -n ckad`. Phải bị từ chối: `get secrets -n ckad`, `delete configmaps -n ckad`, `list configmaps -n default`, `list pods -n ckad`.
  - **Tình huống hỏng (admission):** `setup.sh` tạo namespace `ckad-adm` với ba thứ: nhãn PSA `enforce=baseline`; ResourceQuota `adm-quota` (`pods: "2"`) đã dùng hết bởi 2 Pod busybox nhỏ; LimitRange `adm-limits` (container max CPU `100m`). Nó cũng đặt `~/ckad/d10/rejected/{privileged.yaml,third-pod.yaml,big-cpu.yaml}`.
    - Người học apply từng tệp, đọc lỗi và ghi `ADM_PRIVILEGED`, `ADM_THIRD_POD`, `ADM_BIG_CPU`, mỗi khoá là tên admission plugin đã từ chối (`PodSecurity`, `ResourceQuota`, `LimitRanger`).
    - Verify chạy lại `kubectl apply --dry-run=server` trên chính ba tệp gốc. Từ thông báo lỗi thật, nó suy ra đáp án đúng (implementer đo thông báo thật và ghi bảng ánh xạ vào README).
    - Người học không sửa ba tệp đó. Bản sửa lưu ở `~/ckad/d10/fixed/`, verify kiểm bằng `--dry-run=server` là được nhận.
- **d11 (ConfigMap, Secret, resources, quota — bấm giờ):**
  - `setup.sh` đặt `~/ckad/d11/{app.properties,db.env}`, rồi xoá và tạo lại namespace `ckad-cfg` ở trạng thái trống (chỉ khi namespace chưa có dấu `ckad.devprep.io/d11-setup`, để `apply.sh` chạy lại được).
  - Người học tạo trong `ckad-cfg`:
    - ConfigMap `app-config` `--from-file=app.properties`;
    - ConfigMap `app-env` `--from-env-file=db.env`;
    - ConfigMap `app-flags` (`FEATURE_X=on`), `immutable: true`;
    - Secret `db-cred` `--from-literal=username=shop --from-literal=password=<chuỗi 16 ký tự setup sinh ngẫu nhiên, ghi ở /root/.lab/ckad-d11/password, root 0600, và in ra đề ở ~/ckad/d11/README.txt>`.
  - ResourceQuota `cfg-quota`: `requests.cpu: 200m`, `requests.memory: 256Mi`, `limits.cpu: 400m`, `limits.memory: 512Mi`, `pods: "4"`. LimitRange `cfg-limits`: default request 10m/16Mi, default limit 50m/32Mi.
  - Pod `cfg-app` (busybox:1.37, `sleep`, **không** khai resources để LimitRange điền):
    - `envFrom` Secret `db-cred` (tiền tố `DB_`) và ConfigMap `app-env`;
    - `app-config` mount tại `/etc/app/app.properties` bằng `items` + `subPath`;
    - `app-flags` qua `valueFrom`.
  - **Tình huống hỏng:** `~/ckad/d11/hungry.yaml` (Pod xin `requests.memory: 300Mi`) bị quota từ chối. Người học ghi `QUOTA_REJECT` là tên tài nguyên trong lỗi (verify suy từ dry-run=server của tệp gốc), rồi tạo `hungry` với requests 32Mi.
  - Verify:
    - `exec` vào `cfg-app` đọc env và tệp: `DB_password` khớp tệp root;
    - `app.properties` khớp từng byte tệp đề;
    - Pod có resources do LimitRange điền;
    - `app-flags` immutable;
    - quota `used` khớp tổng hai Pod;
    - gốc khoẻ.
- **d12 (CR của cert-manager và ShopFeature):**
  - Trong `ckad`: Issuer `ckad-selfsigned` (`selfSigned: {}`) và Certificate `ckad-web` (`secretName: ckad-web-tls`, `dnsNames: [web.ckad.local]`, `duration: 720h`, `renewBefore: 240h`, ECDSA 256). Verify thấy Certificate `Ready=True` và Secret có `tls.crt` mang SAN `web.ckad.local`.
  - **Tình huống hỏng:** `setup.sh` tạo Certificate `ckad-api` có `issuerRef.name: ckad-selfsign` (sai một chữ). Người học đọc `describe certificate`, CertificateRequest và events, ghi `CERT_REASON` (reason trong condition Ready lúc hỏng; verify chép giá trị thật lúc `setup.sh` chờ được vào `/root/.lab/ckad-d12/reason`), rồi sửa `issuerRef`.
  - Đáp án `CERT_RENEWAL`: lấy `status.renewalTime` của `ckad-web` từ cluster.
  - ShopFeature trong `ckad`:
    - `dark-mode` có `enabled: true`, `rolloutPercent: 25`, `owner: web`;
    - `beta-cart` có `enabled: false`, không khai `rolloutPercent`. Verify thấy giá trị mặc định do CRD điền, so với `default` trong schema đọc từ CRD.
  - Người học thử `rolloutPercent: 150` và ghi `SF_MAX` = `maximum` của schema. Verify đọc giá trị này từ CRD.
  - Nội dung nói rõ ShopFeature không có controller: `status` trống, CR chỉ là dữ liệu, giống một `@ConfigurationProperties` không ai đọc.
- **d13 (Service, Ingress, NetworkPolicy nhiều namespace):**
  - `setup.sh` tạo hai namespace và đặt sẵn lỗi:
    - `ckad-front`: Deployment `front` (agnhost `serve-hostname`, 1 replica, nhãn `app=front`) và Service `front`.
    - `ckad-back`: Deployment `api` (agnhost `serve-hostname`, 2 replica, nhãn `app=api,tier=back`) và Deployment `db` (agnhost, 1 replica, `app=db`). Service `api` có lỗi đặt sẵn: selector `app=apis`, `targetPort: 8081`. Service `db` thì đúng.
  - Người học:
    - sửa Service `api`, kiểm endpoints;
    - viết Ingress `shop-front` trong `ckad-front` (`ingressClassName: nginx`, host `shop.ckad.local`, path `/` → `front:8080`) và Ingress `shop-api` trong `ckad-back` (cùng host, path `/api` → `api:8080`, `pathType: Prefix`);
    - viết NetworkPolicy trong `ckad-back`: `default-deny` ingress cho mọi Pod; `api-from-front` chỉ cho Pod `app=front` của namespace `ckad-front` (namespaceSelector theo nhãn `kubernetes.io/metadata.name`) và namespace `ingress-nginx` tới `api` cổng 8080;
    - viết NetworkPolicy egress `front-egress` trong `ckad-front`: chỉ DNS (UDP/TCP 53 tới `kube-system`) và `api` của `ckad-back` cổng 8080.
  - Đáp án `API_FQDN`: tên DNS đầy đủ của Service `api` (`api.ckad-back.svc.<cluster domain thật>`; verify đọc cluster domain từ `kubelet` config hoặc `resolv.conf` của một Pod).
  - Verify:
    - endpoints của `api` = 2 IP Pod `api`;
    - `curl -H 'Host: shop.ckad.local' http://<InternalIP cka-w1>:30080/` trả `front-…` và `/api` trả `api-…`;
    - từ Pod `front`: tới `api.ckad-back:8080` được (thử lại ≤ 10 giây); tới `db.ckad-back:8080` bị chặn (timeout 3 giây, hai lần); tới `1.1.1.1:80` bị chặn;
    - từ một Pod tạm trong `ckad`: tới `api.ckad-back` bị chặn;
    - gốc khoẻ.

    Pod tạm do `facts.sh` tạo rồi xoá, tên `d13-probe-<4 hex>`, có resources nhỏ.
- **Trang web:** `stage-04.js`/`stage-05.js` viết đầy đủ năm buổi (không dùng `skeleton()` cho d09–d13), `status: "published"`; `requires` giữ như khung. `stateOut` của d09 và d13 sửa cho khớp lab: hello và namespace `ckad-*`, không nói "shop".

## Review Focus

1. **Người học gắn PSA `enforce` lên chính `ckad`:** Pod đang chạy không bị đuổi, nhưng rollout ở buổi sau (`crashy`, `grpc-health`, Pod tạm của verify) sẽ bị từ chối mà người học không hiểu vì sao. Kỳ vọng: verify d09 đỏ, có gợi ý gỡ nhãn → test ở Task 2 Step 4.
2. **Sau `down` + `up`, cert-manager webhook chưa sẵn sàng:** `apply.sh` d12 tạo CR lúc webhook chưa lên thì lỗi `failed calling webhook`. Kỳ vọng: `apply.sh` chờ bằng `wait-cm.sh` rồi mới tạo, verify chờ `Ready` có giới hạn đồng hồ → Task 5 Step 5 đo `down` + `up` rồi `apply.sh` và verify.
3. **NetworkPolicy có độ trễ và dương tính giả:** Calico cần vài giây để áp policy mới; một lần timeout chưa chắc là bị chặn. Kỳ vọng: đường được phép thì thử lại ≤ 10 giây, đường bị chặn thì cần hai lần timeout liền; verify chạy 5 lần liền trên trạng thái đúng đều xanh → Task 6 Step 3.
4. **Người học làm đúng mà khác đường:** Secret viết bằng YAML `stringData`; ConfigMap tạo bằng YAML; Role viết bằng YAML thay cho `create role`; NetworkPolicy gộp ingress và egress trong một object; SecurityContext lặp ở cấp container thay cho cấp Pod. (Một Ingress cho cả hai path thì không làm được vì backend phải cùng namespace; nội dung nói rõ.) Verify chấm trạng thái, không chấm cách làm → mỗi task thử ít nhất một đường khác và ghi kết quả.
5. **Qua mặt:**
   - Role có `verbs: ["*"]` hoặc `resources: ["*"]` → ma trận can-i đỏ;
   - Secret mã base64 hai lần → `DB_password` sai, đỏ;
   - ClusterIssuer thay cho Issuer trong `ckad` → đỏ (đề đòi Issuer);
   - NetworkPolicy cho phép mọi thứ trong `ckad-back` → `db` gọi được, đỏ;
   - `cap-ping` chạy `privileged: true` → đỏ;
   - đáp án admission đoán theo tên tệp → chỉ xanh khi khớp thông báo thật.

---

### Task 1: Nợ đợt 3 — `create_keep`, curl thử lại ở d05, test chặt hơn

**Files:**
- Create: `labs/ckad/common/vm-create-keep.sh` (đoạn bash ghép vào script gửi lên VM)
- Modify: `labs/ckad/sessions/d05/setup.sh`, `d08/setup.sh` (dùng `create_keep`), `d05/files/facts.sh` (curl thử lại một lần), `d02/files/facts.sh` (`time.monotonic()` thay `time.time()` trong vòng chờ), `labs/tests/run.sh`, `labs/ckad/README.md`

**Interfaces:**
- Produces: `create_keep <manifest>` (hàm bash chạy trong VM): `kubectl create --save-config -f <manifest>` có `--request-timeout`.
  - Trả 0 khi tạo được, hoặc khi stderr **không rỗng** và mọi dòng chứa `AlreadyExists`.
  - Mọi trường hợp khác (kể cả lỗi với stderr rỗng): in lỗi ra stderr, trả 1.
  - Người gọi viết `create_keep F || exit 1`. Script trên Mac ghép nội dung tệp này (đường dẫn tính như `labs/ckad/common/facts.sh` tính `_CKAD_COMMON`) lên trước phần thân gửi vào VM, như cách ghép `aptlock.sh`.

- [ ] **Step 1: Viết test hỏng** trong `labs/tests/run.sh`:
  - `create_keep` với `kubectl` giả: tạo được → 0; chỉ AlreadyExists → 0; `TLS handshake timeout` → 1 và in lỗi; trộn hai loại → 1; mã ≠ 0 với stderr rỗng → 1;
  - không `setup.sh` nào của `labs/ckad` còn chuỗi `|| ! grep`;
  - bảng sha256 `kubectl-convert` trong `d07/files/solve.sh` và `d07/files/facts.sh` giống hệt nhau;
  - không `facts.sh` nào nhắc `answers.env` ngoài lời gọi `load_answers(` (bắt cả đường dẫn qua biến: mọi dòng có `answers.env` phải nằm trong lời gọi `load_answers`);
  - `d05/files/facts.sh`: một request curl hết giờ được thử lại đúng một lần trước khi tính là lỗi (kiểm bằng đoạn Python tách ra, gọi với hàm curl giả).
- [ ] **Step 2:** LABTEST, xác nhận các ca mới FAIL.
- [ ] **Step 3:** Viết `vm-create-keep.sh`, chuyển d05/d08 sang dùng nó, sửa d05/d02 facts.
- [ ] **Step 4:** LABTEST, UNIT, CHECK xanh.
- [ ] **Step 5:** Qua cổng máy chủ, ghi `df -h ~`. `./labs/lab up ckad`, `./labs/lab restore ckad d08 --yes` (đường mốc `ckad-mid`). Rồi `verify ckad d05` (5/5) và `verify ckad d02` (7/7). Nếu một trong hai đỏ, chạy lại đúng verify đó trên commit trước Task 1 (`git stash` không được dùng; dùng `git worktree` trong scratchpad) để biết lỗi có phải do Task 1 không, ghi cả hai output.
- [ ] **Step 6:** `./labs/lab down ckad`. Ghi README (`create_keep`, curl thử lại). Commit `fix(practice): ckad — create_keep chung cho setup.sh, curl d05 thử lại một lần, test bảng sha và load_answers chặt hơn`.

### Task 2: d09 — SecurityContext, capabilities, Pod Security Admission

**Files:**
- Create: `labs/ckad/sessions/d09/{setup.sh,verify.sh,apply.sh}`, `d09/files/{psa-web.yaml,facts.sh,solve.sh}`
- Modify: `webapp/js/data/practice/ckad/stage-04.js` (d09 đầy đủ), `webapp/scripts/check-data.mjs` (`practice-published:ckad` → 35), `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d08 (`verify ckad d08` xanh sau `up`; nếu đỏ thì `./labs/lab restore ckad d08 --yes`); `ckad_facts`; `create_keep`; `base-facts.sh`.
- Produces: `deploy/hello` đã siết; namespace `ckad-sec` (enforce restricted) với Pod `psa-web`; Pod `cap-ping` trong `ckad`; `~/ckad/d09/`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| Đọc `explain pod.spec.securityContext` và `…containers.securityContext`; siết hello (cấp Pod và cả hai container), theo dõi rollout, `exec … id`; tạo `ckad-sec`, gắn nhãn enforce restricted, apply `psa-web.yaml` → đọc lỗi từ chối, sửa từng vi phạm; tạo `cap-ping` drop ALL + add NET_RAW, ping thử; `label --dry-run=server` trên `ckad`, ghi `PSA_VIOLATIONS` | Như mục d09 trong Quyết định của plan: `HELLO_SEC` (spec, Ready 2/2, uid 10001, rootfs chỉ đọc); `PSA_NS` (nhãn trên `ckad-sec`, `ckad` không có enforce); `PSA_WEB` (Ready, securityContext đạt restricted); `CAPS` (drop ALL, chỉ add NET_RAW, không privileged, ping được); `PSA_VIOLATIONS` khớp; gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d08` xanh (hoặc restore như Interfaces). Ghi `free -m` ba node.
- [ ] **Step 2:** Đo: JVM của hello có chạy với `readOnlyRootFilesystem` không cần `/tmp`; agnhost với uid 65534; ping trong busybox với NET_RAW và không NET_RAW trên Calico; thông báo PSA thật. Viết `setup.sh`, `begin ckad d09`. Viết `verify.sh`, chạy ngay: mọi dòng đỏ (ghi output).
- [ ] **Step 3:** Viết `solve.sh`/`apply.sh` → xanh; `apply.sh` lần hai vẫn xanh; `begin` hai lần liền đi được.
- [ ] **Step 4:** Qua mặt: gắn `enforce=restricted` lên `ckad` → `PSA_NS` đỏ với gợi ý (Review Focus 1), gỡ nhãn → xanh; `cap-ping` `privileged: true` → đỏ. Đường khác: securityContext chỉ ở cấp container (đủ trường) → `HELLO_SEC` xanh nếu đề không đòi cấp Pod, ngược lại đỏ đúng lý do; ghi kết quả.
- [ ] **Step 5:** Viết d09 đầy đủ trong `stage-04.js`. Tư duy:
  - SecurityContext là "quyền của tiến trình" như `java -Djava.security.manager` ngày trước, nhưng do kernel thực thi;
  - PSA là admission: chỉ chặn lúc tạo, Pod đang chạy không bị đuổi (Review Focus 1);
  - rootfs chỉ đọc buộc app ghi vào volume rõ ràng (như Spring Boot `server.tomcat.basedir`).
- [ ] **Step 6:** Tăng lên 35. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d09 — SecurityContext, capabilities, Pod Security Admission`.

### Task 3: d10 — ServiceAccount, token, `auth can-i --as`, lỗi admission

**Files:**
- Create: `labs/ckad/sessions/d10/{setup.sh,verify.sh,apply.sh}`, `d10/files/{rejected/*.yaml,adm-ns.yaml,facts.sh,solve.sh}`
- Modify: `stage-04.js` (d10), `check-data.mjs` (→ 36), `labs/ckad/README.md` (image `api-reader`, bảng thông báo admission đo được)

**Interfaces:**
- Consumes: đầu ra d09; `ckad_facts`; `create_keep`; `base-facts.sh`.
- Produces: SA `cfg-reader`, Role/RoleBinding `cfg-reader`, Pod `api-reader`, SA `hello` (hello dùng nó, không automount) trong `ckad`; namespace `ckad-adm`; `~/ckad/d10/fixed/`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| `create sa`, `create role --verb=get,list,watch --resource=configmaps`, `create rolebinding`; Pod `api-reader` với `serviceAccountName`; `auth can-i --as system:serviceaccount:ckad:cfg-reader` từng dòng; tắt automount cho hello qua SA `hello`; `create token`, giải payload, ghi `TOKEN_AUD`; apply ba tệp `rejected/`, ghi ba khoá `ADM_*`, viết bản sửa trong `fixed/` | `RBAC` (Role đúng một rule, binding đúng SA, ma trận can-i đúng như Quyết định); `API_READER` (Pod Ready, đúng SA, có token tự động, log có danh sách ConfigMap gần đây trong 2 phút qua); `HELLO_SA` (hello dùng SA `hello`, Pod không có volume token, Ready); `TOKEN_AUD` khớp; `ADMISSION` (ba khoá khớp plugin suy từ dry-run tệp gốc; ba tệp `fixed/` được nhận khi dry-run=server); gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d09` xanh. Ghi `free -m`.
- [ ] **Step 2:** Đo và ghim image `api-reader`; đo thông báo admission thật của ba tệp (ghi bảng vào README); đo audience của token. Như Task 2 Step 2–3 cho d10.
- [ ] **Step 3:** Qua mặt (Review Focus 5, ca Role `*`) → đỏ; `ADM_*` ghi theo tên tệp đoán → đỏ khi lệch. Đường khác: Role viết bằng YAML → xanh.
- [ ] **Step 4:** Viết d10 đầy đủ. Tư duy:
  - ServiceAccount là danh tính của app, như service account của một job batch gọi API nội bộ;
  - automount mặc định là bật: app không gọi API thì tắt đi (giảm bề mặt tấn công);
  - token có audience và thời hạn (bound token) so với token Secret cũ;
  - admission chạy sau authz: biết ai từ chối là sửa đúng chỗ.

  Nói rõ s35 đã dạy Role/RoleBinding cho người dùng; d10 chỉ góc app.
- [ ] **Step 5:** Tăng lên 36. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d10 — ServiceAccount của app, token, can-i --as, đọc lỗi admission`.

### Task 4: d11 — ConfigMap, Secret, resources, quota bấm giờ

**Files:**
- Create: `labs/ckad/sessions/d11/{setup.sh,verify.sh,apply.sh}`, `d11/files/{app.properties,db.env,hungry.yaml,facts.sh,solve.sh}`
- Modify: `stage-04.js` (d11), `check-data.mjs` (→ 37), `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d10; `ckad_facts`; `create_keep`; `base-facts.sh`.
- Produces: namespace `ckad-cfg` với ConfigMap `app-config`, `app-env`, `app-flags`, Secret `db-cred`, ResourceQuota `cfg-quota`, LimitRange `cfg-limits`, Pod `cfg-app`, `hungry`; `/root/.lab/ckad-d11/password`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| Đọc `~/ckad/d11/README.txt`; tạo ba ConfigMap (file, env-file, literal + `immutable`) và Secret literal; tạo quota và LimitRange; viết Pod `cfg-app` (envFrom có tiền tố, items + subPath, valueFrom), không khai resources; apply `hungry.yaml` → bị quota từ chối, ghi `QUOTA_REJECT`, tạo lại với 32Mi | `CONFIG` (ba ConfigMap đúng nguồn: key và giá trị khớp tệp đề, `app-flags` immutable); `SECRET` (`db-cred` hai key, giá trị khớp tệp root); `QUOTA` (quota và LimitRange đúng giá trị, `used` khớp Pod đang có); `CFG_APP` (exec: env `DB_username`/`DB_password`/biến của `db.env`/`FEATURE_X`, tệp `/etc/app/app.properties` khớp, resources do LimitRange điền); `HUNGRY` (Pod chạy với 32Mi, `QUOTA_REJECT` khớp); gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d10` xanh. Ghi `free -m`.
- [ ] **Step 2:** Như Task 2 Step 2–3 cho d11. `setup.sh` chạy lại được: không đổi mật khẩu khi tệp root đã có, không xoá `ckad-cfg` khi namespace đã có dấu setup.
- [ ] **Step 3:** Qua mặt (Review Focus 5, Secret base64 hai lần) → đỏ; mount cả thư mục thay vì `subPath` (che `/etc/app`) → `CFG_APP` đỏ đúng lý do. Đường khác: Secret YAML `stringData` → xanh.
- [ ] **Step 4:** Đo thời gian làm từng câu theo lời giải (bấm giờ) để đặt `timeTargetMin`; ghi vào báo cáo.
- [ ] **Step 5:** Viết d11 đầy đủ. Tư duy:
  - ConfigMap/Secret là `application.properties` tách khỏi image;
  - `subPath` không nhận cập nhật, `immutable` giảm tải watch cho apiserver;
  - LimitRange điền mặc định, quota đếm tổng: Pod không khai resources trong namespace có quota mà không có LimitRange sẽ bị từ chối.

  Nói rõ s12/s17/s18 đã dạy nền; d11 chỉ luyện tốc độ.
- [ ] **Step 6:** Tăng lên 37. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d11 — ConfigMap/Secret từ literal/file/env-file, subPath, immutable, quota và LimitRange bấm giờ`.

### Task 5: d12 — CR của cert-manager và ShopFeature

**Files:**
- Create: `labs/ckad/sessions/d12/{setup.sh,verify.sh,apply.sh}`, `d12/files/{ckad-api-cert.yaml,facts.sh,solve.sh}`
- Modify: `stage-04.js` (d12), `check-data.mjs` (→ 38), `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d11; `ckad_facts`; `create_keep`; `base-facts.sh`; `labs/cka/sessions/s39/files/wait-cm.sh`; cert-manager và CRD ShopFeature của gốc.
- Produces: Issuer `ckad-selfsigned`, Certificate `ckad-web` (Secret `ckad-web-tls`), Certificate `ckad-api` (đã sửa), ShopFeature `dark-mode`, `beta-cart` trong `ckad`; `/root/.lab/ckad-d12/reason`.

| Người học làm | `verify.sh` kiểm |
|---|---|
| `api-resources --api-group=cert-manager.io`, `explain certificate.spec`; viết Issuer và Certificate, theo dõi `get certificate -w`, đọc Secret; `describe certificate ckad-api`, `get certificaterequest`, events, ghi `CERT_REASON`, sửa `issuerRef`; ghi `CERT_RENEWAL`; `explain shopfeature.spec`, tạo hai ShopFeature, thử `rolloutPercent: 150` → bị từ chối, ghi `SF_MAX` | `ISSUER` (Issuer `ckad-selfsigned` Ready, kind Issuer trong `ckad`); `CERT_WEB` (Ready, Secret có SAN `web.ckad.local`, duration/renewBefore đúng, ECDSA 256); `CERT_API` (issuerRef đúng, Ready, `CERT_REASON` khớp tệp root); `CERT_RENEWAL` khớp `status.renewalTime`; `SHOPFEATURE` (hai CR đúng spec, `beta-cart` có giá trị default của schema, `SF_MAX` khớp schema); gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d11` xanh. Ghi `free -m`.
- [ ] **Step 2:** Đo reason thật của `ckad-api` lúc hỏng (ghi vào nội dung) và thời gian Certificate tới Ready. Như Task 2 Step 2–3 cho d12; `setup.sh` chờ tới khi `ckad-api` có condition Ready=False rồi mới ghi tệp reason (giới hạn đồng hồ).
- [ ] **Step 3:** Qua mặt (Review Focus 5, ClusterIssuer) → đỏ; xoá `ckad-api` rồi tạo lại với tên khác → đỏ. Đường khác: Certificate với `privateKey.rotationPolicy: Always` → vẫn xanh.
- [ ] **Step 4:** `./labs/lab down ckad` rồi `up`. Chạy `apply.sh` của d12 ngay khi `/readyz` ok (Review Focus 2): nó phải chờ cert-manager chứ không lỗi webhook. `verify ckad d11` và `verify ckad d12` xanh. Ghi thời gian.
- [ ] **Step 5:** Viết d12 đầy đủ. Tư duy:
  - CR là "đơn đặt hàng", controller là người xử lý: thiếu controller thì CR chỉ nằm đó (ShopFeature);
  - status và conditions là kênh trả lời của controller, giống `Future` hoàn thành hay lỗi;
  - schema của CRD (default, maximum) chạy ở apiserver, trước mọi controller.

  Nói rõ s39 đã viết CRD và cài cert-manager; d12 chỉ dùng.
- [ ] **Step 6:** Tăng lên 38. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d12 — dùng CR của cert-manager và ShopFeature, đọc status và events`.

### Task 6: d13 — Service, Ingress, NetworkPolicy nhiều namespace

**Files:**
- Create: `labs/ckad/sessions/d13/{setup.sh,verify.sh,apply.sh}`, `d13/files/{front.yaml,back.yaml,facts.sh,solve.sh}`
- Modify: `webapp/js/data/practice/ckad/stage-05.js` (d13 đầy đủ), `check-data.mjs` (→ 39), `labs/ckad/README.md`

**Interfaces:**
- Consumes: đầu ra d12; `ckad_facts`; `create_keep`; `base-facts.sh`; ingress-nginx NodePort 30080; Calico.
- Produces: namespace `ckad-front` (Deployment/Service `front`, Ingress `shop-front`, NetworkPolicy `front-egress`), `ckad-back` (Deployment `api`, `db`, Service `api` đã sửa, `db`, Ingress `shop-api`, NetworkPolicy `default-deny`, `api-from-front`).

| Người học làm | `verify.sh` kiểm |
|---|---|
| `get endpoints api -n ckad-back` rỗng → so `--show-labels` với selector, sửa selector và `targetPort`; viết hai Ingress cùng host; `curl -H Host` qua 30080; viết `default-deny`, `api-from-front`, `front-egress`; thử từ Pod `front` tới `api` và `db`; ghi `API_FQDN` | `SVC` (selector `app=api`, targetPort 8080, endpoints = 2 Pod api); `INGRESS` (hai Ingress đúng host/path/pathType/class, curl `/` → `front-`, `/api` → `api-`); `NETPOL` (front → api được; front → db, front → ngoài, Pod `ckad` → api bị chặn; ingress-nginx → api được vì `/api` chạy); `API_FQDN` khớp cluster domain thật; gốc khoẻ |

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, `verify ckad d12` xanh. Ghi `free -m`.
- [ ] **Step 2:** Như Task 2 Step 2–3 cho d13. Pod tạm của `facts.sh` luôn bị xoá, kể cả khi lỗi (`trap`/`finally`); verify chạy hai lần liền không để lại Pod `d13-probe-*`.
- [ ] **Step 3:** Chạy verify 5 lần liền trên trạng thái đúng: đều xanh (Review Focus 3). Ghi thời gian mỗi lần. Áp policy rồi verify ngay trong 3 giây: dòng `NETPOL` xanh nhờ thử lại.
- [ ] **Step 4:** Qua mặt (Review Focus 5, policy mở hết `ckad-back`) → đỏ; `front-egress` thiếu DNS → `NETPOL` đỏ với gợi ý DNS. Đường khác: gộp ingress và egress trong một policy ở `ckad-back` → xanh.
- [ ] **Step 5:** `./labs/lab down ckad` rồi `up`, chờ; `verify ckad d13` vẫn xanh (policy và Ingress bền). Ghi thời gian.
- [ ] **Step 6:** Viết d13 đầy đủ. Tư duy:
  - Service là địa chỉ ổn định chọn Pod theo nhãn; endpoints rỗng là câu trả lời đầu tiên khi "gọi không được";
  - Ingress cùng host ở nhiều namespace được ingress-nginx gộp;
  - NetworkPolicy là allow-list cộng dồn (không có deny rule), egress chặn cả DNS nếu quên.

  Nói rõ s27/s29/s31/s32 đã dạy nền trên shop; d13 là đề nhiều namespace bấm giờ.
- [ ] **Step 7:** Tăng lên 39. CHECK, UNIT, LABTEST. `down`. Commit `feat(practice): ckad d13 — Service, Ingress nhiều namespace, NetworkPolicy một cặp và egress DNS`.

### Task 7: Nghiệm thu đợt 4 và tài liệu

**Files:**
- Modify: `labs/ckad/README.md` (thời gian, kết quả nghiệm thu, bảng tài nguyên), `docs/superpowers/specs/2026-11-28-practice-ckad-design.md` (dòng `Trạng thái:` → `đợt 1–4 đã triển khai trên nhánh feat/ckad-study-guide`)

- [ ] **Step 1:** Qua cổng máy chủ, ghi `df -h ~`. `up`, ghi danh sách snapshot ba VM.
- [ ] **Step 2:** `./labs/lab restore ckad d08 --yes` (đường mốc). Chỉ khi trả 0 mới chạy `./labs/lab selftest ckad --from d09` (log). Kỳ vọng d09…d13 đều đạt, không có dòng chụp snapshot nào.
- [ ] **Step 3:** `./labs/lab restore ckad d11 --yes`: log cho thấy đi đường mốc `ckad-mid`, chạy lại `d08/apply.sh`, rồi áp `d09`…`d11`. `verify ckad d11` xanh. Ghi thời gian.
- [ ] **Step 4:** Danh sách snapshot của ba VM: đúng 11 mốc CKA cộng `ckad-mid`, không thêm, không mất. Đọc log: không có lệnh `delete`/`launch` VM nào.
- [ ] **Step 5:** Kiểm bằng `node`: import `webapp/js/data/practice/index.js` và in số buổi `published` của `ckad`: phải là 39.
- [ ] **Step 6:** Ghi README và dòng trạng thái của spec. CHECK, UNIT, LABTEST. `./labs/lab down ckad`, ba VM Stopped.
- [ ] **Step 7:** Commit `docs: nghiệm thu đợt 4 thực hành CKAD (d09–d13)`.
- [ ] **Step 8:** Liệt kê cho chủ máy những trang cần xem trên trình duyệt: `#/practice/ckad/d09` đến `d13`; hai theme; 380px.
