// Đáp án mẫu cho câu tự kiểm — roadmap JPA và Hibernate (jpa).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "jpa/integrate": {
    a: "Bản thân `EntityManager` không an toàn với đa luồng; thứ được tiêm vào field đánh dấu `@PersistenceContext` không phải một entity manager thật mà là một **proxy an toàn với đa luồng** do container tạo. Bean singleton chỉ giữ đúng một proxy, còn mỗi lời gọi trên proxy được chuyển tới entity manager thật gắn với transaction đang chạy trên thread hiện tại, nên mỗi thread làm việc với persistence context của riêng nó. Với kiểu mặc định `PersistenceContextType.TRANSACTION`, persistence context sống theo transaction và object trả về trở thành detached khi transaction kết thúc; kiểu `EXTENDED` giữ persistence context cho toàn bộ vòng đời của bean.",
    k: [
      "`EntityManager` thật không thread-safe; thứ được tiêm qua `@PersistenceContext` là một proxy thread-safe",
      "Proxy chuyển mỗi lời gọi tới entity manager gắn với transaction của thread hiện tại",
      "Mặc định kiểu `TRANSACTION`: hết transaction thì entity thành detached; `EXTENDED` giữ context theo vòng đời bean",
    ],
  },
  "jpa/drill": {
    a: "Câu trả lời phải là hai con số đo được trên cùng một request, kiểu 41 câu trước và 2 câu sau, chứ không phải cảm giác nhanh hơn. Đếm bằng cách bật `spring.jpa.properties.hibernate.generate_statistics=true` kèm log SQL, hoặc gắn p6spy hay datasource-proxy để log và đếm số câu SQL của từng request. Dấu hiệu N+1 trong log là một câu SELECT cha theo sau bởi N câu SELECT con giống hệt nhau chỉ khác id. Sau khi sửa bằng `join fetch`, `@EntityGraph` hoặc `hibernate.default_batch_fetch_size` (với cỡ 20 thì N+1 còn khoảng N/20+1), đếm lại đúng endpoint đó và đo kèm latency trước, sau. Cần soát thêm bẫy mới: `join fetch` hai collection cùng lúc gây `MultipleBagFetchException`, `join fetch` kèm phân trang khiến Hibernate phân trang trong bộ nhớ.",
    k: [
      "Nêu được số câu SQL mỗi request trước và sau, đo trên cùng endpoint, kèm latency",
      "Đếm bằng `hibernate.generate_statistics` cộng log SQL, hoặc p6spy / datasource-proxy",
      "Nhận ra N+1: một SELECT cha và N SELECT con giống nhau chỉ khác id",
      "Biết cách đã sửa (`join fetch`, `@EntityGraph`, batch fetch size) và bẫy đi kèm",
    ],
  },
  "jpa/test": {
    a: "Test repository nên chạy trên chính loại database mà production dùng, trong sách là MySQL. Kiểm thử persistence thuộc mức integration: nó ghép code với database và phụ thuộc vào cách database đó hoạt động. Sách dùng Spring profile để tách hai cấu hình: profile `dev` trỏ vào H2 in-memory để lập trình viên chạy test nhanh, profile `prod` trỏ vào MySQL để test chạy trong môi trường thật. H2 có thể cho xanh giả vì nó là một engine khác, chạy với dialect khác (`H2Dialect` thay cho `MySQL8Dialect`): câu SQL Hibernate sinh ra, kiểu dữ liệu, SQL native và hành vi ràng buộc hay khoá không giống database thật, nên test qua trên H2 chưa chứng minh được gì về MySQL. H2 chỉ hợp cho vòng phản hồi nhanh; kết luận phải dựa trên lần chạy với database thật.",
    k: [
      "Chạy test trên cùng loại database với production (MySQL trong sách), vì test persistence là integration test",
      "H2 là engine khác với dialect khác: SQL sinh ra, kiểu dữ liệu, hành vi ràng buộc và khoá có thể khác",
      "Dùng Spring profile để đổi giữa H2 (nhanh, lúc phát triển) và database thật",
    ],
  },
  "jpa/jdbc": {
    a: "Spring Data JDBC bỏ phần phức tạp nhất của ORM kiểu JPA: không có session, không dirty tracking nên phải lưu entity một cách tường minh, không caching, không lazy loading nên entity hoặc được nạp trọn vẹn hoặc không nạp gì. Nó cũng không dùng JPQL và không khả chuyển: truy vấn viết bằng SQL thuần, đặc thù cho từng nhà cung cấp database; không tự sinh schema nên các lệnh DDL phải tự viết và chạy; quan hệ giữa entity chủ yếu do lập trình viên mô hình hoá qua thiết kế class. Đổi lại là một ORM đơn giản, ít phức tạp hơn mà vẫn theo các nguyên tắc của Spring: vẫn có entity, repository, suy dẫn truy vấn từ tên method và `@Query`, và không phải tự mở đóng kết nối hay xử lý ngoại lệ thủ công như JDBC kiểu cũ.",
    k: [
      "Bỏ: session, dirty tracking (phải lưu entity tường minh), caching, lazy loading",
      "Không JPQL, không khả chuyển, không tự sinh schema: SQL thuần theo từng database và DDL tự viết",
      "Được: ORM đơn giản, ít phức tạp hơn, vẫn có entity, repository, query method và `@Query`",
    ],
  },
};
