// Đáp án mẫu cho câu tự kiểm — roadmap Kafka (kafka).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "kafka/setup": {
    a: "Một topic được chia thành nhiều partition, và mỗi partition được nhân bản thành số replica bằng replication factor, đặt trên các broker khác nhau; trong đó một replica làm leader, các replica còn lại là follower. Partition là cách topic mở rộng quy mô trong cluster, nên số partition quyết định mức song song và throughput: mỗi partition luôn được consume trọn bởi một consumer duy nhất, do đó số partition là trần của số consumer hữu ích trong một group. Cách tính: lấy throughput mục tiêu của topic chia cho throughput một consumer xử lý được, ví dụ 1 GBps với consumer 50 MBps thì cần ít nhất 20 partition. Số partition chỉ tăng được chứ không giảm, và nếu gửi theo key thì thêm partition về sau rất khó, nên phải tính theo nhu cầu tương lai; nhưng cũng không nên quá nhiều vì mỗi partition tốn bộ nhớ trên broker, làm chậm cập nhật metadata và chuyển giao leadership.",
    k: [
      "Topic gồm nhiều partition; mỗi partition có số replica bằng replication factor trên các broker khác nhau, một leader",
      "Số partition quyết định mức song song: một partition chỉ một consumer trong group đọc, nên giới hạn throughput",
      "Ước lượng: throughput mục tiêu chia cho throughput mỗi consumer (1 GBps / 50 MBps = 20)",
      "Chỉ tăng được, không giảm; quá nhiều partition tốn tài nguyên broker và làm chậm chuyển giao leadership",
    ],
  },
  "kafka/admin": {
    a: "Nên làm bằng `AdminClient` những việc mà chính ứng dụng cần lúc chạy và những việc cần tự động hóa. Điển hình là kiểm tra topic đã tồn tại chưa rồi tạo ngay tại chỗ trước khi produce event đầu tiên, tạo topic theo nhu cầu dựa trên dữ liệu (ví dụ ứng dụng IoT gặp loại thiết bị mới), và xác nhận topic đang dùng có cấu hình đúng. Lý do là ứng dụng không còn phụ thuộc vào một quy trình tạo topic thủ công bên ngoài, không phải trông vào auto-create của cluster hay bắt lỗi `UNKNOWN_TOPIC_OR_PARTITION`. Operator và SRE cũng dùng nó để dựng công cụ và tự động hóa: quản lý cấu hình, khám phá consumer group, sửa offset đã commit để reset consumer khi xử lý sự cố. Cần nhớ API này bất đồng bộ và chỉ nhất quán cuối: `Future` hoàn tất khi controller đã cập nhật, nhưng chưa chắc mọi broker đã biết, nên `listTopics` ngay sau đó có thể chưa thấy topic vừa tạo.",
    k: [
      "Việc ứng dụng cần lúc chạy: kiểm tra và tạo topic theo nhu cầu, xác nhận cấu hình topic",
      "Lý do: bỏ phụ thuộc vào quy trình thủ công hay auto-create, xử lý được ngay trong luồng của ứng dụng",
      "SRE dùng để tự động hóa và xử lý sự cố: cấu hình, consumer group, reset offset",
      "`AdminClient` bất đồng bộ, nhất quán cuối: kết quả chưa chắc đã tới mọi broker",
    ],
  },
  "kafka/security": {
    a: "mTLS và SASL trả lời câu hỏi **authentication**: client này là ai. Với mTLS (listener dùng SSL và `ssl.client.auth=required`), broker kiểm chứng digital certificate của client trong TLS handshake, còn client kiểm chứng certificate của broker; TLS đồng thời mã hóa đường truyền. Với SASL, danh tính được chứng minh qua chuỗi challenge và response theo một cơ chế như GSSAPI (Kerberos), PLAIN, SCRAM hay OAUTHBEARER, và thường chạy trên TLS (`SASL_SSL`) để có cả mã hóa. Kết quả của bước này là một `KafkaPrincipal` gắn vào kết nối. ACL trả lời câu hỏi **authorization**: principal đó được phép làm thao tác nào trên tài nguyên nào; `AclAuthorizer` kiểm tra mọi request, ví dụ `User:Alice` có được ghi vào topic `customerOrders` hay không. Hai lớp đầu là hai cách xác thực, còn ACL luôn đứng sau và dựa trên danh tính đã xác thực.",
    k: [
      "mTLS: xác thực client (và broker) bằng certificate trong TLS handshake, kèm mã hóa đường truyền",
      "SASL: xác thực client bằng cơ chế như GSSAPI, PLAIN, SCRAM, OAUTHBEARER; thường chạy trên TLS",
      "Cả hai trả lời client là ai và gắn `KafkaPrincipal` vào kết nối",
      "ACL: principal được phép làm thao tác nào trên tài nguyên nào (authorization)",
    ],
  },
  "kafka/mirror": {
    a: "Active-active cho cả hai datacenter cùng produce và consume, nên phải xử lý việc dữ liệu được đọc và ghi bất đồng bộ ở hai nơi, điều mà active-standby (active-passive) không gặp vì chỉ một cluster phục vụ ứng dụng và mirroring đi một chiều. Thứ nhất là xung đột: hai event mâu thuẫn về cùng một đối tượng xuất hiện gần như cùng lúc ở hai datacenter, và ứng dụng ở cả hai phía cần quy tắc nhất quán để đi đến cùng một kết luận. Thứ hai, người dùng ghi ở datacenter này rồi đọc ở datacenter kia có thể chưa thấy event vừa ghi, nên thường phải gắn mỗi người dùng vào một datacenter. Thứ ba, mirroring hai chiều phải tránh vòng lặp mirror qua lại vô tận, thường bằng topic có tiền tố datacenter như `SF.users` và `NYC.users` hoặc record header. Đổi lại, active-standby lãng phí một cluster và failover của nó luôn kèm mất dữ liệu hoặc event trùng.",
    k: [
      "Xung đột khi cùng dữ liệu được ghi bất đồng bộ ở hai datacenter; cần quy tắc xử lý nhất quán",
      "Người dùng ghi ở nơi này, đọc ở nơi kia có thể chưa thấy dữ liệu; phải gắn người dùng vào một datacenter",
      "Mirroring hai chiều phải tránh vòng lặp vô tận: topic theo namespace datacenter hoặc record header",
      "Active-standby chỉ mirror một chiều nên không có các vấn đề này, nhưng lãng phí cluster và failover khó",
    ],
  },
  "kafka/drill": {
    a: "Còn tùy việc xử lý có **idempotent** hay không, và phải mặc định rằng xử lý lặp sẽ xảy ra. Kafka ở cấu hình thông thường chỉ bảo đảm at-least-once: nếu consumer xử lý xong nhưng crash hoặc bị rebalance trước khi commit offset, consumer nhận partition sẽ đọc lại từ offset đã commit gần nhất và xử lý lại các message ở giữa. Nếu handler có tác dụng cộng dồn như tăng bộ đếm, trừ kho, gửi email hay chèn dòng mới thì dữ liệu sai vì tác dụng bị nhân đôi. Dữ liệu không sai khi kết quả của lần xử lý thứ hai giống lần đầu: ghi kiểu upsert theo khóa, hoặc ghi ID của event vào một bảng như `processed_events` có khóa chính trong cùng transaction với nghiệp vụ, vấp khóa thì bỏ qua event. Nên commit offset sau khi xử lý chứ không phải trước, vì commit trước sẽ đổi rủi ro trùng lặp thành rủi ro mất message.",
    k: [
      "Xử lý lặp là bình thường với at-least-once: crash hoặc rebalance trước khi commit offset thì đọc lại",
      "Sai nếu handler không idempotent (cộng dồn, trừ kho, gửi email, insert mới)",
      "Đúng nếu idempotent: upsert theo khóa hoặc bảng event đã xử lý ghi cùng transaction với nghiệp vụ",
    ],
  },
  "kafka/outbox": {
    a: "Vì commit vào PostgreSQL và gửi Kafka là hai việc rời nhau trên hai hệ thống, không có transaction chung, nên một trong hai có thể thất bại dù nằm trong cùng một phương thức. Nếu commit DB xong rồi ứng dụng chết hoặc Kafka lỗi trước khi gửi được thì sự kiện mất, trong khi đơn đã tồn tại. Nếu gửi Kafka trước rồi transaction DB rollback thì có sự kiện về một thay đổi không hề xảy ra; và nếu gửi thành công nhưng ứng dụng không nhận được xác nhận rồi thử lại thì sự kiện bị trùng. **Outbox** giải quyết bằng cách INSERT event vào bảng `outbox` trong cùng transaction nghiệp vụ, không gọi `KafkaTemplate` trong transaction, rồi để một tiến trình khác (Debezium đọc WAL) đẩy sang Kafka. Cách này bảo đảm at-least-once chứ không phải đúng một lần, nên consumer vẫn phải idempotent, ví dụ bằng bảng `processed_events`.",
    k: [
      "Ghi DB và gửi Kafka là hai thao tác trên hai hệ thống, không nguyên tử với nhau",
      "Commit DB xong mà chưa gửi được thì mất sự kiện; gửi rồi mà DB rollback hoặc gửi lại thì thừa hay trùng",
      "Outbox: ghi event vào bảng `outbox` cùng transaction, tiến trình khác (Debezium CDC) đẩy sang Kafka",
      "Outbox chỉ cho at-least-once nên consumer phải idempotent",
    ],
  },
};
