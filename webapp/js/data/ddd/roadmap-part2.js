// Lộ trình đọc Learning Domain-Driven Design (Vlad Khononov, O'Reilly) — tuần 5–8, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const dddWeeksPart2 = [
  {
    id: "dm-w5",
    week: "Tuần 5",
    title: "Giao tiếp giữa thành phần và heuristic chọn thiết kế",
    goal: "Thiết kế được luồng tích hợp tin cậy (translation, outbox, saga hay process manager) và chọn được pattern, kiến trúc, testing strategy bằng decision tree.",
    practice: "Chọn một business process trong hệ thống bạn đã chọn từ đầu lộ trình mà đi qua ít nhất hai aggregate hoặc bounded context. Vẽ chuỗi event và command của nó, đánh dấu chỗ cần outbox, quyết định nó là saga hay process manager và ghi hành động bù trừ cho từng bước có thể thất bại. Sau đó lập bảng cho ba subdomain của hệ thống: pattern business logic, kiến trúc, testing strategy theo decision tree, kèm chỗ nào bạn cố ý làm khác.",
    resources: [
      { label: "Chương 9 — Communication Pattern", href: "#/docs/ddd-09" },
      { label: "Chương 10 — Heuristic thiết kế", href: "#/docs/ddd-10" },
    ],
    items: [
      {
        id: "dm-w5-1",
        text: "Model translation: stateless hay stateful",
        lesson: `**Mục tiêu.** Chọn được cách dịch mô hình cho ACL hoặc OHS theo kiểu giao tiếp và nhu cầu lưu trạng thái.

**Đọc.** Đọc [Model translation](#/docs/ddd-09) rồi [Stateless model translation](#/docs/ddd-09): nhánh [Đồng bộ](#/docs/ddd-09) có logic trong codebase hoặc ở API gateway (Hình 9-2 đến 9-4, khái niệm interchange context); nhánh [Bất đồng bộ](#/docs/ddd-09) dùng message proxy (Hình 9-5, 9-6). Ở [Stateful model translation](#/docs/ddd-09), tách hai use case: [Tổng hợp dữ liệu đến](#/docs/ddd-09) và [Hợp nhất nhiều nguồn](#/docs/ddd-09) (backend-for-frontend, ACL đặt trước một context).

**Bẫy.** Công bố published language cho các object rồi vẫn để domain event đi ra nguyên trạng, làm lộ implementation model; sách gọi đây là lỗi phổ biến. Cần chặn domain event và dịch sang public event. Cũng đừng trông vào API gateway cho mọi thứ: biến đổi có tổng hợp dữ liệu đến không làm được bằng gateway vì cần kho lưu trữ bền vững.

**Tự kiểm tra.** Khi nào việc dịch mô hình buộc phải stateful, và message proxy còn làm được gì ngoài dịch?`,
      },
      {
        id: "dm-w5-2",
        text: "Outbox, saga và process manager: publish tin cậy và process nhiều bước",
        lesson: `**Mục tiêu.** Chỉ ra được hai cách publish event sai, mô tả được outbox và phân biệt saga với process manager.

**Đọc.** Đọc [Tích hợp các aggregate](#/docs/ddd-09): với hai listing \`Campaign\` và \`ManagementAPI\`, tự tìm điểm hỏng trước khi đọc giải thích. [Outbox](#/docs/ddd-09): bốn bước, bảng outbox (Hình 9-12), pull so với tail transaction log. [Saga](#/docs/ddd-09): luồng xuất bản chiến dịch và \`CommandIssuedEvent\`; [Tính nhất quán](#/docs/ddd-09). Cuối cùng [Process manager](#/docs/ddd-09) với ví dụ đặt chuyến công tác (Hình 9-15).

**Bẫy.** Tưởng outbox cho exactly once. Sách nói rõ là at least once: relay chết sau khi publish mà chưa đánh dấu thì message được gửi lại. Đừng dùng saga để vá ranh giới aggregate sai. Code trong chương không compile nguyên xi (\`for\` phải là \`foreach\`, \`publish\`/\`Publish\`, \`repository\`/\`_repository\`), và tên \`TrackPublishingConfirmation\` với \`TrackConfirmation\` không thống nhất.

**Tự kiểm tra.** Publish sau khi commit ở application layer còn hỏng ở đâu, và dấu hiệu nào cho thấy một saga thực ra là process manager?`,
      },
      {
        id: "dm-w5-3",
        text: "Heuristic cho ranh giới bounded context và pattern business logic",
        lesson: `**Mục tiêu.** Đi được chuỗi câu hỏi chọn pattern business logic và biện minh được ranh giới context rộng hay hẹp.

**Đọc.** Đọc [Heuristic](#/docs/ddd-10) để nắm định nghĩa. Ở [Bounded context](#/docs/ddd-10), chú ý trích dẫn của Nick Tune về kích thước và lý do bắt đầu rộng (Hình 10-1, 10-2). Ở [Các pattern hiện thực business logic](#/docs/ddd-10), chép bốn câu hỏi theo đúng thứ tự, so với Hình 10-3, và đọc kỹ cách dùng pattern được chọn để kiểm chứng ngược loại subdomain.

**Bẫy.** Coi bounded context càng nhỏ càng tốt, hay đồng nhất nó với microservice. Sách khuyên coi kích thước là hàm của mô hình, và lời khuyên bắt đầu rộng chủ yếu dành cho context chứa core subdomain, vì generic và supporting ít biến động hơn. Chú thích 2 của chương trỏ Chương 11, đúng ra là Chương 14.

**Tự kiểm tra.** Một subdomain bạn gọi là core nhưng pattern hợp nhất lại là active record: theo sách bạn nên làm gì, và khi nào chọn event-sourced domain model?`,
      },
      {
        id: "dm-w5-4",
        text: "Decision tree: kiến trúc và testing strategy đi theo pattern",
        lesson: `**Mục tiêu.** Từ một pattern business logic suy ra được kiến trúc và testing strategy kèm lý do.

**Đọc.** Đọc [Architectural pattern](#/docs/ddd-10): bốn cặp pattern và kiến trúc, mỗi cặp một lý do, cộng ngoại lệ của CQRS (Hình 10-4). Ở [Testing strategy](#/docs/ddd-10), so ba hình dạng ở Hình 10-5: [Testing pyramid](#/docs/ddd-10), [Testing diamond](#/docs/ddd-10), [Testing pyramid đảo ngược](#/docs/ddd-10). Kết bằng [Tactical design decision tree](#/docs/ddd-10) (Hình 10-7), đặc biệt đoạn tác giả nói về đội dùng event sourcing cho mọi subdomain.

**Bẫy.** Áp một testing pyramid cho mọi codebase, hoặc coi decision tree là luật. Sách gắn pyramid với hai biến thể domain model, diamond với active record, pyramid đảo ngược với transaction script; và nhấn mạnh đây là heuristic, không thay thế tư duy phản biện, bạn có thể đổi hoặc tự xây cây của mình.

**Tự kiểm tra.** Vì sao active record hợp với testing diamond, còn transaction script hợp với pyramid đảo ngược?`,
      },
    ],
  },
  {
    id: "dm-w6",
    week: "Tuần 6",
    title: "Tiến hóa thiết kế và EventStorming",
    goal: "Nhận ra được thay đổi nào buộc đổi thiết kế, lên được đường migrate, và điều phối được một phiên EventStorming đủ 10 bước.",
    practice: "Làm EventStorming cho một business process của hệ thống bạn đã chọn từ đầu lộ trình, tốt nhất cùng một hai người hiểu nghiệp vụ, đi đủ 10 bước và chụp lại kết quả kèm danh sách pain point. Sau đó viết nửa trang giả định một subdomain đổi loại (ví dụ supporting thành core): pattern, kiến trúc, cách tích hợp phải đổi gì và các bước migrate theo thứ tự nào.",
    resources: [
      { label: "Chương 11 — Phát triển các quyết định thiết kế theo thời gian", href: "#/docs/ddd-11" },
      { label: "Chương 12 — EventStorming", href: "#/docs/ddd-12" },
      { label: "miro.com — công cụ được chương 12 nhắc cho EventStorming từ xa", href: "https://miro.com/" },
    ],
    items: [
      {
        id: "dm-w6-1",
        text: "Khi subdomain và tổ chức đổi, thiết kế strategic đổi theo",
        lesson: `**Mục tiêu.** Nêu được sáu hướng chuyển loại subdomain và hệ quả của chúng lên tích hợp và cách giao việc.

**Đọc.** Đọc [Thay đổi trong domain](#/docs/ddd-11): sáu chuyển đổi với ví dụ BuyIT và Amazon, tóm lại bằng Hình 11-1. Rồi [Các mối quan tâm thiết kế strategic](#/docs/ddd-11) (ACL, OHS, separate ways, outsource hay làm nội bộ). Sang [Thay đổi tổ chức](#/docs/ddd-11) với hai kịch bản: [Từ partnership sang customer–supplier](#/docs/ddd-11) và [Từ customer–supplier sang separate ways](#/docs/ddd-11).

**Bẫy.** Coi phân loại subdomain là việc làm một lần. Sách yêu cầu coi thay đổi là thành phần hạng nhất của thiết kế. Một supporting subdomain phức tạp dần chưa chắc đã thành core: nếu độ phức tạp không tăng khả năng sinh lời thì đó là accidental business complexity. Ví dụ supporting sang generic trong sách lẫn tên giữa quản lý hợp đồng và document management.

**Tự kiểm tra.** Khi một supporting subdomain mà nhiều đội đang tự làm riêng (separate ways) trở thành core, tích hợp và cách hiện thực phải đổi thế nào?`,
      },
      {
        id: "dm-w6-2",
        text: "Migrate tactical design và kiểm soát tăng trưởng",
        lesson: `**Mục tiêu.** Lập được trình tự refactor từ transaction script tới event-sourced domain model và nhận ra accidental complexity do tăng trưởng.

**Đọc.** Đọc [Các mối quan tâm thiết kế tactical](#/docs/ddd-11), lần theo từng bậc; ở bước sang domain model chú ý mẹo đặt setter thành private để compiler chỉ ra logic nằm đâu. Đọc kỹ [Từ domain model sang event-sourced domain model](#/docs/ddd-11): [Sinh lại các chuyển đổi trong quá khứ](#/docs/ddd-11) so với [Mô hình hóa migration event](#/docs/ddd-11). Rồi [Domain knowledge](#/docs/ddd-11) và [Sự tăng trưởng](#/docs/ddd-11) với ba tầng subdomain, bounded context, aggregate (Hình 11-3).

**Bẫy.** Tin rằng event sinh lại là lịch sử thật; chúng chỉ xấp xỉ. Code ví dụ \`player.Points *= 1 + percentage/100.0\` không compile vì \`Points\` là \`int\`, kể cả sau khi chuyển vào \`ApplyBonus\`; đừng nhầm lỗi này với lỗi private setter mà sách cố ý tạo ra. Cột cuối Bảng 11-1 bị cắt, tên \`converted-on\` là suy đoán.

**Tự kiểm tra.** Đánh đổi giữa sinh lại event quá khứ và dùng migration event là gì?`,
      },
      {
        id: "dm-w6-3",
        text: "EventStorming: 10 bước từ domain event tới bounded context",
        lesson: `**Mục tiêu.** Thuộc thứ tự 10 bước, màu note và chiều đọc của mô hình.

**Đọc.** Đọc [EventStorming là gì?](#/docs/ddd-12) rồi [Quy trình EventStorming](#/docs/ddd-12) chậm, tự kẻ bảng bước, khái niệm, màu: event cam ở thì quá khứ, pain point hồng hình thoi, pivotal event là vạch dọc, command xanh nhạt, actor vàng nhỏ, policy tím, read model xanh lá, external system hồng, aggregate vàng lớn. Xem Hình 12-6 đến 12-11 để hiểu vị trí đặt note. Đọc thêm [Các biến thể](#/docs/ddd-12): big picture trước (bước 1–4), rồi phiên đầy đủ cho từng process.

**Bẫy.** Coi mô hình thu được là sản phẩm chính. Sách nói đó chỉ là phần thưởng thêm; giá trị thực là chia sẻ kiến thức, đồng bộ mental model và hình thành ubiquitous language. 10 bước cũng là chỉ dẫn, không phải quy tắc cứng. Đừng xếp thứ tự hay lọc trùng ngay ở bước 1.

**Tự kiểm tra.** Đến cuối bước external system, mỗi command phải có nguồn kích hoạt nào, và pivotal event gợi ý điều gì?`,
      },
      {
        id: "dm-w6-4",
        text: "Điều phối workshop: ai dự, cần gì, khi nào không nên dùng",
        lesson: `**Mục tiêu.** Chuẩn bị được một phiên tại chỗ hoặc từ xa và quyết định được có nên dùng EventStorming hay không.

**Đọc.** Đọc [Ai nên tham gia EventStorming?](#/docs/ddd-12) và [Cần gì để tổ chức EventStorming?](#/docs/ddd-12): không gian rộng, đủ note và bút, hai đến bốn giờ, bỏ bàn lớn và ghế. Đọc kỹ [Khi nào dùng EventStorming](#/docs/ddd-12), gồm cả đoạn khi nào không. Cuối cùng [Mẹo điều phối](#/docs/ddd-12): bảng chú giải (Hình 12-12), [Theo dõi không khí nhóm](#/docs/ddd-12) và [EventStorming từ xa](#/docs/ddd-12).

**Bẫy.** Chỉ mời kỹ sư, hoặc mời càng đông càng tốt. Sách muốn nhóm đa dạng gồm domain expert, product owner, tester, hỗ trợ, nhưng nhóm hơn 10 người thì khó để ai cũng đóng góp; online tác giả giới hạn năm người. Công cụ online là phương án bắt buộc thời COVID-19, sách khuyên quay lại trực tiếp khi có thể.

**Tự kiểm tra.** Khi nào EventStorming kém hiệu quả, và nếu làm từ xa mà cần nhiều hơn năm người đóng góp thì xử lý thế nào?`,
      },
    ],
  },
  {
    id: "dm-w7",
    week: "Tuần 7",
    title: "Đưa DDD vào hệ thống có sẵn, và ranh giới của microservices",
    goal: "Lập được kế hoạch hiện đại hóa tăng dần cho một hệ thống brownfield và biện luận được mỗi ranh giới service nằm giữa bounded context (rộng nhất) và microservice (hẹp nhất).",
    practice: "Với hệ thống nghiệp vụ bạn đã chọn từ tuần 1 (hoặc bản đang chạy của nó), vẽ context map hiện trạng coi các thành phần cấp cao như bounded context, đánh dấu 3 điểm đau và chọn một để hiện đại hóa. Viết một trang kế hoạch: strangler hay refactor tại chỗ, lý do, từng bước nhỏ theo thứ tự. Sau đó liệt kê public interface của mỗi service dự kiến và gắn nhãn nó deep hay shallow.",
    resources: [
      { label: "Chương 13 — Domain-Driven Design trong thực tế", href: "#/docs/ddd-13" },
      { label: "Chương 14 — Microservices", href: "#/docs/ddd-14" },
      { label: "OASIS — Reference model for service-oriented architecture (được chương 14 trích dẫn)", href: "https://oreil.ly/IXhpG" },
    ],
    items: [
      {
        id: "dm-w7-1",
        text: "Brownfield: phân tích business domain và đọc thiết kế hiện tại trước khi sửa",
        lesson: `**Mục tiêu.** Khảo sát được một hệ thống đang chạy theo thứ tự chiến lược trước, chiến thuật sau, và chỉ ra được các quyết định thiết kế chưa tối ưu.

**Đọc.** Đoạn mở đầu chương rồi [Phân tích chiến lược](#/docs/ddd-13). Ở [Hiểu business domain](#/docs/ddd-13), chép bốn câu hỏi về domain và các heuristic nhận ra từng loại subdomain: sơ đồ tổ chức làm điểm khởi đầu, big ball of mud mà business không dám viết lại là dấu hiệu của core. Ở [Khám phá thiết kế hiện tại](#/docs/ddd-13), dừng ở tiêu chí "lifecycle tách rời" để tìm thành phần cấp cao, rồi danh sách năm dấu hiệu thiết kế chiến lược chưa tối ưu khi vẽ context map. Đoạn cuối nói về domain knowledge đã mất và EventStorming.

**Bẫy.** Nghĩ DDD chỉ dành cho dự án greenfield, hoặc phải áp dụng trọn bộ. Sách viết ngược lại: brownfield là nơi hưởng lợi nhiều nhất, và không cần dùng mọi pattern mới có giá trị. Bẫy thứ hai: cố liệt kê hết mọi core subdomain. Sách coi việc đó không thực tế, thậm chí không thể, ngay với công ty cỡ vừa; hãy nắm cấu trúc tổng thể và soi kỹ những subdomain liên quan đến hệ thống bạn làm.

**Tự kiểm tra.** Vì sao một big ball of mud mà kỹ sư ghét nhưng business không muốn viết lại lại gợi ý đó là core subdomain chứ không phải generic?`,
      },
      {
        id: "dm-w7-2",
        text: "Hiện đại hóa tăng dần, pattern strangler, và dùng DDD khi chưa ai cho phép",
        lesson: `**Mục tiêu.** Chọn được giữa strangler và refactor tại chỗ, xếp đúng thứ tự các bước, và biện luận cho pattern bằng logic.

**Đọc.** [Chiến lược hiện đại hóa](#/docs/ddd-13): bắt đầu từ ranh giới logic khớp subdomain (Hình 13-1), rồi [Hiện đại hóa chiến lược](#/docs/ddd-13) và [Hiện đại hóa chiến thuật](#/docs/ddd-13), đọc kỹ phần strangler với façade và database dùng chung (Hình 13-4, 13-5), sau đó hai lưu ý khi refactoring. Lướt đoạn mô tả cây strangler fig. Kết bằng [Domain-Driven Design thực dụng](#/docs/ddd-13) và [Domain-Driven Design ngầm](#/docs/ddd-13), giữ lại loạt câu "Vì sao..." để tranh luận với đồng nghiệp.

**Bẫy.** Viết lại toàn bộ, hoặc nhảy thẳng từ transaction script hay active record sang event-sourced domain model. Sách khuyên đi qua state-based aggregate trước, vì phát hiện ranh giới transaction sai trong aggregate event-sourced đắt hơn nhiều. Bẫy thứ hai: coi việc hai context chung database là luôn cấm. Khi làm strangler quy tắc này được nới, với điều kiện context legacy sẽ sớm nghỉ hưu.

**Tự kiểm tra.** Vì sao strangler được phép cho hai bounded context dùng chung database, và điều kiện kèm theo là gì? Façade làm gì và khi nào bị gỡ?`,
      },
      {
        id: "dm-w7-3",
        text: "Microservice là micro-public interface: local complexity, global complexity và deep module",
        lesson: `**Mục tiêu.** Đánh giá được một cách phân rã bằng public interface và hai loại độ phức tạp, thay vì bằng số dòng code.

**Đọc.** [Service là gì?](#/docs/ddd-14) và [Microservice là gì?](#/docs/ddd-14): định nghĩa "cửa trước" và lý do microservice không để lộ database (Hình 14-1, 14-2). Theo ví dụ backlog tám method ở Hình 14-3 và 14-4, rồi [Mục tiêu thiết kế](#/docs/ddd-14). Đọc kỹ [Độ phức tạp của hệ thống](#/docs/ddd-14) (Hình 14-5) và [Microservices là các deep service](#/docs/ddd-14) cùng [Microservices là các deep module](#/docs/ddd-14): hình chữ nhật của Ousterhout ở Hình 14-6, ví dụ \`AddTwoNumbers\`, đường cong chi phí thay đổi ở Hình 14-7.

**Bẫy.** Tin rằng service càng nhỏ càng tốt, hoặc định nghĩa microservice là "không quá X dòng code" hay "viết lại dễ hơn sửa". Sách nói các định nghĩa đó chỉ nhìn từng service mà bỏ quên hệ thống. Phân rã quá ngưỡng thì service nông dần, interface phình lại vì nhu cầu tích hợp, và bạn nhận về distributed big ball of mud.

**Tự kiểm tra.** Cách nào đưa global complexity xuống thấp nhất, và vì sao đó chưa phải lời giải? Vì sao phân rã "một method một service" lại làm interface rộng ra?`,
      },
      {
        id: "dm-w7-4",
        text: "Chọn ranh giới: bounded context, aggregate hay subdomain; thu hẹp interface bằng OHS và ACL",
        lesson: `**Mục tiêu.** Đặt được service vào vùng an toàn giữa bounded context và microservice, và dùng được open-host service, anticorruption layer để làm service sâu hơn.

**Đọc.** [Domain-Driven Design và ranh giới của microservices](#/docs/ddd-14), rồi [Bounded context](#/docs/ddd-14): ví dụ Lead ở Hình 14-8, các phương án phân rã ở Hình 14-9, vùng an toàn ở Hình 14-10. Tiếp theo [Aggregate](#/docs/ddd-14) với các câu hỏi về mức gắn kết, và [Subdomain](#/docs/ddd-14) (Hình 14-11). Cuối cùng [Thu gọn public interface của microservices](#/docs/ddd-14): [Open-host service](#/docs/ddd-14) và [Anticorruption layer](#/docs/ddd-14) (Hình 14-12, 14-13).

**Bẫy.** Dùng "microservice" và "bounded context" như hai từ đồng nghĩa. Quan hệ chỉ một chiều: microservice là bounded context, nhưng bounded context không nhất thiết là microservice. Bẫy thứ hai: chương này viết aggregate và value object là các ranh giới transaction. Nói chính xác, chỉ aggregate mới là ranh giới transaction; value object là đối tượng immutable nằm bên trong.

**Tự kiểm tra.** Vì sao subdomain là heuristic an toàn để vạch ranh giới microservice? Khi nào ranh giới khác lại hợp hơn?`,
      },
    ],
  },
  {
    id: "dm-w8",
    week: "Tuần 8",
    title: "Event-driven architecture, data mesh và nghiên cứu tình huống Marketnovus",
    goal: "Chọn được loại event và data product cho từng ranh giới dựa trên yêu cầu consistency và coupling, và soát lại được toàn bộ quyết định thiết kế của mình theo bài học của Marketnovus.",
    practice: "Với hệ thống đã chọn từ tuần 1, lập bảng mọi điểm tích hợp giữa các bounded context: loại event (notification, ECST, domain event), public hay private, yêu cầu consistency, xử lý trùng và sai thứ tự. Phác một data product phân tích (fact, dimension, schema, SLA, phiên bản). Kết bằng một trang hồi cứu: bảng subdomain tuần 1 đổi gì, pattern chiến thuật có khớp loại subdomain không.",
    resources: [
      { label: "Chương 15 — Event-Driven Architecture", href: "#/docs/ddd-15" },
      { label: "Chương 16 — Data Mesh", href: "#/docs/ddd-16" },
      { label: "Phụ lục A — Áp dụng DDD: Một nghiên cứu tình huống", href: "#/docs/ddd-A" },
      { label: "Martin Fowler — What do you mean by \"Event-Driven\"? (được chương 15 trích dẫn)", href: "https://oreil.ly/aSK5l" },
      { label: "Vaughn Vernon — Effective Aggregate Design (được phụ lục A trích dẫn)", href: "https://oreil.ly/tJ0pb" },
    ],
    items: [
      {
        id: "dm-w8-1",
        text: "Ba loại event message: notification, state transfer và domain event",
        lesson: `**Mục tiêu.** Phân biệt được event với command, EDA với event sourcing, và ba loại event qua dữ liệu chúng mang và ý định mô hình hóa.

**Đọc.** [Event-Driven Architecture](#/docs/ddd-15), [Event, command và message](#/docs/ddd-15) và [Cấu trúc](#/docs/ddd-15) lướt nhanh. Đọc kỹ [Các loại event](#/docs/ddd-15): JSON \`paycheck-generated\` cùng hai lý do bảo mật và concurrency để giữ notification ngắn; hai dạng ECST \`customer-updated\` (snapshot đầy đủ hoặc chỉ field đổi); hai phép so sánh với domain event; ví dụ kết hôn biểu diễn ba cách.

**Bẫy.** Coi EDA và event sourcing là một: EDA là giao tiếp giữa các service, event sourcing diễn ra bên trong một service. Bẫy thứ hai: nghĩ gom đủ domain event là dựng được cache state của aggregate như ECST; event bạn không subscribe có thể đổi cùng field đó. Lưu ý khi đọc ví dụ: sách nói \`marriage-recorded\` không có thông tin gì ngoài việc người đó đã kết hôn, nhưng payload lại chứa thêm một \`person-id\` thứ hai.

**Tự kiểm tra.** Command khác event thế nào khi bên nhận không đồng ý? Vì sao \`personal-details-changed\` không thay được domain event \`married\`?`,
      },
      {
        id: "dm-w8-2",
        text: "Thiết kế tích hợp event-driven: ba loại coupling, public event và consistency",
        lesson: `**Mục tiêu.** Nhận ra temporal, functional và implementation coupling trong một hệ thống dùng event, và sửa bằng loại event phù hợp.

**Đọc.** [Thiết kế tích hợp Event-Driven](#/docs/ddd-15) và [Distributed Big Ball of Mud](#/docs/ddd-15): vẽ lại Hình 15-5 ra giấy. Tự gọi tên từng coupling trước khi đọc [Temporal coupling](#/docs/ddd-15) và hai mục tiếp theo. So với hệ đã refactor ở Hình 15-6. Đọc kỹ [Heuristic thiết kế Event-Driven](#/docs/ddd-15): giả định điều tệ nhất (outbox, khử trùng lặp, sắp lại thứ tự, saga), public và private event, yêu cầu consistency.

**Bẫy.** Nghĩ cứ rải event là hệ thống loosely coupled và resilient. Sách nói áp dụng EDA cẩu thả có thể biến modular monolith thành distributed big ball of mud. Bẫy thứ hai: chữa thứ tự xử lý bằng độ trễ. Năm phút chờ không cứu được khi AdsOptimization quá tải, mạng trễ hay component gặp sự cố.

**Tự kiểm tra.** CRM sửa implementation coupling và functional coupling của Marketing với AdsOptimization bằng cách nào? Khi consumer cần đọc được lần ghi cuối, nên phát loại event gì?`,
      },
      {
        id: "dm-w8-3",
        text: "Dữ liệu phân tích: từ warehouse, lake đến data mesh",
        lesson: `**Mục tiêu.** Giải thích được vì sao ETL ăn thẳng vào database vận hành là coupling, và bốn nguyên lý data mesh gỡ nó ra sao.

**Đọc.** [Mô hình dữ liệu phân tích so với mô hình dữ liệu transaction](#/docs/ddd-16) cùng [Fact table](#/docs/ddd-16), [Dimension table](#/docs/ddd-16), [Mô hình phân tích](#/docs/ddd-16): star và snowflake (Hình 16-5, 16-6). Lướt [Data warehouse](#/docs/ddd-16) và [Data lake](#/docs/ddd-16), dừng ở Hình 16-9 và chữ "data swamp". Trọng tâm là [Data Mesh](#/docs/ddd-16) và [Kết hợp Data Mesh và Domain-Driven Design](#/docs/ddd-16): output port, open-host, CQRS (Hình 16-12 đến 16-15).

**Bẫy.** Chương viết dimension được normalize cao. Thực tế star schema thường denormalize dimension; normalize thêm mới là đặc điểm của snowflake, như chính đoạn sau mô tả. Bẫy thứ hai: tưởng data lake đã giải quyết coupling vì lưu dữ liệu thô. Nó vẫn phụ thuộc mô hình hiện thực, và thường phải nuôi nhiều phiên bản của một script ETL.

**Tự kiểm tra.** Bốn nguyên lý của data mesh là gì? Mô hình phân tích của một bounded context tương ứng với khái niệm DDD nào?`,
      },
      {
        id: "dm-w8-4",
        text: "Marketnovus: năm bounded context và những sai lầm đắt giá",
        lesson: `**Mục tiêu.** Truy được mỗi thành công hay thất bại của năm bounded context về ubiquitous language, loại subdomain hoặc ranh giới.

**Đọc.** [Năm bounded context](#/docs/ddd-A) và [Business domain](#/docs/ddd-A), rồi lần lượt [Bounded context #1: Marketing](#/docs/ddd-A), [Bounded context #2: CRM](#/docs/ddd-A), [Bounded context #3: Event Crunchers](#/docs/ddd-A), [Bounded context #4: Bonuses](#/docs/ddd-A), [Bounded context #5: Marketing Hub](#/docs/ddd-A). Với mỗi cái, ghi loại subdomain được gán, pattern đã chọn, kết cục. Ở [Thảo luận](#/docs/ddd-A), đọc kỹ [Subdomain](#/docs/ddd-A) (đảo chiều ánh xạ từ pattern sang loại) và [Ranh giới của bounded context](#/docs/ddd-A).

**Bẫy.** Kết luận rằng thiết kế chiến thuật đúng sách quyết định thành bại. Hệ marketing anemic vẫn thành công nhờ ngôn ngữ chung vững; CRM cố làm đúng lại hỏng vì logic đẩy vào stored procedure tạo một bounded context ngầm cắt ngang Lead. Bẫy thứ hai: tin nhãn "core" của business. Marketing hub được gán core nhưng logic đơn giản, nên event sourcing, CQRS và microservices là over-engineering.

**Tự kiểm tra.** Vì sao Bonuses nhận ra phải đổi thiết kế sớm hơn Event Crunchers? Khi loại subdomain suy ra từ pattern lệch với tầm nhìn business thì làm gì?`,
      },
    ],
  },
];
