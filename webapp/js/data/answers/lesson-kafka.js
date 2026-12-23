// Đáp án mẫu cho câu tự kiểm — track Đọc Kafka: The Definitive Guide (ấn bản 2) (kafka).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "kf-w1-1": {
    a: "ZooKeeper chỉ phản hồi được request khi phần lớn thành viên của ensemble, tức một **quorum**, còn hoạt động. Ensemble năm node cần ba node sống nên mất hai node vẫn chạy; ensemble ba node cần hai node sống nên chỉ chịu được mất một. Thư mục `/tmp/kafka-logs` là nơi broker lưu các log segment của message, tức toàn bộ dữ liệu của các partition nằm trên broker đó. Khối lệnh trong sách chỉ dùng đường dẫn này để dựng thử; trên máy thật `/tmp` là thư mục tạm mà hệ điều hành có thể dọn sạch khi khởi động lại hoặc theo định kỳ, nên dữ liệu message có thể biến mất, và thư mục log nên nằm trên đĩa dành riêng cho Kafka.",
    k: [
      "ZooKeeper cần đa số node (quorum) hoạt động mới phản hồi request",
      "Năm node cần ba node sống nên chịu mất hai; ba node cần hai node sống nên chịu mất một",
      "`/tmp/kafka-logs` chứa các log segment của message, tức dữ liệu partition của broker",
      "`/tmp` là thư mục tạm có thể bị hệ điều hành dọn, làm mất dữ liệu message",
    ],
  },
  "kf-w1-2": {
    a: "Topic đó giữ lại tối đa 8 GB, vì `log.retention.bytes` được áp dụng cho từng partition chứ không phải cho cả topic: 8 partition nhân 1 GB. Mọi hoạt động retention đều tính theo từng partition riêng lẻ, nên khi mở rộng số partition thì lượng dữ liệu được giữ lại cũng tăng theo, ví dụ 16 partition là tối đa 16 GB. Còn `min.insync.replicas` chỉ là ngưỡng mà broker dùng để coi một thao tác ghi là thành công khi producer yêu cầu xác nhận từ mọi in-sync replica, tức `acks=all`; đặt bằng 2 thì leader và ít nhất một replica khác phải xác nhận. Nếu producer không dùng `acks=all`, leader có thể ack rồi gặp sự cố trước khi replica khác có bản ghi đó, producer tưởng đã ghi thành công còn message thì mất.",
    k: [
      "Giữ tối đa 8 GB vì `log.retention.bytes` tính theo từng partition, không theo topic",
      "Thêm partition thì tổng dữ liệu được giữ lại của topic tăng theo",
      "`min.insync.replicas` phải đi cùng `acks=all` ở producer mới có hiệu lực",
      "Thiếu `acks=all`, leader ack rồi hỏng trước khi replica khác có bản ghi thì message mất mà producer không biết",
    ],
  },
  "kf-w1-3": {
    a: "Lưu lượng mạng vào và ra của broker vốn mất cân đối: producer chỉ ghi 1 MB mỗi giây vào một topic, nhưng có thể có bất kỳ số lượng consumer nào cùng đọc topic đó, mỗi consumer nhân thêm một lần vào lưu lượng đi ra. Replication trong cluster và mirroring sang cluster khác cũng cộng thêm vào, nên NIC 1 Gb dễ bị bão hòa, khi đó replication tụt lại và cluster rơi vào trạng thái dễ tổn thương; sách khuyến nghị NIC ít nhất 10 Gb. Trên AWS, `m4` cho retention dài hơn nhưng phải trả bằng throughput tới đĩa thấp hơn vì dữ liệu nằm trên elastic block storage. `r3` thì ngược lại: throughput tốt hơn nhiều nhờ SSD cục bộ, nhưng dung lượng các ổ này giới hạn lượng dữ liệu giữ lại được.",
    k: [
      "Nhiều consumer cùng đọc tạo hệ số nhân cho lưu lượng mạng đi ra so với lưu lượng ghi vào",
      "Replication và mirroring cũng làm tăng nhu cầu mạng; sách khuyến nghị NIC ít nhất 10 Gb",
      "`m4` cho retention dài hơn nhưng throughput đĩa thấp hơn vì dùng elastic block storage",
      "`r3` có throughput cao nhờ SSD cục bộ nhưng bị giới hạn lượng dữ liệu giữ lại",
    ],
  },
  "kf-w1-4": {
    a: "Broker thứ hai sẽ ghi log một lỗi và không khởi động được, vì mọi broker trong cùng một cluster phải có `broker.id` duy nhất. Về ZooKeeper, lưu lượng ghi tối thiểu của Kafka chỉ là lý do để nhiều Kafka cluster dùng chung một ensemble qua các đường dẫn chroot, không phải lý do để chia sẻ ensemble với ứng dụng khác. Kafka nhạy cảm với latency và timeout của ZooKeeper: một gián đoạn giao tiếp có thể khiến nhiều broker cùng lúc offline, kéo theo partition offline, và gây áp lực lên controller, biểu hiện thành những lỗi tinh vi rất lâu sau đó, chẳng hạn khi thực hiện controlled shutdown một broker. Ứng dụng khác có thể gây áp lực lên ensemble qua việc sử dụng nặng hoặc thao tác không đúng cách, nên cần được tách sang ensemble riêng.",
    k: [
      "Broker thứ hai ghi log lỗi và không khởi động được",
      "Kafka nhạy cảm với latency và timeout của ZooKeeper, không phải vì lưu lượng ghi lớn",
      "Gián đoạn ZooKeeper có thể làm nhiều broker và partition offline, gây áp lực lên controller",
      "Ứng dụng khác dùng nặng hoặc dùng sai có thể gây áp lực lên ensemble nên phải tách riêng",
    ],
  },
  "kf-w2-1": {
    a: "Phương thức `send()` không bao giờ tự chờ broker: nó đưa record vào một batch để một thread riêng gửi đi và trả về ngay một đối tượng `Future`. Ví dụ gửi đồng bộ chỉ gọi thêm `get()` trên `Future` đó để chờ kết quả trước khi gửi record tiếp theo, nên tính đồng bộ nằm ở mã ứng dụng chứ không ở producer. Lỗi \"Message size too large\" thuộc loại **không thể retry**, vì gửi lại đúng message đó cũng không giải quyết được gì. Với loại này `KafkaProducer` không thử lại mà trả exception về ngay lập tức, khác với lỗi có thể retry như lỗi kết nối hay \"not leader for partition\", vốn được producer tự động gửi lại cho tới khi hết số lần retry.",
    k: [
      "`send()` luôn trả về một `Future` ngay; gửi đồng bộ chỉ là gọi `get()` để chờ trên `Future` đó",
      "\"Message size too large\" là lỗi không thể retry",
      "Producer không thử lại lỗi này mà trả exception về ngay lập tức",
      "Lỗi có thể retry (lỗi kết nối, not leader for partition) mới được producer tự gửi lại",
    ],
  },
  "kf-w2-2": {
    a: "`delivery.timeout.ms` giới hạn toàn bộ khoảng thời gian từ lúc record đã nằm trong một batch (sau khi `send()` trả về) cho tới khi broker phản hồi hoặc client bỏ cuộc, kể cả các lần retry. Khoảng đó bao trùm cả thời gian batch nằm chờ theo `linger.ms` lẫn thời gian chờ phản hồi của từng request theo `request.timeout.ms`, nên nó phải lớn hơn cả hai. Nếu tạo producer với bộ timeout không nhất quán, producer ném exception ngay lúc khởi tạo chứ không chạy với cấu hình sai. Bật `enable.idempotence` đòi `max.in.flight.requests.per.connection` nhỏ hơn hoặc bằng 5, `retries` lớn hơn 0 và `acks=all`; đặt giá trị không tương thích thì nhận `ConfigException`.",
    k: [
      "`delivery.timeout.ms` bao trùm cả thời gian chờ trong batch, thời gian chờ phản hồi và các lần retry",
      "Cấu hình timeout không nhất quán làm việc tạo producer ném exception",
      "Idempotence đòi `max.in.flight.requests.per.connection` ≤ 5, `retries` > 0 và `acks=all`",
      "Đặt giá trị không tương thích với idempotence thì bị ném `ConfigException`",
    ],
  },
  "kf-w2-3": {
    a: "Kafka dùng thuật toán băm riêng của nó để giá trị hash của một key không thay đổi khi Java được nâng cấp, nhờ vậy cùng một key luôn được ánh xạ tới cùng một partition bất kể phiên bản Java của client. Cũng vì mục tiêu đó, partitioner mặc định tính trên tất cả partition của topic chứ không chỉ các partition đang khả dụng. Ánh xạ này chỉ nhất quán chừng nào số partition không đổi: ngay khi thêm partition, record cũ của một key vẫn nằm ở partition cũ còn record mới của chính key đó có thể rơi vào partition khác. Bảo đảm mọi record của một key nằm trên cùng một partition, thứ mà nhiều tối ưu hóa khi đọc dựa vào, bị phá vỡ; vì vậy khi phân vùng theo key là quan trọng, nên tạo topic đủ partition từ đầu và không bao giờ thêm.",
    k: [
      "Thuật toán băm riêng giữ giá trị hash không đổi khi Java được nâng cấp",
      "Ánh xạ key tới partition chỉ nhất quán khi số partition của topic không đổi",
      "Thêm partition: record cũ ở partition cũ, record mới cùng key có thể sang partition khác",
      "Cách tránh: tạo topic với đủ partition từ đầu và không bao giờ thêm",
    ],
  },
  "kf-w3-1": {
    a: "Khi consumer crash, group coordinator chỉ biết qua việc heartbeat ngừng đến: nó phải chờ vài giây cho tới khi session hết hạn mới coi consumer đã chết và kích hoạt rebalance, và trong những giây đó không message nào từ các partition của consumer ấy được xử lý. Khi đóng sạch sẽ, consumer tự thông báo cho group coordinator rằng nó đang rời đi, nên rebalance được kích hoạt ngay lập tức và khoảng trống xử lý ngắn lại. Trong cooperative rebalance, consumer được tiếp tục xử lý record từ mọi partition không bị gán lại; chỉ tập con partition sắp đổi chủ mới bị tạm dừng. Eager rebalance thì buộc tất cả consumer dừng tiêu thụ và từ bỏ quyền sở hữu toàn bộ partition trước khi gia nhập lại group, tạo một khoảng cả group không sẵn sàng.",
    k: [
      "Crash: coordinator phải chờ session hết hạn vì không nhận heartbeat rồi mới rebalance",
      "Đóng sạch: consumer báo coordinator nó rời group nên rebalance diễn ra ngay lập tức",
      "Cooperative: consumer vẫn xử lý record từ các partition không bị gán lại",
      "Eager: mọi consumer dừng tiêu thụ và từ bỏ tất cả partition, cả group tạm không sẵn sàng",
    ],
  },
  "kf-w3-2": {
    a: "`session.timeout.ms` (mặc định 10 giây) bắt trường hợp consumer ngừng gửi heartbeat tới group coordinator, tức tiến trình crash hoặc mất liên lạc với broker. Nhưng heartbeat do một background thread gửi, nên nếu thread chính bị deadlock hay treo trong lúc xử lý thì heartbeat vẫn đều mà không record nào được xử lý; `max.poll.interval.ms` (mặc định 5 phút) bắt đúng trường hợp này bằng cách giới hạn thời gian giữa hai lần gọi `poll()`, khi chạm ngưỡng thì background thread gửi request leave group và ngừng heartbeat. Ngược lại, khoảng cách giữa các lần poll khó đoán nên ngưỡng này phải đặt dài, không thể dùng để phát hiện crash nhanh. Về kích thước fetch, `max.partition.fetch.bytes` giới hạn theo từng partition trong khi không kiểm soát được broker trả về bao nhiêu partition, nên khó kiểm soát bộ nhớ; `fetch.max.bytes` giới hạn tổng số byte mỗi lần fetch bất kể số partition.",
    k: [
      "`session.timeout.ms` bắt consumer ngừng gửi heartbeat: crash hoặc mất liên lạc với broker",
      "`max.poll.interval.ms` bắt consumer còn heartbeat (background thread) nhưng thread chính treo, không gọi `poll()`",
      "`max.partition.fetch.bytes` tính theo partition mà số partition trong response không kiểm soát được",
      "`fetch.max.bytes` giới hạn tổng bộ nhớ cho dữ liệu trả về bất kể số partition",
    ],
  },
  "kf-w3-3": {
    a: "Trong vòng lặp, `commitAsync()` nhanh hơn vì không block chờ broker, và một lần commit thất bại lác đác không đáng lo vì lần commit kế tiếp đóng vai trò như một lần retry. Ngay trước khi đóng thì không còn lần commit kế tiếp nào nữa, nên mẫu này gọi `commitSync()`, phương thức sẽ retry cho tới khi thành công hoặc gặp lỗi không thể khôi phục. Trong `HandleRebalance`, map `currentOffsets` chỉ chứa offset của những event đã xử lý xong, nên commit nó cho tất cả partition, kể cả những partition consumer vẫn giữ, không làm mất hay lặp thêm gì. Ở đó cũng dùng `commitSync()` để chắc chắn offset đã được commit trước khi rebalance tiếp tục.",
    k: [
      "`commitAsync()` trong vòng lặp vì nhanh, lần commit sau đóng vai trò retry cho lần thất bại",
      "Trước khi đóng không còn lần commit tiếp theo nên dùng `commitSync()`, nó retry tới khi thành công hoặc lỗi không khôi phục được",
      "Commit mọi partition vô hại vì các offset đó là của những event đã xử lý rồi",
      "Trong listener dùng `commitSync()` để offset được commit trước khi rebalance tiếp tục",
    ],
  },
  "kf-w3-4": {
    a: "Standalone consumer vẫn cần `group.id` để **commit offset**: offset được lưu theo định danh group, nên thiếu nó consumer không có chỗ ghi lại vị trí đã đọc. Việc có `group.id` không làm nó gia nhập group nào, vì consumer chỉ gia nhập group khi gọi `subscribe()`; ở đây nó tự gán partition bằng `assign()` nên không có rebalance, và cũng không được báo khi topic có thêm partition. Còn `offsetsForTimes` gửi một request tới broker, và broker dùng **chỉ mục timestamp** của partition để trả về offset ứng với mốc thời gian được hỏi, nên không phải quét qua toàn bộ message. Consumer sau đó chỉ cần `seek()` tới các offset được trả về.",
    k: [
      "`group.id` cần để commit offset, kể cả khi không thuộc group nào",
      "Không gọi `subscribe()` thì consumer không gia nhập group; partition được tự gán bằng `assign()`",
      "`offsetsForTimes` gửi request tới broker, broker tra chỉ mục timestamp để trả offset",
    ],
  },
  "kf-w4-1": {
    a: "Các đối tượng result của `AdminClient` là những `Future` được bọc lại, và `Future` thì bọc luôn cả exception: khi Kafka phản hồi bằng một lỗi, `Future` hoàn tất bằng cách ném `ExecutionException` chứ không ném thẳng lỗi của Kafka. Lỗi thật mà server trả về nằm ở nguyên nhân của exception đó, nên luôn phải xem `getCause()`, ví dụ để nhận ra topic không tồn tại. Trong bản Vert.x, handler không gọi `get()` để chờ Kafka mà đăng ký một hàm chạy khi `Future` hoàn tất, nên HTTP server không bị block và tiếp tục nhận request khác. Mỗi request vì thế hoàn tất độc lập theo timeout của riêng nó: khi Kafka bị tạm dừng, request gửi sau với timeout ngắn hết hạn và phản hồi trước, không bị chặn phía sau request gửi trước có timeout dài.",
    k: [
      "Result của `AdminClient` là `Future` được bọc lại, và `Future` bọc exception thành `ExecutionException`",
      "Lỗi thật của Kafka nằm ở cause của `ExecutionException`, phải lấy qua `getCause()`",
      "Bản Vert.x không chờ phản hồi từ Kafka nên server không bị block giữa các request",
      "Request timeout ngắn hết hạn sớm hơn và không bị chặn sau request gửi trước",
    ],
  },
  "kf-w4-2": {
    a: "`UnknownMemberIdException` nghĩa là đã quên **dừng consumer group** trước khi sửa offset. Khi group còn hoạt động, yêu cầu sửa offset hiện ra trước consumer coordinator như một client không phải thành viên của group đang commit offset cho group đó, nên bị từ chối; việc dừng phải làm bằng cách tắt trực tiếp ứng dụng consumer vì không có lệnh quản trị nào tắt một group. Về xóa dữ liệu, chính sách retention của topic không được hiện thực theo cách bảo đảm tuân thủ pháp lý: một topic retention 30 ngày vẫn có thể giữ dữ liệu cũ hơn nếu toàn bộ dữ liệu nằm vừa trong một segment duy nhất ở mỗi partition. `deleteRecords` thì đánh dấu đã xóa mọi record có offset cũ hơn offset được chỉ định và làm consumer không còn đọc được chúng, còn việc dọn khỏi đĩa diễn ra bất đồng bộ sau đó.",
    k: [
      "Quên dừng consumer group (tắt ứng dụng consumer) trước khi sửa offset",
      "Group còn hoạt động thì coordinator coi đó là client ngoài group đang commit offset",
      "Retention không bảo đảm xóa đúng hạn: dữ liệu cũ vẫn còn nếu tất cả nằm trong một segment",
      "`deleteRecords` đánh dấu xóa mọi record trước một offset, consumer không đọc được nữa; dọn đĩa bất đồng bộ",
    ],
  },
  "kf-w4-3": {
    a: "Với controller dựa trên ZooKeeper, mỗi lần khởi động lại controller phải đọc toàn bộ metadata của mọi broker và partition từ ZooKeeper rồi gửi metadata đó tới tất cả broker, nên càng nhiều partition và broker thì càng chậm. KRaft gỡ nút này bằng cách lưu metadata thành một log event do một Raft quorum các controller node quản lý: các follower controller replicate log và là hot standby luôn theo dõi trạng thái mới nhất, nên failover không cần giai đoạn tải lại kéo dài; broker thì tự fetch phần cập nhật mới qua `MetadataFetch` và lưu metadata xuống đĩa. Số epoch ngăn kịch bản **split brain** với controller zombie: controller cũ mất kết nối ZooKeeper vì một khoảng dừng GC dài, controller mới được bầu với epoch cao hơn, rồi controller cũ tỉnh lại và vẫn gửi lệnh. Broker biết epoch hiện tại nên bỏ qua mọi thông điệp mang epoch cũ hơn.",
    k: [
      "Controller cũ phải đọc lại toàn bộ metadata từ ZooKeeper rồi gửi cho mọi broker mỗi lần khởi động",
      "KRaft: metadata là một log trên Raft quorum, follower controller là hot standby đã có sẵn trạng thái mới nhất",
      "Epoch chặn controller zombie (sống lại sau khoảng dừng GC) tiếp tục ra lệnh, tức split brain",
      "Broker bỏ qua thông điệp mang controller epoch cũ hơn epoch hiện tại",
    ],
  },
  "kf-w4-4": {
    a: "Follower đó **out of sync**. Có hai điều kiện, thỏa một trong hai là đủ: replica không gửi Fetch request nào trong hơn 10 giây, hoặc có gửi nhưng không bắt kịp thông điệp mới nhất của leader trong hơn 10 giây; trường hợp này rơi vào điều kiện thứ hai. Ngưỡng thời gian do `replica.lag.time.max.ms` quy định (10 giây theo chương này; mặc định là 30 giây từ bản 2.5.0), và một replica out of sync không thể trở thành leader mới vì nó không chứa đủ mọi thông điệp. Một in-sync replica hơi chậm thì lại kéo chậm client, vì Kafka chờ tất cả in-sync replica nhận được thông điệp rồi mới coi nó là đã commit: consumer chỉ được đọc thông điệp đã commit nên thấy dữ liệu mới muộn hơn, còn producer dùng `acks=all` phải chờ các follower replicate xong mới nhận được response. Độ trễ này bị chặn trên bởi `replica.lag.time.max.ms`, vì quá ngưỡng đó replica bị loại khỏi tập in-sync và không còn ai chờ nó.",
    k: [
      "Out of sync, theo điều kiện: có fetch nhưng không bắt kịp thông điệp mới nhất quá ngưỡng thời gian",
      "Điều kiện còn lại là không gửi Fetch request nào quá ngưỡng; ngưỡng là `replica.lag.time.max.ms`",
      "Thông điệp chỉ được commit khi mọi in-sync replica đã nhận, nên replica chậm kéo chậm việc commit",
      "Consumer chỉ đọc thông điệp đã commit, producer `acks=all` chờ follower replicate xong mới được phản hồi",
    ],
  },
  "kf-w4-5": {
    a: "Retention chỉ xóa được những segment đã đóng, còn **active segment**, segment đang được ghi vào, thì không bao giờ bị xóa. Nếu mỗi segment phải mất năm ngày mới đầy và được đóng lại, dữ liệu trong đó không thể bị xóa trước thời điểm ấy, nên dù đặt retention một ngày thì thực tế vẫn giữ năm ngày dữ liệu. Muốn retention ngắn có hiệu lực thì phải để segment được cuộn thường xuyên hơn, ví dụ giữ một tuần và cuộn mỗi ngày thì partition thường có bảy segment. Còn compaction là chính sách chỉ lưu giá trị mới nhất cho mỗi key, nên nó chỉ có ý nghĩa với topic mà mọi event có cả key lẫn value; thông điệp key null không có gì để xác định bản nào mới nhất của cùng một key, và sách nói thẳng rằng topic chứa key null sẽ làm compaction thất bại.",
    k: [
      "Active segment không bao giờ bị xóa; retention chỉ áp dụng cho segment đã đóng",
      "Segment chứa năm ngày dữ liệu thì phải chờ nó đóng mới xóa được, nên giữ đủ năm ngày",
      "Compaction giữ giá trị mới nhất theo từng key nên mọi event phải có key",
      "Topic chứa key null làm compaction thất bại",
    ],
  },
  "kf-w5-1": {
    a: "Chưa chắc: message được coi là đã commit khi nó đã được ghi vào partition trên toàn bộ in-sync replica, nhưng không nhất thiết đã được flush xuống đĩa. Kafka acknowledge dựa trên số replica đã nhận message và để page cache của Linux lo việc flush, vì ba máy ở ba rack hoặc availability zone khác nhau cùng giữ bản sao thì an toàn hơn ghi xuống đĩa trên riêng leader. Rủi ro vì thế phải đánh giá theo số in-sync replica và khả năng chúng hỏng cùng lúc, chứ không theo việc đã `fsync` hay chưa; nếu tập in-sync chỉ còn một replica thì dữ liệu vẫn được tính là đã commit dù chỉ có một bản. Về điều kiện in sync, điều kiện thứ hai chỉ đòi follower đã fetch message từ leader trong 10 giây gần nhất, còn điều kiện thứ ba đòi nó đã fetch tới những message mới nhất, tức từng hết lag ít nhất một lần trong 10 giây đó. Một follower fetch đều nhưng luôn tụt lại thỏa điều kiện hai mà trượt điều kiện ba.",
    k: [
      "Đã commit là đã ghi lên mọi in-sync replica, không nhất thiết đã flush xuống đĩa",
      "Độ bền dựa vào số bản sao trên các máy khác nhau, nên rủi ro tính theo số in-sync replica và hỏng đồng thời",
      "Điều kiện hai: đã fetch từ leader trong 10 giây gần nhất",
      "Điều kiện ba: đã bắt kịp message mới nhất (hết lag) ít nhất một lần trong 10 giây gần nhất",
    ],
  },
  "kf-w5-2": {
    a: "Ngưỡng 30 giây (giá trị mặc định từ bản 2.5.0, trước đó là 10 giây) mua khả năng chống chịu cho cluster: replica chỉ chậm thoáng qua không bị đẩy khỏi tập in-sync, tránh hiện tượng nhảy trạng thái in-sync rồi out-of-sync không cần thiết. Cái giá rơi vào latency tối đa của consumer: message chỉ được consume sau khi tới mọi in-sync replica, nên với ngưỡng cao hơn có thể mất tới 30 giây một message mới đến được tất cả replica và consumer mới được phép đọc nó. Còn replication factor 2 hợp lý khi mục tiêu là giảm chi phí lưu trữ và mạng trên một hệ lưu trữ vốn đã replicate mỗi block 3 lần: độ bền dữ liệu khi đó do chính thiết bị lưu trữ bảo đảm. Thứ vẫn bị mất là tính sẵn sàng, thấp hơn so với replication factor 3.",
    k: [
      "Được: cluster chống chịu tốt hơn, replica ít nhảy qua lại giữa in-sync và out-of-sync",
      "Mất: latency tối đa của consumer tăng, có thể tới 30 giây message mới đọc được",
      "RF 2 giảm chi phí lưu trữ và mạng khi tầng lưu trữ đã replicate mỗi block 3 lần và bảo đảm độ bền",
      "RF 2 vẫn có tính sẵn sàng thấp hơn RF 3",
    ],
  },
  "kf-w5-3": {
    a: "Mẫu thứ nhất commit record cuối cùng đã xử lý thành công, giữ các record còn lại trong một buffer, gọi `pause()` để những lần poll tiếp theo không trả thêm dữ liệu rồi tiếp tục thử lại. Cách này giữ nguyên thứ tự và không cần thêm topic, nhưng consumer không đi tiếp được chừng nào record lỗi chưa xong. Mẫu thứ hai ghi record lỗi vào một topic retry riêng rồi đi tiếp, giống hệ thống dead-letter-queue: luồng chính không bị chặn, đổi lại phải có một consumer group riêng hoặc subscribe thêm topic retry, và record lỗi được xử lý muộn, không còn đúng thứ tự ban đầu. Cả hai đều tránh lỗi commit vượt qua record chưa xử lý, vì Kafka commit offset chứ không ack từng message. Commit sau mỗi message thì đắt: mỗi lần commit tương tự một lần produce với `acks=all`, và mọi commit của một consumer group đều dồn về cùng một broker, có thể làm broker đó quá tải.",
    k: [
      "`pause()`: commit record cuối đã xử lý xong, giữ phần còn lại trong buffer và retry; consumer không đi tiếp",
      "Topic riêng: ghi record lỗi sang topic retry rồi đi tiếp, cần consumer xử lý topic đó, giống dead-letter-queue",
      "Commit có overhead đáng kể, tương tự produce với `acks=all`",
      "Mọi commit của một group đi tới cùng một broker nên commit dày có thể làm broker đó quá tải",
    ],
  },
  "kf-w5-4": {
    a: "Gần như không tốn gì: nếu producer đã chạy với `acks=all` thì bật `enable.idempotence` không tạo khác biệt về hiệu năng. Phần thêm vào chỉ là một lệnh gọi API lúc khởi động để lấy producer ID, và 96 bit trên mỗi record batch cho producer ID (kiểu long) cùng sequence ID của message đầu tiên (kiểu integer), không đáng kể với hầu hết khối lượng công việc. Broker chỉ cần theo dõi năm sequence cuối cùng cho mỗi partition vì idempotent producer bị buộc dùng `max.in.flight.requests.per.connection` từ 5 trở xuống. Với tối đa năm request đang bay, một bản gửi lại chỉ có thể trùng với một trong năm lần gửi gần nhất, nên cửa sổ năm là đủ để phát hiện trùng lặp mà vẫn giới hạn được lượng trạng thái phải giữ trong bộ nhớ.",
    k: [
      "Đã có `acks=all` thì bật idempotence không khác biệt về hiệu năng",
      "Chi phí thêm: một lệnh gọi API lấy producer ID lúc khởi động và 96 bit mỗi record batch",
      "Producer bị giới hạn tối đa 5 request in-flight nên broker chỉ cần theo dõi 5 sequence cuối mỗi partition",
    ],
  },
  "kf-w5-5": {
    a: "Trong mẫu consume-process-produce, việc ghi kết quả và việc commit offset đầu vào phải thành công hoặc thất bại cùng nhau, nên offset phải được ghi như một phần của transaction: producer làm việc đó qua `sendOffsetsToTransaction()`, chứ consumer không tự commit. Nếu để auto-commit hoặc gọi API commit của consumer, offset được ghi ngoài transaction và không còn bảo đảm nào: transaction có thể bị abort trong khi offset đã tiến, làm mất record, hoặc ngược lại sinh xử lý lặp. Về throughput, overhead của transaction lên producer không phụ thuộc số message bên trong: mỗi transaction tốn việc đăng ký partition, một request commit đồng bộ và một commit marker trên mỗi partition, trong lúc đó dữ liệu phải dừng chờ. Càng nhiều message trong một transaction thì overhead tương đối càng nhỏ và càng ít lần dừng đồng bộ, đổi lại consumer `read_committed` phải chờ lâu hơn nên độ trễ đầu-cuối tăng.",
    k: [
      "Offset phải được commit bên trong transaction bằng `sendOffsetsToTransaction()` của producer",
      "Commit bằng cách khác (auto-commit, API của consumer) không có bảo đảm transaction",
      "Overhead của transaction độc lập với số message trong nó",
      "Nhiều message mỗi transaction giảm overhead tương đối và số lần dừng đồng bộ, nhưng tăng độ trễ đầu-cuối",
    ],
  },
  "kf-w6-1": {
    a: "Kafka đóng vai một buffer khổng lồ giữa producer và consumer, và tốc độ tiêu thụ hoàn toàn do consumer quyết định: consumer tự kéo dữ liệu về theo nhịp của mình. Khi producer ghi nhanh hơn consumer đọc, dữ liệu chỉ tích lũy trong Kafka cho tới khi consumer bắt kịp, nên không cần ghép chặt throughput hai phía hay tự hiện thực cơ chế back-pressure phức tạp; về phía producer, bản thân Kafka áp back pressure bằng cách trì hoãn ack khi cần. Còn việc lọc bỏ vài trường trong pipeline MongoDB sang MySQL trói tay mọi người dùng phía sau: tất cả người dùng và ứng dụng đọc dữ liệu trong MySQL chỉ có được dữ liệu không đầy đủ. Khi họ cần đến các trường bị thiếu, pipeline phải được xây dựng lại và dữ liệu lịch sử phải xử lý lại, với điều kiện nó còn sẵn có.",
    k: [
      "Consumer quyết định tốc độ tiêu thụ; dữ liệu dư tích lũy trong Kafka cho tới khi consumer bắt kịp",
      "Kafka áp back pressure lên producer bằng cách trì hoãn ack khi cần",
      "Lọc trường giữa đường làm mọi người dùng ở MySQL chỉ có dữ liệu không đầy đủ",
      "Cần trường thiếu thì phải xây lại pipeline và xử lý lại dữ liệu lịch sử, nếu còn",
    ],
  },
  "kf-w6-2": {
    a: "Chính **connector** quyết định số task, không phải worker hay người vận hành; `tasks.max` chỉ là trần. Connector dựa trên lượng công việc có thể chia song song ở hệ thống ngoài: JDBC source connector chẳng hạn kết nối tới cơ sở dữ liệu, khám phá các bảng cần sao chép, rồi lấy giá trị nhỏ hơn giữa `tasks.max` và số bảng, sau đó qua `taskConfigs()` sinh cấu hình riêng cho từng task, còn worker lo việc khởi động task. Với source connector, partition và offset là khái niệm logic theo nghĩa của hệ thống nguồn chứ không phải của Kafka. Trong file source, partition có thể là một file và offset là số dòng hoặc số ký tự trong file; trong JDBC source, partition có thể là một bảng và offset là một ID hoặc timestamp của record. Worker lưu các offset này sau khi broker đã acknowledge record, để connector tiếp tục đúng chỗ sau khi khởi động lại.",
    k: [
      "Connector quyết định số task; `tasks.max` chỉ là giới hạn trên",
      "Ví dụ JDBC source: lấy giá trị nhỏ hơn giữa `tasks.max` và số bảng cần sao chép",
      "Partition và offset của source là logic, theo nghĩa của hệ thống nguồn, không phải của Kafka",
      "Ví dụ: file và số dòng trong file; bảng và ID hoặc timestamp của record",
    ],
  },
  "kf-w6-3": {
    a: "Flume hoặc Logstash hợp lý khi hệ thống đang xây thực sự lấy Hadoop hoặc Elasticsearch làm trung tâm và Kafka chỉ là một trong nhiều đầu vào của nó; các hệ đó vốn có công cụ nạp dữ liệu riêng, Flume cho Hadoop và Logstash hoặc Fluentd cho Elasticsearch. Điều kiện này cho thấy Connect chỉ là lựa chọn đúng khi Kafka là phần không thể thiếu của kiến trúc và mục tiêu là nối một số lượng lớn source và sink qua nó; công cụ được chọn theo hệ nào đứng ở trung tâm. Còn khi dùng luôn framework stream processing để ghi thẳng ra hệ thống đích, phần tiết kiệm là một bước trong luồng công việc: không cần lưu event đã xử lý trở lại Kafka rồi mới đọc ra ghi tiếp. Cái giá là khó xử lý sự cố hơn với những chuyện như message bị mất hoặc bị hỏng.",
    k: [
      "Hệ thống lấy Hadoop hoặc Elastic làm trung tâm, Kafka chỉ là một trong nhiều đầu vào",
      "Connect hợp khi Kafka là phần không thể thiếu của kiến trúc và cần nối nhiều source, sink",
      "Bỏ bước ghi về Kafka tiết kiệm một bước trong luồng stream processing",
      "Đổi lại khó xử lý sự cố hơn khi message bị mất hoặc bị hỏng",
    ],
  },
  "kf-w7-1": {
    a: "Khi network partition cắt đường giữa hai datacenter, bên chịu ảnh hưởng chỉ là một consumer không đọc được: các record vẫn nằm an toàn trong broker của cluster nguồn cho tới khi kết nối được khôi phục, nên không có rủi ro mất dữ liệu ngoài ý muốn. Ngược lại, nếu event đã được consume mà không produce sang được cluster bên kia thì luôn có nguy cơ chúng bị đánh mất, vì vậy consume từ xa an toàn hơn produce từ xa. Trong tình huống edge, một aggregate cluster có tính sẵn sàng cao làm giảm ba yêu cầu đối với các edge cluster nhỏ: kết nối, tính sẵn sàng và độ bền dữ liệu. Nó giữ cho hoạt động kinh doanh liên tục ngay cả khi edge cluster ngoại tuyến, và ứng dụng không phải làm việc trực tiếp với một số lượng lớn edge cluster có mạng không ổn định.",
    k: [
      "Mất kết nối thì consumer chỉ không đọc được, record vẫn nằm an toàn trong broker nguồn",
      "Không có rủi ro mất dữ liệu; consume từ xa an toàn hơn produce từ xa",
      "Aggregate cluster giảm yêu cầu về kết nối, tính sẵn sàng và độ bền dữ liệu cho edge cluster",
      "Kinh doanh vẫn liên tục khi edge ngoại tuyến; ứng dụng không phải nói chuyện với từng edge cluster",
    ],
  },
  "kf-w7-2": {
    a: "Vì ZooKeeper đòi số node lẻ và chỉ khả dụng khi đa số node còn hoạt động. Với hai datacenter và số node lẻ, luôn có một datacenter chứa đa số; datacenter đó sập thì ZooKeeper không khả dụng và Kafka cũng không khả dụng theo. Với ba datacenter, có thể phân bổ node sao cho không nơi nào chiếm đa số, nên mất một datacenter thì hai nơi còn lại vẫn giữ được quorum. Về failback, chỉ đảo chiều mirroring thì vướng hai vấn đề: không biết bắt đầu mirror từ đâu mà không gây trùng lặp hoặc bỏ sót, và cluster chính cũ nhiều khả năng còn những event mà cluster DR chưa từng nhận, khiến hai cluster không nhất quán. Khi tính nhất quán và thứ tự là tối quan trọng, cách đơn giản nhất là xóa toàn bộ dữ liệu và offset đã commit trên cluster cũ rồi mới mirror từ cluster chính mới về, để có một bản trắng giống hệt nó.",
    k: [
      "ZooKeeper cần đa số node; với hai datacenter thì một nơi luôn giữ đa số và trở thành điểm chết",
      "Ba datacenter cho phép phân bổ để không nơi nào chiếm đa số, mất một nơi vẫn còn quorum",
      "Cluster cũ có thể còn event mà DR không có, mirror ngược ngay sẽ làm hai cluster không nhất quán",
      "Khó biết bắt đầu mirror ngược từ đâu; xóa dữ liệu và offset đã commit cho một bản trắng giống cluster chính mới",
    ],
  },
  "kf-w7-3": {
    a: "`kafka-consumer-groups` tính lag từ offset mà MirrorMaker đã **commit** vào cluster nguồn, mà MirrorMaker không commit liên tục, mặc định mỗi phút một lần. Giữa hai lần commit, những message đã mirror xong nhưng chưa commit vẫn bị tính là lag, nên con số tăng dần trong một phút rồi tụt đột ngột; trong ví dụ của sách lag thật là 2 nhưng công cụ báo 5. Metric consumer maximum lag qua JMX thì tính theo offset consumer đã **đọc**, không xét producer đã gửi được message đó tới cluster đích và được acknowledge hay chưa, nên báo 1 thay vì 2. Hạ `max.in.flight.requests.per.connection` xuống 1 đáng giá khi thứ tự message là quan trọng: đó là cách duy nhất để MirrorMaker giữ đúng thứ tự khi có message phải retry nhiều lần. Cái giá là throughput, vì mỗi request phải được cluster đích acknowledge rồi mới gửi tiếp; nếu thứ tự không quan trọng thì giữ mặc định 5.",
    k: [
      "`kafka-consumer-groups` dựa trên offset đã commit, mà MirrorMaker chỉ commit mỗi phút, nên báo lag cao hơn thật",
      "Metric JMX dựa trên offset đã đọc, chưa chắc đã produce và được ack ở đích, nên báo thấp hơn thật",
      "In-flight bằng 1 đáng trả khi cần bảo toàn thứ tự message lúc có retry",
      "Cái giá là throughput giảm, nhất là khi broker đích acknowledge chậm",
    ],
  },
  "kf-w7-4": {
    a: "Uber bỏ bộ lọc biểu thức chính quy để việc ai đó thêm một topic khớp bộ lọc không còn kích hoạt rebalance, vốn có thể làm MirrorMaker ngừng 5 đến 10 phút. Nhưng danh sách tên topic chính xác lại khó bảo trì: muốn thêm một topic thì mọi instance MirrorMaker đều phải được cấu hình lại và khởi động lại. Nếu làm không đồng bộ, các consumer không thống nhất được với nhau về danh sách topic chúng subscribe và có thể rebalance vô tận; đây là lý do Uber viết uReplicator, dùng Apache Helix quản lý danh sách topic và việc gán partition. Còn **observer** của Confluent Server là replica bất đồng bộ không tham gia vào ISR, khác follower thường vốn nằm trong ISR khi bắt kịp. Vì không thuộc ISR, producer dùng `acks=all` không phải chờ observer, nên có thể đặt replica ở region xa mà không tăng latency ghi, trong khi observer vẫn phục vụ được consumer.",
    k: [
      "Danh sách topic chính xác tránh rebalance khi thêm topic khớp regex nhưng khó bảo trì",
      "Thêm topic phải cấu hình lại và khởi động lại mọi instance; làm lệch có thể gây rebalance vô tận",
      "Observer là replica bất đồng bộ, không tham gia ISR",
      "Producer `acks=all` không phải chờ observer nên latency ghi không bị ảnh hưởng",
    ],
  },
  "kf-w8-1": {
    a: "Mỗi listener của broker có thiết lập bảo mật riêng, ví dụ listener nội bộ được bảo vệ vật lý khác với listener bên ngoài mở ra internet. Client được cấu hình với một security protocol và các bootstrap server, và chính hai thứ này xác định client đang dùng listener nào của broker. Metadata trả về vì thế chỉ chứa endpoint thuộc đúng listener đó, để mọi kết nối tiếp theo tới các broker khác vẫn đi qua cùng lối vào, với cùng security protocol và cùng mức authentication, mã hóa mà client đã được cấu hình. Trong danh sách bảo đảm, **tính sẵn sàng** là cái phụ thuộc vào ZooKeeper: ngoài quota và giới hạn trên broker để chống chiếm dụng băng thông hay tấn công từ chối dịch vụ, ZooKeeper phải được khóa chặt, vì tính sẵn sàng của broker phụ thuộc vào tính sẵn sàng của ZooKeeper và tính toàn vẹn của metadata lưu trong đó.",
    k: [
      "Security protocol cùng bootstrap server xác định listener mà client dùng",
      "Mỗi listener có thiết lập bảo mật riêng nên metadata chỉ trả endpoint của cùng listener đó",
      "Bảo đảm phụ thuộc vào khóa chặt ZooKeeper là tính sẵn sàng (availability)",
      "Lý do: broker phụ thuộc vào tính sẵn sàng của ZooKeeper và tính toàn vẹn của metadata trong đó",
    ],
  },
  "kf-w8-2": {
    a: "Bản triển khai mặc định dùng cấu hình JAAS của broker làm kho mật khẩu: toàn bộ username và password của client được ghi vào đó dưới dạng các login option, trên mọi broker. Không an toàn vì mật khẩu của tất cả người dùng nằm ngay trong file cấu hình của từng broker thay vì trong một kho mật khẩu được bảo vệ; không linh hoạt vì mỗi lần thêm hoặc xóa một người dùng thì tất cả broker phải khởi động lại. Trong production nên dùng một server callback handler tùy biến để tích hợp broker với máy chủ mật khẩu an toàn của bên thứ ba, cách này cũng cho phép xoay vòng mật khẩu. Còn **delegation token** mượn cơ chế SASL/SCRAM: client authentication với token identifier làm username và HMAC của token làm password, nên broker phải bật ít nhất một cơ chế SCRAM.",
    k: [
      "Mọi mật khẩu client nằm trong cấu hình JAAS của từng broker, không phải kho mật khẩu an toàn",
      "Thêm hoặc xóa một người dùng thì phải khởi động lại tất cả broker",
      "Delegation token authentication qua SASL/SCRAM",
      "Token identifier làm username, HMAC của token làm password",
    ],
  },
  "kf-w8-3": {
    a: "Producer idempotent không dùng transaction cần thêm `Cluster:IdempotentWrite`, ACL áp cho request `InitProducerId` và các request `Produce` idempotent. Producer có transaction thì không cần quyền này mà cần `TransactionalId:Write` trên transactional ID, cùng `Group:Read` nếu commit offset. Về xoay vòng khóa, việc consume phải được hỗ trợ bằng cả khóa cũ lẫn khóa mới trong suốt thời gian retention của các message đã mã hóa bằng khóa cũ. Với topic dùng compaction, message mã hóa bằng khóa cũ có thể được giữ lại rất lâu vì chúng không hết hạn theo thời gian, nên khóa cũ không thể sớm bỏ đi và có thể phải mã hóa lại các message cũ. Trong lúc mã hóa lại, producer và consumer phải offline để tránh xung đột với các message mới hơn.",
    k: [
      "Cần thêm `Cluster:IdempotentWrite`",
      "Quyền này chỉ dành cho producer idempotent không dùng transaction",
      "Topic compaction giữ message mã hóa bằng khóa cũ rất lâu, có thể phải mã hóa lại",
      "Khi mã hóa lại message cũ, producer và consumer phải offline để tránh xung đột",
    ],
  },
  "kf-w8-4": {
    a: "Authorizer ghi mọi thao tác **bị từ chối** ở mức `INFO` và mọi thao tác **được cho phép** ở mức `DEBUG`, nên khi logger `kafka.authorizer.logger` để ở `INFO` thì chỉ thấy các lần từ chối. Cảnh báo vì thế nên dựng trên log authorization thất bại, kết hợp với metric đếm số lần authentication thất bại, để phát hiện hoạt động đáng ngờ; muốn có dấu vết kiểm toán về ai đã được phép làm gì thì phải chủ động hạ logger đó xuống `DEBUG` và chấp nhận lượng log lớn hơn. Mã hóa đĩa chỉ bảo vệ dữ liệu ở trạng thái nghỉ, chẳng hạn khi đĩa bị đánh cắp. Dữ liệu vẫn ở dạng chưa mã hóa trong bộ nhớ của broker và có thể xuất hiện trong heap dump; quản trị viên có quyền truy cập trực tiếp vào đĩa đọc được các dump đó cũng như các Kafka log. Muốn quản trị viên nền tảng hay nhà cung cấp cloud không đọc được thì cần mã hóa đầu-cuối ở phía client.",
    k: [
      "Bị từ chối ghi ở `INFO`, được cho phép chỉ ghi ở `DEBUG`: mức `INFO` chỉ thấy lần từ chối",
      "Cảnh báo dựng trên authorization và authentication thất bại; muốn thấy thao tác được phép phải bật `DEBUG`",
      "Dữ liệu chưa mã hóa trong bộ nhớ broker có thể lọt vào heap dump mà quản trị viên đọc được trên đĩa",
      "Cần mã hóa đầu-cuối để quản trị viên nền tảng và nhà cung cấp cloud không truy cập được dữ liệu",
    ],
  },
  "kf-w9-1": {
    a: "Lệnh `--delete` chỉ đánh dấu topic để xóa. Phần việc thật do controller điều phối: nó thông báo cho các broker về việc xóa đang chờ khi xong các tác vụ hiện có, rồi broker mới vô hiệu hóa metadata của topic và xóa file khỏi đĩa, nhanh hay chậm tùy lượng dữ liệu. Lệnh trả về mà không có phản hồi nào cho biết việc xóa đã hoàn tất, nên phải tự xác nhận bằng `--list` hoặc `--describe` để thấy topic không còn trong cluster, và chỉ nên xóa một hai topic mỗi lần rồi chờ xong mới xóa tiếp. Còn số partition thì không thể giảm: xóa một partition là xóa luôn phần dữ liệu nằm trong đó, gây thiếu nhất quán từ góc nhìn client, và phân phối lại dữ liệu sang các partition còn lại thì rất khó và làm message sai thứ tự. Vì vậy sách khuyên xóa topic rồi tạo lại, hoặc nếu không xóa được thì tạo phiên bản mới như `my-topic-v2` và chuyển toàn bộ lưu lượng produce sang đó.",
    k: [
      "Lệnh xóa chỉ đánh dấu topic; controller báo các broker rồi broker mới xóa metadata và file",
      "Không có phản hồi báo xong: phải kiểm tra bằng `--list` hoặc `--describe`",
      "Không thể giảm partition: xóa partition làm mất dữ liệu và gây thiếu nhất quán với client",
      "Phân phối lại dữ liệu làm sai thứ tự message, nên tạo topic mới và chuyển lưu lượng produce sang",
    ],
  },
  "kf-w9-2": {
    a: "Theo sách, thêm tham số `--topic` vào chính lệnh `--delete` của `kafka-consumer-groups.sh` (công cụ hiện hành dùng `--delete-offsets` kèm `--group` và `--topic`); không có `--topic` thì lệnh xóa toàn bộ group cùng mọi offset đã lưu. Muốn xóa cả group thì mọi consumer trong group phải được tắt trước, nếu không lệnh báo lỗi group chưa rỗng và không làm gì cả. Về cấu hình, `--describe` của `kafka-configs.sh` chỉ hiển thị các giá trị **ghi đè** của topic, không bao gồm cấu hình mặc định của cluster. Một topic không có override retention sẽ không hiện dòng nào về retention, dù nó vẫn đang chạy với giá trị mặc định đặt trong file cấu hình tĩnh của broker. Phải nắm cấu hình mặc định của cluster bằng đường khác rồi ghép với phần override.",
    k: [
      "Thêm `--topic` để chỉ xóa offset của topic đó (bản hiện hành: `--delete-offsets --group … --topic …`)",
      "`--describe` cấu hình chỉ hiện giá trị ghi đè của topic, không hiện mặc định của cluster",
      "Topic không có override thì chạy theo mặc định của broker, phải biết giá trị đó từ nguồn khác",
    ],
  },
  "kf-w9-3": {
    a: "`--cancel` được thiết kế để khôi phục tập replica về trạng thái trước khi thao tác gán lại bắt đầu. Nếu việc gán lại đang nhằm rút replica khỏi một broker đã chết hoặc đang quá tải, hủy nó nghĩa là đưa replica quay về chính broker đó, tức trạng thái không mong muốn; thêm nữa, không có gì bảo đảm tập replica được khôi phục giữ đúng thứ tự cũ, mà thứ tự quyết định preferred leader. Còn trước khi gỡ một broker, khởi động lại nó là cách đơn giản để dời hết leadership đi: khi broker chuẩn bị tắt, leadership của mọi partition trên nó chuyển sang các broker khác. Nhờ vậy lưu lượng replication của việc gán lại được phân phối tới nhiều broker thay vì dồn lên một leader, cải thiện hiệu năng gán lại và giảm ảnh hưởng lên cluster. Nếu việc gán lại leader tự động đang bật, nên tạm tắt nó để leadership không quay về broker này.",
    k: [
      "`--cancel` khôi phục tập replica về trạng thái trước khi gán lại",
      "Nếu đang rút replica khỏi broker chết hoặc quá tải thì replica quay về đó; thứ tự replica cũng không được bảo đảm",
      "Khởi động lại broker làm toàn bộ leadership của nó chuyển sang broker khác",
      "Lưu lượng replication khi gán lại được chia cho nhiều broker; nên tạm tắt gán lại leader tự động",
    ],
  },
  "kf-w9-4": {
    a: "Xóa znode `/admin/delete_topic/<topic>` chỉ gỡ yêu cầu xóa đang chờ trong ZooKeeper, trong khi controller có thể vẫn giữ yêu cầu đó trong cache của mình và đưa việc xóa trở lại hàng đợi. Buộc di chuyển controller ngay sau đó, bằng cách xóa znode của controller trong ZooKeeper (sách ghi `/admin/controller`; trên cluster thật là `/controller`), làm controller hiện tại từ nhiệm, và controller mới không còn mang yêu cầu nào được cache. Trong quy trình xóa thủ công bốn bước (tắt tất cả broker, gỡ đường dẫn `/brokers/topics/<topic>` trong ZooKeeper, gỡ các thư mục partition khỏi thư mục log trên mỗi broker, khởi động lại tất cả broker), bỏ sót bước ba thì dữ liệu vẫn nằm lại trên đĩa: metadata đã mất nhưng các thư mục `<topic>-<int>` vẫn còn nguyên trên từng broker.",
    k: [
      "Controller có thể còn giữ yêu cầu xóa trong cache và đưa việc xóa lại vào hàng đợi",
      "Di chuyển controller bằng cách xóa znode controller (`/controller`) để không còn yêu cầu được cache",
      "Bước giữ dữ liệu trên đĩa nếu bỏ sót: gỡ các thư mục partition `<topic>-<int>` trên mỗi broker",
      "Quy trình thủ công đòi tắt tất cả broker trước khi đụng tới ZooKeeper",
    ],
  },
  "kf-w10-1": {
    a: "SLI tốt nên dựa trên bộ đếm các sự kiện nằm trong ngưỡng của SLO, tức mỗi sự kiện được kiểm tra riêng xem có đạt ngưỡng hay không. Metric dạng quantile không làm được điều đó: nó chỉ nói 90% sự kiện nằm dưới một giá trị nào đó, mà không cho phép kiểm soát giá trị đó là bao nhiêu, nên không đếm được số sự kiện đạt đúng ngưỡng đã cam kết. Bucket thay thế bằng cách gộp giá trị vào các nhóm có ranh giới cố định, ví dụ dưới 10 ms, 10–50 ms, 50–100 ms: đặt ranh giới trùng với ngưỡng SLO thì số sự kiện trong các bucket chính là bộ đếm cần có, đồng thời cho thấy phân bố khi chưa chắc ngưỡng nào là tốt. Còn cảnh báo đặt thẳng trên SLO thì khi nó nổ là đã hoạt động ngoài SLO rồi, và SLO vốn đo trên khung thời gian dài như một tuần. Cách tốt hơn là cảnh báo theo **tốc độ đốt** hạn mức SLO trong khung thời gian đó.",
    k: [
      "SLI tốt là bộ đếm sự kiện đạt ngưỡng SLO, kiểm từng sự kiện",
      "Quantile chỉ cho biết 90% sự kiện dưới một giá trị nào đó, không kiểm soát được giá trị ấy",
      "Bucket có ranh giới đặt đúng ngưỡng SLO cho phép đếm sự kiện trong ngưỡng và thấy phân bố",
      "Cảnh báo SLO nổ thì đã vi phạm rồi; nên cảnh báo theo tốc độ đốt hạn mức SLO",
    ],
  },
  "kf-w10-2": {
    a: "Mỗi thời điểm chỉ được có đúng một broker báo giá trị 1. Hai broker cùng báo 1 nghĩa là một controller thread lẽ ra đã phải thoát thì lại bị kẹt, và cách khắc phục là khởi động lại ít nhất cả hai broker đó. Tắt an toàn thường thất bại vì khi có một controller thừa, các tác vụ quản trị cần controller điều phối, như di chuyển partition, không thực thi đúng được, nên thường phải buộc dừng broker thay vì tắt bình thường. Về bytes out, metric này tính cả lưu lượng replica chứ không chỉ lưu lượng consumer đọc ra. Nếu mọi topic có replication factor 2, mỗi byte ghi vào leader được follower fetch đúng một lần, nên bytes out bằng bytes in ngay cả khi không có consumer client nào; có một consumer đọc toàn bộ message thì bytes out mới gấp đôi bytes in.",
    k: [
      "Hai controller nghĩa là một controller thread bị kẹt; phải khởi động lại ít nhất cả hai broker",
      "Có controller thừa thì tắt an toàn thường trục trặc, phải buộc dừng broker",
      "Bytes out bao gồm cả lưu lượng replica do follower fetch",
      "Với replication factor 2 và không có consumer nào, bytes out đã bằng bytes in",
    ],
  },
  "kf-w10-3": {
    a: "Theo từng broker, `request-latency-avg` khá ổn định miễn là việc gom batch message ổn định, nên một thay đổi của nó chỉ ra được vấn đề với kết nối tới đúng broker đó. `outgoing-byte-rate` theo từng broker thì biến thiên theo việc broker ấy đang làm leader cho những partition nào: leadership dịch chuyển là lưu lượng tới từng broker đổi theo, nên giá trị đáng lẽ phải có của nó thay đổi nhanh theo trạng thái cluster và khó đặt ngưỡng. Về throttle, broker không dùng mã lỗi trong response để báo client đang bị điều tiết mà chỉ giữ response lại lâu hơn, nên cách duy nhất để ứng dụng nhận ra là theo dõi `produce-throttle-time-avg` và `fetch-throttle-time-avg`. Quota không bật mặc định, nhưng giám sát hai metric này là an toàn dù có dùng quota hay không, và vì quota có thể được bật về sau nên bắt đầu giám sát từ đầu dễ hơn là thêm metric sau này.",
    k: [
      "`request-latency-avg` ổn định khi việc gom batch ổn định và vẫn lộ vấn đề kết nối tới một broker",
      "`outgoing-byte-rate` theo broker đổi theo việc broker đó làm leader cho partition nào",
      "Broker không trả mã lỗi khi throttle, chỉ giữ response lại, nên phải xem metric throttle time",
      "Quota có thể được bật về sau; giám sát sẵn từ đầu dễ hơn thêm metric sau",
    ],
  },
  "kf-w10-4": {
    a: "SLO mô tả người dùng của dịch vụ có hài lòng hay không, nên SLI phải đo trải nghiệm của client chứ không phải cảm nhận của chính broker. Broker không thể báo cáo liệu client có sử dụng được cluster đúng cách hay không; một hệ thống giám sát đầu-cuối như Xinfra Monitor thì đứng ở vị trí của client, liên tục produce và consume trên một topic trải khắp mọi broker, và trả lời thẳng hai câu hỏi: có produce được không, có consume được không, kèm tổng độ trễ từ lúc produce tới lúc consume. Thiếu nó, dấu hiệu duy nhất còn lại là metric của các producer và consumer thật, và độ trễ tăng trở thành trò đoán mò giữa lỗi của client, của mạng hay của Kafka. Với người vận hành cluster mà không vận hành client, điều đó nghĩa là phải giám sát cả tất cả các client nữa.",
    k: [
      "SLI nên đo từ góc nhìn client, bên ngoài broker, vì SLO nói về trải nghiệm người dùng",
      "Broker không thể tự báo client có dùng được cluster hay không",
      "Giám sát đầu-cuối trả lời: produce được không, consume được không, độ trễ đầu-cuối bao nhiêu",
      "Thiếu nó, người vận hành cluster phải giám sát cả mọi client và đoán lỗi nằm ở client, mạng hay Kafka",
    ],
  },
  "kf-w11-1": {
    a: "Processing time là thời điểm ứng dụng stream processing nhận được event để tính toán, có thể sau khi event xảy ra vài mili giây, vài giờ hoặc vài ngày. Nó gán những timestamp khác nhau cho cùng một event tùy vào lúc mỗi ứng dụng tình cờ đọc event đó, thậm chí khác nhau giữa hai thread trong cùng một ứng dụng, nên kết quả không lặp lại được; sách gọi nó là rất không đáng tin cậy và tốt nhất nên tránh. Event time và log append time thì cố định sau khi record được tạo. Với cửa hàng giày, table là view đã materialize cho biết trạng thái hiện tại: kho còn 299 đôi giày đỏ, đã thu được bao nhiêu tiền. Những câu hỏi về chuyện đã diễn ra thì chỉ stream trả lời được: cửa hàng bận rộn đến mức nào (hôm nay có bốn event khách hàng), hay vì sao giày xanh dương bị trả lại, vì chúng cần chuỗi event chứ không phải kết quả cuối cùng.",
    k: [
      "Processing time gán timestamp khác nhau cho cùng một event tùy lúc ứng dụng hay thread đọc nó",
      "Vì thế nó rất không đáng tin cậy; event time là thời gian quan trọng nhất",
      "Table cho trạng thái hiện tại: tồn kho, doanh thu tới giờ",
      "Chỉ stream trả lời được: cửa hàng bận rộn ra sao, vì sao giày xanh dương bị trả lại",
    ],
  },
  "kf-w11-2": {
    a: "Giai đoạn một đã làm phần nặng trên từng instance bằng local state: tính mức tăng giảm hằng ngày cho mỗi mã cổ phiếu. Topic trung gian vì thế chỉ chứa một bản tóm tắt mỗi ngày cho mỗi mã, nhỏ hơn nhiều và lưu lượng thấp hơn đáng kể so với các topic chứa chính các giao dịch, nên một partition do một instance duy nhất đọc vẫn kham nổi. Một partition cũng là điều bắt buộc về mặt logic, vì instance đó phải thấy toàn bộ dữ liệu mới chọn ra được 10 cổ phiếu hàng đầu. Khi một event đến muộn làm kết quả của một aggregation window phải cập nhật, Kafka Streams không sửa record cũ mà ghi thêm một kết quả mới cho chính window đó vào result topic. Result topic thường là `compacted topic`, chỉ giữ giá trị mới nhất cho mỗi key, nên kết quả mới thay thế kết quả trước đó một cách hiệu quả.",
    k: [
      "Topic trung gian chỉ chứa tóm tắt hằng ngày cho mỗi mã, nhỏ và ít lưu lượng hơn nhiều so với topic giao dịch",
      "Một instance đọc một partition mới thấy toàn bộ dữ liệu để tính top 10",
      "Event đến muộn: Kafka Streams ghi một kết quả mới cho aggregation window đó",
      "Result topic là compacted topic nên bản mới nhất theo key thay thế kết quả cũ",
    ],
  },
  "kf-w11-3": {
    a: "Một phép join cần dữ liệu từ một partition của mỗi stream trước khi phát ra kết quả, và Kafka Streams giải quyết bằng cách gán tất cả partition cần cho phép join vào cùng một task, để task đó tự consume và join một cách độc lập. Muốn vậy thì các record cùng join key ở mọi topic phải nằm ở partition cùng số: các topic phải có cùng số lượng partition và cùng được partition theo join key, nếu không task sẽ không gặp đủ hai phía của cùng một key. Về failover, phần tệ nhất là khôi phục state: thread tiếp nhận task phải đọc lại các topic nội bộ từ Kafka để làm nóng state store, và trong lúc đó việc xử lý trên tập con dữ liệu ấy đứng yên. `standby replica` là những task làm bóng cho task đang hoạt động, giữ state hiện tại luôn nóng trên một server khác, nên khi failover chúng đã có state mới nhất và tiếp tục xử lý gần như không có downtime.",
    k: [
      "Mọi partition cần cho một phép join được gán vào cùng một task",
      "Vì vậy các topic phải cùng số partition và cùng được partition theo join key",
      "Đoạn chậm nhất khi failover là khôi phục state bằng cách đọc lại topic nội bộ, xử lý tạm dừng",
      "Standby replica giữ sẵn state nóng trên server khác nên tiếp quản gần như không downtime",
    ],
  },
  "kf-w11-4": {
    a: "Stream processing là xử lý liên tục và nonblocking, sinh ra để lấp khoảng giữa request-response và batch: nhanh hơn nhiều so với chờ batch kế tiếp, nhưng không nhằm bảo đảm một phản hồi cụ thể trong vòng vài mili giây. Bài toán đòi hành động ở mức vài mili giây thường hợp với các pattern request-response hơn; nếu vẫn chắc chắn muốn stream processing thì phải chọn hệ thống hỗ trợ mô hình latency thấp theo từng event, không phải hệ thống tập trung vào microbatch. Về local store, microservice bất đồng bộ cần nó đóng vai **cache hoặc materialized view** của dữ liệu microservice, đi kèm khả năng change capture để đưa thay đổi từ upstream vào local state và sự tích hợp tốt với message bus. Engine phân tích phức tạp cũng cần local store tốt, nhưng để phục vụ các phép aggregation, window và join nâng cao vốn khó triển khai bằng cách khác.",
    k: [
      "Bài toán vài mili giây thường hợp với pattern request-response hơn stream processing",
      "Nếu vẫn dùng streams: chọn hệ thống latency thấp theo từng event, không phải microbatch",
      "Microservice cần local store làm cache hoặc materialized view, kèm change capture từ upstream",
      "Engine phân tích cần local store cho aggregation, window và join nâng cao",
    ],
  },
};
