# Chương 2. Tổng quan nhanh về Kubernetes

Nếu bạn mới làm quen với lĩnh vực này, sẽ rất hữu ích khi nắm nhanh Kubernetes là gì và nó hoạt động như thế nào. Có rất nhiều tutorial và khóa học nhập môn (101) trên web, nhưng tôi muốn tóm tắt những thông tin nền tảng và khái niệm quan trọng nhất trong chương này. Xuyên suốt cuốn sách, chúng ta sẽ tham chiếu đến các thành phần của cluster node, vì vậy bạn cứ thoải mái quay lại phần thông tin này bất cứ lúc nào.

## Kubernetes là gì?

Để hiểu Kubernetes là gì, trước tiên hãy định nghĩa microservice và container.

Kiến trúc microservice đòi hỏi việc phát triển và thực thi các phần của stack ứng dụng dưới dạng các service riêng lẻ, và các service đó phải giao tiếp với nhau. Nếu bạn quyết định vận hành các service đó trong container, bạn sẽ cần quản lý rất nhiều container, đồng thời phải tính đến các mối quan tâm xuyên suốt (cross-cutting concern) như khả năng mở rộng, bảo mật, lưu trữ lâu dài (persistence) và cân bằng tải (load balancing).

Các công cụ như buildkit và Podman đóng gói các software artifact thành một container image. Các container runtime engine như Docker Engine và containerd sử dụng image đó để chạy một container. Cách này hoạt động rất tốt trên máy developer cho mục đích kiểm thử hoặc cho các lần thực thi đột xuất, ví dụ như một phần của pipeline Continuous Integration. Để biết thêm thông tin về container, hãy tham khảo Chương 4.

Kubernetes là một công cụ điều phối container (container orchestration) giúp vận hành hàng trăm, thậm chí hàng nghìn container trên máy vật lý, máy ảo hoặc trên cloud. Kubernetes cũng có thể đáp ứng các mối quan tâm xuyên suốt đã nêu ở trên. Container runtime engine tích hợp với Kubernetes. Bất cứ khi nào việc tạo container được kích hoạt, Kubernetes sẽ ủy thác các khía cạnh về vòng đời (life cycle) cho container runtime engine.

Primitive thiết yếu nhất trong Kubernetes là Pod. Pod có thể chạy một hoặc nhiều container, đồng thời bổ sung các mối quan tâm xuyên suốt như yêu cầu bảo mật và kỳ vọng về mức tiêu thụ tài nguyên. Hãy xem Chương 5 để tìm hiểu về các khía cạnh đó.

## Các tính năng

Phần trước đã đề cập sơ qua một số tính năng mà Kubernetes cung cấp. Ở đây, chúng ta sẽ đi sâu hơn một chút bằng cách giải thích chi tiết hơn về các tính năng đó:

**Mô hình declarative**

Bạn không phải viết code imperative bằng một ngôn ngữ lập trình để chỉ cho Kubernetes cách vận hành một ứng dụng. Tất cả những gì bạn cần làm với tư cách người dùng cuối là khai báo một trạng thái mong muốn (desired state). Trạng thái mong muốn có thể được định nghĩa bằng một manifest YAML hoặc JSON tuân theo một API schema. Sau đó Kubernetes sẽ duy trì trạng thái đó và khôi phục nó trong trường hợp có sự cố.

**Autoscaling**

Bạn sẽ muốn tăng tài nguyên khi tải của ứng dụng tăng lên, và giảm tài nguyên khi lưu lượng truy cập vào ứng dụng giảm xuống. Điều này có thể thực hiện trong Kubernetes bằng scaling thủ công hoặc tự động. Lựa chọn thực tế và tối ưu nhất là để Kubernetes tự động scale các tài nguyên cần thiết cho một ứng dụng được container hóa.

**Quản lý ứng dụng**

Các thay đổi đối với ứng dụng, ví dụ như tính năng mới và bản sửa lỗi, thường được đóng gói vào một container image với tag mới. Bạn có thể dễ dàng rollout những thay đổi đó tới tất cả các container đang chạy chúng bằng tính năng replication tiện lợi của Kubernetes. Nếu cần, Kubernetes cũng cho phép rollback về một phiên bản ứng dụng trước đó trong trường hợp có lỗi nghiêm trọng (blocking bug) hoặc khi phát hiện lỗ hổng bảo mật.

**Persistent storage**

Container chỉ cung cấp một filesystem tạm thời. Khi container khởi động lại, tất cả dữ liệu được ghi vào filesystem sẽ bị mất. Tùy thuộc vào bản chất của ứng dụng, bạn có thể cần lưu trữ dữ liệu lâu dài hơn, ví dụ như khi ứng dụng của bạn tương tác với một database. Kubernetes cung cấp khả năng mount storage mà các workload của ứng dụng yêu cầu.

**Networking**

Để hỗ trợ kiến trúc microservice, container orchestrator cần cho phép giao tiếp giữa các container với nhau, và từ người dùng cuối đến các container từ bên ngoài cluster. Kubernetes sử dụng load balancing nội bộ và bên ngoài để định tuyến lưu lượng mạng.

## Kiến trúc tổng quan

Về mặt kiến trúc, một Kubernetes cluster bao gồm các control plane node và worker node, như minh họa trong Hình 2-1. Mỗi node chạy trên hạ tầng được cấp phát trên máy vật lý, máy ảo hoặc trên cloud. Số lượng node bạn muốn thêm vào cluster và topology của chúng phụ thuộc vào nhu cầu tài nguyên của ứng dụng.

![Hình 2-1. Các node và thành phần của Kubernetes cluster](images/02-kubernetes-in-a-nutshell/fig-01.png)

*Hình 2-1. Các node và thành phần của Kubernetes cluster*

Control plane node và worker node có các trách nhiệm cụ thể:

**Control plane node**

Node này expose Kubernetes API thông qua API server và quản lý các node tạo nên cluster. Nó cũng phản hồi các sự kiện của cluster, ví dụ như khi người dùng cuối yêu cầu tăng số lượng Pod để phân phối tải cho một ứng dụng. Các cluster production sử dụng kiến trúc có tính sẵn sàng cao (highly available, HA), thường bao gồm ba control plane node trở lên.

**Worker node**

Worker node thực thi workload trong các container được quản lý bởi Pod. Mỗi worker node cần cài đặt một container runtime engine trên máy host để có thể quản lý container.

Trong hai phần tiếp theo, chúng ta sẽ nói về các thành phần thiết yếu được tích hợp trong các node đó để hoàn thành nhiệm vụ của chúng. Các add-on như cluster DNS không được thảo luận cụ thể ở đây. Hãy xem tài liệu Kubernetes để biết thêm chi tiết.

### Các thành phần của control plane node

Control plane node cần một tập hợp thành phần cụ thể để thực hiện công việc của nó. Danh sách các thành phần sau sẽ cung cấp cho bạn cái nhìn tổng quan:

**API server**

API server expose các API endpoint mà client sử dụng để giao tiếp với Kubernetes cluster. Ví dụ, nếu bạn thực thi công cụ `kubectl`, một Kubernetes client dựa trên command line, thì như một phần trong cách hiện thực của nó, bạn sẽ thực hiện một lời gọi RESTful API tới một endpoint được expose bởi API server. Quy trình xử lý API bên trong API server sẽ đảm bảo các khía cạnh như authentication, authorization và admission control. Để biết thêm thông tin về chủ đề đó, hãy xem Chương 17.

**Scheduler**

Scheduler là một tiến trình chạy nền, theo dõi các Pod Kubernetes mới chưa được gán node và gán chúng vào một worker node để thực thi.

**Controller manager**

Controller manager theo dõi trạng thái của cluster và thực hiện các thay đổi khi cần. Ví dụ, nếu bạn thay đổi cấu hình của một object hiện có, controller manager sẽ cố gắng đưa object đó về trạng thái mong muốn.

**Etcd**

Dữ liệu trạng thái của cluster cần được lưu trữ lâu dài theo thời gian để có thể được tái tạo khi một node hoặc thậm chí toàn bộ cluster khởi động lại. Đó là trách nhiệm của etcd, một phần mềm mã nguồn mở mà Kubernetes tích hợp. Về cốt lõi, etcd là một key-value store được dùng để lưu trữ lâu dài tất cả dữ liệu liên quan đến Kubernetes cluster.

### Các thành phần chung của node

Kubernetes sử dụng những thành phần được tận dụng bởi tất cả các node, bất kể trách nhiệm chuyên biệt của chúng:

**Kubelet**

Kubelet chạy trên mọi node trong cluster; tuy nhiên, nó có ý nghĩa nhất khi tồn tại trên worker node. Lý do là control plane node thường không thực thi workload, còn trách nhiệm chính của worker node là chạy workload. Kubelet là một agent đảm bảo rằng các container cần thiết đang chạy trong một Pod. Có thể nói kubelet là chất keo kết nối giữa Kubernetes và container runtime engine, đảm bảo rằng các container đang chạy và ở trạng thái khỏe mạnh. Chúng ta sẽ có dịp làm việc với kubelet trong Chương 14.

**Kube proxy**

Kube proxy là một network proxy chạy trên mỗi node trong cluster để duy trì các network rule và cho phép giao tiếp mạng. Một phần, thành phần này chịu trách nhiệm hiện thực khái niệm Service được đề cập trong Chương 21.

**Container runtime**

Như đã đề cập trước đó, container runtime là phần mềm chịu trách nhiệm quản lý container. Kubernetes có thể được cấu hình để chọn từ nhiều container runtime engine khác nhau. Mặc dù bạn có thể cài đặt một container runtime engine trên control plane, điều đó là không cần thiết vì control plane node thường không xử lý workload. Chúng ta sẽ sử dụng một container runtime trong Chương 4 để tạo một container image và chạy một container với image được tạo ra.

## Ưu điểm

Chương này đã chỉ ra một vài ưu điểm của Kubernetes, được tóm tắt dưới đây:

**Tính di động (portability)**

Một container runtime engine có thể quản lý container độc lập với môi trường runtime của nó. Container image đóng gói mọi thứ cần thiết để hoạt động, bao gồm file binary hoặc code của ứng dụng, các dependency và cấu hình của nó. Kubernetes có thể chạy ứng dụng trong container ở cả môi trường on-premise lẫn cloud. Với tư cách quản trị viên, bạn có thể chọn nền tảng mà bạn cho là phù hợp nhất với nhu cầu của mình mà không phải viết lại ứng dụng. Nhiều dịch vụ cloud cung cấp các tính năng đặc thù của sản phẩm, có thể chọn sử dụng (opt-in). Mặc dù việc dùng các tính năng đặc thù của sản phẩm giúp ích cho các khía cạnh vận hành, hãy lưu ý rằng chúng sẽ làm giảm khả năng chuyển đổi dễ dàng giữa các nền tảng.

**Khả năng phục hồi (resilience)**

Kubernetes được thiết kế như một máy trạng thái declarative. Controller là các vòng lặp đối soát (reconciliation loop) theo dõi trạng thái của cluster, sau đó thực hiện hoặc yêu cầu thay đổi khi cần. Mục tiêu là đưa trạng thái hiện tại của cluster tiến gần hơn đến trạng thái mong muốn.

**Khả năng mở rộng quy mô (scalability)**

Các doanh nghiệp chạy ứng dụng ở quy mô lớn. Hãy thử tưởng tượng các nhà bán lẻ như Amazon, Walmart hay Target cần vận hành bao nhiêu thành phần phần mềm để điều hành công việc kinh doanh của họ. Kubernetes có thể scale số lượng Pod dựa trên nhu cầu hoặc tự động theo mức tiêu thụ tài nguyên hay xu hướng trong quá khứ.

**Dựa trên API**

Kubernetes expose chức năng của nó thông qua các API. Chúng ta đã biết rằng mọi client đều cần tương tác với API server để quản lý object. Việc hiện thực một client mới có thể thực hiện các lời gọi RESTful API tới các endpoint được expose là điều dễ dàng.

**Khả năng mở rộng tính năng (extensibility)**

Khía cạnh API còn đi xa hơn thế. Đôi khi, chức năng cốt lõi của Kubernetes không đáp ứng được nhu cầu tùy biến của bạn, nhưng bạn có thể hiện thực các extension của riêng mình cho Kubernetes. Với sự trợ giúp của các extension point cụ thể, cộng đồng Kubernetes có thể xây dựng chức năng tùy biến theo yêu cầu của họ, ví dụ như các giải pháp monitoring hoặc logging.

## Tóm tắt

Kubernetes là phần mềm để quản lý các ứng dụng được container hóa ở quy mô lớn. Mỗi Kubernetes cluster bao gồm ít nhất một control plane node và một worker node. Control plane node chịu trách nhiệm lập lịch (scheduling) workload và đóng vai trò là điểm truy cập duy nhất để quản lý chức năng của cluster. Worker node xử lý workload được control plane node giao cho chúng.

Kubernetes là một môi trường runtime sẵn sàng cho production dành cho các công ty muốn vận hành kiến trúc microservice, đồng thời hỗ trợ các yêu cầu phi chức năng như khả năng mở rộng quy mô, bảo mật, load balancing và khả năng mở rộng tính năng.

Chương tiếp theo sẽ giải thích cách tương tác với một Kubernetes cluster bằng công cụ command-line `kubectl`. Bạn sẽ học cách chạy nó để quản lý object, một kỹ năng thiết yếu để chinh phục kỳ thi.
