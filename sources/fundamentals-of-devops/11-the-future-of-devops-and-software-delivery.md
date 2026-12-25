# Chương 11. Tương lai của DevOps và Software Delivery

*Dự đoán thật khó, nhất là dự đoán về tương lai.*

—Niels Bohr

Trong tất cả các phần trước của cuốn sách này, bạn đã học về hiện trạng của DevOps và software delivery. Trong chương này, tôi chia sẻ suy nghĩ của mình về diện mạo có thể có của tương lai. Cố dự đoán tương lai thường là ý tồi. Nếu đoán sai — mà hầu như lúc nào cũng sai — bạn trông như kẻ ngốc. Nếu đoán đúng, ai cũng bảo ngốc đến đâu cũng thấy trước được. Dù vậy, tôi nghĩ sẽ thú vị khi kết thúc sách bằng việc khám phá các xu hướng đang nổi lên sau:

- Infrastructureless
- Generative AI
- Secure by default
- Platform engineering
- Tương lai của infrastructure code

Hãy bắt đầu với infrastructureless.

## Infrastructureless

Phần lớn lịch sử phần mềm là một quá trình chuyển dần lên các mức trừu tượng ngày càng cao. Ví dụ, đây là cái nhìn ngắn gọn, rất thiếu sót và phần lớn là sai về sự tiến hóa của các ngôn ngữ lập trình (cảm ơn [James Iry](https://oreil.ly/A89M_)):

Machine code → Assembly → FORTRAN → C → C++ → Java → Scala → Flix → ???

Ở mỗi bước trong quá trình tiến hóa này, ngôn ngữ lập trình nói chung ngày càng xa các chi tiết của kiến trúc máy tính bên dưới, nghĩa là từ bỏ một phần quyền kiểm soát để đổi lấy việc không phải lo cả những lớp vấn đề. Với mỗi lập trình viên C phàn nàn rằng Java không cho họ quản lý memory theo cách họ muốn (ví dụ bằng số học con trỏ), lại có một lập trình viên Java vui vẻ làm việc mà chẳng phải nghĩ gì đến cấp phát, giải phóng memory và buffer overflow. Và cả hai đều đúng. Khi cần kiểm soát ở mức thấp, ngôn ngữ mức thấp hơn là tuyệt; khi không cần, ngôn ngữ mức cao hơn là tuyệt.

Nhận thức then chốt là (a) bạn không cần kiểm soát mức thấp cho đa số trường hợp và (b) các cấu trúc mức cao hơn thường khiến ngôn ngữ dễ dùng hơn và tiếp cận được nhiều người hơn. Vì vậy, mỗi khi một thế hệ ngôn ngữ mức cao mới xuất hiện, một tỷ lệ lập trình viên ở lại với ngôn ngữ mức thấp (rốt cuộc, vẫn còn rất nhiều code đang được viết bằng C), nhưng dần dần, nhiều lập trình viên hơn chuyển sang ngôn ngữ mức cao hơn.

Tôi tin điều tương tự đang diễn ra trong lĩnh vực DevOps và software delivery:

Server → VM → Container → Serverless → ???

Ở mỗi giai đoạn, bạn từ bỏ quyền kiểm soát để đổi lấy việc không phải lo cả những lớp vấn đề. Ví dụ, với serverless, bạn từ bỏ quyền kiểm soát phần cứng và runtime environment, nhưng đổi lại, bạn không phải nghĩ đến lắp server vào rack, vá OS, auto scaling, auto healing, v.v. Thay vào đó, càng đi lên tầng trừu tượng, bạn càng được tập trung nhiều hơn vào miền vấn đề của riêng mình.

Công bằng mà nói, bảo rằng ngôn ngữ lập trình và software delivery tiến hóa theo đường thẳng là đơn giản hóa; thực tế lộn xộn hơn, đầy zíc zắc và tiến lui. Đôi khi chúng ta đi lùi, như [Basecamp rời cloud](https://oreil.ly/rhm2Z), chuyển từ AWS về server của chính mình. Đôi khi có thứ xuất hiện đi trước thời đại, trước khi ngành thật sự sẵn sàng, như Lisp, lần đầu xuất hiện từ những năm 1960 nhưng đến giờ mới có vẻ được ngành đón nhận dưới dạng các dialect hiện đại (ví dụ Clojure). Đôi khi có *abstraction penalty* (cái giá của trừu tượng), khi các lớp trừu tượng thêm vào làm giảm hiệu năng ở ngôn ngữ mức cao hơn (ví dụ [Ruby](https://oreil.ly/HvPY7)).

Bất chấp những bước lùi thỉnh thoảng, về lâu dài, ngành vẫn tiến lên; hay đúng hơn là leo *lên* thang trừu tượng. Cứ một công ty như Basecamp thấy tự chạy server phù hợp hơn thì sẽ có mười công ty mới thấy IaaS, PaaS và serverless phù hợp hơn. Cứ một trường hợp mà hiệu năng quan trọng đến mức bạn phải dùng ngôn ngữ mức thấp như C thì sẽ có mười trường hợp mà năng suất và độ an toàn quan trọng hơn nhiều, nên bạn chọn ngôn ngữ mức cao hơn như Java hay Python.

Điều này đưa tôi đến dự đoán về tương lai: phần lớn những gì ta coi là hạ tầng ngày nay sẽ được trừu tượng hóa mất, và trọng tâm sẽ ngày càng chuyển sang ứng dụng. Thực chất bạn sẽ nói: “Đây là đoạn code tôi muốn chạy”, và phần còn lại được lo liệu mà bạn không phải nghĩ đến. Điều này giống mô hình serverless, nên có thể nói tôi đặt cược rằng serverless — chứ không phải VM hay Kubernetes — là hướng đi tương lai của ngành, nhưng tôi nghĩ serverless mới chỉ là khởi đầu.

Nếu hiện giờ bạn dùng serverless, bạn vẫn phải nghĩ khá nhiều về hạ tầng. Ví dụ, nếu dùng AWS Lambda, bạn vẫn phải nghĩ về data center của AWS (tức region, AZ), endpoint (ví dụ Lambda function URL), caching (ví dụ CloudFront), database (ví dụ RDS), kết nối database (ví dụ RDS Proxy), networking (ví dụ VPC), v.v. Đây không phải lời chê Lambda: đó là công nghệ tuyệt vời, nhưng chúng ta vẫn đang ở những ngày đầu của serverless.

Khi serverless trưởng thành, ta sẽ coi nó, tạm gọi vậy vì chưa có thuật ngữ hay hơn, là *infrastructureless*, nơi bạn không phải nghĩ về bất kỳ hạ tầng bên dưới nào (data center, server, network, lưu trữ dữ liệu), mà có thể tập trung hoàn toàn vào ứng dụng. Tất nhiên hạ tầng vẫn tồn tại, nhưng với phần lớn trường hợp, nó sẽ được lo hoàn toàn cho bạn — một vấn đề mức thấp bạn có thể bỏ qua, trong khi tập trung vào các vấn đề mức cao hơn liên quan đến ứng dụng.

Việc tập trung vào các trừu tượng mức cao hơn và ứng dụng là chủ đề chung xuyên suốt chương này. Trong đó có generative AI, thứ có thể trở thành một trong những trừu tượng mức cao mà chúng ta dùng, như bàn tiếp theo.

## Generative AI

*Generative artificial intelligence* (GenAI) là phần mềm có thể tạo văn bản, code, hình ảnh và video, thường để đáp lại prompt, ở mức đôi khi ngang hoặc vượt khả năng con người. Bên dưới, GenAI dùng *large language model* (LLM), có khả năng trích ra pattern, cấu trúc và quan hệ thống kê từ các tập dữ liệu khổng lồ. Chứng kiến GenAI trả lời câu hỏi của bạn về gần như mọi chủ đề, viết code compile và chạy được, tạo ra hình ảnh và video ấn tượng có thể vừa đáng kinh ngạc vừa đáng sợ — khi nó hoạt động. Xem hết những thứ nó làm sai cũng khá giải trí.

Đây là lĩnh vực thay đổi cực nhanh, nên đến khi bạn đọc những dòng này, nhiều khả năng đã khác, nhưng tính đến năm 2025, một số tên tuổi lớn gồm ChatGPT, Llama, Claude, GitHub Copilot và Cursor ([danh sách đầy đủ](https://oreil.ly/V6ech)). Gần như mọi công ty lớn đều tham gia tạo model GenAI mới, còn những người khác thì tất bật tìm cách đưa GenAI vào phần mềm của mình.

Có nhiều tuyên bố hoang đường rằng GenAI sẽ thay thế hoàn toàn lập trình viên, nhưng nếu có gì thay đổi đáng kể, tôi nghĩ nhiều khả năng hơn là GenAI sẽ trở thành lớp trừu tượng mức cao tiếp theo cho lập trình. Biết đâu một ngày, thay vì viết code bằng ngôn ngữ lập trình, bạn sẽ dùng thứ gì đó giống ngôn ngữ tự nhiên hơn, được GenAI xử lý. Trong lúc đó, GenAI sẽ hoạt động giống một trợ lý viết code mạnh mẽ giúp bạn hiểu và viết code. Như mọi khi, bạn sẽ từ bỏ một phần kiểm soát, nhưng đổi lại, lập trình trở nên tiếp cận được với nhiều developer hơn, và bạn sẽ thấy năng suất tăng.

Một số người đã cho rằng GenAI có thể tăng năng suất. Một [nghiên cứu năm 2022 của GitHub](https://oreil.ly/L4uir) trên 95 developer cho rằng những người dùng GitHub Copilot hoàn thành công việc nhanh hơn 55% so với người không dùng. Dù vậy, nghiên cứu từ một công ty kiếm tiền bằng sản phẩm GenAI thì luôn nên tiếp nhận một cách dè dặt. Các nghiên cứu khác kém lạc quan hơn. Ví dụ, một [nghiên cứu năm 2024 của Uplevel](https://oreil.ly/dzkfx) trên hơn 800 developer thấy GitHub Copilot *không* mang lại mức tăng năng suất đáng kể nào — nhưng lại dẫn đến số bug nhiều hơn 41%. Một [khảo sát năm 2024 của Upwork](https://oreil.ly/F6-k0) trên hơn 2.500 người làm hợp đồng thấy 77% trong số họ cho rằng GenAI không giúp họ năng suất hơn mà chỉ làm tăng khối lượng công việc. Thực tế là các công cụ này hoàn toàn mới, chúng ta vẫn đang học cách dùng, và chưa có đủ kinh nghiệm hay nghiên cứu để biết tác động sẽ ra sao.

Dù vậy, GenAI đã cải thiện nhanh trong vài năm qua và sẽ chỉ tốt hơn, nên tôi hoàn toàn kỳ vọng sẽ có tăng năng suất — dù chỉ như một phiên bản autocomplete tốt hơn. Nếu GenAI tiếp tục tốt lên, sẽ nảy ra một câu hỏi quan trọng: GenAI sẽ đóng vai trò gì trong DevOps và software delivery? Các công cụ DevOps dùng GenAI tôi đã thấy đến nay là coding assistant có thể sinh infrastructure code — ví dụ, coding assistant đa dụng như GitHub Copilot, hoặc assistant thiết kế riêng cho infrastructure code, như Pulumi AI.

Dự đoán của tôi: coding assistant sẽ có ích hạn chế cho DevOps và software delivery. Lý do là trong DevOps và software delivery, các ưu tiên quan trọng nhất thường là security, reliability, repeatability và resiliency. Tiếc thay, đây đúng là các điểm yếu của GenAI. Cụ thể, GenAI và LLM thường gặp khó khăn với những điều sau:

- **Hallucination**: GenAI nổi tiếng với *hallucination* (ảo giác): đôi khi nó bịa ra câu trả lời trông thuyết phục nhưng sai hoặc hoàn toàn giả. Như Ian Coldwater nói, đôi khi GenAI chỉ là “mansplaining as a service” (dịch vụ giảng giải kẻ cả). Tôi từng thấy GenAI không chỉ bịa câu trả lời mà còn bịa trích dẫn giả (trỏ tới các ấn phẩm không tồn tại) và sinh code dùng những API không tồn tại.
- **Không nhất quán**: Với GenAI, các prompt gần như giống hệt nhau có thể cho ra response khác nhau. Thêm một từ khóa hơi khác ở đâu đó, thay vì nhận code chạy được, an toàn, bạn có thể nhận code hỏng có lỗ hổng nghiêm trọng. Để có kết quả tốt, bạn phải biết prompt cho đúng điệu, và prompt hôm nay chạy được có thể ngày mai không chạy khi model được cập nhật.
- **Không trích nguồn**: GenAI xây model từ lượng dữ liệu khổng lồ, nhưng không model nào tôi thấy hiện nay giữ được tham chiếu tới nguồn gốc. Nên bạn nhận một response duy nhất, chắc nịch, nhưng không biết nó đến từ đâu. Code được sinh này dựa trên thứ do chuyên gia hay người mới viết? Nó được thiết kế cho môi trường an toàn, đạt compliance, hay chỉ là thứ ai đó chắp vá cho một side project? Nó đã được thử lửa trong production nhiều năm, hay hoàn toàn mới và chưa được kiểm chứng? Điều này khác hẳn với việc dùng code từ open source hay Stack Overflow, nơi bạn có thể so sánh nhiều lựa chọn bằng nhiều tín hiệu về chất lượng và độ tin cậy (ví dụ tác giả là ai, còn ai khác đang dùng, số sao, upvote, bình luận, v.v.).

Nhiều điểm yếu trong số này có thể là cố hữu trong thiết kế của LLM, nên không rõ có sửa được không. Vì vậy, tôi sẽ lo ngại nếu để GenAI “sinh” hạ tầng cho mình. Để nó sinh một phần boilerplate có thể hữu ích, nhưng không trốn được việc bồi đắp kiến thức DevOps và software delivery (ví dụ bằng cách đọc cuốn sách này!), và tự mình làm rất nhiều việc khó nhọc để bảo đảm kết quả an toàn, đáng tin cậy, lặp lại được và có khả năng chịu lỗi.

Dù vậy, có một loại GenAI có thể tác động đáng kể đến DevOps và software delivery là *retrieval-augmented generation* (RAG). Với cách này, bạn cung cấp cho model GenAI dữ liệu bổ sung ngoài tập huấn luyện ban đầu để nó sinh response liên quan hơn, cập nhật hơn. Cụ thể, nếu bạn cung cấp cho model GenAI trạng thái hạ tầng, metric, log, event, v.v. của mình, RAG có thể giúp theo các cách sau:

- **Hiểu hạ tầng của bạn**: Bạn có thể dùng RAG để trả lời các câu hỏi như: Kubernetes cluster này được cấu hình thế nào? Chúng ta lưu Docker image ở đâu? Chúng ta có đáp ứng mọi yêu cầu SOC 2 không? Điều này đặc biệt hữu ích để đưa nhân viên mới vào việc và định hướng trong các kiến trúc lớn, phức tạp.
- **Debug**: Bạn có thể dùng RAG để hỗ trợ điều tra sự cố, hỏi những câu như: Trong 24 giờ qua, những request nào có latency cao bất thường? Trong khoảng đó ta đã thực hiện những deployment nào? Service backend nào bị ảnh hưởng? Như bạn đã thấy ở Chương 10, công cụ observability cho phép đặt các câu hỏi này, nên thay đổi chính sẽ là (a) chuyển sang giao diện ngôn ngữ tự nhiên, để bạn “chat” được với công cụ observability thay vì phải học một query language, và (b) huấn luyện model GenAI riêng trên dữ liệu DevOps và software delivery, để nó trả lời câu hỏi và đưa gợi ý một cách thông minh, thay vì bạn phải tự mò mẫm mọi thứ.
- **Phát hiện pattern**: GenAI cũng có thể hữu ích trong việc chủ động phát hiện pattern trong hạ tầng. Ví dụ, nếu đưa cho nó dữ liệu network traffic (ví dụ access log, VPC flow log), nó có thể tự phát hiện tấn công DDoS hay hacker đang cố truy cập hệ thống. Nếu đưa log và metric, nó có thể phát hiện sớm vấn đề và cảnh báo bạn trước khi gây sự cố.

Chúng ta đã bắt đầu thấy GenAI được tích hợp vào nhiều công cụ security và monitoring, như Query Assistant của Honeycomb, Datadog Bits AI và Snyk DeepCode AI ([danh sách đầy đủ](https://oreil.ly/zoxef)). Nhưng tôi vẫn thấy đây là giai đoạn rất sớm.

Tôi nghĩ tất cả các tính năng RAG này còn mạnh hơn nếu model GenAI được truy cập không chỉ dữ liệu của công ty bạn, mà cả của hàng nghìn công ty khác. Hãy nghĩ xem bao nhiêu công ty gặp các vấn đề gần như giống hệt nhau (ví dụ TLS certificate hết hạn, lỗ hổng bảo mật trong các library phổ biến, v.v.) và một model AI có thể giải quyết nhanh hơn bao nhiêu nếu nó biết cái gì thực sự hiệu quả (hay không) trong hàng nghìn tình huống tương tự. Tuy nhiên, điều này đòi hỏi model phân biệt được thông tin nên giữ riêng cho từng công ty (bạn không muốn vô tình rò rỉ dữ liệu độc quyền) và thông tin có thể chia sẻ giữa các công ty. Không rõ liệu LLM có đạt được điều này một cách đáng tin cậy không, nhưng nếu được, nó có thể giảm mạnh thời gian xử lý sự cố, và có thể giảm nhẹ nhiều vấn đề bảo mật.

Một xu hướng mới khác có thể giảm nhẹ các vấn đề bảo mật là xây các hệ thống secure by default, như bàn ở mục tiếp theo.

## Secure by Default

Năm 1854, tại một triển lãm ở Crystal Palace, London, Elisha Otis đứng trên sàn thang máy khi nó được kéo lên cao hơn năm tầng trong một giếng thang để hở, rồi đột nhiên trợ lý của ông cắt dây cáp thang máy, khiến sàn lao xuống — chỉ để dừng lại trước khi rơi quá vài inch. “An toàn cả, thưa quý ông, an toàn cả,” ông tuyên bố với đám khán giả sửng sốt. Thứ Otis trình diễn là chiếc thang máy an toàn đầu tiên trên thế giới, dựa trên một thiết kế khéo léo. Giếng thang được lót các răng kim loại, và ở mỗi bên thang máy có các chốt thò ra giếng, bám vào răng và giữ thang không di chuyển. Để thang di chuyển, bạn phải kéo các chốt vào trong thang, điều chỉ làm được bằng cách tạo đủ lực qua dây cáp. Nếu cáp đứt, các chốt sẽ bật ngay ra giếng và ngăn thang di chuyển.

Thiết kế khéo léo của Otis khiến thang máy đủ an toàn để dùng hằng ngày, mở đường cho các tòa nhà cao, nhà chọc trời và thành phố hiện đại. Thiết kế đó không chỉ khéo mà còn thể hiện một nguyên tắc kỹ thuật then chốt: nó *safe by default* (an toàn mặc định). Trạng thái mặc định của thang là không thể di chuyển, và thứ duy nhất cho phép nó di chuyển là một dây cáp *còn nguyên vẹn*. Đáng tiếc, hiện trạng của nhiều công nghệ DevOps và software delivery *không* safe by default. Ví dụ, trong nhiều công cụ và hệ thống ta dùng, các mặc định như sau:

- Giao tiếp network và lưu trữ dữ liệu không được mã hóa.
- Mọi truy cập network inbound và outbound đều được phép.
- Dependency bên thứ ba không được kiểm chứng hay cập nhật.
- Không bắt buộc mật khẩu an toàn và MFA, còn SSO cần thêm công thiết lập.
- Không có sẵn monitoring hay audit logging.

Làm mọi thứ một cách an toàn gần như lúc nào cũng đòi hỏi công sức thêm đáng kể. Tệ hơn nữa, nhiều vendor tính thêm phí cho tính năng security, đẩy SSO, RBAC, audit log và các chức năng quan trọng khác vào các gói enterprise đắt đỏ. Vì tốn thêm thời gian và nguồn lực, nhiều công ty nhỏ không đủ khả năng xây hệ thống an toàn, và nếu may mắn lớn lên thành công ty lớn, họ lại phải cố quay lại đắp những lớp bảo mật mỏng lên một nền móng vốn không an toàn.

May mắn là điều này đang bắt đầu thay đổi. Dưới đây là một vài xu hướng tích cực:

- **Shift left**: Chiến lược đưa việc kiểm thử security lên sớm hơn trong chu trình phát triển. Nó gồm cả *static application security testing* (SAST), phân tích tĩnh code để tìm lỗ hổng, và *dynamic application security testing* (DAST), tìm lỗ hổng bằng cách mô phỏng tấn công vào code đang chạy. Nhiều công cụ SAST được thiết kế cho một ngôn ngữ hay framework duy nhất, như FindBugs cho Java và Kubesec cho Kubernetes. Một số công cụ SAST cũng làm việc với nhiều ngôn ngữ và framework, như Snyk, SonarQube và Wiz ([danh sách đầy đủ](https://oreil.ly/PT7gX)). Một số công cụ tiên phong trong mảng DAST gồm Zed Attack Proxy và Invicti ([danh sách đầy đủ](https://oreil.ly/nun3Y)).
- **Supply-chain security**: Trong một *supply-chain attack*, kẻ xấu xâm phạm được một phần *supply chain* (chuỗi cung ứng) của bạn, trong thế giới phần mềm là toàn bộ phần mềm bên thứ ba bạn dựa vào (ví dụ library open source và công cụ SaaS). Trong thế giới hiện đại, đại đa số code công ty bạn dùng không do developer của bạn viết. Như bạn có thể nhớ từ Chương 4, khoảng 70% code một công ty điển hình deploy có nguồn gốc từ open source. Hacker biết điều này, nên supply-chain attack ngày càng phổ biến; chẳng hạn trong [backdoor XZ Utils](https://oreil.ly/neVod), một hacker đã lén cài được backdoor vào library `xz`, có mặt trên gần như mọi hệ thống Linux, thứ lẽ ra cho phép họ truy cập từ xa vào bất kỳ hệ thống Linux nào. Một số nỗ lực ban đầu cải thiện supply-chain security gồm dùng công cụ quét security (ví dụ các công cụ ở đoạn “Shift left” phía trên), code signing, *software bill of materials* (SBOM), tự động cập nhật và vá mọi dependency, và phát hiện secret. Một số đơn vị tiên phong trong mảng này gồm Chainguard, Mend và GitGuardian ([danh sách đầy đủ](https://oreil.ly/YOr8B)).
- **Ngôn ngữ memory-safe**: Vài năm gần đây, có một làn sóng chuyển khỏi các ngôn ngữ cũ nơi bạn quản lý memory thủ công (ví dụ C, C++) sang các ngôn ngữ hiện đại hơn bảo đảm memory safety (ví dụ Rust hoặc Go). Lý do là [vấn đề memory safety chiếm khoảng 70% toàn bộ lỗ hổng bảo mật](https://oreil.ly/-ooXP), nên chuyển sang ngôn ngữ memory-safe, khiến phần lớn các lỗ hổng này không thể xảy ra, sẽ giảm mạnh số lỗ hổng. Thách thức tất nhiên là việc này có thể đòi hỏi viết lại một lượng phần mềm khổng lồ, gồm cả toàn bộ OS và bộ công cụ của chúng, bằng ngôn ngữ mới.
- **Zero-trust networking**: Chúng ta đang dần thấy sự chuyển dịch từ mô hình castle-and-moat sang zero trust architecture, nơi mọi kết nối đều được xác thực, phân quyền và mã hóa. Xem chi tiết ở Chương 7.
- **Principle of least privilege trong app framework**: Trước đây, phần lớn app framework cho ứng dụng truy cập ngay mọi khả năng của nền tảng bên dưới, tiện nhưng nghĩa là bất kỳ lỗ hổng nào cũng có thể gây thiệt hại lớn. Nhiều app framework mới hơn theo principle of least privilege, mặc định không cấp quyền nào và yêu cầu developer xin quyền rõ ràng cho đúng chức năng họ cần, như truy cập filesystem, networking, camera, microphone, location, v.v. Đây là mô hình dùng trên phần lớn ứng dụng mobile (ví dụ Android, iOS), và trong các framework mới hơn cho ứng dụng desktop và ứng dụng trình duyệt, như Tauri và Deno ([danh sách đầy đủ](https://oreil.ly/GIycv)).

Có nhiều xu hướng tích cực, nhưng còn lâu chúng ta mới đạt secure by default. Thực ra, ta không chỉ cần đường đi mặc định an toàn, mà quan trọng không kém, đường an toàn phải là đường dễ đi. Security không chỉ là câu hỏi kỹ thuật, mà còn là câu hỏi về kinh tế và ergonomics. Một thiết kế kỹ thuật an toàn trên lý thuyết nhưng tốn quá nhiều thời gian thiết lập hoặc phức tạp đến mức không ai hiểu nổi thì thực tế không an toàn.

Mỗi khi một công ty bắt nhân viên đổi mật khẩu quá thường xuyên, với quy tắc quá rối rắm (mật khẩu phải có một chữ cái, một số, một ký tự đặc biệt, một chữ hoa, một chữ thường, một chữ Hy Lạp, một emoji, một dingbat, một điệu múa diễn giải, một nhúm muối, một nhánh húng tây), các nhân viên đó rốt cuộc chỉ viết mật khẩu lên giấy Post-it, khiến mọi người *kém* an toàn hơn. Vì vậy, ta cần các công cụ biến lựa chọn an toàn không chỉ thành mặc định mà còn thành lựa chọn dễ. Làm điều gì đó không an toàn phải là việc khó.

Một cách để có các mặc định an toàn là xây chúng vào internal developer platform của công ty, là trọng tâm của mục tiếp theo.

## Platform Engineering

Một điều tôi nhận thấy sau khi làm việc với hàng trăm công ty về thực hành DevOps và software delivery là hầu như công ty nào rốt cuộc cũng tự tạo *internal developer platform* (IDP) của riêng mình, gồm một tập workflow, công cụ và giao diện được tùy biến để đáp ứng nhu cầu công ty đó. Chúng thường được xếp lớp bên trên các công cụ sẵn có, và công ty càng lớn thì càng nhiều lớp. Ví dụ, ở phần lớn công ty lớn, developer hiếm khi dùng trực tiếp cloud (ví dụ AWS), công cụ orchestration (ví dụ Kubernetes) hay web framework (ví dụ Spring Boot); thay vào đó, họ truy cập qua một lớp web page, script, công cụ CLI và library tùy biến. Lớp này chính là IDP.

Thông thường, IDP được thiết kế cho app developer, giúp họ nhanh chóng tạo ứng dụng mới và bắt đầu lặp trên bộ công cụ và workflow công ty ưa dùng. Hãy nghĩ thế này: công ty nào cũng muốn dùng một PaaS; chỉ là họ muốn đó là PaaS *của họ*, tùy biến theo nhu cầu riêng. Đó là vai trò IDP cố đảm nhận. Vài năm gần đây, *platform engineering* trở thành thuật ngữ phổ biến cho chuyên ngành xây IDP, và đôi khi được quảng bá là người kế nhiệm DevOps, nhưng thực tế các công ty đã xây IDP hàng chục năm, rất lâu trước khi thuật ngữ DevOps, chứ đừng nói platform engineering, xuất hiện. Cái mới là sự xuất hiện của các công cụ IDP open source và thương mại có thể tái sử dụng. Một số đơn vị tiên phong trong mảng này gồm Backstage, Humanitec và OpsLevel ([danh sách đầy đủ](https://oreil.ly/McusG)).

Giấc mơ của một IDP là cung cấp cho developer một nơi tập trung duy nhất để tạo và quản lý ứng dụng cùng mọi thứ nó cần. Nó cần gì? Gần như mọi thứ bạn đã học trong cuốn sách này! Về cơ bản, bạn có thể đi từng chương để liệt kê những gì IDP nên cung cấp sẵn:

- **Hosting**: IDP nên cấu hình mọi hạ tầng ứng dụng cần ở hosting provider công ty chọn (ví dụ on-prem, IaaS, PaaS).
- **Infrastructure as code**: Toàn bộ hạ tầng nên được quản lý dưới dạng code bằng công cụ IaC công ty chọn (ví dụ Docker, Ansible, OpenTofu). Code đó nên có mặc định hợp lý, để bạn không phải viết code nào khi mới tạo ứng dụng, nhưng nếu cần tùy biến gì, bạn có thể đào vào code để sửa.
- **Orchestration**: Ứng dụng nên được cấu hình cho công cụ orchestration công ty chọn (ví dụ Kubernetes, Lambda).
- **Version, build, test**: Ứng dụng nên được thiết lập sẵn trong hệ thống version control công ty chọn, với build system công ty chọn, kèm một bộ automated test có sẵn để bạn cập nhật và phát triển.
- **CI/CD**: Ứng dụng nên được tích hợp vào CI/CD pipeline của công ty, để bạn có build, test và deployment tự động.
- **Environment**: Ứng dụng nên được cấu hình để deploy vào các environment của công ty (ví dụ dev, stage, prod).
- **Networking**: Ứng dụng nên được cấu hình cả public networking (ví dụ DNS) lẫn private networking (ví dụ VPC, service mesh).
- **Giao tiếp và lưu trữ an toàn**: Ứng dụng nên được cấu hình để mặc định mã hóa mọi dữ liệu at rest và in transit.
- **Lưu trữ dữ liệu**: Ứng dụng nên được tự động cấu hình các data store nó cần (ví dụ relational database, document store), schema migration, cùng backup và recovery.
- **Monitoring**: Ứng dụng nên được tự động instrument bằng công cụ công ty chọn cho log, metric, event và alert.

IDP nên có khả năng cho bạn tất cả những thứ này chỉ với vài cú click, qua đó bảo đảm ứng dụng đáp ứng mọi yêu cầu của công ty về security, compliance, scalability, availability, v.v. Nhờ vậy developer tập trung vào ứng dụng, còn IDP lo mọi chi tiết hạ tầng. Có lẽ IDP là con đường đưa ta tới thế giới infrastructureless (ít nhất từ góc nhìn của app developer).

Một thách thức lớn của mảng IDP là IDP không phải một công cụ đơn lẻ mà là sự chưng cất văn hóa, yêu cầu, sở thích và quy trình của công ty bạn, vốn khác nhau ở từng công ty, thậm chí từng team trong công ty. Tôi từng thấy điều tương tự nhiều năm trước với *applicant tracking system* (ATS), công ty dùng để quản lý quy trình tuyển dụng, gồm đăng tin tuyển, tìm ứng viên, nhận hồ sơ, đưa ứng viên qua pipeline phỏng vấn, v.v. Tôi đã thấy nhiều công cụ ATS ra đời qua nhiều thập kỷ, nhưng vẫn dường như chưa có tên tuổi hay cách tiếp cận nào thống trị.

Lý do ít nhất một phần là tuyển dụng cũng là sự chưng cất văn hóa, yêu cầu, sở thích và quy trình của công ty, vốn khác nhau ở mỗi công ty. Vì vậy, bất kỳ công cụ nào bạn xây để nắm bắt tất cả những thứ đó đều dễ rơi vào một trong hai cực:

- **Rất opinionated**: Công cụ áp đặt mạnh workflow và quy trình bạn nên dùng, và nếu chúng hợp nhu cầu thì trải nghiệm rất tốt, còn không thì bạn không dùng được chút nào.
- **Rất tùy biến được**: Công cụ tùy biến được rất cao, nên hỗ trợ workflow và quy trình của gần như mọi công ty, nhưng dùng phức tạp đến mức ai cũng ghét.

Tìm điểm cân bằng đúng giữa hai cực này rất khó. Phần lớn lời phàn nàn tôi nghe về các công cụ IDP hiện nay là chúng hoặc quá phức tạp hoặc không làm được thứ bạn cần. Có lẽ một cách giải thế lưỡng nan này là cung cấp một IDP opinionated theo mặc định nhưng tùy biến được bằng code, như mục tiếp theo.

## Tương lai của Infrastructure Code

Ở Chương 2, bạn đã thấy nhiều loại công cụ IaC, gồm công cụ configuration management (ví dụ Ansible), công cụ server templating (ví dụ Packer) và công cụ provisioning (ví dụ OpenTofu). Hai loại công cụ mới thú vị đang bắt đầu nổi lên và đáng chú ý: interactive playbook và infrastructure from code.

*Interactive playbook* cho phép bạn chạy code, lấy dữ liệu, vẽ đồ thị, v.v. ngay trong playbook, hơi giống [Jupyter notebook](https://jupyter.org/) cho DevOps. Ưu điểm là bạn thôi nghĩ playbook là một mớ hướng dẫn tĩnh, thường lỗi thời, trong wiki mà bạn phải làm thủ công, và bắt đầu nghĩ nó là một UI sống, tùy biến, tương tác, thiết kế để debug và soi xét các hệ thống, vấn đề cụ thể. Một số đơn vị tiên phong trong mảng này gồm RunDeck và Runme ([danh sách đầy đủ](https://oreil.ly/g4HSH)).

Nếu nhìn kỹ, bạn thậm chí có thể hình dung một bộ sưu tập playbook là một cách hiện thực IDP. Sự kết hợp giữa các “widget” tái sử dụng và khả năng lắp ráp chúng thành một UI đáp ứng nhu cầu công ty có thể là cách đạt cân bằng đúng giữa opinionated và tùy biến. Hơn nữa, bạn có thể tạo interactive playbook để quản lý infrastructure code (ví dụ một playbook cho phép chạy tương tác OpenTofu hoặc Ansible), và bản thân các playbook đôi khi được định nghĩa dưới dạng code, nên đây có thể cũng là một thoáng nhìn về tương lai của IaC.

*Infrastructure from code* (IfC) dựa trên ý tưởng rằng thay vì viết infrastructure *as* code (IaC) để định nghĩa hạ tầng cần thiết, bạn có thể tự động suy ra hạ tầng cần thiết *từ* (from) code ứng dụng. Ví dụ, nếu bạn viết một ứng dụng JavaScript trả lời HTTP request bằng cách tra dữ liệu trong relational database, công cụ IfC có thể phân tích code này và tự suy ra rằng để deploy ứng dụng này trên AWS, nó cần provision một Lambda function, một Lambda function URL và một RDS database. Một số đơn vị tiên phong trong mảng này gồm Ampt và Nitric ([danh sách đầy đủ](https://oreil.ly/plJEq)).

Một ưu điểm của IfC là tính portable, vì với một ứng dụng bất kỳ, công cụ IfC có thể tìm ra cách provision đúng hạ tầng cho bất kỳ cloud nào (ví dụ AWS, Google Cloud, Azure). Ưu điểm khác là bạn không phải nghĩ về hạ tầng chút nào; bạn chỉ tập trung vào ứng dụng, còn công cụ IfC lo mọi chi tiết hạ tầng. Có lẽ IfC là một con đường khác dẫn tới thế giới infrastructureless.

## Kết luận

Nếu đã đọc đến đây, giờ bạn đã biết — và đã tự tay thử — mọi điều cơ bản về DevOps và software delivery. Hãy xem lại chín bước trong “Sự tiến hóa của DevOps”, và nghĩ xem bạn đã thấy bao nhiêu công cụ và kỹ thuật.

Bạn đã deploy ứng dụng bằng PaaS và IaaS; quản lý infrastructure as code với Ansible, Docker, Packer và OpenTofu; orchestrate ứng dụng bằng Kubernetes và Lambda; dùng GitHub cho version control, npm làm build system và Jest cho automated testing; thiết lập CI/CD pipeline trong GitHub Actions; chia deployment thành nhiều environment, library và microservice; thiết lập DNS trong Route 53, VPC trên AWS và service mesh với Istio; bảo vệ giao tiếp bằng TLS và dữ liệu bằng AES; deploy PostgreSQL với read replica trên RDS và quản lý schema migration bằng Knex.js; và dùng CloudWatch cho log aggregation, metric, dashboard và alert.

Phù! Nhiều thật. Hãy tự khen mình một cái. Bạn xong rồi!

Dù vậy, tôi hy vọng một trong những điều bạn học được dọc đường là phần mềm chưa xong khi code chạy trên máy bạn, khi ai đó bảo “ship it” trong code review, hay khi bạn kéo ticket Jira sang cột “done”. Phần mềm không bao giờ xong. Nó là một thực thể sống, biết thở, và DevOps cùng software delivery xoay quanh việc làm sao giữ cho thực thể ấy sống và lớn lên. Nên khi tôi bảo bạn xong rồi, tôi chưa hoàn toàn thành thật. Sự thật là bạn mới chỉ bắt đầu!

Vậy đây là kết thúc cuốn sách nhưng là khởi đầu hành trình của bạn. Để học thêm về DevOps và software delivery, xem [danh sách đọc đề xuất trên website của sách](https://www.fundamentals-of-devops.com/#outline) để đi sâu vào các chủ đề trong từng chương. Nếu có góp ý hay câu hỏi, tôi rất mong nhận được tại jim@ybrikman.com. Cảm ơn bạn đã đọc!
