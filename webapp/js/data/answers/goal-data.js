// Đáp án mẫu cho câu tự kiểm — roadmap Hệ dữ liệu và phân tán (data).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "data/tradeoff": {
    a: "Tải được mô tả chủ yếu bằng **thông lượng** (throughput): số request mỗi giây, số gigabyte dữ liệu mới mỗi ngày, số lượt thanh toán mỗi giờ, kèm các đặc tính như giá trị đỉnh (số người dùng trực tuyến đồng thời), tỷ lệ đọc/ghi, tỷ lệ trúng cache hay số mục dữ liệu trên mỗi người dùng. Hiệu năng được mô tả bằng **thời gian phản hồi** (response time) đo ở phía client và bằng thông lượng tối đa mà phần cứng hiện có xử lý được. Thời gian phản hồi nên báo theo percentile chứ không theo trung bình: trung vị (p50) cho biết người dùng thường chờ bao lâu, còn p95, p99, p999 cho biết tail latency, vì trung bình không nói được có bao nhiêu người dùng thực sự chịu độ trễ đó. Các percentile này cũng là thứ được ghi vào SLO và SLA.",
    k: [
      "Tải: thông lượng (request mỗi giây, lượng dữ liệu mỗi ngày) cùng giá trị đỉnh, tỷ lệ đọc/ghi, tỷ lệ trúng cache",
      "Hiệu năng: thời gian phản hồi đo ở client và thông lượng tối đa của hệ thống",
      "Dùng percentile (p50, p95, p99, p999) thay cho trung bình vì trung bình che mất tail latency",
    ],
  },
  "data/models": {
    a: "Mô hình document hợp hơn khi dữ liệu có cấu trúc kiểu document: một cây các quan hệ một-nhiều mà thông thường cả cây được tải cùng lúc, hoặc khi các mục không cùng cấu trúc nên cần schema-on-read. Khi đó mọi thông tin nằm một chỗ nên có **locality** tốt, tránh được việc shredding ra nhiều bảng rồi join lại. Mô hình quan hệ hợp hơn khi dữ liệu có nhiều quan hệ nhiều-một và nhiều-nhiều, cần join, hoặc cần tham chiếu trực tiếp tới một mục lồng bên trong, vì các quan hệ này không nằm gọn trong một document và hợp với cách biểu diễn chuẩn hóa. Lợi thế locality cũng chỉ có khi cần phần lớn document cùng lúc: document lớn mà chỉ đọc một phần nhỏ hoặc cập nhật nhỏ liên tục thì lãng phí, vì thường phải tải và ghi lại cả document.",
    k: [
      "Document: dữ liệu là cây quan hệ một-nhiều, thường tải cả cây cùng lúc; lợi về locality và schema linh hoạt (schema-on-read)",
      "Quan hệ: nhiều quan hệ nhiều-một, nhiều-nhiều, cần join hoặc tham chiếu trực tiếp tới mục lồng nhau",
      "Locality chỉ có lợi khi cần phần lớn document cùng lúc; nên giữ document nhỏ, tránh cập nhật nhỏ thường xuyên",
    ],
  },
  "data/storage": {
    a: "Theo kinh nghiệm chung, **LSM-tree** hợp với ứng dụng ghi nhiều còn **B-tree** đọc nhanh hơn. LSM-tree ghi tuần tự: ghi vào log và memtable rồi đẩy cả file segment ra đĩa và compaction ở nền, nên thông lượng ghi cao hơn và write amplification thường thấp hơn; đổi lại một lần đọc có thể phải kiểm tra nhiều SSTable (Bloom filter giảm bớt I/O nhưng không giúp range query), và compaction không theo kịp thì gây tăng vọt độ trễ. B-tree ghi đè tại chỗ từng page rải rác (ghi ngẫu nhiên) và ghi mỗi mẩu dữ liệu ít nhất hai lần, vào WAL và vào page, nên ghi chậm hơn; bù lại tra cứu một khóa chỉ đọc một page ở mỗi tầng nên nhanh và dễ dự đoán, range query cũng đơn giản. Đây không phải quy luật tuyệt đối: benchmark nhạy với workload nên phải đo bằng workload của chính hệ thống.",
    k: [
      "LSM-tree: ghi tuần tự theo segment nên thông lượng ghi cao; đọc phải dò nhiều SSTable, Bloom filter giúp giảm I/O",
      "B-tree: ghi đè page tại chỗ (ghi ngẫu nhiên, thêm WAL) nên ghi chậm hơn; đọc một page mỗi tầng, nhanh và dễ dự đoán",
      "Range query nhanh trên B-tree, đắt hơn trên LSM vì phải quét và trộn mọi segment",
      "LSM trả giá bằng compaction nền, có thể gây tăng vọt độ trễ khi ghi dồn dập",
    ],
  },
  "data/encoding": {
    a: "**Backward compatibility** (tương thích ngược, tức tương thích lùi) nghĩa là mã mới hơn đọc được dữ liệu do mã cũ hơn ghi ra; **forward compatibility** (tương thích tiến) nghĩa là mã cũ hơn đọc được dữ liệu do mã mới hơn ghi ra. Khi rolling upgrade, một số instance đã chạy bản mới trong khi số khác còn chạy bản cũ, nên dữ liệu và message đi theo cả hai hướng và cần cả hai loại tương thích cùng lúc. Tương thích ngược thường dễ vì tác giả mã mới biết định dạng cũ; tương thích tiến khó hơn vì mã cũ phải bỏ qua những phần bổ sung mà nó không hiểu. Mã cũ còn phải giữ nguyên các trường lạ khi đọc rồi ghi lại bản ghi, nếu không trường mới sẽ bị mất.",
    k: [
      "Backward (tương thích ngược/lùi): mã mới đọc được dữ liệu do mã cũ ghi",
      "Forward (tương thích tiến): mã cũ đọc được dữ liệu do mã mới ghi, bằng cách bỏ qua phần nó không biết",
      "Rolling upgrade làm bản cũ và bản mới cùng chạy nên cần cả hai hướng",
      "Mã cũ đọc rồi ghi lại phải giữ nguyên trường lạ, nếu không sẽ mất dữ liệu",
    ],
  },
  "data/mvcc": {
    a: "`UPDATE` không ghi đè dòng tại chỗ mà được thực hiện như xóa tuple hiện tại rồi chèn một tuple mới: phiên bản cũ được ghi ID của transaction vào trường `xmax`, phiên bản mới được chèn với `xmin` bằng chính ID đó, nên trên đĩa tồn tại cả hai phiên bản. Index không có versioning nên các entry của nó trỏ tới mọi phiên bản của dòng. Transaction khác thấy phiên bản nào là do **snapshot** của nó quyết định: một tuple nhìn thấy được nếu snapshot bao gồm thay đổi của `xmin` mà không bao gồm thay đổi của `xmax`, và thay đổi chỉ được tính khi transaction tương ứng đã commit trước lúc snapshot được tạo. Vì vậy trước khi bên update commit, các transaction khác vẫn thấy phiên bản cũ; sau commit, `Read Committed` thấy bản mới ở câu lệnh kế tiếp, còn `Repeatable Read` và `Serializable` giữ bản cũ đến hết transaction.",
    k: [
      "UPDATE = đánh dấu xóa tuple cũ (`xmax`) và chèn tuple mới (`xmin`); cả hai phiên bản cùng nằm trên đĩa",
      "Tuple hiển thị khi snapshot thấy `xmin` đã commit và chưa thấy `xmax` commit",
      "Chưa commit thì transaction khác vẫn thấy bản cũ; mỗi snapshot chỉ thấy đúng một phiên bản của dòng",
      "`Read Committed` lấy snapshot mỗi câu lệnh, `Repeatable Read`/`Serializable` lấy một lần cho cả transaction",
    ],
  },
  "data/vacuum": {
    a: "Vacuum chỉ được dọn những tuple lỗi thời nằm ngoài **database horizon**, tức cũ hơn `xmin` của snapshot cũ nhất còn hiệu lực trong cơ sở dữ liệu. Một transaction chạy lâu giữ snapshot (hoặc ID) của nó nên giữ horizon đứng yên; mọi row version bị thay thế sau thời điểm đó đều chưa thể bị page pruning hay `VACUUM` loại bỏ, kể cả ở những bảng mà transaction này chưa hề đụng tới, vì cả cơ sở dữ liệu chỉ có một horizon. Trong lúc đó các câu `UPDATE` và `DELETE` vẫn tiếp tục sinh ra phiên bản mới, nên dead tuple tích lại và file của bảng lẫn index phình to. Khi transaction kết thúc, horizon mới tiến lên và vacuum dọn được, nhưng `VACUUM` thông thường hiếm khi giảm được số page của file đã phình.",
    k: [
      "Vacuum và page pruning chỉ xóa tuple nằm ngoài database horizon (`xmin` cũ nhất đang active)",
      "Transaction chạy lâu giữ horizon, nên dead tuple sinh ra sau đó không dọn được",
      "Cả database chỉ có một horizon: bảng không liên quan tới transaction đó cũng bị ảnh hưởng",
      "Cập nhật thường xuyên trong lúc horizon bị giữ làm bảng và index phình to (bloat)",
    ],
  },
  "data/wal": {
    a: "Nhờ **write-ahead log** (WAL). Mỗi thay đổi page trong buffer cache, cũng như việc commit, đều được ghi thành mục WAL, và mục WAL phải xuống đĩa trước chính page bị sửa; còn page bẩn chỉ được ghi ra file dữ liệu sau đó, bởi tiến trình ghi nền và checkpoint. Ở chế độ đồng bộ (`synchronous_commit` bật, là mặc định), lệnh `COMMIT` chỉ trả về sau khi mục commit và các mục trước đó của transaction đã được đồng bộ xuống đĩa, nên tính bền vững được bảo đảm dù page dữ liệu còn nằm trong RAM. Sau crash, tiến trình `startup` đọc WAL từ điểm bắt đầu của checkpoint hoàn tất gần nhất và phát lại từng mục vào những page có LSN nhỏ hơn LSN của mục đó, nhờ vậy khôi phục các thay đổi chưa kịp xuống file dữ liệu.",
    k: [
      "Mọi thay đổi được ghi vào WAL, và WAL xuống đĩa trước page dữ liệu",
      "Commit đồng bộ (`synchronous_commit` mặc định bật) chỉ trả về khi mục WAL commit đã sync xuống đĩa",
      "Sau crash, tiến trình `startup` phát lại WAL từ checkpoint hoàn tất gần nhất",
      "Page bẩn trong buffer cache được ghi ra file dữ liệu muộn hơn, không cần kịp lúc commit",
    ],
  },
  "data/locks": {
    a: "Transaction đến sau phải chờ transaction đến trước. Transaction đầu tiên ghi ID của mình vào trường `xmax` của tuple hiện hành, đó chính là lock mức dòng; transaction thứ hai thấy `xmax` chứa ID của một transaction đang hoạt động nên xin heavyweight lock trên ID của transaction đó và ngủ cho đến khi nó commit hoặc abort (nếu nhiều bên cùng chờ thì có thêm tuple lock để xếp hàng). Deadlock xảy ra khi các transaction chờ nhau thành vòng. PostgreSQL không kiểm tra ở mỗi lần xin lock: tiến trình đã chờ quá `deadlock_timeout` (mặc định 1 giây) mới thức dậy, dựng **wait-for graph** và tìm chu trình. Nếu có chu trình, một transaction bị buộc kết thúc, thường là chính transaction khởi động việc kiểm tra, để các bên còn lại chạy tiếp.",
    k: [
      "Lock mức dòng là ID transaction ghi trong `xmax` của tuple, không nằm trong RAM",
      "Bên đến sau chờ bằng heavyweight lock trên ID của transaction đang giữ dòng, tới khi nó commit hoặc abort",
      "Sau `deadlock_timeout` (mặc định 1s) tiến trình đang chờ dựng wait-for graph và tìm chu trình",
      "Có chu trình thì một transaction bị hủy, thường là bên khởi động việc kiểm tra",
    ],
  },
  "data/planner": {
    a: "Planner ước lượng **cardinality** của mỗi nút bằng số dòng đầu vào nhân với **selectivity** của điều kiện, tính đệ quy từ các nút lá lên, dựa trên statistics thu thập khi analyze: `reltuples` và `relpages` trong `pg_class`, cùng thống kê từng cột như tỷ lệ NULL, số giá trị phân biệt, danh sách giá trị phổ biến nhất, histogram và correlation. Ước lượng sai thường do statistics lỗi thời hoặc do các điều kiện tương quan với nhau trong khi công thức giả định chúng độc lập, khiến cardinality bị ước lượng thấp. Sai số ở nút cấp thấp lan lên mọi phép tính phía trên, làm tổng cost lệch và planner chọn sai phương thức truy cập hoặc cách join; ví dụ hash table bị ước lượng thấp mười lần nên không vừa bộ nhớ và số batch phải tăng từ 8 lên 32 lúc chạy. Với điều kiện trên nhiều cột phụ thuộc nhau có thể sửa bằng `CREATE STATISTICS`.",
    k: [
      "Cardinality = số dòng đầu vào × selectivity, tính từ nút lá lên, dựa trên statistics",
      "Statistics gồm `reltuples`/`relpages` và thống kê cột: NULL, giá trị phân biệt, MCV, histogram, correlation",
      "Sai do statistics lỗi thời hoặc do cột tương quan (planner giả định các điều kiện độc lập)",
      "Sai số cấp thấp lan lên trên: cost lệch, chọn sai cách truy cập hoặc join, cấp thiếu bộ nhớ cho hash",
    ],
  },
  "data/joins": {
    a: "**Nested loop** thắng với các truy vấn OLTP ngắn trên tập dòng nhỏ khi tập inner truy cập được qua index: nó không cần điều kiện tiên quyết, trả dòng đầu tiên ngay, không phải quét hết tập inner và là phương pháp duy nhất hỗ trợ mọi điều kiện join chứ không riêng equi-join. **Hash join** thắng trên tập dữ liệu lớn kiểu OLAP: đủ RAM thì chỉ cần một lượt qua hai tập nên độ phức tạp tuyến tính, nhưng nó chỉ trả kết quả sau khi dựng xong hash table và chỉ dùng cho equi-join. **Merge join** thắng khi hai tập đã có sẵn thứ tự, tốt nhất là lấy qua index scan, hoặc khi kết quả cần được sắp xếp; nó tuyến tính, tốn ít bộ nhớ và hợp cả truy vấn ngắn lẫn dài. Nếu phải sắp xếp trước thì hash join hầu như luôn rẻ hơn, trừ khi kết quả cần có thứ tự.",
    k: [
      "Nested loop: tập nhỏ, inner có index, cần dòng đầu nhanh (OLTP); hỗ trợ cả non-equi-join",
      "Hash join: tập lớn, equi-join, đủ bộ nhớ thì tuyến tính; phải dựng xong hash table mới trả dòng",
      "Merge join: dữ liệu đã sắp sẵn (qua index) hoặc cần kết quả có thứ tự; ít tốn bộ nhớ",
      "Không có thứ tự sẵn thì hash join thường rẻ hơn merge join",
    ],
  },
  "data/index": {
    a: "Planner bỏ qua index khi ước lượng cost của nó cao hơn phương án khác, hoặc khi điều kiện không dùng được index. Về cost: sequential scan không phụ thuộc selectivity, nên từ một tỉ lệ dòng được chọn nào đó trở đi nó rẻ hơn; ngưỡng này đến rất sớm nếu **correlation** giữa thứ tự vật lý của tuple và thứ tự index thấp, vì index scan phải nhảy ngẫu nhiên giữa các page, mỗi lần tính theo `random_page_cost`. Về khả năng áp dụng: điều kiện phải có dạng cột được đánh index, toán tử, biểu thức, và toán tử phải thuộc operator class của index; ví dụ `LIKE` trên cột văn bản với collation khác C không dùng được B-tree thông thường nếu thiếu `text_pattern_ops`. Vì quyết định dựa trên ước lượng, statistics sai cũng có thể làm planner bỏ qua một index thật ra có lợi.",
    k: [
      "Truy vấn chọn tỉ lệ dòng lớn (selectivity thấp): sequential scan rẻ hơn",
      "Correlation thấp làm index scan thành đọc ngẫu nhiên, cost tăng nhanh",
      "Điều kiện không ở dạng cột-toán tử-biểu thức hoặc toán tử không thuộc operator class của index",
      "Statistics không chính xác làm ước lượng cost sai",
    ],
  },
  "data/indexmore": {
    a: "GiST dành cho những kiểu dữ liệu không có thứ tự tuyến tính để so sánh lớn hơn, nhỏ hơn như B-tree đòi hỏi, nhưng vẫn xác định được vị trí tương đối giữa các giá trị, chẳng hạn chứa nhau, giao nhau hay gần nhau. Đó là dữ liệu không gian và hình học như điểm, hình chữ nhật, hình tròn, đa giác (đánh chỉ mục bằng R-tree qua bounding box), các range type như `int4range` và `tstzrange`, kiểu `inet`, mảng số nguyên và `tsvector` cho tìm kiếm toàn văn (RD-tree). B-tree chỉ áp dụng cho kiểu có thứ tự với các phép so sánh, còn GiST cho operator class tự định nghĩa tiêu chí phân bố dữ liệu trong cây: mỗi entry mang một predicate mà mọi dữ liệu trong cây con phải thỏa mãn. Nhờ đó GiST còn hỗ trợ tìm láng giềng gần nhất và exclusion constraint.",
    k: [
      "B-tree chỉ dùng cho kiểu có thứ tự với phép so sánh; GiST cho kiểu chỉ xác định được vị trí tương đối",
      "Dữ liệu không gian/hình học (R-tree, bounding box), range type, `inet`, mảng số nguyên, `tsvector`",
      "Phục vụ truy vấn kiểu chứa, giao nhau, láng giềng gần nhất; dùng được cho exclusion constraint",
    ],
  },
  "data/repl": {
    a: "Khi đọc từ follower bất đồng bộ đang bị trễ, người dùng gặp ba bất thường. Thứ nhất, vừa ghi xong đọc lại không thấy dữ liệu của chính mình, trông như bị mất; cần bảo đảm **read-after-write** (read-your-writes). Thứ hai, thấy thời gian đi ngược: lần đọc đầu tới follower ít trễ thấy bình luận mới, lần sau tới follower trễ hơn lại không thấy; cần **monotonic reads**, ví dụ cho mỗi người dùng luôn đọc từ cùng một replica. Thứ ba, vi phạm nhân quả: thấy câu trả lời trước câu hỏi vì các shard được replicate với độ trễ khác nhau; cần **consistent prefix reads**. Cả ba đều là hệ quả của việc leader đã có dữ liệu nhưng follower chưa kịp nhận.",
    k: [
      "Không đọc lại được thứ mình vừa ghi (cần read-after-write / read-your-writes)",
      "Thấy dữ liệu đi ngược thời gian khi đọc từ các replica trễ khác nhau (cần monotonic reads)",
      "Thấy kết quả trước nguyên nhân, ví dụ câu trả lời trước câu hỏi (cần consistent prefix reads)",
    ],
  },
  "data/shard": {
    a: "Khoá shard tồi làm dữ liệu hoặc tải phân bố lệch (**skew**): một shard thành **hot spot** và là nút thắt cổ chai trong khi các node khác nhàn rỗi, nên thêm node không còn tăng được năng lực. Ví dụ điển hình là sharding theo key range với khoá là timestamp, mọi thao tác ghi dồn vào shard của khoảng thời gian hiện tại; hoặc một hot key như ID của người nổi tiếng. Rebalancing tốn kém vì phải định tuyến lại request và di chuyển lượng lớn dữ liệu giữa các node (tách shard phải ghi lại toàn bộ dữ liệu của shard) trong khi vẫn phục vụ thao tác ghi; làm không cẩn thận sẽ quá tải mạng và node, và kết hợp với phát hiện lỗi tự động có thể gây hỏng hóc dây chuyền. Riêng cách hash mod N còn buộc phần lớn khoá phải chuyển node khi số node thay đổi.",
    k: [
      "Skew: tải dồn vào một hot shard hoặc hot key, node khác nhàn rỗi, thêm node không giúp gì",
      "Ví dụ: khoá timestamp với sharding theo key range dồn mọi thao tác ghi vào một shard",
      "Rebalancing phải định tuyến lại request và chuyển nhiều dữ liệu trong lúc vẫn phục vụ, dễ quá tải mạng và node",
      "Hash mod N làm phần lớn khoá phải di chuyển khi số node đổi",
    ],
  },
  "data/tx": {
    a: "**Write skew** là race condition trong đó hai transaction cùng đọc một tập đối tượng, mỗi bên quyết định dựa trên điều mình đọc được rồi ghi vào những đối tượng khác nhau; đến lúc ghi, tiền đề của quyết định đã không còn đúng. Ví dụ: hai bác sĩ cùng thấy đang có 2 người trực nên cùng rời ca, cả hai transaction đều commit và không còn ai trực. Nó không phải dirty write hay lost update vì hai bên sửa hai bản ghi khác nhau, nên snapshot isolation (kể cả `repeatable read` của PostgreSQL và MySQL/InnoDB) không tự phát hiện được. Chỉ **serializable** isolation thực sự mới tự động chặn được nó. Nếu không dùng được serializable thì phải khóa tường minh các hàng mà transaction phụ thuộc bằng `SELECT FOR UPDATE`, nhưng cách này bất lực khi điều kiện kiểm tra là sự không tồn tại của hàng (phantom).",
    k: [
      "Hai transaction đọc cùng dữ liệu, quyết định theo đó rồi ghi vào các đối tượng khác nhau; tiền đề hết đúng lúc ghi",
      "Ví dụ hai bác sĩ cùng rời ca trực; khác lost update vì không ghi cùng một đối tượng",
      "Snapshot isolation / repeatable read không chặn được; chỉ serializable mới chặn",
      "Thay thế: `SELECT FOR UPDATE` khóa các hàng đã đọc, không hiệu quả với phantom",
    ],
  },
  "data/faults": {
    a: "Trong mạng bất đồng bộ, khi gửi request mà không nhận được response thì thông tin duy nhất có được là chưa có response: không thể biết request bị mất, node ở xa đã chết, node chỉ đang chậm hay response bị mất hoặc bị trễ. Cách phát hiện lỗi duy nhất là **timeout**, mà timeout không phân biệt được hỏng mạng với hỏng node: đặt ngắn thì dễ tuyên bố nhầm một node chỉ chậm tạm thời là đã chết, đặt dài thì phát hiện lỗi chậm. Đồng hồ time-of-day có thể lệch giữa các node và nhảy tới hoặc nhảy lùi, nên dùng timestamp để sắp thứ tự sự kiện là nguy hiểm: với last write wins, lần ghi từ node có đồng hồ chậm bị loại bỏ âm thầm. Thêm vào đó một process có thể tạm dừng bất kỳ lúc nào (ví dụ do GC), quá hạn lease mà không hay biết và vẫn hành xử như leader; phải chặn bằng **fencing token**.",
    k: [
      "Không có response thì không biết request mất, node chết, node chậm hay response mất",
      "Chỉ có timeout để phát hiện lỗi, và timeout không phân biệt lỗi mạng với lỗi node",
      "Đồng hồ lệch và nhảy: sắp thứ tự bằng timestamp (LWW) làm mất lần ghi một cách âm thầm",
      "Process tạm dừng làm lease hết hạn mà không biết; cần fencing token",
    ],
  },
  "data/consensus": {
    a: "**Linearizability** bảo đảm hệ thống trông như chỉ có một bản sao dữ liệu duy nhất và mọi thao tác trên đó là nguyên tử: ngay khi một thao tác ghi hoàn tất, mọi client đọc sau đó đều thấy giá trị mới, không ai đọc phải giá trị cũ từ replica bị trễ. Nói cách khác đó là một đảm bảo về tính mới (recency guarantee). **Consensus**, tức làm nhiều node đồng thuận về một giá trị và không đổi ý, cần cho những việc mà một node duy nhất làm rất dễ nhưng phải chịu lỗi được: bầu leader và cấp lock hay lease sao cho không có split brain, thực thi ràng buộc duy nhất, thao tác compare-and-set, sắp thứ tự một shared log (total order broadcast), atomic commit cho transaction phân tán và bộ sinh ID bằng fetch-and-add. Các bài toán này tương đương nhau, và cái giá là mọi lần ghi phải được một quorum xác nhận nên chậm, nhất là khi xuyên region.",
    k: [
      "Linearizability: như chỉ có một bản sao, thao tác nguyên tử; ghi xong thì mọi lần đọc sau đều thấy giá trị mới",
      "Consensus: nhiều node đồng thuận về một giá trị, không đổi ý, kể cả khi có node hỏng",
      "Cần cho bầu leader, lock/lease, ràng buộc duy nhất, CAS, shared log, atomic commit, sinh ID",
      "Cái giá: mọi lần ghi cần quorum xác nhận nên chậm hơn",
    ],
  },
  "data/clients": {
    a: "Trong một consumer group, mỗi partition của topic chỉ thuộc về một consumer, và mỗi consumer nhận một tập con các partition; số consumer nhiều hơn số partition thì phần dư nhàn rỗi. Consumer đầu tiên gia nhập trở thành group leader và dùng một `PartitionAssignor` (Range là mặc định, ngoài ra có RoundRobin, Sticky, Cooperative Sticky) để gán, rồi group coordinator gửi kết quả cho từng consumer. Rebalance chuyển quyền sở hữu partition khi consumer vào, ra, chết hoặc topic thêm partition; bản thân nó không thay đổi offset. Consumer nhận partition mới đọc offset đã commit gần nhất trong topic `__consumer_offsets` và tiếp tục từ đó. Vì vậy nếu offset đã commit nhỏ hơn chỗ đã xử lý thì các message ở giữa bị xử lý hai lần, còn nếu lớn hơn thì bị bỏ sót; nên commit offset của message đã xử lý trong rebalance listener trước khi mất partition.",
    k: [
      "Mỗi partition chỉ do một consumer trong group đọc; consumer thừa so với số partition thì nhàn rỗi",
      "Group leader gán partition bằng `PartitionAssignor`, group coordinator phân phát kết quả",
      "Sau rebalance, chủ mới của partition đọc tiếp từ offset đã commit gần nhất trong `__consumer_offsets`",
      "Commit chậm hơn xử lý thì xử lý trùng, commit vượt quá chỗ đã xử lý thì mất message",
    ],
  },
  "data/internals": {
    a: "Một message nằm trong một file **segment** của một partition replica, đặt trong một thư mục thuộc `log.dirs` trên broker; một partition không thể bị chia ra nhiều broker hay nhiều đĩa. Mỗi partition được cắt thành các segment (mặc định 1 GB hoặc một tuần dữ liệu, tùy cái nào nhỏ hơn), broker chỉ ghi vào active segment, và định dạng trên đĩa giống hệt định dạng trên đường truyền nên dùng được zero-copy. Mỗi partition có index ánh xạ offset tới file segment và vị trí trong file. Leader partition do **controller** bầu: khi thấy broker chứa leader rời cluster, controller chọn replica kế tiếp trong danh sách replica của partition, và chỉ in-sync replica mới đủ điều kiện, rồi gửi request `LeaderAndISR` cho các broker liên quan. Bản thân controller được chọn qua ephemeral node `/controller` của ZooKeeper, còn với KRaft là qua Raft quorum.",
    k: [
      "Message nằm trong file segment của partition replica, dưới thư mục `log.dirs` của broker",
      "Partition chia thành segment (mặc định 1 GB hoặc một tuần), chỉ ghi vào active segment, có index theo offset",
      "Controller bầu leader mới: replica kế tiếp trong danh sách replica, phải là in-sync replica",
      "Controller thông báo bằng `LeaderAndISR`; controller được chọn qua ZooKeeper hoặc KRaft",
    ],
  },
  "data/reliable": {
    a: "Ba cấu hình này cùng quyết định một message đã được xác nhận có thể bị mất hay không, tức là đánh đổi giữa độ bền, tính nhất quán và tính sẵn sàng. `acks` là phía producer: `acks=all` nghĩa là leader chỉ xác nhận khi mọi in-sync replica đã nhận message, còn `acks=1` chỉ cần leader nên message mất nếu leader sập trước khi replicate. `min.insync.replicas` đặt số in-sync replica tối thiểu để chấp nhận ghi; với 3 replica và giá trị 2, khi chỉ còn một replica in sync thì producer nhận `NotEnoughReplicasException` và partition thành chỉ đọc, nhờ đó dữ liệu đã commit luôn nằm trên hơn một replica. `unclean.leader.election.enable` (mặc định `false`) quyết định có cho replica out-of-sync lên làm leader hay không: cho phép thì partition sớm hoạt động lại nhưng mất message và consumer thấy bất nhất, không cho phép thì partition offline tới khi leader cũ quay lại.",
    k: [
      "Cùng quyết định message đã ack có thể mất hay không: đánh đổi độ bền và nhất quán với tính sẵn sàng",
      "`acks=all`: leader chờ mọi in-sync replica; `acks=1` có thể mất message khi leader sập",
      "`min.insync.replicas`: thiếu số ISR tối thiểu thì từ chối ghi (`NotEnoughReplicasException`)",
      "Unclean election (mặc định tắt): cho replica out-of-sync làm leader thì mất dữ liệu, không cho thì partition offline",
    ],
  },
  "data/eos": {
    a: "**Idempotent producer** chỉ chặn bản trùng do cơ chế retry nội bộ của chính producer, ví dụ leader đã ghi và replicate record nhưng sập trước khi trả response nên producer gửi lại. Mỗi message mang producer ID và sequence number, broker theo dõi năm message cuối của mỗi partition và từ chối bản đã nhận. Nó không chặn được việc ứng dụng tự gọi `send()` hai lần hay hai instance cùng gửi một dữ liệu. **Transaction** chặn trùng lặp do xử lý lại trong chuỗi consume-process-produce: ứng dụng crash sau khi produce kết quả nhưng trước khi commit offset, hoặc một instance zombie tiếp tục ghi. Nó làm được nhờ ghi kết quả và commit offset trong một atomic multipartition write, và fence zombie bằng epoch gắn với `transactional.id`. Transaction không bao phủ tác dụng phụ bên ngoài Kafka như ghi vào cơ sở dữ liệu.",
    k: [
      "Idempotent producer: chỉ chặn trùng do retry nội bộ của producer, nhờ producer ID và sequence number",
      "Không chặn được ứng dụng tự gửi lại hay nhiều producer gửi cùng dữ liệu",
      "Transaction: chặn trùng do xử lý lại khi crash hoặc zombie trong consume-process-produce",
      "Cơ chế: ghi kết quả và commit offset nguyên tử, fence zombie bằng epoch của `transactional.id`",
    ],
  },
  "data/pipeline": {
    a: "Stream là chuỗi các event, mỗi event gây ra một thay đổi, nên nó chứa lịch sử; table chứa trạng thái hiện tại, vốn là kết quả của toàn bộ các thay đổi đó. Hai thứ chuyển đổi qua lại được, nên chỉ là hai cách nhìn cùng một dữ liệu. Muốn biến table thành stream thì ghi lại mọi thay đổi `insert`, `update`, `delete` của bảng, chính là điều change data capture (CDC) làm. Muốn biến stream thành table thì áp dụng lần lượt mọi event từ đầu đến cuối vào một state store, gọi là **materialize** stream. Ví dụ với cửa hàng giày: stream là các event hàng về, bán, trả lại; table là tồn kho hiện tại thu được khi áp dụng dồn các event ấy.",
    k: [
      "Stream = lịch sử các thay đổi (event); table = trạng thái hiện tại do các thay đổi đó tạo ra",
      "Table thành stream: ghi lại mọi insert/update/delete (CDC)",
      "Stream thành table: áp dụng lần lượt mọi event, tức materialize stream",
    ],
  },
  "data/ops": {
    a: "**Consumer lag**: hiệu, tính bằng số message, giữa message cuối cùng được produce vào một partition và message cuối cùng consumer đã xử lý (offset đã commit của group). Lag tăng dần nghĩa là consumer xử lý chậm hơn tốc độ produce, và đó là thứ quan trọng nhất cần giám sát ở consumer. Client có sẵn metric `records-lag-max`, nhưng nó chỉ cho thấy partition tụt xa nhất và phụ thuộc vào việc chính consumer còn hoạt động đúng. Cách được khuyến nghị là giám sát lag từ bên ngoài cho mọi partition của group, so offset được produce gần nhất trên broker với offset đã commit, ví dụ bằng Burrow, công cụ đánh giá trạng thái group theo tiến độ consume thay vì theo ngưỡng cố định.",
    k: [
      "Consumer lag = offset cuối được produce trừ offset consumer đã xử lý/commit, tính theo từng partition",
      "`records-lag-max` của client chỉ thấy một partition và phụ thuộc consumer còn chạy đúng",
      "Nên giám sát lag từ bên ngoài cho mọi partition, ví dụ bằng Burrow",
    ],
  },
  "data/batch": {
    a: "Batch job coi đầu vào là bất biến, không có tác dụng phụ ra bên ngoài và sinh lại toàn bộ đầu ra từ đầu ở mỗi lần chạy, nên đầu ra chỉ là dữ liệu dẫn xuất. Nếu code có bug làm đầu ra sai, chỉ cần rollback code rồi chạy lại job, hoặc chuyển về dùng thư mục đầu ra cũ; đây là **human fault tolerance**, điều mà database có transaction đọc/ghi không có vì rollback code không sửa được dữ liệu đã ghi sai. Khi một task thất bại, hệ thống xóa phần đầu ra dở dang và chạy lại riêng task đó trên máy khác. Vì sai lầm đảo ngược được nên việc phát triển tính năng cũng nhanh hơn, và cùng một tập file đầu vào có thể dùng cho nhiều job khác nhau, kể cả job giám sát so sánh đầu ra giữa các lần chạy.",
    k: [
      "Đầu vào bất biến, không tác dụng phụ, đầu ra sinh lại từ đầu nên chạy lại job là an toàn",
      "Bug thì rollback code và chạy lại, hoặc quay về đầu ra cũ (human fault tolerance)",
      "Task lỗi chỉ cần xóa đầu ra dở dang và thử lại riêng task đó",
      "Khác database đọc/ghi: rollback code không sửa được dữ liệu đã ghi sai",
    ],
  },
  "data/stream": {
    a: "Event có thể được xử lý muộn hơn nhiều so với lúc nó xảy ra, do hàng đợi, lỗi mạng, consumer khởi động lại hay xử lý lại dữ liệu cũ, và còn có thể đến sai thứ tự. Nếu chia window theo **processing time** thì kết quả sai lệch: stream processor dừng một phút rồi xử lý dồn backlog sẽ cho thấy một đợt tăng vọt request không có thật. Nếu chia window theo **event time** thì không bao giờ chắc đã nhận đủ event của một window, vì luôn có thể còn event đến muộn (**straggler**), chẳng hạn từ thiết bị di động offline vài giờ; phải tự chọn thời điểm tuyên bố window hoàn tất, ví dụ bằng timeout. Với straggler đến sau đó chỉ có hai lựa chọn: bỏ qua và theo dõi số event bị loại như một metric, hoặc công bố bản hiệu chỉnh cho window và có thể phải rút lại kết quả cũ.",
    k: [
      "Event bị trễ và đến sai thứ tự nên thời điểm xử lý không phản ánh thời điểm xảy ra",
      "Window theo processing time tạo số liệu giả, ví dụ đợt tăng vọt khi xử lý backlog",
      "Window theo event time: không biết khi nào đã đủ event để đóng window",
      "Straggler: hoặc bỏ qua và đếm số bị loại, hoặc phát bản hiệu chỉnh cho window",
    ],
  },
  "data/ethics": {
    a: "Người bị hại thường là chính những người có dữ liệu trong hệ thống, nhất là người vốn đã yếu thế. Hệ thống ra quyết định tự động học từ dữ liệu quá khứ nên nếu đầu vào mang thiên kiến, nó mã hóa và khuếch đại sự phân biệt đối xử ấy, kể cả qua các đặc trưng thay thế như mã bưu chính; người bị gán nhãn rủi ro có thể bị loại trừ có hệ thống khỏi việc làm, bảo hiểm, tín dụng mà gần như không khiếu nại được. Vòng phản hồi tự củng cố làm tình trạng xấu thêm, ví dụ điểm tín dụng giảm khiến khó xin việc rồi điểm lại giảm tiếp. Vì dự đoán mang tính xác suất, từng cá nhân có thể bị xử sai dù mô hình đúng trên tổng thể. Việc theo dõi hành vi để phục vụ nhà quảng cáo trở thành giám sát, và dữ liệu đã thu thập có thể bị rò rỉ hoặc rơi vào tay bên khác.",
    k: [
      "Thiên kiến trong dữ liệu được mô hình học và khuếch đại, gây phân biệt đối xử với nhóm yếu thế",
      "Vòng phản hồi tự củng cố và việc loại trừ có hệ thống, khó khiếu nại",
      "Dự đoán mang tính xác suất nên cá nhân bị xử sai dù đúng trên tổng thể",
      "Theo dõi hành vi thành giám sát; dữ liệu thu thập có thể rò rỉ hoặc bị lạm dụng",
    ],
  },
  "data/patterns": {
    a: "**Circuit breaker** chặn việc một dependency đang lỗi hoặc chậm kéo sập bên gọi: khi tỷ lệ lỗi vượt ngưỡng, mạch mở và các cuộc gọi bị từ chối ngay thay vì giữ thread chờ timeout, sau một khoảng chờ nó chuyển sang half-open để thử lại vài cuộc gọi. **Retry** chặn việc một lỗi tạm thời như rớt mạng lan lên thành lỗi của người dùng; nhưng phải giới hạn số lần, có backoff kèm jitter và chỉ áp dụng cho lỗi tạm thời, vì retry vào một hệ đang quá tải làm tốc độ request tăng thêm và khiến nó quá tải nặng hơn. **Bulkhead** giới hạn số cuộc gọi đồng thời tới một tài nguyên, nên một dependency chậm chỉ dùng cạn phần thread hay kết nối dành riêng cho nó chứ không chiếm hết tài nguyên dùng chung và làm chết các chức năng không liên quan. Ba mẫu này luôn đi kèm timeout cho mọi cuộc gọi ra ngoài.",
    k: [
      "Circuit breaker: ngừng gọi dependency đang hỏng, fail nhanh để lỗi và độ trễ không dồn ngược lên bên gọi",
      "Retry: che lỗi tạm thời; cần giới hạn, backoff và jitter, nếu không sẽ khuếch đại quá tải",
      "Bulkhead: giới hạn số cuộc gọi đồng thời để một dependency chậm không chiếm hết thread hay kết nối dùng chung",
    ],
  },
  "data/project": {
    a: "Phương án được chọn trong FlashSale là trừ kho bằng một **Lua script trên Redis** làm cổng, PostgreSQL là nguồn sự thật ghi sau, chứ không phải khóa trong database hay hàng đợi. Script kiểm tra token, kiểm tra người dùng đã mua chưa, so tồn kho rồi `DECRBY` trong một lần chạy atomic trên Redis single-thread, nên không có race giữa kiểm tra và trừ, và chỉ tốn một round-trip. Lý do: khoảng 97% request sẽ bị từ chối nên đường từ chối phải rẻ; ở bản v1 dùng optimistic lock trên dòng `inventory`, cả 16.000 request đều mở transaction PostgreSQL rồi phần lớn rollback, và đó là nút thắt. PostgreSQL vẫn giữ `CHECK (available >= 0)` làm lớp bảo vệ thứ hai; ghi DB lỗi thì bù lại kho trên Redis và có job đối chiếu mỗi phút. Phương án `SELECT FOR UPDATE SKIP LOCKED` kèm hàng đợi và phương án đưa toàn bộ đặt hàng vào queue đã được cân nhắc trong ADR nhưng không chọn.",
    k: [
      "Chọn Redis Lua script trừ kho atomic làm cổng, PostgreSQL ghi sau và là nguồn sự thật",
      "Lý do: đa số request bị từ chối nên đường từ chối phải rẻ; optimistic lock ở v1 gây rollback hàng loạt",
      "Lớp thứ hai: `CHECK (available >= 0)` trong PostgreSQL, đường bù và job đối chiếu Redis với DB",
      "Lua hơn `WATCH`/`MULTI` và lock phân tán: atomic, một round-trip, không phải retry",
    ],
  },
};
