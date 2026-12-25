# Chương 3. Hiểu về System Context

Chương này khám phá vai trò của **system context** (bối cảnh hệ thống) trong software architecture, điều thiết yếu để phát triển phần mềm thành công. Chương giải thích sự khác biệt giữa system context và software architecture, cùng cách tích hợp nó vào thiết kế kiến trúc. Chương phác thảo tầm quan trọng của việc thu hút và giao tiếp với stakeholder, nhận diện và phân loại stakeholder của hệ thống, và đưa ra các chiến lược tham gia hiệu quả. Chương cũng cung cấp công cụ, kỹ thuật để giao tiếp với stakeholder và chiến lược vượt qua những thách thức thường gặp khi thu hút sự tham gia. Ngoài ra, chương đề cập **functional requirement** (**FR**) và **non-functional requirement** (**NFR**), best practice để thu thập chúng và thách thức khi quản lý chúng.

Cuối cùng, chương trình bày tổng quan các kỹ thuật ghi chép và quản lý yêu cầu, giải thích cách thiết kế kiến trúc bằng **C4 model**, viết tắt cho **context**, **container**, **component** và **code**. Điều này bảo đảm tài liệu kiến trúc đơn giản mà đầy đủ.

Chương này sẽ đề cập các chủ đề sau:

- Định nghĩa system context
- Thu hút sự tham gia và giao tiếp với stakeholder
- FR và NFR
- Ghi chép yêu cầu và kiến trúc

Đến cuối chương, bạn sẽ hiểu system context trong software architecture, phân biệt nó với các khía cạnh thiết kế khác và tích hợp nó hiệu quả. Bạn cũng sẽ học các chiến lược thu hút stakeholder hiệu quả và best practice để nhận diện, quản lý yêu cầu. Hơn nữa, bạn sẽ tìm hiểu kỹ thuật và công cụ ghi chép yêu cầu, đồng thời đắm mình vào kiến trúc với C4 model. Nhờ đó bạn có thể tạo ra tài liệu kiến trúc rõ ràng và đầy đủ.

## Định nghĩa system context

Khái niệm system context là nền tảng trong software architecture. Nó cung cấp một lăng kính để architect và lập trình viên nhìn và hiểu môi trường mà hệ thống phần mềm vận hành trong đó. Hãy đi sâu vào định nghĩa system context, nó khác software architecture thế nào, tầm quan trọng của nó và các yếu tố chính để thiết kế, hiện thực hệ thống hiệu quả.

### System context so với software architecture

System context định nghĩa môi trường và các tương tác bên ngoài của một hệ thống phần mềm, gồm mối quan hệ với người dùng, các hệ thống khác và các interface bên ngoài. Nó xác lập ranh giới và các kết nối bên ngoài để hiểu các yếu tố môi trường ảnh hưởng đến hệ thống ra sao. Ngược lại, software architecture tập trung vào cấu trúc bên trong của hệ thống phần mềm, mô tả chi tiết các phần tử kiến trúc và mối quan hệ giữa chúng. Nó bao gồm việc đưa ra các quyết định trọng yếu để bảo đảm hệ thống đáp ứng yêu cầu kỹ thuật, tối ưu hiệu năng và scalability. Về cơ bản, system context nhìn ra ngoài để định nghĩa hệ thống tương tác với xung quanh thế nào, còn software architecture nhìn vào trong để thiết kế và tổ chức các component và hoạt động bên trong hệ thống.

### Hiểu system context

Hiểu system context là nhận diện và phân tích vô số yếu tố tương tác với hệ thống phần mềm. Các yếu tố này có thể được phân loại rộng thành kỹ thuật, vận hành, kinh doanh, và môi trường và xã hội, như trình bày trong *Hình 3.1*.

![Hình 3.1. Các yếu tố của system context](images/03-understanding-the-system-context/fig-01.jpg)

*Hình 3.1. Các yếu tố của system context*

Mỗi nhóm yếu tố bao gồm nhiều thành phần có thể ảnh hưởng đến quá trình thiết kế, phát triển và deployment hệ thống:

- **Yếu tố kỹ thuật**: Gồm phần cứng, phần mềm, mạng và công nghệ thiết yếu để hỗ trợ hoặc tương tác với hệ thống. Nó bao gồm thiết bị vật lý như server, máy tính để bàn, thiết bị di động và thiết bị IoT, vốn sống còn cho hoạt động hệ thống. Khía cạnh phần mềm gồm các hệ thống, thư viện, framework hay nền tảng mà hệ thống phụ thuộc hoặc tích hợp, kể cả database, middleware và **application programming interface** (**API**) của bên thứ ba. Ngoài ra, yêu cầu về mạng bao gồm kết nối internet, băng thông và network protocol giúp hệ thống hoạt động. Bảo mật là điều tối quan trọng, đòi hỏi tuân thủ giao thức, chuẩn mã hóa và quy định tuân thủ để bảo vệ dữ liệu và bảo đảm quyền riêng tư. Cuối cùng, interoperability rất then chốt, với các chuẩn và giao thức bảo đảm giao tiếp và vận hành hiệu quả với hệ thống khác.
- **Yếu tố vận hành**: Là thành phần trọng yếu của system context, tập trung vào khía cạnh thực tế của hoạt động hằng ngày trong môi trường được chỉ định. Nó gồm các chiến lược và phương pháp để deploy, sử dụng, quản lý và bảo trì hệ thống nhằm đạt mục tiêu vận hành và chuẩn tuân thủ. Khía cạnh chính gồm bối cảnh deployment, có thể trên nền tảng cloud, data center on-premises hoặc môi trường hybrid. Bảo trì và hỗ trợ bao gồm thủ tục và nguồn lực cho việc cập nhật hệ thống, xử lý sự cố và hỗ trợ người dùng. Yêu cầu hiệu năng xác định hành vi mong đợi của hệ thống ở tải trung bình và tải đỉnh, xét đến response time, throughput và availability. Scalability và tính linh hoạt cho phép hệ thống điều chỉnh theo khối lượng vận hành và yêu cầu thay đổi mà không cần thay đổi kiến trúc đáng kể. Ngoài ra, kế hoạch disaster recovery và business continuity rất quan trọng để bảo đảm hệ thống phục hồi được sau gián đoạn nghiêm trọng và duy trì chức năng trong tình huống khó khăn.
- **Yếu tố kinh doanh**: Là các thành phần thiết yếu liên quan đến mục tiêu, chiến lược và quy trình của tổ chức, nơi hệ thống phần mềm giữ vai trò then chốt. Chúng gồm mục tiêu kinh doanh mà hệ thống hỗ trợ, như tăng doanh thu, nâng cao sự hài lòng khách hàng hay tối ưu vận hành. Chúng cũng gồm diễn biến thị trường, như xu hướng, nhu cầu khách hàng và bối cảnh cạnh tranh, có thể ảnh hưởng đến tính năng, usability và sự đổi mới của hệ thống. Yêu cầu của stakeholder cũng giữ vai trò quan trọng, xét đến nhu cầu, kỳ vọng và ràng buộc của mọi bên liên quan, như khách hàng, nhân viên, đối tác và nhà cung cấp. Ngoài ra, ràng buộc chi phí rất đáng kể, ảnh hưởng đến lựa chọn công nghệ, hạ tầng và nguồn lực phát triển. Cuối cùng, tuân thủ pháp lý là điều tối quan trọng vì hệ thống phải tuân theo quy định đặc thù của doanh nghiệp và yêu cầu pháp luật để bảo đảm hợp pháp và vận hành có đạo đức.
- **Yếu tố môi trường và xã hội**: Rất quan trọng trong bối cảnh hệ thống, bao gồm môi trường vật lý và xã hội. Chúng gồm phân bố địa lý, tức vị trí vật lý của người dùng, data center và hạ tầng khác. Sự phân bố này ảnh hưởng đến latency, data sovereignty (chủ quyền dữ liệu) và nhu cầu localization. Cân nhắc văn hóa và xã hội cũng ảnh hưởng đến thiết kế và việc sử dụng hệ thống. Chuẩn mực văn hóa và động lực xã hội có thể ảnh hưởng đến thiết kế **user interface** (**UI**), accessibility và pattern sử dụng hệ thống, đòi hỏi tích hợp thấu đáo để đáp ứng hiệu quả kỳ vọng đa dạng của người dùng. Tính bền vững môi trường là một yếu tố quan trọng khác, tập trung giảm thiểu tác động môi trường của hệ thống. Điều này gồm các chiến lược giảm tiêu thụ năng lượng, tối ưu sử dụng tài nguyên và giảm lãng phí, thể hiện cam kết với các thực hành bền vững. Cuối cùng, điều kiện khí hậu là biến số môi trường quan trọng ảnh hưởng đáng kể đến hiệu năng và độ tin cậy của phần cứng. Phải xét các yếu tố này để bảo đảm hệ thống vững chắc và hoạt động liên tục trong nhiều điều kiện môi trường.

Software architect và lập trình viên phải cân nhắc những yếu tố chính này để bảo đảm một hệ thống vững chắc, chịu được thách thức và đáp ứng cả yêu cầu nội bộ lẫn bên ngoài.

### Tích hợp system context vào thiết kế kiến trúc

Một khi đã hiểu thấu system context, việc đưa nó vào quá trình thiết kế kiến trúc trở nên rất quan trọng. Bước then chốt này bảo đảm kiến trúc phần mềm thu được khớp liền mạch với môi trường bên ngoài và mục tiêu nội bộ của dự án. Quá trình tích hợp gồm một chiến lược nhiều mặt, thiết yếu để phát triển những hệ thống bền bỉ, thích ứng được, đáp ứng hiệu quả nhu cầu người dùng và tuân thủ yêu cầu bên ngoài. Dưới đây là các chiến lược chính:

- **Phân tích và ghi chép bối cảnh**: Bắt đầu bằng việc phân tích và ghi chép kỹ system context, gồm mọi thực thể bên ngoài, tương tác của chúng với hệ thống và mọi yếu tố ảnh hưởng. Các công cụ như **C4 model** có thể giúp trực quan hóa thông tin này. Ta sẽ tiếp cận nó ở phần sau của chương.
- **Thu hút sự tham gia của stakeholder**: Liên tục tương tác với stakeholder để nắm nhu cầu, kỳ vọng và lo ngại của họ. Sự tham gia liên tục này thiết yếu để nắm bắt yêu cầu đang tiến hóa và lấy phản hồi. Dựa trên phản hồi đó, thiết kế kiến trúc được điều chỉnh để khớp hơn với nhu cầu stakeholder. Ví dụ, nếu stakeholder lo ngại hiệu năng hệ thống khi tải nặng, kiến trúc có thể được chỉnh để gồm các microservice mở rộng được, xử lý lưu lượng tăng hiệu quả hơn. Dự án có thể khớp hơn với nhu cầu và kỳ vọng của stakeholder bằng cách ưu tiên sự tham gia liên tục của họ, đưa phản hồi vào, cân nhắc phạm vi điều chỉnh rộng, dùng các phương thức tương tác cụ thể và đơn giản hóa ngôn ngữ kỹ thuật. Cách tiếp cận này nâng cao thiết kế kiến trúc và góp phần vào thành công chung cùng sự hài lòng của mọi bên.
- **Khả năng thích ứng và linh hoạt**: Thiết kế kiến trúc để thích ứng được với thay đổi trong system context. Muốn vậy, hãy chia hệ thống thành các module nhỏ, độc lập, có thể phát triển, test và bảo trì riêng. Nhờ đó dễ cập nhật hay thay thế từng component mà không ảnh hưởng toàn hệ thống.
- **Đánh giá rủi ro**: Nhận diện và đánh giá rủi ro gắn với yếu tố bên ngoài, như phụ thuộc vào dịch vụ bên thứ ba hay tuân thủ quy định đang thay đổi. Nhúng chiến lược giảm thiểu trực tiếp vào thiết kế kiến trúc. Nhận diện và giảm thiểu rủi ro bảo đảm hệ thống ổn định và góp phần vào thành công chung của dự án. Quản lý rủi ro chủ động nâng cao niềm tin của stakeholder, giảm khả năng gián đoạn bất ngờ và bảo đảm hệ thống vẫn khớp với mục tiêu kinh doanh và yêu cầu pháp lý.
- **Lập kế hoạch hiệu năng và scalability**: Xét tác động của môi trường vận hành lên hiệu năng hệ thống và lên kế hoạch scalability ngay từ đầu. Việc này có thể gồm thiết kế cho load balancing, chiến lược caching hoặc kiến trúc phân tán.
- **Bảo mật và tuân thủ**: Bảo đảm kiến trúc bao gồm các biện pháp bảo mật cần thiết và tuân thủ quy định liên quan. Điều này gồm mã hóa dữ liệu, kênh giao tiếp an toàn và các cơ chế bảo vệ quyền riêng tư.
- **Prototype và feedback loop**: Dùng prototype và test sớm để kiểm chứng quyết định kiến trúc so với yêu cầu của system context. Thiết lập feedback loop với stakeholder để tinh chỉnh kiến trúc dựa trên việc sử dụng và phản hồi thực tế.

Tích hợp system context vào thiết kế kiến trúc không phải việc làm một lần mà là quá trình liên tục trong suốt vòng đời phát triển hệ thống. Bằng cách liên tục căn chỉnh kiến trúc theo các yếu tố bên ngoài và bên trong định nghĩa system context, ta có thể bảo đảm tạo ra những hệ thống phần mềm vững chắc, đáp ứng tốt và thành công. Sự căn chỉnh này tăng khả năng hệ thống đáp ứng yêu cầu hiện tại và trang bị cho nó để thích ứng với thách thức, cơ hội tương lai, bảo đảm sự phù hợp và giá trị lâu dài.

Tiếp theo, chúng ta sẽ khám phá và tìm hiểu cách thu hút và giao tiếp với stakeholder.

## Thu hút sự tham gia và giao tiếp với stakeholder

**Thu hút sự tham gia và giao tiếp với stakeholder** là những quy trình sống còn bảo đảm mọi bên quan tâm hoặc chịu tác động của dự án đều được tham gia tích cực và được thông tin trong suốt vòng đời dự án. Sự tham gia hiệu quả gồm nhận diện và hiểu stakeholder, thiết lập kênh giao tiếp rõ ràng, thúc đẩy cộng tác và phản hồi. Điều chỉnh thông điệp cho từng đối tượng và duy trì minh bạch giúp xây dựng niềm tin và đồng thuận. Tham gia liên tục, lắng nghe chủ động và thích ứng theo phản hồi của stakeholder là những thực hành quan trọng để gắn mục tiêu dự án với kỳ vọng của stakeholder, cuối cùng góp phần vào thành công của dự án.

### Nhận diện stakeholder của hệ thống

Nhận diện stakeholder của hệ thống là bước đầu tiên quan trọng trong mọi dự án, bảo đảm mọi bên chịu ảnh hưởng hoặc quan tâm đến dự án được cân nhắc trong suốt vòng đời. *Hình 3.2* trình bày các kỹ thuật chính để nhận diện stakeholder.

![Hình 3.2. Các kỹ thuật nhận diện stakeholder](images/03-understanding-the-system-context/fig-02.jpg)

*Hình 3.2. Các kỹ thuật nhận diện stakeholder*

Bắt đầu bằng việc rà soát tài liệu dự án hiện có, như đề xuất và hợp đồng, để có hiểu biết ban đầu về những ai có thể chịu ảnh hưởng hoặc quan tâm đến dự án. Tham khảo các thành viên ban đầu của team dự án, gồm project manager, business analyst và nhân sự IT cấp cao, những người thường chỉ ra được các stakeholder nội bộ và bên ngoài quan trọng.

Phân tích các quy trình nghiệp vụ mà hệ thống sẽ hỗ trợ hoặc ảnh hưởng giúp xác định phòng ban, team hay vai trò nào sẽ là stakeholder. Dùng các framework nhận diện stakeholder, như phân vai trách nhiệm **responsible**, **accountable**, **consulted** và **informed** (**RACI**), có thể chỉ ra stakeholder một cách có hệ thống dựa trên mức tham gia hoặc tác động của họ đến dự án.

Điều thiết yếu là xét cả tác động trực tiếp lẫn gián tiếp. Stakeholder trực tiếp có thể gồm người dùng hệ thống, còn stakeholder gián tiếp có thể là team hỗ trợ IT hoặc đối tác bên ngoài phụ thuộc vào dữ liệu của hệ thống. Xem xét môi trường bên ngoài của dự án rất quan trọng để nhận diện stakeholder bên ngoài như cơ quan quản lý, nhà cung cấp, khách hàng và đối tác quan tâm đến kết quả của hệ thống.

Tổ chức các buổi brainstorming với thành viên team dự án để có góc nhìn rộng hơn và nhận ra những stakeholder có thể đã bị bỏ sót. Ngoài ra, hiểu bối cảnh ngành rộng hơn có thể giúp nhận diện stakeholder bên ngoài như hiệp hội ngành, cơ quan quản lý và đối thủ cạnh tranh.

Sau khi lập danh sách stakeholder sơ bộ, hãy kiểm chứng nó với các thành viên chủ chốt và tinh chỉnh theo phản hồi và phân tích thêm. Ở giai đoạn này, điều quan trọng là bao quát và tính đến mọi góc nhìn thiết yếu. Khi đã nhận diện stakeholder, nên xếp ưu tiên họ theo mức quan tâm, ảnh hưởng và tác động đến dự án để tập trung nỗ lực thu hút vào nơi cần nhất.

Nhận diện stakeholder là quá trình liên tục, có thể cần điều chỉnh khi dự án tiến triển và thông tin mới xuất hiện. Cập nhật danh sách stakeholder bảo đảm mọi bên liên quan được tham gia và nhu cầu của họ được cân nhắc trong suốt vòng đời dự án. Với hiểu biết về việc nhận diện stakeholder này, giờ ta có thể phân loại họ.

### Phân loại stakeholder

Stakeholder có thể được phân loại rộng thành nhiều loại dựa trên mối quan tâm, vai trò và ảnh hưởng của họ đến dự án. Hiểu các loại này giúp quản lý hiệu quả kỳ vọng và đóng góp của họ. Dưới đây là các loại stakeholder chính, mối quan tâm và vai trò của họ, cùng cách architect nên làm việc với họ:

- **End user (người dùng cuối)**: Những cá nhân trực tiếp tương tác với phần mềm. Mối quan tâm chính của họ là usability, chức năng, hiệu năng và độ tin cậy của hệ thống. Architect nên thu hút họ qua phỏng vấn, khảo sát người dùng và usability test để thu thập thông tin về yêu cầu và kỳ vọng.
- **Business stakeholder**: Nhóm này gồm khách hàng, nhà đầu tư và bất kỳ ai có lợi ích tài chính hoặc kinh doanh trong dự án. Họ quan tâm đến lợi tức đầu tư, sức cạnh tranh thị trường và sự phù hợp của phần mềm với mục tiêu kinh doanh. Họ định nghĩa business requirement và mục tiêu chiến lược. Architect nên thường xuyên trao đổi tiến độ dự án, rủi ro và cột mốc, bảo đảm kiến trúc phần mềm đáp ứng nhu cầu kinh doanh của họ.
- **Project manager**: Họ giám sát việc phát triển dự án, bảo đảm tuân theo lịch trình và ngân sách đã lên. Họ quan tâm đến cột mốc rõ ràng, quản lý rủi ro và phân bổ nguồn lực. Architect nên duy trì giao tiếp cởi mở về yêu cầu, giới hạn và thay đổi của dự án, hỗ trợ gắn mục tiêu dự án với quyết định kiến trúc.
- **Team phát triển**: Gồm lập trình viên, tester, người thiết kế UI / **user experience** (**UX**) và bất kỳ ai trực tiếp tham gia tạo ra phần mềm. Architect nên tạo môi trường cộng tác, truyền đạt rõ quyết định kiến trúc, dẫn dắt và định hướng kỹ thuật.
- **System administrator và nhân viên vận hành**: Tập trung vào deployment, vận hành và bảo trì hệ thống. Mối quan tâm chính gồm độ ổn định, bảo mật và chi phí vận hành. Họ quản lý môi trường vận hành phần mềm, bảo đảm hiệu năng hệ thống và lo việc nâng cấp, vá lỗi. Architect nên phối hợp chặt để hiểu yêu cầu và ràng buộc vận hành, thiết kế hướng đến maintainability, scalability và dễ deploy.
- **Chuyên gia bảo mật**: Chịu trách nhiệm đưa cân nhắc bảo mật vào ngay từ đầu. Architect nên cộng tác với chuyên gia bảo mật để nhúng best practice và biện pháp bảo mật vào kiến trúc phần mềm.
- **Đối tác và nhà cung cấp bên ngoài**: Architect nên thiết lập kênh giao tiếp rõ ràng và thỏa thuận hợp tác với họ. Điều này có lợi cho architect vì bảo đảm cộng tác và tích hợp dịch vụ liền mạch, thiết yếu cho thành công dự án. Vun đắp quan hệ dựa trên niềm tin và lợi ích qua lại giúp ngăn hiểu lầm, giảm rủi ro và nâng cao hiệu quả làm việc với các bên ngoài. Cách tiếp cận chủ động này cho phép architect quản lý dependency tốt hơn, đồng bộ kỳ vọng và đạt kết quả dự án chất lượng cao hơn.

Bằng cách nhận ra các stakeholder và áp dụng chiến lược riêng cho từng nhóm, software architect có thể đáp ứng hiệu quả nhu cầu và kỳ vọng đa dạng trong hệ sinh thái dự án, dẫn đến kết quả thành công hơn.

### Chiến lược thu hút sự tham gia hiệu quả

Cải thiện sự tham gia của stakeholder đòi hỏi phát triển soft skill, như sự đồng cảm, lắng nghe chủ động, trí tuệ cảm xúc và các chiến lược hiệu quả.

Chiến lược tham gia hiệu quả là thiết yếu để bảo đảm tương tác thành công với stakeholder, thúc đẩy cộng tác và đạt mục tiêu dự án. Có nhiều kỹ thuật giúp tăng sự tham gia của stakeholder, và một số phương pháp quan trọng được trình bày trong *Hình 3.3*:

![Hình 3.3. Chiến lược thu hút sự tham gia hiệu quả](images/03-understanding-the-system-context/fig-03.jpg)

*Hình 3.3. Chiến lược thu hút sự tham gia hiệu quả*

Thiết lập các đường giao tiếp rõ ràng, cởi mở, minh bạch và nhất quán. Tránh biệt ngữ để bảo đảm mọi người liên quan hiểu các quy trình và cập nhật đang diễn ra. Điều này cần được duy trì theo thời gian, không chỉ làm lác đác. Thể hiện sự quan tâm thật lòng đến ý kiến và lo ngại của stakeholder qua lắng nghe chủ động, có thể khám phá những hiểu biết quý giá và xây dựng niềm tin. Cũng quan trọng là giữ cho stakeholder nắm được tiến độ, thay đổi và quyết định qua các cập nhật định kỳ, giúp quản lý kỳ vọng và duy trì sự tham gia.

Triển khai cơ chế thu thập và phản hồi ý kiến cho thấy đóng góp của stakeholder được trân trọng và cân nhắc khi ra quyết định. Bảo đảm mọi nhóm stakeholder có cơ hội tham gia thảo luận và quyết định liên quan để đưa vào những góc nhìn đa dạng có thể làm giàu kết quả dự án. Duy trì minh bạch về cách ra quyết định và cách dùng đóng góp của stakeholder, vì điều này nuôi dưỡng niềm tin và trách nhiệm giải trình.

Nhận ra rằng stakeholder khác nhau có thể cần cách tiếp cận khác nhau, và điều chỉnh chiến lược cho khớp với mức quan tâm, ảnh hưởng và phương thức giao tiếp ưa thích của họ. Lường trước và xử lý xung đột một cách xây dựng bằng việc thiết lập thủ tục giải quyết bất đồng rõ ràng để duy trì môi trường tham gia tích cực. Ghi nhận đóng góp và ăn mừng thành công để tăng sự cam kết và ủng hộ của stakeholder.

Định kỳ rà soát và điều chỉnh chiến lược dựa trên phản hồi và kết quả để bảo đảm cải tiến liên tục, giúp nỗ lực thu hút vẫn hiệu quả theo thời gian. Dùng các chiến lược này, architect có thể xây dựng quan hệ vững chắc với stakeholder, bảo đảm nhu cầu và lo ngại của họ được giải quyết và giành được sự ủng hộ cho thành công của dự án hay sáng kiến.

Sau khi khám phá các chiến lược này, giờ hãy tập trung vào việc vượt qua thách thức khi thu hút stakeholder.

### Vượt qua thách thức khi thu hút stakeholder

Khi đối mặt với các mối quan tâm, ta luôn gặp một số thách thức, và dự án cũng không khác. Vì vậy, ta cần nhận ra và học cách vượt qua trở ngại. Vượt qua thách thức khi thu hút stakeholder gồm các cách tiếp cận chiến lược và giải pháp thực tế cho những rào cản thường gặp. Thừa nhận và tôn trọng sự đa dạng trong mối quan tâm và mục tiêu của stakeholder là điều thiết yếu. Tìm điểm chung và dùng kỹ thuật đàm phán, giải quyết xung đột có thể giúp xử lý các lợi ích xung đột một cách xây dựng.

Để vượt rào cản giao tiếp, điều thiết yếu là dùng ngôn ngữ rõ ràng, dễ tiếp cận và dùng nhiều kênh giao tiếp để bảo đảm thông điệp đến được mọi stakeholder hiệu quả. Điều chỉnh chiến lược giao tiếp theo sở thích và yêu cầu của từng nhóm stakeholder có thể tăng sự thấu hiểu và tham gia.

Có thể kéo stakeholder đã thờ ơ quay lại bằng cách nêu bật sự liên quan của dự án với mối quan tâm của họ và dùng giao tiếp có mục tiêu để cho thấy giá trị của sự tham gia và phản hồi của họ. Xây dựng niềm tin đòi hỏi minh bạch, nhất quán và đáng tin cậy. Chia sẻ thông tin cởi mở, thực hiện cam kết và lắng nghe chủ động sẽ cho stakeholder thấy ý kiến của họ được trân trọng và cân nhắc.

Để tránh quá tải thông tin, hãy xếp ưu tiên và tinh gọn giao tiếp, tập trung vào thông điệp chính và dùng bản tóm tắt hay điểm nổi bật để truyền đạt những ý quan trọng nhất. Xử lý ràng buộc nguồn lực gồm xếp ưu tiên các hoạt động thu hút stakeholder và tìm phương thức giao tiếp, tương tác hiệu quả. Tận dụng công nghệ và công cụ cộng tác có thể hỗ trợ sự tham gia với chi phí nguồn lực tối thiểu.

Thích ứng với động lực stakeholder thay đổi đòi hỏi rà soát và cập nhật định kỳ danh sách stakeholder cùng chiến lược thu hút. Điều sống còn là giữ linh hoạt và điều chỉnh cách tiếp cận khi dự án tiến triển và stakeholder mới xuất hiện.

Với sự ra đời của làm việc từ xa, việc gặp các team toàn cầu phải vượt rào cản văn hóa và ngôn ngữ ngày càng phổ biến. Bắc cầu những khác biệt này đòi hỏi thực hành giao tiếp nhạy cảm về văn hóa và, khi cần, dùng dịch vụ phiên dịch.

Có thể tăng sự tham gia trực tuyến bằng các công cụ và kỹ thuật tương tác, như bình chọn, breakout room và bài trình bày tương tác để khuyến khích tham gia và trao đổi trong môi trường online.

Cuối cùng, triển khai cơ chế đo hiệu quả của việc thu hút stakeholder, như khảo sát phản hồi, metric về mức độ tham gia và phỏng vấn stakeholder, có thể giúp tinh chỉnh và cải thiện chiến lược theo thời gian. Bằng cách chủ động giải quyết các thách thức này với chiến lược và thực hành thấu đáo, ta có thể thúc đẩy sự tham gia có ý nghĩa và hiệu quả của stakeholder, hỗ trợ mục tiêu dự án và xây dựng quan hệ cộng tác vững chắc với mọi stakeholder.

### Công cụ và kỹ thuật giao tiếp

Giao tiếp hiệu quả là thành công của bất kỳ dự án, sáng kiến hay hoạt động đang diễn ra. Có nhiều công cụ và kỹ thuật để tăng sự rõ ràng, bảo đảm thông điệp được tiếp nhận và hiểu, đồng thời thúc đẩy cộng tác giữa stakeholder. Mỗi công cụ giao tiếp được thiết kế cho mục đích riêng và có mức hiệu quả khác nhau. Email là phương thức phù hợp nhất cho giao tiếp chính thức, gồm thỏa thuận và cập nhật chi tiết, nhờ tính trang trọng và lưu vết được. Với trao đổi thời gian thực và cập nhật nhanh, các nền tảng nhắn tin tức thời như Slack hay Microsoft Teams phù hợp hơn vì cho phép phản hồi ngay và tương tác linh hoạt.

Công cụ họp video như Zoom hay Google Meet vô giá cho các cuộc họp, thảo luận trực diện, đặc biệt với team làm việc từ xa, giúp thu hẹp khoảng cách. Phần mềm quản lý dự án, gồm các nền tảng như Trello, Asana hay Jira, rất quan trọng để tích hợp tính năng giao tiếp với theo dõi tác vụ và cập nhật tiến độ, cung cấp cái nhìn toàn diện về trạng thái dự án.

Các nền tảng tài liệu cộng tác như Google Docs hay Microsoft Office Online cho phép team cùng làm việc trên tài liệu, bảng tính và bài trình bày theo thời gian thực, tăng cường nỗ lực cộng tác. Công cụ khảo sát trực tuyến như SurveyMonkey hay Google Forms hiệu quả để thu thập phản hồi sâu rộng và đo ý kiến của nhiều stakeholder. Các công cụ này bảo đảm một dải hiểu biết rộng được cân nhắc khi ra quyết định.

Mạng xã hội rất tốt để thu hút cộng đồng rộng hơn, chạy chiến dịch nâng cao nhận thức và chia sẻ cập nhật không chính thức, giúp giữ cho lượng khán giả rộng hơn nắm được thông tin. Cuối cùng, wiki nội bộ và knowledge base như Confluence là kho tập trung để lưu và chia sẻ thông tin, hướng dẫn và câu hỏi thường gặp, bảo đảm tri thức quan trọng đến được với mọi người liên quan.

Áp dụng các chiến lược và công cụ này, ta có thể bảo đảm giao tiếp vững chắc, hiệu quả và thích ứng được, đáp ứng nhu cầu của các đối tượng và yêu cầu dự án đa dạng.

Chúng ta đã bàn về ý nghĩa của việc thu hút stakeholder và các phương pháp giao tiếp hiệu quả. Chúng ta đã phác thảo cách nhận diện stakeholder, phân loại họ và đưa ra chiến lược chi tiết để thu hút. Ngoài ra, chúng ta đã bàn giải pháp vượt qua các thách thức như lợi ích đa dạng, rào cản giao tiếp và stakeholder thờ ơ. Mục tiếp theo sẽ đi sâu vào FR và NFR của hệ thống.

## FR và NFR

FR và NFR là hai loại đặc tả nền tảng, và hiểu sự khác biệt giữa hai loại yêu cầu này là điều cốt yếu để phát triển hệ thống thành công.

### Hiểu về FR

**FR** (functional requirement, yêu cầu chức năng) đặc tả hệ thống nên làm gì và tương tác với môi trường thế nào. Chúng xác định hành vi, đầu vào, xử lý và đầu ra của hệ thống. Các yêu cầu này được rút ra từ nhu cầu người dùng, system model và business rule, thường được ghi trong use case, user story hoặc tài liệu đặc tả chức năng.

FR được định nghĩa rõ mang lại sự rõ ràng khi phát triển, đóng vai trò bản thiết kế để lập trình viên hiểu chính xác cần xây gì. Điều này bảo đảm quá trình phát triển tập trung và hiệu quả. Ngoài ra, FR giữ vai trò quan trọng trong giao tiếp với stakeholder, là mắt xích sống còn giữa stakeholder và team phát triển để bảo đảm hiểu chung về mục tiêu hệ thống. Hơn nữa, các yêu cầu này là cơ sở cho việc test, vì chúng được dùng để tạo test case cho bảo đảm chất lượng, cung cấp tiêu chí để verify và validate chức năng hệ thống.

Dưới đây là một số ví dụ FR:

- Website phải authenticate người dùng trước khi cấp quyền truy cập thông tin riêng tư
- Nền tảng e-commerce phải tính phí vận chuyển dựa trên vị trí người dùng và trọng lượng kiện hàng
- Ứng dụng di động phải làm mới dữ liệu mỗi khi người dùng chạm vào màn hình

Tiếp theo, chúng ta chuyển sang NFR.

### Hiểu về NFR

Hiểu **NFR** (non-functional requirement, yêu cầu phi chức năng) là điều thiết yếu để bảo đảm hệ thống đạt được mục tiêu chức năng, vận hành xuất sắc và làm người dùng hài lòng. Đây là một trong những mối bận tâm hàng đầu của architect chúng ta trong software architecture. Khác với FR, vốn đặc tả hệ thống nên làm gì, NFR tập trung vào cách hệ thống thực hiện các chức năng đó, ảnh hưởng đáng kể đến usability và hiệu quả của nó. Các yêu cầu này bao gồm hiệu năng, bảo mật, usability và độ tin cậy của hệ thống, định nghĩa các chuẩn vận hành và ràng buộc tối quan trọng cho thành công.

Ý nghĩa của NFR trải rộng nhiều lĩnh vực chính. Chúng bảo đảm hệ thống thân thiện và đáng tin cậy, tăng sự hài lòng của người dùng. NFR cũng đề cập scalability, khả năng phản hồi và độ ổn định của hệ thống dưới tải thay đổi, bảo đảm hệ thống hoạt động tốt và vẫn vận hành khi nhu cầu đạt đỉnh. Ngoài ra, chúng định nghĩa các giao thức bảo mật và biện pháp bảo vệ dữ liệu để chống xâm nhập, bảo đảm tuân thủ pháp luật và quy định. Cuối cùng, NFR tạo điều kiện cập nhật, bảo trì và vận hành hệ thống trên nhiều môi trường mà không cần thay đổi đáng kể, tăng maintainability và portability.

Ta có thể xếp NFR thành hai loại: định tính và định lượng.

- **NFR định tính**: Thường mang tính chủ quan, liên quan đến chất lượng UX hay khả năng bảo trì của lập trình viên. Chúng đòi hỏi phán đoán và cảm nhận để đánh giá, thường được cải thiện qua thiết kế và cân nhắc UX.
- **NFR định lượng**: Đo được và định nghĩa được bằng các metric số cụ thể cần đạt. Chúng thường quan trọng đối với hiệu năng hệ thống và yêu cầu vận hành, kiểm chứng được qua testing và metric vận hành.

Hãy xem một số ví dụ NFR:

- Hệ thống nên tải dashboard người dùng trong vòng hai giây
- Dữ liệu người dùng nên được mã hóa bằng AES-256
- Hệ thống nên sẵn sàng 99,9% thời gian
- Ứng dụng nên dùng được bởi người có nhiều dạng khuyết tật khác nhau

Sau khi tìm hiểu FR và NFR, hãy tìm hiểu các best practice để thu thập chúng.

### Best practice thu thập yêu cầu

Thu thập FR và NFR là giai đoạn then chốt trong quá trình phát triển, đòi hỏi sự chú ý cẩn thận.

Best practice nhấn mạnh cách tiếp cận có cấu trúc và cộng tác để thu thập yêu cầu: thu hút stakeholder, dùng nhiều kỹ thuật elicitation (khơi gợi yêu cầu) và giữ linh hoạt để thích ứng với hiểu biết mới và thay đổi.

Quá trình bắt đầu bằng nhận diện stakeholder, nhận ra mọi bên quan tâm đến kết quả dự án. Thu hút các stakeholder này sớm và thường xuyên là điều tối quan trọng để khám phá trọn vẹn phổ yêu cầu và kỳ vọng.

Giao tiếp hiệu quả là xương sống của việc thu thập yêu cầu thành công. Không chỉ là nói mà còn là lắng nghe chủ động, trong đó team phát triển chú ý kỹ đến đóng góp của stakeholder, đặt câu hỏi làm rõ và khuyến khích thảo luận cởi mở để đi sâu vào yêu cầu. Các kỹ thuật như phỏng vấn, workshop và khảo sát có thể rất hữu ích trong giai đoạn này, mỗi kỹ thuật được chọn để thu thập yêu cầu dựa trên bối cảnh dự án và sở thích của stakeholder.

Ghi lại yêu cầu chính xác cũng quan trọng không kém. Use case, user story và đặc tả chức năng cung cấp khung để nắm bắt FR một cách có cấu trúc. Hãy nêu tiêu chí rõ ràng, đo được cho yêu cầu để việc test và validate dễ hơn. Các tài liệu này nên dễ tiếp cận, dễ hiểu với cả thành viên kỹ thuật lẫn stakeholder phi kỹ thuật, bảo đảm hiểu chung xuyên suốt. Bằng cách tận dụng use case, user story, đặc tả chức năng và bảo đảm tài liệu rõ ràng, đo được, dễ tiếp cận, team phát triển có thể tạo nền móng vững chắc để xây hệ thống đáp ứng nhu cầu người dùng và đạt mục tiêu dự án.

Khi yêu cầu được thu thập, cần xếp ưu tiên để xử lý ràng buộc về thời gian, ngân sách và nguồn lực.

Việc validate và verify yêu cầu nên diễn ra liên tục. Các buổi review với stakeholder là cơ hội xác nhận yêu cầu đã ghi khớp với kỳ vọng của họ và mục tiêu dự án. Quá trình review lặp này giúp bắt sớm những hiểu lầm hay yêu cầu còn thiếu, khi chúng dễ xử lý hơn. Áp dụng tư duy agile có thể tăng sự linh hoạt và khả năng phản ứng với thay đổi. Trong tình huống yêu cầu có thể đổi theo thời gian, phát triển lặp cho phép team điều chỉnh phương pháp dựa trên phản hồi và những bài học mới thu được trong suốt dự án.

Cuối cùng, một bộ công cụ cộng tác có thể hỗ trợ quá trình thu thập yêu cầu bằng cách tạo điều kiện ghi chép, giao tiếp và theo dõi thay đổi. Công cụ cung cấp cộng tác thời gian thực, version control và tích hợp với các công cụ phát triển khác có thể tinh gọn workflow và giữ mọi người đồng bộ.

### Thách thức khi thu thập và quản lý yêu cầu

Lèo lái qua sự phức tạp của việc thu thập, quản lý yêu cầu đầy rẫy cạm bẫy và thách thức có thể ảnh hưởng đáng kể đến thành công dự án.

Một trong những vấn đề phổ biến nhất là xử lý yêu cầu mơ hồ hoặc không đầy đủ. Stakeholder có thể có tầm nhìn rõ ở mức cao về nhu cầu của mình nhưng không cung cấp được những yêu cầu chi tiết, khả thi cần thiết cho việc phát triển chính xác. Khoảng cách này có thể dẫn đến hiểu lầm, đánh giá thấp phạm vi dự án và những lỗ hổng trong sản phẩm cuối không đáp ứng kỳ vọng người dùng. Thách thức này càng nặng thêm do bản chất luôn biến đổi của yêu cầu. Khi dự án tiến triển, tầm nhìn và nhu cầu của stakeholder cũng có thể đổi, chịu ảnh hưởng bởi điều kiện thị trường thay đổi, áp lực cạnh tranh mới xuất hiện hay hiểu biết mới về nhu cầu người dùng. Những yêu cầu tiến hóa này có thể phá vỡ kế hoạch dự án được vạch cẩn thận, dẫn đến vượt cả thời gian lẫn ngân sách khi team phải chạy vạy thích ứng.

Giao tiếp, hay thiếu giao tiếp, là một rào cản quan trọng khác. Giao tiếp sai hoặc không đủ giữa stakeholder, lập trình viên và project manager có thể tạo tình huống yêu cầu không được hiểu hay nắm bắt rõ ràng. Sự đứt kết nối này có thể cho ra sản phẩm không đáp ứng được các nhu cầu cốt lõi mà nó được định để giải quyết.

Một khía cạnh khác thường bị bỏ qua là cân nhắc NFR. Các yêu cầu này, mô tả hệ thống vận hành thế nào hơn là nó làm gì, rất quan trọng để bảo đảm tính khả thi và thành công của hệ thống trong thực tế. Chúng thường cần được chú ý nhiều hơn khi thu thập yêu cầu, nếu không sẽ dẫn đến hệ thống có thể đạt đặc tả chức năng nhưng thiếu sự hài lòng của người dùng hay hiệu quả vận hành.

**Gold plating**, tức thêm tính năng hay cải tiến mà stakeholder không trực tiếp yêu cầu hoặc không mang lại giá trị rõ ràng, có thể làm dự án trật bánh. Nỗ lực thiện ý nhưng lạc hướng nhằm vượt kỳ vọng này có thể ngốn nguồn lực quý, kéo dài thời gian phát triển và đưa vào độ phức tạp làm khó việc bảo trì và mở rộng về sau.

> **Lưu ý**
>
> **Gold plating** là việc thêm các tính năng, chức năng hay sự trau chuốt ngoài lề vào hệ thống phần mềm mà đặc tả hoặc yêu cầu dự án không đòi hỏi.

Cuối cùng, scope creep là thách thức muôn thuở. Phạm vi dự án phình dần, thường không kèm tăng nguồn lực, thời gian và ngân sách, có thể gây căng thẳng lớn cho dự án, làm loãng trọng tâm và đe dọa việc hoàn thành thành công. Qua thêm tính năng, mở rộng mục tiêu hay hiện thực phức tạp hơn, scope creep có thể biến một dự án khả thi thành không quản lý nổi.

Những cạm bẫy và thách thức này cho thấy tầm quan trọng then chốt của các thực hành thu thập và quản lý yêu cầu vững chắc. Giải quyết chúng đòi hỏi nỗ lực phối hợp để cải thiện giao tiếp với stakeholder, tập trung vào FR và NFR, quản lý thay đổi hiệu quả và đề phòng feature creep không cần thiết. Bằng cách nhận ra và chủ động quản lý những thách thức chung này, team dự án có thể tăng cơ hội bàn giao giải pháp thành công và có tác động.

### Phương pháp agile

**Phương pháp agile** đã định hình lại đáng kể bức tranh phát triển phần mềm, đặc biệt là cách các team tiếp cận và quản lý FR, NFR. Khác với mô hình waterfall truyền thống, coi thu thập yêu cầu là giai đoạn đi trước thiết kế và hiện thực, agile chủ trương cách tiếp cận lặp, cộng tác và linh hoạt hơn. Sự chuyển đổi mô thức này ảnh hưởng đến cả quy trình lẫn tư duy của team khi xử lý yêu cầu trong suốt vòng đời phát triển. Cốt lõi của agile là bàn giao giá trị cho khách hàng sớm và liên tục. Điều này đạt được bằng cách chia dự án thành các đơn vị công việc vừa sức, gọi là **iteration** hay **sprint**, mỗi đơn vị cho ra một phần gia tăng sản phẩm có thể phát hành. FR và NFR được thu thập, xếp ưu tiên và tinh chỉnh đúng lúc (just in time), bám sát chu kỳ lặp này. Agile nhấn mạnh các nguyên tắc sau:

- **Cộng tác hơn tài liệu**: Agile nhấn mạnh giao tiếp và cộng tác trực tiếp giữa các team liên chức năng và với stakeholder. Tuy không coi nhẹ tài liệu đầy đủ, như tài liệu **software requirements specification** (**SRS**) truyền thống, team agile ưu tiên phần mềm chạy được hơn giấy tờ chi li. FR và NFR thường được ghi thành user story hoặc feature trong product backlog, một tài liệu sống thay đổi và lớn lên theo tiến độ dự án.
- **Elicit yêu cầu liên tục**: Trong agile, thu thập yêu cầu không phải hoạt động một lần mà là quá trình liên tục. Product backlog được cập nhật và tinh chỉnh khi team hiểu thêm về nhu cầu người dùng và bối cảnh dự án. Khả năng thích ứng này cho phép đưa vào phản hồi từ các iteration trước, điều kiện thị trường thay đổi hay cơ hội công nghệ mới, bảo đảm sản phẩm bám sát điều người dùng cần và doanh nghiệp muốn đạt.
- **Xếp ưu tiên và linh hoạt**: Agile đưa vào một khung xếp ưu tiên động để quản lý yêu cầu. Team thường xuyên xếp ưu tiên product backlog, bảo đảm yêu cầu giá trị và khẩn cấp nhất được xử lý trước. Sự linh hoạt này cho phép team agile ứng phó thay đổi mà không làm trật bánh dự án, trái với cách quản lý phạm vi cứng nhắc ở các cách tiếp cận truyền thống.
- **Sự tham gia của khách hàng**: Thực hành agile khuyến khích khách hàng tham gia sớm và thường xuyên. Bằng cách đưa khách hàng hoặc người dùng cuối vào việc xếp ưu tiên, các buổi review và feedback loop, team có thể bảo đảm FR và NFR khớp với kỳ vọng và nhu cầu thực của người dùng.
- **Bàn giao tăng dần và phản hồi**: Agile thúc đẩy bàn giao tăng dần các phần chức năng của dự án, cho phép team thu thập ý kiến trên phần mềm thật. Cách này kiểm chứng tính phù hợp và chất lượng của các yêu cầu đã hiện thực, giúp phát hiện sớm những yêu cầu bị hiểu sai, còn thiếu hoặc không cần thiết.

Agile chủ trương cách tiếp cận năng động, cộng tác và lấy người dùng làm trung tâm hơn để quản lý FR và NFR. Bằng cách đón nhận thay đổi, ưu tiên bàn giao giá trị và thúc đẩy sự tham gia liên tục của stakeholder, team agile có thể lèo lái hiệu quả hơn qua sự phức tạp của quản lý yêu cầu, tạo ra sản phẩm đáp ứng tốt hơn nhu cầu người dùng và thích ứng mềm mại với môi trường thay đổi.

Giờ đã quen với FR và NFR, ta biết cách thu thập và quản lý chúng, giao tiếp hiệu quả với stakeholder và dùng best practice, chiến lược để thu hút họ. Ta cũng nhận thức được các thách thức và cạm bẫy khi thu thập yêu cầu, như yêu cầu mơ hồ, nhu cầu thay đổi, giao tiếp sai và scope creep. Hãy khám phá cách ghi lại yêu cầu và kiến trúc.

## Ghi chép yêu cầu và kiến trúc

Ghi chép yêu cầu và kiến trúc là bước nền tảng trong phát triển phần mềm, bảo đảm sự rõ ràng, đồng bộ và hiểu biết giữa mọi stakeholder của dự án. Nó ghi lại một cách có hệ thống nhu cầu và đặc tả của hệ thống cùng thiết kế cấu trúc để dẫn dắt phát triển, hỗ trợ giao tiếp và làm cơ sở cho bảo trì, mở rộng về sau. Tài liệu đầy đủ đóng vai trò bản thiết kế, nêu chi tiết cần xây gì và làm thế nào để bảo đảm hiện thực thành công mục tiêu dự án.

Ngoài ra, nó giúp quản lý rủi ro bằng cách nhận diện sớm các thách thức tiềm ẩn và cung cấp điểm tham chiếu rõ ràng cho việc ra quyết định trong suốt vòng đời dự án.

### Ghi chép và quản lý yêu cầu

Ghi chép và quản lý yêu cầu là khía cạnh quan trọng của software architecture, vì nó là nền móng để xây hệ thống đáp ứng nhu cầu stakeholder. Quản lý yêu cầu hiệu quả bảo đảm sự rõ ràng, đồng bộ và traceability (khả năng truy vết) trong suốt vòng đời phát triển phần mềm. Quy trình toàn diện này gồm nhận diện, ghi chép, xếp ưu tiên, validate và quản lý yêu cầu từ lúc khởi đầu đến khi bàn giao.

Hãy đi sâu vào từng khía cạnh:

- **Identifying (nhận diện)**: Để nhận diện yêu cầu hiệu quả, điều quan trọng là nhận ra mọi stakeholder của dự án phần mềm, gồm người dùng cuối, khách hàng, business analyst, lập trình viên, tester và project manager. Sau đó, dùng các kỹ thuật elicitation, như phỏng vấn, khảo sát, workshop và quan sát, để thu thập yêu cầu của stakeholder. Ngoài ra, phân biệt FR và NFR là điều thiết yếu ở giai đoạn này.
- **Documenting (ghi chép)**: Trong thập niên 2000, **Unified Modeling Language** (**UML**) rất được ưa chuộng, và các công ty tôi tư vấn hoặc làm việc cùng đều dựa vào tài liệu use case để ghi yêu cầu. Tuy nhiên, ngày nay phương pháp agile đã phổ biến ở hầu hết công ty. Do đó, user story nổi lên như phương tiện chính để mô tả yêu cầu trong bức tranh phát triển phần mềm hiện nay.
- **Prioritizing (xếp ưu tiên)**: Có nhiều kỹ thuật xếp ưu tiên yêu cầu, trong đó ba cách đáng chú ý. Thứ nhất, xét theo độ quan trọng và giá trị kinh doanh, phương pháp Moscow chia yêu cầu thành các nhóm must-have, should-have, could-have và will-not-have. Thứ hai, mô hình Kano phân yêu cầu thành các loại essential, performance và delighter, giúp đánh giá tác động của chúng đến sự hài lòng khách hàng. Cuối cùng, phân tích cost-benefit đánh giá chi phí và lợi ích gắn với từng yêu cầu, cho phép quyết định ưu tiên có cơ sở.
- **Validating (kiểm chứng)**: Để bảo đảm validate yêu cầu kỹ lưỡng và lấy phản hồi sớm, điều thiết yếu là làm prototype hoặc mockup cho stakeholder xem ở giai đoạn đầu phát triển. Ngoài ra, peer review và kiểm tra tài liệu yêu cầu giúp phát hiện mâu thuẫn, mơ hồ và thiếu sót, thúc đẩy sự rõ ràng và đồng bộ trong team. Hơn nữa, định nghĩa acceptance criteria rõ ràng cho từng yêu cầu giúp validate khách quan và tinh gọn quá trình acceptance testing, bảo đảm sản phẩm cuối đáp ứng kỳ vọng của stakeholder.
- **Managing (quản lý)**: Để tinh gọn quản lý yêu cầu, điều quan trọng là thiết lập quy trình chính thức xử lý thay đổi, gồm ghi nhận change request, đánh giá tác động và xin phê duyệt của stakeholder liên quan. Áp dụng cơ chế version control cho tài liệu yêu cầu giúp theo dõi sửa đổi và duy trì lịch sử chỉnh sửa đầy đủ. Truy vết yêu cầu liên tục trong suốt vòng đời phát triển bảo đảm chúng được cân nhắc kỹ ở các giai đoạn thiết kế, hiện thực và test. Giao tiếp hiệu quả với stakeholder nuôi dưỡng hiểu biết chung về yêu cầu và thúc đẩy nỗ lực cộng tác để hoàn thành chúng.

Công cụ là thiết yếu để hỗ trợ ta ghi chép và quản lý yêu cầu, hãy tiếp cận chúng.

### Công cụ quản lý yêu cầu

Khai thác các công cụ phần mềm chuyên dụng, như IBM Rational DOORS, Jama Connect hay Atlassian Jira, để tinh gọn quy trình elicit, ghi chép và quản lý yêu cầu. Dùng các nền tảng cộng tác, như Confluence hay Microsoft SharePoint, để thúc đẩy cộng tác thời gian thực và chia sẻ tài liệu liền mạch giữa các team phân tán. Áp dụng hệ thống version control, như Git hay Subversion, để quản lý hiệu quả thay đổi của tài liệu yêu cầu và duy trì version control trong suốt vòng đời phát triển.

Ghi chép và quản lý yêu cầu đòi hỏi chú ý kỹ đến chi tiết, giao tiếp hiệu quả và cộng tác với stakeholder. Theo cách tiếp cận có hệ thống với quản lý yêu cầu, ta có thể bảo đảm hệ thống thu được đáp ứng nhu cầu và kỳ vọng của stakeholder mà vẫn tuân thủ chuẩn chất lượng và ràng buộc dự án. Giờ hãy khám phá cách ghi lại kiến trúc.

### Ghi chép kiến trúc

Ghi chép kiến trúc của một hệ thống phần mềm là thực hành quan trọng, gồm tạo các mô tả và sơ đồ chi tiết để truyền đạt cấu trúc, component và lựa chọn thiết kế của hệ thống. Quá trình này bảo đảm mọi stakeholder hiểu kiến trúc, tạo điều kiện chia sẻ tri thức và hỗ trợ bảo trì, tiến hóa hệ thống về sau, bảo đảm tính nhất quán và giảm rủi ro.

Ngoài ra, kiến trúc được ghi chép tốt là tài liệu tham chiếu sống còn khi nâng cấp và di chuyển hệ thống, bảo đảm tính nhất quán và giảm rủi ro.

#### Ghi chép kiến trúc bằng C4 model

**C4 model** là framework để trực quan hóa kiến trúc hệ thống phần mềm bằng các sơ đồ phân cấp. Nó theo phương pháp *abstraction-first* (abstraction trước) để vẽ sơ đồ kiến trúc phần mềm, dùng các abstraction phản ánh cách nghĩ và cách xây dựng của software architect và lập trình viên. Software architect Simon Brown tạo ra nó, tập trung vào việc đơn giản hóa quá trình phức tạp của việc mô tả và truyền đạt software architecture. Nó được gọi là C4 vì bao gồm bốn mức kiến trúc: context, container, component và code, mỗi mức cho một độ chi tiết khác nhau.

#### Các abstraction

Để mô tả hiệu quả cấu trúc tĩnh của một hệ thống phần mềm, trước hết ta cần một bộ abstraction chung để phát triển ubiquitous language.

*Hình 3.4* minh họa bộ abstraction này.

![Hình 3.4. Các abstraction](images/03-understanding-the-system-context/fig-04.jpg)

*Hình 3.4. Các abstraction*

Một software system gồm một hay nhiều container, như ứng dụng và data store, chứa các component khác nhau. Các component này được hiện thực bởi một hay nhiều phần tử code, gồm class, interface, đối tượng và function. Ngoài ra, con người có thể sử dụng các software system này. Hãy đi sâu vào từng mục:

- **Person**: Đại diện cho một trong những người dùng là con người của software system, như actor, role, persona và các loại người dùng khác.
- **Software system**: Là mức trừu tượng cao nhất, được định nghĩa là thứ mang lại giá trị cho người dùng của nó, dù là con người hay không. Nó gồm hệ thống bạn đang mô hình hóa và mọi hệ thống khác mà nó phụ thuộc. Định nghĩa *software system* là thách thức do khác biệt về thuật ngữ. Hãy nghĩ nó như một dự án mà một team duy nhất chịu trách nhiệm xây dựng, bảo trì và có toàn quyền truy cập.
- **Container**: Thuật ngữ *container* ở đây không chỉ Docker container mà chỉ các ứng dụng hoặc data store phải đang chạy để software system hoạt động hiệu quả. **Container** là một runtime environment, như web server, ứng dụng, serverless application, cloud storage hoặc database.
- **Component**: **Component** là tập class hiện thực hoạt động đằng sau một interface cụ thể. Không quan trọng chúng được đóng gói vật lý thế nào, như trong artifact jar hay war. Các component chạy trong cùng không gian process khi đặt trong một container, nhấn mạnh sự phụ thuộc lẫn nhau.

#### Các mức của C4 model

Để nắm toàn diện C4 model, hãy khám phá bốn mức kiến trúc của nó:

- **Context diagram**: Sơ đồ mức cao nhất, thể hiện ranh giới hệ thống, người dùng chính và tương tác với hệ thống khác. Nó cho cái nhìn tổng quan về cách hệ thống khớp vào thế giới xung quanh, xác định các stakeholder chính và hệ thống bên ngoài tương tác với giải pháp.
- **Container diagram**: Phóng to từ context diagram, container diagram cho thấy các lựa chọn công nghệ mức cao, hệ thống được chia thành các container ra sao (ứng dụng, data store, microservice, v.v.) và các container đó tương tác thế nào. Sơ đồ này giúp ta hiểu technology stack và các phần chính của hệ thống.
- **Component diagram**: Phóng to tiếp, component diagram phân rã từng container thành các component cấu thành, cho thấy trách nhiệm được phân bổ giữa chúng ra sao. Nó làm nổi bật cấu trúc bên trong của container, mô tả chi tiết các phần của hệ thống phối hợp thế nào để xử lý thông tin và thực hiện thao tác.
- **Code diagram**: Sơ đồ chi tiết nhất, tập trung vào chi tiết hiện thực của từng component, thường biểu diễn dưới dạng class hoặc interface. Mức này có ích cho lập trình viên muốn hiểu hay sửa hệ thống ở mức code.

#### Mục đích và lợi ích

**C4 model** mô tả kiến trúc hệ thống qua các lớp; cách tiếp cận phân lớp này bảo đảm mọi người, từ lập trình viên đến lãnh đạo kinh doanh, nắm được các khía cạnh chính của hệ thống, thúc đẩy cộng tác và đồng bộ tốt hơn trong dự án. Sự đơn giản và việc dùng sơ đồ khiến nó là cách tiếp cận thực tế cho stakeholder kỹ thuật lẫn phi kỹ thuật. C4 model giúp quản lý và giảm bớt độ phức tạp của kiến trúc phần mềm, cung cấp cách đơn giản để trực quan hóa và truyền đạt kiến trúc, giúp stakeholder ra quyết định có cơ sở dễ hơn.

#### Không cần ký pháp riêng

C4 model không đòi hỏi ký pháp hay modeling language cụ thể, đặc biệt ở mức context. Bạn có thể dùng ô và đường đơn giản để biểu diễn một hệ thống, người dùng và các hệ thống khác mà nó tương tác. Với các mức chi tiết hơn, hãy cân nhắc dùng ký pháp UML, biểu diễn nhất quán và chính xác container, component và code bằng hình khối và đường nối.

### Một case study dùng C4 model

Ta sẽ áp dụng C4 model cho case study hệ thống đấu giá trực tuyến, tập trung vẽ context diagram và container diagram. Do giới hạn dung lượng và phạm vi cụ thể của dự án, ta sẽ chưa xây component diagram và code diagram ở giai đoạn này. Vui lòng truy cập website chính thức của C4 model tại [**https://c4model.com**](https://c4model.com/) để xem thêm chi tiết và ví dụ. Cách tiếp cận này cho phép ta may đo tài liệu kiến trúc theo nhu cầu dự án mà vẫn nắm toàn diện cấu trúc hệ thống ở cả mức rộng lẫn mức chi tiết.

#### Yêu cầu của hệ thống

Ta sẽ xét các user story sau khi thiết kế kiến trúc:

- Là người bán, tôi muốn đăng món hàng lên đấu giá để người đấu giá có thể đặt giá.
- Là người đấu giá, tôi muốn xem các món đã đăng để chọn món nào sẽ đặt giá.
- Là người đấu giá, tôi muốn đặt giá cho món mình quan tâm để thử mua nó.
- Là người thắng, tôi muốn thanh toán cho món đã thắng qua payment gateway an toàn để hoàn tất việc mua.
- Là hệ thống đấu giá, tôi muốn gửi thông tin giao hàng cho dịch vụ vận chuyển khi món hàng đã được trả tiền để nó được giao đến người mua.

#### System context diagram

*Hình 3.5* mô tả system context diagram, được dựng dựa trên các user story.

![Hình 3.5. System context diagram](images/03-understanding-the-system-context/fig-05.jpg)

*Hình 3.5. System context diagram*

Sơ đồ này cho cái nhìn tổng quan về tương tác của hệ thống với môi trường, cho thấy người dùng và hệ thống bên ngoài kết nối, tương tác với ứng dụng ra sao. Đây là công cụ nền tảng để hiểu kiến trúc mức cao của hệ thống, làm nổi bật các interface bên ngoài quan trọng và luồng người dùng rút ra từ user story.

#### Container diagram

*Hình 3.6* mô tả container diagram, bản phóng to của system context diagram.

![Hình 3.6. Container diagram](images/03-understanding-the-system-context/fig-06.jpg)

*Hình 3.6. Container diagram*

Container diagram vạch ra cấu trúc toàn diện của software architecture, cho thấy việc phân bổ các trách nhiệm khác nhau bên trong. Nó nhấn mạnh các giải pháp công nghệ trọng yếu được dùng và vạch rõ các đường giao tiếp giữa container. Sơ đồ rõ ràng, lấy công nghệ làm trung tâm này có giá trị cho lập trình viên và team hỗ trợ, vận hành.

> **Lưu ý**
>
> Điều thiết yếu là nhận ra không phải cả bốn mức sơ đồ đều cần thiết; với nhiều team phát triển phần mềm, chỉ system context diagram và container diagram là đủ.

Các team phát triển phần mềm dùng rộng rãi C4 model để bảo đảm mọi stakeholder, từ lập trình viên đến quản lý kinh doanh, hiểu chung về cấu trúc hệ thống. Cách tiếp cận này giúp làm rõ yêu cầu và thiết kế, duy trì kiến trúc hệ thống trong suốt vòng đời phát triển phần mềm.

## Tóm tắt

Trong chương này, chúng ta đã bàn về tầm quan trọng của system context trong software architecture. Chúng ta giải thích sự khác biệt giữa system context và software architecture, xem xét các khía cạnh của system context, như yếu tố kỹ thuật, vận hành, kinh doanh, môi trường và xã hội. Chúng ta cũng bàn cách đưa system context vào thiết kế kiến trúc và chiến lược tốt nhất để tận dụng ảnh hưởng của nó. Hơn nữa, chúng ta đề cập việc thu hút và giao tiếp với stakeholder. Chúng ta giải thích quy trình nhận diện và phân loại stakeholder, chiến lược thu hút hiệu quả, cách vượt thách thức và công cụ giao tiếp hiệu quả. Ngoài ra, chúng ta xem xét FR và NFR, làm rõ các yêu cầu này và bàn về best practice để thu thập. Chúng ta cũng đề cập các thách thức khi thu thập, quản lý yêu cầu và bàn về phương pháp agile như cách tiếp cận năng động cho quản lý yêu cầu.

Cuối cùng, chúng ta khám phá việc ghi chép yêu cầu và kiến trúc. Chúng ta phác thảo các bước quản lý yêu cầu, từ nhận diện đến quản lý, và bàn về việc ghi chép kiến trúc bằng C4 model. Chúng ta cũng giải thích mục đích, lợi ích của nó và đưa case study minh họa cách áp dụng.

Chương này đưa ra thông tin quý giá, giúp hiểu rõ software architecture và các thành phần của nó. Nó gồm những hiểu biết về yếu tố kỹ thuật, vận hành, kinh doanh, chiến lược thu hút stakeholder, giao tiếp, phương pháp agile và ví dụ thực tế để ghi chép, quản lý kiến trúc hiệu quả.

Trong ***Chương 4***, *Monolithic Architecture*, chúng ta sẽ khám phá monolithic architecture, nêu chi tiết các trường hợp dùng tối ưu và hạn chế của nó. Chương phác thảo design pattern **model-view-controller** (**MVC**) và tác động của nó đến modularity, maintainability và scalability. Chương phân biệt cấu hình stateful và stateless, hướng dẫn xây dự án monolithic với Spring Boot, Spring MVC và Spring Security dùng basic authentication. Các biện pháp bảo mật cho dữ liệu in transit và at rest được bàn đến, và chương kết thúc bằng việc nhấn mạnh tầm quan trọng của testing, gồm chiến lược unit, integration và end-to-end testing.

## Câu hỏi

1. Mục đích của việc định nghĩa system context trong software architecture là gì?
2. System context khác software architecture như thế nào?
3. Functional requirement là gì, và được nắm bắt ra sao?
4. Non-functional requirement được mô tả thế nào trong văn bản?
5. Văn bản khuyến nghị những best practice nào để quản lý yêu cầu?
6. Văn bản nói gì về công dụng của C4 model trong việc ghi chép software architecture?
