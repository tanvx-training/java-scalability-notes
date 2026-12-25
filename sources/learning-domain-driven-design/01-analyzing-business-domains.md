# Chương 1. Phân tích Business Domain

Nếu bạn cũng giống tôi, bạn thích viết code: giải các bài toán phức tạp, nghĩ ra những lời giải thanh thoát, và dựng nên cả những thế giới mới bằng cách tỉ mỉ xây dựng quy tắc, cấu trúc và hành vi của chúng. Tôi tin đó là điều khiến bạn quan tâm đến domain-driven design (DDD): bạn muốn giỏi nghề hơn. Tuy nhiên, chương này không liên quan gì đến việc viết code. Trong chương này, bạn sẽ học cách các công ty vận hành: vì sao chúng tồn tại, chúng theo đuổi mục tiêu gì, và chiến lược để đạt những mục tiêu đó.

Khi tôi dạy nội dung này trong các lớp domain-driven design, nhiều học viên thực sự đã hỏi: “Chúng tôi có cần biết những thứ này không? Chúng tôi viết phần mềm, đâu phải điều hành doanh nghiệp.” Câu trả lời là một chữ “có” dứt khoát. Để thiết kế và xây dựng một giải pháp hiệu quả, bạn phải hiểu bài toán. Trong ngữ cảnh của chúng ta, bài toán là hệ thống phần mềm mà chúng ta phải xây dựng. Để hiểu bài toán, bạn phải hiểu bối cảnh mà nó tồn tại trong đó: chiến lược kinh doanh của tổ chức, và giá trị mà tổ chức muốn thu được khi xây dựng phần mềm.

Trong chương này, bạn sẽ học các công cụ của domain-driven design để phân tích business domain (lĩnh vực kinh doanh) của một công ty và cấu trúc của nó: các core subdomain, supporting subdomain và generic subdomain. Nội dung này là nền móng cho việc thiết kế phần mềm. Trong các chương còn lại, bạn sẽ học những cách khác nhau mà các khái niệm này tác động đến thiết kế phần mềm.

## Business Domain là gì?

Business domain xác định lĩnh vực hoạt động chính của một công ty. Nói chung, đó là dịch vụ mà công ty cung cấp cho khách hàng. Ví dụ:

- FedEx cung cấp dịch vụ chuyển phát nhanh.
- Starbucks nổi tiếng nhất với cà phê.
- Walmart là một trong những chuỗi bán lẻ được biết đến rộng rãi nhất.

Một công ty có thể hoạt động trong nhiều business domain. Ví dụ, Amazon cung cấp cả dịch vụ bán lẻ lẫn dịch vụ cloud computing. Uber là công ty đi chung xe (rideshare), đồng thời cung cấp dịch vụ giao đồ ăn và chia sẻ xe đạp.

Điều quan trọng cần lưu ý là các công ty có thể thường xuyên thay đổi business domain. Ví dụ kinh điển là Nokia, qua nhiều năm đã hoạt động trong những lĩnh vực rất khác nhau như chế biến gỗ, sản xuất cao su, viễn thông và thông tin di động.

## Subdomain là gì?

Để đạt được các mục tiêu và chỉ tiêu trong business domain của mình, một công ty phải hoạt động trong nhiều *subdomain*. Subdomain là một mảng hoạt động kinh doanh ở mức chi tiết. Tất cả các subdomain của một công ty hợp thành business domain của nó: dịch vụ mà công ty cung cấp cho khách hàng. Triển khai một subdomain đơn lẻ là không đủ để công ty thành công; nó chỉ là một viên gạch trong hệ thống tổng thể. Các subdomain phải tương tác với nhau để đạt được mục tiêu của công ty trong business domain. Ví dụ, Starbucks có thể được biết đến nhiều nhất nhờ cà phê, nhưng để xây dựng một chuỗi quán cà phê thành công thì biết pha cà phê ngon thôi chưa đủ. Bạn còn phải mua hoặc thuê mặt bằng ở những vị trí hiệu quả, tuyển nhân sự, quản lý tài chính, cùng nhiều hoạt động khác. Không subdomain nào trong số này tự nó tạo nên một công ty có lãi. Tất cả chúng kết hợp lại mới là điều cần thiết để công ty có thể cạnh tranh trong (các) business domain của mình.

### Các loại Subdomain

Cũng như một hệ thống phần mềm gồm nhiều thành phần kiến trúc khác nhau (database, ứng dụng frontend, dịch vụ backend, v.v.), các subdomain mang những giá trị chiến lược/kinh doanh khác nhau. Domain-driven design phân biệt ba loại subdomain: core, generic và supporting. Hãy xem chúng khác nhau thế nào từ góc nhìn chiến lược của công ty.

#### Core subdomain

*Core subdomain* (subdomain cốt lõi) là những gì công ty làm khác với đối thủ cạnh tranh. Điều này có thể bao gồm việc phát minh sản phẩm hay dịch vụ mới, hoặc giảm chi phí bằng cách tối ưu các quy trình sẵn có.

Lấy Uber làm ví dụ. Ban đầu, công ty cung cấp một hình thức vận chuyển mới lạ: đi chung xe. Khi các đối thủ bắt kịp, Uber tìm ra cách tối ưu và phát triển hoạt động cốt lõi của mình: chẳng hạn, giảm chi phí bằng cách ghép những hành khách đi cùng hướng.

Các core subdomain của Uber ảnh hưởng đến lợi nhuận của công ty. Đây là cách công ty tạo khác biệt so với đối thủ. Đây là chiến lược của công ty để phục vụ khách hàng tốt hơn và/hoặc tối đa hóa lợi nhuận. Để duy trì lợi thế cạnh tranh, core subdomain bao hàm các phát minh, những tối ưu hóa thông minh, bí quyết kinh doanh hoặc các tài sản trí tuệ khác.

Xét một ví dụ khác: thuật toán xếp hạng của Google Search. Tại thời điểm viết sách, nền tảng quảng cáo của Google chiếm phần lớn lợi nhuận của hãng. Dù vậy, Google Ads không phải là một subdomain, mà là một business domain riêng với các subdomain hợp thành nó, bên cạnh dịch vụ cloud computing (Google Cloud Platform), các công cụ năng suất và cộng tác (Google Workspaces), và các lĩnh vực khác mà Alphabet, công ty mẹ của Google, đang hoạt động. Nhưng còn Google Search và thuật toán xếp hạng của nó thì sao? Mặc dù công cụ tìm kiếm không phải dịch vụ trả phí, nó là nền tảng hiển thị lớn nhất cho Google Ads. Khả năng cung cấp kết quả tìm kiếm xuất sắc là thứ kéo lưu lượng truy cập về, và do đó, nó là một thành phần quan trọng của nền tảng Ads. Nếu trả về kết quả tìm kiếm kém tối ưu do lỗi trong thuật toán, hoặc do đối thủ đưa ra một dịch vụ tìm kiếm còn tốt hơn, doanh thu quảng cáo sẽ bị tổn hại. Vì vậy, với Google, thuật toán xếp hạng là một core subdomain.

**Độ phức tạp**

Một core subdomain đơn giản để triển khai chỉ có thể mang lại lợi thế cạnh tranh ngắn ngủi. Vì thế, core subdomain vốn dĩ phức tạp. Tiếp tục với ví dụ Uber, công ty không chỉ tạo ra một thị trường mới với dịch vụ đi chung xe, mà còn phá vỡ một kiến trúc nguyên khối (monolithic) tồn tại hàng thập kỷ, ngành taxi, bằng việc sử dụng công nghệ có chủ đích. Nhờ hiểu business domain của mình, Uber đã thiết kế được một phương thức vận chuyển đáng tin cậy và minh bạch hơn. Hoạt động cốt lõi của công ty nên có rào cản gia nhập cao; đối thủ phải khó sao chép hoặc bắt chước giải pháp của công ty.

**Nguồn gốc của lợi thế cạnh tranh**

Điều quan trọng cần lưu ý là core subdomain không nhất thiết mang tính kỹ thuật. Không phải mọi vấn đề kinh doanh đều được giải bằng thuật toán hay giải pháp kỹ thuật khác. Lợi thế cạnh tranh của công ty có thể đến từ nhiều nguồn.

Ví dụ, hãy xét một nhà chế tác trang sức bán sản phẩm trực tuyến. Cửa hàng trực tuyến quan trọng, nhưng không phải core subdomain. Thiết kế trang sức mới là core subdomain. Công ty có thể dùng một engine cửa hàng trực tuyến có sẵn, nhưng không thể thuê ngoài việc thiết kế trang sức. Thiết kế là lý do khách hàng mua sản phẩm và nhớ đến thương hiệu.

Một ví dụ phức tạp hơn: hãy hình dung một công ty chuyên phát hiện gian lận *thủ công*. Công ty đào tạo các chuyên viên phân tích để rà soát những tài liệu đáng ngờ và đánh dấu các trường hợp có khả năng gian lận. Bạn đang xây dựng hệ thống phần mềm mà các chuyên viên này sử dụng. Đó có phải core subdomain không? Không. Core subdomain là công việc các chuyên viên đang làm. Hệ thống bạn xây dựng không liên quan gì đến phân tích gian lận, nó chỉ hiển thị tài liệu và theo dõi nhận xét của chuyên viên.

> **Core subdomain so với core domain**
>
> Core subdomain còn được gọi là core domain. Ví dụ, trong cuốn sách gốc về domain-driven design, Eric Evans dùng “core subdomain” và “core domain” thay thế cho nhau. Dù thuật ngữ “core domain” được dùng thường xuyên, tôi thích dùng “core subdomain” hơn vì một số lý do. Thứ nhất, nó là một *subdomain*, và tôi muốn tránh nhầm lẫn với *business domain*. Thứ hai, như bạn sẽ học ở Chương 11, không hiếm khi các subdomain tiến hóa theo thời gian và đổi loại. Ví dụ, một core subdomain có thể biến thành generic subdomain. Do đó, nói “một *generic* subdomain đã tiến hóa thành *core* subdomain” thì rõ ràng hơn nói “một generic *subdomain* đã tiến hóa thành core *domain*”.

#### Generic subdomain

*Generic subdomain* (subdomain phổ thông) là những hoạt động kinh doanh mà mọi công ty đều thực hiện theo cùng một cách. Giống core subdomain, generic subdomain nhìn chung phức tạp và khó triển khai. Tuy nhiên, generic subdomain không mang lại lợi thế cạnh tranh nào cho công ty. Ở đây không cần đổi mới hay tối ưu hóa: những bản triển khai đã qua thử lửa có sẵn rộng rãi, và mọi công ty đều dùng chúng.

Ví dụ, hầu hết hệ thống cần xác thực (authenticate) và phân quyền (authorize) người dùng. Thay vì tự chế một cơ chế xác thực độc quyền, dùng một giải pháp sẵn có sẽ hợp lý hơn. Giải pháp như vậy nhiều khả năng đáng tin cậy và an toàn hơn vì đã được nhiều công ty khác có cùng nhu cầu kiểm chứng.

Quay lại ví dụ nhà chế tác trang sức bán sản phẩm trực tuyến, thiết kế trang sức là core subdomain, còn cửa hàng trực tuyến là generic subdomain. Việc dùng cùng một nền tảng bán lẻ trực tuyến (cùng một giải pháp generic) như đối thủ sẽ không ảnh hưởng đến lợi thế cạnh tranh của nhà chế tác.

#### Supporting subdomain

Đúng như tên gọi, *supporting subdomain* (subdomain hỗ trợ) hỗ trợ hoạt động kinh doanh của công ty. Tuy nhiên, trái với core subdomain, supporting subdomain không mang lại lợi thế cạnh tranh nào.

Ví dụ, hãy xét một công ty quảng cáo trực tuyến có các core subdomain gồm ghép quảng cáo với khách truy cập, tối ưu hiệu quả quảng cáo, và giảm thiểu chi phí vị trí quảng cáo. Tuy nhiên, để thành công trong các mảng này, công ty cần lập danh mục các tư liệu sáng tạo của mình. Cách công ty lưu trữ và đánh chỉ mục các tư liệu sáng tạo vật lý, chẳng hạn banner và landing page, không ảnh hưởng đến lợi nhuận. Trong mảng đó không có gì để phát minh hay tối ưu. Mặt khác, danh mục tư liệu sáng tạo lại thiết yếu để triển khai các hệ thống quản lý và phân phối quảng cáo của công ty. Điều đó khiến giải pháp lập danh mục nội dung trở thành một trong các supporting subdomain của công ty.

Đặc điểm phân biệt của supporting subdomain là độ phức tạp của business logic trong giải pháp. Supporting subdomain thì đơn giản. Business logic của chúng chủ yếu giống các màn hình nhập dữ liệu và các thao tác ETL (extract, transform, load); tức là những giao diện được gọi là CRUD (create, read, update và delete). Các mảng hoạt động này không mang lại lợi thế cạnh tranh nào cho công ty, và do đó không đòi hỏi rào cản gia nhập cao.

### So sánh các Subdomain

Giờ khi đã hiểu rõ hơn ba loại subdomain kinh doanh, hãy khám phá sự khác biệt của chúng từ thêm vài góc độ và xem chúng ảnh hưởng ra sao đến các quyết định thiết kế phần mềm mang tính chiến lược.

#### Lợi thế cạnh tranh

Chỉ core subdomain mới mang lại lợi thế cạnh tranh cho công ty. Core subdomain là chiến lược để công ty tạo khác biệt với đối thủ.

Theo định nghĩa, generic subdomain không thể là nguồn của bất kỳ lợi thế cạnh tranh nào. Đây là những giải pháp phổ thông, cùng những giải pháp mà công ty và các đối thủ đều dùng.

Supporting subdomain có rào cản gia nhập thấp và cũng không thể mang lại lợi thế cạnh tranh. Thông thường, công ty không ngại việc đối thủ sao chép supporting subdomain của mình, vì điều đó không ảnh hưởng đến sức cạnh tranh trong ngành. Ngược lại, về mặt chiến lược, công ty sẽ muốn các supporting subdomain của mình là những giải pháp generic, làm sẵn, nhờ đó không phải thiết kế và xây dựng bản triển khai. Bạn sẽ học chi tiết về các trường hợp supporting subdomain biến thành generic subdomain, cũng như những hoán đổi khả dĩ khác, ở Chương 11. Một nghiên cứu tình huống thực tế về kịch bản như vậy được trình bày ở Phụ lục A.

Công ty càng giải được những vấn đề phức tạp thì càng tạo ra nhiều giá trị kinh doanh. Vấn đề phức tạp không chỉ giới hạn ở việc cung cấp dịch vụ cho người tiêu dùng. Một vấn đề phức tạp có thể là, chẳng hạn, làm cho hoạt động kinh doanh tối ưu và hiệu quả hơn. Ví dụ, cung cấp dịch vụ cùng chất lượng như đối thủ nhưng với chi phí vận hành thấp hơn cũng là một lợi thế cạnh tranh.

#### Độ phức tạp

Từ góc nhìn kỹ thuật hơn, việc nhận diện các subdomain của tổ chức rất quan trọng, vì các loại subdomain khác nhau có mức độ phức tạp khác nhau. Khi thiết kế phần mềm, chúng ta phải chọn công cụ và kỹ thuật phù hợp với độ phức tạp của yêu cầu nghiệp vụ. Do đó, nhận diện subdomain là điều thiết yếu để thiết kế một giải pháp phần mềm đúng đắn.

Business logic của supporting subdomain thì đơn giản. Đó là các thao tác ETL cơ bản và giao diện CRUD, và business logic là hiển nhiên. Thường thì nó không vượt quá việc kiểm tra tính hợp lệ của dữ liệu đầu vào hoặc chuyển dữ liệu từ cấu trúc này sang cấu trúc khác.

Generic subdomain phức tạp hơn nhiều. Phải có lý do chính đáng thì người khác mới đã đầu tư thời gian và công sức để giải các vấn đề này. Những giải pháp này không đơn giản cũng chẳng tầm thường. Hãy xét, chẳng hạn, thuật toán mã hóa hay cơ chế xác thực.

Từ góc độ tính sẵn có của tri thức, generic subdomain là “những điều chưa biết mà ta biết là mình chưa biết” (known unknowns). Đó là những điều bạn biết là mình không biết. Hơn nữa, tri thức này có sẵn. Bạn có thể dùng các best practice được ngành công nhận hoặc, nếu cần, thuê một tư vấn viên chuyên về lĩnh vực đó để giúp thiết kế một giải pháp tùy chỉnh.

Core subdomain thì phức tạp. Chúng nên càng khó cho đối thủ sao chép càng tốt, vì lợi nhuận của công ty phụ thuộc vào điều đó. Vì thế, về mặt chiến lược, các công ty tìm cách giải những vấn đề phức tạp như là core subdomain của mình.

Đôi khi việc phân biệt giữa core subdomain và supporting subdomain không dễ. Độ phức tạp là một nguyên tắc dẫn đường hữu ích. Hãy hỏi liệu subdomain đang xét có thể biến thành một mảng kinh doanh phụ hay không. Có ai sẵn sàng trả tiền riêng cho nó không? Nếu có thì đó là core subdomain. Lập luận tương tự áp dụng để phân biệt supporting và generic subdomain: liệu tự viết nhanh bản triển khai của mình có đơn giản và rẻ hơn tích hợp một giải pháp bên ngoài không? Nếu có thì đó là supporting subdomain.

Từ góc nhìn kỹ thuật hơn, điều quan trọng là nhận diện những core subdomain mà độ phức tạp của chúng sẽ ảnh hưởng đến thiết kế phần mềm. Như đã bàn ở trên, core subdomain không nhất thiết liên quan đến phần mềm. Một nguyên tắc dẫn đường hữu ích khác để nhận diện các core subdomain liên quan đến phần mềm là đánh giá độ phức tạp của business logic mà bạn sẽ phải mô hình hóa và hiện thực bằng code. Business logic có giống giao diện CRUD để nhập dữ liệu không, hay bạn phải hiện thực các thuật toán hoặc quy trình nghiệp vụ phức tạp được điều phối bởi các business rule và invariant phức tạp? Trường hợp đầu là dấu hiệu của supporting subdomain, còn trường hợp sau là core subdomain điển hình.

Biểu đồ trong Hình 1-1 thể hiện mối tương quan giữa ba loại subdomain về mức tạo khác biệt trong kinh doanh và độ phức tạp của business logic. Phần giao giữa supporting và generic subdomain là vùng xám: nó có thể ngả về bên nào cũng được. Nếu tồn tại một giải pháp generic cho chức năng của một supporting subdomain, thì loại subdomain cuối cùng phụ thuộc vào việc tích hợp giải pháp generic có đơn giản và/hoặc rẻ hơn tự hiện thực chức năng từ đầu hay không.

![Hình 1-1. Mức tạo khác biệt trong kinh doanh và độ phức tạp của business logic ở ba loại subdomain](images/01-analyzing-business-domains/fig-01.png)

*Hình 1-1. Mức tạo khác biệt trong kinh doanh và độ phức tạp của business logic ở ba loại subdomain*

#### Tính biến động

Như đã đề cập, core subdomain có thể thay đổi thường xuyên. Nếu một vấn đề có thể giải được ngay trong lần thử đầu, nó có lẽ không phải một lợi thế cạnh tranh tốt, vì đối thủ sẽ nhanh chóng bắt kịp. Do đó, giải pháp cho core subdomain được hình thành dần. Phải thử nhiều cách triển khai khác nhau, tinh chỉnh và tối ưu chúng. Hơn nữa, công việc trên core subdomain không bao giờ xong. Các công ty liên tục đổi mới và phát triển core subdomain. Thay đổi đến dưới dạng thêm tính năng mới hoặc tối ưu chức năng sẵn có. Dù theo cách nào, việc không ngừng tiến hóa các core subdomain là điều thiết yếu để công ty đi trước đối thủ.

Trái với core subdomain, supporting subdomain không thay đổi thường xuyên. Chúng không mang lại lợi thế cạnh tranh cho công ty, và vì vậy việc phát triển một supporting subdomain mang lại giá trị kinh doanh rất nhỏ so với cùng công sức đó đầu tư vào một core subdomain.

Dù đã có giải pháp sẵn, generic subdomain vẫn có thể thay đổi theo thời gian. Thay đổi có thể là các bản vá bảo mật, sửa lỗi, hoặc những giải pháp hoàn toàn mới cho các vấn đề generic.

#### Chiến lược giải pháp

Core subdomain mang lại cho công ty khả năng cạnh tranh với các đối thủ khác trong ngành. Đó là trách nhiệm mang tính sống còn đối với kinh doanh, nhưng liệu điều đó có nghĩa là supporting và generic subdomain không quan trọng? Dĩ nhiên là không. Mọi subdomain đều cần thiết để công ty hoạt động trong business domain của mình. Các subdomain giống như những khối nền móng: bỏ đi một khối là cả công trình có thể đổ. Dù vậy, chúng ta có thể tận dụng các đặc tính vốn có của từng loại subdomain để chọn chiến lược triển khai sao cho mỗi loại được hiện thực một cách hiệu quả nhất.

Core subdomain phải được triển khai nội bộ (in-house). Không thể mua hay sử dụng lại của người khác; làm vậy sẽ phá vỡ khái niệm lợi thế cạnh tranh, vì đối thủ cũng làm được như thế. Thuê ngoài việc triển khai core subdomain cũng là không khôn ngoan. Đây là một khoản đầu tư chiến lược. Làm ẩu trên core subdomain không chỉ rủi ro trong ngắn hạn mà còn có thể gây hậu quả chí mạng về lâu dài: ví dụ, codebase không thể bảo trì nổi, không đáp ứng được các mục tiêu của công ty. Những người giỏi nhất của tổ chức nên được giao làm core subdomain. Hơn nữa, triển khai core subdomain nội bộ cho phép công ty thay đổi và phát triển giải pháp nhanh hơn, nhờ đó xây dựng lợi thế cạnh tranh trong thời gian ngắn hơn.

Vì yêu cầu của core subdomain được dự kiến sẽ thay đổi thường xuyên và liên tục, giải pháp phải dễ bảo trì và dễ phát triển. Do đó, core subdomain đòi hỏi áp dụng những kỹ thuật kỹ nghệ tiên tiến nhất.

Vì generic subdomain là những vấn đề khó nhưng đã được giải, mua sản phẩm làm sẵn hoặc dùng giải pháp open source sẽ tiết kiệm chi phí hơn là đầu tư thời gian và công sức tự triển khai generic subdomain trong nội bộ.

Việc thiếu lợi thế cạnh tranh khiến việc tránh tự triển khai supporting subdomain trở nên hợp lý. Tuy nhiên, khác với generic subdomain, không có giải pháp làm sẵn nào. Vì thế, công ty không có lựa chọn nào khác ngoài tự triển khai supporting subdomain. Dù vậy, sự đơn giản của business logic và tần suất thay đổi thấp khiến việc làm tắt trở nên dễ dàng.

Supporting subdomain không đòi hỏi các design pattern cầu kỳ hay kỹ thuật kỹ nghệ nâng cao. Một framework phát triển ứng dụng nhanh (rapid application development) là đủ để hiện thực business logic mà không đưa vào độ phức tạp ngẫu nhiên (accidental complexity).

Về mặt nhân sự, supporting subdomain không đòi hỏi năng lực kỹ thuật cao và là cơ hội tuyệt vời để đào tạo những tài năng mới. Hãy dành các kỹ sư giàu kinh nghiệm xử lý thách thức phức tạp trong đội cho core subdomain. Cuối cùng, sự đơn giản của business logic khiến supporting subdomain là ứng viên tốt để thuê ngoài.

Bảng 1-1 tóm tắt những khía cạnh khác nhau giữa ba loại subdomain.

**Bảng 1-1. Những khác biệt giữa ba loại subdomain**

| Loại subdomain | Lợi thế cạnh tranh | Độ phức tạp | Tính biến động | Cách triển khai | Vấn đề |
|---|---|---|---|---|---|
| Core | Có | Cao | Cao | In-house | Thú vị |
| Generic | Không | Cao | Thấp | Mua/dùng sẵn | Đã được giải |
| Supporting | Không | Thấp | Thấp | In-house/thuê ngoài | Hiển nhiên |

### Xác định ranh giới Subdomain

Như bạn đã thấy, việc xác định các subdomain và loại của chúng có thể giúp ích đáng kể khi đưa ra các quyết định thiết kế khác nhau trong lúc xây dựng giải pháp phần mềm. Trong các chương sau, bạn sẽ học thêm nhiều cách khai thác subdomain để tinh gọn quy trình thiết kế phần mềm. Nhưng làm thế nào để thực sự xác định được các subdomain và ranh giới của chúng?

Các subdomain và loại của chúng được định đoạt bởi chiến lược kinh doanh của công ty: các business domain của nó và cách nó tạo khác biệt để cạnh tranh với những công ty khác cùng lĩnh vực. Trong tuyệt đại đa số dự án phần mềm, bằng cách này hay cách khác, các subdomain “đã sẵn ở đó”. Tuy nhiên, điều đó không có nghĩa là việc xác định ranh giới của chúng luôn dễ dàng và đơn giản. Nếu bạn hỏi một CEO danh sách các subdomain của công ty, có lẽ bạn sẽ nhận được cái nhìn ngơ ngác. Họ không biết đến khái niệm này. Do đó, bạn sẽ phải tự phân tích domain để xác định và phân loại các subdomain đang hiện diện.

Điểm khởi đầu tốt là các phòng ban và đơn vị tổ chức khác của công ty. Ví dụ, một cửa hàng bán lẻ trực tuyến có thể gồm các bộ phận kho, chăm sóc khách hàng, lấy hàng, vận chuyển, kiểm soát chất lượng và quản lý kênh, cùng nhiều bộ phận khác. Tuy nhiên, đây là những mảng hoạt động tương đối thô. Lấy phòng chăm sóc khách hàng làm ví dụ. Hợp lý khi giả định đó là một supporting subdomain, hoặc thậm chí là generic subdomain, vì chức năng này thường được thuê ngoài cho bên thứ ba. Nhưng thông tin này có đủ để chúng ta đưa ra quyết định thiết kế phần mềm đúng đắn không?

#### Chưng cất subdomain

Các subdomain ở mức thô là điểm khởi đầu tốt, nhưng cái khó nằm ở chi tiết. Chúng ta phải bảo đảm không bỏ sót thông tin quan trọng ẩn trong những góc khuất phức tạp của chức năng kinh doanh.

Quay lại ví dụ phòng chăm sóc khách hàng. Nếu tìm hiểu cách nó vận hành bên trong, ta sẽ thấy một phòng chăm sóc khách hàng điển hình gồm các thành phần mịn hơn, chẳng hạn hệ thống help desk, quản lý ca và lập lịch, hệ thống điện thoại, v.v. Khi xem như các subdomain riêng lẻ, các hoạt động này có thể thuộc những loại khác nhau: trong khi hệ thống help desk và điện thoại là generic subdomain, quản lý ca là supporting subdomain, và công ty có thể tự phát triển một thuật toán khéo léo để định tuyến sự cố tới những nhân viên từng xử lý thành công các ca tương tự. Thuật toán định tuyến đòi hỏi phân tích các ca đang đến và nhận diện điểm tương đồng trong kinh nghiệm trước đó, cả hai đều không hề tầm thường. Vì thuật toán định tuyến giúp công ty mang lại trải nghiệm khách hàng tốt hơn đối thủ, nó là một core subdomain. Ví dụ này được minh họa trong Hình 1-2.

![Hình 1-2. Phân tích hoạt động bên trong của một subdomain tưởng là generic để tìm ra core subdomain mịn hơn, supporting subdomain và hai generic subdomain](images/01-analyzing-business-domains/fig-02.png)

*Hình 1-2. Phân tích hoạt động bên trong của một subdomain tưởng là generic để tìm ra core subdomain mịn hơn, supporting subdomain và hai generic subdomain*

Mặt khác, chúng ta không thể đào sâu vô tận, tìm kiếm insight ở những mức chi tiết ngày càng thấp hơn. Khi nào thì nên dừng?

#### Subdomain như những use case gắn kết

Từ góc nhìn kỹ thuật, subdomain giống như các tập use case liên quan lẫn nhau và gắn kết (coherent). Những tập use case như vậy thường liên quan đến cùng một actor, cùng các business entity, và tất cả đều thao tác trên một tập dữ liệu có liên hệ chặt chẽ.

Xét sơ đồ use case cho một cổng thanh toán thẻ tín dụng trong Hình 1-3. Các use case được gắn chặt bởi dữ liệu chúng làm việc và các actor tham gia. Vì vậy, toàn bộ các use case này hợp thành subdomain thanh toán thẻ tín dụng.

Chúng ta có thể dùng định nghĩa “subdomain là một tập use case gắn kết” làm nguyên tắc dẫn đường để biết khi nào nên ngừng tìm các subdomain mịn hơn. Đây là những ranh giới chính xác nhất của subdomain.

![Hình 1-3. Sơ đồ use case của subdomain thanh toán thẻ tín dụng](images/01-analyzing-business-domains/fig-03.png)

*Hình 1-3. Sơ đồ use case của subdomain thanh toán thẻ tín dụng*

Có phải lúc nào bạn cũng nên cố xác định ranh giới subdomain sắc nét đến mức ấy? Với core subdomain thì chắc chắn là cần. Core subdomain là quan trọng nhất, biến động nhất và phức tạp nhất. Điều thiết yếu là chưng cất chúng hết mức có thể, vì như vậy ta sẽ tách ra được mọi chức năng generic và supporting, và dồn công sức vào một phần chức năng tập trung hơn nhiều.

Việc chưng cất có thể được nới lỏng phần nào với supporting và generic subdomain. Nếu đào sâu thêm không lộ ra insight mới nào giúp bạn đưa ra quyết định thiết kế phần mềm, đó có thể là chỗ tốt để dừng. Điều này xảy ra, chẳng hạn, khi tất cả các subdomain mịn hơn đều cùng loại với subdomain ban đầu.

Xét ví dụ trong Hình 1-4. Chưng cất thêm subdomain hệ thống help desk thì ít hữu ích hơn, vì nó không tiết lộ thông tin chiến lược nào, và một công cụ làm sẵn ở mức thô sẽ được dùng làm giải pháp.

![Hình 1-4. Chưng cất subdomain hệ thống help desk, làm lộ ra các thành phần generic bên trong](images/01-analyzing-business-domains/fig-04.png)

*Hình 1-4. Chưng cất subdomain hệ thống help desk, làm lộ ra các thành phần generic bên trong*

Một câu hỏi quan trọng khác cần cân nhắc khi xác định subdomain là liệu chúng ta có cần tất cả chúng không.

#### Tập trung vào những điều thiết yếu

Subdomain là công cụ giúp việc đưa ra quyết định thiết kế phần mềm nhẹ nhàng hơn. Mọi tổ chức đều có khả năng có khá nhiều chức năng kinh doanh tạo ra lợi thế cạnh tranh nhưng chẳng liên quan gì đến phần mềm. Nhà chế tác trang sức mà ta bàn ở phần trước của chương này chỉ là một ví dụ.

Khi tìm subdomain, điều quan trọng là xác định các chức năng kinh doanh không liên quan đến phần mềm, ghi nhận đúng như vậy, và tập trung vào những khía cạnh của doanh nghiệp có liên quan đến hệ thống phần mềm bạn đang làm.

## Ví dụ phân tích Domain

Hãy xem chúng ta có thể áp dụng khái niệm subdomain vào thực tế ra sao và dùng nó để đưa ra một số quyết định thiết kế chiến lược. Tôi sẽ mô tả hai công ty hư cấu: Gigmaster và BusVNext. Như một bài tập, trong lúc đọc, hãy phân tích business domain của các công ty. Cố gắng xác định ba loại subdomain cho mỗi công ty. Nhớ rằng, giống như ngoài đời thực, một số yêu cầu nghiệp vụ là ngầm định.

Lưu ý: dĩ nhiên, chúng ta không thể xác định hết mọi subdomain trong mỗi business domain khi chỉ đọc một mô tả ngắn như vậy. Dù vậy, thế là đủ để rèn cho bạn cách nhận diện và phân loại các subdomain có mặt.

### Gigmaster

Gigmaster là công ty bán và phân phối vé. Ứng dụng di động của họ phân tích thư viện nhạc, tài khoản dịch vụ streaming và hồ sơ mạng xã hội của người dùng để tìm những buổi diễn gần đó mà người dùng có thể muốn tham dự.

Người dùng của Gigmaster rất coi trọng quyền riêng tư. Do đó, toàn bộ thông tin cá nhân của người dùng được mã hóa. Hơn nữa, để bảo đảm những sở thích “khó nói” của người dùng không bị lộ trong bất kỳ hoàn cảnh nào, thuật toán gợi ý của công ty chỉ làm việc trên dữ liệu đã ẩn danh.

Để cải thiện gợi ý của ứng dụng, một module mới đã được triển khai. Nó cho phép người dùng ghi lại những buổi diễn họ từng tham dự, kể cả khi vé không được mua qua Gigmaster.

#### Business domain và các subdomain

Business domain của Gigmaster là bán vé. Đó là dịch vụ công ty cung cấp cho khách hàng.

**Core subdomain**

Lợi thế cạnh tranh chính của Gigmaster là engine gợi ý. Công ty cũng coi trọng quyền riêng tư của người dùng và chỉ làm việc trên dữ liệu đã ẩn danh. Cuối cùng, dù không được nói rõ, ta có thể suy ra rằng trải nghiệm người dùng trên ứng dụng di động cũng rất then chốt. Như vậy, các core subdomain của Gigmaster là:

- Engine gợi ý
- Ẩn danh hóa dữ liệu
- Ứng dụng di động

**Generic subdomain**

Chúng ta có thể xác định và suy ra các generic subdomain sau:

- Mã hóa (encryption), để mã hóa toàn bộ dữ liệu
- Kế toán, vì công ty hoạt động trong ngành bán hàng
- Clearing (bù trừ thanh toán), để thu tiền từ khách hàng
- Xác thực và phân quyền, để nhận diện người dùng

**Supporting subdomain**

Cuối cùng, dưới đây là các supporting subdomain. Ở đây business logic đơn giản và giống các quy trình ETL hoặc giao diện CRUD:

- Tích hợp với các dịch vụ streaming nhạc
- Tích hợp với các mạng xã hội
- Module các buổi diễn đã tham dự

#### Quyết định thiết kế

Biết các subdomain đang hiện diện và những khác biệt giữa các loại của chúng, chúng ta đã có thể đưa ra vài quyết định thiết kế chiến lược:

- Engine gợi ý, ẩn danh hóa dữ liệu và ứng dụng di động phải được triển khai in-house bằng các công cụ và kỹ thuật kỹ nghệ tiên tiến nhất. Những module này sẽ thay đổi thường xuyên nhất.
- Nên dùng các giải pháp làm sẵn hoặc open source cho mã hóa dữ liệu, kế toán, clearing và xác thực.
- Việc tích hợp với dịch vụ streaming và mạng xã hội, cũng như module các buổi diễn đã tham dự, có thể thuê ngoài.

### BusVNext

BusVNext là công ty vận tải công cộng. Họ muốn mang đến cho khách hàng những chuyến xe buýt thoải mái, tiện như bắt taxi. Công ty quản lý các đội xe buýt ở những thành phố lớn.

Khách hàng của BusVNext có thể đặt chuyến qua ứng dụng di động. Đến giờ khởi hành đã hẹn, lộ trình của một xe buýt ở gần sẽ được điều chỉnh ngay tức thì để đón khách đúng giờ khởi hành chỉ định.

Thách thức lớn nhất của công ty là hiện thực thuật toán định tuyến. Yêu cầu của nó là một biến thể của [“bài toán người du lịch” (travelling salesman problem)](https://oreil.ly/LLHij). Logic định tuyến được liên tục điều chỉnh và tối ưu. Ví dụ, số liệu thống kê cho thấy lý do hàng đầu khiến chuyến bị hủy là thời gian chờ xe buýt đến quá lâu. Vì vậy, công ty điều chỉnh thuật toán định tuyến để ưu tiên đón khách nhanh, kể cả khi việc trả khách bị trễ. Để tối ưu định tuyến hơn nữa, BusVNext tích hợp với các nhà cung cấp bên thứ ba về tình trạng giao thông và cảnh báo thời gian thực.

Thỉnh thoảng, BusVNext tung ra các khuyến mãi đặc biệt, vừa để thu hút khách hàng mới, vừa để cân bằng nhu cầu đi xe giữa giờ cao điểm và thấp điểm.

#### Business domain và các subdomain

BusVNext cung cấp cho khách hàng những chuyến xe buýt được tối ưu. Business domain là vận tải công cộng.

**Core subdomain**

Lợi thế cạnh tranh chính của BusVNext là thuật toán định tuyến, thuật toán tìm cách giải một bài toán phức tạp (“người du lịch”) đồng thời ưu tiên các mục tiêu kinh doanh khác nhau: chẳng hạn, giảm thời gian đón khách, dù điều đó làm tăng tổng thời gian chuyến đi.

Chúng ta cũng thấy rằng dữ liệu chuyến đi được liên tục phân tích để tìm insight mới về hành vi khách hàng. Những insight này cho phép công ty tăng lợi nhuận bằng cách tối ưu thuật toán định tuyến. Cuối cùng, các ứng dụng của BusVNext dành cho khách hàng và tài xế phải dễ dùng và có giao diện tiện lợi.

Quản lý một đội xe không phải chuyện đơn giản. Xe buýt có thể gặp sự cố kỹ thuật hoặc cần bảo dưỡng. Bỏ qua những điều này có thể dẫn đến tổn thất tài chính và giảm chất lượng dịch vụ.

Do đó, các core subdomain của BusVNext là:

- Định tuyến
- Phân tích
- Trải nghiệm người dùng trên ứng dụng di động
- Quản lý đội xe

**Generic subdomain**

Thuật toán định tuyến cũng sử dụng dữ liệu giao thông và cảnh báo do công ty bên thứ ba cung cấp, đây là một generic subdomain. Ngoài ra, BusVNext nhận thanh toán từ khách hàng, nên phải hiện thực các chức năng kế toán và clearing. Các generic subdomain của BusVNext là:

- Tình trạng giao thông
- Kế toán
- Billing (lập hóa đơn, thu phí)
- Phân quyền (authorization)

**Supporting subdomain**

Module quản lý khuyến mãi và giảm giá hỗ trợ hoạt động cốt lõi của công ty. Dù vậy, tự nó không phải core subdomain. Giao diện quản lý của nó giống một giao diện CRUD đơn giản để quản lý các mã coupon đang hoạt động. Do đó, đây là một supporting subdomain điển hình.

#### Quyết định thiết kế

Biết các subdomain đang hiện diện và những khác biệt giữa các loại của chúng, chúng ta đã có thể đưa ra một số quyết định thiết kế chiến lược:

- Thuật toán định tuyến, phân tích dữ liệu, quản lý đội xe và tính dễ dùng của ứng dụng phải được triển khai in-house bằng các công cụ và pattern kỹ thuật công phu nhất.
- Việc triển khai module quản lý khuyến mãi có thể thuê ngoài.
- Việc xác định tình trạng giao thông, phân quyền người dùng, quản lý hồ sơ và giao dịch tài chính có thể giao cho các nhà cung cấp dịch vụ bên ngoài.

## Domain Expert là ai?

Giờ khi đã hiểu rõ về business domain và subdomain, hãy xem một thuật ngữ DDD khác mà chúng ta sẽ thường dùng trong các chương sau: *domain expert* (chuyên gia domain). Domain expert là những chuyên gia am hiểu chuyên môn, nắm mọi ngóc ngách của hoạt động kinh doanh mà chúng ta sẽ mô hình hóa và hiện thực bằng code. Nói cách khác, domain expert là những người có thẩm quyền về tri thức trong business domain của phần mềm.

Domain expert không phải là các chuyên viên phân tích thu thập yêu cầu, cũng không phải các kỹ sư thiết kế hệ thống. Domain expert đại diện cho phía kinh doanh. Họ là những người đầu tiên nhận ra vấn đề kinh doanh và là nơi phát sinh mọi tri thức nghiệp vụ. Các chuyên viên phân tích hệ thống và kỹ sư chuyển mô hình tư duy (mental model) của họ về business domain thành yêu cầu phần mềm và mã nguồn.

Theo kinh nghiệm chung, domain expert hoặc là những người đưa ra yêu cầu, hoặc là người dùng cuối của phần mềm. Phần mềm được kỳ vọng giải quyết các vấn đề của họ.

Chuyên môn của domain expert có thể có phạm vi khác nhau. Một số chuyên gia hiểu chi tiết cách toàn bộ business domain vận hành, trong khi số khác chuyên sâu vào những subdomain cụ thể. Ví dụ, trong một công ty quảng cáo trực tuyến, domain expert sẽ là quản lý chiến dịch, người mua truyền thông (media buyer), chuyên viên phân tích và các stakeholder kinh doanh khác.

## Kết luận

Trong chương này, chúng ta đã tìm hiểu các công cụ của domain-driven design để hiểu hoạt động kinh doanh của một công ty. Như bạn đã thấy, mọi thứ bắt đầu từ business domain: lĩnh vực mà doanh nghiệp hoạt động và dịch vụ mà nó cung cấp cho khách hàng.

Bạn cũng đã học về các khối xây dựng khác nhau cần thiết để thành công trong một business domain và tạo khác biệt cho công ty so với đối thủ:

- **Core subdomain**: Những vấn đề thú vị. Đây là các hoạt động mà công ty thực hiện khác với đối thủ và từ đó có được lợi thế cạnh tranh.
- **Generic subdomain**: Những vấn đề đã được giải. Đây là những việc mọi công ty đều làm theo cùng một cách. Ở đây không có chỗ hay nhu cầu cho đổi mới; thay vì tự triển khai, dùng các giải pháp sẵn có sẽ tiết kiệm chi phí hơn.
- **Supporting subdomain**: Những vấn đề có lời giải hiển nhiên. Đây là các hoạt động mà công ty nhiều khả năng phải tự triển khai, nhưng không mang lại lợi thế cạnh tranh nào.

Cuối cùng, bạn đã học rằng domain expert là các chuyên gia chuyên môn của doanh nghiệp. Họ có hiểu biết sâu về business domain của công ty hoặc một hay nhiều subdomain trong đó, và đóng vai trò then chốt cho thành công của dự án.

## Bài tập

1. Subdomain nào không mang lại lợi thế cạnh tranh? Chọn tất cả đáp án đúng.
  - a. Core
  - b. Generic
  - c. Supporting
  - d. B và C
  - e. A và C
2. Với subdomain nào mọi đối thủ có thể dùng cùng một giải pháp?
  - a. Core
  - b. Generic
  - c. Supporting
3. Subdomain nào được dự kiến thay đổi thường xuyên nhất?
  - a. Core
  - b. Generic
  - c. Supporting
  - d. Không có khác biệt về tính biến động giữa các loại subdomain.
4. Ai là domain expert của doanh nghiệp?
  - a. Lập trình viên chuyên về một công nghệ nào đó.
  - b. Người quản lý kiểm soát nguồn lực dự án.
  - c. Những cá nhân chuyên môn hiểu các business rule và quy trình.
  - d. Kiến trúc sư phần mềm trưởng của dự án.
