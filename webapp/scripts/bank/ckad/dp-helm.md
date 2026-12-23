@@@ ckad-dp-helm-01
comp: dp-helm
level: 1
minutes: 4
title: Thêm repository chart và lưu thông tin chart ra tệp
context: máy làm bài có `helm`, truy cập được Internet
docs: helm repo add | https://helm.sh/docs/helm/helm_repo_add/
docs: helm search repo | https://helm.sh/docs/helm/helm_search_repo/
refs: ckadbook-12
@@task
Nhóm nền tảng muốn khảo sát chart `podinfo` trước khi dùng.

1. Thêm repository `https://stefanprodan.github.io/podinfo` với tên `podinfo` và cập nhật chỉ mục.
2. Ghi danh sách mọi phiên bản của chart `podinfo/podinfo` vào tệp `/opt/course/11/versions.txt`.
3. Ghi toàn bộ values mặc định của chart phiên bản `6.7.1` vào tệp `/opt/course/11/values-6.7.1.yaml`.

Không cài release nào.
@@setup
```bash
sudo mkdir -p /opt/course/11 && sudo chown "$USER" /opt/course/11
```
@@solution
Thêm repository rồi cập nhật chỉ mục để `helm search` thấy được chart.

```bash
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
```

`helm search repo` mặc định chỉ hiện bản mới nhất, cần `--versions` để liệt kê hết. `helm show values` in `values.yaml` của đúng phiên bản chỉ định.

```bash
helm search repo podinfo/podinfo --versions > /opt/course/11/versions.txt
helm show values podinfo/podinfo --version 6.7.1 > /opt/course/11/values-6.7.1.yaml
```
@@check
```bash
helm repo list                                        # có dòng podinfo với đúng URL
grep -c 'podinfo/podinfo' /opt/course/11/versions.txt # lớn hơn 1
grep -n '^replicaCount' /opt/course/11/values-6.7.1.yaml
```
@@traps
- Thiếu `--versions` thì tệp chỉ có một dòng phiên bản mới nhất, không đúng yêu cầu liệt kê mọi phiên bản.
- Thiếu `--version 6.7.1` ở `helm show values` thì bạn lưu values của bản mới nhất, nội dung có thể khác bản đề hỏi.
@@@ ckad-dp-helm-02
comp: dp-helm
level: 1
minutes: 4
title: Cài một release với phiên bản chart và giá trị cho trước
context: namespace `shop-web` (chưa tồn tại)
docs: helm install | https://helm.sh/docs/helm/helm_install/
refs: ckadbook-12
@@task
Repository `podinfo` đã được thêm sẵn. Hãy cài release `storefront` từ chart `podinfo/podinfo`:

- phiên bản chart `6.7.1`;
- vào namespace `shop-web` (namespace này chưa tồn tại);
- `replicaCount` bằng `3`;
- `ui.message` bằng `flash-sale`.

Đợi tới khi các Pod sẵn sàng.
@@setup
```bash
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
```
@@solution
Một lệnh `helm install` là đủ: `--create-namespace` tạo namespace, `--set` ghi đè giá trị, `--wait` đợi tài nguyên sẵn sàng.

```bash
helm install storefront podinfo/podinfo --version 6.7.1 \
  -n shop-web --create-namespace \
  --set replicaCount=3 --set ui.message=flash-sale \
  --wait
```
@@check
```bash
helm -n shop-web list                          # storefront, deployed, podinfo-6.7.1
helm -n shop-web get values storefront         # replicaCount: 3 và ui.message: flash-sale
kubectl -n shop-web get deploy storefront-podinfo   # READY 3/3
```
@@traps
- Quên `-n shop-web` thì release được cài vào namespace hiện tại, người chấm không thấy release ở `shop-web`.
- Khoá lồng nhau viết bằng dấu chấm: `--set message=flash-sale` không báo lỗi nhưng chart không dùng tới giá trị đó.
- Không ghi `--version` thì Helm cài bản chart mới nhất.
@@@ ckad-dp-helm-03
comp: dp-helm
level: 2
minutes: 6
title: Nâng phiên bản chart mà vẫn giữ cấu hình đang chạy
context: namespace `billing-ui`, release `invoice-portal`
docs: helm upgrade | https://helm.sh/docs/helm/helm_upgrade/
docs: helm get values | https://helm.sh/docs/helm/helm_get_values/
refs: ckadbook-12
@@task
Release `invoice-portal` trong namespace `billing-ui` đang chạy chart `podinfo/podinfo` phiên bản `6.7.1` với một số giá trị đã được tuỳ chỉnh.

1. Nâng release lên chart phiên bản `6.8.0`.
2. Mọi giá trị tuỳ chỉnh hiện có phải được giữ nguyên, riêng `replicaCount` đổi thành `4`.
3. Ghi các giá trị tuỳ chỉnh của release sau khi nâng cấp vào `/opt/course/13/values.yaml`.
@@setup
```bash
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
helm install invoice-portal podinfo/podinfo --version 6.7.1 -n billing-ui --create-namespace \
  --set replicaCount=2 --set ui.message=invoices --set ui.color='#2f855a'
```
@@solution
Xuất các giá trị đang ghi đè ra tệp để không phải gõ lại và không bỏ sót.

```bash
helm -n billing-ui get values invoice-portal -o yaml > /tmp/invoice-values.yaml
cat /tmp/invoice-values.yaml
```

Nâng cấp bằng tệp đó, rồi ghi đè riêng `replicaCount` bằng `--set` (ưu tiên cao hơn `-f`).

```bash
helm -n billing-ui upgrade invoice-portal podinfo/podinfo --version 6.8.0 \
  -f /tmp/invoice-values.yaml --set replicaCount=4
helm -n billing-ui get values invoice-portal -o yaml > /opt/course/13/values.yaml
```
@@check
```bash
helm -n billing-ui list                      # CHART podinfo-6.8.0, REVISION 2, deployed
cat /opt/course/13/values.yaml               # replicaCount: 4, ui.message: invoices, ui.color: '#2f855a'
kubectl -n billing-ui get deploy invoice-portal-podinfo   # READY 4/4
```
@@traps
- `helm upgrade` chỉ có `--set replicaCount=4` sẽ bỏ các giá trị ghi đè trước đó, `ui.message` và `ui.color` quay về mặc định.
- `--reuse-values` khi đổi phiên bản chart mang theo giá trị đã tính của chart cũ, nên có thể che mất mặc định mới.
- Bỏ `--version 6.8.0` thì release nhảy lên bản chart mới nhất trong repository.
@@@ ckad-dp-helm-04
comp: dp-helm
level: 2
minutes: 5
title: Khôi phục release sau một lần nâng cấp làm Pod không chạy
context: namespace `media`, release `thumbs`
docs: helm rollback | https://helm.sh/docs/helm/helm_rollback/
docs: helm history | https://helm.sh/docs/helm/helm_history/
refs: ckadbook-12
@@task
Sau lần nâng cấp gần nhất, release `thumbs` trong namespace `media` có Pod mới không khởi động được.

1. Đưa release về revision gần nhất trước lần nâng cấp lỗi, bằng Helm.
2. Đảm bảo Deployment của release sẵn sàng đủ replica.
3. Ghi lịch sử của release (sau khi khôi phục) vào `/opt/course/14/history.txt`.
@@setup
```bash
sudo mkdir -p /opt/course/14 && sudo chown "$USER" /opt/course/14
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
helm install thumbs podinfo/podinfo --version 6.7.1 -n media --create-namespace
helm -n media upgrade thumbs podinfo/podinfo --version 6.7.1 --set replicaCount=2 --wait
helm -n media upgrade thumbs podinfo/podinfo --version 6.7.1 --set replicaCount=2 --set image.tag=0.0.0-missing
```
@@solution
Xem lịch sử và triệu chứng trước để chọn đúng revision. Ở đây revision 3 là lần nâng cấp lỗi, revision 2 là bản tốt gần nhất.

```bash
helm -n media history thumbs
kubectl -n media get pods
helm -n media get values thumbs --revision 2
```

Rollback tạo ra một revision mới mang nội dung của revision 2.

```bash
helm -n media rollback thumbs 2 --wait
helm -n media history thumbs > /opt/course/14/history.txt
```
@@check
```bash
kubectl -n media get deploy thumbs-podinfo   # READY 2/2
helm -n media get values thumbs              # replicaCount: 2, không còn image.tag
cat /opt/course/14/history.txt               # có revision 4, mô tả "Rollback to 2"
```
@@traps
- Rollback về revision 1 cũng hết lỗi nhưng Deployment chỉ còn 1 replica, sai với "revision gần nhất trước lần nâng cấp lỗi".
- `helm status` vẫn có thể báo `deployed` dù Pod lỗi, vì lần nâng cấp không dùng `--wait`; phải xem Pod mới biết.
- Dùng `kubectl rollout undo` chỉ sửa Deployment, Helm không ghi nhận và lịch sử release vẫn coi bản lỗi là hiện hành.
@@@ ckad-dp-helm-05
comp: dp-helm
level: 2
minutes: 6
title: Cài release từ tệp values có sẵn kèm tuỳ chỉnh bổ sung
context: namespace `search`, tệp `/opt/course/15/base-values.yaml`
docs: Using Helm | https://helm.sh/docs/intro/using_helm/
docs: helm install | https://helm.sh/docs/helm/helm_install/
refs: ckadbook-12
@@task
Cài release `indexer` từ chart `podinfo/podinfo` phiên bản `6.7.1` vào namespace `search` (tạo nếu chưa có). Repository `podinfo` đã được thêm sẵn.

- Dùng tệp `/opt/course/15/base-values.yaml` do nhóm nền tảng cung cấp. **Không được sửa** tệp này.
- Ghi các phần tuỳ chỉnh thêm vào tệp `/opt/course/15/override-values.yaml`: `replicaCount` là `3`, requests của container là `cpu: 50m` và `memory: 64Mi`.
- Release phải được cài bằng cả hai tệp, giá trị trong tệp bổ sung thắng khi trùng khoá.
@@setup
```bash
sudo mkdir -p /opt/course/15 && sudo chown "$USER" /opt/course/15
cat > /opt/course/15/base-values.yaml <<'EOF'
replicaCount: 1
ui:
  message: search-indexer
EOF
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
```
@@solution
Tệp bổ sung chỉ cần chứa những khoá muốn đổi hoặc thêm.

```bash
cat > /opt/course/15/override-values.yaml <<'EOF'
replicaCount: 3
resources:
  requests:
    cpu: 50m
    memory: 64Mi
EOF
```

Khi có nhiều `-f`, tệp đứng sau ghi đè tệp đứng trước, nên tệp bổ sung phải đặt cuối.

```bash
helm install indexer podinfo/podinfo --version 6.7.1 -n search --create-namespace \
  -f /opt/course/15/base-values.yaml \
  -f /opt/course/15/override-values.yaml
```
@@check
```bash
helm -n search get values indexer     # replicaCount: 3, ui.message: search-indexer, resources.requests
kubectl -n search get deploy indexer-podinfo   # READY 3/3
kubectl -n search get deploy indexer-podinfo -o jsonpath='{.spec.template.spec.containers[0].resources.requests}'   # cpu 50m, memory 64Mi
cat /opt/course/15/base-values.yaml   # vẫn replicaCount: 1
```
@@traps
- Đảo thứ tự hai cờ `-f` thì `replicaCount: 1` của tệp gốc thắng và release chỉ có 1 replica.
- Đặt `requests` ở cấp gốc thay vì dưới `resources` thì Helm không báo lỗi nhưng container không nhận giá trị.
@@@ ckad-dp-helm-06
comp: dp-helm
level: 1
minutes: 4
title: Tra cứu một release chưa biết namespace và ghi thông tin ra tệp
context: toàn cluster, release `ledger-api`
docs: helm list | https://helm.sh/docs/helm/helm_list/
docs: helm get values | https://helm.sh/docs/helm/helm_get_values/
refs: ckadbook-12
@@task
Có một release Helm tên `ledger-api` trong cluster nhưng không ai nhớ nó nằm ở namespace nào.

1. Ghi tên namespace của release (chỉ tên) vào `/opt/course/16/namespace.txt`.
2. Ghi các giá trị do người dùng ghi đè của release vào `/opt/course/16/values.yaml`, định dạng YAML.
3. Ghi toàn bộ manifest Kubernetes mà release đã tạo vào `/opt/course/16/manifest.yaml`.
@@setup
```bash
sudo mkdir -p /opt/course/16 && sudo chown "$USER" /opt/course/16
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
helm install ledger-api podinfo/podinfo --version 6.7.1 -n fin-core --create-namespace \
  --set replicaCount=2 --set ui.message=ledger
```
@@solution
`helm list -A` liệt kê release ở mọi namespace.

```bash
helm list -A
echo fin-core > /opt/course/16/namespace.txt
```

`helm get values` chỉ in phần ghi đè, `helm get manifest` in tài nguyên đã render của revision hiện tại.

```bash
helm -n fin-core get values ledger-api -o yaml > /opt/course/16/values.yaml
helm -n fin-core get manifest ledger-api > /opt/course/16/manifest.yaml
```
@@check
```bash
cat /opt/course/16/namespace.txt           # fin-core
cat /opt/course/16/values.yaml             # replicaCount: 2 và ui.message: ledger
grep '^kind:' /opt/course/16/manifest.yaml # có Service và Deployment
```
@@traps
- `helm list` không có `-A` chỉ xem namespace hiện tại nên tưởng release không tồn tại.
- Thêm `--all` vào `helm get values` sẽ ghi cả giá trị mặc định của chart, không còn là "giá trị do người dùng ghi đè".
@@@ ckad-dp-helm-07
comp: dp-helm
level: 2
minutes: 5
title: Tìm và gỡ release đang ở trạng thái lỗi
context: các namespace `team-red`, `team-green`, `team-blue`
docs: helm list | https://helm.sh/docs/helm/helm_list/
docs: helm uninstall | https://helm.sh/docs/helm/helm_uninstall/
refs: ckadbook-12
@@task
Ba nhóm đã cài release trong `team-red`, `team-green` và `team-blue`. Một trong số đó đang ở trạng thái `failed`.

1. Tìm release đó và ghi một dòng dạng `<namespace>/<tên release>` vào `/opt/course/17/failed.txt`.
2. Gỡ release đó. Các release khác và mọi namespace phải được giữ nguyên.
@@setup
Lệnh cài thứ ba cố ý thất bại sau khoảng một phút, đó là trạng thái mà đề cần.

```bash
sudo mkdir -p /opt/course/17 && sudo chown "$USER" /opt/course/17
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
helm install cart podinfo/podinfo --version 6.7.1 -n team-red --create-namespace
helm install quote podinfo/podinfo --version 6.7.1 -n team-green --create-namespace
helm install mailer podinfo/podinfo --version 6.7.1 -n team-blue --create-namespace \
  --set image.tag=0.0.0-missing --wait --timeout 60s
```
@@solution
Lọc thẳng các release `failed` trên mọi namespace thay vì xem từng namespace.

```bash
helm list -A --failed
```

Kết quả là `mailer` ở `team-blue`. Ghi lại trước, rồi gỡ.

```bash
echo team-blue/mailer > /opt/course/17/failed.txt
helm -n team-blue uninstall mailer
```
@@check
```bash
cat /opt/course/17/failed.txt        # team-blue/mailer
helm list -A                         # còn cart và quote, không còn mailer
kubectl -n team-blue get deploy      # không còn mailer-podinfo
kubectl get ns team-blue             # namespace vẫn còn
```
@@traps
- `kubectl delete deployment` không gỡ release: bản ghi của Helm cùng Service vẫn còn và `helm list` vẫn thấy `mailer`.
- `helm uninstall` thiếu `-n team-blue` sẽ báo không tìm thấy release vì nó tìm trong namespace hiện tại.
@@@ ckad-dp-helm-08
comp: dp-helm
level: 3
minutes: 9
title: Tải chart về, đổi mặc định, render rồi cài từ thư mục
context: namespace `reporting`, thư mục `/opt/course/18`
docs: helm pull | https://helm.sh/docs/helm/helm_pull/
docs: helm template | https://helm.sh/docs/helm/helm_template/
refs: ckadbook-12
@@task
Quy định của nhóm yêu cầu cài từ bản chart đã lưu cục bộ. Repository `podinfo` đã được thêm sẵn.

1. Tải chart `podinfo/podinfo` phiên bản `6.7.1` và giải nén sao cho có thư mục `/opt/course/18/podinfo`.
2. Trong chart đã tải, đổi giá trị mặc định `replicaCount` thành `2`.
3. Render manifest của release tên `reports` trong namespace `reporting` từ thư mục chart vào `/opt/course/18/rendered.yaml`.
4. Cài release `reports` vào namespace `reporting` (tạo nếu chưa có) từ thư mục chart đó, không dùng `--set` hay `-f`.
@@setup
```bash
sudo mkdir -p /opt/course/18 && sudo chown "$USER" /opt/course/18
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
```
@@solution
`--untar --untardir` giải nén chart ngay vào thư mục mong muốn.

```bash
helm pull podinfo/podinfo --version 6.7.1 --untar --untardir /opt/course/18
```

Sửa mặc định ngay trong `values.yaml` của chart rồi kiểm lại dòng đã đổi.

```bash
vim /opt/course/18/podinfo/values.yaml   # sửa dòng replicaCount thành: replicaCount: 2
grep -n '^replicaCount' /opt/course/18/podinfo/values.yaml
```

`helm template` render tại máy, không tạo gì trên cluster. Sau đó cài bằng đường dẫn thư mục thay cho tên chart.

```bash
helm template reports /opt/course/18/podinfo -n reporting > /opt/course/18/rendered.yaml
helm install reports /opt/course/18/podinfo -n reporting --create-namespace
```
@@check
```bash
grep 'replicas:' /opt/course/18/rendered.yaml    # replicas: 2
helm -n reporting list                           # reports, deployed, podinfo-6.7.1
helm -n reporting get values reports             # không có giá trị ghi đè (null)
kubectl -n reporting get deploy reports-podinfo  # READY 2/2
```
@@traps
- Cài bằng `podinfo/podinfo` thay vì đường dẫn thư mục sẽ lấy chart từ repository, thay đổi trong `values.yaml` cục bộ không có tác dụng.
- `helm template` không kèm tên release sẽ đặt tên mặc định `release-name`, manifest render ra sai tên tài nguyên.
- `--untardir /opt/course/18/podinfo` tạo thư mục lồng `podinfo/podinfo`, sai đường dẫn đề yêu cầu.
@@@ ckad-dp-helm-09
comp: dp-helm
level: 3
minutes: 10
title: Release chạy lỗi sau nâng cấp, sửa mà không mất cấu hình mới
context: namespace `notify`, release `pusher`
docs: helm upgrade | https://helm.sh/docs/helm/helm_upgrade/
docs: helm history | https://helm.sh/docs/helm/helm_history/
refs: ckadbook-12, ckadbook-15
@@task
Release `pusher` trong namespace `notify` (chart `podinfo/podinfo` `6.7.1`) vừa được nâng cấp để đổi thông điệp và số replica, nhưng Pod mới không chạy được.

1. Tìm nguyên nhân và ghi giá trị cấu hình gây lỗi, dạng `khoá=giá trị`, vào `/opt/course/19/cause.txt` (khoá viết theo dạng dùng với `--set`).
2. Sửa release bằng một lần `helm upgrade` trên cùng phiên bản chart: **không** rollback; giữ thông điệp và số replica mới; bỏ hẳn giá trị gây lỗi để chart dùng mặc định của nó.
@@setup
```bash
sudo mkdir -p /opt/course/19 && sudo chown "$USER" /opt/course/19
helm repo add podinfo https://stefanprodan.github.io/podinfo
helm repo update
helm install pusher podinfo/podinfo --version 6.7.1 -n notify --create-namespace \
  --set replicaCount=2 --set ui.message=v1
helm -n notify upgrade pusher podinfo/podinfo --version 6.7.1 \
  --set replicaCount=3 --set ui.message=v2 --set image.tag=6.7.1-hotfix-missing
```
@@solution
Bắt đầu từ Pod: trạng thái `ImagePullBackOff` hoặc `ErrImagePull` và phần Events cho biết tag image không tồn tại.

```bash
kubectl -n notify get pods
kubectl -n notify describe pods | grep -A10 '^Events'
helm -n notify get values pusher
```

Ghi nguyên nhân, rồi xuất các giá trị hiện tại ra tệp.

```bash
echo 'image.tag=6.7.1-hotfix-missing' > /opt/course/19/cause.txt
helm -n notify get values pusher -o yaml > /opt/course/19/fixed.yaml
vim /opt/course/19/fixed.yaml
```

Trong tệp, xoá hai dòng `image:` và `tag:` để còn lại như sau.

```yaml
replicaCount: 3
ui:
  message: v2
```

Upgrade với `-f` và không có `--reuse-values`: Helm tính lại từ mặc định của chart cộng tệp này.

```bash
helm -n notify upgrade pusher podinfo/podinfo --version 6.7.1 -f /opt/course/19/fixed.yaml --wait
```
@@check
```bash
cat /opt/course/19/cause.txt                  # image.tag=6.7.1-hotfix-missing
helm -n notify get values pusher              # chỉ replicaCount: 3 và ui.message: v2
helm -n notify history pusher                 # revision 3 là Upgrade complete, không phải Rollback
kubectl -n notify get deploy pusher-podinfo   # READY 3/3
```
@@traps
- `helm upgrade --reuse-values` mà không đặt lại `image.tag` sẽ giữ nguyên tag lỗi, Pod vẫn không chạy.
- `helm rollback` đưa về `replicaCount: 2` và thông điệp `v1`, mất đúng cấu hình đề yêu cầu giữ.
- `--set image.tag=""` làm image thiếu tag hợp lệ trong template; muốn về mặc định thì bỏ khoá khỏi giá trị ghi đè.
@@@ ckad-dp-helm-10
comp: dp-helm
level: 2
minutes: 6
title: Helm install và upgrade với --set
context: namespace `mercury`, release `webserver`
docs: helm repo add | https://helm.sh/docs/helm/helm_repo_add/
@@task
Cluster đã cài sẵn Helm v3. Triển khai nginx từ chart `bitnami/nginx` vào namespace `mercury` và nâng cấp release bằng cách override giá trị với `--set`.

1. Thêm repo tên `bitnami` từ URL `https://charts.bitnami.com/bitnami` và update repo.
2. Cài release tên `webserver` từ chart `bitnami/nginx` vào namespace `mercury` (tạo namespace ngay khi cài) với `replicaCount=2`.
3. Upgrade release `webserver` với `replicaCount=3`.
4. Xác nhận release có 2 revision và Deployment tương ứng có 3 replicas Ready.
@@hints
- `helm install ... -n mercury --create-namespace --set replicaCount=2`.
- Xem values đang áp dụng cho release: `helm get values webserver -n mercury`.
- Lịch sử revision: `helm history webserver -n mercury`.
- Nếu Pod của chart kẹt `ImagePullBackOff` thì nguyên nhân nằm ở kho image của Bitnami (đã thu hẹp phần công khai), không phải thao tác Helm của bạn; các bước install, upgrade, history vẫn chấm được.
@@solution
```bash
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo update

# Cài với replicaCount=2, tạo namespace luôn:
helm install webserver bitnami/nginx -n mercury --create-namespace --set replicaCount=2

helm list -n mercury                 # STATUS deployed, REVISION 1
kubectl get pods -n mercury                # 2 pod webserver-nginx

# Upgrade lên 3 replicas:
helm upgrade webserver bitnami/nginx -n mercury --set replicaCount=3
```

Lưu ý thi thật: nếu cần rollback thì `helm rollback webserver 1 -n mercury`; muốn xem values mặc định của chart thì `helm show values bitnami/nginx`.
@@check
```bash
helm list -n mercury
# NAME = webserver, REVISION = 2, STATUS = deployed

helm history webserver -n mercury
# 2 dòng: revision 1 (install) và revision 2 (upgrade), cả hai superseded/deployed

helm get values webserver -n mercury
# replicaCount: 3

kubectl get deploy -n mercury
# webserver-nginx READY = 3/3
```
@@traps
- Quên `-n mercury` ở `helm upgrade` hay `helm history` thì Helm tìm release trong namespace hiện tại và báo không thấy.
- `helm upgrade` chỉ kèm một `--set` sẽ đưa các giá trị đã đặt lúc cài về mặc định của chart, trừ khi thêm `--reuse-values`.
