// Đáp án mẫu cho câu tự kiểm — track Learning Domain-Driven Design (Vlad Khononov, O'Reilly).
// Khoá = id mục bài học. a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "dm-w1-1": {
    a: "Công cụ tìm kiếm là nền tảng hiển thị lớn nhất của Google Ads: kết quả xuất sắc kéo lưu lượng về, còn nếu kém đi vì lỗi thuật toán hoặc vì đối thủ làm tốt hơn thì doanh thu quảng cáo bị tổn hại, nên thuật toán xếp hạng là core. Core subdomain không nên mua hay thuê ngoài: đó là khoản đầu tư chiến lược, nếu dùng của người khác thì đối thủ cũng làm được như vậy, còn làm ẩu có thể dẫn đến codebase không bảo trì nổi. Triển khai in-house với người giỏi nhất còn giúp thay đổi nhanh hơn.",
    k: [
      "Tìm kiếm kéo lưu lượng cho nền tảng Ads, ảnh hưởng trực tiếp đến doanh thu",
      "Core phải làm in-house vì mua hay thuê ngoài làm mất lợi thế cạnh tranh và chậm tiến hóa",
    ],
  },
  "dm-w1-2": {
    a: "Dùng định nghĩa subdomain là tập use case gắn kết (cùng actor, cùng business entity, cùng tập dữ liệu liên hệ chặt). Với core subdomain cần chưng cất hết mức; với supporting và generic, khi đào sâu không còn lộ insight nào giúp ra quyết định thiết kế, ví dụ mọi phần con đều cùng loại với phần gốc, thì dừng. Module khuyến mãi của BusVNext hỗ trợ hoạt động cốt lõi nhưng tự nó không tạo khác biệt: giao diện quản lý chỉ là CRUD đơn giản cho các mã coupon đang hoạt động, nên là supporting và có thể thuê ngoài.",
    k: [
      "Dừng khi đã đến tập use case gắn kết hoặc đào thêm không đổi quyết định thiết kế",
      "Core cần chưng cất kỹ hơn supporting và generic",
      "Khuyến mãi là CRUD đơn giản, không tạo lợi thế cạnh tranh",
    ],
  },
  "dm-w1-3": {
    a: "Mỗi thuật ngữ chỉ được có một nghĩa, nên từ mơ hồ phải được tách thành các thuật ngữ tường minh, ví dụ policy tách thành regulatory rule và insurance contract. Phát biểu về bảng active-placements là thuần kỹ thuật: nó nói bằng bảng và bản ghi nên domain expert khó hiểu, và che mất business logic cùng lý do của nó. Cách nói đúng là chiến dịch chỉ được xuất bản nếu ít nhất một placement của nó đang hoạt động.",
    k: [
      "Một thuật ngữ một nghĩa: tách từ mơ hồ thành các thuật ngữ riêng",
      "Ubiquitous language chỉ dùng từ của nghiệp vụ, không nói bằng bảng database",
    ],
  },
  "dm-w1-4": {
    a: "Cách đáng tin duy nhất là trò chuyện với domain expert và đặt câu hỏi, vì phần quan trọng nhất thường là tri thức ngầm, không được ghi chép. Quá trình này không chỉ khám phá cái đã có mà thường là cùng đồng sáng tạo mô hình: câu hỏi làm lộ mâu thuẫn ngầm, khoảng trống, edge case ngoài happy path và khái niệm chưa được định nghĩa, nhất là ở core subdomain. Khi đó việc học là hai chiều, bạn giúp domain expert hiểu lĩnh vực của chính họ tốt hơn.",
    k: [
      "Trò chuyện và đặt câu hỏi vì tri thức quan trọng thường là tri thức ngầm",
      "Câu hỏi làm lộ mâu thuẫn, khoảng trống và edge case ngay trong hiểu biết của expert",
    ],
  },
  "dm-w2-1": {
    a: "Thứ nhất, tiền tố tạo cognitive load: phải luôn nhớ khi nào dùng mô hình nào, và hai bản triển khai xung đột càng gần nhau càng dễ nhầm. Thứ hai, code không khớp ubiquitous language vì không ai nói các tiền tố đó khi trò chuyện, con người dựa vào ngữ cảnh. Để tránh phân rã sai, dùng quy tắc kinh nghiệm của việc tìm subdomain: xác định các tập use case gắn kết thao tác trên cùng dữ liệu và không xẻ chúng ra nhiều bounded context.",
    k: [
      "Tiền tố làm tăng cognitive load và dễ dùng nhầm mô hình",
      "Code mang tiền tố không khớp ubiquitous language",
      "Không tách tập use case gắn kết trên cùng dữ liệu ra nhiều context",
    ],
  },
  "dm-w2-2": {
    a: "Subdomain do chiến lược kinh doanh quyết định: kỹ sư không tự đặt ra mà phân tích business domain để tìm chúng. Bounded context là quyết định thiết kế chiến lược: ta chọn cách chia domain thành các problem domain dễ quản lý theo bối cảnh và ràng buộc của dự án. Khi mỗi context chỉ thuộc một đội, các đội không còn đặt giả định ngầm về mô hình của nhau được nữa, mà phải định nghĩa tường minh giao thức giao tiếp để tích hợp mô hình và hệ thống.",
    k: [
      "Subdomain do chiến lược kinh doanh định ra và được phân tích để tìm",
      "Bounded context là lựa chọn thiết kế theo bối cảnh dự án",
      "Một đội một context buộc các giao thức tích hợp phải tường minh",
    ],
  },
  "dm-w2-3": {
    a: "Tiêu chí là so chi phí trùng lặp với chi phí điều phối. Chênh lệch này phụ thuộc tính biến động của mô hình: mô hình thay đổi càng thường xuyên thì việc tích hợp các bản trùng lặp càng tốn, nên điều phối trên một codebase chung trở nên rẻ hơn. Core subdomain là loại thay đổi nhiều nhất nên shared kernel tự nhiên được áp ở đó. Dù vậy phạm vi phải giữ tối thiểu và mọi thay đổi phải chạy integration test để hạn chế hiệu ứng dây chuyền.",
    k: [
      "Chỉ dùng khi chi phí trùng lặp cao hơn chi phí điều phối",
      "Core subdomain biến động nhất nên chi phí đồng bộ bản trùng lặp cao nhất",
    ],
  },
  "dm-w2-4": {
    a: "Nên dựng anticorruption layer khi bounded context downstream chứa core subdomain, khi mô hình upstream kém hiệu quả hoặc bất tiện (thường gặp với hệ legacy), và khi contract của supplier thay đổi thường xuyên để thay đổi chỉ chạm lớp dịch. Context map có thể lộ vấn đề tổ chức, ví dụ mọi consumer của một đội upstream đều phải dùng anticorruption layer, hoặc mọi trường hợp separate ways tập trung quanh cùng một đội.",
    k: [
      "Downstream là core subdomain cần mô hình riêng",
      "Mô hình upstream lộn xộn hoặc contract đổi thường xuyên",
      "Dấu hiệu tổ chức: ACL hoặc separate ways dồn quanh một đội",
    ],
  },
  "dm-w3-1": {
    a: "Vì thao tác truyền thông tin tới hai nơi: database và tiến trình bên ngoài đã gọi nó (thành công hay thất bại, kể cả khi method là void). Nếu cập nhật xong nhưng việc báo lại thất bại do mạng đứt hay tiến trình chết, bên gọi tưởng lỗi và gọi lại, bộ đếm tăng 2 thay vì 1. Với optimistic concurrency, bên gọi truyền giá trị đã đọc trước đó; lần gọi lặp lại thấy visits không còn bằng giá trị đó nên điều kiện WHERE không thỏa và dữ liệu không đổi.",
    k: [
      "Kết quả phải được báo cho bên gọi, tức có hai bên cùng tham gia transaction",
      "Gọi lại sau lỗi báo kết quả làm bộ đếm tăng hai lần",
      "Chỉ cập nhật khi giá trị còn đúng như lúc đọc nên lần lặp vô hại",
    ],
  },
  "dm-w3-2": {
    a: "Cả hai dành cho business logic đơn giản: supporting subdomain, tích hợp giải pháp ngoài cho generic subdomain, hoặc biến đổi mô hình; không dùng cho core. Tiêu chí chọn là cấu trúc dữ liệu: nếu thao tác chỉ đụng bản ghi phẳng thì transaction script đủ; nếu có cây object, quan hệ một-nhiều và nhiều-nhiều thì active record đóng gói việc ánh xạ sang schema database để tránh lặp code. Ở cả hai, thao tác vẫn phải hoàn tất hoặc thất bại như một transaction nguyên tử.",
    k: [
      "Hợp với supporting và phần tích hợp generic, không dùng cho core",
      "Active record khi cấu trúc dữ liệu phức tạp, script khi đơn giản",
    ],
  },
  "dm-w3-3": {
    a: "Value object được nhận diện bằng tổ hợp giá trị, nên đổi một field về khái niệm đã là một giá trị khác; vì vậy thao tác như MixWith trả về instance mới chứ không sửa instance gốc, nhờ đó không có side effect và thread safe. Entity thì cần field định danh tường minh vì hai instance có thể giống hệt mọi giá trị khác; định danh phải duy nhất cho mỗi instance và, trừ ngoại lệ rất hiếm, không đổi suốt vòng đời, dù các dữ liệu khác được thay đổi.",
    k: [
      "Đổi giá trị là tạo ra một value object khác",
      "Bất biến giúp không side effect và thread safe",
      "Định danh entity duy nhất và không đổi suốt vòng đời",
    ],
  },
  "dm-w3-4": {
    a: "Vì quy tắc tự gán lại ticket dựa vào việc agent đã đọc message chưa: nếu thông tin đó chỉ eventually consistent, xác nhận đến trễ sẽ khiến nhiều ticket bị gán lại không cần thiết, tức trạng thái hệ thống sai, nên nó phải strongly consistent trong cùng ranh giới. ClassA phức tạp hơn: nó có năm bậc tự do, còn ClassB chỉ có hai vì B, C, E suy ra từ A và D. Invariant làm giảm bậc tự do, đó là điều aggregate và value object làm.",
    k: [
      "Logic gán lại sẽ sai nếu dữ liệu đã đọc bị trễ",
      "ClassA có năm bậc tự do, ClassB chỉ có hai nên đơn giản hơn",
      "Đóng gói invariant làm giảm độ phức tạp",
    ],
  },
  "dm-w4-1": {
    a: "`expectedVersion` phục vụ optimistic concurrency management. Khi ghi thêm event mới, bạn chỉ định version của entity mà mình đã dựa vào để ra quyết định. Nếu version đó đã cũ, nghĩa là đã có event khác được ghi thêm sau version mong đợi, event store phải phát ra concurrency exception thay vì ghi, để quyết định dựa trên trạng thái lỗi thời không lọt vào source of truth.",
    k: [
      "Dùng cho optimistic concurrency: nêu version đã dựa vào để ra quyết định",
      "Có event mới sau version đó thì event store phát concurrency exception",
    ],
  },
  "dm-w4-2": {
    a: "Bảng log ghi cùng transaction thì đồng bộ được về hạ tầng nhưng vẫn dễ sai: kỹ sư sau này có thể quên ghi log, và khi trạng thái là source of truth thì schema bảng log nhanh chóng thành hỗn độn vì không có gì buộc ghi đủ, đúng định dạng. Trigger bỏ được lời gọi thủ công, nhưng lịch sử chỉ cho biết field nào đổi, thiếu ngữ cảnh nghiệp vụ vì sao đổi, nên hạn chế nghiêm trọng khả năng project thêm mô hình.",
    k: [
      "Bảng log: dễ bị quên ghi, không có gì buộc đủ thông tin và đúng định dạng",
      "Trigger: chỉ biết field nào đổi, thiếu lý do nghiệp vụ",
      "Thiếu ngữ cảnh làm hạn chế việc project mô hình mới",
    ],
  },
  "dm-w4-3": {
    a: "Trong domain model, aggregate và value object không được phụ thuộc hay biết gì về hạ tầng, còn layered architecture có phụ thuộc từ trên xuống nên business logic layer phụ thuộc vào data access. Ports & adapters áp dụng dependency inversion: business logic ở trung tâm, định nghĩa các port; infrastructure layer hiện thực adapter cho từng công nghệ và được nối vào qua dependency injection hoặc bootstrapping; application layer làm façade cho public interface.",
    k: [
      "Layered: business logic phụ thuộc xuống hạ tầng, trái yêu cầu của domain model",
      "Business logic định nghĩa port, infrastructure hiện thực adapter",
      "Nối bằng dependency injection hoặc bootstrapping",
    ],
  },
  "dm-w4-4": {
    a: "Asynchronous projection có lợi về scale và hiệu năng nhưng dễ vướng vấn đề phân tán: message đến sai thứ tự hoặc bị lặp sẽ project dữ liệu không nhất quán vào read model, và việc thêm hay sinh lại projection cũng khó hơn. Synchronous projection dùng catch-up subscription theo checkpoint nên muốn sinh lại chỉ cần đặt checkpoint về 0, projection engine quét các bản ghi và xây lại từ đầu. Vì vậy nên lấy nó làm nền.",
    k: [
      "Async dễ sai khi message lặp hoặc sai thứ tự",
      "Async khó thêm hoặc sinh lại projection",
      "Sinh lại projection đồng bộ bằng cách đặt checkpoint về 0",
    ],
  },
  "dm-w5-1": {
    a: "Dịch phải stateful khi biến đổi đáng kể hơn ánh xạ tại chỗ: phải tổng hợp dữ liệu nguồn, như gom request để xử lý theo batch hay ghép nhiều message mịn thành một, hoặc hợp nhất dữ liệu từ nhiều nguồn vào một mô hình. Khi đó logic dịch cần kho lưu trữ bền vững riêng, có thể dùng nền tảng stream processing hoặc batch có sẵn. Message proxy ngoài việc dịch còn giảm nhiễu cho đích bằng cách lọc bỏ message không liên quan.",
    k: [
      "Stateful khi phải tổng hợp hoặc hợp nhất dữ liệu nhiều nguồn",
      "Cần kho lưu trữ bền vững riêng để theo dõi dữ liệu đến",
      "Proxy còn lọc bỏ message không liên quan",
    ],
  },
  "dm-w5-2": {
    a: "Commit trạng thái xong rồi mới publish vẫn không an toàn: message bus có thể sập hoặc server gặp sự cố giữa commit và publish, khi đó trạng thái đã đổi nhưng domain event không bao giờ được gửi. Outbox khắc phục bằng cách commit trạng thái và event trong cùng một transaction. Còn nếu saga chứa các câu lệnh if-else để chọn hướng hành động thì có lẽ nó là process manager; process manager cũng phải được khởi tạo tường minh thay vì ngầm theo một event.",
    k: [
      "Sự cố giữa commit và publish làm mất event, hệ thống không nhất quán",
      "Saga có if-else chọn hướng đi thì có lẽ là process manager",
      "Process manager được khởi tạo tường minh, saga khởi tạo ngầm theo event",
    ],
  },
  "dm-w5-3": {
    a: "Đó là tín hiệu để xem lại giả định về loại subdomain và về business domain nói chung, dù cần nhớ lợi thế cạnh tranh của core subdomain không nhất thiết mang tính kỹ thuật. Event-sourced domain model được chọn khi subdomain theo dõi tiền hoặc giao dịch tiền tệ, phải cung cấp audit log nhất quán, hoặc doanh nghiệp yêu cầu phân tích sâu hành vi. Đây là câu hỏi đầu tiên, trước khi xét độ phức tạp logic và cấu trúc dữ liệu.",
    k: [
      "Xem lại giả định về loại subdomain",
      "Lợi thế của core không nhất thiết là kỹ thuật",
      "Event sourcing khi có tiền, audit log hoặc cần phân tích sâu",
    ],
  },
  "dm-w5-4": {
    a: "Với active record, business logic theo định nghĩa trải trên cả service layer lẫn business logic layer, nên cần tập trung test việc tích hợp hai layer, tức nhiều integration test nhất. Với transaction script, business logic đơn giản và số layer tối thiểu, nên kiểm chứng luồng từ đầu đến cuối hiệu quả hơn, tức dồn nhiều nhất cho end-to-end test.",
    k: [
      "Active record: logic trải trên hai layer, cần integration test",
      "Transaction script: logic đơn giản, ít layer, hợp end-to-end test",
    ],
  },
  "dm-w6-1": {
    a: "Việc nhiều đội lặp lại chức năng không còn chấp nhận được, nên các đội buộc phải tích hợp các bản hiện thực; hợp lý nhất là quan hệ customer–supplier, vì core subdomain chỉ do một đội hiện thực. Mô hình core phải được bảo vệ bằng anticorruption layer và bảo vệ consumer bằng published language (OHS). Phần trước đây có thể outsource thì nay phải đưa về làm nội bộ, càng gần nguồn domain knowledge càng tốt.",
    k: [
      "Bỏ separate ways, tích hợp theo customer–supplier với một đội sở hữu",
      "Core được bảo vệ bằng ACL và published language (OHS)",
      "Đưa việc hiện thực về nội bộ, gần nguồn domain knowledge",
    ],
  },
  "dm-w6-2": {
    a: "Sinh lại event tạo một stream xấp xỉ sao cho project ra đúng trạng thái cũ, dễ test bằng cách so với dữ liệu gốc, nhưng không khôi phục được lịch sử đầy đủ, ví dụ không biết đã liên hệ khách bao nhiêu lần. Migration event thừa nhận thiếu dữ liệu quá khứ một cách tường minh nên không ai lầm stream là toàn bộ lịch sử; đổi lại dấu vết legacy nằm mãi trong event store và các projection luôn phải tính đến nó.",
    k: [
      "Sinh lại: project ra đúng trạng thái nhưng lịch sử không đầy đủ",
      "Migration event: thiếu dữ liệu được nói rõ",
      "Migration event để lại dấu vết legacy, projection phải xử lý mãi",
    ],
  },
  "dm-w6-3": {
    a: "Cuối bước 8, mọi command phải được thực thi bởi một actor, được kích hoạt bởi một automation policy khi có domain event, hoặc được gọi bởi external system. Pivotal event là những event đánh dấu sự thay đổi context hoặc giai đoạn, như đơn hàng được giao hay bị trả; chúng được đánh dấu bằng vạch dọc và là chỉ dấu cho ranh giới tiềm năng của các bounded context.",
    k: [
      "Command phải đến từ actor, policy hoặc external system",
      "Pivotal event đánh dấu đổi context hoặc giai đoạn",
      "Gợi ý ranh giới tiềm năng của bounded context",
    ],
  },
  "dm-w6-4": {
    a: "EventStorming kém thành công khi business process đơn giản hoặc hiển nhiên, chẳng hạn chỉ là chuỗi bước tuần tự không có business logic hay độ phức tạp đáng kể. Với phiên từ xa, tác giả thích giới hạn năm người; khi cần thêm người đóng góp kiến thức, tổ chức nhiều phiên rồi so sánh và hợp nhất các mô hình thu được.",
    k: [
      "Kém hiệu quả với process đơn giản, hiển nhiên, không có logic đáng kể",
      "Từ xa: nhiều phiên nhỏ rồi so sánh và hợp nhất mô hình",
    ],
  },
  "dm-w7-1": {
    a: "Business không muốn viết lại vì việc đó kéo theo rủi ro kinh doanh, và mọi sửa đổi vào nó cũng vậy, nghĩa là phần này gắn trực tiếp với thành công của công ty. Nó cũng không thể được thay bằng hệ thống làm sẵn: nếu thay được thì nó đã là generic subdomain, thứ đối thủ nào cũng mua được và dùng chung không tạo khác biệt. Sách gọi đây là một heuristic mạnh nhưng đáng buồn, tức là manh mối ban đầu cần kiểm chứng thêm bằng câu hỏi công ty khác biệt với đối thủ ở đâu.",
    k: [
      "Sửa hay viết lại đều kéo theo rủi ro kinh doanh",
      "Không thay được bằng giải pháp làm sẵn, nếu thay được thì đã là generic",
      "Chỉ là heuristic, cần đối chiếu với lợi thế cạnh tranh",
    ],
  },
  "dm-w7-2": {
    a: "Context mới và context legacy phải làm việc trên cùng dữ liệu; tách database ngay sẽ đòi hỏi tích hợp phức tạp, nhiều khi kéo theo distributed transaction, nên tạm dùng chung. Điều kiện là context legacy sẽ được cho nghỉ hưu, càng sớm càng tốt, và cuối cùng database chỉ còn bản mới sử dụng. Façade là lớp abstraction mỏng làm public interface, chuyển tiếp request đến context legacy hoặc context hiện đại hóa tùy chức năng đã chuyển hay chưa; khi migration xong, cả façade lẫn hệ thống legacy đều được gỡ bỏ.",
    k: [
      "Dùng chung database để tránh tích hợp phức tạp và distributed transaction",
      "Chỉ tạm thời: legacy phải sớm nghỉ hưu",
      "Façade chuyển tiếp request và bị gỡ khi migration hoàn tất",
    ],
  },
  "dm-w7-3": {
    a: "Gộp mọi chức năng vào một service monolithic thì loại bỏ được tương tác giữa các thành phần, global complexity thấp nhất, nhưng có thể thành big ball of mud với local complexity cao nhất; phải cân bằng cả hai. Khi mỗi service chỉ có một business method và đóng gói database riêng, các service vẫn phải đồng bộ thay đổi với nhau mà không được chạm database của nhau, nên buộc phải thêm nhiều public method phục vụ tích hợp. Interface rộng ra trong khi logic bên trong ít, tức là shallow module, và hệ thống tổng thể phức tạp hơn nhiều.",
    k: [
      "Monolith giảm global complexity nhưng có thể đẩy local complexity lên cao nhất",
      "Phải tối ưu cân bằng cả local lẫn global complexity",
      "Service một method buộc thêm method tích hợp nên thành shallow module",
    ],
  },
  "dm-w7-4": {
    a: "Subdomain mô tả business làm gì chứ không phải làm thế nào, và là một tập use case gắn kết dùng cùng mô hình và dữ liệu liên quan chặt, nên mô tả gọn của nó đóng gói phần hiện thực phức tạp hơn: tự nhiên là deep module. Tách các use case đó ra thường cho interface phức tạp hơn và module nông hơn. Ranh giới khác hợp hơn trong một số trường hợp: giữ ở ranh giới ngôn ngữ rộng của bounded context, hoặc chọn một aggregate làm service do yêu cầu phi chức năng; còn tùy cơ cấu tổ chức và chiến lược kinh doanh.",
    k: [
      "Subdomain là tập use case gắn kết nên tự nhiên là deep module",
      "Tập trung vào cái gì thay vì như thế nào",
      "Ngoại lệ: ranh giới bounded context rộng hơn, hoặc aggregate do yêu cầu phi chức năng",
    ],
  },
  "dm-w8-1": {
    a: "Command là chỉ thị nên đích có thể từ chối, ví dụ vì không hợp lệ hoặc trái business rule. Event mô tả điều đã xảy ra nên bên nhận không hủy được; muốn đảo ngược phải phát compensating action, tức một command, như trong saga. personal-details-changed là message state transfer: nó chỉ cho biết họ đã đổi mà không nói lý do, có thể do kết hôn hay ly hôn. married là domain event mô hình hóa sát sự kiện nghiệp vụ, gồm ID người đó và cờ cho biết có lấy họ của bạn đời hay không.",
    k: [
      "Command có thể bị từ chối, event thì không hủy được",
      "Đảo ngược event bằng compensating action",
      "ECST chỉ mang thay đổi state, domain event mang ý nghĩa nghiệp vụ",
    ],
  },
  "dm-w8-2": {
    a: "CRM đóng gói logic projection ở phía producer: theo consumer-driven contract, nó project ra mô hình consumer cần và đưa vào published language, một mô hình tích hợp tách khỏi mô hình nội bộ. Consumer không còn subscribe toàn bộ domain event nên thay đổi schema hay event mới bên trong CRM không lan sang, và projection không còn bị lặp ở hai nơi. Khi consumer cần đọc được lần ghi cuối, phát event notification rồi để consumer truy vấn state mới nhất của producer; nếu chấp nhận eventual consistency thì dùng ECST.",
    k: [
      "Producer project ra mô hình tích hợp trong published language",
      "Consumer không còn phụ thuộc domain event nội bộ hay lặp projection",
      "Cần lần ghi cuối: notification kèm truy vấn",
      "Chấp nhận eventual consistency: ECST",
    ],
  },
  "dm-w8-3": {
    a: "Bốn nguyên lý là phân rã dữ liệu theo domain, dữ liệu như một sản phẩm, trao quyền tự chủ và xây dựng hệ sinh thái với federated governance. Ranh giới sở hữu của mô hình phân tích khớp với bounded context, nên cùng một team chịu trách nhiệm cả OLTP lẫn OLAP. Phục vụ dữ liệu theo mô hình khác mô hình vận hành chính là open-host service, trong đó mô hình phân tích là một published language bổ sung; CQRS giúp sinh mô hình này và phục vụ nhiều phiên bản cùng lúc.",
    k: [
      "Bốn nguyên lý: theo domain, dữ liệu là sản phẩm, tự chủ, hệ sinh thái",
      "Bounded context sở hữu cả mô hình OLTP lẫn OLAP",
      "Mô hình phân tích là published language của open-host service",
    ],
  },
  "dm-w8-4": {
    a: "Bonuses có ubiquitous language: khi ngôn ngữ của domain expert phức tạp đến mức active record không mô hình hóa được nữa, team thấy ngay cần đổi thiết kế. Event Crunchers không đầu tư vào ngôn ngữ, transaction script cứ phình thành big ball of mud. Khi loại suy từ pattern lệch với business, hãy đối thoại: core mà làm xong trong một ngày thì cần tìm subdomain mịn hơn hoặc xét lại mảng đó; supporting mà phải dùng domain model thì hoặc yêu cầu đang phức tạp không cần thiết, hoặc nó đang tạo lợi thế cạnh tranh mà business chưa nhận ra.",
    k: [
      "Ubiquitous language báo sớm khi pattern hiện tại không còn đủ",
      "Core quá đơn giản: tìm subdomain mịn hơn hoặc xét lại",
      "Supporting quá phức tạp: đơn giản hóa yêu cầu hoặc phát hiện lợi thế mới",
    ],
  },
};
