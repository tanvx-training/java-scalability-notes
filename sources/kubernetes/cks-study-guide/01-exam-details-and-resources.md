# Chương 1. Thông tin về kỳ thi và tài nguyên học tập

Chương mở đầu này giải đáp những câu hỏi cấp thiết nhất mà thí sinh thường đặt ra khi chuẩn bị cho kỳ thi Certified Kubernetes Security Specialist (CKS). Chúng ta sẽ bàn về đối tượng mà chứng chỉ hướng tới, chương trình thi (curriculum) và môi trường thi, cũng như các mẹo hay và tài nguyên học tập bổ sung. Nếu bạn đã quen thuộc với chương trình chứng chỉ, bạn có thể chuyển thẳng đến bất kỳ chương nào trình bày các khái niệm kỹ thuật.

## Lộ trình học chứng chỉ Kubernetes

CNCF cung cấp bốn chứng chỉ Kubernetes khác nhau. Hình 1-1 phân loại từng chứng chỉ theo đối tượng mục tiêu. Bạn sẽ thấy CKS là chứng chỉ nâng cao nhất mà bạn có thể đạt được. Đây là chứng chỉ duy nhất yêu cầu phải đỗ một chứng chỉ khác trước; tất cả các chứng chỉ còn lại đều là chương trình độc lập.

![Hình 1-1. Lộ trình học các chứng chỉ Kubernetes](images/01-exam-details-and-resources/fig-01.png)

*Hình 1-1. Lộ trình học các chứng chỉ Kubernetes*

Chúng ta hãy xem qua thật ngắn gọn chi tiết của từng chứng chỉ để biết liệu CKS có phù hợp với bạn hay không.

### Kubernetes and Cloud Native Associate (KCNA)

KCNA là chương trình chứng chỉ nhập môn dành cho bất kỳ ai quan tâm đến phát triển ứng dụng cloud-native, môi trường runtime và công cụ. Mặc dù kỳ thi có đề cập đến Kubernetes, nó *không* yêu cầu bạn thực sự giải quyết vấn đề theo cách thực hành. Kỳ thi này phù hợp với những thí sinh quan tâm đến chủ đề này và muốn tiếp xúc rộng với hệ sinh thái.

### Kubernetes and Cloud Native Security Associate (KCSA)

Chứng chỉ này tập trung vào kiến thức cơ bản về các khái niệm bảo mật và cách áp dụng chúng trong một Kubernetes cluster. Độ rộng và độ sâu của chương trình tương đương với KCNA, vì nó không yêu cầu giải quyết vấn đề bằng thực hành.

### Certified Kubernetes Application Developer (CKAD)

Kỳ thi CKAD tập trung kiểm tra khả năng của bạn trong việc build, cấu hình và triển khai một ứng dụng dựa trên microservices lên Kubernetes. Bạn không được yêu cầu phải thực sự lập trình một ứng dụng; tuy nhiên, kỳ thi phù hợp với các developer đã quen thuộc với những chủ đề như kiến trúc ứng dụng, runtime và ngôn ngữ lập trình.

### Certified Kubernetes Administrator (CKA)

Đối tượng mục tiêu của kỳ thi CKA là những người làm DevOps, quản trị viên hệ thống và kỹ sư độ tin cậy (site reliability engineer). Kỳ thi này kiểm tra khả năng của bạn trong vai trò quản trị viên Kubernetes, bao gồm các tác vụ như quản lý cluster, mạng, lưu trữ và bảo mật ở mức cơ bản, với trọng tâm lớn vào các kịch bản troubleshooting.

### Certified Kubernetes Security Specialist (CKS)

Kỳ thi CKS mở rộng các chủ đề được kiểm tra trong kỳ thi CKA. Đỗ CKA là điều kiện tiên quyết trước khi bạn có thể đăng ký kỳ thi CKS. Với chứng chỉ này, bạn được kỳ vọng có hiểu biết sâu hơn về các khía cạnh bảo mật của Kubernetes. Chương trình thi bao gồm các chủ đề như áp dụng best practice để build các ứng dụng container hóa và bảo đảm một môi trường runtime Kubernetes an toàn.

## Mục tiêu của kỳ thi

Các lỗ hổng trong phần mềm và hạ tầng CNTT, nếu bị khai thác, có thể gây ra mối đe dọa lớn đối với các tổ chức. Cloud Native Computing Foundation (CNCF) đã phát triển chứng chỉ Certified Kubernetes Security Specialist (CKS) để xác nhận năng lực của quản trị viên Kubernetes trong việc bảo vệ một Kubernetes cluster và phần mềm cloud native vận hành trên đó. Trong khuôn khổ kỳ thi CKS, bạn được yêu cầu hiểu các tính năng bảo mật cốt lõi của Kubernetes, cũng như các công cụ bên thứ ba và những thực hành đã được khẳng định để bảo mật ứng dụng và hạ tầng.

> **Phiên bản Kubernetes dùng trong kỳ thi**
>
> Tại thời điểm viết sách, kỳ thi dựa trên Kubernetes 1.26. Toàn bộ nội dung trong sách này sẽ tuân theo các tính năng, API và khả năng hỗ trợ dòng lệnh của đúng phiên bản đó. Hoàn toàn có khả năng các phiên bản trong tương lai sẽ phá vỡ tính tương thích ngược. Trong khi chuẩn bị cho chứng chỉ, hãy xem lại release notes của Kubernetes và luyện tập với đúng phiên bản Kubernetes được dùng trong kỳ thi để tránh những bất ngờ khó chịu.

Trong cuốn sách này, tôi sẽ giải thích từng mối đe dọa bảo mật bằng cách đưa ra một trường hợp sử dụng cụ thể. Chúng ta sẽ bắt đầu bằng việc nói về một kịch bản cho phép kẻ tấn công giành được quyền truy cập vào cluster, tiêm mã độc, hoặc dùng một lỗ hổng để đột nhập vào hệ thống. Sau đó, chúng ta sẽ đề cập đến các khái niệm, thực hành và/hoặc công cụ giúp ngăn chặn tình huống đó. Với cách tiếp cận này, bạn sẽ có thể đánh giá mức độ nghiêm trọng của một rủi ro bảo mật và sự cần thiết của việc triển khai các biện pháp bảo mật.

## Chương trình thi (Curriculum)

Phần tổng quan sau liệt kê các phần lớn, còn gọi là domain, của kỳ thi CKS cùng trọng số điểm của chúng:

- 10%: Cluster Setup
- 15%: Cluster Hardening
- 15%: System Hardening
- 20%: Minimize Microservice Vulnerabilities
- 20%: Supply Chain Security
- 20%: Monitoring, Logging, and Runtime Security

> **Cách cuốn sách được tổ chức**
>
> Dàn ý của cuốn sách bám sát tuyệt đối chương trình thi CKS. Mặc dù có thể có một cấu trúc tổ chức tự nhiên và mang tính sư phạm hơn để học Kubernetes nói chung, dàn ý theo chương trình thi sẽ giúp thí sinh chuẩn bị cho kỳ thi bằng cách tập trung vào các chủ đề cụ thể. Do đó, tùy theo trình độ kiến thức hiện có, bạn sẽ thấy mình phải tham chiếu chéo sang các chương khác của sách.

Chúng ta hãy phân tích chi tiết từng domain trong các phần tiếp theo.

### Cluster Setup

Phần này đề cập đến các khái niệm Kubernetes đã có trong kỳ thi CKA; tuy nhiên, nó giả định rằng bạn đã hiểu những điều cơ bản và mong đợi bạn có thể đi sâu hơn. Ở đây, bạn sẽ được kiểm tra về network policy và tác động của chúng đối với việc cấm và cho phép giao tiếp mạng giữa các Pod trong cùng một namespace và giữa nhiều namespace. Trọng tâm chính là hạn chế giao tiếp để giảm thiểu bề mặt tấn công. Ngoài ra, domain "cluster setup" sẽ kiểm tra kiến thức của bạn về việc thiết lập một object Ingress có kết thúc (termination) Transport Layer Security (TLS).

Trọng tâm lớn đặt vào việc xác định và khắc phục các lỗ hổng bảo mật bằng cách kiểm tra cấu hình cluster. Các công cụ bên ngoài như kube-bench có thể giúp tự động hóa quá trình này. Kết quả của việc chạy công cụ trên cluster là bạn sẽ nhận được một danh sách lỗ hổng kèm hành động khắc phục. Việc thay đổi các thiết lập cấu hình của cluster theo các khuyến nghị có thể giúp giảm đáng kể rủi ro bảo mật.

Cuối cùng, việc khóa chặt các endpoint của cluster node, các port và giao diện đồ họa (GUI) có thể khiến kẻ tấn công khó giành quyền kiểm soát cluster hơn. Bạn cần nắm được các thiết lập mặc định của cluster để có thể hạn chế quyền truy cập vào chúng nhiều nhất có thể. Các binary và file thực thi của Kubernetes như `kubectl`, `kubeadm` và kubelet cần được đối chiếu với checksum của chúng để bảo đảm rằng chúng không bị bên thứ ba can thiệp. Bạn cần hiểu cách lấy file checksum cho các binary và cách dùng nó để xác minh tính hợp lệ của file thực thi.

### Cluster Hardening

Hầu hết các tổ chức khởi đầu với một cluster cho phép cả developer lẫn quản trị viên quản lý việc cài đặt, cấu hình Kubernetes và quản lý mọi object. Mặc dù đây là cách tiếp cận thuận tiện cho các team đang làm quen với Kubernetes, nó không phải là một tình trạng an toàn và lành mạnh, vì nó tiềm ẩn nguy cơ mở toang cửa cho kẻ tấn công. Một khi đã giành được quyền truy cập vào cluster, bất kỳ thao tác độc hại nào cũng có thể được thực hiện.

Role-based access control (RBAC) ánh xạ quyền cho user hoặc process. Kỳ thi yêu cầu kiến thức sâu về các API resource liên quan. Domain "cluster hardening" cũng tập trung vào chủ đề giữ cho phiên bản cluster luôn cập nhật để bảo đảm nhận được các bản sửa lỗi mới nhất. Kubernetes phơi bày API server thông qua các endpoint. Bạn nên nắm được các chiến lược để giảm thiểu việc nó bị phơi ra thế giới bên ngoài.

### System Hardening

Domain này xoay quanh việc hiểu cách giảm thiểu quyền truy cập vào hệ thống host và mạng bên ngoài để thu hẹp bề mặt tấn công. Đây là lúc các công cụ cấp hệ điều hành như AppArmor và seccomp phát huy tác dụng. Bạn sẽ cần thể hiện cách sử dụng chúng để đáp ứng yêu cầu. Domain này cũng đề cập đến việc sử dụng AWS IAM role, cụ thể cho các cluster chạy trong môi trường cloud của Amazon.

### Minimize Microservice Vulnerabilities

Security context định nghĩa đặc quyền và kiểm soát truy cập cho container. Các team nền tảng và bảo mật có thể quản trị và bắt buộc các biện pháp bảo mật mong muốn ở cấp độ tổ chức. Kỳ thi yêu cầu bạn hiểu Pod security policies và OPA Gatekeeper cho mục đích đó. Hơn nữa, bạn sẽ được yêu cầu thể hiện việc định nghĩa các Secret thuộc nhiều kiểu khác nhau và sử dụng chúng từ Pod để tiêm thông tin runtime nhạy cảm.

Đôi khi, bạn có thể muốn thử nghiệm với các container image từ một nguồn chưa được xác minh hoặc có khả năng không an toàn. Các sandbox cho container runtime như gVisor và Kata Containers có thể được cấu hình trong Kubernetes để thực thi container image với quyền rất hạn chế. Việc cấu hình và sử dụng một sandbox như vậy là một phần của domain này. Ngoài ra, bạn cần nắm được lợi ích của mã hóa mTLS Pod-to-Pod và cách cấu hình nó.

### Supply Chain Security

Bảo mật container bắt đầu từ base image. Bạn cần nắm được các best practice khi build container image nhằm giảm thiểu rủi ro đưa lỗ hổng bảo mật vào ngay từ đầu. Tối ưu nhất, bạn chỉ nên cho phép pull các container image đáng tin cậy từ một container registry nội bộ của tổ chức, nơi image đã được quét lỗ hổng trước khi có thể sử dụng. Việc chỉ cho phép những registry đó là tối quan trọng và sẽ là một trong những chủ đề quan trọng của domain này. Các công cụ như Trivy có thể giúp thực hiện việc quét lỗ hổng cho image và được liệt kê là một yêu cầu để đỗ kỳ thi.

### Monitoring, Logging, and Runtime Security

Một trong những trọng tâm của domain này là phân tích hành vi (behavior analytics), tức quá trình quan sát các sự kiện bất thường và độc hại. Falco là công cụ chính mà bạn cần làm quen trong phần này. Một container không nên bị thay đổi (mutable) sau khi đã khởi động, để tránh mở thêm backdoor cho kẻ tấn công. Bạn sẽ cần nắm được các best practice và thể hiện khả năng áp dụng chúng vào cấu hình của một container.

Audit logging có thể hữu ích để quan sát các sự kiện của cluster theo thời gian thực hoặc cho mục đích debug. Việc cấu hình audit logging cho một Kubernetes cluster là một phần của kỳ thi.

## Các primitive Kubernetes liên quan

Một số mục tiêu thi có thể được đáp ứng bằng cách hiểu các primitive cốt lõi có liên quan của Kubernetes. Bạn nên dự liệu rằng kỳ thi sẽ kết hợp nhiều khái niệm trong một bài toán. Hãy tham khảo Hình 1-2 như một chỉ dẫn sơ lược về các resource Kubernetes liên quan và mối quan hệ giữa chúng.

![Hình 1-2. Các primitive Kubernetes liên quan đến kỳ thi](images/01-exam-details-and-resources/fig-02.png)

*Hình 1-2. Các primitive Kubernetes liên quan đến kỳ thi*

Ngoài các primitive cốt lõi của Kubernetes, bạn cũng cần nắm được một số Custom Resource Definition (CRD) cụ thể do các dự án mã nguồn mở cung cấp. Ví dụ, Open Policy Agent (OPA) Gatekeeper cung cấp primitive ConstraintTemplate.

## Các công cụ bên ngoài liên quan

Một phần đáng kể của kỳ thi yêu cầu bạn thể hiện sự thành thạo với các công cụ bên ngoài liên quan đến bảo mật. Một số công cụ đã được nêu đích danh trong chương trình thi, nhưng còn có các công cụ khác thuộc cùng nhóm chức năng. Tối thiểu, bạn sẽ phải quen thuộc với các công cụ sau:

- kube-bench
- AppArmor
- seccomp
- gVisor
- Kata Containers
- Trivy
- Falco

## Tài liệu tham khảo

Trong khi thi, bạn được phép mở một danh sách trang web được quy định rõ để tham khảo. Bạn có thể tự do duyệt các trang đó và copy-paste code vào terminal của bài thi. Trang Frequently Asked Questions (FAQ) của CKS nêu rõ danh sách các URL được phép.

Tài liệu chính thức của Kubernetes bao gồm tài liệu tham chiếu, trang GitHub và blog:

- Tài liệu tham chiếu: https://kubernetes.io/docs
- GitHub: https://github.com/kubernetes
- Blog: https://kubernetes.io/blog

Đối với các công cụ bên ngoài, bạn được phép mở và duyệt các URL sau:

- Trivy: https://github.com/aquasecurity/trivy
- Falco: https://falco.org/docs
- AppArmor: https://gitlab.com/apparmor/apparmor/-/wikis/Documentation

## Kỹ năng của thí sinh

Chứng chỉ CKS giả định rằng bạn đã có hiểu biết về Kubernetes ở trình độ quản trị viên. CNCF yêu cầu bạn phải có chứng chỉ CKA làm điều kiện tiên quyết. Nếu không có chứng chỉ đó, bạn sẽ không thể đăng ký kỳ thi CKS. Nếu bạn chưa đỗ kỳ thi CKA hoặc muốn ôn lại các chủ đề, tôi khuyên bạn nên xem cuốn sách *Certified Kubernetes Administrator (CKA) Study Guide* của tôi.

Trong phần còn lại của cuốn sách, tôi sẽ đơn giản giả định rằng bạn đã có kiến thức cần thiết cho CKA. Vì vậy, tôi sẽ không lặp lại những điều cơ bản về các chủ đề trùng lặp nữa. Để tiện lợi, tôi sẽ chỉ cho bạn thông tin liên quan trong sách CKA khi cần. Hãy xem lại các phần về môi trường thi và quản lý thời gian trong sách CKA. Chúng cũng áp dụng y nguyên cho kỳ thi CKS.

## Thực hành và đề thi thử

Thực hành tay là cực kỳ quan trọng để đỗ kỳ thi. Để làm được điều đó, bạn sẽ cần một môi trường Kubernetes cluster hoạt động được. Các lựa chọn sau đây nổi bật:

- Tôi thấy việc chạy một hoặc nhiều máy ảo bằng Vagrant và VirtualBox rất hữu ích. Những công cụ này giúp tạo ra một môi trường Kubernetes cô lập, dễ khởi tạo và hủy bỏ theo nhu cầu. Một số bài tập thực hành trong sách này lấy cấu hình đó làm điểm xuất phát.
- Việc cài đặt một Kubernetes cluster đơn giản trên máy phát triển của bạn tương đối dễ dàng. Tài liệu Kubernetes cung cấp nhiều tùy chọn cài đặt, tùy theo hệ điều hành của bạn. Minikube hữu ích khi cần thử nghiệm các tính năng nâng cao hơn như Ingress hoặc storage class, vì nó cung cấp chức năng cần thiết dưới dạng các add-on có thể cài đặt chỉ bằng một lệnh.
- Nếu bạn là người đăng ký nền tảng học tập O'Reilly, bạn được truy cập không giới hạn vào các lab chạy môi trường Kubernetes. Ngoài ra, bạn có thể kiểm tra kiến thức của mình với bài thi thử CKS dưới dạng các lab tương tác.

Bạn cũng có thể muốn thử một trong các tài nguyên học tập và thực hành thương mại sau:

- Cuốn sách *Certified Kubernetes Administrator (CKA) Study Guide* bao quát chương trình thi của chứng chỉ CKA. Hãy xem lại tài liệu của sách để ôn lại nền tảng.
- Killer Shell là một trình mô phỏng với các bài tập mẫu cho tất cả chứng chỉ Kubernetes.
- Bài thi thử CKS của Study4exam cung cấp một môi trường kiểm tra thương mại trên web để đánh giá trình độ kiến thức của bạn.

## Tóm tắt

Kỳ thi CKS kiểm tra kiến thức thực hành của bạn về các khía cạnh liên quan đến bảo mật trong Kubernetes. Bạn được yêu cầu hiểu các primitive và khái niệm cốt lõi của Kubernetes có thể đáp ứng các yêu cầu bảo mật, chẳng hạn như RBAC, network policy và Ingress. Kỳ thi cũng liên quan đến các công cụ bảo mật hữu ích của bên thứ ba. Bạn cần thể hiện cách sử dụng các công cụ đó một cách hiệu quả. Đỗ kỳ thi CKA là bắt buộc đối với CKS. Hãy bảo đảm bạn đỗ CKA trước nếu chưa làm điều đó.

Các chương tiếp theo được sắp xếp khớp với chương trình thi để bạn có thể ánh xạ nội dung với các mục tiêu học tập. Ở cuối mỗi chương, bạn sẽ tìm thấy các bài tập mẫu để luyện tập kiến thức. Phần thảo luận về mỗi domain kết thúc bằng một bản tóm tắt ngắn về những khía cạnh quan trọng nhất cần học.
