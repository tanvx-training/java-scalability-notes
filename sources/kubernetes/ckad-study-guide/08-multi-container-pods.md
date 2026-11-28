# Chương 8. Multi-Container Pods

Chương 5 đã giải thích cách quản lý Pod chỉ có một container. Đó là cách làm thông thường, vì bạn sẽ muốn chạy một microservice bên trong một Pod duy nhất để củng cố nguyên tắc tách biệt trách nhiệm (separation of concerns) và tăng tính gắn kết (cohesion). Về mặt kỹ thuật, một Pod cho phép bạn cấu hình và chạy nhiều container.

Trong chương này, chúng ta sẽ thảo luận về nhu cầu sử dụng multi-container Pod, các trường hợp sử dụng liên quan và các design pattern đã hình thành trong cộng đồng Kubernetes. Đề cương của kỳ thi đề cập cụ thể đến các design pattern nổi bật: init container, sidecar container và một số pattern khác. Chúng ta sẽ nắm vững cách áp dụng chúng với sự trợ giúp của các ví dụ tiêu biểu.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Understand multi-container Pod design patterns (Hiểu các design pattern cho multi-container Pod)

## Làm việc với nhiều container trong một Pod

Đặc biệt với những người mới bắt đầu với Kubernetes, cách thiết kế một Pod hợp lý không phải lúc nào cũng hiển nhiên. Nếu đọc tài liệu hướng dẫn sử dụng Kubernetes và các tutorial trên internet, bạn sẽ nhanh chóng phát hiện ra rằng mình có thể tạo một Pod chạy nhiều container cùng lúc. Khi đó câu hỏi đặt ra là: "Tôi nên deploy cả stack microservice của mình vào một Pod duy nhất với nhiều container, hay nên tạo nhiều Pod, mỗi Pod chạy một microservice?" Câu trả lời ngắn gọn là: vận hành một microservice trên mỗi Pod. Cách làm này thúc đẩy một kiến trúc phi tập trung, tách rời (decoupled) và phân tán. Hơn nữa, nó giúp việc rollout phiên bản mới của một microservice mà không nhất thiết làm gián đoạn các phần khác của hệ thống.

Vậy chạy nhiều container trong một Pod thì có ý nghĩa gì? Có hai trường hợp sử dụng phổ biến. Đôi khi, bạn sẽ muốn khởi tạo Pod bằng cách thực thi các script thiết lập, các command, hoặc bất kỳ thủ tục cấu hình trước nào khác trước khi container ứng dụng khởi động. Logic này chạy trong một *init container*. Những lúc khác, bạn sẽ muốn cung cấp chức năng hỗ trợ chạy song song với container ứng dụng để tránh phải đưa logic đó vào code của ứng dụng. Ví dụ, bạn có thể muốn xử lý lại log output do ứng dụng tạo ra. Các container chạy logic hỗ trợ như vậy được gọi là *sidecar*.

### Init Container

Init container cung cấp logic khởi tạo cần được chạy trước khi ứng dụng chính khởi động. Để so sánh, hãy xem một khái niệm tương tự trong các ngôn ngữ lập trình. Nhiều ngôn ngữ lập trình, đặc biệt là các ngôn ngữ hướng đối tượng như Java hay C++, có constructor hoặc khối phương thức static. Những cấu trúc ngôn ngữ đó khởi tạo các field, kiểm tra tính hợp lệ của dữ liệu và chuẩn bị mọi thứ trước khi một class có thể được tạo ra. Không phải class nào cũng cần constructor, nhưng chúng đều được trang bị khả năng đó.

Trong Kubernetes, chức năng này có thể đạt được với sự trợ giúp của init container. Init container luôn được khởi động trước các container ứng dụng chính, nghĩa là chúng có life cycle riêng. Để chia nhỏ logic khởi tạo, bạn thậm chí có thể phân phối công việc cho nhiều init container, chúng sẽ chạy theo thứ tự được định nghĩa trong manifest. Tất nhiên, logic khởi tạo có thể thất bại. Nếu một init container gặp lỗi, toàn bộ Pod sẽ được khởi động lại, khiến tất cả init container chạy lại một lần nữa theo thứ tự tuần tự. Vì vậy, để tránh mọi tác dụng phụ, việc làm cho logic của init container có tính idempotent là một thực hành tốt. Hình 8-1 minh hoạ một Pod với hai init container và ứng dụng chính.

![Hình 8-1. Life cycle tuần tự và nguyên tử (atomic) của các init container trong một Pod](images/08-multi-container-pods/fig-01.png)

*Hình 8-1. Life cycle tuần tự và nguyên tử (atomic) của các init container trong một Pod*

Trong vài chương vừa qua, chúng ta đã tìm hiểu cách định nghĩa một container bên trong Pod: bạn chỉ cần khai báo cấu hình của nó dưới `spec.containers`. Đối với init container, Kubernetes cung cấp một section riêng: `spec.initContainers`. Init container luôn được thực thi trước các container ứng dụng chính, bất kể thứ tự định nghĩa trong manifest.

Manifest trong Ví dụ 8-1 định nghĩa một init container và một container ứng dụng chính. Phần lớn, init container sử dụng các thuộc tính giống như container thông thường. Tuy nhiên, có một khác biệt lớn: chúng không thể định nghĩa probe (được thảo luận trong Chương 14). Init container thiết lập một file cấu hình trong thư mục `/usr/shared/app`. Thư mục này được chia sẻ thông qua một Volume để ứng dụng viết bằng Node.js chạy trong container chính có thể tham chiếu đến nó.

**Ví dụ 8-1. Một Pod định nghĩa init container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: business-app
spec:
  initContainers:
  - name: configurer
    image: busybox:1.36.1
    command: ['sh', '-c', 'echo Configuring application... && \
              mkdir -p /usr/shared/app && echo -e "{\"dbConfig\": \
              {\"host\":\"localhost\",\"port\":5432,\"dbName\":\"customers\
              > /usr/shared/app/config.json']
    volumeMounts:
    - name: configdir
      mountPath: "/usr/shared/app"
  containers:
  - image: bmuschko/nodejs-read-config:1.0.0
    name: web
    ports:
    - containerPort: 8080
    volumeMounts:
    - name: configdir
      mountPath: "/usr/shared/app"
  volumes:
  - name: configdir
    emptyDir: {}
```

Khi khởi động Pod, bạn sẽ thấy cột status của lệnh `get` cũng cung cấp thông tin về các init container. Tiền tố `Init:` cho biết một init container đang trong quá trình thực thi. Phần status sau dấu hai chấm cho biết số init container đã hoàn thành so với tổng số init container được cấu hình:

```bash
$ kubectl create -f init.yaml
pod/business-app created
$ kubectl get pod business-app
NAME           READY   STATUS     RESTARTS   AGE
business-app   0/1     Init:0/1   0          2s
$ kubectl get pod business-app
NAME           READY   STATUS     RESTARTS   AGE
business-app   1/1     Running    0          8s
```

Lỗi có thể xảy ra trong quá trình thực thi init container. Nếu bất kỳ container nào thất bại trong chuỗi khởi tạo tuần tự, toàn bộ Pod sẽ không thể khởi động. Bạn luôn có thể lấy log của một init container bằng cách dùng command-line option `--container` (hoặc dạng viết tắt `-c`), như minh hoạ trong Hình 8-2.

![Hình 8-2. Nhắm đến một container cụ thể](images/08-multi-container-pods/fig-02.png)

*Hình 8-2. Nhắm đến một container cụ thể*

Lệnh sau hiển thị log của init container `configurer`, tương ứng với lệnh `echo` mà chúng ta đã cấu hình trong YAML manifest:

```bash
$ kubectl logs business-app -c configurer
Configuring application...
```

### Sidecar Pattern

Life cycle của một init container như sau: nó khởi động, chạy logic của mình, rồi kết thúc khi công việc đã hoàn tất. Init container không được thiết kế để chạy liên tục trong một khoảng thời gian dài. Nhưng một số tình huống đòi hỏi một cách sử dụng khác. Ví dụ, bạn có thể muốn tạo một Pod chạy nhiều container liên tục song song với nhau.

> **Sidecar container được giới thiệu trong Kubernetes 1.29**
>
> Các kỳ thi trong tương lai sử dụng Kubernetes 1.29 trở lên có thể đề cập đến sidecar container đã được chính thức hoá. Sidecar container là các container phụ sẽ khởi động cùng với Pod và tiếp tục chạy trong suốt vòng đời của Pod.

Thông thường, có hai loại container khác nhau: container chạy ứng dụng và một container khác cung cấp chức năng hỗ trợ cho ứng dụng chính. Trong lĩnh vực Kubernetes, container cung cấp chức năng hỗ trợ được gọi là sidecar. Các khả năng được sử dụng phổ biến nhất của sidecar container bao gồm đồng bộ file, ghi log và theo dõi (watcher). Sidecar không thuộc luồng traffic chính hay API của ứng dụng chính. Chúng thường hoạt động bất đồng bộ và không tham gia vào public API.

Để minh hoạ hành vi của một sidecar, hãy xem xét trường hợp sử dụng sau. Container ứng dụng chính chạy một web server — trong trường hợp này là NGINX. Sau khi khởi động, web server tạo ra hai logfile chuẩn. File `/var/log/nginx/access.log` ghi lại các request đến endpoint của web server. File còn lại, `/var/log/nginx/error.log`, ghi lại các lỗi xảy ra khi xử lý request đến.

Là một phần chức năng của Pod, chúng ta muốn triển khai một dịch vụ giám sát. Sidecar container định kỳ kiểm tra file `error.log` và xem có phát hiện lỗi nào không. Cụ thể hơn, dịch vụ này cố gắng tìm các lỗi thuộc log level error, được đánh dấu bằng `[error]` trong file log. Nếu tìm thấy lỗi, dịch vụ giám sát sẽ phản ứng với nó. Ví dụ, nó có thể gửi thông báo cho các quản trị viên hệ thống. Chúng ta muốn giữ chức năng đơn giản nhất có thể. Dịch vụ giám sát sẽ chỉ đơn giản in một thông báo lỗi ra standard output. Việc trao đổi file giữa container ứng dụng chính và sidecar container diễn ra thông qua một Volume, như minh hoạ trong Hình 8-3.

![Hình 8-3. Sidecar pattern trong thực tế](images/08-multi-container-pods/fig-03.png)

*Hình 8-3. Sidecar pattern trong thực tế*

YAML manifest trong Ví dụ 8-2 thiết lập tình huống đã mô tả. Phần phức tạp nhất của đoạn code là lệnh bash dài. Lệnh này chạy một vòng lặp vô hạn. Ở mỗi lần lặp, chúng ta kiểm tra nội dung của file `error.log`, dùng grep để tìm lỗi và có thể xử lý nó. Vòng lặp được thực thi mỗi 10 giây.

**Ví dụ 8-2. Một ví dụ triển khai sidecar pattern**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: webserver
spec:
  containers:
  - name: nginx
    image: nginx:1.25.1
    volumeMounts:
    - name: logs-vol
      mountPath: /var/log/nginx
  - name: sidecar
    image: busybox:1.36.1
    command: ["sh","-c","while true; do if [ \"$(cat /var/log/nginx/error.lo
              | grep 'error')\" != \"\" ]; then echo 'Error discovered!'; fi
              sleep 10; done"]
    volumeMounts:
    - name: logs-vol
      mountPath: /var/log/nginx
  volumes:
  - name: logs-vol
    emptyDir: {}
```

Khi khởi động Pod, bạn sẽ để ý thấy tổng số container hiển thị là 2. Sau khi tất cả container đều có thể khởi động, Pod báo status `Running`:

```bash
$ kubectl create -f sidecar.yaml
pod/webserver created
$ kubectl get pods webserver
NAME        READY   STATUS              RESTARTS   AGE
webserver   0/2     ContainerCreating   0          4s
$ kubectl get pods webserver
NAME        READY   STATUS    RESTARTS   AGE
webserver   2/2     Running   0          5s
```

Bạn sẽ thấy ban đầu `error.log` không chứa lỗi nào. Nó bắt đầu là một file rỗng. Với các lệnh sau, bạn sẽ cố tình gây ra một lỗi. Sau khi chờ ít nhất 10 giây, bạn sẽ thấy thông báo mong đợi trên terminal, có thể truy vấn bằng lệnh `logs`:

```bash
$ kubectl logs webserver -c sidecar
$ kubectl exec webserver -it -c sidecar -- /bin/sh
/ # wget -O- localhost?unknown
Connecting to localhost (127.0.0.1:80)
wget: server returned error: HTTP/1.1 404 Not Found
/ # cat /var/log/nginx/error.log
2020/07/18 17:26:46 [error] 29#29: *2 open() "/usr/share/nginx/html/unknown
failed (2: No such file or directory), client: 127.0.0.1, server: localhost
request: "GET /unknown HTTP/1.1", host: "localhost"
/ # exit
$ kubectl logs webserver -c sidecar
Error discovered!
```

### Adapter Pattern

Là lập trình viên ứng dụng, chúng ta muốn tập trung vào việc hiện thực business logic. Ví dụ, trong một sprint kéo dài hai tuần, chúng ta được giao nhiệm vụ thêm tính năng giỏ hàng. Ngoài các yêu cầu chức năng, chúng ta cũng phải nghĩ đến các khía cạnh vận hành như expose các endpoint quản trị hay tạo ra log output có ý nghĩa và được định dạng đúng. Rất dễ rơi vào thói quen gộp tất cả các khía cạnh vào code ứng dụng, khiến nó phức tạp hơn và khó bảo trì hơn. Đặc biệt, các mối quan tâm xuyên suốt (cross-cutting concern) cần được lặp lại trên nhiều ứng dụng và thường bị copy-paste từ code base này sang code base khác.

Trong Kubernetes, chúng ta có thể tránh việc gói các cross-cutting concern vào code ứng dụng bằng cách chạy chúng trong một container khác, tách biệt với container ứng dụng chính. *Adapter pattern* biến đổi output do ứng dụng tạo ra để nó có thể được sử dụng theo định dạng mà một phần khác của hệ thống cần. Hình 8-4 minh hoạ một ví dụ cụ thể của adapter pattern.

![Hình 8-4. Adapter pattern trong thực tế](images/08-multi-container-pods/fig-04.png)

*Hình 8-4. Adapter pattern trong thực tế*

Ứng dụng nghiệp vụ chạy trong container chính tạo ra thông tin có kèm timestamp — trong trường hợp này là dung lượng đĩa còn trống — và ghi nó vào file `diskspace.txt`. Theo kiến trúc, chúng ta muốn một ứng dụng giám sát của bên thứ ba sử dụng file này. Vấn đề là ứng dụng bên ngoài đó yêu cầu thông tin không được chứa timestamp. Tất nhiên, chúng ta có thể thay đổi định dạng log để không ghi timestamp, nhưng nếu chúng ta thực sự muốn biết entry log được ghi vào lúc nào thì sao? Đây là lúc adapter pattern có thể giúp ích. Một sidecar container thực thi logic biến đổi, chuyển các entry log sang định dạng mà hệ thống bên ngoài cần mà không phải thay đổi logic của ứng dụng.

YAML manifest trong Ví dụ 8-3 minh hoạ cách triển khai adapter pattern này. Container `app` tạo ra một entry log mới mỗi năm giây. Container `transformer` đọc nội dung của file, loại bỏ timestamp và ghi nó vào một file mới. Cả hai container đều truy cập được cùng một mount path thông qua một Volume.

**Ví dụ 8-3. Một ví dụ triển khai adapter pattern**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: adapter
spec:
  containers:
  - args:
    - /bin/sh
    - -c
    - 'while true; do echo "$(date) | $(du -sh ~)" >> /var/logs/diskspace.tx
       sleep 5; done;'
    image: busybox:1.36.1
    name: app
    volumeMounts:
      - name: config-volume
        mountPath: /var/logs
  - image: busybox:1.36.1
    name: transformer
    args:
    - /bin/sh
    - -c
    - 'sleep 20; while true; do while read LINE; do echo "$LINE" | cut -f2 -
       >> $(date +%Y-%m-%d-%H-%M-%S)-transformed.txt; done < \
       /var/logs/diskspace.txt; sleep 20; done;'
    volumeMounts:
    - name: config-volume
      mountPath: /var/logs
  volumes:
  - name: config-volume
    emptyDir: {}
```

Sau khi tạo Pod, chúng ta sẽ thấy hai container đang chạy. Sau khi mở shell vào container `transformer`, chúng ta có thể tìm thấy file gốc `/var/logs/diskspace.txt`. Dữ liệu đã được biến đổi nằm trong một file riêng ở thư mục home của user:

```bash
$ kubectl create -f adapter.yaml
pod/adapter created
$ kubectl get pods adapter
NAME      READY   STATUS    RESTARTS   AGE
adapter   2/2     Running   0          10s
$ kubectl exec adapter --container=transformer -it -- /bin/sh
/ # cat /var/logs/diskspace.txt
Sun Jul 19 20:28:07 UTC 2020 | 4.0K     /root
Sun Jul 19 20:28:12 UTC 2020 | 4.0K     /root
/ # ls -l
total 40
-rw-r--r--    1 root   root   60 Jul 19 20:28 2020-07-19-20-28-28-transformed.t
...
/ # cat 2020-07-19-20-28-28-transformed.txt
 4.0K   /root
 4.0K   /root
```

### Ambassador Pattern

Một design pattern quan trọng khác mà CKAD đề cập là *ambassador pattern*. Ambassador pattern cung cấp một proxy để giao tiếp với các dịch vụ bên ngoài.

Có nhiều trường hợp sử dụng có thể biện minh cho việc áp dụng ambassador pattern. Mục tiêu bao trùm là che giấu và/hoặc trừu tượng hoá sự phức tạp khi tương tác với các phần khác của hệ thống. Các trách nhiệm điển hình bao gồm logic retry khi một request thất bại, các vấn đề bảo mật như cung cấp authentication hoặc authorization, và giám sát độ trễ (latency) hoặc mức sử dụng tài nguyên. Hình 8-5 minh hoạ pattern này.

![Hình 8-5. Ambassador pattern trong thực tế](images/08-multi-container-pods/fig-05.png)

*Hình 8-5. Ambassador pattern trong thực tế*

Trong ví dụ này, chúng ta sẽ muốn triển khai chức năng giới hạn tần suất (rate limiting) cho các lời gọi HTTP(S) đến một dịch vụ bên ngoài. Ví dụ, yêu cầu đối với rate limiter có thể nói rằng một ứng dụng chỉ được thực hiện tối đa 5 lời gọi trong mỗi 15 phút. Thay vì gắn chặt logic rate limiting vào code ứng dụng, nó sẽ được cung cấp bởi một ambassador container. Mọi lời gọi từ ứng dụng nghiệp vụ đều phải được chuyển qua ambassador container. Ví dụ 8-4 cho thấy một hiện thực rate limiter viết bằng Node.js, thực hiện các lời gọi đến dịch vụ bên ngoài Postman.

**Ví dụ 8-4. Hiện thực HTTP rate limiter bằng Node.js**

```javascript
const express = require('express');
const app = express();
const rateLimit = require('express-rate-limit');
const https = require('https');

const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message:
    'Too many requests have been made from this IP, please try again after a
});

app.get('/test', rateLimiter, function (req, res) {
  console.log('Received request...');
  var id = req.query.id;
  var url = 'https://postman-echo.com/get?test=' + id;
  console.log("Calling URL %s", url);

  https.get(url, (resp) => {
    let data = '';

    resp.on('data', (chunk) => {
      data += chunk;
    });

    resp.on('end', () => {
      res.send(data);
    });

  }).on("error", (err) => {
    res.send(err.message);
  });
})

var server = app.listen(8081, function () {
  var port = server.address().port
  console.log("Ambassador listening on port %s...", port)
})
```

Pod tương ứng trong Ví dụ 8-5 chạy container ứng dụng chính trên một port khác với ambassador container. Mọi lời gọi đến HTTP endpoint của container có tên `business-app` sẽ được ủy quyền (delegate) đến HTTP endpoint của container có tên `ambassador`. Điều quan trọng cần nhắc đến là các container chạy bên trong cùng một Pod có thể giao tiếp với nhau qua `localhost`. Không cần cấu hình mạng bổ sung nào.

**Ví dụ 8-5. Một ví dụ triển khai ambassador pattern**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: rate-limiter
spec:
  containers:
  - name: business-app
    image: bmuschko/nodejs-business-app:1.0.0
    ports:
    - containerPort: 8080
  - name: ambassador
    image: bmuschko/nodejs-ambassador:1.0.0
    ports:
    - containerPort: 8081
```

Hãy kiểm tra chức năng này. Đầu tiên, chúng ta sẽ tạo Pod, mở shell vào container chạy ứng dụng nghiệp vụ và thực thi một loạt lệnh `curl`. Năm lời gọi đầu tiên sẽ được phép đi đến dịch vụ bên ngoài. Ở lời gọi thứ sáu, chúng ta sẽ nhận được thông báo lỗi, vì đã đạt đến giới hạn tần suất trong khung thời gian đã cho:

```bash
$ kubectl create -f ambassador.yaml
pod/rate-limiter created
$ kubectl get pods rate-limiter
NAME           READY   STATUS    RESTARTS   AGE
rate-limiter   2/2     Running   0          5s
$ kubectl exec rate-limiter -it -c business-app -- /bin/sh
# curl localhost:8080/test
{"args":{"test":"123"},"headers":{"x-forwarded-proto":"https", \
"x-forwarded-port":"443","host":"postman-echo.com", \
"x-amzn-trace-id":"Root=1-5f177dba-e736991e882d12fcffd23f34"}, \
"url":"https://postman-echo.com/get?test=123"}
...
# curl localhost:8080/test
Too many requests have been made from this IP, please try again after an hou
```

## Tóm tắt

Các tình huống thực tế đòi hỏi chạy nhiều container bên trong một Pod. Init container giúp chuẩn bị môi trường cho container ứng dụng chính bằng cách thực thi logic khởi tạo. Khi logic khởi tạo đã được xử lý xong, container đó sẽ bị kết thúc. Container ứng dụng chính chỉ khởi động nếu init container đã thực hiện thành công chức năng của nó.

Các design pattern khác liên quan đến nhiều container trong mỗi Pod là adapter pattern và ambassador pattern. Adapter pattern giúp "dịch" dữ liệu do ứng dụng tạo ra để các dịch vụ bên thứ ba có thể sử dụng được. Ambassador pattern đóng vai trò proxy cho container ứng dụng khi giao tiếp với các dịch vụ bên ngoài bằng cách trừu tượng hoá phần "làm thế nào".

## Những điểm cốt yếu cho kỳ thi

**Hiểu nhu cầu chạy nhiều container trong một Pod**

Pod có thể chạy nhiều container. Bạn cần hiểu sự khác biệt giữa init container và sidecar container cùng life cycle tương ứng của chúng. Hãy thực hành truy cập một container cụ thể trong multi-container Pod với sự trợ giúp của command-line option `--container` hoặc `-c`.

**Biết cách tạo init container**

Init container được sử dụng rất nhiều trong các môi trường Kubernetes cluster doanh nghiệp. Hãy hiểu nhu cầu sử dụng chúng trong từng tình huống tương ứng. Thực hành định nghĩa một Pod với một hoặc thậm chí nhiều init container và quan sát việc chúng được thực thi tuần tự khi tạo Pod. Điều quan trọng là trải nghiệm hành vi của Pod trong các tình huống lỗi xảy ra ở init container.

**Hiểu các design pattern multi-container và cách triển khai chúng**

Cách tốt nhất để hiểu multi-container Pod là triển khai một tình huống cho một trong các pattern đã được công nhận. Dựa trên những gì đã học, hãy tự nghĩ ra một trường hợp sử dụng phù hợp và tạo một multi-container Pod để giải quyết nó. Sẽ rất hữu ích nếu bạn có thể nhận diện các sidecar pattern, hiểu tại sao chúng quan trọng trong thực tế và cách tự mình dựng chúng lên. Khi tự triển khai sidecar, bạn có thể nhận ra rằng mình cần ôn lại kiến thức về bash.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một YAML manifest cho Pod có tên `complex-pod`. Container ứng dụng chính có tên `app` sử dụng image `nginx:1.25.1` và expose container port 80. Sửa YAML manifest để Pod định nghĩa một init container có tên `setup` sử dụng image `busybox:1.36.1`. Init container chạy lệnh `wget -O- google.com`.

   Tạo Pod từ YAML manifest.

   Tải log của init container. Bạn sẽ thấy output của lệnh `wget`.

   Mở một interactive shell vào container ứng dụng chính và chạy lệnh `ls`. Thoát khỏi container.

   Force-delete Pod.

2. Tạo một YAML manifest cho Pod có tên `data-exchange`. Container ứng dụng chính có tên `main-app` sử dụng image `busybox:1.36.1`. Container chạy một lệnh ghi một file mới mỗi 30 giây trong một vòng lặp vô hạn vào thư mục `/var/app/data`. Tên file theo mẫu `{counter++}-data.txt`. Biến `counter` được tăng lên sau mỗi chu kỳ và bắt đầu với giá trị 1.

   Sửa YAML manifest bằng cách thêm một sidecar container có tên `sidecar`. Sidecar container sử dụng image `busybox:1.36.1` và chạy một lệnh đếm số file do container `main-app` tạo ra mỗi 60 giây trong một vòng lặp vô hạn. Lệnh này ghi số lượng file ra standard output.

   Định nghĩa một Volume kiểu `emptyDir`. Mount đường dẫn `/var/app/data` cho cả hai container.

   Tạo Pod. Theo dõi (tail) log của sidecar container.

   Xoá Pod.

> **Luyện thi tương tác**
>
> Hãy rèn luyện thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua playlist các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao gồm nội dung của chương này:
>
> - Adding an Init Container
> - Creating a Sidecar Container
> - Implementing the Ambassador Pattern
