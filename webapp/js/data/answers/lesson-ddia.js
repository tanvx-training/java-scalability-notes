// Đáp án mẫu cho câu tự kiểm — track Đọc Designing Data-Intensive Applications (ấn bản 2) (ddia).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "dd-w1-1": {
    a: "Hệ thống vận hành ghi bằng cách tạo, cập nhật và xóa từng bản ghi riêng lẻ; hệ thống phân tích nhận dữ liệu qua nhập hàng loạt (ETL) hoặc event stream. Data lake khác data warehouse ở chỗ nó chỉ đơn giản chứa các file và không áp đặt định dạng file, mô hình dữ liệu hay schema cụ thể nào, trong khi data warehouse thường dùng mô hình quan hệ truy vấn qua SQL. Nhờ vậy data lake chứa được cả văn bản, hình ảnh, dữ liệu cảm biến, ma trận thưa hay vector đặc trưng, và các data scientist làm việc được bằng công cụ họ ưa dùng như Pandas, scikit-learn, R hay Spark thay vì bị bó trong một database quan hệ. Data lake cũng thường rẻ hơn vì dùng được object store.",
    k: [
      "Hệ vận hành: tạo, cập nhật, xóa từng bản ghi",
      "Hệ phân tích: nhập hàng loạt (ETL) hoặc event stream",
      "Data lake chỉ chứa file, không áp đặt định dạng file, mô hình dữ liệu hay schema nào",
      "Data scientist cần dữ liệu và công cụ ngoài mô hình quan hệ/SQL (Pandas, R, Spark, dữ liệu phi cấu trúc)",
    ],
  },
  "dd-w1-2": {
    a: "Đĩa cục bộ gắn với một compute instance sẽ không còn truy cập được nếu instance đó hỏng, hoặc nếu nó được thay bằng một instance lớn hơn hay nhỏ hơn (trên một máy vật lý khác) để thích ứng với thay đổi về tải; vì thế hệ cloud native chỉ coi đĩa đó như một cache tạm thời (ephemeral) chứ không phải nơi lưu trữ dài hạn. Thuật ngữ serverless gây hiểu nhầm vì mỗi lần thực thi hàm vẫn chạy trên một server, chỉ là lần thực thi tiếp theo có thể chạy trên một server khác. Ngoài ra các dịch vụ hạ tầng như BigQuery và nhiều sản phẩm Kafka dùng chữ serverless chỉ để báo hiệu rằng dịch vụ tự động co giãn và tính phí theo mức sử dụng thay vì theo instance máy.",
    k: [
      "Đĩa cục bộ mất khả năng truy cập khi instance hỏng hoặc bị thay bằng instance cỡ khác trên máy vật lý khác",
      "Hàm serverless vẫn chạy trên một server; lần thực thi sau có thể ở server khác",
      "Nhiều dịch vụ dùng chữ serverless chỉ để nói tự động co giãn và tính phí theo mức sử dụng",
    ],
  },
  "dd-w1-3": {
    a: "Con số 400 triệu là tích của 2 triệu truy vấn timeline mỗi giây với 200 tài khoản được theo dõi; 2 triệu truy vấn mỗi giây lại đến từ giả định 10 triệu người dùng đang online và mỗi client poll lại truy vấn mỗi năm giây. Khi tốc độ đăng bài tăng vọt, timeline vẫn tải nhanh vì mỗi home timeline đã được vật chất hóa sẵn và việc đọc chỉ đơn giản là phục vụ từ cache. Phần việc nặng nằm ở phía ghi, tức fan-out bài mới tới timeline của người theo dõi, và phần này không nhất thiết phải làm ngay: có thể đưa vào hàng đợi và chấp nhận rằng bài đăng tạm thời mất lâu hơn một chút mới xuất hiện trên timeline của người theo dõi.",
    k: [
      "400 triệu = 2 triệu truy vấn timeline mỗi giây × 200 tài khoản được theo dõi",
      "2 triệu truy vấn mỗi giây = 10 triệu người dùng online poll mỗi 5 giây",
      "Timeline đã tính sẵn nên được phục vụ từ cache, không phụ thuộc tốc độ đăng bài",
      "Lượt ghi fan-out khi tải vọt được xếp hàng đợi, chấp nhận bài xuất hiện chậm hơn một chút",
    ],
  },
  "dd-w1-4": {
    a: "Amazon đặt yêu cầu theo p999 dù nó chỉ ảnh hưởng 1 trong 1.000 yêu cầu, vì khách hàng có yêu cầu chậm nhất thường là người có nhiều dữ liệu nhất trong tài khoản do đã mua hàng nhiều lần, tức là những khách hàng có giá trị nhất. Tối ưu p9999 (1 trong 10.000 yêu cầu chậm nhất) thì bị coi là quá tốn kém và không đem lại đủ lợi ích: các percentile rất cao dễ bị chi phối bởi những sự kiện ngẫu nhiên ngoài tầm kiểm soát, và lợi ích thu được giảm dần. **Tail latency amplification** xảy ra khi một yêu cầu của người dùng cuối đòi hỏi nhiều lời gọi backend: dù gọi song song, yêu cầu vẫn phải chờ lời gọi chậm nhất, nên chỉ một tỷ lệ nhỏ lời gọi backend chậm cũng khiến một tỷ lệ cao hơn các yêu cầu của người dùng cuối bị chậm.",
    k: [
      "Yêu cầu chậm nhất thường thuộc về khách có nhiều dữ liệu nhất, tức khách hàng giá trị nhất",
      "p9999 quá tốn kém, lợi ích giảm dần, bị chi phối bởi sự kiện ngẫu nhiên ngoài tầm kiểm soát",
      "Khuếch đại xảy ra khi một yêu cầu người dùng cần nhiều lời gọi backend",
      "Gọi song song vẫn phải chờ lời gọi chậm nhất, nên càng nhiều lời gọi càng dễ gặp một lời gọi chậm",
    ],
  },
  "dd-w1-5": {
    a: "Hỏng hóc phần cứng dù xảy ra thường xuyên nhưng chủ yếu độc lập với nhau: một đĩa hỏng thì các đĩa khác trong cùng máy nhiều khả năng vẫn ổn, nên dự phòng che được. Lỗi phần mềm thì thường có tương quan rất cao, vì nhiều node chạy cùng một phần mềm và do đó mang cùng những bug; chúng khó lường trước hơn và có xu hướng gây ra nhiều hỏng hóc hệ thống hơn hẳn so với lỗi phần cứng không tương quan. Về operability, tự động hóa là con dao hai lưỡi: luôn còn những trường hợp biên cần can thiệp thủ công, và vì đó thường là những trường hợp phức tạp nhất nên tự động hóa nhiều hơn lại đòi hỏi đội vận hành có kỹ năng cao hơn. Thêm nữa, một hệ thống tự động khi trục trặc thường khó khắc phục hơn một hệ thống dựa vào thao tác thủ công của người vận hành.",
    k: [
      "Lỗi phần cứng chủ yếu độc lập với nhau, nên dự phòng xử lý được",
      "Lỗi phần mềm tương quan rất cao vì nhiều node chạy cùng phần mềm, cùng bug",
      "Ca không tự động hóa được là ca phức tạp nhất, nên cần đội vận hành kỹ năng cao hơn",
      "Hệ thống tự động khi trục trặc khó khắc phục hơn hệ thống có thao tác thủ công",
    ],
  },
  "dd-w2-1": {
    a: "Timeline tính sẵn chỉ lưu ID vì dữ liệu mà các ID đó tham chiếu thay đổi nhanh: số lượt thích và trả lời của một bài phổ biến có thể đổi nhiều lần mỗi giây, còn người dùng thì hay đổi tên hoặc ảnh hồ sơ. Timeline phải hiển thị số liệu và ảnh hồ sơ mới nhất tại lúc được xem, nên phi chuẩn hóa những thông tin này vào materialized timeline là không hợp lý, chưa kể chi phí lưu trữ sẽ tăng đáng kể. **Hydrating** các ID là việc tra cứu theo ID để lấy thông tin mà con người đọc được (nội dung và số liệu của bài đăng, hồ sơ người gửi); về bản chất đó là một phép join thực hiện trong mã ứng dụng. Thao tác này khá dễ mở rộng vì song song hóa tốt và chi phí không phụ thuộc vào số tài khoản đang theo dõi hay số người theo dõi.",
    k: [
      "Dữ liệu được tham chiếu đổi nhanh (lượt thích, trả lời, tên, ảnh hồ sơ) mà timeline phải hiện bản mới nhất",
      "Phi chuẩn hóa nội dung vào timeline còn làm chi phí lưu trữ tăng đáng kể",
      "Hydrating là tra cứu thông tin đọc được theo ID, thực chất là phép join trong mã ứng dụng",
    ],
  },
  "dd-w2-2": {
    a: "`:WITHIN*0..` nghĩa là đi theo một edge `WITHIN` không hoặc nhiều lần, giống toán tử `*` trong biểu thức chính quy; trong SQL nó tương ứng với recursive common table expression, cú pháp `WITH RECURSIVE`. SQL cần cấu trúc này vì mỗi edge được duyệt thực chất là một phép join với bảng `edges`, mà trong truy vấn đồ thị số edge phải duyệt không cố định trước, tức số phép join không biết trước. Trong triple store, predicate là một property khi object là một giá trị nguyên thủy như chuỗi hoặc số, ví dụ (lucy, birthYear, 1989): predicate và object đóng vai key và value của property trên vertex subject. Predicate là một edge khi object là một vertex khác, ví dụ (lucy, marriedTo, alain): subject là tail vertex, object là head vertex, predicate là label của edge.",
    k: [
      "Tương ứng với recursive common table expression, cú pháp `WITH RECURSIVE`",
      "Mỗi edge duyệt qua là một join với bảng `edges`, và số join không cố định trước",
      "Object là giá trị nguyên thủy (chuỗi, số) thì predicate là property",
      "Object là một vertex khác thì predicate là edge nối subject với object",
    ],
  },
  "dd-w2-3": {
    a: "Event được đặt tên ở thì quá khứ (ví dụ các chỗ ngồi đã được đặt) vì một event là bản ghi về sự thật rằng điều gì đó đã xảy ra. Dù sau đó người dùng thay đổi hay hủy đặt chỗ, sự thật rằng họ từng có đặt chỗ ấy vẫn đúng; việc thay đổi hay hủy là một event riêng được thêm vào sau. **Crypto-shredding** giải quyết mâu thuẫn giữa event bất biến và quyền yêu cầu xóa dữ liệu cá nhân (ví dụ theo GDPR) trong trường hợp log chứa event liên quan đến nhiều người dùng nên không thể đơn giản xóa cả log của một người: dữ liệu cá nhân được mã hóa bằng một khóa mà sau này có thể chọn xóa đi. Cái giá là việc tính toán lại trạng thái dẫn xuất khi cần trở nên khó hơn.",
    k: [
      "Event là bản ghi về một sự thật đã xảy ra; sự thật đó vẫn đúng dù sau này bị thay đổi hay hủy",
      "Thay đổi hoặc hủy là một event riêng được thêm vào sau",
      "Crypto-shredding: mã hóa dữ liệu cá nhân bằng khóa có thể xóa, để đáp ứng yêu cầu xóa dù event bất biến",
      "Nó làm việc tính toán lại trạng thái dẫn xuất khó hơn",
    ],
  },
  "dd-w2-4": {
    a: "Phép join của database quan hệ thường được gọi là **merge** trên DataFrame: ghép các hàng của một DataFrame với một DataFrame khác dựa trên một khóa. One-hot encoding dùng cho cột chỉ nhận một trong một tập nhỏ, cố định các giá trị: thay cột thể loại bằng nhiều cột, mỗi cột cho một giá trị khả dĩ (hài, chính kịch, kinh dị...), rồi với mỗi hàng biểu thị một bộ phim, đặt số 1 vào cột ứng với thể loại của phim và số 0 vào mọi cột còn lại. Nhờ vậy dữ liệu phân loại trở thành số và đưa được vào ma trận cho thuật toán ML. Cách biểu diễn này cũng dễ dàng tổng quát hóa cho phim thuộc nhiều thể loại: phim đó mang số 1 ở mỗi cột thể loại của nó.",
    k: [
      "Join của database quan hệ thường được gọi là merge trên DataFrame",
      "Một cột cho mỗi giá trị khả dĩ của thể loại",
      "Mỗi phim có số 1 ở cột thể loại của nó và số 0 ở các cột còn lại",
      "Phim nhiều thể loại vẫn biểu diễn được, với số 1 ở nhiều cột",
    ],
  },
  "dd-w3-1": {
    a: "Tombstone là một record xóa đặc biệt được nối thêm vào file dữ liệu vào lúc cần xóa một khóa cùng giá trị gắn với nó, vì log chỉ được ghi thêm chứ không sửa tại chỗ. Khi các segment được gộp, tombstone báo cho tiến trình gộp loại bỏ mọi giá trị trước đó của khóa đã xóa. Bản thân tombstone chỉ có thể bị bỏ đi một khi nó đã được gộp vào segment cũ nhất; trước thời điểm đó vẫn có thể còn giá trị cũ của khóa nằm ở tầng cũ hơn. Về Bloom filter, kinh nghiệm sách nêu là cấp phát 10 bit cho mỗi khóa trong SSTable để đạt xác suất false positive 1%, và xác suất này giảm đi mười lần cho mỗi 5 bit bổ sung cấp cho mỗi khóa.",
    k: [
      "Tombstone được nối thêm vào log khi xóa một khóa",
      "Khi gộp segment, tombstone khiến mọi giá trị trước đó của khóa bị loại bỏ",
      "Tombstone chỉ được bỏ sau khi đã gộp vào segment cũ nhất",
      "10 bit mỗi khóa cho false positive 1%; thêm 5 bit mỗi khóa thì giảm mười lần",
    ],
  },
  "dd-w3-2": {
    a: "Bộ nhớ flash đọc và ghi được từng page (thường 4 KiB) nhưng chỉ xóa được từng block (thường 512 KiB). Trước khi xóa một block, bộ điều khiển phải chuyển các page còn dữ liệu hợp lệ sang block khác, gọi là garbage collection. Với ghi tuần tự, cả một block nhiều khả năng thuộc về một file, nên khi file bị xóa thì block được xóa mà không cần GC; với ghi ngẫu nhiên, một block thường lẫn lộn page hợp lệ và không hợp lệ, GC phải làm nhiều việc hơn, và chính các thao tác ghi bổ sung do GC làm flash hao mòn nhanh hơn. Bloom filter không giúp range query vì muốn dùng nó sẽ phải tính hash của mọi khóa có thể có trong khoảng, điều không thực tế; do đó trên LSM, range query phải quét song song tất cả các segment rồi kết hợp kết quả, và tốn kém hơn point query.",
    k: [
      "Flash ghi theo page (4 KiB) nhưng chỉ xóa theo block (512 KiB), nên phải garbage collection",
      "Ghi ngẫu nhiên làm block lẫn page hợp lệ và không hợp lệ, GC phải chép nhiều hơn",
      "Các lượt ghi bổ sung do GC là thứ làm flash hao mòn nhanh hơn",
      "Range query đòi tính hash mọi khóa có thể có trong khoảng, điều không thực tế",
    ],
  },
  "dd-w3-3": {
    a: "Nếu cột sắp xếp chính không có nhiều giá trị phân biệt thì sau khi sắp xếp nó gồm những chuỗi dài lặp lại cùng một giá trị, và run-length encoding nén cột đó xuống chỉ còn vài kilobyte dù bảng có hàng tỷ hàng. Khóa sắp xếp thứ hai chỉ quyết định thứ tự giữa những hàng có cùng giá trị ở khóa thứ nhất, nên khóa thứ hai, thứ ba lộn xộn hơn và không có chuỗi lặp dài như vậy; các cột ở mức ưu tiên thấp hơn nữa xuất hiện theo thứ tự về cơ bản là ngẫu nhiên và nén kém hơn. Data cube không trả lời được câu hỏi về mặt hàng giá trên 100 đô vì giá không phải là một trong các dimension của cube: cube chỉ giữ các aggregate tính sẵn theo dimension, không linh hoạt như dữ liệu thô. Vì vậy data warehouse cố giữ càng nhiều dữ liệu thô càng tốt và chỉ dùng data cube để tăng tốc một số truy vấn nhất định.",
    k: [
      "Khóa sắp xếp đầu tiên tạo chuỗi dài giá trị lặp liên tiếp, run-length encoding nén rất mạnh",
      "Khóa thứ hai, thứ ba chỉ được sắp trong nhóm hàng trùng khóa trước, nên lộn xộn hơn, chuỗi lặp ngắn hơn",
      "Giá không phải một dimension của data cube nên không lọc theo giá được",
      "Data cube chỉ chứa aggregate tính sẵn, kém linh hoạt hơn dữ liệu thô",
    ],
  },
  "dd-w3-4": {
    a: "Nếu các ID tài liệu là số tuần tự, postings list của một term có thể được biểu diễn bằng một bitmap thưa, đúng kiểu bitmap đã dùng để nén cột: bit thứ n trong bitmap của term x là 1 nếu tài liệu có ID n chứa term x. Khi đó tìm tài liệu chứa cả hai term chỉ là nạp hai bitmap rồi tính phép AND theo bit, vẫn hiệu quả kể cả khi bitmap được mã hóa run-length. Trong ba loại vector index, **flat index** cho kết quả chính xác vì truy vấn đọc mọi vector và đo khoảng cách tới từng vector, nhưng vì thế rất chậm. **IVF** và **HNSW** nhanh hơn nhưng chỉ cho kết quả xấp xỉ; với IVF, truy vấn và một tài liệu gần nhau vẫn có thể rơi vào hai partition khác nhau, và dùng nhiều probe hơn thì chính xác hơn nhưng chậm hơn.",
    k: [
      "Postings list biểu diễn được bằng bitmap thưa khi ID tài liệu là số tuần tự",
      "Bit thứ n của term x bằng 1 nếu tài liệu ID n chứa term x; tìm nhiều term bằng AND theo bit",
      "Flat index chính xác nhưng chậm vì so với mọi vector",
      "IVF và HNSW chỉ cho kết quả xấp xỉ",
    ],
  },
  "dd-w4-1": {
    a: "Thêm một trường không có giá trị mặc định phá vỡ tương thích ngược (backward compatibility): bên đọc dùng schema mới không đọc được dữ liệu do bên ghi cũ ghi ra, vì dữ liệu cũ thiếu trường đó mà không có giá trị mặc định nào để điền vào. Chiều kia, xóa một trường không có giá trị mặc định mới là thứ phá vỡ tương thích xuôi. Avro hợp với schema được tạo động vì schema của nó không chứa số tag, các trường được xác định theo tên: có thể sinh một record schema cho mỗi bảng, mỗi cột thành một trường, và khi schema database đổi thì chỉ cần sinh lại Avro schema mới, writer's schema và reader's schema vẫn khớp được theo tên. Với Protocol Buffers, tag của trường nhiều khả năng phải gán bằng tay, và mỗi lần schema đổi phải cập nhật thủ công ánh xạ từ tên cột sang tag, cẩn thận để không gán lại tag đã từng dùng.",
    k: [
      "Phá vỡ tương thích ngược: bên đọc mới không đọc được dữ liệu của bên ghi cũ",
      "Avro schema không có số tag, trường được khớp theo tên, nên sinh lại schema từ database là xong",
      "Protocol Buffers cần gán tag bằng tay và không được dùng lại tag đã từng dùng",
    ],
  },
  "dd-w4-2": {
    a: "Với dataflow qua service, có thể giả định hợp lý rằng tất cả server được cập nhật trước và tất cả client được cập nhật sau. Khi đó tình huống cần lo là client cũ gọi server mới: server mới phải đọc được request do client cũ gửi, tức cần tương thích ngược cho request, và client cũ phải đọc được response do server mới trả về, tức cần tương thích xuôi cho response. DNS là lựa chọn tồi trong môi trường thay đổi liên tục vì nó được thiết kế để lan truyền thay đổi trong khoảng thời gian dài hơn và để cache các bản ghi DNS. Nếu server được khởi động, dừng hoặc di chuyển thường xuyên, client có thể thấy các địa chỉ IP cũ mà trên đó không còn server nào chạy; hệ thống service discovery dùng registry như etcd hay ZooKeeper cùng heartbeat hỗ trợ môi trường động như vậy tốt hơn nhiều.",
    k: [
      "Giả định: mọi server được cập nhật trước, mọi client được cập nhật sau",
      "Server mới đọc request của client cũ (ngược); client cũ đọc response của server mới (xuôi)",
      "DNS lan truyền thay đổi chậm và cache bản ghi",
      "Client có thể thấy địa chỉ IP cũ không còn server nào chạy",
    ],
  },
  "dd-w4-3": {
    a: "Khác với database, nhiều message broker tự động xóa message sau khi chúng đã được tiêu thụ. Muốn dùng broker cho event sourcing thì phải cấu hình nó lưu message vô hạn định, vì event log là nguồn sự thật cần được giữ lại để dựng lại các view dẫn xuất. Giao tiếp qua broker là bất đồng bộ theo nghĩa bên gửi không chờ message được chuyển tới đích mà chỉ gửi rồi quên đi. Tuy vậy vẫn dựng được một mô hình đồng bộ kiểu RPC bằng cách để bên gửi chờ response trên một kênh riêng: request đi qua broker như mọi message khác, còn bên gửi tự chặn lại chờ cho tới khi câu trả lời xuất hiện trên kênh dành cho response.",
    k: [
      "Nhiều broker tự động xóa message sau khi đã được tiêu thụ",
      "Event sourcing cần cấu hình broker lưu message vô hạn định",
      "Bất đồng bộ: bên gửi không chờ message tới đích, gửi rồi quên",
      "Mô hình kiểu RPC: bên gửi chờ response trên một kênh riêng",
    ],
  },
  "dd-w5-1": {
    a: "WAL mô tả dữ liệu ở mức rất thấp, tức byte nào đã đổi trong disk block nào, nên replication bị ràng buộc chặt với storage engine. Nếu database đổi định dạng lưu trữ giữa các phiên bản thì thường không thể chạy hai phiên bản phần mềm khác nhau trên leader và follower, do đó không làm được kiểu nâng cấp không downtime là nâng cấp các follower trước rồi failover sang một node đã nâng cấp. Logical log dùng định dạng riêng, tách rời khỏi chi tiết nội bộ của storage engine, nên dễ giữ tương thích ngược và cho phép leader với follower chạy khác phiên bản. Khi một follower không sẵn sàng quá lâu, leader phải chọn: giữ lại log cho tới khi follower phục hồi và bắt kịp, với rủi ro hết dung lượng đĩa trên leader; hoặc xóa phần log follower chưa xác nhận, khi đó follower không phục hồi được từ log và phải được khôi phục từ backup.",
    k: [
      "WAL ghi ở mức byte trong disk block, ràng buộc chặt với định dạng của storage engine",
      "Leader và follower không chạy được hai phiên bản khác nhau, nên không nâng cấp follower trước rồi failover",
      "Logical log tách khỏi storage engine, dễ tương thích ngược giữa các phiên bản",
      "Giữ log (rủi ro đầy đĩa leader) hoặc xóa log (follower phải khôi phục từ backup)",
    ],
  },
  "dd-w5-2": {
    a: "Nếu database luôn áp dụng các thao tác ghi theo cùng một thứ tự thì người đọc luôn thấy một tiền tố nhất quán. Nhưng trong nhiều database được sharding, các shard hoạt động độc lập và không có thứ tự toàn cục cho các thao tác ghi, nên người đọc có thể thấy một số phần dữ liệu ở trạng thái cũ hơn và phần khác ở trạng thái mới hơn. Giải pháp đơn giản sách nêu là bảo đảm mọi thao tác ghi có quan hệ nhân quả với nhau được ghi vào cùng một shard, dù không phải ứng dụng nào cũng làm được hiệu quả. Read-your-writes xuyên thiết bị khó hơn vì mã trên một thiết bị không biết thiết bị kia đã cập nhật gì, nên metadata như timestamp lần cập nhật cuối phải được tập trung hóa; và request từ các thiết bị khác nhau có thể bị định tuyến tới các region khác nhau, nên nếu cần đọc từ leader thì phải định tuyến mọi thiết bị của người dùng về cùng một region.",
    k: [
      "Các shard hoạt động độc lập, không có thứ tự toàn cục cho các thao tác ghi",
      "Giải pháp: ghi mọi thao tác có quan hệ nhân quả với nhau vào cùng một shard",
      "Xuyên thiết bị: timestamp lần cập nhật cuối phải được tập trung hóa vì thiết bị này không biết thiết bị kia",
      "Request từ các thiết bị có thể tới region khác nhau, phải định tuyến về cùng một region",
    ],
  },
  "dd-w5-3": {
    a: "Chiến lược tránh xung đột dựa trên việc mọi thao tác ghi cho một bản ghi cụ thể luôn đi qua cùng một leader, nên xung đột không thể xảy ra. Khi cho phép đổi leader được chỉ định, chẳng hạn vì một region không sẵn sàng hoặc người dùng chuyển đến gần region khác, người dùng có thể ghi đúng lúc việc đổi leader đang diễn ra; lúc ấy xung đột lại xuất hiện và phải giải quyết bằng các phương pháp khác, tức việc tránh xung đột không còn hiệu quả. Về OT và CRDT: OT ghi vị trí chèn bằng chỉ số và phải biến đổi chỉ số của mỗi thao tác để tính đến các thao tác đồng thời đã được áp dụng. Hầu hết CRDT gán cho mỗi ký tự một ID duy nhất, bất biến và xác định vị trí chèn theo ID của ký tự đứng trước; các thao tác chèn đồng thời tại cùng một vị trí được sắp thứ tự theo ID của các ký tự, nên các replica hội tụ mà không cần phép biến đổi nào.",
    k: [
      "Tránh xung đột đòi mọi lượt ghi của một bản ghi đi qua cùng một leader",
      "Ghi trong lúc đang đổi leader được chỉ định tạo ra xung đột, phải giải quyết bằng cách khác",
      "OT định vị bằng chỉ số và phải biến đổi chỉ số theo các thao tác đồng thời",
      "CRDT định vị bằng ID bất biến của ký tự; chèn cùng vị trí được sắp theo ID, không cần biến đổi",
    ],
  },
  "dd-w5-4": {
    a: "Với n = 5, w = 3, r = 3, hệ thống chịu được hai node không khả dụng: ba node còn lại vẫn đủ để một thao tác ghi hay đọc nhận đủ số phản hồi thành công, và vì w + r > n nên tập node được đọc và tập node được ghi luôn giao nhau ở ít nhất một node. Một số phiên bản duy nhất cho mỗi key đủ để ghi nhận phụ thuộc giữa các thao tác khi chỉ có một replica, nhưng không đủ khi nhiều replica cùng chấp nhận thao tác ghi đồng thời. Khi đó cần một số phiên bản cho mỗi replica bên cạnh cho mỗi key: mỗi replica tăng số phiên bản của chính nó khi xử lý thao tác ghi và theo dõi các số đã thấy từ mỗi replica khác. Tập hợp các số này là **version vector**, cho phép database phân biệt ghi đè với ghi đồng thời, tức biết giá trị nào được ghi đè và giá trị nào phải giữ lại làm sibling.",
    k: [
      "Chịu được hai node không khả dụng",
      "Nhiều replica cùng nhận ghi đồng thời thì một con số không ghi nhận đủ phụ thuộc giữa các thao tác",
      "Cần một số phiên bản cho mỗi replica, tập hợp lại thành version vector",
      "Version vector cho biết giá trị nào ghi đè được, giá trị nào phải giữ làm sibling",
    ],
  },
  "dd-w6-1": {
    a: "Partition key quyết định record nằm ở shard nào: mọi record có cùng partition key được đặt vào cùng một shard. Truy cập một record sẽ nhanh nếu biết nó nằm ở shard nào; còn truy vấn không biết trước partition key thì phải thực hiện một cuộc tìm kiếm kém hiệu quả trên tất cả các shard. Chọn sai đắt vì phương án sharding rất khó thay đổi về sau. Mô hình một shard mỗi tenant gãy khi có nhiều tenant nhỏ: tạo một shard riêng cho mỗi tenant gây quá nhiều chi phí phụ trội (overhead). Gom nhiều tenant nhỏ vào một shard lớn hơn thì giảm được overhead, nhưng lại sinh ra bài toán làm sao di chuyển tenant từ shard này sang shard khác khi chúng lớn lên.",
    k: [
      "Phương án sharding rất khó thay đổi sau khi đã chọn",
      "Truy vấn không biết partition key phải tìm kiếm kém hiệu quả trên tất cả các shard",
      "Một shard riêng cho mỗi tenant nhỏ gây quá nhiều overhead",
      "Gom tenant nhỏ vào chung shard thì phải lo di chuyển tenant sang shard khác khi nó lớn lên",
    ],
  },
  "dd-w6-2": {
    a: "Với mod N, node chứa một khóa là hash của khóa chia lấy dư cho số node, nên khi N đổi thì kết quả đổi với phần lớn khóa và chúng phải chuyển node một cách không cần thiết; ví dụ từ ba lên bốn node, khóa có hash 3 chuyển sang node 3, hash 6 sang node 2, hash 9 sang node 1. Lược đồ số shard cố định tách thành hai bước: khóa được gán vào shard theo hash(key) % số shard, mà số shard không đổi nên việc gán khóa cho shard không đổi; thứ duy nhất thay đổi là việc gán shard cho node, và khi thêm node chỉ cần chuyển nguyên một số shard sang node mới. Một hot shard có thể bị tách dù không lưu nhiều dữ liệu vì ở một số hệ thống việc tách còn được kích hoạt khi thông lượng ghi liên tục vượt một ngưỡng nhất định, không chỉ khi shard đạt kích cỡ đã cấu hình; tách ra để tải ghi được phân bố đồng đều hơn.",
    k: [
      "mod N: đổi số node làm kết quả phép chia lấy dư đổi với phần lớn khóa",
      "Số shard cố định: việc gán khóa cho shard không đổi, chỉ đổi việc gán shard cho node",
      "Chỉ di chuyển nguyên một số shard sang node mới",
      "Việc tách shard còn được kích hoạt khi thông lượng ghi liên tục vượt ngưỡng, để phân bố tải ghi",
    ],
  },
  "dd-w6-3": {
    a: "Global index dùng chính term làm partition key, nên với một điều kiện duy nhất như `color = red` hệ thống xác định được shard giữ mục index đó và chỉ cần đọc một shard để lấy postings list. Nhưng postings list chỉ chứa ID; bản thân các bản ghi được sharding theo ID của chúng, nên muốn lấy bản ghi thì vẫn phải đọc từ tất cả các shard chịu trách nhiệm cho những ID ấy. Về gán shard, Riak lan truyền thay đổi trạng thái cluster bằng gossip protocol, yếu hơn nhiều so với consensus, nên có thể xảy ra split brain: các phần của cluster gán node khác nhau cho cùng một shard. Database leaderless chấp nhận được vì nhìn chung chúng vốn chỉ đưa ra các đảm bảo nhất quán yếu. HBase thì dựa vào ZooKeeper, dùng consensus để giữ một ánh xạ có thẩm quyền từ shard đến node và bảo vệ chống split brain, tránh những quyết định gán shard trái ngược nhau.",
    k: [
      "Global index lấy term làm partition key, nên postings list của một term nằm trên một shard",
      "Bản ghi nằm ở các shard theo ID của chúng, nên lấy bản ghi phải đọc mọi shard giữ các ID đó",
      "Riak dùng gossip; leaderless vốn chỉ đảm bảo nhất quán yếu nên chịu được split brain",
      "HBase dùng ZooKeeper (consensus) để có ánh xạ shard-node có thẩm quyền, chống split brain",
    ],
  },
  "dd-w7-1": {
    a: "Consistency trong ACID nói về các bất biến của dữ liệu, tức những phát biểu phải luôn đúng, ví dụ ghi có và ghi nợ phải cân bằng. Database chỉ thực thi được những bất biến đã được khai báo thành ràng buộc trong schema (khóa ngoại, duy nhất, check); các bất biến phức tạp hơn thì ứng dụng phải tự định nghĩa transaction cho đúng để bảo toàn, và nếu ứng dụng ghi dữ liệu xấu vi phạm một bất biến chưa khai báo thì database không thể ngăn. Vì vậy chữ C thường phụ thuộc vào cách ứng dụng sử dụng database chứ không phải thuộc tính của riêng database. Lightweight transaction của Cassandra cung cấp phép đọc linearizable và conditional write trên một đối tượng đơn lẻ, nhưng không đảm bảo gì trên nhiều đối tượng, nên không phải transaction theo nghĩa thông thường.",
    k: [
      "Consistency là việc giữ các bất biến của dữ liệu, mà bất biến do ứng dụng định ra",
      "Database chỉ thực thi được bất biến đã khai báo thành ràng buộc; còn lại là trách nhiệm của ứng dụng",
      "Lightweight transaction: đọc linearizable và conditional write trên một đối tượng đơn lẻ",
      "Không có đảm bảo nào trên nhiều đối tượng",
    ],
  },
  "dd-w7-2": {
    a: "Chuẩn SQL dựa trên định nghĩa các mức isolation của System R năm 1975, khi snapshot isolation chưa được phát minh, nên chuẩn không có khái niệm này. Thay vào đó chuẩn định nghĩa repeatable read, trông bề ngoài khá giống, và đó là lý do PostgreSQL gọi snapshot isolation của mình là repeatable read để có thể tuyên bố tuân thủ chuẩn. Câu châm ngôn đến từ việc MVCC giữ nhiều phiên bản đã commit của mỗi hàng song song với nhau, mỗi phiên bản gắn nhãn transaction ID của bên ghi: một transaction đọc chỉ xem các phiên bản thuộc snapshot nhất quán của nó nên không cần bất kỳ lock nào, còn bên ghi tạo phiên bản mới thay vì động vào phiên bản mà bên đọc đang xem. Write lock chỉ dùng để ngăn dirty write, tức bên ghi chỉ chặn bên ghi khác trên cùng một hàng.",
    k: [
      "Chuẩn SQL dựa trên các mức isolation của System R năm 1975, khi snapshot isolation chưa ra đời",
      "Chuẩn chỉ có repeatable read, bề ngoài giống snapshot isolation",
      "MVCC giữ nhiều phiên bản đã commit của mỗi hàng, gắn transaction ID của bên ghi",
      "Thao tác đọc lấy từ snapshot nên không cần lock; lock chỉ giữa các bên ghi cùng một hàng",
    ],
  },
  "dd-w7-3": {
    a: "Materializing conflicts biến một phantom thành xung đột lock trên một tập hàng có thật bằng cách đưa các hàng nhân tạo vào database, ví dụ một bảng gồm mọi tổ hợp phòng và khung giờ chỉ để `SELECT FOR UPDATE`. Sách xếp nó vào loại phương án cuối cùng vì việc tìm ra cách vật chất hóa xung đột có thể khó và dễ sai, và để một cơ chế kiểm soát đồng thời rò rỉ vào mô hình dữ liệu của ứng dụng là điều không đẹp; serializable isolation được ưu tiên hơn trong hầu hết trường hợp. Trong bốn ví dụ write skew (đặt phòng họp, trò chơi nhiều người chơi, giành tên người dùng, chi tiêu hai lần), ca giành tên người dùng có giải pháp đơn giản: một ràng buộc duy nhất trên username, khiến transaction thứ hai cố đăng ký cùng tên bị abort vì vi phạm ràng buộc.",
    k: [
      "Khó và dễ sai khi tìm cách vật chất hóa xung đột",
      "Cơ chế kiểm soát đồng thời bị rò rỉ vào mô hình dữ liệu của ứng dụng",
      "Serializable isolation là lựa chọn được ưu tiên hơn",
      "Ca giành tên người dùng: ràng buộc duy nhất làm transaction thứ hai bị abort",
    ],
  },
  "dd-w7-4": {
    a: "SSI chờ đến lúc commit vì tại thời điểm transaction thực hiện thao tác đọc, database chưa biết nó có ghi về sau hay không: nếu đó là transaction chỉ đọc thì không có nguy cơ write skew và không cần abort. Hơn nữa transaction ghi kia có thể vẫn abort, hoặc vẫn chưa commit vào lúc transaction đọc commit, nên thao tác đọc có thể hóa ra không hề cũ. Tránh những lần abort không cần thiết giúp SSI giữ được khả năng của snapshot isolation là hỗ trợ các thao tác đọc kéo dài trên một snapshot nhất quán. Index-range lock là phép xấp xỉ đơn giản hóa của predicate lock: nó kém chính xác hơn, có thể khóa một khoảng đối tượng lớn hơn mức thực sự cần để duy trì serializability, nhưng đổi lại chi phí thấp hơn nhiều so với việc kiểm tra các predicate lock khớp, vốn tốn thời gian khi có nhiều lock đang được giữ.",
    k: [
      "Lúc đọc chưa biết transaction có ghi về sau không; transaction chỉ đọc thì không cần abort",
      "Transaction ghi kia có thể abort hoặc chưa commit, nên lần đọc có thể không hề cũ",
      "Index-range lock kém chính xác: có thể khóa khoảng đối tượng lớn hơn mức cần",
      "Đổi lại chi phí thấp hơn nhiều so với predicate lock",
    ],
  },
  "dd-w7-5": {
    a: "Heuristic decision cho phép một participant đơn phương quyết định abort hoặc commit một transaction in doubt mà không cần quyết định dứt khoát từ coordinator. Chữ heuristic ở đây là uyển ngữ cho việc có thể phá vỡ tính nguyên tử, vì quyết định như vậy vi phạm hệ thống các lời hứa trong 2PC; nó chỉ là cửa thoát hiểm cho tình huống thảm họa, không dành cho sử dụng thường xuyên. Database NewSQL dùng 2PC cho transaction ghi vào nhiều shard, nhưng đó là distributed transaction nội bộ: mọi node tham gia chạy cùng một phần mềm, không phải giao tiếp với công nghệ khác, nên tránh được cái bẫy mẫu số chung nhỏ nhất của XA và được tự do dùng giao thức tốt hơn. Cụ thể, coordinator được replicate với failover tự động, coordinator và các shard giao tiếp trực tiếp không qua mã ứng dụng, và các shard tham gia cũng được replicate, thường bằng thuật toán consensus.",
    k: [
      "Heuristic là uyển ngữ cho việc có thể phá vỡ tính nguyên tử",
      "Participant đơn phương commit hoặc abort transaction in doubt, vi phạm lời hứa của 2PC",
      "NewSQL: transaction nội bộ một hệ thống, cùng phần mềm, không dính bẫy mẫu số chung nhỏ nhất",
      "Coordinator và shard được replicate (consensus), failover tự động, giao tiếp trực tiếp không qua ứng dụng",
    ],
  },
  "dd-w8-1": {
    a: "Trong hệ phân tán, một số phần có thể hỏng theo cách không đoán trước trong khi các phần khác vẫn chạy tốt, và hỏng hóc một phần này là bất định (nondeterministic): cùng một việc liên quan đến nhiều node và mạng có thể lúc thành công, lúc thất bại, và thậm chí không biết được nó đã thành công hay chưa. Chính tính bất định đó cùng khả năng xảy ra hỏng hóc một phần, chứ không phải đơn thuần việc có lỗi, là thứ làm hệ phân tán khó làm việc, vì không thể dự đoán hay suy ra chắc chắn kết quả của một thao tác. Ngược lại, nếu hệ thống chịu được hỏng hóc một phần thì có thể thực hiện rolling upgrade: khởi động lại từng node một để cài bản cập nhật trong khi cả hệ thống vẫn hoạt động không gián đoạn. Nhờ vậy có thể xây một hệ thống đáng tin cậy từ những thành phần không đáng tin cậy.",
    k: [
      "Hỏng hóc một phần là bất định: cùng một thao tác lúc thành công, lúc thất bại không đoán trước",
      "Thậm chí không biết được thao tác đã thành công hay chưa",
      "Chịu được hỏng hóc một phần thì làm được rolling upgrade, khởi động lại từng node một",
      "Hệ thống vẫn chạy không gián đoạn trong lúc nâng cấp",
    ],
  },
  "dd-w8-2": {
    a: "Độ trễ biến động là hệ quả của việc phân chia tài nguyên động, một lựa chọn về chi phí/lợi ích. Internet chia sẻ băng thông một cách động: các bên gửi tranh nhau đường truyền và switch quyết định gửi gói nào từng khoảnh khắc, nên có xếp hàng nhưng mức sử dụng đường dây được tối đa hóa và mỗi byte rẻ hơn. Muốn độ trễ có giới hạn thì phải phân chia tĩnh như circuit của mạng điện thoại hay phần cứng chuyên dụng, nhưng mức sử dụng giảm, tức đắt hơn; đa số hệ thống chọn rẻ và không đáng tin cậy. Phi Accrual failure detector không dùng một timeout hằng số cấu hình sẵn mà liên tục đo thời gian phản hồi và mức biến động của chúng (jitter), rồi tự động điều chỉnh timeout theo phân phối thời gian phản hồi quan sát được; Akka và Cassandra dùng cách này.",
    k: [
      "Độ trễ biến động sinh ra từ phân chia tài nguyên động, đổi lấy mức sử dụng cao và chi phí thấp",
      "Phân chia tĩnh cho độ trễ có giới hạn nhưng mức sử dụng thấp, đắt hơn",
      "Phi Accrual liên tục đo thời gian phản hồi và jitter",
      "Timeout được tự động điều chỉnh theo phân phối quan sát được, không phải hằng số cấu hình sẵn",
    ],
  },
  "dd-w8-3": {
    a: "Giá trị tuyệt đối của đồng hồ monotonic không mang ý nghĩa gì: nó có thể là số nano giây kể từ khi máy khởi động hoặc một mốc tùy ý tương tự, nên con số trên hai máy không có cùng ý nghĩa và so sánh chúng là vô nghĩa. Thứ dùng được chỉ là hiệu số giữa hai lần đọc trên cùng một máy, cho biết bao nhiêu thời gian đã trôi qua, giống đồng hồ bấm giờ. **Smearing** xử lý giây nhuận: giây nhuận tạo ra một phút dài 59 hoặc 61 giây, làm rối các giả định về thời gian và từng làm sập nhiều hệ thống lớn. Thay vì để đồng hồ nhảy một bước, NTP server được cho nói dối bằng cách thực hiện điều chỉnh giây nhuận dần dần trong suốt một ngày, dù hành vi thực tế của các NTP server rất khác nhau.",
    k: [
      "Giá trị tuyệt đối của đồng hồ monotonic là tùy ý, ví dụ số nano giây từ lúc máy khởi động",
      "Chỉ hiệu số giữa hai lần đọc trên cùng một máy mới có nghĩa",
      "Smearing xử lý giây nhuận, thứ tạo ra phút dài 59 hoặc 61 giây",
      "NTP server trải việc điều chỉnh giây nhuận dần dần trong suốt một ngày",
    ],
  },
  "dd-w8-4": {
    a: "Độ chính xác đồng bộ của NTP bị giới hạn bởi thời gian round trip của mạng, bên cạnh các nguồn sai số khác như độ trôi của thạch anh. Để bảo đảm thứ tự đúng, sai số đồng hồ phải nhỏ hơn đáng kể so với độ trễ mạng, điều không thể đạt được. Đoạn mã lease sai ở hai chỗ. Thứ nhất, nó dựa vào đồng hồ được đồng bộ: thời điểm hết hạn do một máy khác đặt nhưng lại được so với đồng hồ hệ thống cục bộ qua `System.currentTimeMillis()`, nên chỉ cần hai đồng hồ lệch nhau hơn vài giây là mã hành xử kỳ lạ. Thứ hai, kể cả khi chuyển sang đồng hồ monotonic cục bộ, mã vẫn giả định rất ít thời gian trôi qua giữa lúc kiểm tra thời gian và lúc gọi `process(request)`; nếu thread bị tạm dừng bất ngờ, ví dụ 15 giây, lease đã hết hạn và node khác đã thành leader mà thread không hề biết, nên nó có thể làm điều không an toàn.",
    k: [
      "Độ chính xác của NTP bị giới hạn bởi thời gian round trip của mạng và độ trôi thạch anh",
      "Thứ tự đúng đòi sai số đồng hồ nhỏ hơn đáng kể so với độ trễ mạng, điều không thể",
      "Lỗi 1: so thời điểm hết hạn do máy khác đặt với đồng hồ cục bộ, tức dựa vào đồng hồ đồng bộ",
      "Lỗi 2: giả định không có khoảng tạm dừng giữa lúc kiểm tra lease và lúc xử lý request",
    ],
  },
  "dd-w8-5": {
    a: "Tính duy nhất là safety vì nếu bị vi phạm thì chỉ ra được thời điểm cụ thể nó bị phá vỡ (thao tác trả về một fencing token trùng), và vi phạm đó không thể hoàn tác. Tính sẵn sàng là liveness: nó có thể chưa thỏa tại một thời điểm (node đã yêu cầu mà chưa nhận phản hồi) nhưng luôn còn hy vọng được thỏa trong tương lai; dấu hiệu là chữ cuối cùng trong định nghĩa. Hệ quả là thuật toán phải giữ safety luôn luôn, trong mọi tình huống của mô hình hệ thống, kể cả khi mọi node crash hay toàn bộ mạng hỏng; còn liveness thì được phép kèm điều kiện, ví dụ chỉ cần phản hồi nếu đa số node chưa crash và mạng cuối cùng phục hồi. DST thay mạng, I/O và đồng hồ bằng mock để bộ mô phỏng kiểm soát chính xác thứ tự mọi việc trên mã thật, nhờ đó khám phá nhiều tình huống hơn hẳn và chạy lại được đúng lần thực thi gây lỗi; fault injection không có mức kiểm soát chi tiết đó.",
    k: [
      "Safety: vi phạm chỉ ra được thời điểm cụ thể và không thể hoàn tác",
      "Liveness: có thể chưa thỏa lúc này nhưng còn có thể thỏa trong tương lai (cuối cùng)",
      "Safety phải luôn giữ trong mọi tình huống; liveness được phép kèm điều kiện",
      "DST kiểm soát chính xác thứ tự sự kiện trên mã thật nên chạy lại được đúng lần thất bại",
    ],
  },
  "dd-w9-1": {
    a: "Mỗi nhân CPU có cache bộ nhớ và store buffer riêng; thao tác đọc mặc định được phục vụ từ cache và thay đổi được ghi ra bộ nhớ chính một cách bất đồng bộ. Do có nhiều bản sao dữ liệu được cập nhật bất đồng bộ, một thread trên nhân khác đọc ngay sau một lần ghi không được bảo đảm thấy giá trị mới (trừ khi dùng memory barrier hay fence), nên linearizability bị mất. Ở đây không thể viện dẫn CAP, vì trong một máy tính giao tiếp được coi là đáng tin cậy; điều này cho thấy lý do từ bỏ linearizability là hiệu năng, không phải khả năng chịu lỗi. Để quorum kiểu Dynamo trở nên linearizable cần thêm hai việc, với cái giá là hiệu năng giảm: bên đọc phải thực hiện read repair một cách đồng bộ trước khi trả kết quả cho ứng dụng, và bên ghi trước khi ghi phải đọc trạng thái mới nhất từ một quorum các node để lấy timestamp mới nhất rồi bảo đảm thao tác ghi mới có timestamp lớn hơn.",
    k: [
      "Mỗi nhân có cache và store buffer riêng, cập nhật bộ nhớ chính bất đồng bộ",
      "Lý do từ bỏ linearizability là hiệu năng, không phải khả năng chịu lỗi (CAP không áp dụng)",
      "Bên đọc phải thực hiện read repair đồng bộ trước khi trả kết quả",
      "Bên ghi phải đọc một quorum trước để lấy timestamp mới nhất và ghi với timestamp lớn hơn",
    ],
  },
  "dd-w9-2": {
    a: "Lamport clock và hybrid logical clock cho một thứ tự nhất quán với quan hệ nhân quả, nhưng khi nhiều timestamp được sinh đồng thời chúng sắp thứ tự một cách tùy ý, nên nhìn vào hai timestamp thường không thể biết hai sự kiện là đồng thời hay cái này xảy ra trước cái kia. Buộc phải dùng vector clock khi cần xác định được các record nào được tạo ra đồng thời: nó giữ một counter cho mỗi node, và nếu A lớn hơn B ở counter của một node còn B lớn hơn A ở counter của node khác thì A và B chắc chắn đồng thời. Cái giá là timestamp chiếm nhiều chỗ hơn hẳn, có thể tới một số nguyên cho mỗi node. Bộ sinh ID linearizable không shard được dễ dàng vì nếu nhiều shard độc lập cùng phát ID thì không còn bảo đảm được thứ tự của chúng là linearizable; bù lại việc của nó rất đơn giản nên một node duy nhất xử lý được thông lượng lớn.",
    k: [
      "Dùng vector clock khi cần biết hai record được tạo đồng thời hay có trước sau",
      "Lamport và hybrid logical clock sắp các timestamp đồng thời một cách tùy ý, không phân biệt được",
      "Vector clock tốn chỗ: một counter cho mỗi node",
      "Nhiều shard độc lập phát ID thì thứ tự ID không còn bảo đảm linearizable",
    ],
  },
  "dd-w9-3": {
    a: "Khi chỉ một leader được phép nối thêm entry vào log, mọi follower áp dụng các phép ghi theo đúng thứ tự của leader, nên các thuộc tính safety của shared log, tức mọi node đọc cùng các entry theo cùng thứ tự, được giữ dễ dàng. Nhưng nếu leader crash mà không có failover thì hệ thống ngừng deliver thông điệp, tức không đáp ứng yêu cầu liveness (tính chất termination). Failover thủ công bởi quản trị viên cũng không thỏa, vì consensus đòi thuật toán tự chọn được leader mới. Để triển khai fetch-and-add bằng shared log, đặt số cần cộng vào bộ đếm trong một log entry, và cho giá trị bộ đếm hiện tại là tổng của tất cả các log entry cho đến thời điểm đó. Vì mọi node đọc cùng các entry theo cùng thứ tự nên chúng nhất trí về giá trị của bộ đếm tại mỗi entry; bộ đếm kiểu này dùng được để sinh fencing token, như `zxid` trong ZooKeeper.",
    k: [
      "Một leader duy nhất nối log nên mọi node thấy cùng thứ tự: safety được giữ",
      "Leader crash thì ngừng deliver thông điệp: không đạt liveness (termination)",
      "Mỗi log entry chứa số cần cộng vào bộ đếm",
      "Giá trị bộ đếm là tổng của mọi log entry cho đến thời điểm đó",
    ],
  },
  "dd-w9-4": {
    a: "Trong một hệ thống consensus, mọi thao tác đều yêu cầu giao tiếp với một quorum, tức một đa số nghiêm ngặt các node, nên thêm node không chia được việc cho nhiều máy hơn: không tăng được thông lượng, và thực tế mỗi node thêm vào còn làm thuật toán chậm hơn. Thêm node chỉ mua khả năng chịu lỗi, ví dụ ba node chịu một hỏng hóc, năm node chịu hai. Phép đọc linearizable trong etcd phải đi qua một cuộc bỏ phiếu quorum, tương tự một phép ghi, để xác nhận rằng node đang tin mình là leader thực sự vẫn còn được cập nhật. Nếu cho đọc trên một node mà không kiểm tra nó còn là leader hay không, kết quả có thể đã cũ khi một leader mới vừa được bầu, và phép đọc không còn linearizable.",
    k: [
      "Mọi thao tác phải giao tiếp với một quorum (đa số nghiêm ngặt)",
      "Thêm node không tăng thông lượng, còn làm thuật toán chậm hơn",
      "Đọc phải qua quorum để xác nhận node tin mình là leader vẫn còn được cập nhật",
      "Không kiểm tra thì có thể đọc dữ liệu cũ khi leader mới vừa được bầu",
    ],
  },
  "dd-w10-1": {
    a: "Working set của job là lượng bộ nhớ mà job cần truy cập ngẫu nhiên, và với phép đếm URL bằng bảng hash nó chỉ phụ thuộc vào số URL riêng biệt: một triệu dòng log cho cùng một URL vẫn chỉ chiếm một mục gồm URL đó cộng một bộ đếm. Vì vậy số dòng log tăng không làm working set tăng, chỉ số URL khác nhau mới làm nó tăng; khi working set vượt bộ nhớ khả dụng thì cách sắp xếp mới có lợi thế nhờ dùng đĩa hiệu quả. Chuỗi lệnh Unix mở rộng dễ dàng cho dataset lớn hơn bộ nhớ vì `sort` của GNU Coreutils tự tràn ra đĩa và tự song song hóa trên nhiều lõi CPU, nhưng mọi công cụ Unix chỉ chạy trên một máy đơn. Khi dataset quá lớn để chứa trong bộ nhớ hoặc trên đĩa cục bộ của một máy, lợi thế mở rộng đơn giản ấy mất đi và phải chuyển sang các framework batch processing phân tán.",
    k: [
      "Working set chỉ phụ thuộc số URL riêng biệt, không phụ thuộc số dòng log",
      "Mỗi URL chỉ chiếm một mục trong bảng hash: URL cộng một bộ đếm",
      "Công cụ Unix chỉ chạy trên một máy đơn; `sort` chỉ tự tràn ra đĩa và song song hóa trong máy đó",
      "Dataset vượt bộ nhớ và đĩa cục bộ của một máy thì cần framework batch processing phân tán",
    ],
  },
  "dd-w10-2": {
    a: "Trong một workflow, đầu ra của task này là đầu vào của task khác, và MapReduce giải quyết chịu lỗi bằng cách luôn ghi dữ liệu trung gian trở lại hệ thống file phân tán, chờ task ghi hoàn thành thành công rồi mới cho task khác đọc. Cách này chạy được cả khi preemption xảy ra thường xuyên, nhưng trả giá bằng rất nhiều lần ghi vào DFS, kém hiệu quả. Spark giữ dữ liệu trung gian trong bộ nhớ (tràn ra đĩa cục bộ nếu thiếu chỗ) và chỉ ghi kết quả cuối cùng vào DFS; bù lại nó phải theo dõi cách dữ liệu trung gian đã được tính để tính lại khi dữ liệu đó bị mất. **Secondary sort** sắp xếp để reducer luôn thấy record từ database người dùng trước rồi mới tới các activity event theo thứ tự timestamp; nhờ đó reducer tiết kiệm được bộ nhớ, chỉ cần giữ một record người dùng tại mỗi thời điểm, và không cần request nào qua mạng.",
    k: [
      "MapReduce ghi dữ liệu trung gian vào DFS và chờ ghi xong mới cho đọc: chịu được preemption nhưng tốn rất nhiều lượt ghi",
      "Spark giữ dữ liệu trung gian trong bộ nhớ hoặc đĩa cục bộ, chỉ ghi kết quả cuối vào DFS",
      "Spark phải theo dõi cách tính để tính lại dữ liệu trung gian khi bị mất",
      "Secondary sort: reducer thấy record người dùng trước, chỉ cần giữ một record trong bộ nhớ",
    ],
  },
  "dd-w10-3": {
    a: "Đẩy đầu ra qua một Kafka topic hợp với kiểu ghi hàng loạt, làm bộ đệm trước database production và cho nhiều hệ downstream cùng tiêu thụ, nhưng streaming không tự thân giải quyết được bảo đảm all-or-nothing: dữ liệu đi dần qua stream, nên hệ downstream có thể đã nhận một phần đầu ra của một job chưa xong. Muốn có bảo đảm đó, batch job phải gửi thông báo cho hệ downstream khi đã hoàn thành, và consumer phải giữ dữ liệu nhận được ở trạng thái vô hình với truy vấn cho đến khi nhận thông báo ấy, giống một transaction chưa commit dưới read committed. Về DataFrame, Pandas thực thi phép toán ngay lập tức khi phương thức DataFrame được gọi; Spark thì trước tiên dịch tất cả các lời gọi API DataFrame thành một query plan và chạy tối ưu hóa truy vấn, rồi mới thực thi workflow trên dataflow engine phân tán của nó.",
    k: [
      "Streaming không tự bảo đảm all-or-nothing",
      "Job phải thông báo khi xong; consumer giữ dữ liệu vô hình với truy vấn cho đến lúc đó",
      "Pandas thực thi ngay khi phương thức DataFrame được gọi",
      "Spark dịch các lời gọi thành query plan và tối ưu hóa trước khi thực thi",
    ],
  },
  "dd-w11-1": {
    a: "Broker dựa trên log cân bằng tải bằng cách gán nguyên cả shard cho từng node trong consumer group, và consumer đọc các thông điệp trong shard tuần tự, đơn luồng. Vì vậy một thông điệp đơn lẻ xử lý chậm sẽ làm chậm mọi thông điệp đứng sau nó trong shard đó, tức head-of-line blocking; broker kiểu JMS/AMQP gán từng thông điệp riêng lẻ cho consumer nên song song hóa được theo từng thông điệp và không chịu cái giá này. Tiêu thụ một log production để gỡ lỗi là an toàn vì việc đọc không xóa thông điệp khỏi log và mỗi consumer đọc độc lập với offset riêng, không ảnh hưởng đến consumer khác. Kể cả khi consumer thử nghiệm tụt lại quá xa và bắt đầu bỏ lỡ thông điệp thì chỉ mình nó bị ảnh hưởng; khi nó bị tắt hay crash, nó ngừng tiêu tốn tài nguyên và thứ duy nhất còn lại là consumer offset của nó.",
    k: [
      "Log gán nguyên shard cho một consumer, đọc tuần tự đơn luồng",
      "Một thông điệp xử lý chậm làm chậm mọi thông điệp sau nó trong shard",
      "Đọc không xóa thông điệp; các consumer độc lập, không ảnh hưởng nhau",
      "Consumer tụt lại hay bị tắt chỉ ảnh hưởng chính nó, chỉ để lại consumer offset",
    ],
  },
  "dd-w11-2": {
    a: "Một sự kiện CDC cho việc cập nhật bản ghi thường chứa toàn bộ phiên bản mới của bản ghi, nên giá trị hiện tại của một primary key được xác định hoàn toàn bởi sự kiện mới nhất của key đó và log compaction có thể bỏ các sự kiện trước đó. Với event sourcing, sự kiện được mô hình hóa ở mức cao hơn, biểu đạt ý định của một hành động người dùng chứ không phải cơ chế cập nhật trạng thái; sự kiện sau thường không ghi đè sự kiện trước, nên cần toàn bộ lịch sử để tái dựng trạng thái cuối và không thể compaction theo cùng cách. Outbox pattern đúng là một dual write: ghi vào bảng nội bộ và ghi vào bảng outbox có schema riêng dành cho CDC. Nó tránh được các vấn đề của dual write bằng cách giữ cả hai lần ghi trong cùng một hệ thống là database, nhờ đó cả hai nằm trong một transaction duy nhất.",
    k: [
      "Sự kiện CDC chứa toàn bộ phiên bản mới của bản ghi, nên sự kiện mới nhất của key là đủ",
      "Event sourcing ghi ý định ở mức cao, sự kiện sau không ghi đè sự kiện trước, cần toàn bộ lịch sử",
      "Outbox đúng là dual write",
      "Cả hai lần ghi nằm trong cùng một database nên gói được vào một transaction duy nhất",
    ],
  },
  "dd-w11-3": {
    a: "Bloom filter, HyperLogLog và các thuật toán ước lượng percentile là thuật toán xác suất: chúng cho kết quả xấp xỉ để đổi lấy việc dùng ít bộ nhớ hơn đáng kể trong stream processor so với thuật toán chính xác. Dùng chúng chỉ đơn thuần là một sự tối ưu hóa; không có gì vốn dĩ mang tính xấp xỉ trong stream processing, và niềm tin rằng hệ thống stream luôn mất mát, không chính xác là sai. Sliding window năm phút chứa mọi event xảy ra cách nhau trong vòng năm phút, nên gom được cặp event lúc 10:03:39 và 10:08:12 vì chúng cách nhau chưa đến năm phút. Tumbling window và hopping window năm phút không đặt hai event này vào cùng một window vì chúng dùng các ranh giới cố định.",
    k: [
      "Thuật toán xác suất chỉ là một tối ưu hóa để tiết kiệm bộ nhớ",
      "Không có gì vốn dĩ xấp xỉ trong stream processing",
      "Sliding window gom cặp 10:03:39 và 10:08:12 vì cách nhau chưa đến năm phút",
      "Tumbling và hopping dùng ranh giới cố định nên không đặt hai event đó chung một window",
    ],
  },
  "dd-w11-4": {
    a: "Gán một định danh duy nhất cho từng phiên bản của record được join, ví dụ mỗi lần thuế suất thay đổi nhận một định danh mới và hóa đơn ghi kèm định danh thuế suất tại thời điểm bán, khiến kết quả join không còn phụ thuộc vào thứ tự xen kẽ của event giữa các stream khi chạy lại job, nên join trở thành deterministic. Nhưng muốn tra được theo định danh đó thì tất cả các phiên bản của record trong bảng phải được giữ lại, trong khi log compaction chỉ giữ giá trị mới nhất cho mỗi key, nên không thể thực hiện log compaction. Không cần replicate state khi state có thể được xây dựng lại từ các stream đầu vào: ví dụ state là các phép aggregation trên một window khá ngắn thì phát lại các event của window đó là đủ nhanh, hoặc state là một replica cục bộ của database được duy trì bằng CDC thì dựng lại được từ stream thay đổi đã được log compaction.",
    k: [
      "Event tham chiếu đúng một phiên bản cụ thể của record nên chạy lại vẫn cho cùng kết quả",
      "Mọi phiên bản của record phải được giữ lại, trái với log compaction chỉ giữ bản mới nhất",
      "Không cần replicate khi state dựng lại được từ stream đầu vào",
      "Ví dụ: aggregation trên window ngắn, hoặc replica cục bộ dựng lại từ stream CDC đã compaction",
    ],
  },
  "dd-w12-1": {
    a: "Hệ dữ liệu dẫn xuất được cập nhật bất đồng bộ nên mặc định không bảo đảm đọc được dữ liệu mới nhất, khác với hệ transaction. Sách coi dữ liệu dẫn xuất dựa trên log là cách hứa hẹn nhất để tích hợp các hệ thống, nhưng những đảm bảo như đọc được chính thao tác ghi của mình vẫn hữu ích; vì vậy chỉ bảo mọi người rằng eventual consistency là không thể tránh khỏi, hãy chấp nhận và sống chung với nó là không mang tính xây dựng, ít nhất khi không kèm hướng dẫn tốt về cách đối phó với nó. Migration dần bằng hai view song song, tức duy trì schema cũ và schema mới như hai view dẫn xuất độc lập trên cùng dữ liệu nền rồi chuyển dần người dùng sang view mới, mua lại tính đảo ngược được: mọi giai đoạn đều dễ dàng quay lui nếu có gì không ổn, vì luôn có một hệ thống đang hoạt động để quay về. Giảm rủi ro thiệt hại không thể đảo ngược cho phép tiến bước tự tin và nhanh hơn.",
    k: [
      "Đảm bảo như đọc được chính thao tác ghi của mình vẫn hữu ích",
      "Bảo người ta chấp nhận eventual consistency mà không hướng dẫn cách đối phó thì không giúp được gì",
      "Hai view song song làm mọi giai đoạn migration đều dễ dàng đảo ngược",
      "Luôn có một hệ thống đang hoạt động để quay về, nên tiến nhanh và tự tin hơn",
    ],
  },
  "dd-w12-2": {
    a: "Mục tiêu của unbundling không phải là cạnh tranh với từng database riêng lẻ về hiệu năng trên những workload cụ thể. Mục tiêu là cho phép kết hợp nhiều database để đạt hiệu năng tốt trên một phạm vi workload rộng hơn nhiều so với những gì một phần mềm duy nhất làm được; đó là vấn đề chiều rộng, không phải chiều sâu. Trong ví dụ tỷ giá hối đoái, cách dataflow thay request mạng đồng bộ bằng truy vấn tới một database cục bộ được cập nhật từ stream tỷ giá, tức một stream join giữa event mua hàng và event cập nhật tỷ giá. Phép join này phụ thuộc thời gian: nếu event mua hàng được xử lý lại về sau thì tỷ giá đã thay đổi, nên muốn tái tạo đầu ra ban đầu phải lấy được tỷ giá lịch sử tại thời điểm mua hàng ban đầu. Sự phụ thuộc thời gian này phải được xử lý dù truy vấn một service hay đăng ký một stream.",
    k: [
      "Không nhằm thắng từng database chuyên biệt về hiệu năng trên workload cụ thể",
      "Nhằm kết hợp nhiều database để phục vụ tốt phạm vi workload rộng hơn một phần mềm đơn lẻ",
      "Stream join giữa event mua hàng và cập nhật tỷ giá phụ thuộc thời gian",
      "Xử lý lại về sau cần tỷ giá lịch sử tại thời điểm mua ban đầu mới tái tạo được đầu ra",
    ],
  },
  "dd-w12-3": {
    a: "Vi phạm tính kịp thời (timeliness) nghĩa là người dùng đọc phải một bản sao cũ và thấy hệ thống ở trạng thái chưa mới nhất; sự không nhất quán đó chỉ là tạm thời và cuối cùng được giải quyết đơn giản bằng cách chờ và thử lại. Vi phạm tính toàn vẹn (integrity) là hư hỏng thật: mất dữ liệu, dữ liệu mâu thuẫn hoặc dẫn xuất sai; sự không nhất quán khi đó là vĩnh viễn, chờ và thử lại không sửa được mà phải kiểm tra và sửa chữa tường minh. Trong Hình 13-2, tính nguyên tử của giao dịch chuyển tiền không đến từ transaction mà từ việc ghi request event ban đầu vào log của tài khoản nguồn là một hành động nguyên tử. Một khi event đó đã nằm trong log, mọi event downstream cuối cùng cũng sẽ được ghi, có thể sau khi stream processor khôi phục từ crash và có thể kèm trùng lặp, và trùng lặp được loại bỏ nhờ request ID.",
    k: [
      "Vi phạm timeliness chỉ là đọc trạng thái cũ, tạm thời, hết khi chờ và thử lại",
      "Vi phạm integrity là hư hỏng vĩnh viễn, phải kiểm tra và sửa chữa tường minh",
      "Tính nguyên tử đến từ việc ghi request event ban đầu vào log tài khoản nguồn là một hành động nguyên tử",
      "Event downstream cuối cùng sẽ được ghi; trùng lặp bị loại nhờ request ID",
    ],
  },
  "dd-w12-4": {
    a: "Khi dữ liệu được trích xuất từ con người qua hạ tầng giám sát, quyền riêng tư không nhất thiết bị xói mòn mà bị chuyển giao cho bên thu thập dữ liệu: công ty về thực chất yêu cầu người dùng tin rằng họ sẽ làm điều đúng đắn với dữ liệu, tức quyền quyết định tiết lộ điều gì và giữ bí mật điều gì chuyển từ cá nhân sang công ty. Người dùng mất quyền tự quyết, còn công ty thực thi quyền riêng tư đó với mục tiêu tối đa hóa lợi nhuận của mình. Nguyên tắc data minimization của GDPR đòi dữ liệu cá nhân được thu thập cho các mục đích cụ thể, rõ ràng và giới hạn ở mức cần thiết cho các mục đích ấy. Triết lý big data thì ngược lại: tối đa hóa việc thu thập, kết hợp với các dataset khác rồi thử nghiệm, khám phá để tìm hiểu biết mới, tức dùng dữ liệu cho những mục đích không lường trước.",
    k: [
      "Quyền quyết định tiết lộ gì, giữ kín gì chuyển từ cá nhân sang công ty thu thập dữ liệu",
      "Công ty thực thi quyền đó theo mục tiêu tối đa hóa lợi nhuận của mình",
      "GDPR: thu thập cho mục đích cụ thể, rõ ràng và giới hạn ở mức cần thiết",
      "Big data: tối đa hóa thu thập, kết hợp dataset, khám phá cho mục đích không lường trước",
    ],
  },
};
