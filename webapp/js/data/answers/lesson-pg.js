// Đáp án mẫu cho câu tự kiểm — track Đọc PostgreSQL 14 Internals (pg).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "pg-w1-1": {
    a: "`(v. 13)` cho biết thông tin trong đoạn đó có hiệu lực kể từ PostgreSQL 13; các phiên bản trước đó hoặc hoàn toàn không có tính năng được mô tả, hoặc dùng một cách triển khai khác (toàn bộ văn bản và ví dụ của sách áp dụng cho PostgreSQL 14). Khi minh hoạ thực thi đồng thời, các lệnh thuộc về hai phiên (session) khác nhau chạy đan xen: lệnh của phiên thứ hai được in thụt lề và đánh dấu bằng một đường kẻ dọc. Một phiên `psql` chỉ giữ được một transaction và chạy lần lượt từng lệnh, nên muốn tái hiện hai transaction cùng mở, cái này chờ hoặc không thấy thay đổi của cái kia, cần mở hai terminal `psql`.",
    k: [
      "Có hiệu lực từ PostgreSQL 13; bản cũ hơn không có tính năng đó hoặc triển khai khác",
      "Thí nghiệm đồng thời gồm hai phiên riêng; phiên thứ hai được in thụt lề kèm đường kẻ dọc",
      "Cần hai terminal `psql` để giữ hai transaction cùng mở và chạy đan xen",
    ],
  },
  "pg-w1-2": {
    a: "**Free space map** theo dõi không gian còn trống bên trong các page để nhanh chóng tìm ra page chứa được dữ liệu mới đang chèn. **Visibility map** dành hai bit cho mỗi page của bảng để biết page có cần vacuum hay freeze không (một bit cho page chỉ chứa row version hiện hành, một bit cho page chỉ chứa tuple đã freeze), đồng thời cho phép index-only scan. Visibility map chỉ có ở bảng vì index không dùng row versioning: dòng index không có `xmin`/`xmax` nên không mang thông tin visibility nào, việc kiểm tra visibility luôn thuộc về bảng. Với chiến lược `external`, giá trị dài được chuyển sang bảng TOAST riêng ở trạng thái không nén; chỉ `extended` mới nén trước khi chuyển.",
    k: [
      "Free space map: tìm page còn chỗ để chèn; visibility map: biết page nào cần vacuum/freeze, hỗ trợ index-only scan",
      "Index không có `xmin`/`xmax` (không row versioning) nên visibility map chỉ có ở bảng",
      "`external`: lưu trong bảng TOAST, không nén (khác `extended` có nén)",
    ],
  },
  "pg-w1-3": {
    a: "Tiến trình `startup` khôi phục hệ thống sau sự cố: khi server khởi động lại, nó phát lại write-ahead log để lấy lại những thay đổi còn nằm trong RAM mà chưa kịp xuống đĩa. Chuyển sang luồng hấp dẫn vì mô hình tiến trình hiện tại có nhược điểm: shared memory cấp phát tĩnh nên không đổi được kích thước các cấu trúc như buffer cache trong lúc chạy, thuật toán song song khó cài đặt và kém hiệu quả hơn mức có thể, session bị gắn chặt với tiến trình. Việc này chưa được làm vì luồng kéo theo thách thức về tính cô lập, tương thích hệ điều hành và quản lý tài nguyên, và nhất là đòi hỏi đại tu triệt để mã nguồn cùng nhiều năm làm việc, nên quan điểm bảo thủ vẫn chiếm ưu thế.",
    k: [
      "`startup` là tiến trình khôi phục sau sự cố",
      "Hấp dẫn vì: shared memory tĩnh, thuật toán song song khó và kém hiệu quả, session gắn chặt với tiến trình",
      "Chưa làm vì phải đại tu mã nguồn trong nhiều năm, kèm thách thức về cô lập, tương thích hệ điều hành, quản lý tài nguyên",
    ],
  },
  "pg-w1-4": {
    a: "Danh sách các tiến trình đang chạy bị quét rất thường xuyên (chẳng hạn mỗi lần tạo snapshot phải thu thập trạng thái của mọi session đang active), nên càng nhiều backend thì mỗi lần quét càng lâu, kể cả khi phần lớn backend đang rảnh; ngoài ra mỗi backend còn chiếm RAM cho cache catalog, prepared statement và dữ liệu khác. Về fork, bảng `UNLOGGED` có đủ các fork của bảng thường (main, free space map, visibility map) và thêm **initialization fork** với hậu tố `_init`, thứ mà bảng thường không có. Vì thao tác trên bảng unlogged không được ghi WAL, khi recovery PostgreSQL xoá mọi fork của nó và ghi đè main fork bằng initialization fork, tức để lại một bảng rỗng.",
    k: [
      "Danh sách tiến trình bị quét rất thường xuyên, càng dài càng tốn thời gian dù backend rảnh",
      "Bảng `UNLOGGED` có thêm initialization fork (`_init`); các fork main, fsm, vm giống bảng thường",
      "Khi recovery, main fork bị ghi đè bằng initialization fork nên bảng trở về rỗng",
    ],
  },
  "pg-w2-1": {
    a: "Theo bảng của chuẩn SQL, `Repeatable Read` chỉ còn cho phép phantom read trong bốn anomaly được nêu tên: lost update, dirty read và non-repeatable read đều bị cấm (các anomaly khác chưa được đặt tên thì vẫn có thể xảy ra, chỉ `Serializable` mới cấm tất cả). Lost update bị cấm ở mọi mức vì các mức của chuẩn được hình dung dựa trên lock theo giao thức two-phase locking: ngay ở mức thấp nhất `Read Uncommitted`, các dòng cần cập nhật đã bị khoá khi ghi (chỉ không khoá khi đọc) và lock được giữ tới khi transaction hoàn tất. Khác biệt giữa các mức nằm ở lượng lock khi đọc, còn lock khi ghi thì mức nào cũng có.",
    k: [
      "Repeatable Read chỉ còn cho phép phantom read trong bốn anomaly của bảng",
      "Chuẩn cấm lost update ở mọi mức, kể cả Read Uncommitted",
      "Lý do: các mức được định nghĩa theo lượng lock (2PL); dòng cần cập nhật bị khoá khi ghi ở mọi mức",
    ],
  },
  "pg-w2-2": {
    a: "`UPDATE` chạy hai giai đoạn: trước hết chọn các dòng theo điều kiện bằng snapshot của câu lệnh (chưa thấy thay đổi chưa commit, nên tổng của Bob vẫn là $1,000), sau đó cập nhật từng dòng và phải chờ dòng đang bị transaction khác khoá. Khi lock được nhả, nó **đọc lại** đúng dòng đó, và chỉ dòng đó: thay đổi đã commit không bị ghi đè (không lost update), nhưng điều kiện tổng hợp không được tính lại, nên Bob vẫn nhận lãi dù tổng chỉ còn $900. Các dòng được đọc từ những snapshot khác nhau, tức read skew. `Serializable` phát hiện anomaly bằng predicate lock mà chỉ transaction Serializable mới đặt và kiểm tra, nên khi trộn với mức khác nó lặng lẽ hoạt động như `Repeatable Read`; còn việc truy vấn Serializable không chạy được trên replica được sách nêu như một hạn chế của cách triển khai hiện tại.",
    k: [
      "UPDATE chọn dòng theo snapshot ban đầu, rồi chỉ đọc lại riêng dòng bị khoá sau khi chờ",
      "Không mất cập nhật nhưng điều kiện tổng hợp không được tính lại: dữ liệu đến từ các snapshot khác nhau (read skew)",
      "Trộn với mức khác thì Serializable lặng lẽ hoạt động như Repeatable Read vì transaction kia không đặt, không kiểm tra predicate lock",
      "Truy vấn ở mức Serializable không thực thi được trên replica",
    ],
  },
  "pg-w2-3": {
    a: "6 byte bị lãng phí do căn chỉnh theo biên bốn byte cho các cột `integer`: ở thứ tự `boolean`, `integer`, `boolean`, `integer`, sau mỗi cột `boolean` một byte phải đệm thêm ba byte để cột `integer` kế tiếp bắt đầu đúng biên, nên dòng dài 40 byte thay vì 34 (header 24 byte, hai `integer` 4 byte, hai `boolean` 1 byte); xếp hai `integer` lên trước thì hết phần đệm. Free space luôn là một khối liền nằm giữa mảng item pointer và các tuple vì PostgreSQL dùng địa chỉ gián tiếp: TID chỉ tới số hiệu pointer, pointer mới giữ offset thật của tuple. Nhờ vậy tuple có thể được dồn lại bên trong page mà không làm hỏng tham chiếu từ index, chỉ cần sửa pointer, nên không xảy ra phân mảnh page.",
    k: [
      "Phần đệm 6 byte là để căn các cột `integer` theo biên bốn byte (3 byte sau mỗi `boolean`)",
      "40 byte so với 34 byte khi đặt các cột `integer` trước `boolean`",
      "Free space là một khối liền giữa item pointer và tuple",
      "Địa chỉ gián tiếp qua item pointer cho phép di chuyển tuple trong page mà TID không đổi",
    ],
  },
  "pg-w2-4": {
    a: "Hai giá trị đó là cùng một transaction ID. UPDATE được thực hiện như xoá tuple hiện tại rồi chèn tuple mới, nên transaction cập nhật ghi ID của mình vào `xmax` của phiên bản cũ và vào `xmin` của phiên bản mới (778 trong ví dụ của sách); cả hai phiên bản vẫn nằm trong page và `ctid` của bản cũ trỏ sang bản mới. Subtransaction có ID riêng, lớn hơn ID của transaction chính, và chính ID đó được ghi vào `xmin` của các tuple nó tạo ra; nhưng đây chỉ là cơ chế nội bộ để quản lý riêng trạng thái từng phần trong CLOG khi dùng savepoint, còn số phận cuối cùng của subtransaction phụ thuộc vào transaction chính. `pg_current_xact_id()` vì thế vẫn trả về ID của transaction chính mà phiên đang chạy.",
    k: [
      "`xmax` của bản cũ = `xmin` của bản mới = ID của transaction thực hiện UPDATE",
      "UPDATE = xoá bản cũ + chèn bản mới; cả hai phiên bản cùng nằm trong page",
      "Subtransaction có ID riêng (ghi vào tuple, trạng thái riêng trong CLOG) nhưng `pg_current_xact_id()` trả về ID transaction chính",
    ],
  },
  "pg-w3-1": {
    a: "Không hiện ra. `xip_list` liệt kê các transaction còn đang active tại thời điểm tạo snapshot; thay đổi của một transaction chỉ được nhìn thấy nếu nó đã commit trước khi snapshot được tạo, nên tuple do transaction trong `xip_list` chèn bị coi là chưa tồn tại, dù ID của nó nằm trong khoảng giữa `xmin` và `xmax` của snapshot và dù sau đó nó có commit. Ở `Read Committed`, snapshot được tạo lại ở đầu mỗi câu lệnh, nên `SELECT` thứ hai thấy cả những gì các transaction khác vừa commit giữa hai lệnh và có thể trả kết quả khác. Ở `Repeatable Read`, snapshot được tạo một lần ở đầu câu lệnh đầu tiên và dùng tới hết transaction, nên hai `SELECT` nhìn cùng một trạng thái dữ liệu.",
    k: [
      "Không hiện: transaction trong `xip_list` còn active lúc tạo snapshot nên thay đổi của nó không được thấy",
      "Read Committed tạo snapshot mới ở đầu mỗi câu lệnh",
      "Repeatable Read tạo snapshot một lần ở câu lệnh đầu tiên và giữ tới hết transaction",
    ],
  },
  "pg-w3-2": {
    a: "Snapshot không chỉ là một mốc thời gian mà còn phải ghi lại trạng thái của mọi transaction tại thời điểm đó, trong khi hệ thống chỉ biết trạng thái hiện tại của transaction (trong `ProcArray`): nó biết transaction bắt đầu khi nào qua ID, còn thời điểm hoàn tất thì không được ghi nhận để dùng cho việc kiểm tra visibility. Một khi transaction đã hoàn tất, không thể biết tại một thời điểm trong quá khứ nó đang active hay chưa bắt đầu, nên không lọc được tuple nào thuộc snapshot đó dù tuple vẫn còn trong heap. Hai transaction BEGIN cùng lúc không bắt buộc có snapshot giống nhau; muốn ép thì dùng cơ chế xuất snapshot: một transaction gọi `pg_export_snapshot()`, transaction kia chạy `SET TRANSACTION SNAPSHOT` trước câu lệnh đầu tiên, ở mức `Repeatable Read` hoặc `Serializable`.",
    k: [
      "Hệ thống chỉ biết trạng thái hiện tại của transaction, không biết ai đang active tại một thời điểm đã qua",
      "Thiếu thông tin đó thì không dựng được snapshot quá khứ dù tuple còn trong heap",
      "BEGIN cùng lúc không đảm bảo cùng snapshot",
      "Dùng `pg_export_snapshot()` và `SET TRANSACTION SNAPSHOT` ở Repeatable Read hoặc Serializable",
    ],
  },
  "pg-w3-3": {
    a: "HOT chain chỉ dài ra khi phiên bản mới còn chỗ trong chính page chứa phiên bản cũ. Index chỉ trỏ tới đầu chuỗi, các phiên bản sau được tìm bằng cách lần theo chuỗi; giữ chuỗi trong một page nghĩa là duyệt cả chuỗi không bao giờ phải đọc thêm page khác nên không làm giảm hiệu năng, và page pruning (vốn chỉ làm việc trong một heap page) dọn được chuỗi. Khi page hết chỗ và pruning không giải phóng được gì, chuỗi bị cắt: phiên bản mới nằm ở page khác, tuple cuối của chuỗi cũ không được đặt bit `Heap Hot Updated` nên tham chiếu sang page kia không được dùng, và PostgreSQL phải thêm một index entry riêng trỏ tới tuple ở page mới. Từ đó index có hai entry cho cùng một dòng, mỗi entry trỏ tới đầu HOT chain của riêng nó.",
    k: [
      "Chuỗi chỉ dài ra trong page còn chỗ; duyệt chuỗi không bao giờ cần đọc page khác",
      "Index chỉ tham chiếu đầu chuỗi",
      "Khi tách, phải thêm một index entry mới trỏ tới tuple ở page khác (mỗi entry một đầu chuỗi)",
      "Tuple cuối chuỗi cũ không mang bit `Heap Hot Updated`",
    ],
  },
  "pg-w3-4": {
    a: "Giai đoạn **index vacuuming** bị bỏ qua: bảng chỉ có INSERT thì không chứa dead tuple, heap scan không ghi nhận gì vào mảng `tid` nên không có entry nào cần gỡ khỏi index (và heap vacuuming cũng không có tuple nào để loại). Khi đó index chỉ bị quét bắt buộc một lần ở cuối, trong một giai đoạn riêng gọi là index cleanup. Con số N trong `oldest xmin: N` là database horizon mà `VACUUM` đang tuân theo, do transaction còn hoạt động quyết định; trong thí nghiệm của sách nó bằng đúng `backend_xmin` (834) của transaction đang mở ở phiên kia, xem được trong `pg_stat_activity`. Dead tuple chưa nằm ngoài horizon này thì chưa được dọn, dù transaction giữ horizon chỉ đụng tới một bảng khác.",
    k: [
      "Bỏ qua index vacuuming vì bảng chỉ INSERT không có dead tuple",
      "Index vẫn được quét một lần ở cuối trong giai đoạn index cleanup",
      "N là database horizon, bằng `backend_xmin` của transaction đang hoạt động giữ horizon",
      "Dead tuple chưa ra ngoài horizon thì chưa được dọn",
    ],
  },
  "pg-w4-1": {
    a: "Bảng TOAST không được analyze vì chúng luôn được truy cập thông qua index; do đó autovacuum chỉ lập danh sách cần analyze cho bảng và materialized view, và bảng TOAST cũng không có các tham số ngưỡng analyze tương ứng. Chúng vẫn tích luỹ dead tuple như mọi bảng nên vẫn nằm trong danh sách cần vacuum, với bộ tham số riêng mang tiền tố `toast.`. Giá trị `phase` là `vacuuming indexes` ứng với giai đoạn thứ hai, index vacuuming: heap scan đã quét xong bảng hoặc đã làm đầy mảng `tid`, và vacuum đang quét toàn bộ từng index để gỡ các entry trỏ tới những tuple đó, trước khi sang heap vacuuming. Nếu `index_vacuum_count` lớn hơn một thì bộ nhớ theo `maintenance_work_mem` không đủ để hoàn tất trong một lượt.",
    k: [
      "Bảng TOAST luôn được truy cập qua index nên không được analyze",
      "Bảng TOAST vẫn cần vacuum, có tham số riêng với tiền tố `toast.`",
      "`vacuuming indexes` = giai đoạn index vacuuming (thứ hai, sau heap scan, trước heap vacuuming)",
    ],
  },
  "pg-w4-2": {
    a: "`vacuum_freeze_table_age` (mặc định 150 triệu) là tuổi mà từ đó một lần vacuum sẽ freeze tích cực: nó bỏ qua visibility map để mọi heap page đều có thể được freeze, nhưng vẫn cần có vacuum được chạy. `autovacuum_freeze_max_age` (mặc định 200 triệu) mới là tham số cưỡng bức: khi tuổi của `relfrozenxid` cũ nhất có nguy cơ vượt ngưỡng này, autovacuum bị buộc chạy ở chế độ tích cực ngay cả khi nó đã bị tắt. Chế độ failsafe bật khi tuổi sắp vượt `vacuum_failsafe_age` (mặc định 1.6 tỷ): autovacuum bỏ qua `autovacuum_vacuum_cost_delay` (`vacuum_cost_delay`), tức không còn tự điều tiết tải, đồng thời ngừng vacuum index để freeze heap tuple nhanh nhất có thể.",
    k: [
      "`vacuum_freeze_table_age`: vacuum bỏ qua visibility map để freeze tích cực mọi page",
      "`autovacuum_freeze_max_age`: cưỡng bức autovacuum chạy kể cả khi đã bị tắt",
      "Failsafe bỏ qua `autovacuum_vacuum_cost_delay` (`vacuum_cost_delay`) và ngừng vacuum index",
      "Failsafe kích hoạt theo `vacuum_failsafe_age` (mặc định 1.6 tỷ)",
    ],
  },
  "pg-w4-3": {
    a: "`CLUSTER` làm đúng những gì `VACUUM FULL` làm (xây dựng lại hoàn toàn bảng và index) và chỉ khác ở một điểm: nó còn sắp xếp lại thứ tự các tuple trong file theo một index sẵn có; về mặt lập trình `VACUUM FULL` là trường hợp đặc biệt của `CLUSTER` không yêu cầu sắp xếp. Thứ tự đó không được duy trì, các cập nhật sau sẽ phá vỡ nó. `SELECT ... FOR UPDATE SKIP LOCKED` kèm `LIMIT` chọn và khoá ngay một lô dòng có kích thước định trước, bỏ qua các dòng đang bị transaction khác khoá để dành cho lô sau. Nhờ mỗi lô được commit riêng, thay đổi được trải ra theo thời gian, vacuum kịp dọn tuple lỗi thời giữa các lô và chỗ trống được dùng lại ngay trong các page cũ, thay vì bảng lớn gần gấp đôi như khi UPDATE mọi dòng trong một transaction.",
    k: [
      "CLUSTER = VACUUM FULL cộng thêm việc sắp xếp lại tuple theo một index",
      "SKIP LOCKED + LIMIT: lấy và khoá từng lô, bỏ qua dòng đang bị khoá",
      "Mỗi lô commit riêng nên vacuum kịp dọn và chỗ trống được tái sử dụng",
      "UPDATE toàn bảng trong một transaction làm bảng lớn gần gấp đôi",
    ],
  },
  "pg-w4-4": {
    a: "Có, và đó là trường hợp thường gặp của dòng bị sửa liên tục. Freezing chỉ áp dụng cho tuple còn hiện hành, đã nằm ngoài database horizon và có `xmin` đủ tuổi theo `vacuum_freeze_min_age` (mặc định 50 triệu transaction); nó chỉ liên quan tới `xmin`. Một phiên bản bị UPDATE hay DELETE thì có `xmax`, và ngay khi `xmax` ra ngoài horizon nó có thể bị prune hoặc bị vacuum dọn đi, thường là rất lâu trước khi đủ tuổi freeze. Một transaction `Repeatable Read` đang mở giữ snapshot nên giữ database horizon, mà cả ba bước đều dựa vào horizon: pruning chỉ bỏ tuple ngoài horizon, vacuum cũng vậy, và freeze chỉ đánh dấu tuple ngoài horizon. Vì thế nó chặn cả prune, vacuum lẫn freeze đối với mọi thay đổi diễn ra sau mốc horizon mà nó giữ, ở mọi bảng của database.",
    k: [
      "Có: phiên bản lỗi thời bị prune/vacuum ngay khi `xmax` ra ngoài horizon, lâu trước khi đủ tuổi freeze",
      "Freeze chỉ dành cho tuple hiện hành, ngoài horizon và đủ tuổi `vacuum_freeze_min_age`",
      "Transaction Repeatable Read đang mở giữ database horizon nên chặn cả prune, vacuum và freeze",
      "Horizon là chung cho cả database, ảnh hưởng mọi bảng",
    ],
  },
  "pg-w5-1": {
    a: "Vacuum thông thường cần xoá vật lý tuple khỏi page, mà việc đó không làm được trên buffer đang bị pin; page ấy không phải là thứ nó nhất định phải xử lý ngay nên nó bỏ qua và chọn buffer khác, thể hiện ở dòng `Skipped 1 page due to buffer pins`. Vacuum kèm freezing thì cần chính buffer đó, nên tiến trình vào hàng đợi và chờ để có quyền truy cập độc quyền vào buffer. Với clock sweep, kim đồng hồ giảm usage count của mỗi buffer đi một khi đi qua; nếu hết một vòng mà chưa buffer nào về không, kim cứ quay tiếp, và buffer không bị pin đầu tiên có usage count bằng không mà nó gặp sẽ bị evict. Usage count bị giới hạn ở 5 để tránh phải quay quá nhiều vòng.",
    k: [
      "Không thể xoá vật lý tuple khỏi buffer đang bị pin, nên vacuum thường bỏ qua page đó",
      "Vacuum kèm freezing cần đúng buffer ấy nên xếp hàng chờ quyền truy cập độc quyền",
      "Clock sweep: mỗi lượt giảm usage count đi một, quay tiếp tới buffer không pin đầu tiên có count bằng 0",
      "Usage count tối đa là 5 để hạn chế số vòng quay",
    ],
  },
  "pg-w5-2": {
    a: "Buffer ring chỉ được dùng cho các thao tác hàng loạt cụ thể: sequential scan bảng lớn hơn 1/4 buffer cache (bulk reads), các lệnh ghi hàng loạt như `COPY FROM` hay `CREATE TABLE AS SELECT`, và vacuum quét toàn bảng. Giá trị đã toast thì luôn được đọc thông qua index của bảng TOAST chứ không bằng sequential scan, nên dù khối lượng lớn chúng vẫn đi vòng qua buffer ring và dùng buffer cache theo cách thông thường. `autoprewarm leader` ghi danh sách các page đang được cache vào file `PGDATA/autoprewarm.blocks` mỗi `pg_prewarm.autoprewarm_interval` giây (mặc định 300). Sau khi server khởi động lại, nó đọc file này, sắp xếp các page theo cơ sở dữ liệu và theo thứ tự để việc đọc đĩa tuần tự nếu có thể, rồi giao cho `autoprewarm worker` nạp lại chúng vào buffer cache, khôi phục cache đã nóng như trước khi tắt.",
    k: [
      "Giá trị toast luôn được truy cập qua index, không qua sequential scan, nên không dùng buffer ring",
      "Danh sách page được dump vào `PGDATA/autoprewarm.blocks`, mặc định mỗi 300 giây",
      "Sau khi khởi động lại, leader đọc file, sắp xếp page rồi giao `autoprewarm worker` nạp lại vào cache",
    ],
  },
  "pg-w5-3": {
    a: "Header chuẩn của mỗi mục WAL cho biết ID của transaction liên quan, **resource manager** chịu trách nhiệm diễn giải mục đó, checksum để phát hiện dữ liệu hỏng, độ dài mục và tham chiếu tới mục WAL trước đó. Trường resource manager quyết định việc phát lại: phần dữ liệu sau header có định dạng và ý nghĩa riêng theo từng loại (bảng, từng loại index, trạng thái transaction), và chỉ manager tương ứng, ví dụ `Heap` hay `Transaction` trong output của `pg_waldump`, mới biết cách diễn giải và áp dụng nó. Về tên gọi, sách chỉ ghi nhận rằng trước PostgreSQL 10 tên của mọi hàm chứa từ viết tắt XLOG thay vì WAL: XLOG là tên cũ của chính nhật ký này, còn thấy trong tên file mã nguồn như `xlog.c`, và từ bản 10 các hàm mang tên có chữ `wal`, chẳng hạn `pg_current_wal_lsn()`.",
    k: [
      "Header: ID transaction, resource manager, checksum, độ dài mục, tham chiếu tới mục trước",
      "Resource manager (như `Heap`, `Transaction`) là bên biết diễn giải và phát lại phần dữ liệu của mục",
      "XLOG là tên viết tắt cũ của WAL; từ PostgreSQL 10 các hàm đổi sang tên chứa `wal`",
    ],
  },
  "pg-w5-4": {
    a: "FPI chứa toàn bộ nội dung của page, nên áp dụng nó là thay thế trọn page: trạng thái trước đó của page, kể cả LSN của nó, không còn ý nghĩa vì đằng nào cũng bị xoá. Sửa đổi như vậy là idempotent, khác với mục WAL thông thường phải được phát lại tuần tự nghiêm ngặt và chỉ được áp dụng khi LSN của page nhỏ hơn LSN của mục. `buffers_backend` cao so với tổng `buffers_checkpoint` + `buffers_clean` nghĩa là các backend thường xuyên phải tự ghi dirty page xuống đĩa khi cần evict buffer, tức phải chờ I/O ngay trong lúc phục vụ truy vấn. Điều cần chỉnh là việc ghi nền: cấu hình `checkpointer` và nhất là `bgwriter` (`bgwriter_delay`, `bgwriter_lru_multiplier`, `bgwriter_lru_maxpages`) để hai tiến trình này kịp ghi dirty buffer trước khi backend cần tái sử dụng chúng.",
    k: [
      "FPI thay toàn bộ nội dung page nên áp dụng được lên mọi trạng thái (idempotent)",
      "Mục WAL thường chỉ áp dụng khi LSN của page nhỏ hơn LSN của mục",
      "`buffers_backend` cao: backend phải tự ghi dirty page khi evict, ghi nền không theo kịp",
      "Cần chỉnh `bgwriter` (delay, lru_multiplier, lru_maxpages) cùng với checkpoint",
    ],
  },
  "pg-w6-1": {
    a: "Ở chế độ đồng bộ (`synchronous_commit = on`), backend phải chờ các WAL entry của transaction, gồm entry commit và mọi entry trước đó, được ghi xuống đĩa và việc đồng bộ đĩa hoàn tất thành công; chỉ chuyển dữ liệu cho hệ điều hành là chưa đủ, và `COMMIT` chỉ trả quyền điều khiển sau khi đồng bộ xong. Ở chế độ bất đồng bộ, `walwriter` ghi WAL theo chu kỳ, ngủ `wal_writer_delay` (mặc định 200ms) giữa các lượt, và trong trường hợp xấu nhất cần ba lượt mới tới được một entry cụ thể. Vì vậy có thể mất các transaction đã commit trong khoảng 3 × `wal_writer_delay` trước sự cố, tức 0.6 giây với mặc định. Dữ liệu sau khôi phục vẫn nhất quán, chỉ thiếu các commit gần nhất, khác hẳn việc tắt `fsync`.",
    k: [
      "Đồng bộ: chờ WAL entry (kể cả entry commit) được ghi và đồng bộ đĩa xong mới trả quyền điều khiển",
      "Bất đồng bộ: mất tối đa 3 × `wal_writer_delay`, mặc định 0.6 giây",
      "Hệ số 3 vì `walwriter` có thể cần ba lượt chạy mới ghi tới một entry",
      "Vẫn khôi phục về trạng thái nhất quán, chỉ mất các commit gần nhất",
    ],
  },
  "pg-w6-2": {
    a: "Mục WAL thông thường chỉ mô tả một thay đổi trên nền trạng thái trước đó của page, nên chỉ được áp dụng khi LSN của page nhỏ hơn LSN của mục. FPI thì mang trọn nội dung page tại lần sửa đổi đầu tiên sau khi checkpoint bắt đầu; khi recovery nó được ghi đè lên page mà không kiểm tra LSN, vì page trên đĩa có thể chỉ được ghi một phần (page 8 kB nhưng thiết bị ghi theo block 512 byte hoặc 4 kB) và áp mục thường lên page như vậy là vô nghĩa. FPI được bảo vệ bằng checksum, và các mục thường sau đó được áp dụng lên một trạng thái chắc chắn đúng. Cái giá là dung lượng: trong thí nghiệm `pg_waldump --stats`, FPI chiếm khoảng 71.5% của 29 MB WAL; bật `wal_compression` nén các FPI, kéo WAL xuống còn 10 MB với phần FPI khoảng 24%, đổi lại một chút CPU.",
    k: [
      "FPI là ảnh toàn trang, được ghi đè vô điều kiện, không kiểm tra LSN",
      "Cần vậy vì page có thể bị ghi một phần; mục WAL thường áp lên page đó là vô nghĩa",
      "`wal_compression` nén FPI để giảm kích thước WAL",
      "Thí nghiệm: FPI chiếm hơn nửa WAL (khoảng 71%); bật nén giảm từ 29 MB xuống 10 MB",
    ],
  },
  "pg-w6-3": {
    a: "Replica dùng để chạy truy vấn phải tự lấy được snapshot, mà snapshot đòi hỏi biết những transaction nào đang hoạt động, kể cả các transaction đang chạy trên server chính. Cách duy nhất để gửi thông tin này sang replica là định kỳ ghi nó vào WAL: tiến trình `bgwriter` ghi entry `RUNNING_XACTS` của resource manager `Standby` cứ 15 giây một lần (khoảng thời gian được hard-code), bên cạnh các entry `LOCK` báo về exclusive lock trên server chính. Muốn dùng logical replication hay logical decoding, `wal_level` phải là `logical`, đặt trên server phát hành. Mức này gần như giống hệt `replica`, chỉ bổ sung các entry về nguồn replication (replication origin) và một số entry logic tuỳ ý do ứng dụng tạo ra.",
    k: [
      "`RUNNING_XACTS` cho replica biết các transaction đang hoạt động trên server chính để lấy snapshot",
      "Do `bgwriter` ghi định kỳ 15 giây một lần, thuộc resource manager `Standby`",
      "Logical replication cần `wal_level = logical` trên server phát hành",
      "`logical` thêm entry về replication origin và entry logic tuỳ ý của ứng dụng",
    ],
  },
  "pg-w6-4": {
    a: "Dữ liệu được khôi phục bằng cách phát lại WAL. Trước khi `COMMIT` trả quyền điều khiển (ở chế độ đồng bộ), các WAL entry của transaction đã nằm trên đĩa, còn page đã sửa có thể vẫn chỉ ở buffer cache và mất theo RAM. Khi khởi động lại, tiến trình `startup` bắt đầu từ LSN bắt đầu của checkpoint hoàn tất gần nhất ghi trong `pg_control`, đọc từng mục WAL và áp dụng vào những page có LSN nhỏ hơn LSN của mục. Cần cả hai mốc vì checkpoint trải dài theo thời gian: chỉ các buffer dirty tại lúc bắt đầu mới được ghi, còn thay đổi diễn ra trong lúc checkpoint chạy thì chưa chắc đã xuống đĩa, nên recovery phải bắt đầu từ điểm bắt đầu. Nhưng điểm đó chỉ dùng được khi checkpoint đã hoàn tất, điều được đánh dấu bằng mục WAL hoàn tất checkpoint, mục này ghi lại LSN bắt đầu (`redo`).",
    k: [
      "`startup` phát lại WAL từ LSN bắt đầu của checkpoint hoàn tất gần nhất",
      "WAL entry đã xuống đĩa trước page dữ liệu nên thay đổi đã commit được lặp lại",
      "Recovery phải bắt đầu từ điểm bắt đầu checkpoint vì thay đổi trong lúc checkpoint chạy chưa chắc đã lên đĩa",
      "Điểm bắt đầu chỉ có hiệu lực khi checkpoint hoàn tất (mục hoàn tất ghi lại LSN `redo`)",
    ],
  },
  "pg-w7-1": {
    a: "`SELECT` chỉ lấy lock relation ở mode `Access Share`, mode yếu nhất và tương thích với mọi mode khác trừ `Access Exclusive`; `DROP TABLE` (cũng như `TRUNCATE`, `VACUUM FULL`) lại đòi đúng `Access Exclusive`, mode xung đột với tất cả, nên không thể drop một bảng đang được truy vấn và ngược lại. Trong thí nghiệm, heavyweight lock tạo thành một hàng đợi công bằng: một tiến trình phải xếp hàng nếu lock nó xin không tương thích với lock đang được giữ hoặc với lock mà các tiến trình đã đứng trong hàng đợi đang yêu cầu. `VACUUM FULL` đã đứng trong hàng đợi với yêu cầu `Access Exclusive`, xung đột với `Access Share`, nên `SELECT` đến sau phải chờ sau nó dù tương thích với `Row Exclusive` của phiên đang UPDATE.",
    k: [
      "`Access Share` tương thích với mọi mode trừ `Access Exclusive`, mode mà `DROP TABLE` cần",
      "Hàng đợi heavyweight lock là công bằng: phải xét cả lock mà các tiến trình xếp trước đang yêu cầu",
      "`VACUUM FULL` đang chờ `Access Exclusive` nên chặn mọi yêu cầu đến sau, kể cả `SELECT`",
    ],
  },
  "pg-w7-2": {
    a: "Nếu mọi tiến trình chỉ cùng chờ transaction đang giữ `xmax`, thì khi transaction đó kết thúc chúng sẽ tranh nhau (race condition) để lock dòng, và vài transaction kém may mắn có thể phải chờ vô hạn, tức resource starvation. **Tuple lock** là một heavyweight lock kiểu `tuple` mà tiến trình giành trước khi chờ: nó xác định transaction đứng đầu hàng đợi và bảo đảm transaction đó là người kế tiếp nhận được lock; các tiến trình đến sau thì chờ chính tuple lock này. Về freezing, transaction ID thông thường chỉ được freeze ở trường `xmin`, vì `xmax` khác rỗng nghĩa là tuple đã lỗi thời và sẽ sớm bị dọn. Với multixact ID thì chính `xmax` phải được freeze, vì phiên bản hiện hành có thể liên tục bị lock chia sẻ: multixact cũ được thay bằng ID mới, hoặc bằng một transaction ID thường nếu chỉ còn một transaction giữ lock.",
    k: [
      "Không có tuple lock thì các tiến trình chờ sẽ tranh nhau và có thể bị resource starvation",
      "Tuple lock xác định transaction đầu hàng đợi và bảo đảm nó nhận lock kế tiếp",
      "Transaction ID thường: chỉ freeze `xmin`",
      "Multixact ID: phải freeze `xmax`, thay bằng multixact mới hoặc một transaction ID thường",
    ],
  },
  "pg-w7-3": {
    a: "Ở PostgreSQL, Serializable dùng giao thức Serializable Snapshot Isolation: nền là snapshot isolation như `Repeatable Read`, cộng thêm việc theo dõi phụ thuộc RW giữa các transaction bằng predicate lock để phát hiện write skew và anomaly transaction chỉ đọc. Việc theo dõi chỉ được bật ở các transaction Serializable; một transaction chạy ở mức khác không đặt và cũng không kiểm tra predicate lock, nên phụ thuộc đi qua nó không được ghi nhận và mức `Serializable` bị hạ xuống thành `Repeatable Read`, không kèm thông báo nào. Leo thang predicate lock (quá `max_pred_locks_per_page` lock tuple thì gộp thành một lock page, quá `max_pred_locks_per_relation` lock page thì gộp thành lock relation) đánh đổi độ chính xác lấy bộ nhớ: tốn ít RAM cho lock hơn nhưng sinh nhiều lỗi serialization dương tính giả, làm giảm thông lượng.",
    k: [
      "Transaction không ở mức Serializable không đặt và không kiểm tra predicate lock, nên phụ thuộc RW bị bỏ sót",
      "Hệ quả: Serializable lặng lẽ hạ xuống Repeatable Read",
      "Leo thang (tuple lên page lên relation) tiết kiệm RAM dành cho lock",
      "Đổi lại là nhiều lỗi serialization dương tính giả hơn, giảm thông lượng",
    ],
  },
  "pg-w7-4": {
    a: "Spinlock chỉ bảo vệ những ô nhớ cụ thể và được giữ cực ngắn, không quá vài chu kỳ CPU; nó dựa trên lệnh CPU nguyên tử như compare-and-swap và chỉ có mode độc quyền, tiến trình không lấy được thì chờ bận rồi thử lại. Spinlock không có cơ chế phát hiện deadlock lẫn instrumentation, và toàn bộ trách nhiệm cài đặt chúng đúng đắn thuộc về các nhà phát triển PostgreSQL, người vận hành chỉ cần biết chúng tồn tại. Ví dụ `WALSync` (chờ flush bản ghi WAL xuống đĩa) minh hoạ cho thời gian chờ không được tính đến: sự kiện này chỉ được instrument từ PostgreSQL 12. Ở các phiên bản thấp hơn, hồ sơ chờ không có dòng `WALSync`, vốn là dòng đứng đầu trong ví dụ, dù lần chờ vẫn xảy ra thật; nên một khoảng thời gian không gắn với sự kiện chờ nào không có nghĩa là tiến trình không chờ.",
    k: [
      "Spinlock giữ rất ngắn (vài chu kỳ CPU), chỉ bảo vệ ô nhớ cụ thể, chỉ có mode độc quyền",
      "Không có phát hiện deadlock; tính đúng đắn do các nhà phát triển PostgreSQL bảo đảm",
      "`WALSync` chỉ được instrument từ PostgreSQL 12",
      "Trước bản 12 lần chờ này vẫn tồn tại nhưng không hiện trong hồ sơ chờ",
    ],
  },
  "pg-w8-1": {
    a: "Planner làm việc trên parse tree đã được viết lại chứ không trên văn bản truy vấn: view `pg_tables` được thay bằng định nghĩa của nó, trong đó `pg_class` được `LEFT JOIN` với `pg_namespace` và `pg_tablespace`. Truy vấn chỉ cần `schemaname`, `tablename` và lọc theo `tableowner`, không dùng cột nào của `pg_tablespace`, và phép `LEFT JOIN` này không làm thay đổi tập dòng của phía trái; planner nhận ra bảng đó không cần thiết để ra kết quả nên loại hẳn nó, cây plan chỉ còn hai trong ba bảng. Khi truy vấn chạy qua cursor, planner tối ưu cho việc lấy `cursor_tuple_fraction` số dòng, mặc định 0.1 tức 10%: nó chọn plan có giá trị nhỏ nhất của startup cost + `cursor_tuple_fraction` × (total cost − startup cost), nên thiên về plan trả các dòng đầu sớm.",
    k: [
      "Planner loại bảng không cần cho kết quả: không cột nào của nó được dùng và `LEFT JOIN` không làm đổi tập dòng",
      "Ví dụ `pg_tables`: cây plan chỉ còn hai trong ba bảng",
      "Cursor: tối ưu cho `cursor_tuple_fraction` = 0.1, tức 10% số dòng",
      "Tiêu chí: startup cost + `cursor_tuple_fraction` × (total cost − startup cost) nhỏ nhất",
    ],
  },
  "pg-w8-2": {
    a: "`plan_cache_mode` có ba giá trị: `auto` (mặc định) để planner tự quyết, tức dùng custom plan cho năm lần đầu rồi từ lần thứ sáu giữ generic plan nếu nó hiệu quả hơn trung bình các custom plan; `force_custom_plan` buộc lập plan lại theo giá trị tham số thực tế ở mỗi lần thực thi; và `force_generic_plan` buộc dùng generic plan. Cần ghi đè khi planner chọn sai, vì nó chỉ so các ước tính và chỉ dựa trên vài custom plan đầu tiên. Gắn tham số loại bỏ SQL injection vì câu lệnh đã được parse xong từ bước chuẩn bị: giá trị được gắn sau đó chỉ là dữ liệu, không thể sửa đổi parse tree đã dựng theo bất kỳ cách nào. Khi nối chuỗi, giá trị trở thành một phần văn bản truy vấn trước khi parse, nên phải escape cẩn thận từng giá trị đến từ nguồn không đáng tin.",
    k: [
      "Ba giá trị: `auto` (mặc định), `force_custom_plan`, `force_generic_plan`",
      "`auto`: năm lần đầu dùng custom plan, từ lần thứ sáu có thể chuyển sang generic plan",
      "Giá trị tham số được gắn sau khi parse nên không thể sửa parse tree đã dựng",
      "Nối chuỗi thì giá trị thành một phần văn bản SQL, phải tự escape từng giá trị",
    ],
  },
  "pg-w8-3": {
    a: "Dấu của `n_distinct` quyết định cách đọc nó: giá trị dương là số đếm tuyệt đối, nên `n_distinct = 3` nghĩa là cột có ba giá trị phân biệt, bất kể bảng có bao nhiêu dòng. Giá trị âm thì trị tuyệt đối là tỷ lệ số giá trị phân biệt trên số dòng: -1 là mọi giá trị đều duy nhất, còn `-0.33` là trung bình mỗi giá trị xuất hiện trong ba dòng (mục 17.3 in nhầm thành -3; chương 21 của chính sách cho `-0.30362356` ở cột có ba dòng mỗi vé). Bộ phân tích dùng dạng tỷ lệ khi số giá trị phân biệt ước lượng vượt 10% tổng số dòng, vì khi đó dữ liệu có thay đổi thì tỷ lệ này cũng khó đổi. Bảng vừa tạo bằng `CREATE TABLE ... LIKE` chưa có thống kê nào, và từ phiên bản 14 `reltuples = -1` được dùng để phân biệt bảng chưa từng được phân tích với bảng thực sự rỗng (giá trị 0). Với bảng chưa phân tích, planner không coi là rỗng mà giả định nó chứa 10 page.",
    k: [
      "Dương: số lượng tuyệt đối (3 giá trị phân biệt); âm: tỷ lệ giá trị phân biệt trên số dòng, `-0.33` là mỗi giá trị lặp ba dòng",
      "Dạng âm được dùng khi số giá trị phân biệt ước lượng vượt 10% số dòng",
      "`reltuples = -1` nghĩa là bảng chưa được phân tích, khác với 0 là bảng thực sự rỗng",
      "Bảng chưa phân tích được planner giả định có 10 page",
    ],
  },
  "pg-w8-4": {
    a: "Thống kê mức cột chỉ dùng được khi một vế của phép so sánh là chính cột đó, không bọc trong biểu thức nào. Planner không biết gì về ngữ nghĩa của hàm, kể cả hàm chuẩn, nên không thể dự đoán `most_common_vals` hay histogram của cột biến đổi thế nào sau khi qua hàm; với điều kiện dạng function-call = constant nó luôn lấy selectivity 0.5%. Cách sửa là thu thập thống kê cho chính biểu thức, bằng `CREATE STATISTICS` trên biểu thức hoặc bằng expression index. Về thống kê đa biến: `dependencies` sửa ước lượng quá thấp khi các điều kiện AND nằm trên những cột phụ thuộc hàm nhau (`flight_no` xác định `departure_airport`); `ndistinct` sửa ước lượng số nhóm của `GROUP BY` nhiều cột; `mcv` đa biến sửa AND của hai điều kiện tương quan không hoàn toàn, phân bố không đều, nơi độ chính xác tuỳ từng cặp giá trị cụ thể.",
    k: [
      "Thống kê cột không áp dụng cho biểu thức; planner không hiểu ngữ nghĩa hàm nên dùng mặc định 0.5%",
      "Sửa bằng `CREATE STATISTICS` cho biểu thức hoặc expression index",
      "`dependencies`: phụ thuộc hàm giữa các cột; `ndistinct`: GROUP BY nhiều cột",
      "`mcv` đa biến: AND của các điều kiện tương quan không hoàn toàn, phân bố không đều",
    ],
  },
  "pg-w9-1": {
    a: "Công thức cho 4 worker: 216 MB / 8 MB = 27 = 3³, nên 1 + ⌊log₃ 27⌋ = 1 + 3 = 4; cứ mỗi lần bảng lớn gấp ba thì thêm một worker (8 MB cho 1, 24 MB cho 2, 72 MB cho 3, 216 MB cho 4). Đó là số tính được, còn số thực tế không vượt quá `max_parallel_workers_per_gather`, mặc định là 2. Các loại truy vấn hoàn toàn không dùng được parallel plan gồm: truy vấn sửa đổi hoặc khoá dữ liệu (`UPDATE`, `DELETE`, `SELECT FOR UPDATE`); truy vấn có thể bị tạm dừng, tức chạy trong cursor, kể cả vòng lặp `FOR` của PL/pgSQL; và truy vấn gọi hàm `PARALLEL UNSAFE`, mặc định là mọi hàm do người dùng định nghĩa. Sách còn kể thêm truy vấn nằm trong hàm được gọi từ một truy vấn đã song song hoá, để tránh số worker tăng theo kiểu đệ quy.",
    k: [
      "216 MB / 8 MB = 27 nên 1 + log₃ 27 = 4 worker",
      "Số thực tế bị chặn bởi `max_parallel_workers_per_gather` (mặc định 2)",
      "Không song song: truy vấn sửa đổi/khoá dữ liệu; truy vấn trong cursor (có thể bị tạm dừng)",
      "Không song song: truy vấn gọi hàm `PARALLEL UNSAFE` (mặc định mọi hàm người dùng định nghĩa)",
    ],
  },
  "pg-w9-2": {
    a: "Dùng mệnh đề `INCLUDE`, tương ứng thuộc tính `CAN INCLUDE` của access method (có từ phiên bản 11), ví dụ `CREATE UNIQUE INDEX ON flights(flight_id) INCLUDE (status)`. Index vẫn chỉ bảo đảm tính duy nhất trên cột khoá `flight_id`, còn `status` là cột không phải khoá được lưu kèm để index trở thành covering, lấy được giá trị mà không cần truy cập heap. Với điều kiện `initcap(col) = 'X'`, tên cột đã bị thay bằng một lời gọi hàm, trong khi index thường được dựng trên giá trị của `col`, nên về mặt kỹ thuật không dùng được và planner phải quét bảng rồi lọc. Cách sửa của sách là tạo **expression index** trên đúng biểu thức ấy, `CREATE INDEX ON t((initcap(col)))`; hàm trong biểu thức phải là `IMMUTABLE`, chỉ phụ thuộc vào giá trị của heap tuple.",
    k: [
      "Mệnh đề `INCLUDE` (thuộc tính `CAN INCLUDE`): thêm cột không khoá, tính duy nhất vẫn chỉ xét trên cột khoá",
      "Điều kiện đặt trên lời gọi hàm chứ không trên cột nên index thường không áp dụng được",
      "Sửa bằng expression index trên `initcap(col)`",
      "Hàm trong biểu thức index phải là `IMMUTABLE`",
    ],
  },
  "pg-w9-3": {
    a: "Thay `seq_page_cost` bằng `random_page_cost` và `relpages` bằng `reltuples` là giả định mỗi tuple đều tốn một lần đọc đĩa ngẫu nhiên, tức trường hợp xấu nhất khi hoàn toàn không có cache. Mô hình cost có tính đến cache: page dùng thường xuyên nằm trong buffer cache và cache của hệ điều hành, cache càng lớn thì càng dễ tìm thấy page cần thiết ở đó và tránh được một lần truy cập đĩa. Kích thước cache dùng cho ước lượng là `effective_cache_size` (mặc định 4GB); giá trị càng nhỏ thì số page dự kiến phải đọc càng nhiều. Planner tính cost I/O cho cả kịch bản tốt nhất và xấu nhất rồi lấy giá trị trung gian theo correlation thực tế. `Heap Fetches` tăng trở lại khi bảng bị sửa đổi sau lần vacuum: page có thay đổi chưa được vacuum không còn được đánh dấu all-visible trong visibility map, nên index-only scan lại phải vào heap kiểm tra visibility cho tuple ở các page đó.",
    k: [
      "Mô hình cost tính đến cache: page có thể đã nằm trong cache nên không phải lần nào cũng đọc đĩa ngẫu nhiên",
      "`effective_cache_size` càng nhỏ thì ước lượng số page phải đọc càng lớn",
      "Planner lấy giá trị trung gian giữa kịch bản tốt nhất và xấu nhất theo correlation",
      "Thay đổi dữ liệu sau vacuum làm page không còn all-visible trong visibility map nên Heap Fetches tăng lại",
    ],
  },
  "pg-w9-4": {
    a: "Trong bitmap scan, bitmap luôn được xây dựng tuần tự bởi một tiến trình leader duy nhất, nên node `Bitmap Index Scan` không có phiên bản song song và tên nó không chứa chữ Parallel. Phần được song song hoá là bước sau: khi bitmap đã sẵn sàng, node `Parallel Bitmap Heap Scan` cho các worker lần lượt nhận các heap page tiếp theo và xử lý chúng đồng thời. Theo phần so sánh, trong trường hợp xấu nhất index-only scan suy biến thành index scan thông thường. Nguyên nhân là visibility map: index không chứa thông tin visibility, nên với mọi TID thuộc page chưa được đánh dấu all-visible, executor vẫn phải vào heap để kiểm tra. Nếu bảng thay đổi nhiều mà chưa được vacuum, gần như mọi dòng đều cần truy cập heap và lợi thế của index-only scan biến mất.",
    k: [
      "Bitmap luôn do một mình leader dựng tuần tự nên `Bitmap Index Scan` không bao giờ là Parallel",
      "Chỉ bước đọc heap được song song hoá: `Parallel Bitmap Heap Scan`",
      "Index-only scan xấu nhất suy biến thành index scan thông thường",
      "Nguyên nhân: page chưa all-visible trong visibility map buộc phải vào heap kiểm tra visibility",
    ],
  },
  "pg-w10-1": {
    a: "Foreign key bảo đảm mỗi dòng của bảng con có đúng một dòng tương ứng trong bảng cha. Vì thế phần của tích Descartes còn lại sau join đúng bằng 1 / (số dòng bảng cha), và planner lấy selectivity bằng nghịch đảo kích thước của bảng được foreign key tham chiếu tới, một sự kiện chắc chắn chứ không phải giả định. Khi không có foreign key, nó phải dùng công thức min(1/nd₁, 1/nd₂) dựa trên `n_distinct` với giả định phân bố đều, dễ lệch hơn, nhất là với khoá join phức hợp thường bị ước lượng quá thấp. Semi-join và anti-join đều chỉ cần tìm một dòng tương ứng ở tập trong rồi thoát vòng lặp trong, nhưng ý nghĩa ngược nhau: semi-join gặp dòng khớp đầu tiên thì trả dòng ngoài về; anti-join gặp dòng khớp đầu tiên thì loại dòng ngoài, và chỉ trả nó về khi đã quét hết tập trong mà không thấy dòng khớp nào.",
    k: [
      "Foreign key: mỗi dòng con có đúng một dòng cha, nên selectivity = 1 / kích thước bảng cha",
      "Không có foreign key thì dùng min(1/nd₁, 1/nd₂) theo `n_distinct`, giả định phân bố đều",
      "Cả semi-join và anti-join dừng vòng lặp trong ngay ở dòng khớp đầu tiên",
      "Semi-join: khớp thì trả dòng ngoài; anti-join: khớp thì loại, chỉ trả khi không có dòng khớp nào",
    ],
  },
  "pg-w10-2": {
    a: "Ở bản không song song, batch đầu tiên của tập bên trong được đưa thẳng vào hash table trong RAM ngay lúc quét, chỉ các batch khác mới ra file tạm. Ở bản song song hai lượt, mỗi tiến trình chỉ đọc phần tập bên trong của riêng nó, nên không tiến trình nào dựng được hash table đầy đủ cho bất kỳ batch nào, kể cả batch đầu; tập dòng đầy đủ của một batch chỉ hình thành trong file mà mọi tiến trình cùng ghi. Do đó mọi batch, gồm cả batch đầu tiên, đều phải ghi xuống đĩa. Với `HashAggregate`, khi hash table đầy bộ nhớ, các giá trị tiếp theo được đẩy ra file tạm theo partition dựa trên vài bit của giá trị băm; số partition là luỹ thừa của hai, chọn sao cho hash table của mỗi partition vừa bộ nhớ được cấp. Vì ước lượng phụ thuộc chất lượng statistics, con số được nhân 1.5 để partition nhỏ hơn và dễ xử lý xong trong một lượt.",
    k: [
      "Song song hai lượt: mỗi tiến trình chỉ đọc một phần tập trong nên không ai dựng được hash table đầy đủ cho batch đầu",
      "Vì vậy mọi batch, kể cả batch đầu tiên, đều được ghi ra file tạm",
      "Số partition của HashAggregate: luỹ thừa của hai, sao cho hash table mỗi partition vừa bộ nhớ được cấp",
      "Nhân 1.5 để bù sai số ước lượng, tăng khả năng mỗi partition xong trong một lượt",
    ],
  },
  "pg-w10-3": {
    a: "Không. Inner và left merge join bảo toàn thứ tự sắp xếp, nhưng full (và right) outer join thì không bảo đảm được: với những dòng không có dòng khớp, các cột của phía bên kia nhận NULL, và các giá trị NULL này có thể chen vào giữa các giá trị đã sắp xếp của tập outer, phá vỡ thứ tự. Vì vậy khi truy vấn có `ORDER BY` theo khoá join, planner phải đặt thêm một node `Sort` phía trên `Merge Full Join` để khôi phục thứ tự, làm plan đắt hơn và khiến hash join hấp dẫn hơn. Top-N heapsort được dùng khi tập dữ liệu chỉ cần sắp xếp một phần do có `LIMIT`: cụ thể là khi việc sắp xếp làm giảm số dòng đi ít nhất một nửa, hoặc khi bộ nhớ được cấp không chứa nổi toàn bộ tập đầu vào trong khi tập đầu ra thì vừa.",
    k: [
      "Full/right merge join không bảo toàn thứ tự vì NULL chen vào giữa các giá trị đã sắp xếp",
      "Planner thêm node `Sort` phía trên để khôi phục thứ tự, làm tăng cost",
      "Top-N heapsort: có `LIMIT` và việc sắp xếp giảm số dòng đi ít nhất một nửa",
      "Hoặc: đầu vào không vừa bộ nhớ được cấp nhưng đầu ra thì vừa",
    ],
  },
  "pg-w10-4": {
    a: "`Unique` là một node rất đơn giản: nó duyệt danh sách đúng một lượt và chỉ so mỗi dòng với dòng đứng ngay trước để bỏ bản trùng. Cách đó chỉ đúng khi các giá trị bằng nhau nằm liền kề nhau, tức đầu vào đã được sắp xếp (bằng `Sort` hoặc đọc qua index); nếu không, các bản trùng nằm rải rác sẽ lọt qua. `HashAggregate` không cần thứ tự vì nó giữ các giá trị đã gặp trong hash table và tra cứu ở đó. Về join, khi không có index phù hợp và phải sắp xếp với độ phức tạp O(n log₂ n), hash join hầu như luôn rẻ hơn merge join, trừ khi kết quả cần được sắp xếp: lúc đó merge join trả ra luôn dữ liệu đúng thứ tự. Theo đồ thị của sách, merge join cũng vượt lên khi hash join thiếu `work_mem` và phải dùng đến file tạm.",
    k: [
      "`Unique` tách bản trùng trong một lượt duyệt nên cần các giá trị bằng nhau nằm liền kề (đầu vào đã sắp xếp)",
      "`HashAggregate` dùng hash table nên không cần thứ tự",
      "Merge join thắng hash join khi kết quả cần được sắp xếp",
      "Merge join cũng có lợi khi hash join phải dùng đến file tạm",
    ],
  },
  "pg-w11-1": {
    a: "Hash index không lưu khoá mà chỉ lưu mã băm, nên hai khoá khác nhau có thể trùng mã băm (hash collision) và access method có thể trả về những TID thừa. Vì vậy cơ chế đánh index phải kiểm tra lại mọi kết quả trên heap tuple, thể hiện ở dòng `Recheck Cond` trong plan; cũng vì không có khoá gốc và phải truy cập heap nên hash index không hỗ trợ index-only scan. Để tìm bucket, trước hết lấy các bit của mã băm theo `highmask`; nếu số hiệu thu được vượt quá `maxbucket`, tức bucket đó chưa tồn tại, thì lấy theo `lowmask`, ít hơn một bit. Trong ví dụ của sách `maxbucket` = 2, `highmask` = 0011, `lowmask` = 0001: hai bit thấp cho giá trị từ 0 đến 3, nếu ra 3 thì chỉ lấy một bit thấp nhất và dùng bucket 1 thay cho bucket 3.",
    k: [
      "Chỉ lưu mã băm, không lưu khoá, nên xung đột băm có thể trả về TID thừa và phải recheck",
      "Cũng vì thế hash index không hỗ trợ index-only scan",
      "Số hiệu bucket lấy theo các bit của `highmask`",
      "Nếu vượt `maxbucket` thì lấy theo `lowmask` (ví dụ ra 3 thì dùng bucket 1)",
    ],
  },
  "pg-w11-2": {
    a: "High key là một entry bổ sung có ở mọi page trừ page ngoài cùng bên phải của mỗi mức; nó được bảo đảm không nhỏ hơn bất kỳ khoá nào trong page, tức là cận trên của các khoá mà page chứa. Về logic nó thuộc về cuối page, nhưng được đặt làm entry đầu tiên vì thuận tiện cho việc hiện thực: khỏi phải di chuyển nó mỗi khi nội dung page thay đổi. Deduplication đòi hỏi sự bằng nhau của khoá kiểm tra được bằng phép so sánh nhị phân đơn giản trên biểu diễn bên trong, nên không áp dụng cho `float` và `double precision` (hai biểu diễn của số không), `numeric` (cùng một số với scale khác nhau), `jsonb` (có thể chứa các số như vậy) và kiểu văn bản dùng collation không tất định. Ngoài ra nó chưa được hỗ trợ cho kiểu composite, range, mảng và cho index khai báo với mệnh đề `INCLUDE`.",
    k: [
      "High key là cận trên của các khoá trong page; có ở mọi page trừ page ngoài cùng bên phải mỗi mức",
      "Đặt ở đầu page để không phải di chuyển nó khi nội dung page thay đổi",
      "Dedup cần so sánh nhị phân: loại `float`/`double precision`, `numeric`, `jsonb`, text với collation không tất định",
      "Chưa hỗ trợ kiểu composite, range, mảng và index có `INCLUDE`",
    ],
  },
  "pg-w11-3": {
    a: "Predicate của một inner entry là hợp của mọi predicate ở các entry con, vì toàn bộ dữ liệu của cây con phải thoả mãn nó. Khi chèn giá trị mới nằm ngoài predicate hiện có của nút được chọn, predicate phải nới rộng để bao luôn giá trị đó. Việc xoá dữ liệu thì không kéo predicate co lại: thường nó chỉ thu hẹp khi page bị tách (các entry được phân bố lại và hợp của predicate được tính lại) hoặc khi toàn bộ index được xây dựng lại, nên một index GiST bị cập nhật thường xuyên có thể suy giảm hiệu năng. Khi chèn một điểm vào R-tree, penalty function chọn nút con mà bounding box phải tăng kích thước ít nhất: ví dụ điểm (4,7) vào hình chữ nhật (5,3)–(9,9) vì diện tích chỉ tăng 6 đơn vị thay vì 12 ở hình chữ nhật kia; chi phí chèn nhỏ nhất chính là mức tăng nhỏ nhất của bounding box.",
    k: [
      "Predicate của inner entry là hợp các predicate con, nên chèn giá trị mới chỉ làm nó nới rộng",
      "Chỉ thu hẹp lại khi tách page hoặc xây dựng lại index; cập nhật nhiều làm index kém đi",
      "Penalty function chọn nút con có bounding box phải tăng kích thước (diện tích) ít nhất",
    ],
  },
  "pg-w11-4": {
    a: "Trong signature tree, khoá index không còn là danh sách lexeme mà là một signature, tức chuỗi bit có độ dài cố định. Từ signature không thể khôi phục giá trị gốc và index không còn lưu khoá index, nên index-only scan không thực hiện được; signature cũng kém chính xác nên index trả về false positive, mỗi TID đều phải được kiểm tra lại bằng bảng. Giữa hai cách, lưu `tsvector` trong một cột riêng (ví dụ cột generated) cho truy vấn nhanh hơn. Với index trên biểu thức, mỗi lần kiểm tra lại một heap tuple, indexing engine phải tính lại giá trị `tsvector` cho dòng đó, mà GiST thì kiểm tra lại mọi dòng được trả về; cột riêng đã có sẵn giá trị nên không phải tính lại. Cái giá của cột riêng là tốn chỗ lưu các giá trị `tsvector`.",
    k: [
      "Signature là chuỗi bit cố định, không khôi phục được giá trị gốc nên không index-only scan được",
      "Mọi TID trả về đều phải recheck bằng bảng, kèm false positive",
      "Cột `tsvector` riêng nhanh hơn index trên biểu thức",
      "Vì index biểu thức phải tính lại `tsvector` cho từng dòng được recheck, mà GiST recheck mọi dòng",
    ],
  },
  "pg-w12-1": {
    a: "Với các operator class cho điểm, prefix của node trong chia toàn bộ không gian của node đó thành các vùng con: centroid của `quad_point_ops` chia mặt phẳng thành bốn góc phần tư, toạ độ của `kd_point_ops` chia thành hai nửa. Điểm mới nào cũng thuộc một vùng (điểm nằm trên đường biên được xếp vào góc phần tư có số nhỏ hơn), nên hàm choice luôn hướng được nó vào một vùng con đã có. Radix tree thì khác: giá trị mới có thể không khớp với prefix nào, ví dụ phần còn lại `ADA` gặp prefix `ADI`, khi đó node trong phải bị tách thành node giữ phần chung `AD` và phần còn lại chuyển xuống một mức. Về label, cả hai operator class cho điểm đều không dùng: `quad_point_ops` giữ một mảng cố định bốn con trỏ, vị trí trong mảng ứng với góc phần tư, còn `kd_point_ops` chỉ có hai node con; label trên con trỏ chỉ thật sự được dùng ở radix tree cho chuỗi.",
    k: [
      "Centroid chia hết mặt phẳng thành bốn góc phần tư nên điểm nào cũng thuộc một vùng con đã có",
      "Radix tree: giá trị mới có thể không khớp prefix của node, buộc phải tách node trong",
      "Cả `quad_point_ops` lẫn `kd_point_ops` đều không dùng label",
      "`quad_point_ops` dùng mảng cố định bốn con trỏ; label chỉ dùng ở radix tree",
    ],
  },
  "pg-w12-2": {
    a: "GIN là chỉ mục đảo ngược: nó không index giá trị như một khối mà index từng phần tử, và ánh xạ mỗi phần tử tới tất cả các giá trị chứa nó. Cây phần tử được thiết kế cho những tập phần tử khá nhỏ nhưng lặp lại nhiều lần, nên mỗi phần tử chỉ được lưu một lần duy nhất, kèm một posting list các TID (hoặc một posting tree khi danh sách quá dài). Khi chèn một phần tử đã có trong index, TID mới chỉ được thêm vào posting list hay posting tree của phần tử đó chứ không sinh entry mới. Với truy vấn `farm & cluck`, lexeme bắt buộc là `cluck`, được chọn theo tần suất chứ không theo thứ tự viết: `cluck` hiếm (xuất hiện hai lần) còn `farm` phổ biến (sáu lần) nên chỉ là tuỳ chọn, vì tài liệu có `farm` chỉ thoả truy vấn nếu cũng có `cluck`. Việc quét đi theo các TID của `cluck` và chỉ dò trong cây của `farm` từ các TID đó, bỏ qua phần còn lại.",
    k: [
      "Mỗi phần tử lưu một lần, kèm posting list hoặc posting tree chứa các TID",
      "Chèn phần tử đã có chỉ thêm TID vào danh sách của nó",
      "Lexeme bắt buộc là `cluck` vì hiếm hơn (2 lần so với 6 lần của `farm`)",
      "Chọn theo tần suất, không theo thứ tự trong truy vấn; `farm` chỉ là tuỳ chọn",
    ],
  },
  "pg-w12-3": {
    a: "Sách thừa nhận việc thiếu `CLUSTERABLE` thoạt nhìn khó hiểu, vì BRIN nhạy với thứ tự vật lý và sắp xếp lại bảng sẽ tối đa hoá hiệu quả của nó. Lý do đưa ra là thực dụng: BRIN dành cho bảng rất lớn, và clusterization những bảng như vậy là một thứ xa xỉ nếu tính đến khối lượng xử lý và không gian đĩa bổ sung để xây dựng lại bảng; hơn nữa trong kho dữ liệu, một mức độ sắp xếp có thể xuất hiện tự nhiên, như ở bảng `flights_bi`. Với index `inclusion`, vấn đề nằm ở thống kê: correlation chỉ được thu thập cho các giá trị so sánh được, còn những kiểu dùng bounding box thì không có. Correlation lại ảnh hưởng rất lớn đến ước lượng cost của index scan, và khi thiếu thống kê nó được coi là bằng không. Planner vì thế không phân biệt được index `inclusion` chính xác với index kém chính xác, nên thường tránh dùng chúng hoàn toàn.",
    k: [
      "Clusterization bảng rất lớn quá tốn xử lý và dung lượng đĩa để xây dựng lại",
      "Trong kho dữ liệu thứ tự có thể xuất hiện tự nhiên (như `flights_bi`)",
      "Kiểu dữ liệu của `inclusion` không có thống kê correlation nên nó được coi là 0",
      "Planner không phân biệt được index `inclusion` chính xác hay không nên thường tránh dùng",
    ],
  },
  "pg-w12-4": {
    a: "Tìm jsonb bằng `@>` dùng GIN (với `jsonb_ops`, hoặc `jsonb_path_ops` nhỏ và chính xác hơn nếu không cần kiểm tra tồn tại khoá). Bảng log append-only một tỷ dòng lọc theo thời gian dùng BRIN. Ràng buộc lịch phòng không chồng lấn dùng exclusion constraint trên index GiST với range type, kèm `btree_gist` nếu cần đưa mã phòng vào cùng index. B-tree vẫn cho kết quả đúng trên cột thời gian, nhưng BRIN chỉ lưu bản tóm tắt cho mỗi range page nên nhỏ hơn rất nhiều (184 kB so với 210 MB trong ví dụ của sách), và dữ liệu chỉ thêm vào theo thời gian có correlation cao nên các range không khớp bị loại hiệu quả; với bảng cực lớn, kích thước index nhỏ được ưu tiên hơn độ chính xác. Cái giá khi ghi nằm trong chính chương của loại index đang xét; rõ nhất là chương 28 về GIN: một dòng có thể sửa rất nhiều phần tử nên cập nhật chậm, phải cân nhắc `fastupdate` và pending list.",
    k: [
      "jsonb `@>`: GIN; log append-only theo thời gian: BRIN; lịch không chồng lấn: exclusion constraint trên GiST",
      "BRIN nhỏ hơn B-tree rất nhiều (184 kB so với 210 MB) và hợp với dữ liệu có correlation cao",
      "Cái giá khi ghi nêu trong chương của từng loại index, rõ nhất là chương 28 (GIN cập nhật chậm, `fastupdate`)",
    ],
  },
};
