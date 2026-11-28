# Chương 6. Jobs và CronJobs

Job mô hình hóa một tiến trình chạy một lần — ví dụ, một thao tác xử lý theo lô (batch). Pod và các container bên trong nó sẽ dừng chạy sau khi công việc đã hoàn tất. CronJob chạy định kỳ theo lịch (schedule) đã định nghĩa. Một ứng dụng phù hợp cho CronJob là một tác vụ cần diễn ra định kỳ (ví dụ, một tiến trình export dữ liệu). Trong chương này, bạn sẽ học cách cấu hình, chạy và kiểm tra Job và CronJob.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau trong chương trình thi:
>
> - Understand Jobs and CronJobs (Hiểu về Job và CronJob)

## Làm việc với Job

Job là một Kubernetes primitive chạy một chức năng cho đến khi đạt được số lần hoàn thành (completion) đã chỉ định, khiến nó phù hợp với các thao tác chạy một lần như các tiến trình import/export dữ liệu hoặc các tiến trình nặng về I/O có điểm kết thúc xác định. Công việc thực tế do Job quản lý vẫn chạy bên trong một Pod. Vì vậy, bạn có thể coi Job như một thực thể điều phối ở mức cao hơn cho các Pod thực thi workload. Hình 6-1 cho thấy quan hệ cha-con giữa một Job và (các) Pod mà nó quản lý.

Khi Job và các Pod của nó hoàn tất, Kubernetes không tự động xóa các object này — chúng sẽ tồn tại cho đến khi được xóa một cách tường minh. Việc giữ lại các object này giúp debug lệnh đã chạy bên trong Pod và cho bạn cơ hội xem xét logs.

![Hình 6-1. Quan hệ giữa một Job và các Pod của nó](images/06-jobs-and-cronjobs/fig-01.png)

*Hình 6-1. Quan hệ giữa một Job và các Pod của nó*

> **Tự động dọn dẹp Job và Pod**
>
> Kubernetes hỗ trợ cơ chế tự động dọn dẹp (auto-cleanup) cho Job và các Pod do nó điều khiển bằng cách chỉ định thuộc tính YAML `spec.ttlSecondsAfterFinished`.

### Tạo và kiểm tra Job

Trước khi đi sâu vào chi tiết, hãy tạo một Job và quan sát hành vi của nó trong thực tế. Để tạo Job theo cách imperative, chỉ cần dùng lệnh `create job`. Nếu image được cung cấp không chạy lệnh nào, bạn có thể muốn thêm một lệnh để thực thi trong Pod tương ứng.

Lệnh sau tạo một Job chạy một tiến trình lặp. Với mỗi vòng lặp, biến có tên `counter` được tăng lên. Việc thực thi lệnh kết thúc khi `counter` đạt giá trị 3:

```bash
$ kubectl create job counter --image=nginx:1.25.1 \
  -- /bin/sh -c 'counter=0; while [ $counter -lt 3 ]; do \
  counter=$((counter+1)); echo "$counter"; sleep 3; done;'
job.batch/counter created
```

Ví dụ 6-1 cho thấy YAML manifest tương đương cho Job nếu bạn thích cách tiếp cận declarative.

**Ví dụ 6-1. Một Job thực thi lệnh lặp**

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: counter
spec:
  template:
    spec:
      containers:
      - name: counter
        image: nginx:1.25.1
        command:
        - /bin/sh
        - -c
        - counter=0; while [ $counter -lt 3 ]; do counter=$((counter+1)); echo "$counter"; sleep 3; done;
      restartPolicy: Never
```

❶ Pod template sử dụng các thuộc tính giống như trong định nghĩa Pod.

Output khi liệt kê Job cho thấy số lần hoàn thành hiện tại và số lần hoàn thành mong đợi. Số lần hoàn thành mặc định là 1. Điều này có nghĩa là nếu Pod thực thi lệnh thành công, Job được coi là đã hoàn thành. Như bạn thấy trong output terminal sau đây, theo mặc định một Job sử dụng một Pod duy nhất để thực hiện công việc. Pod tương ứng có thể được nhận diện qua tên — nó dùng tên Job làm tiền tố trong tên của chính nó:

```text
$ kubectl get jobs
NAME      COMPLETIONS          DURATION      AGE
counter   0/1                  13s           13s
$ kubectl get jobs
NAME      COMPLETIONS          DURATION      AGE
counter   1/1                  15s           19s
$ kubectl get pods
NAME                READY      STATUS         RESTARTS       AGE
counter-z6kdj       0/1        Completed      0              51s
```

Để xác minh Job hoạt động đúng, bạn có thể tải logs của nó về. Đúng như mong đợi, output hiển thị giá trị counter của mỗi vòng lặp:

```text
$ kubectl logs counter-z6kdj
1
2
3
```

Bạn có thể tinh chỉnh thêm hành vi runtime của Job. Hai phần tiếp theo sẽ bàn về việc cấu hình các loại vận hành (operation type) của Job và hành vi khởi động lại (restart).

### Các loại vận hành của Job

Hành vi mặc định của Job là chạy workload trong một Pod duy nhất và mong đợi một lần hoàn thành thành công. Đó là cái mà Kubernetes gọi là Job không song song (non-parallel Job). Bên trong, các tham số này được theo dõi bởi các thuộc tính `spec.completions` và `spec.parallelism`, mỗi thuộc tính được gán giá trị 1. Lệnh sau hiển thị các tham số của Job mà chúng ta đã tạo trước đó:

```text
$ kubectl get jobs counter -o yaml | grep -C 1 "completions"
...
  completions: 1
  parallelism: 1
...
```

Bạn có thể tinh chỉnh bất kỳ tham số nào trong số này để phù hợp với nhu cầu của use case. Ví dụ, nếu bạn muốn workload hoàn thành thành công nhiều lần, bạn sẽ tăng giá trị của `spec.completions` lên ít nhất là 2. Đôi khi, bạn sẽ muốn thực thi workload bằng nhiều pod song song. Trong những trường hợp đó, bạn sẽ tăng giá trị gán cho `spec.parallelism`. Đây được gọi là parallel job (Job song song). Hãy nhớ rằng bạn có thể dùng bất kỳ tổ hợp giá trị nào cho cả hai thuộc tính. Bảng 6-1 tóm tắt các use case khác nhau.

**Bảng 6-1. Cấu hình cho các loại vận hành Job khác nhau**

| Loại | `spec.completions` | `spec.parallelism` | Mô tả |
|---|---|---|---|
| Không song song với một lần hoàn thành (non-parallel with one completion count) | 1 | 1 | Hoàn thành ngay khi Pod của nó kết thúc thành công. |
| Song song với số lần hoàn thành cố định (parallel with a fixed completion count) | >= 1 | >= 1 | Hoàn thành khi số tác vụ đã chỉ định kết thúc thành công. |
| Song song với hàng đợi worker (parallel with worker queue) | không đặt | >= 1 | Hoàn thành khi có ít nhất một Pod đã kết thúc thành công và tất cả các Pod đều đã kết thúc. |

### Hành vi khởi động lại

Thuộc tính `spec.backoffLimit` xác định số lần Job thử lại để hoàn thành workload thành công cho đến khi lệnh được thực thi kết thúc với exit code 0. Giá trị mặc định là 6, nghĩa là nó sẽ thực thi workload 6 lần trước khi Job bị coi là không thành công.

Job manifest cần khai báo tường minh restart policy bằng `spec.template.spec.restartPolicy`. Restart policy mặc định của Pod là `Always`, nghĩa là yêu cầu Kubernetes scheduler luôn khởi động lại Pod ngay cả khi container thoát với exit code 0. Restart policy của Job chỉ có thể là `OnFailure` hoặc `Never`.

#### Khởi động lại container khi thất bại

Hình 6-2 cho thấy hành vi của một Job sử dụng restart policy `OnFailure`. Khi container thất bại, policy này sẽ đơn giản là chạy lại container.

![Hình 6-2. Restart policy onFailure](images/06-jobs-and-cronjobs/fig-02.png)

*Hình 6-2. Restart policy onFailure*

#### Khởi chạy Pod mới khi thất bại

Hình 6-3 cho thấy hành vi của một Job sử dụng restart policy `Never`. Policy này không khởi động lại container khi thất bại. Thay vào đó, nó khởi chạy một Pod mới.

![Hình 6-3. Restart policy Never](images/06-jobs-and-cronjobs/fig-03.png)

*Hình 6-3. Restart policy Never*

## Làm việc với CronJob

Job đại diện cho một thao tác hữu hạn. Một khi thao tác đã được thực thi thành công, công việc hoàn tất và Job sẽ không tạo thêm Pod nào nữa. CronJob tạo một object Job mới theo định kỳ dựa trên một lịch (schedule). Các Pod do Job điều khiển sẽ xử lý workload thực tế. Hình 6-4 minh họa quan hệ giữa CronJob, Job mà nó quản lý và các Pod thực thi workload.

![Hình 6-4. Quan hệ giữa CronJob, Job và các Pod của nó](images/06-jobs-and-cronjobs/fig-04.png)

*Hình 6-4. Quan hệ giữa CronJob, Job và các Pod của nó*

Lịch có thể được định nghĩa bằng một cron expression mà có thể bạn đã biết từ Unix cron job. Hình 6-5 cho thấy một CronJob thực thi mỗi giờ. Với mỗi lần thực thi, CronJob tạo một Pod mới chạy tác vụ và kết thúc với exit code 0 hoặc khác 0.

![Hình 6-5. Thực thi một Job theo lịch](images/06-jobs-and-cronjobs/fig-05.png)

*Hình 6-5. Thực thi một Job theo lịch*

### Tạo và kiểm tra CronJob

Bạn có thể dùng lệnh imperative `create cronjob` để tạo một CronJob mới. Lệnh sau lên lịch cho CronJob chạy mỗi phút. Pod được tạo cho mỗi lần thực thi sẽ in ngày giờ hiện tại ra standard output bằng lệnh Unix `echo`:

```bash
$ kubectl create cronjob current-date --schedule="* * * * *" \
  --image=nginx:1.25.1 -- /bin/sh -c 'echo "Current date: $(date)"'
cronjob.batch/current-date created
```

Để tạo CronJob từ YAML manifest, hãy dùng định nghĩa trong Ví dụ 6-2.

**Ví dụ 6-2. Một CronJob in ra ngày giờ hiện tại**

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: current-date
spec:
  schedule: "* * * * *"
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: current-date
            image: nginx:1.25.1
            args:
            - /bin/sh
            - -c
            - 'echo "Current date: $(date)"'
          restartPolicy: OnFailure
```

❶ Định nghĩa cron expression xác định thời điểm cần tạo một object Job mới.

❷ Phần mô tả Job template.

Nếu liệt kê CronJob hiện có bằng lệnh `get cronjobs`, bạn sẽ thấy lịch, lần thực thi được lên lịch gần nhất và CronJob hiện có đang active hay không:

```text
$ kubectl get cronjobs
NAME           SCHEDULE           SUSPEND         ACTIVE   LAST SCHEDULE   AGE
current-date   * * * * *          False           0        <none>          28s
$ kubectl get cronjobs
NAME           SCHEDULE           SUSPEND         ACTIVE   LAST SCHEDULE   AGE
current-date   * * * * *          False           1        14s             53s
```

Rất dễ để đối chiếu các Job và Pod được tạo bởi một CronJob. Bạn chỉ cần nhận diện chúng qua tiền tố trong tên. Trong trường hợp này, tiền tố là `current-date-`:

```text
$ kubectl get jobs,pods
NAME                                        COMPLETIONS         DURATION    AGE
job.batch/current-date-28473049             1/1                 3s          2m23s
job.batch/current-date-28473050             1/1                 3s          83s
job.batch/current-date-28473051             1/1                 3s          23s

NAME                                        READY      STATUS          RESTARTS     AGE
pod/current-date-28473049-l6hc7             0/1        Completed       0            2m23s
pod/current-date-28473050-csq7n             0/1        Completed       0            83s
pod/current-date-28473051-jg8st             0/1        Completed       0            23s
```

### Cấu hình lịch sử Job được giữ lại

Ngay cả sau khi một tác vụ trong Pod do CronJob điều khiển đã hoàn tất, nó cũng sẽ không bị xóa tự động. Việc lưu giữ lịch sử các Pod có thể cực kỳ hữu ích cho việc troubleshooting các workload bị lỗi hoặc xem xét logs. Theo mặc định, một CronJob giữ lại ba Pod thành công gần nhất và một Pod thất bại gần nhất:

```text
$ kubectl get cronjobs current-date -o yaml | grep successfulJobsHistoryLimit
  successfulJobsHistoryLimit: 3
$ kubectl get cronjobs current-date -o yaml | grep failedJobsHistoryLimit
  failedJobsHistoryLimit: 1
```

Để cấu hình lại giới hạn lưu giữ lịch sử của job, hãy đặt giá trị mới cho các thuộc tính `spec.successfulJobsHistoryLimit` và `spec.failedJobsHistoryLimit`. Ví dụ 6-3 giữ lại năm lần thực thi thành công gần nhất và ba lần thực thi thất bại gần nhất.

**Ví dụ 6-3. Một CronJob cấu hình giới hạn lưu giữ lịch sử**

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: current-date
spec:
  successfulJobsHistoryLimit: 5
  failedJobsHistoryLimit: 3
  schedule: "* * * * *"
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: current-date
            image: nginx:1.25.1
            args:
            - /bin/sh
            - -c
            - 'echo "Current date: $(date)"'
          restartPolicy: OnFailure
```

❶ Định nghĩa số Job thành công được giữ lại trong lịch sử.

❷ Định nghĩa số Job thất bại được giữ lại trong lịch sử.

## Tóm tắt

Job rất phù hợp để hiện thực các tiến trình batch chạy trong một hoặc nhiều Pod như một thao tác hữu hạn. Cả hai object, Job và Pod, sẽ không bị xóa sau khi công việc hoàn tất để hỗ trợ các hoạt động kiểm tra và troubleshooting. CronJob rất giống Job nhưng thực thi theo lịch, được định nghĩa dưới dạng Unix cron expression.

## Những điểm cốt yếu cho kỳ thi

**Hiểu các use case thực tế của Job và CronJob**

Job và CronJob quản lý các Pod cần hoàn thành công việc ít nhất một lần hoặc theo định kỳ. Bạn sẽ cần hiểu cách tạo các object này và cách kiểm tra chúng khi đang chạy. Hãy đảm bảo thử nghiệm với các tùy chọn cấu hình khác nhau và xem chúng ảnh hưởng thế nào đến hành vi runtime.

**Luyện tập các chế độ vận hành khác nhau của Job**

Job có thể vận hành theo ba chế độ: không song song với một lần hoàn thành, song song với số lần hoàn thành cố định, và song song với hàng đợi worker. Hành vi mặc định của Job là chạy workload trong một Pod duy nhất và mong đợi một lần hoàn thành thành công (non-parallel Job). Thuộc tính `spec.completions` điều khiển số lần hoàn thành thành công cần thiết. Thuộc tính `spec.parallelism` cho phép thực thi workload bằng nhiều Pod song song.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một Job tên `random-hash` dùng container image `alpine:3.17.3` thực thi lệnh shell `echo $RANDOM | base64 | head -c 20`. Cấu hình Job để thực thi với hai Pod song song. Số lần hoàn thành cần được đặt là 5.

   Xác định các Pod đã thực thi lệnh shell. Bạn dự đoán sẽ có bao nhiêu Pod tồn tại?

   Lấy giá trị hash đã sinh ra từ một trong các Pod.

   Xóa Job. Các Pod tương ứng có tiếp tục tồn tại không?

2. Tạo một CronJob mới tên `google-ping`. Khi được thực thi, Job cần chạy lệnh `curl` tới `google.com`. Hãy chọn một image phù hợp. Việc thực thi cần diễn ra mỗi hai phút.

   Theo dõi (watch) việc tạo các Job bên dưới do CronJob quản lý. Hãy xem các command-line option của lệnh liên quan hoặc tham khảo tài liệu Kubernetes.

   Cấu hình lại CronJob để giữ lịch sử của bảy lần thực thi.

   Cấu hình lại CronJob để không cho phép một lần thực thi mới nếu lần thực thi hiện tại vẫn đang chạy. Tham khảo tài liệu Kubernetes để biết thêm thông tin.

> **Thực hành thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các bài lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đây bao quát nội dung của chương này:
>
> - Creating a Nonparallel Job
> - Creating a Parallel Job
> - Creating and Inspecting a Periodic Operation Using a CronJob
