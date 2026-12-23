// Đáp án mẫu cho câu tự kiểm — roadmap PostgreSQL chuyên sâu (postgres).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "postgres/intro": {
    a: "`postmaster` lắng nghe kết nối đến và sinh một **backend process** riêng cho mỗi client; backend này xác thực, rồi nhận câu SQL dạng văn bản, phân tích, tối ưu, thực thi và trả kết quả. Backend dùng bộ nhớ riêng của nó để cache các bảng catalog, prepared statement và kết quả trung gian. Dữ liệu được đọc và sửa qua **buffer cache**, phần chiếm phần lớn shared memory do `postmaster` cấp phát cho mọi tiến trình; bên dưới còn cache của hệ điều hành nên có hiện tượng cache kép. Thay đổi được ghi vào WAL, còn việc đưa xuống đĩa do các tiến trình nền đảm nhận: wal writer ghi WAL, writer flush dirty page, checkpointer làm checkpoint, autovacuum dọn dữ liệu cũ. Vì mỗi kết nối là một tiến trình tốn RAM nên khi nhiều client thường cần connection pooling bên ngoài như PgBouncer.",
    k: [
      "`postmaster` nhận kết nối và sinh một backend process cho mỗi client",
      "Backend parse, tối ưu, thực thi truy vấn; có bộ nhớ riêng cho catalog cache, prepared statement",
      "Dữ liệu đi qua buffer cache trong shared memory, phía dưới còn cache của hệ điều hành",
      "Tiến trình nền: wal writer, writer, checkpointer, autovacuum lo việc ghi xuống đĩa và dọn dẹp",
    ],
  },
  "postgres/rebuild": {
    a: "`VACUUM` thường chạy song song với các tiến trình khác: bảng vẫn đọc và ghi bình thường (nó giữ lock `Share Update Exclusive`), và nó chỉ dọn dead tuple cùng index entry tương ứng để chỗ trống trong page được dùng lại, hiếm khi giảm được số page. `VACUUM FULL` giữ lock `Access Exclusive`, chặn hoàn toàn cả đọc lẫn ghi trong suốt thời gian chạy, và xây dựng lại từ đầu bảng cùng mọi index của nó với dữ liệu đóng gói dày đặc nhất; trong lúc đó file cũ và file mới cùng tồn tại nên cần nhiều đĩa trống. Chỉ đáng dùng khi file đã phình to đến mức tỷ lệ dữ liệu hữu ích xuống dưới mức hợp lý (ước lượng bằng `pgstattuple`) và chấp nhận được thời gian gián đoạn; nó không dành để chạy thường xuyên. Hệ thống cần sẵn sàng cao nên dùng `pg_repack`, vốn chỉ cần exclusive lock ngắn ở đầu và cuối.",
    k: [
      "`VACUUM` thường: không chặn đọc/ghi, dọn dead tuple để tái dùng chỗ trong page, hiếm khi thu nhỏ file",
      "`VACUUM FULL`: lock `Access Exclusive` chặn cả đọc lẫn ghi, xây dựng lại toàn bộ bảng và index sang file mới",
      "Cần đĩa trống cho cả file cũ lẫn file mới trong lúc xây dựng lại",
      "Chỉ dùng khi bảng phình nặng và chịu được gián đoạn; nếu không thì dùng `pg_repack`",
    ],
  },
  "postgres/locksmore": {
    a: "**Advisory lock** dùng khi ứng dụng cần logic lock riêng trên một tài nguyên không tương ứng với đối tượng nào của cơ sở dữ liệu: tài nguyên được gán một ID số (ví dụ `hashtext` của tên) rồi khóa bằng nhóm hàm `pg_advisory_*`. PostgreSQL không bao giờ tự giành loại lock này, và nó chỉ có tác dụng khi mọi tiến trình cùng tuân theo quy ước; mặc định lock giữ đến hết phiên và phải nhả tường minh, biến thể `xact` giữ đến hết transaction. **Spinlock** bảo vệ vài ô nhớ trong vài chu kỳ CPU, dựa trên lệnh CPU nguyên tử, chỉ có chế độ exclusive, tiến trình chờ bằng cách busy-wait trong vòng lặp và không có instrumentation. **Lightweight lock** được giữ trong thời gian xử lý cả một cấu trúc dữ liệu, có thể lâu hơn khi bảo vệ I/O, có hai chế độ exclusive và shared, và quan sát được. Cả hai đều không có cơ chế phát hiện deadlock.",
    k: [
      "Advisory lock: lock do ứng dụng tự điều khiển cho tài nguyên không phải đối tượng database, qua `pg_advisory_*`",
      "Chỉ hiệu lực nếu mọi tiến trình cùng tuân theo; mặc định giữ đến hết phiên, `xact` đến hết transaction",
      "Spinlock: rất ngắn, chỉ exclusive, busy-wait bằng lệnh CPU nguyên tử, không quan sát được",
      "Lightweight lock: có shared và exclusive, giữ lâu hơn (cả I/O), có instrumentation; đều không dò deadlock",
    ],
  },
  "postgres/plandrill": {
    a: "Khác biệt nằm trước hết ở node truy cập bảng: trước khi có index thường là `Seq Scan` kèm `Filter` loại bỏ phần lớn số dòng; sau khi thêm index phù hợp, node đó thành `Index Scan`, `Index Only Scan` hoặc cặp `Bitmap Index Scan` và `Bitmap Heap Scan`, với điều kiện chuyển từ `Filter` sang `Index Cond`. Các node phía trên có thể đổi theo: node `Sort` biến mất nếu index đã trả dòng đúng thứ tự, và phép join có thể chuyển từ `Hash Join` sang `Nested Loop` với index scan ở phía inner. Nên so hai kế hoạch bằng `EXPLAIN (ANALYZE, BUFFERS)` để đối chiếu số dòng ước lượng với số dòng thực và số page đã đọc, chứ không chỉ nhìn cost. Nếu kế hoạch không đổi thì lý do thường là truy vấn lấy tỉ lệ dòng quá lớn, correlation thấp hoặc điều kiện không khớp operator class của index.",
    k: [
      "Node truy cập đổi từ `Seq Scan` + `Filter` sang `Index Scan`, `Index Only Scan` hoặc `Bitmap Heap Scan`",
      "Điều kiện chuyển từ `Filter` sang `Index Cond`; có thể mất node `Sort` hoặc đổi phương pháp join",
      "So sánh bằng `EXPLAIN (ANALYZE, BUFFERS)`: số dòng ước lượng so với thực tế, số page đã đọc",
    ],
  },
  "postgres/hashgin": {
    a: "**GIN** hợp với các kiểu dữ liệu không nguyên tử, tức một giá trị được tạo thành từ nhiều phần tử: tài liệu `tsvector` gồm các lexeme trong tìm kiếm toàn văn, mảng, `jsonb`, và chuỗi văn bản tách thành trigram. Nó là inverted index: chỉ đánh chỉ mục từng phần tử và ánh xạ mỗi phần tử tới mọi giá trị chứa nó, giống phần chỉ mục cuối sách. **BRIN** nhỏ vì không lưu TID của từng dòng mà chỉ giữ một bản tóm tắt cho mỗi range gồm nhiều page (`pages_per_range` mặc định 128), đơn giản nhất là giá trị nhỏ nhất và lớn nhất. Cách đó chỉ hiệu quả với giả định dữ liệu có tính cục bộ: các giá trị lưu gần nhau thì tương tự nhau, tức correlation cao giữa vị trí vật lý của dòng và thứ tự logic của giá trị. Khi tìm, BRIN chỉ loại các range chắc chắn không khớp và trả phần còn lại dưới dạng lossy bitmap, nên mọi dòng trong đó phải được kiểm tra lại.",
    k: [
      "GIN: giá trị phức hợp gồm nhiều phần tử như `tsvector`, mảng, `jsonb`, trigram; là inverted index theo phần tử",
      "BRIN không lưu TID, chỉ lưu tóm tắt (min/max) cho mỗi range page, mặc định 128 page",
      "Giả định: giá trị gần nhau về vật lý thì tương tự nhau, correlation cao với thứ tự lưu trữ",
      "BRIN chỉ lọc bỏ range không khớp, kết quả là lossy bitmap phải kiểm tra lại",
    ],
  },
};
