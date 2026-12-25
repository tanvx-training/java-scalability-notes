// Ngân hàng câu hỏi phỏng vấn Domain-Driven Design — 24 câu, 6 chủ đề × 4 cấp độ năng lực.
//
// Nguồn: bản dịch tiếng Việt Learning Domain-Driven Design (Vlad Khononov — O'Reilly, 2021).
// Mỗi câu trỏ chương nguồn qua `refs` để tra ngược.
//
// Cấp độ: 1 hiểu lý thuyết · 2 thực thi mã nguồn (có `code`) ·
// 3 phân tích đánh đổi (có `tradeoffs`) · 4 thiết kế & xử lý sự cố (có `incident`).
//
// GIỮ NGUYÊN id — tiến độ lưu theo id.

export const dddInterview = [
  // ===== ddd-strategic (ddd-iq01–ddd-iq04) =====
  {
    id: "ddd-iq01",
    field: "ddd",
    topic: "ddd-strategic",
    level: 1,
    minutes: 5,
    question: "Đội của bạn sắp dựng một nền tảng bán hàng và muốn biết nên dồn kỹ sư giỏi vào đâu. Bạn phân loại các mảng nghiệp vụ thế nào, và mỗi loại kéo theo cách triển khai ra sao?",
    mustCover: [
      "Core subdomain là chỗ công ty làm khác đối thủ, phức tạp và hay đổi: phải tự làm, giao cho người giỏi nhất",
      "Generic subdomain phức tạp nhưng đã có lời giải chung: mua hoặc dùng open source",
      "Supporting subdomain cần thiết nhưng đơn giản, không tạo lợi thế: làm đơn giản, có thể thuê ngoài hoặc đào tạo người mới",
      "Độ khó kỹ thuật một mình không quyết định loại; phải hỏi nó có tạo lợi thế cạnh tranh không",
    ],
    model: "Ba loại subdomain khác nhau ở lợi thế cạnh tranh, độ phức tạp và tính biến động, và ba trục đó dẫn thẳng tới quyết định triển khai. **Core** là chỗ công ty làm khác người khác: thuật toán xếp hạng, cách định tuyến sự cố, có khi là quy trình không dính gì tới phần mềm. Nó phức tạp có chủ đích để khó bị sao chép và đổi liên tục, nên phải làm in-house bằng kỹ thuật tốt nhất, không mua và không thuê ngoài. **Generic** cũng phức tạp (xác thực, mã hoá) nhưng mọi công ty làm giống nhau, lời giải đã được thử lửa, tự viết chỉ tốn thêm và kém an toàn hơn. **Supporting** đơn giản, chủ yếu là CRUD và ETL; thường không có sản phẩm sẵn nên vẫn phải làm, nhưng làm gọn, dùng framework phát triển nhanh, có thể thuê ngoài. Hai câu hỏi thử khi phân vân: có ai trả tiền riêng cho mảng này không (core hay supporting), và tự viết có rẻ hơn tích hợp giải pháp ngoài không (supporting hay generic). Phải xem lại phân loại theo thời gian vì một subdomain có thể đổi loại.",
    redFlags: [
      "Cho rằng cứ khó về kỹ thuật là core, nên tự viết hệ thống xác thực",
      "Coi supporting là không cần thiết hoặc có thể bỏ",
      "Lấy sơ đồ phòng ban làm danh sách subdomain rồi dừng ở đó",
    ],
    probes: [
      "Phòng chăm sóc khách hàng trông như generic. Có thể giấu core subdomain nào bên trong?",
      "Khi nào thì ngừng chia subdomain nhỏ hơn?",
    ],
    refs: ["ddd-01"],
  },
  {
    id: "ddd-iq02",
    field: "ddd",
    topic: "ddd-strategic",
    level: 2,
    minutes: 8,
    code: {
      lang: "java",
      text: `class Lead {
    Long id;
    ContactInfo contact;
    // marketing
    String campaignId;
    Instant capturedAt;
    // sales
    SalesStatus status;
    AgentId assignee;
    List<Call> calls;
    Money expectedRevenue;
}`,
    },
    question: "Một class `Lead` đang được cả module marketing lẫn module sales dùng, và mỗi lần một bên sửa thì bên kia hỏng. Bạn chẩn đoán gì, và sẽ tách lại ra sao?",
    mustCover: [
      "Cùng một từ nhưng hai nghĩa: marketing coi là thông báo có người quan tâm, sales coi là cả vòng đời bán hàng",
      "Tách thành hai bounded context, mỗi bên có model Lead riêng nhất quán với ngôn ngữ của nó",
      "Thêm tiền tố MarketingLead, SalesLead trong một model chung chỉ tăng tải nhận thức và lệch với ngôn ngữ nói",
      "Phải định nghĩa contract tích hợp giữa hai context và mỗi context chỉ một đội sở hữu",
    ],
    model: "Đây là hai mô hình bị nhét vào một class. Với marketing, lead là một thông báo rằng có người quan tâm; với sales, lead là một quy trình kéo dài có trạng thái, người phụ trách và lịch sử cuộc gọi. Ubiquitous language đòi mỗi từ chỉ một nghĩa, nhưng cũng phải phản ánh mental model của domain expert, mà hai phòng ban đang nghĩ khác nhau. Mô hình gộp chung thì quá nặng cho marketing và vẫn dễ sai cho sales. Cách làm là chia thành hai **bounded context**: Marketing giữ `Lead` chỉ gồm liên hệ, chiến dịch, thời điểm; Sales giữ `Lead` là aggregate có trạng thái và hành vi. Tiền tố kiểu `MarketingLead` không giải quyết được gì vì không ai nói như thế và hai bản hiện thực nằm sát nhau dễ bị dùng lẫn. Hai context nối với nhau qua contract: ví dụ Marketing phát một message đã định nghĩa, Sales dịch nó sang model của mình. Về tổ chức, một context chỉ một đội sở hữu; ranh giới logic có thể là module trước, nhưng bounded context là ranh giới vật lý với vòng đời deploy riêng.",
    redFlags: [
      "Đề xuất một canonical model toàn doanh nghiệp với mọi field của cả hai bên",
      "Đưa class ra thư viện dùng chung và coi như đã tách",
    ],
    probes: [
      "Nếu chỉ có một đội và domain còn mù mờ, bạn có tách vật lý ngay không?",
      "Bên nào là upstream, và pattern tích hợp nào hợp?",
    ],
    refs: ["ddd-03", "ddd-04"],
  },
  {
    id: "ddd-iq03",
    field: "ddd",
    topic: "ddd-strategic",
    level: 3,
    minutes: 10,
    question: "Context của bạn chứa core subdomain và phải lấy dữ liệu từ một hệ thống billing do đội khác sở hữu, đội đó không có động lực sửa API cho bạn. Bạn chọn pattern tích hợp nào và vì sao?",
    tradeoffs: [
      { option: "Anticorruption layer", when: "Context downstream là core, mô hình upstream lộn xộn hoặc hay đổi; chấp nhận thêm code dịch để giữ model sạch" },
      { option: "Conformist", when: "Mô hình upstream là chuẩn ngành hoặc đủ tốt, và giữ riêng model không đáng công" },
      { option: "Separate ways", when: "Chức năng là generic hoặc supporting, nhân đôi rẻ hơn phối hợp; không dùng cho core" },
      { option: "Shared kernel", when: "Phần mô hình chung nhỏ mà chi phí trùng lặp cao hơn chi phí phối hợp, có integration test cho mọi thay đổi" },
    ],
    mustCover: [
      "Quan hệ là customer–supplier với quyền lực nghiêng về upstream",
      "Core subdomain không nên conform: đặt anticorruption layer để model của mình không bị kéo theo model ngoài",
      "Chi phí của ACL là code dịch phải duy trì, đổi lại thay đổi của upstream chỉ chạm lớp dịch",
      "Nêu được khi nào conformist vẫn hợp lý",
    ],
    model: "Đội billing không có động lực hỗ trợ, nên đây là quan hệ customer–supplier mà upstream nắm quyền: partnership và open-host service là điều bạn không ép được. Còn lại chủ yếu là tuân theo hoặc dịch. Vì context của bạn chứa core subdomain, tôi chọn **anticorruption layer**: model core cần được thiết kế theo ngôn ngữ của domain expert, bám theo model billing sẽ kéo khái niệm ngoại lai vào và mỗi lần billing đổi là đổi lan khắp code. ACL gom toàn bộ phép dịch vào một chỗ; giá phải trả là thêm một thành phần phải viết, test và cập nhật. Nếu cần gom dữ liệu hoặc nhiều nơi cùng dùng bản dịch thì ACL có thể thành một service riêng có lưu trữ của nó. **Conformist** vẫn đúng khi model upstream là chuẩn ngành hoặc đơn giản đủ tốt, nhất là cho phần supporting. **Separate ways** không áp dụng ở đây vì billing không phải thứ nên viết lại cho riêng mình, và không bao giờ dùng cho core. Ghi quan hệ này lên context map để thấy bao nhiêu consumer đang phải tự vệ trước đội billing.",
    redFlags: [
      "Gọi thẳng DTO của billing từ trong aggregate vì làm vậy nhanh hơn",
      "Đề xuất đọc trực tiếp database của billing",
    ],
    probes: [
      "Context map cho thấy điều gì nếu mọi consumer của billing đều phải dựng ACL?",
      "Nếu bạn lại là upstream và muốn bảo vệ consumer thì làm gì?",
    ],
    refs: ["ddd-04", "ddd-09"],
  },
  {
    id: "ddd-iq04",
    field: "ddd",
    topic: "ddd-strategic",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Mỗi tính năng về đơn hàng đều phải sửa và deploy cùng lúc ba service do ba đội sở hữu; phát hành trễ liên tục và hay lỗi khi một service lên trước.",
      scale: "3 đội, 3 service dùng chung một thư viện model Order và một schema database, khoảng 2 lần phát hành mỗi tuần.",
      constraints: "Không được dừng phát triển tính năng quá một sprint; không viết lại từ đầu.",
    },
    question: "Bạn được giao chẩn đoán vì sao ba đội không thể phát hành độc lập và đề xuất đường sửa. Trình bày cách bạn làm.",
    mustCover: [
      "Model và database dùng chung là shared kernel phình to hoặc bounded context bị chia sai: thay đổi lan tức thì sang cả ba",
      "Vẽ context map hiện trạng và phân loại subdomain trước khi quyết định cắt lại",
      "Một tập use case gắn kết trên cùng dữ liệu không nên bị tách nhiều context; một context chỉ một đội sở hữu",
      "Thu hẹp phần chung còn contract tích hợp, chuyển dần theo từng bước có test tích hợp",
      "Ghi quyết định và đánh đổi để đo lại: số thay đổi phải deploy đồng thời",
    ],
    model: "Triệu chứng deploy đồng thời nói rằng ranh giới đang cắt sai: ba service chia nhau một mô hình và một schema, nên về thực chất chúng là một context do ba đội cùng sửa, trái nguyên tắc một context một đội. Bước đầu là vẽ context map như đang có và liệt kê những thay đổi gần đây chạm nhiều service, rồi tìm subdomain theo tập use case cùng làm việc trên cùng dữ liệu. Có hai hướng. Nếu quy trình đơn hàng là một khối gắn kết và domain còn biến động, **gộp lại** thành một context rộng do một đội sở hữu, bên trong chia module; refactor ranh giới logic rẻ hơn ranh giới vật lý nhiều. Nếu thực sự có ba mô hình khác nhau (đặt hàng, giao hàng, thanh toán), cho mỗi context model và dữ liệu riêng, thư viện chung chỉ còn contract tích hợp, upstream công bố published language có version, giao tiếp qua outbox nếu bất đồng bộ. Làm dần từng luồng, mỗi bước có integration test cho mọi context bị ảnh hưởng, vừa làm vừa giao tính năng. Chỉ số theo dõi là tỷ lệ thay đổi cần sửa hơn một context. Ghi quyết định và điều kiện xem lại vào ADR.",
    redFlags: [
      "Tách tiếp thành nhiều service nhỏ hơn để giảm coupling",
      "Giải quyết bằng lịch phát hành chung và thêm người điều phối, không động tới ranh giới",
    ],
    probes: [
      "Bạn dùng dấu hiệu gì để chọn giữa gộp và tách?",
      "Trong lúc chuyển tiếp, dữ liệu dùng chung được xử lý thế nào?",
    ],
    refs: ["ddd-04", "ddd-10", "ddd-13"],
  },

  // ===== ddd-tactical (ddd-iq05–ddd-iq08) =====
  {
    id: "ddd-iq05",
    field: "ddd",
    topic: "ddd-tactical",
    level: 1,
    minutes: 5,
    question: "Value object, entity và aggregate khác nhau ở đâu? Vì sao sách khuyên dùng value object nhiều nhất có thể?",
    mustCover: [
      "Value object được nhận diện bằng tổ hợp giá trị, immutable, không cần ID",
      "Entity có định danh và thay đổi theo thời gian; chỉ được hiện thực bên trong aggregate",
      "Aggregate là ranh giới nhất quán và transaction, chỉ sửa qua command của root",
      "Value object đóng gói kiểm tra hợp lệ và hành vi, tránh primitive obsession",
    ],
    model: "**Value object** được nhận diện hoàn toàn bằng giá trị: đổi một field là ra một giá trị khác, nên nó immutable và so sánh bằng nhau theo nội dung. Màu, tiền, số điện thoại, địa chỉ email là ví dụ. **Entity** cần field định danh vì hai instance có thể giống hệt thuộc tính mà vẫn khác nhau, và trạng thái của nó đổi theo thời gian; sách nhấn rằng entity không được dùng độc lập mà là thành phần của aggregate. **Aggregate** là một cụm entity và value object chia sẻ một ranh giới transaction: mọi dữ liệu trong đó phải strongly consistent, bên ngoài chỉ được đọc và muốn thay đổi phải gọi command qua aggregate root, mỗi transaction chỉ commit một instance. Dùng value object rộng rãi vì ba lợi ích: code nói đúng ubiquitous language thay vì truyền `String` và `int` theo quy ước; luật kiểm tra và phép tính nằm một chỗ, không bị lặp ở service; và immutability nghĩa là không side effect, thread safe. Đặc biệt với tiền, dùng kiểu nguyên thuỷ dễ sinh lỗi làm tròn.",
    redFlags: [
      "Coi value object chỉ là DTO có getter và setter",
      "Mỗi bảng trong database ứng với một aggregate",
    ],
    probes: [
      "Vì sao `String` trong Java có thể xem là value object?",
      "Domain service khác aggregate thế nào?",
    ],
    refs: ["ddd-06"],
  },
  {
    id: "ddd-iq06",
    field: "ddd",
    topic: "ddd-tactical",
    level: 2,
    minutes: 8,
    code: {
      lang: "java",
      text: `void logVisit(UUID userId) {
    db.execute(
        "UPDATE users SET visits = visits + 1 WHERE id = ?",
        userId);
}

// REST controller gọi logVisit rồi trả 200.
// Client timeout thì tự gọi lại.`,
    },
    question: "Method chỉ cập nhật một cột trong một bảng. Vì sao nó vẫn có thể làm hỏng dữ liệu, và bạn sửa thế nào?",
    mustCover: [
      "Đây là distributed transaction ngầm: trạng thái đổi ở database và kết quả còn phải tới được bên gọi",
      "Phản hồi mất sau khi đã commit thì bên gọi thử lại và bộ đếm tăng hai lần",
      "Sửa bằng idempotency: bên gọi truyền giá trị đích hoặc khoá nhận diện request",
      "Hoặc optimistic concurrency: chỉ cập nhật khi giá trị hiện tại đúng bằng giá trị bên gọi đã đọc",
    ],
    model: "Câu `UPDATE` tự nó atomic, nhưng thao tác nghiệp vụ không dừng ở database: nó còn phải báo cho bên gọi là đã xong. Nếu mạng đứt hoặc tiến trình chết sau khi commit, client thấy lỗi và gọi lại, `visits` tăng 2 thay vì 1. Đó là một distributed transaction ngầm giữa database và tiến trình bên ngoài, và transaction script đã không giữ được cam kết thành công trọn vẹn hoặc thất bại trọn vẹn từ góc nhìn hệ thống. Cách sửa thứ nhất là làm thao tác idempotent: bên gọi đọc giá trị, tự tính và gửi giá trị đích, gọi lại bao nhiêu lần kết quả vẫn thế. Cách thứ hai là optimistic concurrency: gửi giá trị đã đọc và cập nhật với `WHERE id = ? AND visits = ?`; lần gọi lặp không khớp nên không đổi gì. Cách hai còn chặn được hai bên cùng ghi đè. Chọn cách nào tuỳ nghiệp vụ, và cũng nên hỏi sai lệch một lượt đếm trong một triệu có đáng để làm thêm không.",
    redFlags: [
      "Bọc thêm database transaction quanh một câu lệnh và cho là xong",
      "Bảo client đừng retry",
    ],
    probes: [
      "Nếu thay vì tăng bộ đếm, method publish một message sau khi commit thì lỗi gì xuất hiện?",
      "Khi nào chấp nhận đếm sai?",
    ],
    refs: ["ddd-05"],
  },
  {
    id: "ddd-iq07",
    field: "ddd",
    topic: "ddd-tactical",
    level: 3,
    minutes: 10,
    question: "Một subdomain về hạn mức tín dụng có luật phức tạp. Đội đang tranh luận giữa active record, domain model và event-sourced domain model. Bạn quyết định theo gì?",
    tradeoffs: [
      { option: "Active record", when: "Logic chỉ là CRUD và kiểm tra đầu vào, cấu trúc dữ liệu phức tạp" },
      { option: "Domain model", when: "Có invariant và chuyển trạng thái phức tạp, chỉ cần trạng thái hiện tại" },
      { option: "Event-sourced domain model", when: "Theo dõi tiền, cần audit log nhất quán hoặc phân tích lịch sử hành vi; đội chấp nhận CQRS và học thêm" },
    ],
    mustCover: [
      "Luật phức tạp loại active record và transaction script",
      "Hỏi trước: có tiền, audit bắt buộc hay cần phân tích hành vi không; có thì event sourcing",
      "Giá của event sourcing: đường cong học, tiến hoá schema event, kiến trúc kéo theo CQRS",
      "Quyết định theo nhu cầu nghiệp vụ, không theo sở thích công nghệ",
    ],
    model: "Đi theo cây quyết định của sách. Câu đầu: subdomain này có theo dõi tiền, bị buộc có audit log, hay doanh nghiệp muốn phân tích sâu hành vi của nó không? Hạn mức tín dụng gần như chắc chắn chạm vào tiền và kiểm toán, nên ứng viên đầu là **event-sourced domain model**: event là source of truth, dựng lại được trạng thái ở bất kỳ thời điểm nào, truy được vì sao hạn mức đổi, và thêm projection mới từ dữ liệu cũ. Giá phải trả là đội phải học cách nghĩ mới, đổi schema event không đơn giản như đổi bảng, và gần như bắt buộc dùng CQRS để truy vấn được. Nếu nghiệp vụ xác nhận không cần lịch sử lẫn audit, **domain model** là đủ: aggregate bảo vệ invariant, lưu trạng thái hiện tại, chỉ phát vài domain event cần thiết. **Active record** không hợp vì business logic nằm ngoài cấu trúc dữ liệu, luật phức tạp sẽ lặp và lệch nhau. Dù chọn gì, ghi lý do thành ADR và điều kiện để xem lại.",
    redFlags: [
      "Chọn event sourcing vì đang dùng Kafka",
      "Coi ghi thêm một file log là tương đương audit log của event sourcing",
    ],
    probes: [
      "Nếu đội chưa từng làm event sourcing và hệ thống đang là active record, bạn đi từng bước thế nào?",
      "Kiến trúc và chiến lược test đi kèm lựa chọn của bạn là gì?",
    ],
    refs: ["ddd-07", "ddd-10"],
  },
  {
    id: "ddd-iq08",
    field: "ddd",
    topic: "ddd-tactical",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Agent liên tục nhận lỗi concurrency khi lưu ticket; một số thao tác phải bấm lại 3 đến 4 lần.",
      scale: "Aggregate Customer chứa toàn bộ ticket và message; khách lớn có 2.000 ticket, hơn 40 agent thao tác cùng lúc.",
      constraints: "Luật gán lại ticket khi agent không đọc message trong hạn phải vẫn đúng.",
    },
    question: "Hãy tìm nguyên nhân và thiết kế lại ranh giới aggregate.",
    mustCover: [
      "Aggregate quá lớn: mọi thay đổi của một khách tranh cùng một version nên đụng nhau",
      "Chỉ giữ trong aggregate dữ liệu mà luật cần strongly consistent",
      "Ticket thành aggregate gồm message của nó; customer và agent tham chiếu bằng ID",
      "Mỗi transaction một aggregate; việc xuyên aggregate dùng domain event, saga, eventual consistency",
    ],
    model: "Optimistic concurrency so version của cả aggregate. Khi Customer ôm 2.000 ticket và mọi message, một agent sửa ticket này làm version tăng và mọi agent khác đang sửa ticket không liên quan đều bị từ chối, cộng thêm chi phí nạp một đồ thị khổng lồ. Câu hỏi để cắt là dữ liệu nào phải strongly consistent thì luật mới đúng. Luật gán lại ticket cần trạng thái escalate, thời hạn và cờ đã đọc của message: nếu cờ đã đọc chỉ eventually consistent, nhiều ticket bị gán lại oan. Vậy **Ticket** là aggregate root, message nằm trong nó; khách hàng, sản phẩm, agent chỉ tham chiếu bằng ID. Mỗi transaction commit đúng một ticket. Những gì trước đây làm chung transaction trên Customer, ví dụ thống kê số ticket mở, chuyển thành phản ứng với domain event phát qua outbox, chấp nhận trễ. Nếu có invariant thật sự trải nhiều ticket của một khách thì phải xác nhận lại với domain expert, vì đó là chỗ ranh giới mới có thể sai. Đo tỷ lệ xung đột trước và sau.",
    redFlags: [
      "Bỏ kiểm tra version để hết lỗi",
      "Chuyển sang pessimistic lock trên Customer",
      "Tách message ra aggregate riêng mà không xét luật gán lại",
    ],
    probes: [
      "Di chuyển dữ liệu và code thế nào khi hệ thống đang chạy?",
      "Khi vẫn còn xung đột trên cùng một ticket thì xử lý ra sao?",
    ],
    refs: ["ddd-06", "ddd-11"],
  },

  // ===== ddd-arch (ddd-iq09–ddd-iq12) =====
  {
    id: "ddd-iq09",
    field: "ddd",
    topic: "ddd-arch",
    level: 1,
    minutes: 5,
    question: "Layered architecture và ports & adapters giống và khác nhau thế nào? Vì sao domain model hợp với cái sau?",
    mustCover: [
      "Layered chia theo mối quan tâm kỹ thuật, phụ thuộc đi từ trên xuống, business logic phụ thuộc data access",
      "Ports & adapters đảo phụ thuộc theo DIP: business logic ở giữa, định nghĩa port, hạ tầng hiện thực adapter",
      "Aggregate và value object phải không biết gì về persistence",
      "Layered hợp transaction script và active record",
    ],
    model: "Cả hai đều tách giao diện, nghiệp vụ và lưu trữ, và thật ra có thể biến cái này thành cái kia. Khác biệt là chiều phụ thuộc. Trong **layered architecture**, presentation gọi business logic, business logic gọi data access, mỗi tầng phụ thuộc tầng ngay dưới, nên nghiệp vụ gắn với cách lưu dữ liệu. Điều đó không sao với transaction script và active record, vì active record vốn đã gắn cấu trúc dữ liệu với truy cập database. **Ports & adapters** gom presentation và data access thành hạ tầng rồi áp dependency inversion: business logic nằm giữa, khai báo các interface (port) nó cần, còn hạ tầng viết adapter hiện thực chúng và được nối vào bằng dependency injection; một application layer làm façade cho các thao tác công khai. Domain model đòi aggregate và value object là object thuần, không chứa lời gọi database hay framework, nên chiều phụ thuộc này đáp ứng tự nhiên, còn trong layered phải xoay xở vất vả. Hexagonal, onion, clean architecture là các tên khác của cùng ý tưởng.",
    redFlags: [
      "Lẫn layer (ranh giới logic) với tier (đơn vị deploy được)",
      "Cho rằng clean architecture là một pattern khác hẳn về nguyên tắc",
    ],
    probes: [
      "Khi nào thêm service layer chỉ là lặp lại interface?",
      "CQRS thêm gì lên ports & adapters?",
    ],
    refs: ["ddd-08"],
  },
  {
    id: "ddd-iq10",
    field: "ddd",
    topic: "ddd-arch",
    level: 2,
    minutes: 8,
    code: {
      lang: "java",
      text: `@Transactional
void deactivate(CampaignId id, String reason) {
    Campaign c = repo.load(id);
    c.deactivate(reason);
    repo.save(c);
    bus.publish(new CampaignDeactivated(id, reason));
}`,
    },
    question: "Đoạn này publish event trong cùng method có transaction. Chuyện gì có thể sai, và bạn thiết kế lại thế nào?",
    mustCover: [
      "Event có thể tới subscriber trước khi commit, hoặc commit thất bại mà event đã gửi và không thu hồi được",
      "Chuyển publish ra sau commit vẫn mất event nếu tiến trình chết hoặc bus lỗi",
      "Outbox: ghi trạng thái và event trong cùng một transaction, relay publish rồi đánh dấu",
      "Outbox là at-least-once nên consumer phải khử trùng lặp",
    ],
    model: "`publish` gửi đi ngay, còn transaction chỉ commit khi method kết thúc. Subscriber có thể nhận tin chiến dịch đã tắt trong khi database còn chưa đổi, và nếu commit thất bại vì xung đột version hay database lỗi thì event đã ra ngoài không lấy lại được. Dời `publish` ra sau commit chỉ đổi hướng lỗi: tiến trình chết hoặc bus sập giữa hai bước thì trạng thái đã đổi mà không ai biết. Không có thứ tự nào của hai lệnh tới hai hệ thống là an toàn. **Outbox pattern**: trong một atomic transaction, lưu cả trạng thái aggregate lẫn event vào bảng outbox; một message relay đọc event mới (polling hoặc tail transaction log), publish, rồi đánh dấu đã gửi hoặc xoá. Với NoSQL không có transaction nhiều document thì nhúng event vào chính document của aggregate. Bảo đảm thu được là at-least-once: relay chết sau khi publish nhưng trước khi đánh dấu sẽ gửi lại, nên consumer phải idempotent. Nên publish event public đã định nghĩa thay vì để lộ event nội bộ.",
    redFlags: [
      "Thêm retry quanh `publish` rồi coi là tin cậy",
      "Nói outbox cho exactly-once",
    ],
    probes: [
      "Polling publisher cần gì ở database để không thành nút thắt?",
      "Publish event ngay từ trong aggregate tệ thêm ở điểm nào?",
    ],
    refs: ["ddd-09"],
  },
  {
    id: "ddd-iq11",
    field: "ddd",
    topic: "ddd-arch",
    level: 3,
    minutes: 10,
    question: "Quy trình kích hoạt chiến dịch phải đi qua aggregate Campaign và context xuất bản. Bạn dùng saga hay process manager, và ranh giới nào không được vượt?",
    tradeoffs: [
      { option: "Saga", when: "Luồng tuyến tính, mỗi event ánh xạ thẳng tới một command kèm hành động bù" },
      { option: "Process manager", when: "Có rẽ nhánh if-else và trạng thái nhiều bước, phải được khởi tạo tường minh" },
      { option: "Gộp vào một aggregate", when: "Các dữ liệu thực sự phải strongly consistent để luật đúng" },
    ],
    mustCover: [
      "Saga khớp event với command và phát compensating action khi một bước lỗi",
      "Process manager giữ trạng thái và quyết định bước tiếp theo",
      "Cả hai chỉ cho eventual consistency; không dùng để vá ranh giới aggregate sai",
      "Command phát ra từ saga có trạng thái nên đi qua outbox",
    ],
    model: "Nếu luồng chỉ là: `CampaignActivated` thì gửi quảng cáo, `PublishingConfirmed` thì ghi nhận, `PublishingRejected` thì đánh dấu bị từ chối, đó là **saga**: khớp event với command, bước lỗi có hành động bù, được khởi tạo ngầm khi thấy event đầu tiên, có thể không cần state. Nếu quy trình có nhánh, ví dụ cần quản lý duyệt lại khi đổi lựa chọn, hết phòng thì huỷ vé, thì logic chọn hướng đi là business logic: dùng **process manager**, có ID riêng, lưu trạng thái (thường là aggregate, có thể event-sourced) và được khởi tạo tường minh. Dấu hiệu thực dụng là trong saga bắt đầu xuất hiện if-else. Với cả hai, không hai transaction nào atomic với nhau: chỉ dữ liệu trong một aggregate mới strongly consistent. Nếu nghiệp vụ không chịu được trạng thái lệch tạm thời thì đó là tín hiệu các dữ liệu phải ở cùng aggregate, không phải viết saga tinh vi hơn. Để command không mất khi tiến trình sập, ghi command cần gửi cùng trạng thái rồi cho relay thực thi, consumer chịu được gửi lặp.",
    redFlags: [
      "Coi saga là distributed transaction có rollback",
      "Dùng two-phase commit cho mọi luồng liên context",
    ],
    probes: [
      "Người dùng nhìn thấy gì trong khoảng saga chưa xong?",
      "Compensating action khác rollback ở đâu?",
    ],
    refs: ["ddd-09"],
  },
  {
    id: "ddd-iq12",
    field: "ddd",
    topic: "ddd-arch",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Màn hình tìm kiếm hiển thị trạng thái cũ hoặc sai; một số bản ghi không bao giờ xuất hiện và không ai biết vá thế nào ngoài sửa tay.",
      scale: "Read model trong search index được cập nhật chỉ bằng consumer đọc message bus, khoảng 3 triệu bản ghi, message đôi khi trùng và đảo thứ tự.",
      constraints: "Ghi vẫn phải chạy bình thường trong lúc sửa; cần khả năng thêm read model mới sau này.",
    },
    question: "Bạn chẩn đoán gì và thiết kế lại đường projection ra sao?",
    mustCover: [
      "Projection bất đồng bộ thuần dễ sai khi message trùng, sai thứ tự hoặc mất, và khó dựng lại",
      "Command execution model là source of truth strongly consistent; read model phải xoá và dựng lại được",
      "Projection đồng bộ kiểu catch-up theo checkpoint, projection bất đồng bộ chỉ là phần thêm",
      "Checkpoint phải tăng dần nhất quán để không bỏ sót; dựng lại bằng cách đặt checkpoint về 0",
    ],
    model: "Read model chỉ là projection được cache, nhưng ở đây nó không có đường nào dựng lại từ nguồn: message trùng làm cộng lặp, sai thứ tự làm trạng thái cũ đè trạng thái mới, message mất thì bản ghi biến mất vĩnh viễn. Sách khuyên luôn có **synchronous projection** và chỉ thêm projection bất đồng bộ bên trên. Cách làm: mỗi bản ghi ở command execution model mang một checkpoint tăng dần (ví dụ rowversion hoặc bộ đếm); projection engine đọc các bản ghi có checkpoint lớn hơn mốc đã xử lý, cập nhật read model theo ID nên chạy lại không sao, rồi lưu mốc mới. Cần bảo đảm không bản ghi nào xuất hiện sau với checkpoint nhỏ hơn mốc đã đọc, nếu không sẽ bị bỏ qua. Để sửa dữ liệu hiện tại, dựng index mới bên cạnh bằng cách đặt checkpoint về 0, đuổi kịp rồi chuyển alias sang; ghi không bị ảnh hưởng. Read model mới sau này làm y hệt. Đường bất đồng bộ nếu giữ để giảm độ trễ thì phải so version để bỏ message cũ.",
    redFlags: [
      "Cho ứng dụng ghi đồng thời vào database và index rồi mong khớp",
      "Sửa trực tiếp dữ liệu trong read model",
    ],
    probes: [
      "Command có được trả dữ liệu về không, và lấy từ model nào?",
      "Giao diện cần thấy ngay thay đổi vừa ghi thì làm sao?",
    ],
    refs: ["ddd-08"],
  },

  // ===== ddd-evolve (ddd-iq13–ddd-iq16) =====
  {
    id: "ddd-iq13",
    field: "ddd",
    topic: "ddd-evolve",
    level: 1,
    minutes: 5,
    question: "Vì sao sách khuyên bắt đầu với bounded context rộng khi domain còn chưa rõ?",
    mustCover: [
      "Thay đổi trải nhiều context rất tốn kém vì phải phối hợp đội và deploy",
      "Refactor ranh giới logic rẻ hơn nhiều ranh giới vật lý",
      "Core subdomain biến động và bất định nhất nên dễ cắt sai nhất",
      "Phân rã tiếp khi đã tích luỹ domain knowledge",
    ],
    model: "Ranh giới context tốt khi một thay đổi nghiệp vụ nằm gọn bên trong. Khi chưa hiểu domain, xác suất vẽ sai ranh giới cao, và cái giá của sai ranh giới vật lý rất lớn: thay đổi phải phối hợp nhiều đội, đổi contract, deploy theo thứ tự, mà vì sửa đắt nên thường bị bỏ mặc thành technical debt. Trong một context rộng chứa nhiều subdomain, ranh giới giữa chúng chỉ là module hay package, chuyển một đoạn logic sang chỗ khác là refactor bình thường. Lời khuyên này dành chủ yếu cho context chứa core subdomain, nơi logic vừa phức tạp vừa đổi liên tục; có thể gom luôn những subdomain nó tương tác nhiều vào cùng context. Generic và supporting ổn định hơn nên ít rủi ro. Khi logic đã ổn định và ranh giới đã lộ ra, hoặc có lý do như thêm đội mới hay cần scale và phát hành riêng, mới tách vật lý. Kích thước tự thân là heuristic yếu: kích thước context là hệ quả của mô hình nó chứa.",
    redFlags: [
      "Lấy số dòng code hoặc quy tắc càng nhỏ càng tốt làm tiêu chí",
      "Hiểu context rộng thành big ball of mud không có module",
    ],
    probes: [
      "Dấu hiệu nào cho thấy đã đến lúc tách?",
      "Trong context rộng, bạn giữ ranh giới logic bằng gì?",
    ],
    refs: ["ddd-10", "ddd-11"],
  },
  {
    id: "ddd-iq14",
    field: "ddd",
    topic: "ddd-evolve",
    level: 2,
    minutes: 8,
    code: {
      lang: "java",
      text: `class Ticket {   // active record
    public void setStatus(Status s) { this.status = s; }
    public void setAssignee(AgentId a) { this.assignee = a; }
    public void setEscalated(boolean e) { this.escalated = e; }
}

// trong EscalationService, ReassignJob, TicketController:
ticket.setEscalated(true);
ticket.setAssignee(nextAgent);
ticket.save();`,
    },
    question: "Luật quanh ticket ngày càng rối và ba nơi cùng gọi setter. Bạn chuyển sang domain model từng bước như thế nào?",
    mustCover: [
      "Tìm value object trước và đưa logic liên quan vào chúng",
      "Đặt setter thành private để lỗi compile chỉ ra mọi chỗ sửa trạng thái, rồi chuyển logic vào trong object",
      "Tìm ranh giới transaction nhỏ nhất làm aggregate, tham chiếu aggregate khác bằng ID",
      "Chọn aggregate root làm cửa duy nhất",
      "Đi từng bước nhỏ, không viết lại và không nhảy thẳng sang event sourcing",
    ],
    model: "Đầu tiên gom những gì có thể thành value object bất biến, như mức ưu tiên, thời hạn phản hồi, và chuyển phép kiểm tra cùng phép tính vào đó; bước này an toàn và có lợi ngay. Tiếp theo đặt mọi setter thành private: code không compile, và đó là mục đích, vì danh sách lỗi chính là bản đồ những nơi đang điều khiển trạng thái từ bên ngoài. Mỗi chỗ đổi thành một method mang tên nghiệp vụ trên `Ticket`, ví dụ `escalate(reason)` tự kiểm tra điều kiện rồi mới đổi trạng thái và phân công. Sau khi logic đã về đúng chỗ, xét dữ liệu nào phải strongly consistent để luật đúng; phần đó là aggregate, giữ nhỏ nhất có thể, phần còn lại tham chiếu bằng ID. Chỉ định `Ticket` làm root, đóng các method của object bên trong, thêm version để chống ghi đè, và controller, job chỉ còn nạp, gọi command, lưu. Cần event sourcing thì làm sau, khi ranh giới aggregate đã đúng; sai ranh giới trong mô hình event-sourced đắt hơn nhiều.",
    redFlags: [
      "Thêm một `TicketManager` gom mọi setter rồi gọi đó là domain model",
      "Viết lại toàn bộ trên nhánh riêng trong nhiều tháng",
    ],
    probes: [
      "Nếu có luật chạm hai ticket cùng lúc thì sao?",
      "Testing strategy đổi thế nào sau khi chuyển?",
    ],
    refs: ["ddd-11", "ddd-06"],
  },
  {
    id: "ddd-iq15",
    field: "ddd",
    topic: "ddd-evolve",
    level: 3,
    minutes: 10,
    question: "Bạn quyết định chuyển một aggregate dựa trên trạng thái sang event-sourced, nhưng dữ liệu cũ không có lịch sử. Xử lý phần quá khứ thế nào?",
    tradeoffs: [
      { option: "Sinh lại các event quá khứ xấp xỉ", when: "Cần stream trông giống lịch sử thật và suy được từ trạng thái; chấp nhận thiếu chi tiết mà người đọc có thể không nhận ra" },
      { option: "Migration event khởi tạo từ trạng thái hiện tại", when: "Muốn nói rõ là không biết quá khứ; chấp nhận projection phải xử lý event này mãi mãi" },
      { option: "Giữ state-based", when: "Không có nhu cầu audit hay phân tích đủ lớn để trả giá cho migration" },
    ],
    mustCover: [
      "Dữ liệu chi tiết của quá khứ không tồn tại nên không thể khôi phục đầy đủ",
      "Event sinh lại phải project ra đúng trạng thái gốc và kiểm chứng được bằng so sánh",
      "Migration event làm sự thiếu hụt tường minh nhưng để dấu vết legacy vĩnh viễn",
      "Ranh giới aggregate phải đúng trước khi chuyển",
    ],
    model: "Không có cách nào lấy lại lịch sử chưa từng được ghi, nên câu hỏi là thể hiện khoảng trống đó ra sao. Cách một: từ trạng thái suy ra một chuỗi event hợp lý (được khởi tạo, được liên hệ, đặt hàng, xác nhận thanh toán) sao cho project lại đúng bằng bản ghi gốc; dễ test bằng so sánh từng aggregate. Nhược điểm là stream trông đáng tin hơn thực tế: không biết đã gọi bao nhiêu lần, phân tích sau này dễ rút kết luận sai. Cách hai: một migration event mang nguyên trạng thái hiện tại làm điểm khởi đầu; trung thực, đơn giản, nhưng mọi projection về sau, nhất là với CQRS, phải luôn biết xử lý nó. Tôi chọn cách hai khi dữ liệu dùng cho audit, vì bịa ra lịch sử trong audit log nguy hiểm hơn thừa nhận thiếu. Trước khi làm, xác nhận aggregate đang state-based đã có ranh giới đúng, và xác nhận nghiệp vụ thật sự cần lịch sử từ nay về sau.",
    redFlags: [
      "Cho rằng có thể suy lại toàn bộ lịch sử từ trạng thái",
      "Chuyển thẳng từ active record sang event sourcing trong một lần",
    ],
    probes: [
      "Sau migration, đổi schema của một event đã lưu thì làm gì?",
      "Bạn kiểm chứng migration đúng bằng cách nào?",
    ],
    refs: ["ddd-11", "ddd-07"],
  },
  {
    id: "ddd-iq16",
    field: "ddd",
    topic: "ddd-evolve",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Module tính hoa hồng vốn đơn giản nay mỗi thay đổi mất nhiều ngày và hay sai tiền; kinh doanh liên tục đòi thêm quy tắc thưởng.",
      scale: "Active record điều phối bởi một service layer khoảng 4.000 dòng, chạy trả hoa hồng hằng tháng cho vài trăm nhân viên sales.",
      constraints: "Kỳ trả hoa hồng không được sai hay trễ trong lúc chuyển đổi.",
    },
    question: "Điều gì đã xảy ra với subdomain này, và kế hoạch của bạn là gì?",
    mustCover: [
      "Nỗi đau khi hiện thực là tín hiệu subdomain đã đổi loại, từ supporting thành core",
      "Xác nhận với nghiệp vụ: quy tắc mới có mang lại lợi nhuận không hay là độ phức tạp thừa",
      "Đánh giá lại quyết định chiến lược: đưa về in-house, bảo vệ model, xem lại tích hợp",
      "Refactor dần sang domain model hoặc event-sourced theo yêu cầu về tiền và audit",
      "Có lớp đối chiếu kết quả cũ và mới trước khi chuyển",
    ],
    model: "Supporting subdomain theo định nghĩa đơn giản. Khi độ phức tạp tăng liên tục và codebase không đỡ nổi, đó là tín hiệu phải phân loại lại. Trước hết nói chuyện với domain expert: nếu các quy tắc thưởng thật sự làm tăng lợi nhuận thì đây đang thành **core subdomain**; nếu không, đó là accidental business complexity và nên đơn giản hoá yêu cầu. Giả sử là core: đưa về đội in-house, xây ubiquitous language quanh hoa hồng, tách ranh giới để model không bị các nơi khác sửa. Về tactical, tiền và nhu cầu giải thích con số trỏ tới event-sourced domain model, nhưng đi từng bước: rút value object cho tiền và tỷ lệ, khép setter, tạo aggregate state-based với ranh giới đúng, sau đó mới sang event. Trong thời gian chuyển, chạy bản mới song song và đối chiếu từng khoản với bản cũ trước khi cho nó trả tiền, mỗi loại quy tắc chuyển một đợt. Lịch sử không có thì dùng migration event. Ghi quyết định và lý do phân loại mới lại để lần sau biết khi nào xem xét tiếp.",
    redFlags: [
      "Chỉ thêm if vào service layer và tăng test thủ công",
      "Viết lại toàn bộ rồi chuyển trong một đêm cuối tháng",
    ],
    probes: [
      "Nếu nghiệp vụ nói đây vẫn chỉ là supporting nhưng luật cần domain model thì bạn hiểu ra sao?",
      "Testing strategy cho bản mới khác gì bản cũ?",
    ],
    refs: ["ddd-11", "ddd-A"],
  },

  // ===== ddd-practice (ddd-iq17–ddd-iq20) =====
  {
    id: "ddd-iq17",
    field: "ddd",
    topic: "ddd-practice",
    level: 1,
    minutes: 5,
    question: "EventStorming là gì, mô hình được làm giàu theo trình tự nào, và giá trị chính của buổi làm nằm ở đâu?",
    mustCover: [
      "Workshop low-tech nhiều vai trò cùng mô hình hoá một business process trên dòng thời gian",
      "Bắt đầu từ domain event viết ở thì quá khứ, rồi sắp thứ tự, pain point, pivotal event",
      "Sau đó thêm command, policy, read model, hệ thống ngoài, aggregate, bounded context",
      "Giá trị chính là chia sẻ tri thức và hình thành ubiquitous language, hơn là bức sơ đồ",
    ],
    model: "EventStorming là buổi động não bằng giấy dán, nơi kỹ sư, domain expert, product owner, tester cùng dựng lại một quy trình nghiệp vụ. Mọi người viết **domain event** ở thì quá khứ, chưa cần thứ tự; rồi xếp lên dòng thời gian, happy path trước, nhánh lỗi sau; đánh dấu **pain point**; tìm **pivotal event** đánh dấu chuyển giai đoạn. Tiếp theo mới thêm **command** đứng trước event kèm actor, **policy** tự động phản ứng với event, **read model** actor xem trước khi quyết định, **external system**, nhóm lại thành **aggregate** nhận command phát event, và cuối cùng gom aggregate liên quan thành ứng viên **bounded context**. Quy trình là gợi ý, có thể chỉ chạy bốn bước đầu để lấy bức tranh lớn. Thứ đáng giá nhất là trong lúc làm, mental model của các bên được đồng bộ, mâu thuẫn và chỗ hổng lộ ra, thuật ngữ được thống nhất. Không nên dùng cho quy trình tuần tự đơn giản.",
    redFlags: [
      "Để kỹ sư tự làm một mình rồi gửi domain expert xem",
      "Bắt đầu bằng việc vẽ class và bảng",
    ],
    probes: [
      "Vì sao bỏ ghế ra khỏi phòng và giới hạn số người?",
      "Làm từ xa thì điều chỉnh gì?",
    ],
    refs: ["ddd-12"],
  },
  {
    id: "ddd-iq18",
    field: "ddd",
    topic: "ddd-practice",
    level: 2,
    minutes: 8,
    code: {
      lang: "gherkin",
      text: `Scenario: update campaign
  Given a row in campaigns with status = 2
  And no rows in active_placements for campaign_id
  When the user clicks the publish button
  Then the API returns HTTP 409`,
    },
    question: "Một đồng nghiệp đưa scenario này làm tài liệu hành vi để domain expert duyệt. Bạn sửa gì và vì sao?",
    mustCover: [
      "Viết bằng ngôn ngữ nghiệp vụ, bỏ tên bảng, mã trạng thái, nút bấm và mã HTTP",
      "Nêu rõ luật: chiến dịch chỉ được xuất bản khi có ít nhất một placement đang hoạt động",
      "Thuật ngữ phải một nghĩa và trùng với từ dùng trong code",
      "Domain expert đọc và kiểm chứng; ngôn ngữ được tiến hoá liên tục",
    ],
    model: "Scenario này mô tả cách hiện thực, không mô tả nghiệp vụ: domain expert không biết `status = 2` hay bảng `active_placements`, nên không thể nói nó đúng hay sai. Tôi viết lại theo lời họ nói: cho một chiến dịch ở trạng thái bản nháp và không có placement nào đang hoạt động; khi người quản lý chiến dịch xuất bản nó; thì việc xuất bản bị từ chối và chiến dịch vẫn là bản nháp. Tên scenario nêu luật thay vì update campaign, vì update không phải từ nghiệp vụ. Trong lúc viết, hỏi lại expert những chỗ dễ có hai nghĩa: placement đang hoạt động nghĩa là gì, có ngoại lệ không. Kết quả phải dùng cùng từ trong code, ví dụ method `publish()` và kiểu `Placement`, để không phải dịch qua lại. Gherkin bù cho glossary vốn chỉ tốt với danh từ. Mã HTTP và ràng buộc dữ liệu vẫn cần test, nhưng đặt ở tầng test kỹ thuật riêng.",
    redFlags: [
      "Cho rằng domain expert nên học schema để đọc được test",
      "Kỳ vọng glossary trên wiki thay được việc dùng ngôn ngữ hằng ngày",
    ],
    probes: [
      "Nếu hai expert dùng cùng một từ với hai nghĩa thì sao?",
      "Công ty không nói tiếng Anh thì đặt tên trong code thế nào?",
    ],
    refs: ["ddd-02"],
  },
  {
    id: "ddd-iq19",
    field: "ddd",
    topic: "ddd-practice",
    level: 3,
    minutes: 10,
    question: "Bạn cần hiện đại hoá một monolith legacy đang nuôi doanh thu. Strangler, refactor tại chỗ hay viết lại: bạn chọn thế nào?",
    tradeoffs: [
      { option: "Strangler fig", when: "Muốn dựng context mới cho yêu cầu mới, chuyển dần chức năng sau một façade, ngừng phát triển bản cũ" },
      { option: "Refactor tại chỗ", when: "Cấu trúc còn cứu được; chỉnh module theo subdomain rồi đưa dần value object, aggregate vào" },
      { option: "Viết lại toàn bộ", when: "Hiếm khi hợp lý: rủi ro lớn, ít được lãnh đạo ủng hộ" },
    ],
    mustCover: [
      "Nghĩ lớn, bắt đầu nhỏ; trước hết làm ranh giới logic khớp subdomain",
      "Ưu tiên chỗ lệch đau nhất giữa giá trị nghiệp vụ và cách hiện thực, thường ở core",
      "Strangler thường đi kèm façade và có thể tạm dùng chung database, với điều kiện bản cũ sớm nghỉ hưu",
      "Khôi phục domain knowledge bằng ubiquitous language và EventStorming",
    ],
    model: "Bắt đầu bằng phân tích: subdomain nào là core, context map hiện tại ra sao, đau nhất ở đâu. Bước rẻ và an toàn là chỉnh namespace, package cho khớp subdomain, không sửa logic. Sau đó mới quyết định theo từng phần. **Strangler** hợp khi phần cũ quá khó sửa nhưng có thể chặn request ở ngoài: context mới nhận yêu cầu mới và nhận dần chức năng cũ, façade định tuyến, bản cũ chỉ còn hotfix. Trong giai đoạn này được phép dùng chung database để tránh tích hợp phức tạp, nhưng phải có lịch cho bản cũ nghỉ, nếu không ngoại lệ thành vĩnh viễn. **Refactor tại chỗ** hợp khi có thể đi từng bước: value object trước, gom logic, xét ranh giới transaction, rồi aggregate. **Viết lại toàn bộ** tôi tránh. Ở cả hai đường, domain knowledge thường đã mất nên cần EventStorming với người hiểu nghiệp vụ; chỗ tiếp xúc với model cũ đặt anticorruption layer.",
    redFlags: [
      "Tách ngay thành hàng chục microservice",
      "Bắt đầu từ phần dễ nhất thay vì phần đáng giá nhất",
    ],
    probes: [
      "Bạn thuyết phục lãnh đạo thế nào khi họ không quan tâm tới DDD?",
      "Dấu hiệu nào cho thấy strangler đang mắc kẹt giữa chừng?",
    ],
    refs: ["ddd-13"],
  },
  {
    id: "ddd-iq20",
    field: "ddd",
    topic: "ddd-practice",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Cùng một quy tắc chấm lead được hiện thực hai lần và cho kết quả khác nhau; khi nghiệp vụ đổi, hai bản lệch nhau và hỏng dữ liệu.",
      scale: "Một phần logic nằm trong stored procedure do đội DBA viết, phần kia trong service do đội ứng dụng viết; hai đội hiếm khi nói chuyện.",
      constraints: "Dữ liệu lead đang chạy doanh thu, không được mất; không thể đổi toàn bộ trong một lần.",
    },
    question: "Bạn chẩn đoán vấn đề tổ chức và mô hình ở đây thế nào, rồi sửa ra sao?",
    mustCover: [
      "Một bounded context ngầm cắt ngang một entity phức tạp, hai đội mỗi bên một từ vựng",
      "Cắt một aggregate qua hai nơi phá tính nhất quán transaction",
      "Gom toàn bộ logic của Lead về một ranh giới và một đội sở hữu",
      "Khôi phục ngôn ngữ chung với domain expert, ví dụ qua EventStorming, trước khi viết code",
      "Chuyển từng phần, bảo vệ code mới bằng lớp chống nhiễm bẩn",
    ],
    model: "Đây đúng là kiểu sai trong nghiên cứu tình huống của sách: chuyển một phần logic cho đội database đã tạo ra một bounded context ngầm cắt ngang entity Lead. Vấn đề không phải SQL kém mà là hai đội không chung ngôn ngữ, cùng hiện thực một quy tắc, và một aggregate bị chia làm hai nên không còn ranh giới transaction nào bảo vệ nó. Cách sửa: trước hết tổ chức EventStorming có cả hai đội và domain expert để thống nhất thuật ngữ, liệt kê các quy tắc và chỗ hai bản khác nhau, hỏi nghiệp vụ bản nào đúng. Chỉ định một đội sở hữu Lead. Thiết kế aggregate Lead chứa mọi dữ liệu phải strongly consistent. Chuyển từng command một: viết test ghi lại hành vi hiện tại, đưa quy tắc vào aggregate, procedure tương ứng ngừng tính toán. Trong lúc hai phần còn cùng tồn tại, không để cả hai cùng được ghi một trường, và dịch dữ liệu cũ qua một lớp riêng. Sửa lại dữ liệu đã hỏng bằng đối chiếu có ghi nhận.",
    redFlags: [
      "Đồng bộ hai bản bằng họp và checklist, vẫn giữ hai hiện thực",
      "Cho rằng chỉ cần cấm stored procedure là xong",
    ],
    probes: [
      "Vì sao ngôn ngữ đã lan trong công ty khó sửa hơn code?",
      "Nếu chính trị tổ chức không cho gộp đội thì còn phương án nào?",
    ],
    refs: ["ddd-A", "ddd-12", "ddd-13"],
  },

  // ===== ddd-relate (ddd-iq21–ddd-iq24) =====
  {
    id: "ddd-iq21",
    field: "ddd",
    topic: "ddd-relate",
    level: 1,
    minutes: 5,
    question: "Bounded context và microservice có phải là một không? Aggregate hay subdomain thì sao?",
    mustCover: [
      "Mọi microservice là bounded context nhưng không phải bounded context nào cũng là microservice",
      "Bounded context là ranh giới hợp lệ rộng nhất, microservice định ra ranh giới nhỏ nhất",
      "Aggregate là ranh giới hẹp nhất có thể, làm service riêng thường thành nông và tăng global complexity",
      "Subdomain là heuristic an toàn cho ranh giới service",
    ],
    model: "Không phải một. Cả hai là ranh giới vật lý do một đội sở hữu và không chứa mô hình xung đột, nên microservice đúng là bounded context. Chiều ngược lại sai: context chỉ bảo vệ tính nhất quán của mô hình, nó có thể rộng, chứa nhiều subdomain, và vẫn hợp lệ dù interface quá lớn để gọi là micro. Microservice được định nghĩa bởi public interface nhỏ che phần logic lớn, tức là một module sâu. **Aggregate** là đơn vị không chia được, nhưng tách mỗi aggregate thành một service thường cho các service nông, nói chuyện nhiều, độ phức tạp chuyển sang tương tác giữa chúng. **Subdomain** là tập use case gắn kết trên cùng dữ liệu nên tự nhiên sâu; lấy nó làm ranh giới service là điểm xuất phát an toàn, rồi điều chỉnh theo đội ngũ, nghiệp vụ và yêu cầu phi chức năng. Rộng hơn bounded context thì thành big ball of mud, nhỏ hơn microservice thì thành distributed big ball of mud.",
    redFlags: [
      "Định nghĩa microservice bằng số dòng code",
      "Mỗi entity hay mỗi method một service",
    ],
    probes: [
      "Local complexity và global complexity đánh đổi nhau thế nào?",
      "Open-host service làm service sâu hơn bằng cách nào?",
    ],
    refs: ["ddd-14"],
  },
  {
    id: "ddd-iq22",
    field: "ddd",
    topic: "ddd-relate",
    level: 2,
    minutes: 8,
    code: {
      lang: "json",
      text: `{ "type": "marriage-recorded",
  "person-id": "01b9a761",
  "payload": { "details": "/01b9a761/marriage-data" } }

{ "type": "personal-details-changed",
  "person-id": "01b9a761",
  "payload": { "new-last-name": "Williams" } }

{ "type": "married",
  "person-id": "01b9a761",
  "payload": { "assumed-partner-last-name": true } }`,
    },
    question: "Ba message này thuộc loại event nào? Mỗi loại hợp dùng khi nào?",
    mustCover: [
      "Lần lượt là event notification, event-carried state transfer, domain event",
      "Notification gọn, consumer quay lại truy vấn: hợp khi nhạy cảm hoặc cần state mới nhất",
      "ECST mang dữ liệu để consumer cache cục bộ, chấp nhận eventual consistency, chịu được producer sập",
      "Domain event mô tả việc đã xảy ra theo nghiệp vụ, không nhằm tái tạo state và nên dùng dè sẻn cho tích hợp",
    ],
    model: "`marriage-recorded` là **event notification**: chỉ báo có chuyện và kèm link; consumer phải hỏi lại. Hợp khi dữ liệu nhạy cảm không nên nằm trên bus và cần kiểm tra quyền lúc đọc, hoặc khi thông tin dễ cũ nên phải lấy trạng thái mới nhất, hoặc chỉ một consumer được xử lý và truy vấn đi kèm khoá. `personal-details-changed` là **event-carried state transfer**: mang dữ liệu đã đổi (hoặc cả snapshot) để consumer duy trì bản sao cục bộ, vẫn chạy khi producer không khả dụng, đổi lại là dữ liệu trễ; nó không cho biết vì sao họ đổi. `married` là **domain event**: phản ánh đúng việc đã xảy ra trong nghiệp vụ, có ích kể cả khi không ai ngoài context quan tâm, nhưng một event đơn lẻ không đủ để dựng state vì event khác cũng chạm cùng field. Vì vậy không nên để consumer bên ngoài subscribe toàn bộ domain event; hãy thiết kế tập public event trong published language.",
    redFlags: [
      "Coi ba cái chỉ khác tên và độ dài payload",
      "Mặc định publish mọi domain event nội bộ ra bus chung",
    ],
    probes: [
      "Command khác event ở quyền từ chối thế nào?",
      "Bạn đánh version published language ra sao?",
    ],
    refs: ["ddd-15"],
  },
  {
    id: "ddd-iq23",
    field: "ddd",
    topic: "ddd-relate",
    level: 3,
    minutes: 10,
    question: "Công ty muốn phân tích dữ liệu từ nhiều context. Data warehouse, data lake hay data mesh: bạn đề xuất gì?",
    tradeoffs: [
      { option: "Data warehouse", when: "Tổ chức nhỏ, mô hình phân tích ít và ổn định, một đội dữ liệu kiểm soát được ETL" },
      { option: "Data lake", when: "Cần giữ dữ liệu thô để dựng nhiều mô hình sau, có năng lực kiểm soát chất lượng để không thành đầm lầy" },
      { option: "Data mesh", when: "Nhiều context và đội, mỗi đội sở hữu cả dữ liệu vận hành lẫn phân tích, đủ sức đầu tư nền tảng và quản trị chung" },
    ],
    mustCover: [
      "Warehouse và lake đều bám vào schema nội bộ của hệ vận hành nên gãy khi model đổi",
      "Mesh có bốn nguyên lý: phân rã theo domain, data as a product, tự phục vụ qua nền tảng, federated governance",
      "Dữ liệu phân tích là public interface có schema, version, SLA, giống published language",
      "Cái giá là đội nền tảng và thêm năng lực dữ liệu trong đội sản phẩm",
    ],
    model: "Warehouse dựng một mô hình toàn doanh nghiệp qua ETL; lake đổ dữ liệu thô rồi biến đổi sau. Cả hai đứng ngoài hệ thống vận hành và đọc thẳng chi tiết hiện thực của nó, nên một đổi schema nhỏ, chuyện thường ở dự án DDD, làm hỏng ETL, còn đội dữ liệu thì thiếu domain knowledge. **Data mesh** áp tư duy bounded context cho OLAP: mỗi context tự công bố dữ liệu phân tích qua output port, coi đó là sản phẩm có schema, version, SLA; một nền tảng dùng chung giúp các đội làm việc đó; một nhóm federated governance giữ cho các data product ghép được với nhau. CQRS giúp dựng mô hình phân tích và nhiều phiên bản của nó. Nhưng mesh tốn: cần đội nền tảng và người hiểu dữ liệu trong từng đội. Với công ty vài đội, tôi bắt đầu nhẹ hơn: warehouse hoặc data mart, nhưng nguồn là contract do đội sở hữu công bố chứ không phải bảng nội bộ; khi số context và ma sát tăng thì tiến tới mesh.",
    redFlags: [
      "Gọi việc dựng một lake trung tâm mới là data mesh",
      "Cho đội dữ liệu đọc replica database vận hành rồi coi là contract",
    ],
    probes: [
      "Fact table giống và khác domain event ở đâu?",
      "Báo cáo cần dữ liệu từ ba context thì ai làm?",
    ],
    refs: ["ddd-16"],
  },
  {
    id: "ddd-iq24",
    field: "ddd",
    topic: "ddd-relate",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Báo cáo đôi khi sai số; mỗi lần CRM thêm hoặc đổi một event thì hai service khác hỏng.",
      scale: "CRM event-sourced; Marketing và AdsOptimization subscribe toàn bộ domain event của nó; Reporting chờ 5 phút sau event rồi đọc kết quả của AdsOptimization.",
      constraints: "Giữ giao tiếp bất đồng bộ; các đội phải phát hành độc lập.",
    },
    question: "Gọi tên các loại coupling ở đây và thiết kế lại tích hợp.",
    mustCover: [
      "Temporal coupling: Reporting dựa vào thứ tự và độ trễ 5 phút",
      "Functional coupling: hai consumer cùng hiện thực một projection khách hàng",
      "Implementation coupling: subscribe domain event nội bộ của mô hình event-sourced",
      "CRM tự project và công bố public event; AdsOptimization phát notification khi xong",
      "Giả định xấu nhất: outbox, khử trùng lặp, chịu sai thứ tự",
    ],
    model: "Ba kiểu coupling cùng lúc. **Implementation coupling**: Marketing và AdsOptimization đọc domain event của CRM, tức đọc mô hình nội bộ, nên thêm hay đổi event là chúng phải sửa. **Functional coupling**: cả hai tự viết cùng một phép dựng snapshot khách hàng, đổi định dạng phải đổi hai nơi. **Temporal coupling**: Reporting đoán rằng 5 phút sau là AdsOptimization đã xong, đoán sai khi quá tải, mạng trễ hay service chết. Thiết kế lại: CRM làm open-host service, tự project mô hình consumer cần và publish một tập public event riêng (event-carried state transfer nếu chấp nhận eventually consistent), domain event giữ nội bộ. AdsOptimization phát một event notification khi tính xong, Reporting nghe nó rồi truy vấn kết quả, không còn timer. Bên dưới dùng outbox để không mất message, consumer khử trùng lặp và bỏ bản cũ theo version. Chuyển dần: phát public event song song với event cũ, đổi từng consumer, rồi đóng quyền đọc topic nội bộ.",
    redFlags: [
      "Tăng độ trễ từ 5 lên 15 phút",
      "Đưa logic projection vào thư viện dùng chung cho hai consumer mà vẫn đọc event nội bộ",
    ],
    probes: [
      "Khi nào consumer-driven contract thích hợp ở đây?",
      "Event đến sai thứ tự thì consumer ECST làm gì?",
    ],
    refs: ["ddd-15", "ddd-09"],
  },
];
