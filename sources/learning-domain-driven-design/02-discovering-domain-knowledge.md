# Chương 2. Khám phá Domain Knowledge

*Thứ được đưa lên production là sự hiểu (sai) của lập trình viên, chứ không phải kiến thức của domain expert.*

—Alberto Brandolini

Ở chương trước, chúng ta đã bắt đầu khám phá các business domain. Bạn đã học cách xác định các business domain, tức các lĩnh vực hoạt động của công ty, và phân tích chiến lược cạnh tranh trong đó; nghĩa là ranh giới và loại của các business subdomain.

Chương này tiếp tục chủ đề phân tích business domain nhưng theo một chiều khác: chiều sâu. Nó tập trung vào những gì diễn ra bên trong một subdomain: chức năng và business logic của nó. Bạn sẽ học công cụ của domain-driven design cho việc giao tiếp và chia sẻ tri thức hiệu quả: ubiquitous language (ngôn ngữ chung). Ở đây chúng ta sẽ dùng nó để nắm những ngóc ngách của business domain. Phần sau của sách, chúng ta sẽ dùng nó để mô hình hóa và hiện thực business logic của chúng trong phần mềm.

## Các vấn đề kinh doanh

Các hệ thống phần mềm chúng ta xây dựng là giải pháp cho các vấn đề kinh doanh. Trong ngữ cảnh này, từ *problem* (vấn đề) không giống một bài toán hay câu đố mà bạn giải xong là hết. Trong ngữ cảnh business domain, “vấn đề” mang nghĩa rộng hơn. Một vấn đề kinh doanh có thể là những thách thức liên quan đến tối ưu workflow và quy trình, giảm thiểu lao động thủ công, quản lý tài nguyên, hỗ trợ ra quyết định, quản lý dữ liệu, v.v.

Các vấn đề kinh doanh xuất hiện ở cả cấp business domain lẫn cấp subdomain. Mục tiêu của công ty là cung cấp giải pháp cho các vấn đề của khách hàng. Trở lại ví dụ FedEx ở Chương 1, khách hàng của công ty cần gửi bưu kiện trong khung thời gian hạn hẹp, nên công ty tối ưu quy trình vận chuyển.

Subdomain là các problem domain mịn hơn, có mục tiêu cung cấp giải pháp cho những năng lực kinh doanh cụ thể. Một subdomain quản lý tri thức tối ưu quy trình lưu trữ và truy xuất thông tin. Một subdomain clearing tối ưu quy trình thực hiện giao dịch tài chính. Một subdomain kế toán theo dõi nguồn vốn của công ty.

## Khám phá tri thức

Để thiết kế một giải pháp phần mềm hiệu quả, chúng ta phải nắm được ít nhất kiến thức cơ bản về business domain. Như đã bàn ở Chương 1, tri thức này thuộc về domain expert: công việc của họ là chuyên sâu và thấu hiểu mọi ngóc ngách của business domain. Chúng ta tuyệt đối không nên, và cũng không thể, trở thành domain expert. Dù vậy, điều then chốt là chúng ta phải hiểu domain expert và dùng đúng thuật ngữ kinh doanh mà họ dùng.

Để hiệu quả, phần mềm phải mô phỏng cách domain expert suy nghĩ về vấn đề, tức mental model của họ. Không hiểu vấn đề kinh doanh và lý do đằng sau các yêu cầu, giải pháp của chúng ta sẽ chỉ giới hạn ở việc “dịch” yêu cầu nghiệp vụ thành mã nguồn. Sẽ ra sao nếu yêu cầu bỏ sót một edge case then chốt? Hoặc không mô tả được một khái niệm kinh doanh, khiến ta không thể hiện thực một mô hình đáp ứng các yêu cầu trong tương lai? [1]

Như Alberto Brandolini nói, phát triển phần mềm là một quá trình học hỏi; code chạy được chỉ là sản phẩm phụ. Thành công của một dự án phần mềm phụ thuộc vào hiệu quả chia sẻ tri thức giữa domain expert và kỹ sư phần mềm. Chúng ta phải hiểu vấn đề mới giải được nó.

Chia sẻ tri thức hiệu quả giữa domain expert và kỹ sư phần mềm đòi hỏi giao tiếp hiệu quả. Hãy xem những trở ngại thường gặp đối với giao tiếp hiệu quả trong các dự án phần mềm.

## Giao tiếp

Có thể nói chắc rằng hầu hết mọi dự án phần mềm đều cần sự hợp tác của các stakeholder ở nhiều vai trò: domain expert, product owner, kỹ sư, UI và UX designer, quản lý dự án, tester, chuyên viên phân tích và những người khác. Cũng như mọi nỗ lực hợp tác, kết quả phụ thuộc vào việc các bên đó làm việc với nhau tốt đến đâu. Ví dụ, tất cả stakeholder có đồng ý với nhau về vấn đề đang được giải không? Còn giải pháp họ đang xây dựng thì sao: họ có những giả định mâu thuẫn nào về các yêu cầu chức năng và phi chức năng của nó không? Sự đồng thuận và nhất quán về mọi vấn đề liên quan đến dự án là điều thiết yếu cho thành công của dự án.

Nghiên cứu về nguyên nhân dự án phần mềm thất bại đã cho thấy giao tiếp hiệu quả [2] là điều thiết yếu cho chia sẻ tri thức và thành công của dự án. Thế nhưng, dù quan trọng, giao tiếp hiệu quả hiếm khi xuất hiện trong các dự án phần mềm. Thường thì người làm kinh doanh và kỹ sư không tương tác trực tiếp với nhau. Thay vào đó, domain knowledge được đẩy xuống từ domain expert đến kỹ sư. Nó được truyền qua những người đóng vai trung gian, hay “phiên dịch viên”: chuyên viên phân tích hệ thống/nghiệp vụ, product owner và quản lý dự án. Luồng chia sẻ tri thức phổ biến này được minh họa trong Hình 2-1.

![Hình 2-1. Luồng chia sẻ tri thức trong một dự án phần mềm](images/02-discovering-domain-knowledge/fig-01.png)

*Hình 2-1. Luồng chia sẻ tri thức trong một dự án phần mềm*

Trong vòng đời phát triển phần mềm truyền thống, domain knowledge được “dịch” sang một dạng thân thiện với kỹ sư gọi là *analysis model* (mô hình phân tích), vốn là bản mô tả các yêu cầu của hệ thống chứ không phải sự thấu hiểu business domain đằng sau nó. Dù ý định có thể tốt, kiểu trung gian này gây hại cho việc chia sẻ tri thức. Trong bất kỳ bản dịch nào cũng có thông tin bị mất; ở đây, domain knowledge thiết yếu để giải các vấn đề kinh doanh bị thất lạc trên đường đến kỹ sư phần mềm. Đây không phải lần dịch duy nhất như vậy trong một dự án phần mềm điển hình. Analysis model được dịch thành mô hình thiết kế phần mềm (tài liệu thiết kế phần mềm, rồi lại được dịch thành mô hình triển khai hoặc chính mã nguồn). Như thường xảy ra, tài liệu nhanh chóng lỗi thời. Mã nguồn được dùng để truyền đạt tri thức về business domain cho các kỹ sư sẽ bảo trì dự án sau này. Hình 2-2 minh họa các lần dịch cần thiết để domain knowledge được hiện thực thành code.

![Hình 2-2. Các phép biến đổi mô hình](images/02-discovering-domain-knowledge/fig-02.png)

*Hình 2-2. Các phép biến đổi mô hình*

Quy trình phát triển phần mềm như vậy giống trò chơi trẻ con “truyền tin” [3]: thông điệp, tức domain knowledge, thường bị méo mó. Thông tin đó khiến kỹ sư phần mềm hiện thực sai giải pháp, hoặc đúng giải pháp nhưng cho sai vấn đề. Trong cả hai trường hợp, kết cục như nhau: một dự án phần mềm thất bại.

Domain-driven design đề xuất một cách tốt hơn để đưa tri thức từ domain expert đến kỹ sư phần mềm: dùng một ubiquitous language.

## Ubiquitous Language là gì?

Dùng ubiquitous language là thực hành nền tảng của domain-driven design. Ý tưởng đơn giản và dễ hiểu: nếu các bên cần giao tiếp hiệu quả, thay vì dựa vào các bản dịch, họ phải nói cùng một ngôn ngữ.

Mặc dù ý niệm này gần như là lẽ thường, như Voltaire đã nói, “lẽ thường không phổ biến đến thế”. Vòng đời phát triển phần mềm truyền thống hàm ý các bước dịch sau:

- Domain knowledge thành analysis model
- Analysis model thành yêu cầu
- Yêu cầu thành thiết kế hệ thống
- Thiết kế hệ thống thành mã nguồn

Thay vì liên tục dịch domain knowledge, domain-driven design kêu gọi vun đắp một ngôn ngữ duy nhất để mô tả business domain: ubiquitous language.

Mọi stakeholder liên quan đến dự án (kỹ sư phần mềm, product owner, domain expert, UI/UX designer) nên dùng ubiquitous language khi mô tả business domain. Quan trọng nhất, domain expert phải thoải mái khi dùng ubiquitous language để lập luận về business domain; ngôn ngữ này sẽ đại diện cho cả business domain lẫn mental model của domain expert.

Chỉ thông qua việc liên tục dùng ubiquitous language và các thuật ngữ của nó thì mới có thể vun đắp một sự hiểu biết chung giữa tất cả stakeholder của dự án.

## Ngôn ngữ của nghiệp vụ

Điều then chốt cần nhấn mạnh là ubiquitous language là ngôn ngữ của nghiệp vụ. Vì vậy, nó chỉ nên gồm các thuật ngữ liên quan đến business domain. Không dùng biệt ngữ kỹ thuật! Dạy domain expert về singleton và abstract factory không phải mục tiêu của bạn. Ubiquitous language nhằm diễn đạt sự hiểu biết và mental model của domain expert về business domain bằng những thuật ngữ dễ hiểu.

### Các kịch bản

Giả sử chúng ta đang làm một hệ thống quản lý chiến dịch quảng cáo. Xét các phát biểu sau:

- Một chiến dịch quảng cáo có thể hiển thị nhiều tư liệu sáng tạo khác nhau.
- Một chiến dịch chỉ có thể được xuất bản nếu ít nhất một trong các placement của nó đang hoạt động.
- Hoa hồng bán hàng được hạch toán sau khi giao dịch được phê duyệt.

Tất cả các phát biểu này được diễn đạt bằng ngôn ngữ của nghiệp vụ. Nghĩa là chúng phản ánh cách nhìn của domain expert về business domain.

Ngược lại, các phát biểu sau thuần túy kỹ thuật, nên không phù hợp với khái niệm ubiquitous language:

- Iframe quảng cáo hiển thị một file HTML.
- Một chiến dịch chỉ có thể được xuất bản nếu nó có ít nhất một bản ghi liên kết trong bảng active-placements.
- Hoa hồng bán hàng dựa trên các bản ghi tương ứng từ bảng transactions và bảng approved-sales.

Những phát biểu sau này thuần kỹ thuật và sẽ khó hiểu với domain expert. Giả sử kỹ sư chỉ quen với cách nhìn kỹ thuật, hướng giải pháp này về business domain. Khi đó, họ sẽ không thể hiểu trọn vẹn business logic hay lý do nó vận hành như vậy, điều này hạn chế khả năng mô hình hóa và hiện thực một giải pháp hiệu quả.

### Tính nhất quán

Ubiquitous language phải chính xác và nhất quán. Nó nên loại bỏ nhu cầu giả định và làm cho logic của business domain trở nên tường minh.

Vì sự mơ hồ cản trở giao tiếp, mỗi thuật ngữ của ubiquitous language nên có một và chỉ một nghĩa. Hãy xem vài ví dụ về thuật ngữ không rõ ràng và cách cải thiện.

#### Thuật ngữ mơ hồ

Giả sử trong một business domain nào đó, thuật ngữ *policy* có nhiều nghĩa: nó có thể là một quy tắc pháp quy hoặc một hợp đồng bảo hiểm. Trong tương tác giữa người với người, nghĩa chính xác có thể được suy ra từ ngữ cảnh. Phần mềm thì không xử lý tốt sự mơ hồ, và việc mô hình hóa entity “policy” trong code có thể cồng kềnh và khó khăn.

Ubiquitous language đòi hỏi mỗi thuật ngữ chỉ có một nghĩa, nên “policy” nên được mô hình hóa tường minh bằng hai thuật ngữ *regulatory rule* và *insurance contract*.

#### Thuật ngữ đồng nghĩa

Trong ubiquitous language, không thể dùng hai thuật ngữ thay thế cho nhau. Ví dụ, nhiều hệ thống dùng thuật ngữ *user*. Tuy nhiên, xem xét kỹ cách nói của domain expert có thể thấy *user* và các thuật ngữ khác đang được dùng lẫn lộn: chẳng hạn *user*, *visitor*, *administrator*, *account*, v.v.

Thuật ngữ đồng nghĩa thoạt nhìn có vẻ vô hại. Tuy nhiên, trong đa số trường hợp, chúng biểu thị những khái niệm khác nhau. Trong ví dụ này, cả *visitor* và *account* về mặt kỹ thuật đều chỉ người dùng của hệ thống; nhưng trong hầu hết hệ thống, người dùng chưa đăng ký và đã đăng ký đại diện cho những vai trò khác nhau và có hành vi khác nhau. Ví dụ, dữ liệu “visitors” chủ yếu dùng cho mục đích phân tích, trong khi “accounts” mới thực sự dùng hệ thống và các chức năng của nó.

Nên dùng mỗi thuật ngữ một cách tường minh trong ngữ cảnh riêng của nó. Hiểu được khác biệt giữa các thuật ngữ đang dùng giúp xây dựng những mô hình và bản triển khai đơn giản hơn, rõ ràng hơn cho các entity của business domain.

## Mô hình của Business Domain

Giờ hãy nhìn ubiquitous language từ một góc khác: mô hình hóa.

### Mô hình là gì?

*Mô hình là một biểu diễn đơn giản hóa của một sự vật hoặc hiện tượng, cố ý nhấn mạnh một số khía cạnh và bỏ qua những khía cạnh khác. Đó là sự trừu tượng hóa với một mục đích sử dụng cụ thể trong đầu.*

—Rebecca Wirfs-Brock

Mô hình không phải bản sao của thế giới thực mà là một cấu trúc do con người tạo ra để giúp ta hiểu các hệ thống trong thế giới thực.

Một ví dụ kinh điển về mô hình là bản đồ. Bản đồ nào cũng là mô hình, kể cả bản đồ dẫn đường, bản đồ địa hình, bản đồ thế giới, bản đồ tàu điện ngầm và các loại khác, như trong Hình 2-3.

![Hình 2-3. Các loại bản đồ khác nhau thể hiện các mô hình khác nhau của Trái Đất: đường bộ, múi giờ, hàng hải, địa hình, hàng không và tuyến tàu điện ngầm.](images/02-discovering-domain-knowledge/fig-03.png)

*Hình 2-3. Các loại bản đồ khác nhau thể hiện các mô hình khác nhau của Trái Đất: đường bộ, múi giờ, hàng hải, địa hình, hàng không và tuyến tàu điện ngầm.*

Không bản đồ nào trong số này thể hiện mọi chi tiết của hành tinh chúng ta. Thay vào đó, mỗi bản đồ chỉ chứa vừa đủ dữ liệu để phục vụ mục đích riêng: vấn đề mà nó được tạo ra để giải quyết.

### Mô hình hóa hiệu quả

Mọi mô hình đều có mục đích, và một mô hình hiệu quả chỉ chứa những chi tiết cần thiết để hoàn thành mục đích đó. Ví dụ, bạn sẽ không thấy các ga tàu điện ngầm trên bản đồ thế giới. Mặt khác, bạn không thể dùng bản đồ tàu điện ngầm để ước lượng khoảng cách. Mỗi bản đồ chỉ chứa đúng thông tin mà nó phải cung cấp.

Điểm này đáng được nhắc lại: một mô hình hữu ích không phải bản sao của thế giới thực. Thay vào đó, mô hình được tạo ra để giải quyết một vấn đề, và nó nên cung cấp vừa đủ thông tin cho mục đích đó. Hay như nhà thống kê George Box nói, “Mọi mô hình đều sai, nhưng một số thì hữu ích.”

Về bản chất, mô hình là một sự trừu tượng hóa. Khái niệm trừu tượng hóa cho phép ta xử lý độ phức tạp bằng cách lược bỏ những chi tiết không cần thiết và chỉ giữ lại những gì cần để giải vấn đề đang xét. Mặt khác, một sự trừu tượng hóa kém hiệu quả loại bỏ thông tin cần thiết hoặc tạo nhiễu do giữ lại những gì không cần. Như Edsger W. Dijkstra đã nhận xét trong bài viết “The Humble Programmer” [4], mục đích của trừu tượng hóa không phải là mơ hồ, mà là tạo ra một tầng ngữ nghĩa mới, trong đó người ta có thể *chính xác tuyệt đối*.

### Mô hình hóa Business Domain

Khi vun đắp một ubiquitous language, thực chất chúng ta đang xây dựng một mô hình của business domain. Mô hình phải nắm bắt được mental model của domain expert, tức quá trình tư duy của họ về cách nghiệp vụ vận hành để thực hiện chức năng của nó. Mô hình phải phản ánh các business entity liên quan và hành vi của chúng, các quan hệ nhân quả và các invariant.

Ubiquitous language chúng ta dùng không nhất thiết phải bao quát mọi chi tiết khả dĩ của domain. Làm vậy chẳng khác nào biến mọi stakeholder thành domain expert. Thay vào đó, mô hình chỉ cần gồm vừa đủ khía cạnh của business domain để có thể hiện thực hệ thống cần thiết; nghĩa là để giải quyết đúng vấn đề mà phần mềm được tạo ra để giải. Trong các chương sau, bạn sẽ thấy ubiquitous language có thể dẫn dắt các quyết định thiết kế và triển khai ở mức thấp ra sao.

Giao tiếp hiệu quả giữa đội kỹ sư và domain expert là tối quan trọng. Tầm quan trọng của việc giao tiếp này tăng theo độ phức tạp của business domain. Business domain càng phức tạp thì càng khó mô hình hóa và hiện thực business logic của nó thành code. Chỉ một chút hiểu sai về một business domain phức tạp, hoặc về các nguyên lý nền tảng của nó, cũng sẽ vô tình dẫn đến một bản triển khai dễ mắc lỗi nghiêm trọng. Cách đáng tin duy nhất để kiểm chứng sự hiểu biết về business domain là trò chuyện với domain expert, và làm điều đó bằng ngôn ngữ họ hiểu: ngôn ngữ của nghiệp vụ.

### Nỗ lực liên tục

Việc hình thành một ubiquitous language đòi hỏi tương tác với những người nắm giữ nó một cách tự nhiên, tức domain expert. Chỉ tương tác với domain expert thật sự mới phát hiện được những chỗ không chính xác, giả định sai, hoặc một sự hiểu biết sai lệch nói chung về business domain.

Mọi stakeholder nên dùng ubiquitous language một cách nhất quán trong mọi trao đổi liên quan đến dự án để lan tỏa tri thức và vun đắp sự hiểu biết chung về business domain. Ngôn ngữ này nên được củng cố liên tục xuyên suốt dự án: yêu cầu, test, tài liệu và cả mã nguồn đều nên dùng ngôn ngữ này.

Quan trọng nhất, vun đắp một ubiquitous language là quá trình liên tục. Nó nên được kiểm chứng và phát triển không ngừng. Theo thời gian, việc dùng ngôn ngữ hằng ngày sẽ làm lộ ra những insight sâu hơn về business domain. Khi những đột phá như vậy xảy ra, ubiquitous language phải tiến hóa để theo kịp domain knowledge mới thu được.

### Công cụ

Có những công cụ và công nghệ giúp việc nắm bắt và quản lý ubiquitous language nhẹ nhàng hơn.

Ví dụ, có thể dùng wiki làm *glossary* (bảng thuật ngữ) để ghi lại và lập tài liệu cho ubiquitous language. Một glossary như vậy giúp việc onboarding thành viên mới dễ dàng hơn, vì đó là nơi để tìm thông tin về thuật ngữ của business domain.

Điều quan trọng là biến việc duy trì glossary thành nỗ lực chung. Khi ubiquitous language thay đổi, mọi thành viên trong đội nên được khuyến khích chủ động cập nhật glossary. Điều này trái với cách tiếp cận tập trung, trong đó chỉ trưởng nhóm hoặc kiến trúc sư phụ trách glossary.

Dù việc duy trì glossary thuật ngữ dự án có lợi thế hiển nhiên, nó có một hạn chế cố hữu. Glossary phát huy tốt nhất với “danh từ”: tên entity, quy trình, vai trò, v.v. Danh từ quan trọng, nhưng nắm bắt hành vi mới là then chốt. Hành vi không chỉ là danh sách động từ gắn với danh từ, mà là business logic thực sự, với các quy tắc, giả định và invariant của nó. Những khái niệm như vậy khó ghi lại trong glossary hơn nhiều. Do đó, glossary nên được dùng cùng với những công cụ khác phù hợp hơn để nắm bắt hành vi; ví dụ use case hoặc *Gherkin test*.

Các automated test viết bằng [ngôn ngữ Gherkin](https://oreil.ly/WJw3C) không chỉ là công cụ tuyệt vời để nắm bắt ubiquitous language mà còn là một công cụ bổ sung để thu hẹp khoảng cách giữa domain expert và kỹ sư phần mềm. Domain expert có thể đọc các test và kiểm chứng hành vi kỳ vọng của hệ thống [5]. Ví dụ, hãy xem test sau viết bằng ngôn ngữ Gherkin:

```text
Scenario: Notify the agent about a new support case
    Given Vincent Jules submits a new support case saying:
        """
        I need help configuring AWS Infinidash
        """
    When the ticket is assigned to Mr. Wolf
    Then the agent receives a notification about the new ticket
```

Quản lý một test suite dựa trên Gherkin đôi khi có thể khó khăn, nhất là ở giai đoạn đầu dự án. Tuy nhiên, với các business domain phức tạp thì chắc chắn đáng công.

Cuối cùng, thậm chí còn có các công cụ static code analysis có thể kiểm tra việc sử dụng thuật ngữ của ubiquitous language. Một ví dụ đáng chú ý là NDepend.

Tuy hữu ích, các công cụ này chỉ đóng vai trò thứ yếu so với việc thực sự dùng ubiquitous language trong tương tác hằng ngày. Hãy dùng công cụ để hỗ trợ quản lý ubiquitous language, nhưng đừng kỳ vọng tài liệu thay thế được việc sử dụng thực tế. Như [Agile Manifesto nói](https://agilemanifesto.org/), “Cá nhân và sự tương tác hơn là quy trình và công cụ.”

### Thách thức

Về lý thuyết, vun đắp một ubiquitous language nghe có vẻ là một quá trình đơn giản, trực tiếp. Trên thực tế thì không. Cách đáng tin duy nhất để thu thập domain knowledge là trò chuyện với domain expert. Khá thường xuyên, tri thức quan trọng nhất lại là tri thức ngầm (tacit). Nó không được ghi chép hay hệ thống hóa mà chỉ nằm trong đầu domain expert. Cách duy nhất để tiếp cận là đặt câu hỏi.

Khi có thêm kinh nghiệm với thực hành này, bạn sẽ nhận thấy rằng thường thì quá trình này không chỉ là khám phá tri thức đã sẵn có, mà là cùng domain expert đồng sáng tạo ra mô hình. Trong chính sự hiểu biết của domain expert về business domain có thể có những điểm mơ hồ và thậm chí khoảng trống; ví dụ, chỉ định nghĩa các kịch bản “happy path” mà không xét đến edge case thách thức các giả định đã được chấp nhận. Hơn nữa, bạn có thể gặp những khái niệm của business domain không có định nghĩa tường minh. Đặt câu hỏi về bản chất của business domain thường làm cho các mâu thuẫn ngầm và khoảng trống ấy lộ rõ. Điều này đặc biệt phổ biến với core subdomain. Trong trường hợp đó, quá trình học hỏi là hai chiều: bạn đang giúp domain expert hiểu lĩnh vực của chính họ tốt hơn.

Khi đưa các thực hành domain-driven design vào một dự án brownfield, bạn sẽ thấy đã có sẵn một ngôn ngữ hình thành để mô tả business domain, và các stakeholder đang dùng nó. Tuy nhiên, vì các nguyên tắc DDD không dẫn dắt ngôn ngữ đó, nó không nhất thiết phản ánh business domain một cách hiệu quả. Ví dụ, nó có thể dùng thuật ngữ kỹ thuật, chẳng hạn tên bảng database. Thay đổi một ngôn ngữ đã được dùng trong tổ chức không hề dễ. Công cụ thiết yếu trong tình huống này là sự kiên nhẫn. Bạn cần bảo đảm ngôn ngữ đúng được dùng ở những nơi dễ kiểm soát: trong tài liệu và mã nguồn.

Cuối cùng, câu hỏi về ubiquitous language mà tôi thường được hỏi tại các hội nghị là: nếu công ty không ở một nước nói tiếng Anh thì nên dùng ngôn ngữ nào. Lời khuyên của tôi là ít nhất hãy dùng danh từ tiếng Anh để đặt tên các entity của business domain. Điều này giúp việc dùng cùng một thuật ngữ trong code dễ dàng hơn.

## Kết luận

Giao tiếp và chia sẻ tri thức hiệu quả là điều then chốt để một dự án phần mềm thành công. Kỹ sư phần mềm phải hiểu business domain để thiết kế và xây dựng giải pháp phần mềm.

Ubiquitous language của domain-driven design là công cụ hiệu quả để thu hẹp khoảng cách tri thức giữa domain expert và kỹ sư phần mềm. Nó thúc đẩy giao tiếp và chia sẻ tri thức bằng cách vun đắp một ngôn ngữ chung mà mọi stakeholder có thể dùng xuyên suốt dự án: trong trò chuyện, tài liệu, test, sơ đồ, mã nguồn, v.v.

Để bảo đảm giao tiếp hiệu quả, ubiquitous language phải loại bỏ sự mơ hồ và các giả định ngầm. Mọi thuật ngữ của ngôn ngữ phải nhất quán: không có thuật ngữ mơ hồ và không có thuật ngữ đồng nghĩa.

Vun đắp một ubiquitous language là quá trình liên tục. Khi dự án tiến triển, thêm domain knowledge sẽ được khám phá. Điều quan trọng là những insight đó phải được phản ánh trong ubiquitous language.

Các công cụ như glossary trên wiki và Gherkin test có thể giúp đỡ rất nhiều cho việc lập tài liệu và duy trì ubiquitous language. Tuy nhiên, điều kiện tiên quyết chính để một ubiquitous language hiệu quả là việc sử dụng: ngôn ngữ phải được dùng nhất quán trong mọi trao đổi liên quan đến dự án.

## Bài tập

1. Mục đích chính của ubiquitous language là gì?
  - a. Tạo ra một ngôn ngữ lập trình có thể dùng để hiện thực chức năng nghiệp vụ cần thiết.
  - b. Cung cấp một ngôn ngữ chung, được chia sẻ, thu hẹp khoảng cách giữa đội kỹ thuật và đội kinh doanh.
  - c. Ghi lại yêu cầu phần mềm trong một bản đặc tả hình thức.
  - d. Phát triển một mật mã mà chỉ đội phát triển hiểu.
2. Ai nên có khả năng đóng góp vào việc định nghĩa ubiquitous language? Chọn tất cả đáp án đúng.
  - a. Domain expert
  - b. Kỹ sư phần mềm
  - c. Người dùng cuối
  - d. Tất cả stakeholder của dự án
3. Ubiquitous language nên được dùng ở đâu? Chọn tất cả đáp án đúng.
  - a. Trò chuyện trực tiếp
  - b. Tài liệu
  - c. Code
  - d. Tất cả các đáp án trên
4. Phát biểu nào sau đây đúng?
  - a. Ubiquitous language nên phát triển khi sự hiểu biết về domain được cải thiện.
  - b. Ubiquitous language nên tĩnh và không đổi một khi đã được định nghĩa.
  - c. Ubiquitous language nên phản ánh các quyết định thiết kế công nghệ của dự án.
  - d. Ubiquitous language chỉ có thể được đội phát triển sử dụng.
5. Xét một dự án phần mềm bạn đang làm hoặc từng làm:
  - a. Cố gắng nghĩ ra các khái niệm của business domain mà bạn có thể dùng khi trò chuyện với domain expert.
  - b. Cố gắng tìm ví dụ về thuật ngữ không nhất quán: những khái niệm business domain có nghĩa khác nhau, hoặc những khái niệm giống hệt nhau được biểu diễn bằng các thuật ngữ khác nhau.
  - c. Bạn đã từng gặp những sự kém hiệu quả trong phát triển phần mềm do giao tiếp kém chưa?
6. Giả sử bạn đang làm một dự án và nhận thấy các domain expert từ những đơn vị tổ chức khác nhau dùng cùng một thuật ngữ, chẳng hạn policy, để mô tả những khái niệm không liên quan của business domain. Ubiquitous language thu được dựa trên mental model của domain expert nhưng không đáp ứng yêu cầu mỗi thuật ngữ chỉ có một nghĩa. Trước khi sang chương tiếp theo, bạn sẽ giải quyết tình thế nan giải này thế nào?

**Chú thích**

[1] Brandolini, Alberto. (n.d.). [*Introducing EventStorming*](https://www.eventstorming.com/book). Leanpub.

[2] Sudhakar, Goparaju Purna. (2012). “A Model of Critical Success Factors for Software Projects.” *Journal of Enterprise Information Management, 25*(6), 537–558.

[3] Người chơi xếp thành hàng, người đầu nghĩ ra một thông điệp và thì thầm vào tai người thứ hai. Người thứ hai lặp lại thông điệp cho người thứ ba, cứ thế tiếp tục. Người cuối cùng đọc to thông điệp mình nghe được cho cả nhóm. Sau đó người đầu tiên so thông điệp ban đầu với phiên bản cuối. Dù mục tiêu là truyền đi cùng một thông điệp, nó thường bị méo mó và người cuối nhận được một thông điệp khác hẳn bản gốc.

[4] Edsger W. Dijkstra, [“The Humble Programmer”](https://oreil.ly/LXd4W).

[5] Nhưng xin đừng mắc bẫy nghĩ rằng domain expert sẽ viết Gherkin test.
