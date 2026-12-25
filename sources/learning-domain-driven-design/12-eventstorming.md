# Chương 12. EventStorming

Trong chương này, chúng ta tạm gác việc bàn về các pattern và kỹ thuật thiết kế phần mềm. Thay vào đó, ta tập trung vào một quy trình mô hình hóa low-tech có tên *EventStorming*. Quy trình này kết hợp những khía cạnh cốt lõi của domain-driven design mà chúng ta đã đề cập ở các chương trước.

Bạn sẽ học quy trình EventStorming, cách điều phối một workshop EventStorming, và cách tận dụng EventStorming để chia sẻ domain knowledge và xây dựng ubiquitous language một cách hiệu quả.

## EventStorming là gì?

EventStorming là một hoạt động low-tech để một nhóm người cùng brainstorm và mô hình hóa nhanh một business process. Theo một nghĩa nào đó, EventStorming là công cụ chiến thuật để chia sẻ kiến thức về business domain.

Một phiên EventStorming có một *scope (phạm vi)*: business process mà nhóm muốn khám phá. Những người tham gia khám phá quy trình dưới dạng một chuỗi domain event, được biểu diễn bằng giấy note dán, trên một dòng thời gian. Từng bước một, mô hình được bổ sung thêm các khái niệm khác (actor, command, external system và những thứ khác) cho đến khi mọi thành phần của nó kể trọn câu chuyện về cách business process vận hành.

## Ai nên tham gia EventStorming?

> *Chỉ cần nhớ rằng mục tiêu của workshop là học được nhiều nhất trong thời gian ngắn nhất có thể. Chúng ta mời những người chủ chốt đến workshop, và không muốn lãng phí thời gian quý báu của họ.*
>
> —Alberto Brandolini, người tạo ra workshop *EventStorming*

Lý tưởng nhất là một nhóm người đa dạng cùng tham gia workshop. Thực vậy, bất kỳ ai liên quan đến business domain đang xét đều có thể tham gia: kỹ sư, domain expert, product owner, tester, designer UI/UX, nhân viên hỗ trợ, v.v. Càng có nhiều người với nền tảng khác nhau tham gia, càng nhiều kiến thức được khám phá.

Tuy nhiên, hãy chú ý đừng để nhóm quá đông. Mọi người tham gia đều phải có thể đóng góp vào quy trình, nhưng điều này có thể khó với những nhóm hơn 10 người.

## Cần gì để tổ chức EventStorming?

EventStorming được coi là workshop low-tech vì nó được thực hiện bằng bút và giấy, mà thực ra là rất nhiều giấy. Hãy xem bạn cần những gì để điều phối một phiên EventStorming:

- **Không gian mô hình hóa**: Trước hết, bạn cần một không gian mô hình hóa rộng. Cả một bức tường phủ giấy cuộn khổ lớn là không gian mô hình hóa tốt nhất, như trong Hình 12-1. Một bảng trắng lớn cũng đáp ứng được, nhưng nó phải to hết mức có thể, vì bạn sẽ cần toàn bộ không gian mô hình hóa mà mình kiếm được.
- **Giấy note dán**: Tiếp theo, bạn cần rất nhiều giấy note dán với các màu khác nhau. Các note sẽ được dùng để biểu diễn những khái niệm khác nhau của business domain, và mọi người tham gia phải được tự do thêm note, vì vậy hãy đảm bảo đủ màu và đủ cho tất cả mọi người. Các màu theo truyền thống dùng cho EventStorming được mô tả ở phần sau. Nếu được, tốt nhất nên theo các quy ước này để nhất quán với mọi sách và khóa đào tạo EventStorming hiện có.
- **Bút dạ**: Bạn cũng cần bút dạ để viết lên giấy note. Một lần nữa, vật dụng không được là nút thắt cổ chai cho việc chia sẻ kiến thức: phải có đủ bút cho mọi người tham gia.
- **Đồ ăn nhẹ**: Một phiên EventStorming điển hình kéo dài khoảng hai đến bốn giờ, nên hãy mang theo vài món ăn nhẹ lành mạnh để bổ sung năng lượng.
- **Phòng**: Cuối cùng, bạn cần một căn phòng rộng rãi. Đảm bảo không có chiếc bàn khổng lồ ở giữa ngăn người tham gia di chuyển tự do và quan sát không gian mô hình hóa. Ngoài ra, ghế là thứ tối kỵ trong các phiên EventStorming. Bạn muốn mọi người tham gia và chia sẻ kiến thức, chứ không ngồi trong góc và lơ đãng. Do đó, nếu có thể, hãy đưa ghế ra khỏi phòng.[1]

![Hình 12-1. Không gian mô hình hóa cho EventStorming](images/12-eventstorming/fig-01.png)

*Hình 12-1. Không gian mô hình hóa cho EventStorming*

## Quy trình EventStorming

Một workshop EventStorming thường được tiến hành qua 10 bước. Ở mỗi bước, mô hình được làm giàu thêm thông tin và khái niệm.

### Bước 1: Khám phá không cấu trúc

EventStorming bắt đầu bằng việc brainstorm các domain event liên quan đến business domain đang được khám phá. *Domain event* là điều đáng chú ý đã xảy ra trong business. Điều quan trọng là phát biểu domain event ở thì quá khứ (xem Hình 12-2), vì chúng mô tả những việc đã xảy ra.

![Hình 12-2. Khám phá không cấu trúc](images/12-eventstorming/fig-02.png)

*Hình 12-2. Khám phá không cấu trúc*

Trong bước này, mọi người tham gia lấy một nắm giấy note màu cam, viết ra bất kỳ domain event nào nảy ra trong đầu, rồi dán lên bề mặt mô hình hóa.

Ở giai đoạn đầu này, chưa cần lo về thứ tự của các event, hay thậm chí về sự trùng lặp. Bước này hoàn toàn là brainstorm những điều có thể xảy ra trong business domain.

Nhóm nên tiếp tục tạo ra domain event cho đến khi tốc độ thêm event mới chậm lại đáng kể.

### Bước 2: Dòng thời gian

Tiếp theo, những người tham gia rà lại các domain event đã tạo và sắp xếp chúng theo thứ tự xảy ra trong business domain.

Các event nên bắt đầu với “happy path scenario”: luồng mô tả một kịch bản nghiệp vụ thành công.

Khi “happy path” đã xong, có thể thêm các kịch bản thay thế, ví dụ những nhánh gặp lỗi hoặc đưa ra quyết định nghiệp vụ khác. Việc rẽ nhánh luồng có thể thể hiện bằng hai luồng đi ra từ event đứng trước hoặc bằng mũi tên vẽ trên bề mặt mô hình hóa, như trong Hình 12-3.

![Hình 12-3. Các luồng event](images/12-eventstorming/fig-03.png)

*Hình 12-3. Các luồng event*

Bước này cũng là lúc sửa các event sai, loại bỏ trùng lặp, và dĩ nhiên, thêm các event còn thiếu nếu cần.

### Bước 3: Pain point

Khi các event đã được tổ chức trên dòng thời gian, hãy dùng cái nhìn toàn cảnh này để nhận ra những điểm trong quy trình cần chú ý. Đó có thể là nút thắt cổ chai, các bước thủ công cần tự động hóa, tài liệu còn thiếu, hoặc domain knowledge còn thiếu.

Điều quan trọng là làm rõ những chỗ kém hiệu quả này để dễ quay lại chúng khi phiên EventStorming tiếp diễn, hoặc để xử lý sau đó. Các pain point được đánh dấu bằng giấy note hồng xoay chéo (hình thoi), như minh họa trong Hình 12-4.

![Hình 12-4. Một note hồng hình thoi, chỉ vào một khía cạnh của quy trình cần chú ý: thiếu domain knowledge về cách so sánh giá vé máy bay trong quá trình đặt vé](images/12-eventstorming/fig-04.png)

*Hình 12-4. Một note hồng hình thoi, chỉ vào một khía cạnh của quy trình cần chú ý: thiếu domain knowledge về cách so sánh giá vé máy bay trong quá trình đặt vé*

Dĩ nhiên, bước này không phải cơ hội duy nhất để ghi lại pain point. Với vai trò facilitator (người điều phối), hãy lắng nghe nhận xét của người tham gia trong suốt quy trình. Khi có vấn đề hoặc mối lo ngại được nêu ra, hãy ghi nó thành một pain point.

### Bước 4: Pivotal event

Khi đã có dòng thời gian các event kèm theo pain point, hãy tìm những business event quan trọng cho thấy sự thay đổi về context hoặc giai đoạn. Chúng được gọi là *pivotal event* (event bản lề) và được đánh dấu bằng một vạch dọc chia các event trước và sau pivotal event.

Ví dụ, “shopping cart initialized,” “order initialized,” “order shipped,” “order delivered,” và “order returned” thể hiện những thay đổi đáng kể trong quá trình đặt hàng, như trong Hình 12-5.

![Hình 12-5. Pivotal event đánh dấu sự thay đổi context trong luồng event](images/12-eventstorming/fig-05.png)

*Hình 12-5. Pivotal event đánh dấu sự thay đổi context trong luồng event*

Pivotal event là chỉ dấu cho ranh giới tiềm năng của các bounded context.

### Bước 5: Command

Trong khi domain event mô tả điều đã xảy ra, *command* mô tả cái đã kích hoạt event hoặc luồng event. Command mô tả các thao tác của hệ thống và, trái với domain event, được phát biểu ở thể mệnh lệnh. Ví dụ:

- Publish campaign
- Roll back transaction
- Submit order

Command được viết trên giấy note màu xanh nhạt và đặt lên không gian mô hình hóa phía trước các event mà chúng có thể tạo ra. Nếu một command cụ thể được thực hiện bởi một actor trong một vai trò nhất định, thông tin actor được thêm vào command trên một note nhỏ màu vàng, như minh họa trong Hình 12-6. Actor đại diện cho một user persona trong business domain, chẳng hạn khách hàng, quản trị viên hoặc biên tập viên.

Đương nhiên, không phải command nào cũng có actor gắn kèm. Vì vậy, chỉ thêm thông tin actor ở những chỗ hiển nhiên. Ở bước tiếp theo, ta sẽ bổ sung vào mô hình các entity khác có thể kích hoạt command.

![Hình 12-6. Command Submit Order, do khách hàng (actor) thực hiện, theo sau là các event Order initialized, Shipping cost calculated và Order shipped](images/12-eventstorming/fig-06.png)

*Hình 12-6. Command “Submit Order”, do khách hàng (actor) thực hiện, theo sau là các event “Order initialized,” “Shipping cost calculated,” và “Order shipped”*

### Bước 6: Policy

Hầu như lúc nào cũng có một số command được thêm vào mô hình nhưng không gắn với actor cụ thể nào. Trong bước này, bạn tìm các automation policy có thể thực thi những command đó.

*Automation policy* là kịch bản trong đó một event kích hoạt việc thực thi một command. Nói cách khác, command được tự động thực thi khi một domain event cụ thể xảy ra.

Trên bề mặt mô hình hóa, policy được biểu diễn bằng note màu tím nối event với command, như note “Policy” trong Hình 12-7.

![Hình 12-7. Một automation policy kích hoạt command Ship Order khi quan sát thấy event Shipment Approved](images/12-eventstorming/fig-07.png)

*Hình 12-7. Một automation policy kích hoạt command “Ship Order” khi quan sát thấy event “Shipment Approved”*

Nếu command đang xét chỉ nên được kích hoạt khi thỏa một tiêu chí quyết định nào đó, bạn có thể ghi rõ tiêu chí đó trên note của policy. Ví dụ, nếu cần kích hoạt command `escalate` sau event “complaint received”, nhưng chỉ khi khiếu nại đến từ khách hàng VIP, bạn có thể ghi rõ điều kiện “only for VIP customers” trên note của policy.

Nếu event và command nằm xa nhau, bạn có thể vẽ mũi tên trên bề mặt mô hình hóa để nối chúng.

### Bước 7: Read model

Read model là góc nhìn dữ liệu trong domain mà actor dùng để quyết định thực thi một command. Nó có thể là một màn hình của hệ thống, một báo cáo, một thông báo, v.v.

Read model được biểu diễn bằng note màu xanh lá (xem note “Shopping cart” trong Hình 12-8) kèm mô tả ngắn về nguồn thông tin cần để hỗ trợ quyết định của actor. Vì command được thực thi sau khi actor đã xem read model, trên bề mặt mô hình hóa read model được đặt trước command.

![Hình 12-8. Góc nhìn Shopping cart (read model) mà khách hàng (actor) cần để quyết định gửi đơn hàng (command)](images/12-eventstorming/fig-08.png)

*Hình 12-8. Góc nhìn “Shopping cart” (read model) mà khách hàng (actor) cần để quyết định gửi đơn hàng (command)*

### Bước 8: External system

Bước này bổ sung các external system vào mô hình. *External system* được định nghĩa là bất kỳ hệ thống nào không thuộc domain đang khám phá. Nó có thể thực thi command (đầu vào) hoặc được thông báo về event (đầu ra).

External system được biểu diễn bằng note màu hồng. Trong Hình 12-9, CRM (external system) kích hoạt việc thực thi command “Ship Order”. Khi việc giao hàng được phê duyệt (event), thông tin này được truyền đến CRM (external system) thông qua một policy.

![Hình 12-9. External system kích hoạt việc thực thi command (trái) và việc phê duyệt của event được thông báo đến external system (phải)](images/12-eventstorming/fig-09.png)

*Hình 12-9. External system kích hoạt việc thực thi command (trái) và việc phê duyệt của event được thông báo đến external system (phải)*

Đến cuối bước này, mọi command phải được thực thi bởi actor, được kích hoạt bởi policy, hoặc được gọi bởi external system.

### Bước 9: Aggregate

Khi mọi event và command đã được biểu diễn, những người tham gia có thể bắt đầu nghĩ về việc tổ chức các khái niệm liên quan thành aggregate. *Aggregate* nhận command và phát ra event.

Aggregate được biểu diễn bằng note lớn màu vàng, với command ở bên trái và event ở bên phải, như trong Hình 12-10.

![Hình 12-10. Command và domain event được tổ chức trong một aggregate](images/12-eventstorming/fig-10.png)

*Hình 12-10. Command và domain event được tổ chức trong một aggregate*

### Bước 10: Bounded context

Bước cuối cùng của phiên EventStorming là tìm các aggregate có liên quan với nhau, hoặc vì chúng thể hiện chức năng gần gũi, hoặc vì chúng gắn kết với nhau qua policy. Các nhóm aggregate tạo thành ứng viên tự nhiên cho ranh giới của bounded context, như trong Hình 12-11.

![Hình 12-11. Một cách phân rã khả dĩ của hệ thống thu được thành các bounded context](images/12-eventstorming/fig-11.png)

*Hình 12-11. Một cách phân rã khả dĩ của hệ thống thu được thành các bounded context*

## Các biến thể

Alberto Brandolini, người tạo ra workshop EventStorming, định nghĩa quy trình EventStorming là *chỉ dẫn*, *không phải quy tắc cứng*. Bạn được tự do thử nghiệm với quy trình để tìm ra “công thức” phù hợp nhất với mình.

Theo kinh nghiệm của tôi, khi đưa EventStorming vào một tổ chức, tôi thích bắt đầu bằng việc khám phá bức tranh lớn của business domain, theo các bước 1 (khám phá hỗn loạn) đến bước 4 (pivotal event). Mô hình thu được bao quát một phạm vi rộng của business domain của công ty, tạo nền tảng vững chắc cho các ubiquitous language, và phác ra ranh giới khả dĩ cho các bounded context.

Sau khi có được bức tranh lớn và xác định các business process khác nhau, chúng tôi tiếp tục điều phối một phiên EventStorming riêng cho từng business process liên quan, lần này theo đủ mọi bước để mô hình hóa trọn vẹn quy trình.

Kết thúc một phiên EventStorming đầy đủ, bạn sẽ có một mô hình mô tả các event, command, aggregate của business domain, và thậm chí cả các bounded context khả dĩ. Tuy nhiên, tất cả những thứ đó chỉ là phần thưởng thêm. Giá trị thực của một phiên EventStorming nằm ở chính quy trình: chia sẻ kiến thức giữa các stakeholder khác nhau, đồng bộ mental model của họ về business, phát hiện các mô hình mâu thuẫn, và sau cùng nhưng không kém phần quan trọng, hình thành ubiquitous language.

Mô hình thu được có thể được dùng làm cơ sở để hiện thực một event-sourced domain model. Việc có đi theo hướng đó hay không tùy thuộc vào business domain của bạn. Nếu quyết định hiện thực event-sourced domain model, bạn đã có ranh giới bounded context, các aggregate, và dĩ nhiên, bản thiết kế của những domain event cần thiết.

## Khi nào dùng EventStorming

Workshop có thể được tổ chức vì nhiều lý do:

- **Xây dựng ubiquitous language**: Khi nhóm cùng nhau xây dựng mô hình của business process, họ tự nhiên đồng bộ thuật ngữ và bắt đầu dùng chung một ngôn ngữ.
- **Mô hình hóa business process**: Phiên EventStorming là cách hiệu quả để xây dựng mô hình của business process. Vì dựa trên các khối xây dựng hướng DDD, nó cũng là cách hiệu quả để khám phá ranh giới của aggregate và bounded context.
- **Khám phá yêu cầu nghiệp vụ mới**: Bạn có thể dùng EventStorming để đảm bảo mọi người tham gia hiểu thống nhất về chức năng mới và làm lộ ra các edge case mà yêu cầu nghiệp vụ chưa bao quát.
- **Khôi phục domain knowledge**: Theo thời gian, domain knowledge có thể bị mất. Điều này đặc biệt nghiêm trọng ở các hệ thống legacy cần hiện đại hóa. EventStorming là cách hiệu quả để hợp nhất kiến thức mà từng người tham gia nắm giữ thành một bức tranh thống nhất.
- **Tìm cách cải tiến business process hiện có**: Có cái nhìn đầu-cuối về business process mang lại góc nhìn cần thiết để nhận ra những chỗ kém hiệu quả và cơ hội cải tiến quy trình.
- **Onboard thành viên mới**: Điều phối một phiên EventStorming cùng các thành viên mới là cách tuyệt vời để mở rộng domain knowledge của họ.

Bên cạnh việc khi nào dùng EventStorming, cũng cần nói đến khi nào không nên dùng. EventStorming sẽ kém thành công khi business process bạn đang khám phá đơn giản hoặc hiển nhiên, chẳng hạn chỉ là làm theo một chuỗi bước tuần tự không có business logic hay độ phức tạp đáng kể nào.

## Mẹo điều phối

Khi điều phối một phiên EventStorming với những người chưa từng làm EventStorming, tôi thích bắt đầu bằng phần tổng quan nhanh về quy trình. Tôi giải thích chúng ta sắp làm gì, business process sắp khám phá, và các thành phần mô hình hóa sẽ dùng trong workshop. Khi đi qua từng thành phần (domain event, command, actor, v.v.), tôi dựng một bảng chú giải, như trong Hình 12-12, bằng chính các giấy note sẽ dùng và các nhãn để giúp người tham gia nhớ mã màu. Bảng chú giải phải được mọi người nhìn thấy trong suốt workshop.

![Hình 12-12. Bảng chú giải thể hiện các thành phần của quy trình EventStorming được viết trên giấy note tương ứng](images/12-eventstorming/fig-12.png)

*Hình 12-12. Bảng chú giải thể hiện các thành phần của quy trình EventStorming được viết trên giấy note tương ứng*

### Theo dõi không khí nhóm

Khi workshop diễn ra, cần theo dõi năng lượng của nhóm. Nếu nhịp độ đang chậm lại, hãy xem liệu có thể khơi lại quy trình bằng cách đặt câu hỏi, hay đã đến lúc chuyển sang giai đoạn tiếp theo của workshop.

Hãy nhớ EventStorming là hoạt động nhóm, nên phải bảo đảm nó được tiến hành đúng như vậy. Đảm bảo mọi người đều có cơ hội tham gia mô hình hóa và thảo luận. Nếu thấy một số người đang đứng ngoài nhóm, hãy cố lôi họ vào quy trình bằng cách hỏi về trạng thái hiện tại của mô hình.

EventStorming là hoạt động cường độ cao, và đến một lúc nào đó nhóm sẽ cần nghỉ. Đừng tiếp tục phiên làm việc cho đến khi mọi người đã quay lại phòng. Tiếp tục quy trình bằng cách đi lại qua trạng thái hiện tại của mô hình để đưa nhóm trở về không khí cùng nhau mô hình hóa.

### EventStorming từ xa

EventStorming được phát minh như một hoạt động low-tech, trong đó mọi người tương tác và học hỏi cùng nhau trong cùng một phòng. Người tạo ra workshop, Alberto Brandolini, thường phản đối việc tiến hành EventStorming từ xa, vì không thể đạt được cùng mức độ tham gia, và do đó, mức độ cộng tác và chia sẻ kiến thức, khi nhóm không ở cùng một nơi.

Tuy nhiên, khi đại dịch COVID-19 bùng phát năm 2020, việc họp trực tiếp và làm EventStorming đúng như thiết kế đã trở nên bất khả thi. Một số công cụ đã tìm cách hỗ trợ cộng tác và điều phối các phiên EventStorming từ xa. Tại thời điểm viết sách, đáng chú ý nhất là [miro.com](http://miro.com/). Hãy kiên nhẫn hơn khi làm EventStorming online và tính đến việc giao tiếp sẽ kém hiệu quả hơn.

Ngoài ra, kinh nghiệm của tôi cho thấy các phiên EventStorming từ xa hiệu quả hơn khi ít người tham gia. Trong khi một phiên EventStorming trực tiếp có thể có tới 10 người, tôi thích giới hạn phiên online ở năm người. Khi cần nhiều người đóng góp kiến thức hơn, bạn có thể tổ chức nhiều phiên, rồi sau đó so sánh và hợp nhất các mô hình thu được.

Khi điều kiện cho phép, hãy quay lại làm EventStorming trực tiếp.

## Kết luận

EventStorming là workshop dựa trên cộng tác để mô hình hóa business process. Ngoài các mô hình thu được, lợi ích chính của nó là chia sẻ kiến thức. Đến cuối phiên, mọi người tham gia sẽ đồng bộ mental model của mình về business process và thực hiện những bước đầu tiên hướng tới việc dùng ubiquitous language.

EventStorming giống như đi xe đạp. Tự tay làm thì dễ học hơn nhiều so với đọc trong sách. Dù vậy, workshop này vui và dễ điều phối. Bạn không cần đạt đai đen EventStorming mới bắt đầu được. Cứ điều phối phiên làm việc, làm theo các bước, và học trong quá trình đó.

## Bài tập

1. Nên mời ai tham gia một phiên EventStorming?
  - a. Software engineer
  - b. Domain expert
  - c. QA engineer
  - d. Tất cả stakeholder có kiến thức về business domain mà bạn muốn khám phá
2. Khi nào là cơ hội tốt để điều phối một phiên EventStorming? Chọn tất cả đáp án đúng.
  - a. Để xây dựng ubiquitous language.
  - b. Để khám phá một business domain mới.
  - c. Để khôi phục kiến thức đã mất của một dự án brownfield.
  - d. Để giới thiệu thành viên mới của đội.
3. Bạn có thể kỳ vọng những kết quả nào từ một phiên EventStorming (tùy mục đích của phiên)? Chọn tất cả đáp án đúng.
  - a. Hiểu biết chung tốt hơn về business domain
  - b. Nền tảng vững chắc cho ubiquitous language
  - c. Phát hiện những khoảng trắng trong hiểu biết về business domain
  - d. Một mô hình dựa trên event có thể dùng để hiện thực domain model

**Chú thích**

[1] Dĩ nhiên, đó không phải quy tắc cứng. Hãy để lại vài chiếc ghế nếu một số người tham gia khó đứng lâu như vậy.
