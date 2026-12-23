@@@ cks-cs-binaries-01
comp: cs-binaries
level: 1
minutes: 4
title: Loại các file nhị phân không khớp checksum SHA512
context: máy quản trị, thư mục `/opt/course/31/release`
docs: Download Kubernetes | https://kubernetes.io/releases/download/
refs: cks-study-guide, cks-cheat-sheet
@@task
Thư mục `/opt/course/31/release` chứa các binary `kube-apiserver`, `kube-controller-manager`, `kube-scheduler`, `kube-proxy` sắp được triển khai, cùng file `checksums.sha512` ghi giá trị băm chính thức.

1. Ghi tên các binary không khớp checksum vào `/opt/course/31/tampered.txt`, mỗi dòng một tên.
2. Xoá đúng những binary đó khỏi thư mục `release`. Giữ nguyên các file còn lại.
@@setup
Các file dưới đây là file giả, đủ để tập thao tác kiểm checksum.

```bash
sudo mkdir -p /opt/course/31/release && sudo chown -R "$USER" /opt/course/31
cd /opt/course/31/release
for f in kube-apiserver kube-controller-manager kube-scheduler kube-proxy; do
  echo "binary $f" > "$f"
done
sha512sum kube-apiserver kube-controller-manager kube-scheduler kube-proxy > checksums.sha512
echo patched >> kube-controller-manager
echo patched >> kube-proxy
```
@@solution
File checksum đã có dạng `<hash>  <tên file>` nên `sha512sum -c` kiểm được tất cả trong một lệnh. Lệnh phải chạy trong thư mục chứa binary vì tên file là đường dẫn tương đối.

```bash
cd /opt/course/31/release
sha512sum -c checksums.sha512
sha512sum -c checksums.sha512 2>/dev/null | awk -F: '/FAILED/ {print $1}' > /opt/course/31/tampered.txt
xargs rm -f < /opt/course/31/tampered.txt
```
@@check
```bash
cat /opt/course/31/tampered.txt   # kube-controller-manager và kube-proxy
ls /opt/course/31/release         # checksums.sha512  kube-apiserver  kube-scheduler
```
@@traps
- So bằng mắt vài ký tự đầu và cuối của hash rất dễ bỏ sót; hãy để `sha512sum -c` hoặc phép so chuỗi làm việc này.
- Chạy `sha512sum -c` từ thư mục khác thì mọi file đều báo lỗi không mở được, dễ dẫn tới xoá nhầm cả binary tốt.

@@@ cks-cs-binaries-02
comp: cs-binaries
level: 2
minutes: 5
title: Chỉ đưa vào thư mục được duyệt những binary tải về còn nguyên vẹn
context: máy quản trị, thư mục `/opt/course/32`
docs: Install and Set Up kubectl on Linux | https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/
refs: cks-study-guide
@@task
Trong `/opt/course/32/download` có ba binary `kubectl`, `kubeadm`, `kubelet`. Mỗi binary đi kèm một file `<tên>.sha256` tải từ trang phát hành, bên trong **chỉ có giá trị băm**, không có tên file.

1. Chép mỗi binary khớp checksum vào `/opt/course/32/approved/` với quyền `0755`.
2. Không chép binary sai checksum; ghi tên của nó vào `/opt/course/32/rejected.txt`.
@@setup
```bash
sudo mkdir -p /opt/course/32/download /opt/course/32/approved && sudo chown -R "$USER" /opt/course/32
cd /opt/course/32/download
for f in kubectl kubeadm kubelet; do
  echo "binary $f" > "$f"
  sha256sum "$f" | awk '{print $1}' > "$f.sha256"
done
echo patched >> kubeadm
```
@@solution
Vì file `.sha256` chỉ chứa hash, phải tự ghép thành dòng `<hash>  <tên file>` (hai dấu cách) rồi đưa cho `sha256sum --check`. Một vòng lặp xử lý cả ba file.

```bash
cd /opt/course/32/download
for f in kubectl kubeadm kubelet; do
  if echo "$(cat $f.sha256)  $f" | sha256sum --check --status; then
    install -m 0755 "$f" /opt/course/32/approved/
  else
    echo "$f" >> /opt/course/32/rejected.txt
  fi
done
```
@@check
```bash
ls -l /opt/course/32/approved      # chỉ có kubectl và kubelet, quyền -rwxr-xr-x
cat /opt/course/32/rejected.txt    # kubeadm
```
@@traps
- `sha256sum -c kubectl.sha256` báo không có dòng checksum đúng định dạng, vì file chỉ chứa hash; đó không phải dấu hiệu binary bị sửa.
- Dùng nhầm `sha512sum` cho giá trị SHA256 thì mọi file đều không khớp; độ dài hash (64 hay 128 ký tự hex) cho biết thuật toán.

@@@ cks-cs-binaries-03
comp: cs-binaries
level: 2
minutes: 7
title: Kiểm binary của control plane đang chạy trong container
context: node control plane, có quyền sudo
docs: Download Kubernetes | https://kubernetes.io/releases/download/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trong `/opt/course/33` có `kube-apiserver.sha512` và `kube-scheduler.sha512`, mỗi file chứa giá trị SHA512 của binary chính thức tương ứng.

Kiểm binary **đang chạy** của `kube-apiserver` và `kube-scheduler` trên node này, rồi ghi vào `/opt/course/33/result.txt` hai dòng theo mẫu `<tên thành phần> match` hoặc `<tên thành phần> mismatch`.

Không khởi động lại hay sửa thành phần nào.
@@setup
Chạy trên node control plane của cluster kubeadm dùng để tập. Giá trị của scheduler được cố ý làm lệch.

```bash
sudo mkdir -p /opt/course/33 && sudo chown "$USER" /opt/course/33
for c in kube-apiserver kube-scheduler; do
  sudo sha512sum /proc/$(pgrep -x $c)/root/usr/local/bin/$c | awk '{print $1}' > /opt/course/33/$c.sha512
done
sed -i 'y/0123456789abcdef/123456789abcdef0/' /opt/course/33/kube-scheduler.sha512
```
@@solution
Image của control plane không có shell nên `kubectl exec` hay `kubectl cp` không dùng được. Từ node, hệ thống file của container đọc được qua `/proc/<PID>/root`, ở đó binary nằm trong `/usr/local/bin`.

```bash
cd /opt/course/33
for c in kube-apiserver kube-scheduler; do
  actual=$(sudo sha512sum /proc/$(pgrep -x $c)/root/usr/local/bin/$c | awk '{print $1}')
  if [ "$actual" = "$(cat $c.sha512)" ]; then
    echo "$c match"
  else
    echo "$c mismatch"
  fi
done > result.txt
```
@@check
```bash
cat /opt/course/33/result.txt
# kube-apiserver match
# kube-scheduler mismatch
```
@@traps
- Băm file trong `/usr/bin` của node hay một bản tải mới không nói gì về tiến trình đang chạy; phải đọc đúng binary trong container của nó.
- Thiếu `sudo` thì không đọc được `/proc/<PID>/root`, biến chứa hash rỗng và mọi thành phần đều bị kết luận sai thành `mismatch`.

@@@ cks-cs-binaries-04
comp: cs-binaries
level: 3
minutes: 9
title: Đối chiếu kubelet và kubectl trên node với gói phát hành
context: node của cluster kubeadm, có quyền sudo
docs: Download Kubernetes | https://kubernetes.io/releases/download/
refs: cks-study-guide
@@task
Nghi ngờ node này bị can thiệp. Trong `/opt/course/34` có gói `node-release.tar.gz` và file `node-release.tar.gz.sha512` chỉ chứa giá trị băm chính thức của gói.

1. Kiểm tính toàn vẹn của gói, ghi `OK` hoặc `FAILED` vào `/opt/course/34/archive.txt`.
2. Nếu gói hợp lệ, giải nén vào `/opt/course/34/extract` và so `kubelet` **đang chạy** cùng `/usr/bin/kubectl` với bản trong `kubernetes/node/bin/`.
3. Ghi tên binary khác với bản phát hành vào `/opt/course/34/mismatch.txt`, mỗi dòng một tên.
@@setup
Chạy trên node tập đã cài `kubelet` và `kubectl`. Gói "phát hành" được dựng từ chính các binary của node, riêng `kubectl` trong gói bị làm lệch để tạo sai khác.

```bash
sudo mkdir -p /opt/course/34 && sudo chown "$USER" /opt/course/34
d=$(mktemp -d)
mkdir -p "$d/kubernetes/node/bin"
cp /usr/bin/kubelet /usr/bin/kubectl "$d/kubernetes/node/bin/"
echo x >> "$d/kubernetes/node/bin/kubectl"
cd /opt/course/34
tar -C "$d" -czf node-release.tar.gz kubernetes
sha512sum node-release.tar.gz | awk '{print $1}' > node-release.tar.gz.sha512
rm -rf "$d"
```
@@solution
Luôn kiểm gói trước khi tin vào nội dung bên trong. Sau đó dùng `cmp` để so từng byte; với kubelet, đọc qua `/proc/<PID>/exe` để lấy đúng file mà tiến trình đang chạy.

```bash
cd /opt/course/34
if echo "$(cat node-release.tar.gz.sha512)  node-release.tar.gz" | sha512sum --check --status; then
  echo OK > archive.txt
else
  echo FAILED > archive.txt
fi
cat archive.txt
```

Gói hợp lệ thì giải nén và so hai binary.

```bash
mkdir -p extract && tar -xzf node-release.tar.gz -C extract
: > mismatch.txt
sudo cmp -s /proc/$(pgrep -x kubelet)/exe extract/kubernetes/node/bin/kubelet || echo kubelet >> mismatch.txt
cmp -s /usr/bin/kubectl extract/kubernetes/node/bin/kubectl || echo kubectl >> mismatch.txt
```
@@check
```bash
cat /opt/course/34/archive.txt    # OK
cat /opt/course/34/mismatch.txt   # kubectl
sha512sum /usr/bin/kubectl /opt/course/34/extract/kubernetes/node/bin/kubectl   # hai hash khác nhau
```
@@traps
- So số phiên bản bằng `--version` không phát hiện được binary bị cài cửa hậu, vì chuỗi phiên bản vẫn giữ nguyên.
- `/proc/<PID>/exe` của kubelet chỉ root đọc được; quên `sudo` thì `cmp -s` thất bại lặng lẽ và kubelet bị ghi nhầm là sai khác.
