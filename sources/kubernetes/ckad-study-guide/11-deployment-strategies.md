# Chương 11. Deployment Strategies

Triển khai một ứng dụng (được đóng gói thành container image) lên một hoặc nhiều Pod mới chỉ là khởi đầu cho vòng đời của nó trong một Kubernetes cluster. Theo định kỳ, developer sẽ tạo và publish các container image tag mới để đưa ra các bản sửa lỗi và tính năng mới. Việc cập nhật thủ công từng Pod với container image tag mới sẽ cực kỳ tẻ nhạt. Kubernetes cung cấp primitive Deployment để đơn giản hoá quy trình này.

Chương 10 đã giải thích cách tự động rollout một release mới bằng primitive Deployment. Trong chương này, chúng ta sẽ thảo luận về các deployment strategy có sẵn mà primitive này hỗ trợ. Chúng ta cũng sẽ nói về các deployment strategy khác đòi hỏi quyết định có chủ đích của con người. Mỗi deployment strategy được trình bày kèm một ví dụ nêu bật lợi ích và những đánh đổi tiềm ẩn của nó. Còn nhiều deployment strategy khác nữa, nhưng chúng sẽ không được đề cập trong cuốn sách này.

> **Ghi chú**
>
> Một số deployment strategy đòi hỏi sử dụng các khái niệm chưa được thảo luận. Hãy chuyển tới Chương 14 để tìm hiểu về container probe. Tham khảo Chương 21 để biết thêm thông tin về mục đích của Service.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Use Kubernetes primitives to implement common deployment strategies (e.g., blue/green or canary) (Sử dụng các primitive của Kubernetes để triển khai các deployment strategy phổ biến, ví dụ blue/green hoặc canary)

## Rolling Deployment Strategy

Primitive Deployment dùng *rolling deployment* làm deployment strategy mặc định, còn được gọi là *ramped deployment*. Nó được gọi là "ramped" vì Deployment chuyển dần các replica từ phiên bản cũ sang phiên bản mới theo từng đợt (batch). Deployment tự động tạo một ReplicaSet mới cho thay đổi mong muốn sau khi người dùng cập nhật Pod template.

Hình 11-1 cho thấy một thời điểm cụ thể trong quá trình rollout.

![Hình 11-1. Rolling deployment strategy](images/11-deployment-strategies/fig-01.png)

*Hình 11-1. Rolling deployment strategy*

Trong kịch bản này, người dùng khởi động việc cập nhật phiên bản ứng dụng từ 1.0.0 lên 2.0.0. Kết quả là Deployment tạo một ReplicaSet mới và khởi động các Pod chạy phiên bản ứng dụng mới, đồng thời scale down phiên bản cũ. Service định tuyến network traffic tới phiên bản cũ hoặc phiên bản mới của ứng dụng.

### Cách triển khai

Một Deployment mặc định sử dụng rolling deployment strategy. Giá trị runtime của thuộc tính `spec.strategy.type` là `RollingUpdate`. Người dùng có thể tinh chỉnh strategy này. Bạn có thể dùng các thuộc tính `spec.strategy.rollingUpdate.maxUnavailable` và `spec.strategy.rollingUpdate.maxSurge` để thay đổi tốc độ rollout. Cả hai thuộc tính đều có thể dùng một số nguyên cố định (ví dụ, 3) hoặc gán một tỷ lệ phần trăm trên tổng số Pod yêu cầu (ví dụ, 33%). Giá trị mặc định cho `maxUnavailable` và `maxSurge` là 25%.

Thuộc tính `maxUnavailable` chỉ định số Pod tối đa có thể không khả dụng (unavailable) trong quá trình cập nhật. Ví dụ, nếu bạn đặt giá trị là 40%, thì ReplicaSet cũ có thể scale down xuống 60% ngay lập tức khi rolling update bắt đầu.

Thuộc tính `maxSurge` chỉ định số Pod tối đa có thể được tạo vượt quá số Pod mong muốn. Ví dụ, nếu bạn đặt giá trị là 10%, tổng số Pod mới và cũ không thể vượt quá 110% sau khi ReplicaSet mới được tạo.

Bất kể giá trị gán cho các thuộc tính `maxUnavailable` và `maxSurge` là gì, mọi replica do ReplicaSet cũ kiểm soát sẽ dần được giảm xuống 0 theo thời gian cho đến khi tổng số replica do ReplicaSet mới kiểm soát bằng giá trị của `spec.replicas`.

Bạn nên định nghĩa một readiness probe cho Pod template để đảm bảo rằng một replica đã sẵn sàng xử lý các request đến. Thuộc tính `spec.minReadySeconds` chỉ định số giây mà một replica cần ở trạng thái available trước khi nó được đưa vào phục vụ các request đến.

Ví dụ 11-1 cho thấy cách dùng các thuộc tính đó trong ngữ cảnh một YAML manifest Deployment đầy đủ, lưu trong file *deployment-rolling-update.yaml*.

**Ví dụ 11-1. Một Deployment được cấu hình với rolling update strategy**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-server
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 40%
      maxSurge: 10%
  minReadySeconds: 60
  selector:
    matchLabels:
      app: httpd
  template:
    metadata:
      labels:
        app: httpd
    spec:
      containers:
      - name: httpd
        image: httpd:2.4.23-alpine
        ports:
        - containerPort: 80
          protocol: TCP
        readinessProbe:
          httpGet:
            path: /
            port: 80
```

❶ Tỷ lệ phần trăm Pod có thể không khả dụng trong quá trình cập nhật.

❷ Tỷ lệ phần trăm Pod có thể tạm thời vượt quá tổng số replica.

❸ Số giây mà readiness probe trong một Pod cần ở trạng thái healthy trước khi quá trình rollout có thể tiếp tục.

❹ Readiness probe cho tất cả replica, được `spec.minReadySeconds` tham chiếu tới.

Sự kết hợp giữa các giá trị gán cho `maxUnavailable` và `maxSurge` quyết định hành vi runtime và tốc độ của một rollout. Bạn sẽ điều chỉnh các tham số đó để tìm ra tổ hợp phù hợp nhất cho ứng dụng của mình.

### Trường hợp sử dụng và đánh đổi

Rolling deployment là một deployment strategy phù hợp để rollout một phiên bản ứng dụng mới với zero downtime (không có thời gian gián đoạn). Tuỳ thuộc vào số replica mà Deployment quản lý, quá trình này có thể tương đối chậm, vì các phiên bản cũ của ứng dụng được giảm dần và các phiên bản mới được tăng dần theo từng đợt.

Cần lưu ý rằng deployment strategy này đi kèm một rủi ro tiềm ẩn. Phiên bản cũ và mới của ứng dụng chạy song song. Những breaking change được đưa vào phiên bản mới có thể dẫn đến lỗi bất ngờ và khó debug cho phía sử dụng (consumer) nếu họ chưa điều chỉnh phần mềm client theo các thay đổi mới nhất. Để tránh rơi vào tình huống này, bạn nên rollout phiên bản ứng dụng mới theo cách tương thích ngược (backward-compatible), ví dụ bằng cách dùng API có phiên bản (versioned API).

## Fixed Deployment Strategy

*Fixed deployment strategy* sẽ chấm dứt tất cả replica chạy phiên bản ứng dụng cũ cùng một lúc trước khi tạo một ReplicaSet khác kiểm soát các replica chạy phiên bản ứng dụng mới.

Hình 11-2 minh hoạ quá trình rollout khi cập nhật Pod template từ phiên bản ứng dụng 1.0.0 lên 2.0.0. Tất cả replica của ReplicaSet cũ bị tắt đồng thời. Sau đó, các replica do ReplicaSet mới kiểm soát được khởi động. Trong quá trình này, Service có thể không tiếp cận được bất kỳ replica nào, điều này có thể dẫn tới downtime không cần thiết cho consumer.

![Hình 11-2. Fixed deployment strategy](images/11-deployment-strategies/fig-02.png)

*Hình 11-2. Fixed deployment strategy*

### Cách triển khai

Để cấu hình fixed deployment strategy cho một Deployment, hãy đặt thuộc tính `spec.strategy.type` thành `Recreate`. Bên trong, strategy type này sẽ tự động gán tổng số replica cho thuộc tính `maxUnavailable`. Không cần cung cấp thêm tuỳ chọn cấu hình nào khác.

Ví dụ 11-2 cho thấy strategy type `Recreate` trong ngữ cảnh một YAML manifest Deployment đầy đủ, lưu trong file *deployment-fixed.yaml*.

**Ví dụ 11-2. Một Deployment được cấu hình với fixed deployment strategy**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-server
spec:
  replicas: 4
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app: httpd
  template:
    metadata:
      labels:
        app: httpd
    spec:
      containers:
      - name: httpd
        image: httpd:2.4.23-alpine
        ports:
        - containerPort: 80
          protocol: TCP
```

❶ Strategy type để cấu hình fixed deployment.

Việc gán một readiness probe cho các container được định nghĩa bởi Pod template không thực sự bắt buộc, vì tất cả replica chạy phiên bản ứng dụng cũ sẽ bị tắt cùng một lúc. Tuy vậy, việc định nghĩa readiness probe vẫn hợp lý để xác minh rằng ứng dụng đã hoạt động trước khi traffic đến có thể tiếp cận container.

### Trường hợp sử dụng và đánh đổi

Fixed deployment strategy phù hợp với các tình huống chấp nhận được downtime của ứng dụng. Ví dụ, nó rất tốt nếu bạn muốn rollout một ứng dụng mới lên môi trường developer cho mục đích kiểm thử. Với môi trường production, deployment strategy này có thể dùng được nếu bạn thông báo trước cho khách hàng một khung thời gian ngừng dịch vụ (outage).

## Blue-Green Deployment Strategy

*Blue-green deployment strategy* (đôi khi được gọi là *red-black deployment strategy*) dùng hình ảnh màu xanh dương (blue) để đại diện cho phiên bản ứng dụng cũ và màu xanh lá (green) để đại diện cho phiên bản ứng dụng mới. Cả hai phiên bản ứng dụng sẽ được vận hành cùng lúc với số replica bằng nhau.

Kubernetes định tuyến traffic tới blue deployment, trong khi nhóm phát triển hoặc nhóm kiểm thử rollout và kiểm thử green deployment. Traffic được chuyển sang green deployment ngay khi nó được coi là sẵn sàng cho production. Tại thời điểm đó, nhóm quản lý ứng dụng có thể gỡ bỏ (decommission) blue deployment.

Hình 11-3 cho thấy hai Deployment quản lý các replica với các phiên bản ứng dụng khác nhau. Service có thể chuyển network traffic từ phiên bản ứng dụng cũ sang phiên bản ứng dụng mới bằng cách thay đổi label selection.

![Hình 11-3. Blue-green deployment strategy](images/11-deployment-strategies/fig-03.png)

*Hình 11-3. Blue-green deployment strategy*

### Cách triển khai

Blue-green deployment không phải là một strategy có sẵn mà bạn có thể cấu hình bên trong resource Deployment. Bạn sẽ phải tạo một object Deployment cho mỗi phiên bản ứng dụng. Service định tuyến traffic tới các replica do Deployment blue hoặc Deployment green quản lý.

Ví dụ 11-3 cho thấy một YAML manifest Deployment blue lưu trong file *deployment-blue.yaml*, chỉ định container image `httpd:2.4.23-alpine` trong Pod template.

**Ví dụ 11-3. Một Deployment blue**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-server-blue
spec:
  replicas: 4
  selector:
    matchLabels:
      type: blue
  template:
    metadata:
      labels:
        type: blue
    spec:
      containers:
      - name: httpd
        image: httpd:2.4.23-alpine
        ports:
        - containerPort: 80
          protocol: TCP
```

❶ Gán label `type: blue` cho mọi replica do ReplicaSet tương ứng quản lý.

❷ Phiên bản ứng dụng cũ `2.4.23-alpine`.

Để thiết lập một green deployment chạy container image mới hơn `httpd:2.4.57-alpine`, bạn chỉ cần tạo một object Deployment khác. Lưu ý rằng label dùng cho Pod template khác với label của blue deployment. Ví dụ 11-4 cho thấy định nghĩa Deployment green trong file *deployment-green.yaml*.

**Ví dụ 11-4. Một Deployment green**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-server-green
spec:
  replicas: 4
  selector:
    matchLabels:
      type: green
  template:
    metadata:
      labels:
        type: green
    spec:
      containers:
      - name: httpd
        image: httpd:2.4.57-alpine
        ports:
        - containerPort: 80
          protocol: TCP
```

❶ Gán label `type: green` cho mọi replica do ReplicaSet tương ứng quản lý.

❷ Phiên bản ứng dụng mới `2.4.57-alpine`.

Như đã đề cập ở trên, Service là object Kubernetes chịu trách nhiệm định tuyến network traffic tới phiên bản ứng dụng cũ hoặc mới. Ví dụ 11-5 cho thấy một object Service.

**Ví dụ 11-5. Service định tuyến network traffic tới blue deployment**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-server
spec:
  selector:
    type: blue
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
```

❶ Label selector trỏ tới các replica do blue deployment quản lý.

Khai báo resource hiện đang trỏ tới blue deployment; để chuyển sang green, bạn chỉ cần thay đổi label selection từ `type: blue` thành `type: green`. Tại thời điểm đó, bạn có thể xoá Deployment blue.

### Trường hợp sử dụng và đánh đổi

Blue-green deployment strategy phù hợp với các kịch bản triển khai cần thực hiện những nâng cấp phức tạp mà không gây downtime cho consumer. Tình huống này có thể xảy ra nếu một rollout đòi hỏi migration dữ liệu hoặc nếu nhiều thành phần phần mềm phụ thuộc lẫn nhau cần được thay đổi cùng một lúc. Nếu cần rollback về phiên bản ứng dụng cũ, chỉ cần thay đổi đơn giản label selection trong Service là đủ.

Về mặt hạn chế, cần nói rằng bạn sẽ cần nhiều tài nguyên phần cứng hơn so với các deployment strategy khác. Nếu bạn cần năm replica để chạy phiên bản ứng dụng cũ, thì bạn sẽ cần lượng tài nguyên tương đương cho phiên bản ứng dụng mới, với giả định yêu cầu tài nguyên không khác nhau.

## Canary Deployment Strategy

*Canary deployment strategy* tương tự blue-green deployment; tuy nhiên, bạn chỉ cung cấp phiên bản ứng dụng mới cho một tập con consumer. Với cách tiếp cận này, bạn có thể thực hiện A/B testing cho các tính năng mới, hoặc dùng khi cần thu thập metric về hành vi của consumer. Dựa trên tập tiêu chí thành công đã định nghĩa, traffic tới phiên bản ứng dụng mới có thể được tăng dần. Mục tiêu cuối cùng là tắt hoàn toàn phiên bản ứng dụng cũ.

Hình 11-4 cho thấy cách Service gửi traffic tới cả hai phiên bản ứng dụng.

![Hình 11-4. Canary deployment strategy](images/11-deployment-strategies/fig-04.png)

*Hình 11-4. Canary deployment strategy*

Deployment 1 kiểm soát phiên bản ứng dụng v1.0.0. Deployment 2 kiểm soát phiên bản ứng dụng v2.0.0. Deployment 1 và 2 dùng cùng một cách gán label trong Pod template của chúng. Service chọn (các) cặp key-value label được định nghĩa bởi cả hai Deployment.

### Cách triển khai

Trong một Kubernetes cluster, bạn biểu diễn mỗi phiên bản ứng dụng bằng một object Deployment. Bạn muốn rollout phiên bản ứng dụng mới với ít replica hơn phiên bản hiện tại bằng cách gán một giá trị nhỏ hơn cho thuộc tính `spec.replicas`.

Đoạn code sau cho thấy định nghĩa rút gọn của Deployment kiểm soát phiên bản ứng dụng cũ:

```yaml
kind: Deployment
spec:
  replicas: 4
  selector:
    matchLabels:
      app: httpd
```

Với phiên bản ứng dụng mới, hãy gán số replica nhỏ hơn:

```yaml
kind: Deployment
spec:
  replicas: 1
  selector:
    matchLabels:
      app: httpd
```

Để đảm bảo các replica của cả phiên bản ứng dụng cũ và mới đều nhận được request từ consumer, (các) label được gán trong Pod template của cả hai object Deployment cần phải giống nhau. Hãy đảm bảo rằng Service chọn (các) label đó, như trong định nghĩa Service rút gọn sau:

```yaml
kind: Service
spec:
  selector:
    app: httpd
```

❶ Chọn label được gán cho cả hai Deployment.

### Trường hợp sử dụng và đánh đổi

Các tổ chức thường dùng canary deployment strategy để rollout các tính năng thử nghiệm hoặc những thay đổi có khả năng ảnh hưởng tới hiệu năng hệ thống. Bạn có thể đánh giá các tiêu chí thành công của mình trong khi chỉ cung cấp tính năng mới cho một tập con consumer. Triển khai canary deployment thường đòi hỏi ít tài nguyên phần cứng hơn blue-green deployment, vì số replica chạy phiên bản ứng dụng mới thấp hơn nhiều.

## Tóm tắt

Deployment là quá trình đưa một thay đổi phần mềm đến tay người dùng cuối hoặc các chương trình. Bạn cần cân nhắc hai khía cạnh: quy trình triển khai một thay đổi và việc định tuyến network traffic tới ứng dụng. Hãy chọn một deployment strategy phù hợp dựa trên trường hợp sử dụng, loại ứng dụng và các đánh đổi.

Với primitive Deployment, Kubernetes hỗ trợ sẵn hai deployment strategy: rolling deployment và fixed deployment. Rolling deployment, được chỉ định bằng strategy `RollingUpdate`, rollout một thay đổi dần dần theo từng đợt. Fixed deployment, được cấu hình bằng strategy `Recreate`, trước tiên tắt phiên bản ứng dụng cũ rồi mới khởi động phiên bản ứng dụng mới.

Blue-green và canary deployment strategy có thể được thiết lập bằng cách tạo một object Deployment thứ hai quản lý phiên bản ứng dụng mới chạy song song với phiên bản cũ. Khi đó, Service định tuyến network traffic tới replica của một trong hai phiên bản ứng dụng (blue-green) hoặc chuyển dần consumer sang phiên bản ứng dụng mới theo thời gian (canary).

## Những điểm cốt yếu cho kỳ thi

**Hiểu cách cấu hình các strategy có sẵn của primitive Deployment**

Kỳ thi có thể đặt bạn trước các deployment strategy khác nhau. Bạn cần hiểu cách triển khai các strategy phổ biến nhất và cách chỉnh sửa một kịch bản deployment hiện có. Hãy học cách cấu hình các strategy có sẵn trong primitive Deployment và các tuỳ chọn của chúng để tinh chỉnh hành vi runtime.

**Thực hành các deployment strategy nhiều giai đoạn**

Bạn có thể triển khai các kịch bản deployment phức tạp hơn nữa với sự trợ giúp của primitive Deployment và Service. Ví dụ là blue-green và canary deployment strategy, vốn đòi hỏi một quy trình rollout nhiều giai đoạn. Hãy làm quen với các kỹ thuật triển khai và quy trình rollout. Các Operator do cộng đồng Kubernetes cung cấp, ví dụ Argo Rollouts, mang lại các lớp trừu tượng cấp cao hơn cho những deployment strategy phức tạp hơn. Kỳ thi không yêu cầu bạn hiểu các công cụ bên ngoài để triển khai deployment strategy.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Một đồng đội của bạn đã tạo một YAML manifest Deployment để vận hành container image `grafana/grafana:9.5.9`. Hãy tạo object Deployment từ file YAML manifest `deployment-grafana.yaml`:

   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: grafana
   spec:
     replicas: 6
     selector:
       matchLabels:
         app: grafana
     template:
       metadata:
         labels:
           app: grafana
       spec:
         containers:
         - image: grafana/grafana:9.5.9
           name: grafana
           ports:
           - containerPort: 3000
   ```

   Bạn cần cập nhật tất cả replica với container image `grafana/grafana:10.1.2`. Hãy đảm bảo việc rollout diễn ra theo từng đợt, mỗi lần hai replica. Đảm bảo rằng có định nghĩa một readiness probe.

2. Trong bài tập này, bạn sẽ thiết lập một kịch bản Deployment blue-green. Trước tiên, bạn sẽ tạo Deployment ban đầu (blue) và expose nó bằng một Service. Sau đó, bạn sẽ tạo một Deployment thứ hai (green) và chuyển traffic sang.

   Tạo một Deployment tên `nginx-blue` với 3 replica. Pod template của Deployment nên dùng container image `nginx:1.23.0` và gán label `version=blue`.

   Expose Deployment bằng một Service kiểu ClusterIP tên `nginx`. Ánh xạ port vào và port ra là 80. Chọn Pod có label `version=blue`.

   Chạy một Pod tạm thời với container image `alpine/curl:3.14` để gọi tới Service bằng `curl`.

   Tạo một Deployment thứ hai tên `nginx-green` với 3 replica. Pod template của Deployment nên dùng container image `nginx:1.23.4` và gán label `version=green`.

   Thay đổi label selection của Service để traffic được định tuyến tới các Pod do Deployment `nginx-green` kiểm soát.

   Xoá Deployment tên `nginx-blue`.

   Chạy một Pod tạm thời với container image `alpine/curl:3.14` để gọi tới Service.

> **Luyện thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm theo playlist các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao quát nội dung của chương này:
>
> - Implementing the Blue-Green Deployment Strategy
> - Implementing the Canary Deployment Strategy
