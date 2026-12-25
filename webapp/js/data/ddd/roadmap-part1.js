// Lộ trình đọc Learning Domain-Driven Design (Vlad Khononov, O'Reilly) — tuần 1–4, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const dddWeeksPart1 = [
  {
    id: "dm-w1",
    week: "Tuần 1",
    title: "Phân tích business domain và xây ubiquitous language",
    goal: "Xếp được từng mảng hoạt động của một doanh nghiệp vào core, generic hay supporting subdomain kèm quyết định triển khai, và viết được một glossary không có thuật ngữ mơ hồ hay đồng nghĩa.",
    practice: "Chọn một hệ thống nghiệp vụ bạn hiểu hoặc hỏi được người trong nghề (bạn sẽ dùng nó cho cả lộ trình) và lập bảng subdomain: tên, loại, lý do, cách triển khai (in-house, mua, thuê ngoài). Sau đó viết glossary 10–15 thuật ngữ, đánh dấu ít nhất một thuật ngữ mơ hồ hoặc một cặp đồng nghĩa, và viết một scenario Gherkin cho một business rule.",
    resources: [
      { label: "Chương 1 — Phân tích Business Domain", href: "#/docs/ddd-01" },
      { label: "Chương 2 — Khám phá Domain Knowledge", href: "#/docs/ddd-02" },
      { label: "eventstorming.com — Introducing EventStorming (được chương 2 trích dẫn)", href: "https://www.eventstorming.com/book" },
    ],
    items: [
      {
        id: "dm-w1-1",
        text: "Business domain, ba loại subdomain và quyết định triển khai cho từng loại",
        lesson: `**Mục tiêu.** Phân biệt được core, generic và supporting subdomain theo lợi thế cạnh tranh, độ phức tạp, tính biến động, và chọn được cách triển khai cho từng loại.

**Đọc.** [Business Domain là gì?](#/docs/ddd-01) đọc nhanh, rồi đọc kỹ [Các loại Subdomain](#/docs/ddd-01): ví dụ nhà chế tác trang sức và công ty phát hiện gian lận thủ công cho thấy core subdomain không nhất thiết là phần mềm. Phần trọng tâm là [So sánh các Subdomain](#/docs/ddd-01): dừng ở Hình 1-1 (vùng xám giữa supporting và generic) và chép lại Bảng 1-1. Trong đó, hai câu hỏi thử đáng ghi: có ai trả tiền riêng cho mảng này không (core hay supporting), và tự viết có rẻ hơn tích hợp giải pháp ngoài không (supporting hay generic).

**Bẫy.** Cho rằng cái gì khó thì là core. Generic subdomain cũng phức tạp (mã hóa, xác thực), nhưng không tạo lợi thế cạnh tranh nên mua hoặc dùng open source. Ngược lại, supporting subdomain không quan trọng về chiến lược nhưng vẫn cần thiết: thường không có giải pháp làm sẵn nên vẫn phải tự làm hoặc thuê ngoài.

**Tự kiểm tra.** Vì sao thuật toán xếp hạng là core subdomain của Google dù tìm kiếm không thu phí? Và core subdomain có nên thuê ngoài không, vì sao?`,
      },
      {
        id: "dm-w1-2",
        text: "Tìm ranh giới subdomain: chưng cất đến đâu thì dừng, và domain expert là ai",
        lesson: `**Mục tiêu.** Chưng cất được một phòng ban thành các subdomain mịn hơn, biết điểm dừng, và chỉ ra được ai là domain expert.

**Đọc.** [Xác định ranh giới Subdomain](#/docs/ddd-01): theo ví dụ phòng chăm sóc khách hàng ở Hình 1-2 (tưởng generic nhưng giấu một thuật toán định tuyến là core), rồi định nghĩa "subdomain là tập use case gắn kết" với Hình 1-3 và Hình 1-4. Tiếp theo đọc [Ví dụ phân tích Domain](#/docs/ddd-01): che phần lời giải, tự phân loại Gigmaster và BusVNext rồi mới so. Kết bằng [Domain Expert là ai?](#/docs/ddd-01).

**Bẫy.** Lấy sơ đồ tổ chức làm danh sách subdomain. Sách coi phòng ban chỉ là điểm khởi đầu vì còn quá thô. Bẫy thứ hai: chưng cất mọi thứ đến cùng. Core thì cần chưng cất hết mức; với supporting và generic, nếu đào sâu không lộ thêm insight nào cho quyết định thiết kế thì dừng được. Bẫy thứ ba: coi chuyên viên phân tích hay kỹ sư là domain expert; domain expert là phía nghiệp vụ, thường là người đưa yêu cầu hoặc người dùng cuối.

**Tự kiểm tra.** Dấu hiệu nào cho biết nên ngừng tìm subdomain mịn hơn? Và với BusVNext, vì sao module khuyến mãi chỉ là supporting dù nó phục vụ hoạt động cốt lõi?`,
      },
      {
        id: "dm-w1-3",
        text: "Vì sao tri thức bị méo qua các lớp dịch, và ubiquitous language thay thế ra sao",
        lesson: `**Mục tiêu.** Vẽ lại được chuỗi dịch từ domain expert đến code, và viết được một phát biểu nghiệp vụ không lẫn biệt ngữ kỹ thuật, không mơ hồ.

**Đọc.** [Khám phá tri thức](#/docs/ddd-02) và [Giao tiếp](#/docs/ddd-02): xem Hình 2-1, Hình 2-2 và ví von trò chơi "truyền tin". Đọc kỹ [Ngôn ngữ của nghiệp vụ](#/docs/ddd-02): đối chiếu từng cặp phát biểu nghiệp vụ và phát biểu kỹ thuật về chiến dịch quảng cáo, rồi ví dụ *policy* (một từ nhiều nghĩa) và *user*/*visitor*/*account* (tưởng đồng nghĩa).

**Bẫy.** Nghĩ kỹ sư phải trở thành domain expert. Sách nói chúng ta không nên và cũng không thể; việc cần làm là hiểu mental model của họ và dùng đúng từ họ dùng. Bẫy thứ hai: coi thuật ngữ đồng nghĩa là vô hại; đa số trường hợp chúng chỉ những khái niệm khác nhau với hành vi khác nhau. Bẫy thứ ba: tin tài liệu yêu cầu là tri thức nghiệp vụ. Analysis model chỉ mô tả yêu cầu hệ thống, không phải sự thấu hiểu đằng sau nó.

**Tự kiểm tra.** Ubiquitous language xử lý một từ có hai nghĩa thế nào? Và phát biểu "chiến dịch chỉ được xuất bản nếu có bản ghi trong bảng active-placements" sai ở đâu?`,
      },
      {
        id: "dm-w1-4",
        text: "Mô hình của business domain: giữ vừa đủ, kiểm chứng liên tục, ghi bằng glossary và Gherkin",
        lesson: `**Mục tiêu.** Giải thích được vì sao mô hình hữu ích không phải bản sao của thực tế, và chọn được công cụ phù hợp để ghi danh từ và ghi hành vi.

**Đọc.** [Mô hình của Business Domain](#/docs/ddd-02): ví dụ bản đồ ở Hình 2-3 và đoạn "vừa đủ cho mục đích". Đọc kỹ [Nỗ lực liên tục](#/docs/ddd-02) cùng [Công cụ](#/docs/ddd-02), dừng ở khối Gherkin về support case. Cuối cùng đọc [Thách thức](#/docs/ddd-02) về tri thức ngầm, dự án brownfield và chuyện công ty không nói tiếng Anh (sách khuyên ít nhất đặt tên entity bằng danh từ tiếng Anh).

**Bẫy.** Lập glossary trên wiki rồi coi là xong. Glossary tốt với danh từ nhưng khó ghi hành vi, quy tắc và invariant, nên cần thêm use case hoặc Gherkin test; và công cụ chỉ đóng vai trò thứ yếu so với việc dùng ngôn ngữ hằng ngày. Bẫy thứ hai: giao glossary cho một trưởng nhóm; sách muốn cả đội cùng cập nhật. Cũng đừng kỳ vọng domain expert viết Gherkin test: chú thích 5 cảnh báo đúng điều này, họ đọc và kiểm chứng.

**Tự kiểm tra.** Cách đáng tin duy nhất để lấy domain knowledge là gì, và quá trình đó giúp ích gì cho chính domain expert?`,
      },
    ],
  },
  {
    id: "dm-w2",
    week: "Tuần 2",
    title: "Bounded context và các pattern tích hợp giữa chúng",
    goal: "Chia được một mô hình xung đột thành các bounded context có chủ sở hữu, và chọn được pattern tích hợp cho từng quan hệ giữa chúng.",
    practice: "Với hệ thống nghiệp vụ đã chọn ở tuần 1, tìm ít nhất một thuật ngữ mang hai nghĩa và chia thành các bounded context, ghi đội nào sở hữu từng context. Vẽ context map có mũi tên upstream/downstream, ghi pattern tích hợp trên mỗi đường và một câu lý do, trong đó chỉ ra một chỗ phương án khác sẽ tốn kém hơn.",
    resources: [
      { label: "Chương 3 — Quản lý độ phức tạp của Domain", href: "#/docs/ddd-03" },
      { label: "Chương 4 — Tích hợp các Bounded Context", href: "#/docs/ddd-04" },
      { label: "contextmapper.org — Context Mapper", href: "https://contextmapper.org/" },
    ],
    items: [
      {
        id: "dm-w2-1",
        text: "Mô hình không nhất quán và lời giải bounded context",
        lesson: `**Mục tiêu.** Giải thích được vì sao một mô hình duy nhất và cách thêm tiền tố đều không ổn, rồi định nghĩa được bounded context như ranh giới nhất quán của ubiquitous language.

**Đọc.** [Các mô hình không nhất quán](#/docs/ddd-03): ví dụ *lead* ở marketing và sales (Hình 3-1), ERD toàn doanh nghiệp (Hình 3-2). Đọc kỹ [Bounded Context là gì?](#/docs/ddd-03) gồm Hình 3-3, Hình 3-4 và phần về phạm vi: kích thước không phải yếu tố quyết định, các lý do tách mịn hơn (đội mới, yêu cầu phi chức năng, scale độc lập). Các ví dụ cà chua và tủ lạnh trong [Bounded Context trong đời thực](#/docs/ddd-03) lướt được, chỉ giữ ý mô hình phải giải một vấn đề cụ thể.

**Bẫy.** Cho rằng bounded context càng nhỏ càng tốt. Càng nhỏ càng tốn chi phí tích hợp, và tách một chức năng gắn kết sẽ khiến các context phải đổi và deploy cùng lúc. Bẫy thứ hai: hiểu ubiquitous là dùng khắp công ty; nó chỉ phổ quát trong bounded context của nó. Lưu ý: chương này nhắc công ty telemarketing "ở chương 2", nhưng bản chương 2 bạn đọc không có ví dụ đó.

**Tự kiểm tra.** Hai nhược điểm của việc đặt "marketing lead" và "sales lead" là gì? Và quy tắc nào giúp tránh phân rã sai?`,
      },
      {
        id: "dm-w2-2",
        text: "Bounded context so với subdomain, ranh giới vật lý và ranh giới sở hữu",
        lesson: `**Mục tiêu.** Nói được cái nào được khám phá, cái nào được thiết kế, và áp được quy tắc sở hữu giữa đội và bounded context.

**Đọc.** [Bounded Context so với Subdomain](#/docs/ddd-03): đi lần lượt Hình 3-5, 3-6, 3-7 để thấy cùng một domain có thể được cắt theo một context nguyên khối, theo tính nhất quán ngôn ngữ, hoặc khớp subdomain. Rồi đọc kỹ [Ranh giới](#/docs/ddd-03): mỗi context là một service/dự án có vòng đời riêng; subdomain bên trong chỉ là ranh giới logic (namespace, module, package); Hình 3-8 cho quan hệ đội và context.

**Bẫy.** Mặc định một subdomain là một bounded context. Quan hệ một-một hợp lý trong một số kịch bản nhưng không bắt buộc; một context có thể chứa nhiều subdomain, và đôi khi nhiều mô hình khác nhau của cùng một subdomain giải những vấn đề khác nhau. Bẫy thứ hai: hiểu quy tắc sở hữu thành hai chiều. Một context chỉ thuộc một đội, nhưng một đội được sở hữu nhiều context.

**Tự kiểm tra.** Vì sao nói subdomain được khám phá còn bounded context được thiết kế? Và quy tắc một context chỉ thuộc một đội loại bỏ được điều gì giữa các đội?`,
      },
      {
        id: "dm-w2-3",
        text: "Cooperation: partnership và shared kernel",
        lesson: `**Mục tiêu.** Biết khi nào hai đội tích hợp ad hoc được, và khi nào chia sẻ một phần mô hình đáng cái giá coupling của nó.

**Đọc.** Phần mở đầu nói về contract giữa các context, rồi [Cooperation](#/docs/ddd-04). Đọc [Partnership](#/docs/ddd-04) (Hình 4-1): điều phối hai chiều, cần continuous integration. Đọc kỹ [Shared Kernel](#/docs/ddd-04) (Hình 4-2): phạm vi nên chỉ gồm contract tích hợp và cấu trúc dữ liệu truyền qua ranh giới; triển khai bằng mono-repository hoặc thư viện liên kết; mỗi thay đổi phải kích hoạt integration test cho mọi context bị ảnh hưởng.

**Bẫy.** Đưa mọi thứ "dùng chung" vào shared kernel cho đỡ trùng code. Sách coi đây là ngoại lệ thực dụng phải được biện minh, chỉ áp khi chi phí trùng lặp cao hơn chi phí điều phối, vì nó gắn chặt vòng đời và đi ngược nguyên tắc một đội một context. Ba trường hợp hợp lý sách nêu: không làm partnership được, hiện đại hóa dần hệ legacy, và tích hợp các context cùng một đội. Partnership cũng khó với đội phân tán địa lý.

**Tự kiểm tra.** Vì sao shared kernel tự nhiên rơi vào core subdomain, dù nó tạo phụ thuộc mạnh?`,
      },
      {
        id: "dm-w2-4",
        text: "Customer–supplier, separate ways và context map",
        lesson: `**Mục tiêu.** Chọn được giữa conformist, anticorruption layer, open-host service và separate ways dựa trên cán cân quyền lực và loại subdomain.

**Đọc.** [Customer–Supplier](#/docs/ddd-04): upstream là bên cung cấp (Hình 4-3); đọc kỹ ba gạch đầu dòng nêu khi nào cần [Anticorruption Layer](#/docs/ddd-04), rồi [Open-Host Service](#/docs/ddd-04) với published language và nhiều phiên bản song song (Hình 4-7). Tiếp theo [Separate Ways](#/docs/ddd-04) với ba lý do, và [Context Map](#/docs/ddd-04) gồm cả mục hạn chế (Hình 4-9).

**Bẫy.** Nhầm ai làm việc dịch. Anticorruption layer do consumer downstream dịch; open-host service do supplier dịch mô hình nội bộ ra published language, như bản đảo ngược. Bẫy thứ hai: chọn separate ways cho core subdomain; khung Lưu ý bảo nên tránh vì nhân đôi ở đó đi ngược chiến lược công ty. Bẫy thứ ba: tưởng mỗi cặp context chỉ có một pattern; Hình 4-9 cho thấy partnership và anticorruption layer cùng tồn tại.

**Tự kiểm tra.** Nêu ba tình huống consumer nên dựng anticorruption layer thay vì conformist. Context map lộ ra được vấn đề tổ chức nào?`,
      },
    ],
  },
  {
    id: "dm-w3",
    week: "Tuần 3",
    title: "Hiện thực business logic: từ transaction script đến domain model",
    goal: "Chọn được transaction script, active record hay domain model theo độ phức tạp của business logic, và vẽ được ranh giới aggregate giữ đúng invariant trong một transaction.",
    practice: "Trên hệ thống đã chọn ở tuần 1, lấy một thao tác thuộc supporting subdomain và viết pseudo-code transaction script, ghi rõ chỗ hỏng nếu lỗi giữa chừng hoặc bị gọi lại. Rồi lấy một phần core, liệt kê invariant và phác một aggregate: root, entity, value object, command, domain event, và những thứ chỉ tham chiếu bằng ID.",
    resources: [
      { label: "Chương 5 — Hiện thực Business Logic đơn giản", href: "#/docs/ddd-05" },
      { label: "Chương 6 — Xử lý Business Logic phức tạp", href: "#/docs/ddd-06" },
    ],
    items: [
      {
        id: "dm-w3-1",
        text: "Transaction script và ba cách làm hỏng dữ liệu",
        lesson: `**Mục tiêu.** Nhận ra được thiếu transaction, distributed transaction và distributed transaction ngầm trong một đoạn code, và làm được một thao tác an toàn khi bị gọi lại.

**Đọc.** [Transaction Script](#/docs/ddd-05) và [Cách hiện thực](#/docs/ddd-05). Đọc từng khối code trong [Không dễ đến thế đâu!](#/docs/ddd-05): \`LogVisit\` cập nhật hai bảng, rồi publish vào message bus, rồi chỉ tăng một bộ đếm (Hình 5-2). Xem kỹ hai cách sửa cuối: idempotent và optimistic concurrency control. Kết bằng [Khi nào dùng Transaction Script](#/docs/ddd-05).

**Bẫy.** Nghĩ một câu UPDATE đơn thì tự an toàn. Lệnh đã commit nhưng kết quả không về được bên gọi, bên gọi thử lại và \`visits\` tăng hai lần. Khi đọc code, lưu ý bản in có lỗi: ví dụ optimistic concurrency khai báo tham số \`expectedVisits\` nhưng lại truyền \`visits\`; phải truyền \`expectedVisits\`. Vài đoạn còn thiếu dấu ngoặc, chấm phẩy, và \`DataTime\` là \`DateTime\`. Bẫy thứ hai: coi pattern này tầm thường hay antipattern; nó là nền của các pattern sau, chỉ không dùng cho core subdomain.

**Tự kiểm tra.** Vì sao \`visits = visits + 1\` là distributed transaction, và điều kiện \`WHERE visits = @p2\` chặn được gì?`,
      },
      {
        id: "dm-w3-2",
        text: "Active record, anemic domain model và chuyện thực dụng",
        lesson: `**Mục tiêu.** Nói được active record khác transaction script ở đâu và giới hạn của nó, và cân được mức nhất quán theo rủi ro nghiệp vụ.

**Đọc.** [Active Record](#/docs/ddd-05): Hình 5-4 cho loại dữ liệu khiến script thuần bị lặp code ánh xạ, rồi khối code \`CreateUser\` (vẫn là transaction script, nhưng thao tác trên object). Đọc [Khi nào dùng Active Record](#/docs/ddd-05) cùng khung Lưu ý phân biệt design pattern với framework Active Record. Đọc [Hãy thực dụng](#/docs/ddd-05) với ví dụ hàng tỷ event IoT và con số 0,001%. Sau đó làm bài tập 3 và 4 ở cuối chương.

**Bẫy.** Đánh đồng active record với domain model vì cả hai đều là object có method. Đặc điểm của active record là cấu trúc dữ liệu tách khỏi hành vi: field thường có public getter, setter để thủ tục bên ngoài sửa. Bẫy thứ hai: chê nó là anemic domain model antipattern rồi dùng pattern cầu kỳ cho logic đơn giản; sách coi đó cũng gây hại vì thêm accidental complexity. Bẫy thứ ba: đọc "Hãy thực dụng" như giấy phép bỏ nhất quán; chỉ đi tắt khi đã đánh giá rủi ro nghiệp vụ.

**Tự kiểm tra.** Active record và transaction script cùng hợp loại subdomain nào, và chọn giữa hai cái theo tiêu chí gì?`,
      },
      {
        id: "dm-w3-3",
        text: "Domain model và value object: để code nói ubiquitous language",
        lesson: `**Mục tiêu.** Phân biệt được value object với entity, và thay được primitive obsession bằng value object bất biến có hành vi.

**Đọc.** [Domain Model](#/docs/ddd-06): đọc trọn mười yêu cầu của hệ thống help desk, chúng được dùng suốt chương. Trong [Cách hiện thực](#/docs/ddd-06), chú ý đòi hỏi plain old object. Đọc kỹ [Value object](#/docs/ddd-06): Hình 6-1 (\`ColorId\` thừa mở đường cho bug), hai phiên bản class \`Person\`, \`Height\`, \`PhoneNumber\`, \`MixWith\`, và phần override equality. Rồi [Entity](#/docs/ddd-06) với Hình 6-2.

**Bẫy.** Coi value object chỉ là lớp bọc để validate. Giá trị lớn nhất là gom business logic trên các giá trị vào một chỗ; tiền là ứng viên đặc biệt vì kiểu nguyên thủy dễ sinh lỗi làm tròn. Bẫy thứ hai: chép mẫu \`Equals\`, toán tử và \`GetHashCode\` viết tay; chú thích 5 nói từ C# 9.0 đã có \`record\` so bằng theo giá trị. Bẫy thứ ba: nghĩ làm DDD là bắt buộc phải dùng các tactical pattern; tác giả cố ý gọi pattern là "domain model" để tránh hiểu lầm đó.

**Tự kiểm tra.** Vì sao value object phải immutable, và field định danh của entity cần thỏa điều kiện gì?`,
      },
      {
        id: "dm-w3-4",
        text: "Aggregate, domain event, domain service và bậc tự do",
        lesson: `**Mục tiêu.** Quyết định được một entity nằm trong hay ngoài aggregate, và giải thích được vì sao invariant làm giảm độ phức tạp.

**Đọc.** [Aggregate](#/docs/ddd-06), đọc chậm: command, application layer bốn bước, \`agg_version\` trong câu SQL, quy tắc mỗi transaction một instance, Hình 6-3 đến 6-6, tham chiếu bằng ID, aggregate root, domain event đặt tên ở thì quá khứ. Tiếp theo [Domain service](#/docs/ddd-06) với phép tính khung thời gian phản hồi, và [Quản lý độ phức tạp](#/docs/ddd-06) so \`ClassA\` với \`ClassB\`.

**Bẫy.** Gom mọi thứ liên quan vào một aggregate cho "chắc nhất quán"; sách khuyên càng nhỏ càng tốt, chỉ giữ dữ liệu logic cần strongly consistent. Bẫy thứ hai: dùng domain service để sửa nhiều aggregate trong một transaction; nó không phải kẽ hở, chỉ hợp cho tính toán *đọc* nhiều aggregate. Nếu chép code, chú ý tham số \`for:\` trong \`GetUnreadMessagesCount\` không hợp lệ vì \`for\` là từ khóa C#.

**Tự kiểm tra.** Vì sao trạng thái đã đọc của message phải nằm trong aggregate \`Ticket\`? \`ClassA\` và \`ClassB\` cái nào phức tạp hơn?`,
      },
    ],
  },
  {
    id: "dm-w4",
    week: "Tuần 4",
    title: "Event sourcing và ba architectural pattern",
    goal: "Mô hình hóa được vòng đời một aggregate bằng chuỗi event và chọn được layered, ports & adapters hay CQRS kèm lý do.",
    practice: "Trong hệ thống nghiệp vụ bạn đã chọn từ đầu lộ trình, lấy một aggregate và viết chuỗi ít nhất sáu domain event cho một vòng đời của nó, rồi tự tay project chuỗi đó thành hai biểu diễn khác nhau (một cho vận hành, một cho tìm kiếm hoặc phân tích). Sau đó vẽ sơ đồ kiến trúc cho phần chứa aggregate này: đâu là port, đâu là adapter, có cần read model riêng không và projection chạy đồng bộ hay bất đồng bộ.",
    resources: [
      { label: "Chương 7 — Mô hình hóa chiều thời gian", href: "#/docs/ddd-07" },
      { label: "Chương 8 — Architectural Pattern", href: "#/docs/ddd-08" },
      { label: "leanpub.com — Versioning in an Event Sourced System (Greg Young)", href: "https://leanpub.com/esversioning" },
    ],
    items: [
      {
        id: "dm-w4-1",
        text: "Event sourcing: lưu chuyện đã xảy ra thay vì trạng thái hiện tại",
        lesson: `**Mục tiêu.** Giải thích được mô hình dựa trên trạng thái đánh mất thông tin gì và project được nhiều mô hình từ cùng một chuỗi event.

**Đọc.** Đọc [Event Sourcing](#/docs/ddd-07): xem Bảng 7-1 và tự trả lời câu bảng thiếu gì trước khi đọc tiếp; sau đó lần theo bảy event của lead 12. Dừng ở ba class projection: [Tìm kiếm](#/docs/ddd-07) giữ cả tên và số điện thoại cũ, [Phân tích](#/docs/ddd-07) đếm số lần hẹn follow-up. Kết bằng [Source of truth](#/docs/ddd-07) và [Event store](#/docs/ddd-07): hai thao tác tối thiểu là fetch theo entity và append, kèm \`expectedVersion\`; khung Lưu ý so với ledger trong tài chính.

**Bẫy.** Sách viết trạng thái ở version 5 thì áp dụng năm event đầu; sai, vì \`Version\` bắt đầu từ 0 nên cần sáu event (0 đến 5). Cột cuối của Bảng 7-1 bị cắt trong bản gốc, tên \`updated-on\` là suy đoán. Đừng coi event store là bảng log phụ: nó là nơi lưu trữ duy nhất có strong consistency, không cho sửa hay xóa event, trừ trường hợp đặc biệt như data migration.

**Tự kiểm tra.** \`expectedVersion\` trong \`Append\` dùng để làm gì, và điều gì xảy ra khi nó đã cũ?`,
      },
      {
        id: "dm-w4-2",
        text: "Event-sourced domain model: ưu điểm, cái giá và các câu hỏi thường gặp",
        lesson: `**Mục tiêu.** Mô tả được bốn bước của một thao tác trên event-sourced aggregate và cân được khi nào pattern này đáng dùng.

**Đọc.** Ở [Event-sourced domain model](#/docs/ddd-07), học thuộc bốn bước: tải event, tái tạo trạng thái, chạy command, commit event mới; theo dõi ví dụ \`Ticket\` xem \`Execute\` chỉ tạo event còn \`TicketState\` mới đổi field. Đọc kỹ [Ưu điểm](#/docs/ddd-07) và [Nhược điểm](#/docs/ddd-07). Trong phần hỏi đáp, đọc [Hiệu năng](#/docs/ddd-07) (mốc 10.000 event, vòng đời trung bình không quá 100, snapshot, sharding theo ID), [Xóa dữ liệu](#/docs/ddd-07) (forgettable payload) và [Sao tôi không thể chỉ…?](#/docs/ddd-07).

**Bẫy.** Vội thêm snapshot: sách nói nếu aggregate không lưu quá 10.000 event thì đó chỉ là accidental complexity, và nên kiểm tra lại ranh giới aggregate trước. Code minh họa cũng có lỗi: \`_domainEvents.Append\` là của LINQ nên không thêm phần tử (phải là \`Add\`), và \`state\` lẽ ra là \`_state\`.

**Tự kiểm tra.** Vì sao ghi thêm bảng log trong cùng transaction, hoặc dùng database trigger, vẫn không thay được event sourcing?`,
      },
      {
        id: "dm-w4-3",
        text: "Layered architecture và ports & adapters: ai phụ thuộc vào ai",
        lesson: `**Mục tiêu.** Vẽ được chiều phụ thuộc của hai kiến trúc và gắn mỗi kiến trúc với pattern business logic phù hợp.

**Đọc.** Đọc [Layered architecture](#/docs/ddd-08): ba layer PL, BLL, DAL (Hình 8-1 đến 8-5), chú ý presentation và data access hiện đại rộng hơn UI và database. Với [Service layer](#/docs/ddd-08), hiểu khi nào thừa (transaction script) và khi nào bắt buộc (active record); lướt khung layer so với tier. Sang [Ports & adapters](#/docs/ddd-08), đọc kỹ [Dependency inversion principle](#/docs/ddd-08) với Hình 8-8 đến 8-10, rồi [Tích hợp các thành phần hạ tầng](#/docs/ddd-08) với ví dụ \`IMessaging\` và \`SQSBus\`.

**Bẫy.** Nghĩ hexagonal, onion và clean architecture là ba pattern khác nhau. Sách nói chúng cùng nguyên tắc, cùng thành phần, cùng quan hệ, chỉ khác thuật ngữ. Bẫy nữa: lẫn layer với tier; layer là ranh giới logic chung một vòng đời, tier là thành phần triển khai độc lập. Service layer cũng là ranh giới logic, không phải service vật lý.

**Tự kiểm tra.** Vì sao layered architecture khó chứa domain model, và ports & adapters giải quyết bằng cách nào?`,
      },
      {
        id: "dm-w4-4",
        text: "CQRS: một source of truth, nhiều read model",
        lesson: `**Mục tiêu.** Phân biệt được command execution model với read model và nói được vì sao synchronous projection là nền tảng.

**Đọc.** Đọc [Command-Query Responsibility Segregation](#/docs/ddd-08) từ [Polyglot modeling](#/docs/ddd-08) đến hết. Ở [Synchronous projection](#/docs/ddd-08), lần theo ba bước catch-up subscription (Hình 8-13, 8-14) và cột checkpoint kiểu \`rowversion\` (Hình 8-15). So với [Asynchronous projection](#/docs/ddd-08) và [Thách thức](#/docs/ddd-08). Đọc kỹ [Phân tách mô hình](#/docs/ddd-08), rồi [Phạm vi áp dụng](#/docs/ddd-08): kiến trúc chọn theo từng module subdomain (Hình 8-17, 8-18).

**Bẫy.** Tin rằng command không được trả về dữ liệu. Sách nói điều này sai: command phải báo thành công hay thất bại và có thể trả dữ liệu, miễn lấy từ mô hình strongly consistent. Đoạn checkpoint viết không request mới nào được có giá trị nhỏ hơn 10; đúng ra là không bản ghi mới nào, nếu không projection engine sẽ bỏ sót. Đừng nghĩ CQRS chỉ đi với event sourcing.

**Tự kiểm tra.** Vì sao sách khuyên luôn có synchronous projection, asynchronous chỉ là phần thêm, và muốn sinh lại một projection đồng bộ thì làm gì?`,
      },
    ],
  },
];
