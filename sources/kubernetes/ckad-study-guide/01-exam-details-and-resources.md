# Chương 1. Thông tin về kỳ thi và tài nguyên học tập

Chương này giải đáp những câu hỏi thường gặp nhất của các thí sinh đang chuẩn bị để vượt qua kỳ thi Certified Kubernetes Application Developer (CKAD). Các chương sau sẽ tóm tắt cho bạn những lợi ích và kiến trúc của Kubernetes, cũng như cách tương tác với một Kubernetes cluster bằng `kubectl`.

## Lộ trình học các chứng chỉ Kubernetes

CNCF cung cấp bốn chứng chỉ Kubernetes khác nhau. Hình 1-1 phân loại từng chứng chỉ theo đối tượng hướng đến.

![Hình 1-1. Lộ trình học các chứng chỉ Kubernetes](images/01-exam-details-and-resources/fig-01.png)

*Hình 1-1. Lộ trình học các chứng chỉ Kubernetes*

Đối tượng của các chứng chỉ cấp độ associate là những người mới bắt đầu với cloud và Kubernetes. Các bài thi cấp độ associate sử dụng hình thức trắc nghiệm. Bạn sẽ không phải tương tác với một Kubernetes cluster trong môi trường tương tác.

Các chứng chỉ cấp độ practitioner dành cho developer và quản trị viên đã có kinh nghiệm với Kubernetes. Các bài thi thuộc nhóm này yêu cầu bạn giải quyết vấn đề trực tiếp (hands-on) trên nhiều môi trường Kubernetes. Bạn sẽ thấy CKAD hướng đến các application developer và không yêu cầu bất kỳ chứng chỉ nào khác làm điều kiện tiên quyết.

Hãy cùng điểm qua từng chứng chỉ để xem CKAD có phải là lựa chọn phù hợp với bạn hay không.

### Kubernetes and Cloud Native Associate (KCNA)

KCNA là chương trình chứng chỉ ở mức nhập môn dành cho bất kỳ ai quan tâm đến phát triển ứng dụng cloud-native, các môi trường runtime và công cụ. Mặc dù bài thi có đề cập đến Kubernetes, nó không yêu cầu bạn phải tương tác trực tiếp với một cluster. Bài thi gồm các câu hỏi trắc nghiệm và phù hợp với những thí sinh quan tâm đến chủ đề này với cái nhìn bao quát về hệ sinh thái.

### Kubernetes and Cloud Native Security Associate (KCSA)

Chứng chỉ này tập trung vào kiến thức cơ bản về các khái niệm bảo mật và cách áp dụng chúng trong một Kubernetes cluster. Độ rộng, độ sâu và hình thức của chương trình này tương đương với KCNA.

### Certified Kubernetes Application Developer (CKAD)

Kỳ thi CKAD tập trung vào việc kiểm tra khả năng của bạn trong việc build, cấu hình và deploy một ứng dụng dựa trên microservices lên Kubernetes. Bạn không cần phải thực sự hiện thực một ứng dụng; tuy nhiên, kỳ thi phù hợp với các developer đã quen thuộc với những chủ đề như kiến trúc ứng dụng, runtime và ngôn ngữ lập trình.

### Certified Kubernetes Administrator (CKA)

Đối tượng của kỳ thi CKA là những người làm DevOps, quản trị viên hệ thống và site reliability engineer. Kỳ thi này kiểm tra khả năng đảm nhận vai trò quản trị viên Kubernetes của bạn, bao gồm các tác vụ như quản lý cluster, mạng, lưu trữ và bảo mật ở mức cơ bản, với trọng tâm là các tình huống troubleshooting.

### Certified Kubernetes Security Specialist (CKS)

Kỳ thi CKS mở rộng các chủ đề được kiểm tra trong kỳ thi CKA. Bạn phải đậu CKA trước khi có thể đăng ký thi CKS. Với chứng chỉ này, bạn được kỳ vọng có kiến thức sâu hơn về bảo mật Kubernetes. Chương trình thi bao gồm các chủ đề như áp dụng best practice để build ứng dụng được container hóa và đảm bảo một môi trường runtime Kubernetes an toàn.

## Mục tiêu của kỳ thi

Cuốn sách này tập trung vào việc giúp bạn sẵn sàng cho kỳ thi CKAD. Tôi sẽ trình bày đôi chút bối cảnh về lý do Kubernetes quan trọng đối với application developer trước khi phân tích các chủ đề quan trọng cho kỳ thi.

Ngày càng nhiều application developer tham gia vào các dự án chuyển đổi từ mô hình kiến trúc nguyên khối (monolithic) sang các microservice nhỏ gọn, gắn kết và được container hóa. Cả hai cách tiếp cận đều có ưu và nhược điểm, nhưng Kubernetes đã trở thành nền tảng runtime trên thực tế (de facto) để deploy và vận hành ứng dụng mà không cần lo lắng về hạ tầng vật lý bên dưới.

Việc deploy và giám sát ứng dụng trên các môi trường runtime đích không còn là trách nhiệm riêng của quản trị viên hay release manager nữa. Application developer cần theo sát ứng dụng của mình từ giai đoạn phát triển đến vận hành. Một số tổ chức như Netflix sống và thở cùng văn hóa này, nên bạn, với vai trò application developer, hoàn toàn chịu trách nhiệm đưa ra các quyết định thiết kế cũng như khắc phục sự cố trên production. Việc hiểu rõ các khả năng của Kubernetes, cách áp dụng đúng các khái niệm liên quan và cách tương tác với nền tảng này trở nên quan trọng hơn bao giờ hết.

Kỳ thi được thiết kế riêng cho các application developer cần thiết kế, build, cấu hình và quản lý các ứng dụng cloud native trên Kubernetes.

> **Phiên bản Kubernetes được sử dụng trong kỳ thi**
>
> Tại thời điểm viết sách, kỳ thi dựa trên Kubernetes 1.28. Toàn bộ nội dung trong cuốn sách này tuân theo các tính năng, API và hỗ trợ command-line của phiên bản đó. Có khả năng các phiên bản tương lai sẽ phá vỡ tính tương thích ngược. Trong khi chuẩn bị cho chứng chỉ, hãy xem release notes của Kubernetes và thực hành với phiên bản Kubernetes được dùng trong kỳ thi để tránh những bất ngờ khó chịu. Môi trường thi sẽ được cập nhật theo phiên bản minor mới nhất của Kubernetes trong khoảng bốn đến tám tuần kể từ ngày Kubernetes phát hành.

### Chương trình thi

Phần tổng quan sau liệt kê các phần chính, hay còn gọi là các domain, của kỳ thi cùng với trọng số điểm của chúng:

- 20%: Application Design and Build
- 20%: Application Deployment
- 15%: Application Observability and Maintenance
- 25%: Application Environment, Configuration, and Security
- 20%: Services and Networking

Các phần tiếp theo trình bày chi tiết từng domain.

#### Application Design and Build

Domain đầu tiên của chương trình thi bao gồm việc thiết kế và build một ứng dụng được container hóa và vận hành nó trong Kubernetes. Bạn cần nắm vững các khái niệm cơ bản về container và cách định nghĩa một container bên trong một Pod. Ngoài ra, domain này còn bao gồm các trường hợp sử dụng và khái niệm Kubernetes nâng cao hơn: việc sử dụng storage trong Pod, nhu cầu định nghĩa nhiều container bên trong một Pod, và cách định nghĩa và thực thi các workload dạng batch và định kỳ.

#### Application Deployment

Domain này chủ yếu tập trung vào primitive Deployment của Kubernetes. Một Deployment giúp scale các Pod có cùng định nghĩa, gọi là replica, và quản lý cấu hình trên tất cả các replica mà nó kiểm soát. Bạn cần hiểu cách quản lý deployment, bao gồm các chiến lược hữu ích để rollout phiên bản mới của ứng dụng tới các replica một cách có kiểm soát. Cuối cùng, bạn cần quen thuộc với Helm, một công cụ mã nguồn mở để quản lý tập hợp các manifest cần thiết cho việc deploy và cấu hình một stack ứng dụng.

#### Application Observability and Maintenance

Deploy một ứng dụng lên Kubernetes chỉ là bước đầu tiên. Bạn cần có khả năng giám sát, kiểm tra và có thể là debug các object Kubernetes. Probe là một khái niệm quan trọng thuộc domain này: chúng định nghĩa các health check cho ứng dụng chạy trong Pod. Hơn nữa, bạn cần tự tin trong việc xác định các sự cố runtime của workload và cách khắc phục chúng.

#### Application Environment, Configuration, and Security

Kubernetes cung cấp các tính năng bảo mật và quản lý tài nguyên có thể cấu hình cho một Pod. Điều này bao gồm security context và các yêu cầu/ràng buộc về tài nguyên được đề cập trong domain này. Hơn nữa, bạn cần chứng minh được khả năng sử dụng ConfigMap và Secret để đưa dữ liệu cấu hình vào Pod nhằm điều khiển hành vi runtime của nó. Domain này cũng đề cập đến các khái niệm và chức năng cơ bản của role-based access control (RBAC) và CustomResourceDefinition (CRD).

#### Services and Networking

Domain cuối cùng của chương trình thi liên quan đến việc cung cấp truy cập mạng tới ứng dụng của bạn từ bên trong và bên ngoài cluster. Để làm được điều đó, bạn cần thể hiện kiến thức về Service và Ingress. Cuối cùng, bạn cần hiểu sơ lược về network policy, về cơ bản là các quy tắc từ chối hoặc cho phép giao tiếp giữa các Pod với nhau.

## Các primitive Kubernetes liên quan

Một số mục tiêu của kỳ thi có thể được đáp ứng bằng việc hiểu các primitive cốt lõi liên quan của Kubernetes. Hãy lưu ý rằng kỳ thi kết hợp nhiều khái niệm trong cùng một bài. Hãy tham khảo Hình 1-2 như một hướng dẫn về các resource Kubernetes áp dụng và mối quan hệ giữa chúng.

![Hình 1-2. Các primitive Kubernetes liên quan đến kỳ thi](images/01-exam-details-and-resources/fig-02.png)

*Hình 1-2. Các primitive Kubernetes liên quan đến kỳ thi*

## Tài liệu

Trong kỳ thi, bạn được phép mở một danh sách các trang web đã được xác định rõ để tham khảo. Bạn có thể thoải mái duyệt các trang đó và copy-paste code vào terminal của bài thi.

Tài liệu chính thức của Kubernetes bao gồm reference manual, trang GitHub và blog. Ngoài ra, bạn cũng có thể duyệt tài liệu của Helm.

- Reference manual: https://kubernetes.io/docs
- Blog: https://kubernetes.io/blog
- Helm: https://helm.sh/docs

Có sẵn các trang tài liệu Kubernetes trong tay là cực kỳ giá trị, nhưng hãy chắc chắn rằng bạn biết tìm thông tin liên quan ở đâu trong các trang đó. Để chuẩn bị cho bài thi, hãy đọc tất cả các trang tài liệu từ đầu đến cuối ít nhất một lần. Đừng quên chức năng tìm kiếm của các trang tài liệu chính thức. Để tham khảo, Phụ lục B ánh xạ các mục tiêu của kỳ thi tới các chương của sách đề cập đến chủ đề đó và các trang tài liệu Kubernetes liên quan.

> **Sử dụng tài liệu một cách hiệu quả**
>
> Dùng một từ khóa tìm kiếm có thể sẽ đưa bạn đến đúng trang tài liệu nhanh hơn so với việc duyệt qua các mục menu. Copy và paste các đoạn code từ tài liệu vào console của môi trường thi hoạt động khá tốt. Bạn có thể phải điều chỉnh thủ công thụt lề YAML vì định dạng đúng có thể bị mất trong quá trình này.

## Môi trường thi và các mẹo

Để tham gia kỳ thi, bạn phải mua một voucher đăng ký, có thể mua trên trang web đào tạo và chứng chỉ của CNCF. Thỉnh thoảng, CNCF có giảm giá cho voucher (ví dụ, vào khoảng dịp lễ Tạ ơn ở Mỹ). Các chương trình giảm giá đó thường được thông báo trên trang LinkedIn của Linux Foundation và tài khoản Twitter @LF_Training.

Sau khi mua voucher, bạn có thể đặt lịch thi với PSI, công ty tổ chức thi trực tuyến. Không có hình thức thi trực tiếp tại trung tâm khảo thí. Vào ngày thi đã đặt lịch, bạn sẽ được yêu cầu đăng nhập vào nền tảng thi bằng một URL được gửi qua email. Bạn sẽ được yêu cầu bật âm thanh và video trên máy tính để ngăn chặn gian lận. Một giám thị (proctor) sẽ giám sát hành động của bạn qua âm thanh/video và sẽ chấm dứt phiên thi nếu họ cho rằng bạn không tuân thủ các quy định.

> **Số lần thi**
>
> Voucher bạn mua cho phép hai lần thi để đậu kỳ thi. Tôi khuyên bạn nên chuẩn bị khá kỹ trước khi thi lần đầu. Điều đó sẽ cho bạn cơ hội đậu hợp lý và mang lại ấn tượng tốt về môi trường thi cũng như độ phức tạp của các câu hỏi. Đừng lo lắng nếu bạn không đậu ở lần thi đầu tiên. Bạn vẫn còn một lượt miễn phí nữa.

CKAD có giới hạn thời gian là hai giờ. Trong khoảng thời gian đó, bạn cần giải quyết các bài toán thực hành trên một Kubernetes cluster thật, đã được định nghĩa sẵn. Mỗi câu hỏi sẽ nêu rõ cluster mà bạn cần làm việc. Cách tiếp cận thực hành này để đánh giá kỹ năng của thí sinh vượt trội hơn so với các bài thi trắc nghiệm, vì bạn có thể chuyển kiến thức trực tiếp vào các tác vụ thực hiện trong công việc.

Tôi đặc biệt khuyên bạn đọc phần FAQ của kỳ thi. Bạn sẽ tìm thấy câu trả lời cho hầu hết những câu hỏi cấp bách của mình ở đó, bao gồm yêu cầu hệ thống cho máy tính của bạn, cách chấm điểm, gia hạn chứng chỉ và các yêu cầu thi lại.

## Kỹ năng của thí sinh

Chứng chỉ này giả định rằng bạn có hiểu biết cơ bản về Kubernetes. Bạn nên quen thuộc với cơ chế bên trong của Kubernetes, các khái niệm cốt lõi và công cụ command-line `kubectl`. CNCF cung cấp khóa học miễn phí "Introduction to Kubernetes" cho những người mới bắt đầu với Kubernetes.

Nền tảng của bạn có lẽ thiên về phía application developer, dù việc bạn quen với ngôn ngữ lập trình nào thực ra không quá quan trọng. Dưới đây là tổng quan ngắn gọn về những kiến thức nền bạn cần để tăng khả năng đậu kỳ thi:

**Kiến trúc và khái niệm của Kubernetes**

Kỳ thi sẽ không yêu cầu bạn cài đặt một Kubernetes cluster từ đầu. Hãy tìm hiểu những điều cơ bản về Kubernetes và các thành phần kiến trúc của nó. Tham khảo Chương 2 để nắm nhanh kiến trúc và các khái niệm của Kubernetes.

**Công cụ CLI kubectl**

Công cụ command-line `kubectl` là công cụ trung tâm mà bạn sẽ sử dụng trong suốt kỳ thi để tương tác với Kubernetes cluster. Ngay cả khi bạn chỉ có ít thời gian để chuẩn bị cho kỳ thi, việc thực hành cách vận hành `kubectl`, cũng như các command và option liên quan của nó, là điều thiết yếu. Bạn sẽ không có quyền truy cập vào giao diện web dashboard trong kỳ thi. Chương 3 cung cấp bản tóm tắt ngắn về những cách quan trọng nhất để tương tác với một Kubernetes cluster.

**Kiến thức thực hành về một container runtime engine**

Kubernetes sử dụng một container runtime engine để quản lý image. Một container runtime engine được sử dụng rộng rãi là Docker Engine. Tối thiểu, bạn cần hiểu về container file, container image, container và các lệnh CLI liên quan. Chương 4 giải thích tất cả những gì bạn cần biết về container cho kỳ thi.

**Các công cụ liên quan khác**

Các object Kubernetes được biểu diễn bằng YAML hoặc JSON. Nội dung cuốn sách này sẽ dùng các ví dụ bằng YAML, vì nó được sử dụng phổ biến hơn JSON trong thế giới Kubernetes. Bạn sẽ phải chỉnh sửa YAML trong kỳ thi để tạo một object mới theo cách declarative hoặc khi sửa đổi cấu hình của một live object. Hãy đảm bảo bạn nắm vững cú pháp YAML cơ bản, các kiểu dữ liệu và thụt lề tuân theo đặc tả. Bạn có thể hỏi: chỉnh sửa các định nghĩa YAML bằng cách nào? Tất nhiên là từ terminal. Môi trường terminal của bài thi có cài sẵn các công cụ `vi` và `vim`. Hãy luyện tập các phím tắt cho những thao tác thông dụng (đặc biệt là cách thoát khỏi trình soạn thảo). Công cụ cuối cùng tôi muốn nhắc đến là GNU Bash. Bạn bắt buộc phải hiểu cú pháp và các toán tử cơ bản của ngôn ngữ scripting này. Hoàn toàn có khả năng bạn sẽ phải đọc, sửa đổi, hoặc thậm chí mở rộng một lệnh Bash nhiều dòng chạy trong một container.

## Quản lý thời gian

Thí sinh có hai giờ để hoàn thành bài thi, và cần trả lời đúng 66% số câu hỏi để đậu. Nhiều câu hỏi bao gồm nhiều bước. Mặc dù Linux Foundation không công bố chi tiết cách chấm điểm, tôi cho rằng các câu trả lời đúng một phần sẽ được tính một phần điểm.

Khi làm bài thi, bạn sẽ nhận thấy giới hạn thời gian đặt ra khiến bạn chịu rất nhiều áp lực. Đó là chủ ý. Linux Foundation kỳ vọng những người làm Kubernetes có khả năng áp dụng kiến thức của mình vào các tình huống thực tế bằng cách tìm ra giải pháp cho vấn đề một cách kịp thời.

Bài thi sẽ đưa ra cho bạn nhiều loại bài toán khác nhau. Một số ngắn và dễ giải; số khác đòi hỏi nhiều ngữ cảnh hơn và tốn nhiều thời gian hơn. Cá nhân tôi đã cố gắng giải quyết các bài dễ trước để ghi được càng nhiều điểm càng tốt mà không bị mắc kẹt ở những câu khó hơn. Tôi đánh dấu những câu hỏi không thể giải ngay vào chức năng notepad được tích hợp trong môi trường thi. Trong lượt thứ hai, hãy quay lại các câu hỏi đã bỏ qua và cố gắng giải chúng. Lý tưởng nhất là bạn sẽ có thể làm hết tất cả các bài trong thời gian cho phép.

## Mẹo và thủ thuật với command line

Vì command line là giao diện duy nhất của bạn với Kubernetes cluster, điều thiết yếu là bạn phải cực kỳ quen thuộc với công cụ `kubectl` và các option có sẵn của nó. Phần này cung cấp các mẹo và thủ thuật giúp việc sử dụng chúng hiệu quả và năng suất hơn.

### Thiết lập context và namespace

Môi trường thi có sẵn nhiều Kubernetes cluster đã được thiết lập cho bạn. Hãy xem phần hướng dẫn để nắm tổng quan kỹ thuật ở mức cao về các cluster đó. Mỗi bài tập trong kỳ thi cần được giải trên một cluster được chỉ định, như nêu trong mô tả của bài. Hơn nữa, phần hướng dẫn sẽ yêu cầu bạn làm việc trong một namespace khác với `default`. Hãy đảm bảo thiết lập context và namespace như là việc đầu tiên trước khi làm một câu hỏi. Lệnh sau thiết lập context và namespace như một thao tác một lần:

```bash
$ kubectl config set-context <context-of-question> \
  --namespace=<namespace-of-question>
$ kubectl config use-context <context-of-question>
```

Bạn có thể tìm thấy phần thảo luận chi tiết hơn về khái niệm context và các lệnh `kubectl` tương ứng trong mục "Authentication with kubectl".

### Sử dụng alias cho kubectl

Trong suốt kỳ thi, bạn sẽ phải thực thi lệnh `kubectl` hàng chục, thậm chí hàng trăm lần. Có thể bạn gõ phím cực nhanh; tuy nhiên, chẳng có lý do gì để gõ đầy đủ tên file thực thi hết lần này đến lần khác. Môi trường thi đã thiết lập sẵn alias `k` cho lệnh `kubectl`.

Để chuẩn bị cho kỳ thi, bạn có thể thiết lập hành vi tương tự trên máy của mình. Lệnh `alias` sau ánh xạ chữ `k` tới lệnh `kubectl` đầy đủ:

```bash
$ alias k=kubectl
$ k version
```

### Sử dụng auto-completion cho lệnh kubectl

Ghi nhớ các lệnh `kubectl` và các option command-line đòi hỏi rất nhiều thực hành. Môi trường thi có bật sẵn auto-completion theo mặc định. Bạn có thể tìm hướng dẫn thiết lập auto-completion cho shell trên máy của mình trong tài liệu Kubernetes.

### Thuộc lòng tên viết tắt của resource

Nhiều lệnh `kubectl` có thể khá dài. Ví dụ, lệnh để quản lý persistent volume claim là `persistentvolumeclaims`. Gõ đầy đủ lệnh có thể dễ sai và tốn thời gian. May mắn là một số lệnh dài hơn có dạng viết tắt. Lệnh `api-resources` liệt kê tất cả các lệnh có sẵn cùng với tên viết tắt của chúng:

```bash
$ kubectl api-resources
NAME                           SHORTNAMES      APIGROUP      NAMESPACED      KIND
...
persistentvolumeclaims         pvc                           true            PersistentVolume
...
```

Sử dụng `pvc` thay vì `persistentvolumeclaims` giúp việc thực thi lệnh ngắn gọn và rõ ràng hơn, như minh họa dưới đây:

```bash
$ kubectl describe pvc my-claim
```

## Thực hành và các bài thi thử

Thực hành trực tiếp là cực kỳ quan trọng khi nói đến việc vượt qua kỳ thi. Để làm điều đó, bạn sẽ cần một môi trường Kubernetes cluster hoạt động được. Các lựa chọn sau đây nổi bật:

- Tôi thấy hữu ích khi chạy một hoặc nhiều máy ảo bằng Vagrant và VirtualBox. Các công cụ đó giúp tạo một môi trường Kubernetes cô lập, dễ khởi tạo và hủy bỏ theo nhu cầu.
- Việc cài đặt một Kubernetes cluster đơn giản trên máy developer của bạn tương đối dễ dàng. Tài liệu Kubernetes cung cấp nhiều lựa chọn cài đặt khác nhau, tùy thuộc vào hệ điều hành của bạn. Minikube hữu ích khi bạn muốn thử nghiệm các tính năng nâng cao hơn như Ingress hay storage class, vì nó cung cấp các chức năng cần thiết dưới dạng add-on có thể cài đặt chỉ bằng một lệnh. Ngoài ra, bạn cũng có thể thử kind, một công cụ khác để chạy Kubernetes cluster cục bộ.
- Nếu bạn là người đăng ký O'Reilly Learning Platform, bạn có quyền truy cập không giới hạn vào các kịch bản chạy môi trường sandbox Kubernetes. Ngoài ra, bạn có thể kiểm tra kiến thức của mình với bài thi thử CKAD dưới dạng các lab tương tác.

Bạn cũng có thể muốn thử một trong các tài nguyên học tập và thực hành thương mại sau:

- Killer Shell là một trình mô phỏng với các bài tập mẫu cho tất cả các chứng chỉ Kubernetes. Nếu bạn mua voucher cho kỳ thi, bạn sẽ được hai phiên miễn phí.
- Các nhà cung cấp đào tạo trực tuyến khác có các khóa học video cho kỳ thi, một số trong đó có tích hợp môi trường thực hành Kubernetes. Tôi muốn nhắc đến KodeKloud và A Cloud Guru. Bạn sẽ cần mua gói đăng ký để truy cập nội dung của từng khóa học riêng biệt.

## Tóm tắt

Kỳ thi là một bài kiểm tra hoàn toàn thực hành, yêu cầu bạn giải quyết các bài toán trên nhiều Kubernetes cluster. Bạn được kỳ vọng hiểu, sử dụng và cấu hình các primitive Kubernetes liên quan đến application developer. Chương trình thi chia nhỏ các lĩnh vực trọng tâm đó và đặt trọng số khác nhau cho các chủ đề, quyết định mức đóng góp của chúng vào tổng điểm. Mặc dù các lĩnh vực trọng tâm được nhóm lại một cách có ý nghĩa, chương trình thi không nhất thiết đi theo một lộ trình học tự nhiên, vì vậy sẽ hữu ích nếu bạn tham chiếu chéo các chương trong sách khi chuẩn bị cho kỳ thi.

Trong chương này, chúng ta đã thảo luận về môi trường thi và cách làm việc với nó. Chìa khóa để chinh phục kỳ thi là thực hành `kubectl` thật nhiều để giải quyết các tình huống thực tế. Hai chương tiếp theo trong Phần I sẽ giúp bạn khởi đầu nhanh với Kubernetes.

Tất cả các chương thảo luận chi tiết về các domain đều cho bạn cơ hội thực hành trực tiếp. Bạn sẽ tìm thấy các bài tập mẫu ở cuối mỗi chương.
