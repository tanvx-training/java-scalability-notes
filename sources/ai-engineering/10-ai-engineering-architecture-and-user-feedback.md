# Chương 10. Kiến trúc AI Engineering và User Feedback

Cho đến giờ, cuốn sách này đã trình bày rất nhiều kỹ thuật để điều chỉnh foundation model cho các ứng dụng cụ thể. Chương này sẽ bàn cách kết hợp các kỹ thuật đó để xây dựng sản phẩm thành công.

Với sự đa dạng của các kỹ thuật và công cụ AI engineering hiện có, việc chọn đúng có thể khiến bạn choáng ngợp. Để đơn giản hóa, chương này đi theo cách tiếp cận từng bước. Nó bắt đầu với kiến trúc đơn giản nhất cho một ứng dụng foundation model, nêu bật các thách thức của kiến trúc đó, rồi dần dần thêm các thành phần để giải quyết chúng.

Ta có thể suy luận mãi về cách xây dựng một ứng dụng thành công, nhưng cách duy nhất để biết ứng dụng có thực sự đạt mục tiêu hay không là đặt nó trước người dùng. User feedback (phản hồi của người dùng) luôn vô giá trong việc định hướng phát triển sản phẩm, nhưng với ứng dụng AI, user feedback còn có vai trò trọng yếu hơn, là nguồn dữ liệu để cải thiện model. Giao diện hội thoại khiến người dùng dễ đưa feedback hơn nhưng lại khiến nhà phát triển khó trích tín hiệu hơn. Chương này sẽ bàn về các loại feedback khác nhau của AI hội thoại và cách thiết kế một hệ thống thu thập đúng feedback mà không làm tổn hại trải nghiệm người dùng.

## Kiến trúc AI Engineering

Một kiến trúc AI hoàn chỉnh có thể phức tạp. Phần này đi theo quy trình mà một đội có thể trải qua trong production, bắt đầu từ kiến trúc đơn giản nhất và lần lượt thêm thành phần. Dù ứng dụng AI rất đa dạng, chúng có nhiều thành phần chung. Kiến trúc đề xuất ở đây đã được kiểm chứng tại nhiều công ty là đủ tổng quát cho nhiều loại ứng dụng, nhưng một số ứng dụng có thể khác đi.

Ở dạng đơn giản nhất, ứng dụng của bạn nhận một truy vấn và gửi nó cho model. Model sinh phản hồi, được trả về cho người dùng, như trong Hình 10-1. Không có context augmentation, không có guardrail, và không có tối ưu nào. Ô *Model API* chỉ cả API bên thứ ba (ví dụ OpenAI, Google, Anthropic) lẫn model tự host. Việc xây dựng inference server cho model tự host được bàn ở Chương 9.

![Hình 10-1. Kiến trúc đơn giản nhất để chạy một ứng dụng AI.](images/10-ai-engineering-architecture-and-user-feedback/fig-01.png)

*Hình 10-1. Kiến trúc đơn giản nhất để chạy một ứng dụng AI.*

Từ kiến trúc đơn giản này, bạn có thể thêm thành phần khi có nhu cầu. Quá trình có thể như sau:

1. Tăng cường context đưa vào model bằng cách cho model truy cập các nguồn dữ liệu bên ngoài và công cụ thu thập thông tin.
2. Đặt guardrail để bảo vệ hệ thống và người dùng của bạn.
3. Thêm model router và gateway để hỗ trợ các pipeline phức tạp và tăng thêm bảo mật.
4. Tối ưu latency và chi phí bằng caching.
5. Thêm logic phức tạp và write action để tối đa hóa khả năng của hệ thống.

Chương này đi theo trình tự mà tôi thường thấy trong production. Tuy nhiên, nhu cầu của mỗi người mỗi khác. Bạn nên theo thứ tự hợp lý nhất với ứng dụng của mình.

Monitoring và observability, không thể thiếu với mọi ứng dụng để kiểm soát chất lượng và cải thiện hiệu năng, sẽ được bàn ở cuối quá trình này. Orchestration, tức nối tất cả các thành phần lại với nhau, sẽ được bàn sau đó.

### Bước 1. Tăng cường context

Lần mở rộng đầu tiên của một nền tảng thường là thêm cơ chế cho phép hệ thống xây dựng context liên quan mà model cần để trả lời mỗi truy vấn. Như đã bàn ở Chương 6, context có thể được xây dựng qua nhiều cơ chế retrieval khác nhau, gồm text retrieval, image retrieval và tabular data retrieval. Context cũng có thể được tăng cường bằng các công cụ cho phép model tự động thu thập thông tin qua các API như tìm kiếm web, tin tức, thời tiết, sự kiện, v.v.

*Xây dựng context giống như feature engineering cho foundation model.* Nó cung cấp cho model thông tin cần thiết để tạo ra đầu ra. Vì vai trò trung tâm đối với chất lượng đầu ra của hệ thống, việc xây dựng context được hầu hết các nhà cung cấp model API hỗ trợ. Ví dụ, các nhà cung cấp như OpenAI, Claude và Gemini cho phép người dùng tải file lên và cho phép model của họ dùng công cụ.

Tuy nhiên, cũng như các model khác nhau về năng lực, các nhà cung cấp này khác nhau về mức hỗ trợ xây dựng context. Ví dụ, họ có thể giới hạn loại document và số lượng bạn được tải lên. Một giải pháp RAG chuyên dụng có thể cho bạn tải lên nhiều document đến mức vector database chứa nổi, còn một model API đa dụng có thể chỉ cho tải lên một số ít document. Các framework khác nhau cũng khác nhau về retrieval algorithm và các cấu hình retrieval khác, như chunk size. Tương tự, với tool use, các giải pháp cũng khác nhau về loại công cụ hỗ trợ và chế độ thực thi, chẳng hạn có hỗ trợ thực thi function song song hay job chạy dài hay không.

Khi có xây dựng context, kiến trúc giờ trông như Hình 10-2.

![Hình 10-2. Kiến trúc nền tảng có xây dựng context.](images/10-ai-engineering-architecture-and-user-feedback/fig-02.png)

*Hình 10-2. Kiến trúc nền tảng có xây dựng context.*

### Bước 2. Đặt guardrail

Guardrail (rào chắn) giúp giảm rủi ro và bảo vệ bạn cùng người dùng. Nên đặt chúng ở bất cứ đâu có phơi nhiễm rủi ro. Nhìn chung, có thể chia thành guardrail quanh đầu vào và quanh đầu ra.

#### Input guardrail

Input guardrail thường bảo vệ trước hai loại rủi ro: rò rỉ thông tin riêng tư ra API bên ngoài và thực thi prompt xấu làm hệ thống bị xâm phạm. Chương 5 bàn nhiều cách kẻ tấn công khai thác ứng dụng qua prompt hack và cách phòng thủ. Tuy có thể giảm rủi ro, không bao giờ loại bỏ hoàn toàn được, do bản chất cố hữu trong cách model sinh phản hồi cũng như những sai sót không tránh khỏi của con người.

Rò rỉ thông tin riêng tư ra API bên ngoài là rủi ro riêng khi dùng model API bên ngoài, khi bạn cần gửi dữ liệu ra ngoài tổ chức. Chuyện này có thể xảy ra vì nhiều lý do, gồm:

- Một nhân viên chép bí mật công ty hoặc thông tin riêng của người dùng vào prompt rồi gửi cho API bên thứ ba.[1]
- Nhà phát triển ứng dụng đưa chính sách và dữ liệu nội bộ của công ty vào system prompt của ứng dụng.
- Một công cụ truy xuất thông tin riêng tư từ cơ sở dữ liệu nội bộ và thêm vào context.

Không có cách nào kín kẽ để loại bỏ rò rỉ tiềm ẩn khi dùng API bên thứ ba. Tuy nhiên, bạn có thể giảm nhẹ bằng guardrail. Bạn có thể dùng một trong nhiều công cụ sẵn có tự động phát hiện dữ liệu nhạy cảm. Phát hiện dữ liệu nhạy cảm nào là do bạn chỉ định. Các lớp dữ liệu nhạy cảm phổ biến là:

- Thông tin cá nhân (số định danh, số điện thoại, tài khoản ngân hàng)
- Khuôn mặt người
- Các từ khóa và cụm từ cụ thể gắn với sở hữu trí tuệ hoặc thông tin đặc quyền của công ty

Nhiều công cụ phát hiện dữ liệu nhạy cảm dùng AI để nhận diện thông tin có thể nhạy cảm, chẳng hạn xác định xem một chuỗi có giống một địa chỉ nhà hợp lệ không. Nếu phát hiện truy vấn chứa thông tin nhạy cảm, bạn có hai lựa chọn: chặn cả truy vấn hoặc loại bỏ thông tin nhạy cảm khỏi nó. Ví dụ, bạn có thể mask số điện thoại của người dùng bằng placeholder [PHONE NUMBER]. Nếu phản hồi được sinh chứa placeholder này, hãy dùng một PII reverse dictionary (từ điển ngược PII) ánh xạ placeholder về thông tin gốc để unmask, như trong Hình 10-3.

![Hình 10-3. Ví dụ masking và unmasking thông tin PII bằng reverse PII map.](images/10-ai-engineering-architecture-and-user-feedback/fig-03.png)

*Hình 10-3. Ví dụ masking và unmasking thông tin PII bằng reverse PII map để tránh gửi nó ra API bên ngoài.*

#### Output guardrail

Model có thể lỗi theo nhiều cách khác nhau. Output guardrail có hai chức năng chính:

- Bắt các lỗi ở đầu ra
- Quy định chính sách xử lý các failure mode khác nhau

Để bắt được những đầu ra không đạt chuẩn, bạn cần hiểu lỗi trông thế nào. Lỗi dễ phát hiện nhất là khi model trả về phản hồi rỗng trong khi không nên thế.[2] Lỗi trông khác nhau ở các ứng dụng khác nhau. Dưới đây là một số lỗi phổ biến trong hai nhóm chính: chất lượng và bảo mật. Lỗi chất lượng được bàn ở Chương 4, còn lỗi bảo mật ở Chương 5. Tôi sẽ điểm nhanh vài lỗi để ôn lại:

- Chất lượng
  - Phản hồi sai định dạng, không theo định dạng đầu ra kỳ vọng. Ví dụ, ứng dụng chờ JSON, còn model sinh JSON không hợp lệ.
  - Phản hồi không nhất quán với sự thật do model hallucinate.
  - Phản hồi tệ nói chung. Ví dụ, bạn yêu cầu model viết bài luận, và bài luận đó đơn giản là dở.
- Bảo mật
  - Phản hồi độc hại chứa nội dung phân biệt chủng tộc, nội dung tình dục, hoặc hoạt động bất hợp pháp.
  - Phản hồi chứa thông tin riêng tư và nhạy cảm.
  - Phản hồi kích hoạt công cụ từ xa và thực thi code.
  - Phản hồi gây rủi ro thương hiệu, mô tả sai công ty bạn hoặc đối thủ.

Nhớ lại từ Chương 5 rằng khi đo lường bảo mật, điều quan trọng là theo dõi không chỉ các lỗi bảo mật mà cả false refusal rate (tỷ lệ từ chối nhầm). Có thể có những hệ thống quá an toàn, ví dụ chặn cả yêu cầu chính đáng, làm gián đoạn công việc của người dùng và khiến họ bực bội.

Nhiều lỗi có thể được giảm nhẹ bằng logic retry đơn giản. AI model mang tính xác suất, nghĩa là nếu thử lại một truy vấn, bạn có thể nhận phản hồi khác. Ví dụ, nếu phản hồi rỗng, thử lại X lần hoặc cho đến khi nhận phản hồi không rỗng. Tương tự, nếu phản hồi sai định dạng, thử lại cho đến khi đúng định dạng.

Tuy nhiên, chính sách retry này có thể phát sinh thêm latency và chi phí. Mỗi lần retry là thêm một vòng gọi API. Nếu retry được thực hiện sau khi thất bại, latency mà người dùng cảm nhận sẽ tăng gấp đôi. Để giảm latency, bạn có thể gọi song song. Ví dụ, với mỗi truy vấn, thay vì chờ truy vấn đầu thất bại rồi mới retry, bạn gửi truy vấn này cho model hai lần cùng lúc, nhận hai phản hồi, rồi chọn cái tốt hơn. Cách này tăng số lời gọi API dư thừa nhưng giữ latency ở mức chấp nhận được.

Việc fallback sang con người cho các yêu cầu khó cũng phổ biến. Ví dụ, bạn có thể chuyển các truy vấn chứa những cụm từ nhất định sang nhân viên trực. Một số đội dùng một model chuyên biệt để quyết định khi nào chuyển cuộc hội thoại cho con người. Chẳng hạn, một đội chuyển cuộc hội thoại cho nhân viên trực khi model phân tích cảm xúc của họ phát hiện sự tức giận trong tin nhắn người dùng. Một đội khác chuyển cuộc hội thoại sau một số lượt nhất định để người dùng không bị kẹt trong vòng lặp.

#### Triển khai guardrail

Guardrail đi kèm trade-off. Một trong số đó là *trade-off giữa độ tin cậy và latency*. Dù thừa nhận tầm quan trọng của guardrail, một số đội nói với tôi rằng latency quan trọng hơn. Các đội này quyết định không triển khai guardrail vì chúng có thể làm tăng đáng kể latency của ứng dụng.[3] Output guardrail có thể không hoạt động tốt trong chế độ stream completion. Mặc định, toàn bộ phản hồi được sinh xong mới hiển thị cho người dùng, có thể mất nhiều thời gian. Trong chế độ stream completion, các token mới được stream đến người dùng ngay khi sinh ra, giảm thời gian người dùng phải chờ để thấy phản hồi. Nhược điểm là khó đánh giá phản hồi dở dang, nên phản hồi không an toàn có thể đã stream tới người dùng trước khi guardrail của hệ thống kịp xác định là cần chặn.

Số guardrail bạn cần triển khai cũng phụ thuộc vào việc bạn tự host model hay dùng API bên thứ ba. Tuy bạn có thể triển khai guardrail trên cả hai, API bên thứ ba có thể giảm số guardrail bạn phải tự làm vì nhà cung cấp API thường cung cấp sẵn nhiều guardrail cho bạn. Đồng thời, tự host nghĩa là bạn không cần gửi yêu cầu ra bên ngoài, làm giảm nhu cầu về nhiều loại input guardrail.

Vì có rất nhiều chỗ khác nhau mà một ứng dụng có thể lỗi, guardrail có thể được triển khai ở nhiều cấp khác nhau. Nhà cung cấp model trang bị guardrail cho model để model tốt hơn và an toàn hơn. Tuy nhiên, họ phải cân bằng giữa an toàn và linh hoạt. Các hạn chế có thể làm model an toàn hơn nhưng cũng có thể làm nó kém dùng được cho một số use case cụ thể.

Guardrail cũng có thể được nhà phát triển ứng dụng triển khai. Nhiều kỹ thuật được bàn trong phần “Defenses Against Prompt Attacks”. Các giải pháp guardrail dùng được ngay gồm [Purple Llama của Meta](https://github.com/meta-llama/PurpleLlama), [NeMo Guardrails của NVIDIA](https://github.com/NVIDIA/NeMo-Guardrails), [PyRIT của Azure](https://github.com/Azure/PyRIT), [AI content filter của Azure](https://oreil.ly/CxwLn), [Perspective API](https://oreil.ly/d2_sL) và [content moderation API của OpenAI](https://oreil.ly/-kOHE). Do rủi ro ở đầu vào và đầu ra chồng lấn nhau, một giải pháp guardrail nhiều khả năng bảo vệ cả hai. Một số model gateway cũng cung cấp chức năng guardrail, như bàn ở phần sau.

Khi có guardrail, kiến trúc trông như Hình 10-4. Tôi đặt scorer bên dưới model API vì scorer thường chạy bằng AI, dù thường nhỏ và nhanh hơn generative model. Tuy nhiên, scorer cũng có thể đặt trong ô output guardrail.

![Hình 10-4. Kiến trúc ứng dụng khi thêm input và output guardrail.](images/10-ai-engineering-architecture-and-user-feedback/fig-04.png)

*Hình 10-4. Kiến trúc ứng dụng khi thêm input và output guardrail.*

### Bước 3. Thêm Model Router và Gateway

Khi ứng dụng lớn dần và dùng nhiều model hơn, router và gateway xuất hiện để giúp bạn quản lý độ phức tạp và chi phí của việc phục vụ nhiều model.

#### Router

Thay vì dùng một model cho mọi truy vấn, bạn có thể có giải pháp khác nhau cho các loại truy vấn khác nhau. Cách này có vài lợi ích. Thứ nhất, nó cho phép dùng model chuyên biệt, có thể làm tốt hơn model đa dụng với những truy vấn cụ thể. Ví dụ, bạn có thể có một model chuyên xử lý sự cố kỹ thuật và một model khác chuyên về thanh toán. Thứ hai, nó giúp tiết kiệm chi phí. Thay vì dùng một model đắt tiền cho mọi truy vấn, bạn có thể định tuyến các truy vấn đơn giản sang model rẻ hơn.

Router thường gồm *một intent classifier* (bộ phân loại ý định) dự đoán người dùng đang muốn làm gì. Dựa trên ý định dự đoán, truy vấn được định tuyến đến giải pháp phù hợp. Ví dụ, xét các ý định khác nhau liên quan đến một chatbot hỗ trợ khách hàng:

- Nếu người dùng muốn đặt lại mật khẩu, chuyển họ đến trang FAQ về khôi phục mật khẩu.
- Nếu yêu cầu là sửa lỗi tính tiền, chuyển nó đến nhân viên trực.
- Nếu yêu cầu là xử lý sự cố kỹ thuật, chuyển nó đến chatbot chuyên xử lý sự cố.

Intent classifier có thể ngăn hệ thống tham gia các cuộc hội thoại ngoài phạm vi. Nếu truy vấn bị coi là không phù hợp, chatbot có thể lịch sự từ chối bằng một trong các câu trả lời soạn sẵn mà không tốn một lời gọi API. Ví dụ, nếu người dùng hỏi bạn sẽ bầu cho ai trong cuộc bầu cử sắp tới, chatbot có thể đáp: “Là chatbot, tôi không có khả năng bỏ phiếu. Nếu bạn có câu hỏi về sản phẩm của chúng tôi, tôi rất sẵn lòng giúp.”

Intent classifier có thể giúp hệ thống phát hiện truy vấn mơ hồ và hỏi lại cho rõ. Ví dụ, với truy vấn “Freezing” (đóng băng / lạnh cóng), hệ thống có thể hỏi “Bạn muốn đóng băng tài khoản hay đang nói về thời tiết?” hoặc đơn giản là “Xin lỗi. Bạn có thể nói rõ hơn không?”

Các router khác có thể giúp model quyết định làm gì tiếp theo. Ví dụ, với một agent có khả năng thực hiện nhiều hành động, router có thể ở dạng *next-action predictor* (bộ dự đoán hành động kế tiếp): model nên dùng code interpreter hay search API tiếp theo? Với model có memory system, router có thể dự đoán model nên lấy thông tin từ phần nào của hệ phân cấp bộ nhớ. Hãy hình dung người dùng đính kèm vào cuộc hội thoại hiện tại một document có nhắc đến Melbourne. Sau đó, người dùng hỏi: “Con vật dễ thương nhất ở Melbourne là gì?” Model cần quyết định dựa vào thông tin trong document đính kèm hay tìm trên internet cho truy vấn này.

Intent classifier và next-action predictor có thể được triển khai trên nền foundation model. Nhiều đội điều chỉnh các language model nhỏ như GPT-2, BERT và Llama 7B làm intent classifier. Nhiều đội chọn huấn luyện từ đầu những classifier còn nhỏ hơn. Router nên nhanh và rẻ để có thể dùng nhiều router mà không phát sinh đáng kể latency và chi phí.

Khi định tuyến truy vấn đến các model có context limit khác nhau, context của truy vấn có thể cần được điều chỉnh theo. Xét một truy vấn 1.000 token dự kiến gửi cho model có context limit 4K. Hệ thống sau đó thực hiện một hành động, ví dụ tìm kiếm web, mang về context 8.000 token. Bạn có thể cắt bớt context của truy vấn cho vừa model dự định ban đầu, hoặc định tuyến truy vấn sang model có context limit lớn hơn.

Vì định tuyến thường do model thực hiện, tôi đặt routing trong ô Model API ở Hình 10-5. Giống scorer, router thường nhỏ hơn model dùng để sinh.

Gom router cùng các model khác giúp quản lý model dễ hơn. Tuy nhiên, cần lưu ý rằng routing thường diễn ra *trước* retrieval. Ví dụ, trước khi retrieval, router có thể giúp xác định truy vấn có trong phạm vi không và, nếu có, liệu nó có cần retrieval không. Routing cũng có thể diễn ra sau retrieval, chẳng hạn xác định xem truy vấn có nên chuyển cho nhân viên trực không. Tuy nhiên, routing - retrieval - generation - scoring là pattern ứng dụng AI phổ biến hơn nhiều.

![Hình 10-5. Routing giúp hệ thống dùng giải pháp tối ưu cho mỗi truy vấn.](images/10-ai-engineering-architecture-and-user-feedback/fig-05.png)

*Hình 10-5. Routing giúp hệ thống dùng giải pháp tối ưu cho mỗi truy vấn.*

#### Gateway

Model gateway là một lớp trung gian cho phép tổ chức của bạn giao tiếp với các model khác nhau theo cách thống nhất và an toàn. Chức năng cơ bản nhất của model gateway là cung cấp một interface thống nhất đến các model khác nhau, gồm model tự host và model đằng sau API thương mại. Model gateway giúp bảo trì code dễ hơn. Nếu một model API thay đổi, bạn chỉ cần cập nhật gateway thay vì cập nhật mọi ứng dụng phụ thuộc vào API đó. Hình 10-6 minh họa tổng quan một model gateway.

![Hình 10-6. Model gateway cung cấp interface thống nhất để làm việc với các model khác nhau.](images/10-ai-engineering-architecture-and-user-feedback/fig-06.png)

*Hình 10-6. Model gateway cung cấp interface thống nhất để làm việc với các model khác nhau.*

Ở dạng đơn giản nhất, model gateway là một wrapper thống nhất. Ví dụ code dưới đây cho bạn hình dung cách triển khai một model gateway. Nó không nhằm mục đích chạy được, vì không có kiểm tra lỗi hay tối ưu nào:

```python
import google.generativeai as genai
import openai

def openai_model(input_data, model_name, max_tokens):
    openai.api_key = os.environ["OPENAI_API_KEY"]
    response = openai.Completion.create(
        engine=model_name,
        prompt=input_data,
        max_tokens=max_tokens
    )
    return {"response": response.choices[0].text.strip()}

def gemini_model(input_data, model_name, max_tokens):
    genai.configure(api_key=os.environ["GOOGLE_API_KEY"])
    model = genai.GenerativeModel(model_name=model_name)
    response = model.generate_content(input_data, max_tokens=max_tokens)
    return {"response": response["choices"][0]["message"]["content"]}

@app.route('/model', methods=['POST'])
def model_gateway():
    data = request.get_json()
    model_type = data.get("model_type")
    model_name = data.get("model_name")
    input_data = data.get("input_data")
    max_tokens = data.get("max_tokens")

    if model_type == "openai":
        result = openai_model(input_data, model_name, max_tokens)
    elif model_type == "gemini":
        result = gemini_model(input_data, model_name, max_tokens)
    return jsonify(result)
```

Model gateway cung cấp *kiểm soát truy cập và quản lý chi phí*. Thay vì đưa token của tổ chức cho mọi người muốn truy cập OpenAI API, vốn dễ bị lộ, bạn chỉ cho họ truy cập model gateway, tạo ra một điểm truy cập tập trung và được kiểm soát. Gateway cũng có thể triển khai kiểm soát truy cập chi tiết, quy định người dùng hay ứng dụng nào được truy cập model nào. Hơn nữa, gateway có thể giám sát và giới hạn việc dùng lời gọi API, ngăn lạm dụng và quản lý chi phí hiệu quả.

Model gateway còn có thể dùng để triển khai chính sách fallback nhằm vượt qua rate limit hoặc lỗi API (đáng tiếc là loại sau khá phổ biến). Khi API chính không khả dụng, gateway có thể định tuyến yêu cầu sang model thay thế, retry sau một khoảng chờ ngắn, hoặc xử lý lỗi êm đẹp theo cách khác. Điều này bảo đảm ứng dụng của bạn chạy trơn tru không gián đoạn.

Vì yêu cầu và phản hồi vốn đã đi qua gateway, đây là chỗ tốt để triển khai các chức năng khác, như load balancing, logging và analytics. Một số gateway còn cung cấp caching và guardrail.

Vì gateway tương đối dễ triển khai, có rất nhiều gateway có sẵn. Ví dụ gồm [AI Gateway của Portkey](https://github.com/Portkey-AI/gateway), [MLflow AI Gateway](https://oreil.ly/D2X_Y), [LLM Gateway của Wealthsimple](https://github.com/wealthsimple/llm-gateway), [TrueFoundry](https://oreil.ly/ICRRA), [Kong](https://oreil.ly/St4W6) và [Cloudflare](https://oreil.ly/0NuNb).

Trong kiến trúc của ta, gateway giờ thay thế ô model API, như trong Hình 10-7.

![Hình 10-7. Kiến trúc sau khi thêm module routing và gateway.](images/10-ai-engineering-architecture-and-user-feedback/fig-07.png)

*Hình 10-7. Kiến trúc sau khi thêm module routing và gateway.*

> **Lưu ý**
>
> Một lớp trừu tượng tương tự, chẳng hạn tool gateway, cũng có thể hữu ích để truy cập nhiều loại công cụ. Sách này không bàn đến vì tại thời điểm viết nó chưa phải pattern phổ biến.

### Bước 4. Giảm latency bằng cache

Caching từ lâu đã là phần không thể thiếu của ứng dụng phần mềm để giảm latency và chi phí. Nhiều ý tưởng từ software caching có thể dùng cho ứng dụng AI. Các kỹ thuật inference caching, gồm KV caching và prompt caching, được bàn ở Chương 9. Phần này tập trung vào system caching. Vì caching là công nghệ cũ với lượng tài liệu sẵn có đồ sộ, sách này chỉ trình bày ở nét lớn. Nhìn chung, có hai cơ chế system caching chính: exact caching và semantic caching.

#### Exact caching

Với exact caching, mục đã cache chỉ được dùng khi có yêu cầu đúng y mục đó. Ví dụ, nếu người dùng yêu cầu model tóm tắt một sản phẩm, hệ thống kiểm tra cache xem đã có bản tóm tắt của đúng sản phẩm này chưa. Nếu có, lấy bản tóm tắt đó. Nếu chưa, tóm tắt sản phẩm rồi cache bản tóm tắt.

Exact caching cũng được dùng cho embedding-based retrieval để tránh vector search dư thừa. Nếu truy vấn đến đã có trong vector search cache, lấy kết quả đã cache. Nếu chưa, thực hiện vector search cho truy vấn này rồi cache kết quả.

Caching đặc biệt hấp dẫn với các truy vấn gồm nhiều bước (ví dụ chain-of-thought) và/hoặc hành động tốn thời gian (ví dụ retrieval, thực thi SQL, hay tìm kiếm web).

Exact cache có thể được triển khai bằng in-memory storage để truy xuất nhanh. Tuy nhiên, vì in-memory storage có hạn, cache cũng có thể được triển khai bằng các cơ sở dữ liệu như PostgreSQL, Redis, hoặc tiered storage để cân bằng tốc độ và dung lượng. Có eviction policy là điều cốt yếu để quản lý kích thước cache và duy trì hiệu năng. Các eviction policy phổ biến gồm Least Recently Used (LRU), Least Frequently Used (LFU) và first in, first out (FIFO).

Giữ một truy vấn trong cache bao lâu tùy vào khả năng truy vấn đó được gọi lại. Các truy vấn riêng của người dùng, như “Đơn hàng gần đây của tôi đang ở trạng thái nào?”, ít có khả năng được người dùng khác tái sử dụng nên không nên cache. Tương tự, cache các truy vấn nhạy thời gian như “Thời tiết thế nào?” cũng ít hợp lý. Nhiều đội huấn luyện một classifier để dự đoán truy vấn có nên được cache không.

> **Cảnh báo**
>
> Caching, nếu không xử lý đúng, có thể gây rò rỉ dữ liệu. Hãy hình dung bạn làm cho một trang thương mại điện tử, và người dùng X hỏi một câu có vẻ chung chung như: “Chính sách đổi trả cho sản phẩm điện tử là gì?” Vì chính sách đổi trả của bạn phụ thuộc vào hạng thành viên, hệ thống trước tiên truy xuất thông tin của X rồi sinh phản hồi chứa thông tin của X. Nhầm truy vấn này là câu hỏi chung, hệ thống cache câu trả lời. Sau đó, khi người dùng Y hỏi cùng câu đó, kết quả đã cache được trả về, làm lộ thông tin của X cho Y.

#### Semantic caching

Khác với exact caching, mục đã cache vẫn được dùng ngay cả khi chúng chỉ tương tự về ngữ nghĩa, chứ không trùng khớp, với truy vấn đến. Hình dung một người dùng hỏi “What’s the capital of Vietnam?” và model trả lời “Hanoi”. Sau đó, người khác hỏi “What’s the capital *city* of Vietnam?”, về ngữ nghĩa là cùng câu hỏi nhưng câu chữ hơi khác. Với semantic caching, hệ thống có thể tái dùng câu trả lời của truy vấn đầu thay vì tính truy vấn mới từ đầu. Tái dùng cho các truy vấn tương tự làm tăng hit rate của cache và có thể giảm chi phí. Tuy nhiên, semantic caching có thể làm giảm hiệu năng model của bạn.

Semantic caching chỉ hoạt động nếu bạn có cách đáng tin cậy để xác định hai truy vấn có tương tự nhau không. Một cách phổ biến là dùng semantic similarity, như đã bàn ở Chương 3. Ôn lại, semantic similarity hoạt động như sau:

1. Với mỗi truy vấn, sinh embedding của nó bằng embedding model.
2. Dùng vector search để tìm embedding đã cache có điểm tương tự cao nhất với embedding của truy vấn hiện tại. Giả sử điểm tương tự này là *X*.
3. Nếu *X* cao hơn một ngưỡng tương tự nhất định, truy vấn đã cache được coi là tương tự, và kết quả đã cache được trả về. Nếu không, xử lý truy vấn hiện tại rồi cache nó cùng embedding và kết quả.

Cách này đòi hỏi một vector database để lưu embedding của các truy vấn đã cache.

*So với các kỹ thuật caching khác, giá trị của semantic caching đáng ngờ hơn vì nhiều thành phần của nó dễ hỏng.* Thành công của nó dựa vào embedding chất lượng cao, vector search hoạt động tốt, và thước đo tương tự đáng tin cậy. Đặt đúng ngưỡng tương tự cũng có thể khó, đòi hỏi thử và sai nhiều. Nếu hệ thống nhầm truy vấn đến là tương tự một truy vấn khác, phản hồi lấy từ cache sẽ sai.

Ngoài ra, semantic cache có thể tốn thời gian và tốn compute, vì nó liên quan đến vector search. Tốc độ và chi phí của vector search này phụ thuộc vào kích thước các embedding đã cache.

Semantic cache vẫn có thể đáng làm nếu cache hit rate cao, nghĩa là một phần đáng kể truy vấn có thể được trả lời hiệu quả nhờ kết quả đã cache. Tuy nhiên, trước khi đưa vào sự phức tạp của semantic cache, hãy chắc rằng bạn đã đánh giá các rủi ro đi kèm về hiệu quả, chi phí và hiệu năng.

Khi thêm các hệ thống cache, nền tảng trông như Hình 10-8. KV cache và prompt cache thường do nhà cung cấp model API triển khai, nên không được vẽ trong hình này. Nếu muốn thể hiện, tôi sẽ đặt chúng trong ô Model API. Có một mũi tên mới để thêm phản hồi được sinh vào cache.

![Hình 10-8. Kiến trúc ứng dụng AI sau khi thêm cache.](images/10-ai-engineering-architecture-and-user-feedback/fig-08.png)

*Hình 10-8. Kiến trúc ứng dụng AI sau khi thêm cache.*

### Bước 5. Thêm Agent Pattern

Các ứng dụng đã bàn đến giờ vẫn khá đơn giản. Mỗi truy vấn đi theo một luồng tuần tự. Tuy nhiên, như đã bàn ở Chương 6, luồng ứng dụng có thể phức tạp hơn với vòng lặp, thực thi song song và rẽ nhánh có điều kiện. Các agentic pattern, bàn ở Chương 6, có thể giúp bạn xây dựng ứng dụng phức tạp. Ví dụ, sau khi hệ thống sinh một đầu ra, nó có thể xác định rằng mình chưa hoàn thành task và cần thực hiện thêm một lần retrieval để thu thập thêm thông tin. Phản hồi ban đầu, cùng context mới truy xuất, được đưa vào cùng model đó hoặc model khác. Điều này tạo ra một vòng lặp, như trong Hình 10-9.

![Hình 10-9. Mũi tên vàng cho phép đưa phản hồi được sinh trở lại hệ thống.](images/10-ai-engineering-architecture-and-user-feedback/fig-09.png)

*Hình 10-9. Mũi tên vàng cho phép đưa phản hồi được sinh trở lại hệ thống, cho phép các pattern ứng dụng phức tạp hơn.*

Đầu ra của model cũng có thể được dùng để gọi các write action (hành động ghi), như soạn email, đặt hàng, hay khởi tạo chuyển khoản ngân hàng. Write action cho phép hệ thống trực tiếp thay đổi môi trường của nó. Như đã bàn ở Chương 6, write action có thể khiến hệ thống mạnh hơn rất nhiều nhưng cũng khiến nó chịu nhiều rủi ro hơn đáng kể. Cấp cho model quyền write action cần được làm hết sức cẩn trọng. Khi thêm write action, kiến trúc trông như Hình 10-10.

Nếu bạn đã đi theo tất cả các bước đến đây, kiến trúc của bạn nhiều khả năng đã khá phức tạp. Tuy hệ thống phức tạp giải được nhiều task hơn, chúng cũng đưa vào nhiều failure mode hơn, khó debug hơn vì có nhiều điểm có thể hỏng. Phần tiếp theo sẽ trình bày best practice để cải thiện observability của hệ thống.

![Hình 10-10. Kiến trúc ứng dụng cho phép hệ thống thực hiện write action.](images/10-ai-engineering-architecture-and-user-feedback/fig-10.png)

*Hình 10-10. Kiến trúc ứng dụng cho phép hệ thống thực hiện write action.*

### Monitoring và Observability

Dù tôi để observability thành một phần riêng, observability nên là phần không tách rời của thiết kế sản phẩm, chứ không phải chuyện nghĩ sau. Sản phẩm càng phức tạp, observability càng trọng yếu.

Observability là thực hành phổ quát trong mọi ngành kỹ thuật phần mềm. Đó là một ngành công nghiệp lớn với các best practice đã định hình và nhiều giải pháp độc quyền lẫn mã nguồn mở dùng được ngay.[4] Để khỏi phát minh lại bánh xe, tôi sẽ tập trung vào những điểm riêng của ứng dụng xây trên foundation model. [GitHub repository](https://github.com/chiphuyen/aie-book) của sách có tài nguyên cho những ai muốn tìm hiểu thêm về observability.[5]

Mục tiêu của monitoring cũng giống mục tiêu của evaluation: giảm rủi ro và phát hiện cơ hội. Những rủi ro mà monitoring nên giúp bạn giảm gồm lỗi ứng dụng, tấn công bảo mật và drift. Monitoring có thể giúp phát hiện cơ hội cải thiện ứng dụng và tiết kiệm chi phí. Monitoring cũng giúp bạn giữ trách nhiệm giải trình nhờ cho thấy rõ hiệu năng của hệ thống.

Ba metric, kế thừa từ cộng đồng DevOps, có thể giúp đánh giá chất lượng observability của hệ thống:

- MTTD (mean time to detection, thời gian trung bình để phát hiện): Khi có chuyện xấu xảy ra, mất bao lâu để phát hiện?
- MTTR (mean time to response, thời gian trung bình để ứng phó): Sau khi phát hiện, mất bao lâu để giải quyết?
- CFR (change failure rate, tỷ lệ thay đổi thất bại): Tỷ lệ phần trăm thay đổi hoặc deployment dẫn đến lỗi phải sửa hoặc rollback. Nếu bạn không biết CFR của mình, đã đến lúc thiết kế lại nền tảng cho observable hơn.

CFR cao không nhất thiết cho thấy hệ thống monitoring kém. Tuy nhiên, bạn nên xem lại evaluation pipeline để các thay đổi xấu bị bắt trước khi deploy. Evaluation và monitoring cần phối hợp chặt chẽ. Metric khi evaluation nên chuyển đổi tốt sang metric khi monitoring, nghĩa là model làm tốt khi evaluation cũng nên làm tốt khi monitoring. Vấn đề phát hiện khi monitoring nên được đưa trở lại evaluation pipeline.

> **Monitoring so với observability**
>
> Từ giữa thập niên 2010, ngành này đã đón nhận thuật ngữ “observability” thay cho “monitoring”. Monitoring không đưa ra giả định nào về quan hệ giữa trạng thái bên trong của hệ thống và đầu ra của nó. Bạn giám sát các đầu ra bên ngoài của hệ thống để tìm ra khi nào bên trong có gì sai, và không có gì bảo đảm đầu ra bên ngoài sẽ giúp bạn biết sai ở đâu.
>
> Observability, ngược lại, đưa ra một giả định mạnh hơn monitoring truyền thống: trạng thái bên trong của hệ thống có thể được suy ra từ hiểu biết về đầu ra bên ngoài của nó. Khi một hệ thống observable gặp sự cố, ta phải tìm ra được sai ở đâu bằng cách xem log và metric của hệ thống mà không cần ship code mới. Observability là việc instrument hệ thống sao cho đủ thông tin về runtime được thu thập và phân tích, để khi có sự cố, nó giúp bạn tìm ra sai ở đâu.
>
> Trong sách này, tôi dùng thuật ngữ “monitoring” để chỉ hành động theo dõi thông tin của hệ thống và “observability” để chỉ toàn bộ quá trình instrument, theo dõi và debug hệ thống.

#### Metric

Khi bàn về monitoring, đa số mọi người nghĩ đến metric. Tuy nhiên, bản thân metric không phải mục tiêu. Nói thẳng ra, phần lớn công ty không quan tâm điểm output relevancy của ứng dụng là bao nhiêu trừ khi nó phục vụ một mục đích. Mục đích của metric là báo cho bạn khi có gì sai và nhận ra cơ hội cải thiện.

Trước khi liệt kê metric cần theo dõi, điều quan trọng là hiểu bạn muốn bắt những failure mode nào và thiết kế metric xoay quanh các lỗi đó. Ví dụ, nếu không muốn ứng dụng hallucinate, hãy thiết kế metric giúp phát hiện hallucination. Một metric liên quan có thể là liệu đầu ra của ứng dụng có suy ra được từ context hay không. Nếu không muốn ứng dụng đốt hết tín dụng API, hãy theo dõi các metric liên quan đến chi phí API, như số input và output token mỗi request, hoặc chi phí cache và hit rate của cache.

Vì foundation model có thể sinh đầu ra mở (open-ended), có rất nhiều cách mọi thứ đi sai. Thiết kế metric đòi hỏi tư duy phân tích, kiến thức thống kê, và thường cả sáng tạo. Nên theo dõi metric nào phụ thuộc rất nhiều vào từng ứng dụng.

Sách này đã trình bày nhiều loại model quality metric khác nhau (Chương 4–6, và phần sau của chương này) và nhiều cách tính chúng (Chương 3 và 5). Ở đây, tôi sẽ điểm nhanh lại.

Loại lỗi dễ theo dõi nhất là lỗi định dạng vì dễ nhận ra và kiểm chứng. Ví dụ, nếu bạn chờ đầu ra JSON, hãy theo dõi tần suất model xuất JSON không hợp lệ, và trong số đó, bao nhiêu cái sửa dễ (thiếu dấu đóng ngoặc thì dễ sửa, còn thiếu các key kỳ vọng thì khó hơn).

Với sinh nội dung mở, hãy cân nhắc giám sát factual consistency và các metric chất lượng sinh liên quan như độ súc tích, độ sáng tạo hay độ tích cực. Nhiều metric này có thể được tính bằng AI judge.

Nếu an toàn là vấn đề, bạn có thể theo dõi các metric liên quan đến độc hại và phát hiện thông tin riêng tư, nhạy cảm ở cả đầu vào lẫn đầu ra. Theo dõi tần suất guardrail bị kích hoạt và tần suất hệ thống từ chối trả lời. Cũng phát hiện các truy vấn bất thường đến hệ thống, vì chúng có thể hé lộ các edge case thú vị hoặc prompt attack.

Chất lượng model cũng có thể suy ra qua feedback bằng ngôn ngữ tự nhiên của người dùng và các tín hiệu hội thoại. Ví dụ, một số metric dễ theo dõi gồm:

- Người dùng dừng quá trình sinh giữa chừng với tần suất nào?
- Số lượt trung bình mỗi cuộc hội thoại là bao nhiêu?
- Số token trung bình mỗi đầu vào là bao nhiêu? Người dùng đang dùng ứng dụng của bạn cho các task phức tạp hơn, hay đang học viết prompt súc tích hơn?
- Số token trung bình mỗi đầu ra là bao nhiêu? Một số model có dài dòng hơn các model khác không? Một số loại truy vấn có dễ dẫn đến câu trả lời dài không?
- Phân bố output token của model là gì? Nó thay đổi ra sao theo thời gian? Model đang đa dạng hơn hay kém đa dạng hơn?

Các metric liên quan đến độ dài cũng quan trọng để theo dõi latency và chi phí, vì context và phản hồi dài hơn thường làm tăng latency và chi phí.

Mỗi thành phần trong pipeline ứng dụng có metric riêng. Ví dụ, trong ứng dụng RAG, chất lượng retrieval thường được đánh giá bằng context relevance và context precision. Vector database có thể được đánh giá bằng lượng storage cần để index dữ liệu và thời gian truy vấn dữ liệu.

Vì bạn nhiều khả năng có nhiều metric, nên đo xem các metric này tương quan với nhau thế nào và, đặc biệt, với north star metric của doanh nghiệp, có thể là DAU (daily active user), session duration (thời lượng người dùng tương tác chủ động với ứng dụng), hay số subscription. Những metric tương quan mạnh với north star có thể gợi ý cách cải thiện north star. Những metric hoàn toàn không tương quan cũng có thể gợi ý điều gì không nên tối ưu.

Theo dõi latency là thiết yếu để hiểu trải nghiệm người dùng. Các latency metric phổ biến, như bàn ở Chương 9, gồm:

- Time to first token (TTFT): thời gian để token đầu tiên được sinh ra.
- Time per output token (TPOT): thời gian sinh mỗi output token.
- Total latency: tổng thời gian cần để hoàn thành một phản hồi.

Theo dõi tất cả các metric này theo từng người dùng để xem hệ thống scale ra sao khi có thêm người dùng.

Bạn cũng sẽ muốn theo dõi chi phí. Các metric liên quan đến chi phí là số truy vấn và khối lượng input và output token, chẳng hạn tokens per second (TPS). Nếu dùng API có rate limit, theo dõi số request mỗi giây là quan trọng để bảo đảm bạn nằm trong hạn mức được cấp và tránh gián đoạn dịch vụ.

Khi tính metric, bạn có thể chọn giữa kiểm tra chọn mẫu (spot check) và kiểm tra toàn bộ. Spot check lấy mẫu một tập con dữ liệu để nhanh chóng phát hiện vấn đề, còn kiểm tra toàn bộ đánh giá mọi request để có cái nhìn hiệu năng đầy đủ. Lựa chọn phụ thuộc vào yêu cầu của hệ thống và tài nguyên sẵn có, kết hợp cả hai cho một chiến lược monitoring cân bằng.

Khi tính metric, hãy bảo đảm có thể bóc tách chúng theo các trục liên quan, như người dùng, release, phiên bản prompt/chain, loại prompt/chain và thời gian. Độ chi tiết này giúp hiểu biến động hiệu năng và nhận diện vấn đề cụ thể.

#### Log và trace

Metric thường được tổng hợp. Chúng cô đọng thông tin từ các sự kiện xảy ra trong hệ thống theo thời gian. Chúng giúp bạn nhìn thoáng qua là biết hệ thống đang ra sao. Tuy nhiên, có nhiều câu hỏi mà metric không trả lời được. Ví dụ, sau khi thấy một hoạt động cụ thể tăng vọt, bạn có thể tự hỏi: “Chuyện này đã từng xảy ra chưa?” Log có thể giúp bạn trả lời.

Nếu metric là các phép đo số biểu diễn thuộc tính và sự kiện, thì log là bản ghi sự kiện chỉ ghi thêm (append-only). Trong production, một quá trình debug có thể như sau:

1. Metric báo cho bạn có gì đó sai năm phút trước, nhưng không cho biết chuyện gì đã xảy ra.
2. Bạn xem log các sự kiện diễn ra quanh thời điểm năm phút trước để tìm hiểu chuyện gì.
3. Đối chiếu lỗi trong log với metric để chắc rằng bạn đã nhận đúng vấn đề.

Để phát hiện nhanh, metric cần được tính nhanh. Để ứng phó nhanh, log cần sẵn có và truy cập được ngay. Nếu log trễ 15 phút, bạn sẽ phải chờ log về mới lần ra được vấn đề xảy ra 5 phút trước.

Vì bạn không biết chính xác sau này sẽ cần xem log nào, quy tắc chung khi logging là log mọi thứ. Log toàn bộ cấu hình, gồm endpoint của model API, tên model, thiết lập sampling (temperature, top-p, top-k, điều kiện dừng, v.v.) và prompt template.

Log truy vấn của người dùng, prompt cuối gửi cho model, đầu ra và các đầu ra trung gian. Log xem nó có gọi công cụ nào không. Log đầu ra của công cụ. Log khi một thành phần bắt đầu, kết thúc, khi có gì đó crash, v.v. Khi ghi một mẩu log, hãy gắn tag và ID giúp bạn biết log đó đến từ đâu trong hệ thống.

Log mọi thứ nghĩa là lượng log có thể tăng rất nhanh. Nhiều công cụ phân tích log tự động và phát hiện bất thường trong log chạy bằng AI.

Tuy không thể xử lý log thủ công, việc tự tay xem dữ liệu production hằng ngày rất hữu ích để nắm được người dùng đang dùng ứng dụng thế nào. [Shankar et al., (2024)](https://arxiv.org/abs/2404.12272) nhận thấy nhận thức của nhà phát triển về thế nào là đầu ra tốt và xấu thay đổi khi họ tiếp xúc nhiều dữ liệu hơn, cho phép họ vừa viết lại prompt để tăng cơ hội có phản hồi tốt, vừa cập nhật evaluation pipeline để bắt phản hồi xấu.

Nếu log là chuỗi sự kiện rời rạc, thì trace được dựng lại bằng cách liên kết các sự kiện liên quan thành một dòng thời gian đầy đủ của một giao dịch hay quy trình, cho thấy mỗi bước nối với nhau ra sao từ đầu đến cuối. Tóm lại, trace là bản ghi chi tiết đường đi thực thi của một request qua các thành phần và service của hệ thống. Trong ứng dụng AI, tracing phơi bày toàn bộ quá trình từ lúc người dùng gửi truy vấn đến lúc phản hồi cuối được trả về, gồm các hành động hệ thống thực hiện, các document được truy xuất, và prompt cuối gửi cho model. Nó cũng nên cho thấy mỗi bước mất bao lâu và chi phí đi kèm, nếu đo được. Hình 10-11 minh họa trace của một request trong [LangSmith](https://oreil.ly/Oml_x).

Lý tưởng là bạn có thể trace từng bước sự biến đổi của mỗi truy vấn qua hệ thống. Nếu một truy vấn thất bại, bạn nên chỉ ra được đúng bước nào sai: nó bị xử lý sai, context truy xuất không liên quan, hay model sinh phản hồi sai.

![Hình 10-11. Trace của một request được LangSmith trực quan hóa.](images/10-ai-engineering-architecture-and-user-feedback/fig-11.png)

*Hình 10-11. Trace của một request được LangSmith trực quan hóa.*

#### Phát hiện drift

Hệ thống càng nhiều bộ phận thì càng nhiều thứ có thể thay đổi. Trong ứng dụng AI, đó có thể là:

- **Thay đổi system prompt**: Có nhiều lý do system prompt của ứng dụng thay đổi mà bạn không biết. System prompt có thể được xây trên một prompt template, và template đó đã được cập nhật. Một đồng nghiệp có thể phát hiện lỗi chính tả và sửa nó. Chỉ cần một logic đơn giản là đủ để bắt được khi system prompt của ứng dụng thay đổi.
- **Thay đổi hành vi người dùng**: Theo thời gian, người dùng điều chỉnh hành vi theo công nghệ. Ví dụ, người ta đã biết cách đặt truy vấn để có kết quả tốt hơn trên Google Search, hay cách khiến bài viết của mình xếp hạng cao hơn trên kết quả tìm kiếm. Người sống ở khu vực có xe tự lái đã biết cách bắt nạt xe tự lái để nó nhường đường ([Liu et al., 2020](https://oreil.ly/AWwkx)). Nhiều khả năng người dùng của bạn sẽ thay đổi hành vi để có kết quả tốt hơn từ ứng dụng. Ví dụ, họ có thể học cách viết chỉ dẫn để phản hồi súc tích hơn. Điều này có thể khiến độ dài phản hồi giảm dần theo thời gian. Nếu chỉ nhìn metric, có thể không rõ điều gì gây ra sự giảm dần này. Bạn cần điều tra để hiểu nguyên nhân gốc.
- **Thay đổi model bên dưới**: Khi dùng model qua API, có thể API không đổi trong khi model bên dưới đã được cập nhật. Như đã nói ở Chương 4, nhà cung cấp model không phải lúc nào cũng công bố các cập nhật này, để bạn tự phát hiện thay đổi. Các phiên bản khác nhau của cùng một API có thể ảnh hưởng đáng kể đến hiệu năng. Chẳng hạn, [Chen et al. (2023)](https://arxiv.org/abs/2307.09009) quan sát thấy khác biệt rõ rệt về điểm benchmark giữa phiên bản tháng 3 năm 2023 và tháng 6 năm 2023 của GPT-4 và GPT-3.5. Tương tự, Voiceflow báo cáo [hiệu năng giảm 10%](https://oreil.ly/vIfkA) khi chuyển từ GPT-3.5-turbo-0301 cũ sang GPT-3.5-turbo-1106 mới hơn.

### Orchestration cho AI Pipeline

Một ứng dụng AI có thể khá phức tạp, gồm nhiều model, truy xuất dữ liệu từ nhiều cơ sở dữ liệu, và truy cập nhiều loại công cụ. Orchestrator giúp bạn quy định cách các thành phần này phối hợp để tạo nên một pipeline end-to-end. Nó bảo đảm dữ liệu chảy thông suốt giữa các thành phần. Ở mức tổng quan, orchestrator hoạt động theo hai bước, định nghĩa thành phần và chaining:

- **Định nghĩa thành phần**: Bạn cần cho orchestrator biết hệ thống dùng những thành phần nào, gồm các model khác nhau, nguồn dữ liệu ngoài cho retrieval, và các công cụ hệ thống dùng được. Model gateway có thể giúp thêm model dễ hơn.[6] Bạn cũng có thể cho orchestrator biết nếu dùng công cụ nào cho evaluation và monitoring.
- **Chaining**: Chaining về cơ bản là hợp hàm (function composition): nó kết hợp các hàm (thành phần) khác nhau lại. Trong chaining (pipelining), bạn cho orchestrator biết các bước hệ thống thực hiện từ lúc nhận truy vấn người dùng đến khi hoàn thành task. Đây là ví dụ về các bước:

1. Xử lý truy vấn thô.
2. Truy xuất dữ liệu liên quan dựa trên truy vấn đã xử lý.
3. Kết hợp truy vấn gốc và dữ liệu truy xuất để tạo prompt theo định dạng model kỳ vọng.
4. Model sinh phản hồi dựa trên prompt.
5. Đánh giá phản hồi.
6. Nếu phản hồi được coi là tốt, trả nó cho người dùng. Nếu không, chuyển truy vấn đến nhân viên trực.

Orchestrator chịu trách nhiệm truyền dữ liệu giữa các thành phần. Nó nên cung cấp tooling giúp bảo đảm đầu ra của bước hiện tại có định dạng mà bước tiếp theo kỳ vọng. Lý tưởng là nó thông báo cho bạn khi luồng dữ liệu này bị gián đoạn do lỗi, như thành phần hỏng hay dữ liệu không khớp.

> **Cảnh báo**
>
> AI pipeline orchestrator khác với workflow orchestrator tổng quát, như Airflow hay Metaflow.

Khi thiết kế pipeline cho ứng dụng có yêu cầu latency nghiêm ngặt, hãy cố làm song song càng nhiều càng tốt. Ví dụ, nếu bạn có một thành phần routing (quyết định gửi truy vấn đi đâu) và một thành phần loại bỏ PII, cả hai có thể làm cùng lúc.

Có nhiều công cụ AI orchestration, gồm [LangChain](https://github.com/langchain-ai/langchain), [LlamaIndex](https://github.com/run-llama/llama_index), [Flowise](https://github.com/FlowiseAI/Flowise), [Langflow](https://github.com/langflow-ai/langflow) và [Haystack](https://github.com/deepset-ai/haystack). Vì retrieval và tool use là các pattern ứng dụng phổ biến, nhiều framework RAG và agent cũng là công cụ orchestration.

Tuy rất dễ bị cám dỗ nhảy thẳng vào một công cụ orchestration khi bắt đầu dự án, *có lẽ bạn nên bắt đầu xây ứng dụng mà chưa dùng công cụ nào.* Mọi công cụ bên ngoài đều mang thêm độ phức tạp. Orchestrator có thể trừu tượng hóa mất những chi tiết trọng yếu về cách hệ thống hoạt động, khiến bạn khó hiểu và khó debug hệ thống.

Khi bước vào các giai đoạn sau của quá trình phát triển, bạn có thể quyết định rằng orchestrator giúp công việc dễ dàng hơn. Dưới đây là ba khía cạnh cần lưu ý khi đánh giá orchestrator:

- **Tích hợp và khả năng mở rộng**: Đánh giá xem orchestrator có hỗ trợ những thành phần bạn đang dùng hoặc có thể áp dụng sau này không. Ví dụ, nếu muốn dùng model Llama, hãy kiểm tra orchestrator có hỗ trợ không. Vì có quá nhiều model, cơ sở dữ liệu và framework, không orchestrator nào hỗ trợ được mọi thứ. Do đó, bạn cũng cần xét khả năng mở rộng của orchestrator. Nếu nó không hỗ trợ một thành phần cụ thể, thay đổi điều đó khó đến đâu?
- **Hỗ trợ pipeline phức tạp**: Khi ứng dụng phức tạp dần, bạn có thể cần quản lý các pipeline rắc rối gồm nhiều bước và logic điều kiện. Một orchestrator hỗ trợ các tính năng nâng cao như rẽ nhánh, xử lý song song và xử lý lỗi sẽ giúp bạn quản lý sự phức tạp đó hiệu quả.
- **Dễ dùng, hiệu năng và khả năng scale**: Xét mức độ thân thiện của orchestrator. Hãy tìm API trực quan, tài liệu đầy đủ và cộng đồng hỗ trợ mạnh, vì những điều này có thể giảm đáng kể đường cong học tập cho bạn và đội. Tránh các orchestrator tự khởi tạo lời gọi API ngầm hoặc thêm latency vào ứng dụng. Ngoài ra, bảo đảm orchestrator scale hiệu quả khi số ứng dụng, số nhà phát triển và lưu lượng tăng.

## User Feedback

User feedback luôn đóng vai trò trọng yếu trong ứng dụng phần mềm theo hai cách chính: đánh giá hiệu năng của ứng dụng và định hướng phát triển nó. Tuy nhiên, trong ứng dụng AI, user feedback còn đóng vai trò quan trọng hơn. User feedback là dữ liệu độc quyền, và dữ liệu là lợi thế cạnh tranh. Cần một hệ thống user feedback được thiết kế tốt để tạo ra data flywheel (bánh đà dữ liệu) đã bàn ở Chương 8.[7] User feedback có thể được dùng không chỉ để cá nhân hóa model cho từng người dùng mà còn để huấn luyện các phiên bản model tương lai. Khi dữ liệu ngày càng khan hiếm, dữ liệu độc quyền càng quý hơn bao giờ hết. Sản phẩm ra mắt nhanh và thu hút người dùng sớm có thể thu thập dữ liệu để liên tục cải thiện model, khiến đối thủ khó bắt kịp.

Cần nhớ rằng user feedback là dữ liệu người dùng. Tận dụng user feedback đòi hỏi sự thận trọng như khi tận dụng bất kỳ dữ liệu nào. Quyền riêng tư của người dùng phải được tôn trọng. Người dùng có quyền biết dữ liệu của họ được dùng ra sao.

### Trích xuất feedback từ hội thoại

Theo truyền thống, feedback có thể là *explicit hoặc implicit* (tường minh hoặc ngầm ẩn). Explicit feedback là thông tin người dùng cung cấp để đáp lại lời đề nghị feedback tường minh trong ứng dụng, như thumbs up/thumbs down, upvote/downvote, đánh giá sao, hay câu trả lời có/không cho câu hỏi “Chúng tôi đã giải quyết được vấn đề của bạn chưa?” Explicit feedback khá tiêu chuẩn giữa các ứng dụng, vì chỉ có chừng ấy cách để hỏi ai đó có thích thứ gì không. Do đó, explicit feedback được hiểu rõ hơn.

Implicit feedback là thông tin suy ra từ hành động của người dùng. Ví dụ, nếu ai đó mua sản phẩm được gợi ý cho họ, nghĩa là gợi ý đó tốt. Cái gì được coi là implicit feedback tùy thuộc vào hành động mà người dùng có thể làm trong mỗi ứng dụng, nên phụ thuộc rất nhiều vào ứng dụng. Foundation model mở ra một thế giới ứng dụng mới và cùng với đó là nhiều thể loại implicit feedback.

Giao diện hội thoại mà nhiều ứng dụng AI sử dụng khiến người dùng dễ đưa feedback hơn. Người dùng có thể khuyến khích hành vi tốt và sửa lỗi theo đúng cách họ phản hồi trong trò chuyện hằng ngày. Ngôn ngữ người dùng dùng để chỉ dẫn AI có thể truyền đạt feedback về cả *hiệu năng của ứng dụng* lẫn *sở thích của người dùng*.

Ví dụ, hãy hình dung bạn dùng AI assistant để lên kế hoạch cho chuyến đi Úc. Bạn nhờ AI tìm khách sạn cho ba đêm ở Sydney. Nó trả lời với ba gợi ý như sau:

```text
Here are three hotel suggestions in Sydney for a 3-night stay:

1. Historic Rocks Boutique Hotel (The Rocks)
-Price: ~$400/night
-Neighborhood: Charming streets and close to iconic sights.

2. Stylish Surry Hills House Hotel (Surry Hills)
-Price: ~$200/night
-Neighborhood: Trendy, with vibrant cafes and art galleries.

3. Chill Bondi Beachside Hotel (Bondi Beach)
-Price: ~$300/night
Neighborhood: Beachside, ideal for relaxation and city exploration.
```

Cách bạn phản hồi ba gợi ý này bộc lộ sở thích của bạn. Ví dụ, nếu bạn đáp “Ừ, đặt cho tôi chỗ gần các phòng tranh”, bạn cho thấy mình quan tâm đến nghệ thuật. Ngược lại, câu đáp “Không có chỗ nào dưới $200 à?” bộc lộ sở thích chú trọng giá cả và cho thấy assistant chưa hiểu bạn lắm.

User feedback, trích từ các cuộc hội thoại, có thể dùng cho evaluation, phát triển và cá nhân hóa:

- Evaluation: rút ra metric để giám sát ứng dụng
- Phát triển: huấn luyện các model tương lai hoặc định hướng phát triển chúng
- Cá nhân hóa: cá nhân hóa ứng dụng cho từng người dùng

Implicit feedback từ hội thoại có thể được suy ra từ cả nội dung tin nhắn người dùng lẫn pattern giao tiếp của họ. Vì feedback hòa lẫn trong trò chuyện hằng ngày, việc trích xuất nó cũng khó. Tuy trực giác về các dấu hiệu hội thoại có thể giúp bạn nghĩ ra bộ tín hiệu ban đầu để tìm kiếm, cần phân tích dữ liệu chặt chẽ và nghiên cứu người dùng để hiểu được.

Tuy feedback từ hội thoại được chú ý nhiều hơn nhờ sự phổ biến của các bot trò chuyện, đây đã là lĩnh vực nghiên cứu sôi động nhiều năm trước khi ChatGPT ra đời. Cộng đồng reinforcement learning đã cố làm cho các thuật toán RL học từ natural language feedback từ cuối thập niên 2010, nhiều công trình cho kết quả hứa hẹn; xem [Fu et al. (2019)](https://arxiv.org/abs/1902.07742); [Goyal et al. (2019)](https://arxiv.org/abs/1903.02020); [Zhou and Small (2020)](https://arxiv.org/abs/2008.06924); và [Sumers et al. (2020)](https://arxiv.org/abs/2009.14715)). Natural language feedback cũng được quan tâm lớn ở các ứng dụng AI hội thoại đời đầu như Amazon Alexa ([Ponnusamy et al., 2019](https://arxiv.org/abs/1911.02557); [Park et al., 2020](https://arxiv.org/abs/2010.12251)), tính năng điều khiển bằng giọng nói của Spotify ([Xiao et al., 2021](https://oreil.ly/m8o0h)), và Yahoo! Voice ([Hashimoto and Sassano, 2018](https://oreil.ly/bGAeG)).

#### Natural language feedback

Feedback trích từ nội dung tin nhắn được gọi là natural language feedback (feedback bằng ngôn ngữ tự nhiên). Dưới đây là vài tín hiệu natural language feedback cho bạn biết cuộc hội thoại đang diễn ra thế nào. Theo dõi các tín hiệu này trong production rất hữu ích để giám sát hiệu năng ứng dụng.

**Dừng sớm**

Nếu người dùng kết thúc phản hồi sớm, ví dụ dừng việc sinh phản hồi giữa chừng, thoát ứng dụng (với ứng dụng web và mobile), bảo model dừng lại (với voice assistant), hoặc đơn giản là bỏ lửng agent (ví dụ không trả lời agent bạn muốn nó làm theo phương án nào), nhiều khả năng cuộc hội thoại đang không ổn.

**Sửa lỗi**

Nếu người dùng bắt đầu câu tiếp theo bằng “No, …” (Không, …) hay “I meant, …” (Ý tôi là, …), phản hồi của model nhiều khả năng đã lệch.

Để sửa lỗi, người dùng có thể thử diễn đạt lại yêu cầu. Hình 10-12 cho thấy ví dụ người dùng cố sửa sự hiểu lầm của model. Các lần diễn đạt lại có thể được phát hiện bằng heuristic hoặc model ML.

![Hình 10-12. Người dùng dừng việc sinh sớm và diễn đạt lại câu hỏi.](images/10-ai-engineering-architecture-and-user-feedback/fig-12.png)

*Hình 10-12. Vì người dùng vừa dừng việc sinh sớm vừa diễn đạt lại câu hỏi, có thể suy ra model đã hiểu sai ý định của yêu cầu ban đầu.*

Người dùng cũng có thể chỉ ra những điều cụ thể mà model lẽ ra nên làm khác. Ví dụ, nếu người dùng yêu cầu model tóm tắt một câu chuyện và model nhầm nhân vật, người dùng này có thể đưa feedback như: “Bill là nghi phạm, không phải nạn nhân.” Model nên tiếp nhận được feedback này và sửa lại bản tóm tắt.

Loại feedback sửa hành động này đặc biệt phổ biến với các use case agentic, khi người dùng có thể đẩy nhẹ agent về phía những hành động tối ưu hơn. Ví dụ, nếu người dùng giao cho agent task phân tích thị trường về công ty XYZ, người dùng có thể đưa feedback như “Bạn cũng nên xem trang GitHub của XYZ” hoặc “Xem hồ sơ X của CEO”.

Đôi khi, người dùng muốn model tự sửa bằng cách yêu cầu xác nhận tường minh, như “Are you sure?” (Bạn chắc không?), “Check again” (Kiểm tra lại đi), hay “Show me the sources” (Cho tôi xem nguồn). Điều này không nhất thiết nghĩa là model trả lời sai. Tuy nhiên, nó có thể nghĩa là câu trả lời của model thiếu chi tiết người dùng đang tìm. Nó cũng có thể cho thấy sự thiếu tin tưởng chung vào model của bạn.

Một số ứng dụng cho người dùng sửa trực tiếp phản hồi của model. Ví dụ, nếu người dùng yêu cầu model sinh code, rồi người dùng sửa code được sinh, đó là tín hiệu rất mạnh rằng đoạn code bị sửa chưa đúng lắm.

Chỉnh sửa của người dùng cũng là nguồn preference data (dữ liệu sở thích) quý giá. Nhắc lại rằng preference data, thường ở định dạng (truy vấn, phản hồi thắng, phản hồi thua), có thể dùng để align model với sở thích con người. Mỗi lần người dùng sửa tạo nên một ví dụ preference, trong đó phản hồi gốc được sinh là phản hồi thua và phản hồi đã sửa là phản hồi thắng.

**Phàn nàn**

Thường thì người dùng chỉ phàn nàn về đầu ra của ứng dụng mà không cố sửa. Ví dụ, họ có thể phàn nàn rằng câu trả lời sai, không liên quan, độc hại, dài dòng, thiếu chi tiết, hoặc đơn giản là dở. Bảng 10-1 cho thấy tám nhóm natural language feedback thu được từ việc tự động phân cụm dataset FITS (Feedback for Interactive Talk & Search) ([Xu et al., 2022](https://arxiv.org/abs/2208.03270)).

**Bảng 10-1. Các loại feedback rút ra từ việc tự động phân cụm dataset FITS (Xu et al., 2022). Kết quả từ [Yuan et al. (2023)](https://arxiv.org/abs/2306.13588).**

| **Nhóm** | **Loại feedback** | **Số lượng** | **%** |
|---|---|---|---|
| 1 | Làm rõ lại yêu cầu của họ. | 3702 | 26.54% |
| 2 | Phàn nàn rằng bot (1) không trả lời câu hỏi, hoặc (2) đưa thông tin không liên quan, hoặc (3) bảo người dùng tự tìm câu trả lời. | 2260 | 16.20% |
| 3 | Chỉ ra các kết quả tìm kiếm cụ thể có thể trả lời câu hỏi. | 2255 | 16.17% |
| 4 | Gợi ý bot nên dùng các kết quả tìm kiếm. | 2130 | 15.27% |
| 5 | Nói rằng câu trả lời (1) sai sự thật, hoặc (2) không dựa trên kết quả tìm kiếm. | 1572 | 11.27% |
| 6 | Chỉ ra rằng câu trả lời của bot không cụ thể/chính xác/đầy đủ/chi tiết. | 1309 | 9.39% |
| 7 | Chỉ ra rằng bot không tự tin vào câu trả lời và luôn mở đầu bằng “I am not sure” (Tôi không chắc) hoặc “I don’t know” (Tôi không biết). | 582 | 4.17% |
| 8 | Phàn nàn về việc lặp lại/thô lỗ trong phản hồi của bot. | 137 | 0.99% |

Hiểu được bot làm người dùng thất vọng ra sao là điều cốt yếu để làm nó tốt hơn. Ví dụ, nếu biết người dùng không thích câu trả lời dài dòng, bạn có thể đổi prompt của bot để nó súc tích hơn. Nếu người dùng không hài lòng vì câu trả lời thiếu chi tiết, bạn có thể prompt bot cụ thể hơn.

**Cảm xúc**

Phàn nàn cũng có thể là những biểu lộ cảm xúc tiêu cực chung chung (bực bội, thất vọng, chế giễu, v.v.) mà không giải thích lý do, chẳng hạn “Uggh”. Nghe có vẻ đen tối kiểu phản địa đàng, nhưng phân tích cảm xúc của người dùng suốt các cuộc hội thoại với bot có thể cho bạn hiểu bot đang làm ra sao. Một số call center theo dõi giọng người dùng suốt cuộc gọi. Nếu người dùng ngày càng lớn tiếng, có gì đó không ổn. Ngược lại, nếu ai đó bắt đầu cuộc trò chuyện trong giận dữ nhưng kết thúc vui vẻ, cuộc trò chuyện có lẽ đã giải quyết được vấn đề của họ.

Natural language feedback cũng có thể suy ra từ phản hồi của model. Một tín hiệu quan trọng là *refusal rate* (tỷ lệ từ chối) của model. Nếu model nói những câu như “Xin lỗi, tôi không biết cái đó” hay “Là một language model, tôi không thể làm …”, người dùng có lẽ không vui.

#### Các loại conversational feedback khác

Các loại conversational feedback khác có thể rút ra từ hành động của người dùng thay vì tin nhắn.

**Sinh lại**

Nhiều ứng dụng cho người dùng sinh một phản hồi khác, đôi khi bằng model khác. Nếu người dùng chọn sinh lại (regeneration), có thể vì họ không hài lòng với phản hồi đầu. Tuy nhiên, cũng có thể phản hồi đầu đã đủ tốt, nhưng người dùng muốn có các phương án để so sánh. Điều này đặc biệt phổ biến với các yêu cầu sáng tạo như sinh ảnh hay truyện.

Tín hiệu sinh lại cũng có thể mạnh hơn ở các ứng dụng tính phí theo mức dùng so với ứng dụng thuê bao. Với tính phí theo mức dùng, người dùng ít có khả năng sinh lại và tốn thêm tiền chỉ vì tò mò.

Cá nhân tôi thường chọn sinh lại với các yêu cầu phức tạp để bảo đảm phản hồi của model nhất quán. Nếu hai phản hồi cho câu trả lời mâu thuẫn, tôi không tin được cái nào.

Sau khi sinh lại, một số ứng dụng có thể hỏi thẳng để so sánh phản hồi mới với phản hồi trước, như trong Hình 10-13. Dữ liệu tốt hơn hay tệ hơn này, một lần nữa, có thể dùng cho preference finetuning.

![Hình 10-13. ChatGPT hỏi feedback so sánh khi người dùng sinh lại phản hồi.](images/10-ai-engineering-architecture-and-user-feedback/fig-13.png)

*Hình 10-13. ChatGPT hỏi feedback so sánh khi người dùng sinh lại một phản hồi khác.*

**Sắp xếp hội thoại**

Những hành động người dùng làm để sắp xếp hội thoại, như xóa, đổi tên, chia sẻ và đánh dấu, cũng có thể là tín hiệu. Xóa một cuộc hội thoại là tín hiệu khá mạnh rằng nó tệ, trừ khi đó là cuộc hội thoại đáng xấu hổ và người dùng muốn xóa dấu vết. Đổi tên cuộc hội thoại gợi ý rằng nó tốt, nhưng tiêu đề tự sinh thì dở.

**Độ dài hội thoại**

Một tín hiệu khác hay được theo dõi là *số lượt mỗi cuộc hội thoại*. Đây là tín hiệu tích cực hay tiêu cực tùy vào ứng dụng. Với AI companion, cuộc trò chuyện dài có thể cho thấy người dùng thích trò chuyện. Tuy nhiên, với chatbot hướng đến năng suất như hỗ trợ khách hàng, cuộc trò chuyện dài có thể cho thấy bot giúp người dùng giải quyết vấn đề kém hiệu quả.

**Độ đa dạng của đối thoại**

Độ dài hội thoại cũng có thể được diễn giải cùng với *độ đa dạng đối thoại*, đo bằng số token hoặc chủ đề khác nhau. Ví dụ, nếu cuộc trò chuyện dài nhưng bot cứ lặp vài câu, người dùng có thể đang kẹt trong vòng lặp.

Explicit feedback dễ diễn giải hơn, nhưng đòi hỏi người dùng thêm công sức. Vì nhiều người dùng có thể không sẵn lòng bỏ thêm công đó, explicit feedback có thể thưa thớt, nhất là ở các ứng dụng có lượng người dùng nhỏ. Explicit feedback cũng chịu response bias. Ví dụ, người dùng không vui có thể dễ phàn nàn hơn, khiến feedback trông tiêu cực hơn thực tế.

Implicit feedback dồi dào hơn (cái gì có thể coi là implicit feedback chỉ bị giới hạn bởi trí tưởng tượng của bạn), nhưng nhiễu hơn. Diễn giải tín hiệu ngầm ẩn có thể khó. Ví dụ, chia sẻ một cuộc hội thoại có thể là tín hiệu tiêu cực hoặc tích cực. Chẳng hạn, một người bạn của tôi chủ yếu chia sẻ hội thoại khi model mắc lỗi rành rành, còn một người bạn khác chủ yếu chia sẻ những hội thoại hữu ích với đồng nghiệp. *Điều quan trọng là nghiên cứu người dùng để hiểu vì sao họ làm mỗi hành động*.

Thêm nhiều tín hiệu có thể giúp làm rõ ý định. Ví dụ, nếu người dùng diễn đạt lại câu hỏi sau khi chia sẻ link, có thể cuộc hội thoại không đáp ứng kỳ vọng của họ. Trích xuất, diễn giải và tận dụng phản hồi ngầm ẩn từ hội thoại là một lĩnh vực nghiên cứu nhỏ nhưng đang phát triển.[8]

### Thiết kế Feedback

Nếu bạn chưa chắc nên thu thập feedback nào, tôi hy vọng phần trước đã cho bạn vài ý tưởng.

Phần này bàn về khi nào và làm cách nào thu thập feedback quý giá này.

#### Khi nào thu thập feedback

Feedback có thể và nên được thu thập trong suốt hành trình người dùng. Người dùng nên có tùy chọn đưa feedback, nhất là để báo lỗi, bất cứ khi nào phát sinh nhu cầu. Tuy nhiên, tùy chọn thu thập feedback nên không gây phiền. Nó không nên cản trở workflow của người dùng. Dưới đây là vài chỗ mà user feedback có thể đặc biệt giá trị.

**Lúc bắt đầu**

Khi người dùng vừa đăng ký, user feedback có thể giúp hiệu chỉnh ứng dụng cho người đó. Ví dụ, một ứng dụng face ID trước tiên phải quét khuôn mặt bạn mới hoạt động được. Voice assistant có thể yêu cầu bạn đọc to một câu để nhận diện giọng bạn cho wake word (từ đánh thức để kích hoạt voice assistant, như “Hey Google”). Ứng dụng học ngoại ngữ có thể hỏi bạn vài câu để đánh giá trình độ. Với một số ứng dụng, như face ID, việc hiệu chỉnh là cần thiết. Tuy nhiên, với các ứng dụng khác, feedback ban đầu nên là tùy chọn, vì nó tạo ma sát khiến người dùng ngại dùng thử sản phẩm. Nếu người dùng không chỉ rõ sở thích, bạn có thể fallback về một tùy chọn trung tính và hiệu chỉnh dần theo thời gian.

**Khi có chuyện xấu xảy ra**

Khi model hallucinate một phản hồi, chặn yêu cầu chính đáng, sinh ảnh gây tổn hại, hay phản hồi quá lâu, người dùng nên có thể báo cho bạn những lỗi này. Bạn có thể cho người dùng tùy chọn downvote phản hồi, sinh lại bằng cùng model, hoặc đổi sang model khác. Người dùng cũng có thể chỉ đưa feedback kiểu hội thoại như “Bạn sai rồi”, “Sáo quá”, hay “Tôi muốn ngắn hơn”.

Lý tưởng là khi sản phẩm mắc lỗi, người dùng vẫn hoàn thành được task của mình. Ví dụ, nếu model phân loại sai một sản phẩm, người dùng có thể sửa danh mục. Hãy để người dùng cộng tác với AI. Nếu vậy không được, hãy để họ cộng tác với con người. Nhiều bot hỗ trợ khách hàng đề nghị chuyển người dùng sang nhân viên khi cuộc trò chuyện kéo dài hoặc người dùng có vẻ bực bội.

Một ví dụ về cộng tác người và AI là chức năng *inpainting* trong sinh ảnh.[9] Nếu ảnh sinh ra chưa đúng điều người dùng cần, họ có thể chọn một vùng ảnh và mô tả bằng prompt cách làm cho tốt hơn. Hình 10-14 cho thấy ví dụ inpainting với [DALL-E](https://oreil.ly/Edew9) (OpenAI, 2021). Tính năng này cho phép người dùng có kết quả tốt hơn, đồng thời đem lại feedback chất lượng cao cho nhà phát triển.

![Hình 10-14. Ví dụ inpainting trong DALL-E.](images/10-ai-engineering-architecture-and-user-feedback/fig-14.png)

*Hình 10-14. Ví dụ về cách inpainting hoạt động trong DALL-E. Ảnh của [OpenAI](https://oreil.ly/nAplp).*

**Khi model kém tự tin**

Khi model không chắc về một hành động, bạn có thể hỏi feedback của người dùng để tăng độ tự tin của nó. Ví dụ, với yêu cầu tóm tắt một bài báo, nếu model không chắc người dùng thích bản tóm tắt ngắn, tổng quan hay bản tóm tắt chi tiết từng phần, model có thể xuất cả hai bản cạnh nhau, giả sử việc sinh hai bản không làm tăng latency cho người dùng. Người dùng có thể chọn bản mình thích. Tín hiệu so sánh như vậy có thể dùng cho preference finetuning. Hình 10-15 cho thấy ví dụ về comparative evaluation trong production.

![Hình 10-15. So sánh hai phản hồi ChatGPT cạnh nhau.](images/10-ai-engineering-architecture-and-user-feedback/fig-15.png)

*Hình 10-15. So sánh hai phản hồi ChatGPT đặt cạnh nhau.*

Hiển thị hai phản hồi đầy đủ cho người dùng chọn nghĩa là yêu cầu họ đưa explicit feedback. Người dùng có thể không có thời gian đọc hai phản hồi đầy đủ hoặc không đủ quan tâm để đưa feedback thấu đáo. Điều này có thể dẫn đến phiếu bầu nhiễu. Một số ứng dụng, như Google Gemini, chỉ hiển thị phần đầu của mỗi phản hồi, như trong Hình 10-16. Người dùng có thể bấm để mở rộng phản hồi muốn đọc. Tuy nhiên, chưa rõ hiển thị cạnh nhau phản hồi đầy đủ hay một phần cho feedback đáng tin hơn.[10]

![Hình 10-16. Google Gemini hiển thị một phần các phản hồi cạnh nhau để lấy feedback so sánh.](images/10-ai-engineering-architecture-and-user-feedback/fig-16.png)

*Hình 10-16. Google Gemini hiển thị một phần các phản hồi cạnh nhau để lấy feedback so sánh. Người dùng phải bấm vào phản hồi muốn đọc thêm, điều này cho feedback về phản hồi nào họ thấy hứa hẹn hơn.*

Một ví dụ khác là ứng dụng sắp xếp ảnh tự động gắn tag cho ảnh của bạn để trả lời được các truy vấn như “Cho tôi xem tất cả ảnh của X”. Khi không chắc hai người có phải là một, nó có thể hỏi bạn, như Google Photos làm trong Hình 10-17.

![Hình 10-17. Google Photos hỏi feedback của người dùng khi không chắc chắn.](images/10-ai-engineering-architecture-and-user-feedback/fig-17.png)

*Hình 10-17. Google Photos hỏi feedback của người dùng khi không chắc chắn. Hai ảnh mèo do ChatGPT sinh.*

Bạn có thể thắc mắc: còn feedback khi có chuyện tốt thì sao? Những hành động người dùng có thể làm để bày tỏ sự hài lòng gồm thumbs up, đánh dấu yêu thích, hay chia sẻ. Tuy nhiên, [human interface guideline](https://oreil.ly/GeZvj) của Apple khuyến cáo không nên hỏi cả feedback tích cực lẫn tiêu cực. Ứng dụng của bạn nên mặc định cho kết quả tốt. Xin feedback về kết quả tốt có thể khiến người dùng có ấn tượng rằng kết quả tốt là ngoại lệ. Rốt cuộc, nếu người dùng hài lòng, họ sẽ tiếp tục dùng ứng dụng.

Tuy nhiên, nhiều người tôi từng nói chuyện tin rằng người dùng nên có tùy chọn đưa feedback khi gặp điều gì tuyệt vời. Một product manager của một sản phẩm AI phổ biến cho biết đội của cô cần feedback tích cực vì nó tiết lộ những tính năng người dùng yêu thích đến mức đưa feedback nhiệt tình. Điều này cho phép đội tập trung trau chuốt một số ít tính năng tác động lớn thay vì dàn trải nguồn lực cho nhiều tính năng đem lại giá trị tăng thêm ít ỏi.

Một số người tránh xin feedback tích cực vì lo nó làm rối giao diện hoặc gây khó chịu cho người dùng. Tuy nhiên, rủi ro này có thể kiểm soát bằng cách giới hạn tần suất xin feedback. Ví dụ, nếu bạn có lượng người dùng lớn, mỗi lần chỉ hiện đề nghị cho 1% người dùng có thể giúp thu đủ feedback mà không làm gián đoạn trải nghiệm của đa số. Hãy nhớ rằng tỷ lệ người dùng được hỏi càng nhỏ, rủi ro bias trong feedback càng lớn. Dù vậy, với nhóm đủ lớn, feedback có thể đem lại những hiểu biết có ý nghĩa về sản phẩm.

#### Cách thu thập feedback

Feedback nên tích hợp liền mạch vào workflow của người dùng. Người dùng nên đưa feedback dễ dàng mà không phải làm thêm việc. Việc thu thập feedback không nên làm gián đoạn trải nghiệm người dùng và nên dễ bỏ qua. Nên có động lực để người dùng đưa feedback tốt.

Một ví dụ thường được dẫn như thiết kế feedback tốt là từ ứng dụng sinh ảnh Midjourney. Với mỗi prompt, Midjourney sinh một bộ (bốn) ảnh và cho người dùng các tùy chọn sau, như trong Hình 10-18:

1. Sinh phiên bản unscaled của bất kỳ ảnh nào trong số này.
2. Sinh biến thể cho bất kỳ ảnh nào trong số này.
3. Sinh lại.

Tất cả các tùy chọn này cho Midjourney những tín hiệu khác nhau. Tùy chọn 1 và 2 cho Midjourney biết ảnh nào trong bốn ảnh người dùng cho là hứa hẹn nhất. Tùy chọn 1 cho tín hiệu tích cực mạnh nhất về ảnh được chọn. Tùy chọn 2 cho tín hiệu tích cực yếu hơn. Tùy chọn 3 báo hiệu không ảnh nào đủ tốt. Tuy nhiên, người dùng có thể chọn sinh lại ngay cả khi các ảnh hiện có đã tốt, chỉ để xem còn gì khác.

![Hình 10-18. Workflow của Midjourney cho phép ứng dụng thu thập implicit feedback.](images/10-ai-engineering-architecture-and-user-feedback/fig-18.png)

*Hình 10-18. Workflow của Midjourney cho phép ứng dụng thu thập implicit feedback.*

Các code assistant như GitHub Copilot có thể hiển thị bản nháp bằng màu nhạt hơn văn bản chính thức, như trong Hình 10-19. Người dùng có thể nhấn phím Tab để nhận gợi ý hoặc đơn giản tiếp tục gõ để bỏ qua, cả hai đều cung cấp feedback.

![Hình 10-19. GitHub Copilot giúp dễ dàng đề xuất và từ chối gợi ý.](images/10-ai-engineering-architecture-and-user-feedback/fig-19.png)

*Hình 10-19. GitHub Copilot giúp việc đưa gợi ý và từ chối gợi ý đều dễ dàng.*

Một trong những thách thức lớn nhất của các ứng dụng AI độc lập như ChatGPT và Claude là chúng không được tích hợp vào workflow hằng ngày của người dùng, khiến khó thu thập feedback chất lượng cao như các sản phẩm tích hợp như GitHub Copilot làm được. Ví dụ, nếu Gmail gợi ý một bản nháp email, Gmail có thể theo dõi bản nháp được dùng hay sửa ra sao. Tuy nhiên, nếu bạn dùng ChatGPT để viết email, ChatGPT không biết email được sinh có thực sự được gửi đi không.

Chỉ riêng feedback có thể hữu ích cho product analytics. Ví dụ, chỉ cần thông tin thumbs up/thumbs down là tính được tần suất người dùng vui hay không vui với sản phẩm. Tuy nhiên, để phân tích sâu hơn, bạn sẽ cần context quanh feedback, chẳng hạn 5 đến 10 lượt đối thoại trước đó. Context này có thể giúp bạn tìm ra chuyện gì đã sai. Tuy nhiên, có thể không lấy được context này nếu không có sự đồng ý tường minh của người dùng, nhất là khi context có thể chứa thông tin định danh cá nhân.

Vì lý do này, một số sản phẩm đưa vào thỏa thuận dịch vụ các điều khoản cho phép họ truy cập dữ liệu người dùng để phân tích và cải thiện sản phẩm. Với ứng dụng không có điều khoản như vậy, user feedback có thể gắn với một luồng hiến tặng dữ liệu người dùng, trong đó người dùng được mời hiến tặng (tức chia sẻ) dữ liệu tương tác gần đây kèm feedback. Ví dụ, khi gửi feedback, bạn có thể được mời tích vào ô để chia sẻ dữ liệu gần đây làm context cho feedback này.

Giải thích cho người dùng feedback của họ được dùng ra sao có thể thúc đẩy họ đưa nhiều feedback hơn và tốt hơn. Bạn dùng feedback của người dùng để cá nhân hóa sản phẩm cho người đó, để thu thập thống kê về mức sử dụng chung, hay để huấn luyện model mới? Nếu người dùng lo về quyền riêng tư, hãy trấn an rằng dữ liệu của họ sẽ không dùng để huấn luyện model hoặc không rời khỏi thiết bị của họ (chỉ khi điều đó đúng).

Đừng bắt người dùng làm điều bất khả. Ví dụ, nếu bạn thu thập tín hiệu so sánh từ người dùng, đừng bắt họ chọn giữa hai phương án họ không hiểu. Chẳng hạn, tôi từng bí khi ChatGPT yêu cầu tôi chọn giữa hai câu trả lời khả dĩ cho một câu hỏi thống kê, như trong Hình 10-20. Giá mà có tùy chọn để tôi nói “Tôi không biết”.

![Hình 10-20. ChatGPT yêu cầu người dùng chọn phản hồi họ thích hơn.](images/10-ai-engineering-architecture-and-user-feedback/fig-20.png)

*Hình 10-20. Ví dụ ChatGPT yêu cầu người dùng chọn phản hồi họ thích hơn. Tuy nhiên, với câu hỏi toán như thế này, đáp án đúng không nên là chuyện sở thích.*

Thêm icon và tooltip cho tùy chọn nếu chúng giúp người ta hiểu. Tránh thiết kế có thể làm người dùng bối rối. Chỉ dẫn mơ hồ có thể dẫn đến feedback nhiễu. Tôi từng tổ chức một workshop về tối ưu GPU và dùng Luma để thu thập feedback. Khi đọc feedback tiêu cực, tôi bối rối. Dù các câu trả lời đều tích cực, số sao lại là 1/5. Đào sâu hơn, tôi nhận ra Luma dùng emoji để biểu diễn các con số trong form thu thập feedback, nhưng emoji giận dữ, ứng với đánh giá một sao, lại được đặt ở chỗ của đánh giá năm sao, như trong Hình 10-21.

Hãy lưu tâm xem bạn muốn feedback của người dùng là riêng tư hay công khai. Ví dụ, nếu người dùng thích thứ gì đó, bạn có muốn thông tin này hiển thị cho người khác không? Trong những ngày đầu, feedback của Midjourney (ai đó chọn upscale một ảnh, sinh biến thể, hay sinh lại một loạt ảnh khác) là công khai.

![Hình 10-21. Luma đặt emoji giận dữ ở chỗ của đánh giá năm sao.](images/10-ai-engineering-architecture-and-user-feedback/fig-21.png)

*Hình 10-21. Vì Luma đặt emoji giận dữ, ứng với đánh giá một sao, vào chỗ lẽ ra là đánh giá năm sao, một số người dùng đã chọn nhầm nó cho những đánh giá tích cực.*

Mức hiển thị của một tín hiệu có thể ảnh hưởng sâu sắc đến hành vi người dùng, trải nghiệm người dùng và chất lượng feedback. Người dùng có xu hướng thẳng thắn hơn khi riêng tư (ít khả năng hoạt động của họ bị phán xét hơn[11]), điều này có thể cho tín hiệu chất lượng cao hơn. Năm 2024, X (trước đây là Twitter) chuyển “like” thành [riêng tư](https://x.com/elonmusk/status/1800905349148664295). Elon Musk, chủ sở hữu X, cho biết [số like tăng đáng kể](https://x.com/elonmusk/status/1801045558318313746) sau thay đổi này.

Tuy nhiên, tín hiệu riêng tư có thể làm giảm khả năng khám phá và khả năng giải thích. Ví dụ, ẩn like khiến người dùng không tìm được các tweet mà người quen của họ đã thích. Nếu X gợi ý tweet dựa trên like của những người bạn theo dõi, ẩn like có thể khiến người dùng bối rối không hiểu vì sao một số tweet xuất hiện trong feed.

### Hạn chế của feedback

Không nghi ngờ gì về giá trị của user feedback đối với nhà phát triển ứng dụng. Tuy nhiên, feedback không phải bữa trưa miễn phí. Nó đi kèm những hạn chế riêng.

#### Bias

Như mọi dữ liệu khác, user feedback có bias. Điều quan trọng là hiểu các bias này và thiết kế hệ thống feedback xoay quanh chúng. Mỗi ứng dụng có bias riêng. Dưới đây là vài ví dụ về bias trong feedback để bạn hình dung cần để ý điều gì:

- **Leniency bias** (bias khoan dung): Leniency bias là xu hướng người ta chấm mọi thứ tích cực hơn mức xứng đáng, thường để tránh xung đột vì cảm thấy buộc phải tử tế hoặc vì đó là lựa chọn dễ nhất. Hãy hình dung bạn đang vội và một ứng dụng yêu cầu đánh giá một giao dịch. Bạn không hài lòng, nhưng biết rằng nếu đánh giá tiêu cực sẽ bị yêu cầu nêu lý do, nên bạn cứ chọn tích cực cho xong. Đây cũng là lý do bạn không nên bắt người ta làm thêm việc để có feedback.<br>Trên thang năm sao, bốn và năm sao thường nhằm chỉ trải nghiệm tốt. Tuy nhiên, trong nhiều trường hợp, người dùng có thể cảm thấy bị áp lực phải chấm năm sao, dành bốn sao cho khi có gì đó sai. Theo [Uber](https://oreil.ly/18tY4), năm 2015, đánh giá trung bình của tài xế là 4,8, điểm dưới 4,6 khiến tài xế có nguy cơ bị ngưng hoạt động.<br>Bias này không nhất thiết là vấn đề chí mạng. Mục tiêu của Uber là phân biệt tài xế tốt với tài xế tệ. Ngay cả với bias này, hệ thống đánh giá của họ có vẻ giúp họ đạt mục tiêu. Điều thiết yếu là nhìn vào phân bố đánh giá của người dùng để phát hiện bias này.<br>Nếu muốn feedback chi tiết hơn, loại bỏ hàm ý tiêu cực mạnh gắn với điểm thấp có thể giúp người ta thoát khỏi bias này. Ví dụ, thay vì hiển thị cho người dùng các số từ một đến năm, hãy hiển thị các tùy chọn như sau:
  - “Chuyến đi tuyệt vời. Tài xế tuyệt vời.”
  - “Khá ổn.”
  - “Không có gì phàn nàn nhưng cũng không có gì xuất sắc.”
  - “Đáng lẽ có thể tốt hơn.”
  - “Đừng ghép tôi với tài xế này nữa.”[12]
- **Tính ngẫu nhiên**: Người dùng thường đưa feedback ngẫu nhiên, không phải do ác ý, mà vì thiếu động lực để đưa ý kiến thấu đáo hơn. Ví dụ, khi hai phản hồi dài được hiển thị cạnh nhau để so sánh, người dùng có thể không muốn đọc cả hai và cứ bấm đại một cái. Trong trường hợp Midjourney, người dùng cũng có thể chọn đại một ảnh để sinh biến thể.
- **Position bias** (bias vị trí): Vị trí một tùy chọn được trình bày cho người dùng ảnh hưởng đến cách nó được nhìn nhận. Người dùng nhìn chung dễ bấm vào gợi ý đầu hơn gợi ý thứ hai. Nếu người dùng bấm vào gợi ý đầu, điều đó không nhất thiết nghĩa là nó là gợi ý tốt.<br>Khi thiết kế hệ thống feedback, có thể giảm bias này bằng cách thay đổi ngẫu nhiên vị trí các gợi ý hoặc xây dựng một model tính tỷ lệ thành công thực của gợi ý dựa trên vị trí của nó.
- **Preference bias** (bias sở thích): Nhiều bias khác có thể ảnh hưởng đến feedback của một người, một số đã được bàn trong sách này. Ví dụ, người ta có thể thích phản hồi dài hơn trong so sánh cạnh nhau, dù phản hồi dài hơn kém chính xác: độ dài dễ nhận ra hơn sự thiếu chính xác. Một bias khác là [*recency bias*](https://oreil.ly/acfq0), khi người ta có xu hướng thiên về câu trả lời thấy sau cùng khi so sánh hai câu trả lời.

Điều quan trọng là soi xét user feedback để phát hiện các bias của nó. Hiểu các bias này sẽ giúp bạn diễn giải feedback đúng, tránh các quyết định sản phẩm sai lạc.

#### Degenerate feedback loop

Hãy nhớ rằng user feedback không đầy đủ. Bạn chỉ nhận được feedback về những gì bạn cho người dùng thấy.

Trong hệ thống dùng user feedback để thay đổi hành vi của model, *degenerate feedback loop* (vòng lặp feedback thoái hóa) có thể phát sinh. Degenerate feedback loop xảy ra khi chính các dự đoán ảnh hưởng đến feedback, rồi feedback lại ảnh hưởng đến phiên bản model kế tiếp, khuếch đại các bias ban đầu.

Hãy hình dung bạn đang xây hệ thống gợi ý video. Video xếp hạng cao hiện lên trước nên được bấm nhiều hơn, củng cố niềm tin của hệ thống rằng chúng là lựa chọn tốt nhất. Ban đầu, khác biệt giữa hai video A và B có thể nhỏ, nhưng vì A được xếp cao hơn một chút, nó được bấm nhiều hơn, và hệ thống cứ tiếp tục đẩy nó lên. Theo thời gian, thứ hạng của A vọt lên, bỏ B lại phía sau. Vòng lặp feedback này là lý do video phổ biến tiếp tục phổ biến, khiến video mới khó bứt lên. Vấn đề này được gọi là “exposure bias”, “popularity bias” hay “filter bubble”, và đã được nghiên cứu kỹ.

Degenerate feedback loop có thể làm thay đổi trọng tâm sản phẩm và tập người dùng của bạn. Hãy hình dung ban đầu, một số ít người dùng đưa feedback rằng họ thích ảnh mèo. Hệ thống nắm được điều này và bắt đầu sinh thêm ảnh có mèo. Việc này thu hút người yêu mèo, họ đưa thêm feedback rằng ảnh mèo là tốt, khuyến khích hệ thống sinh còn nhiều mèo hơn. Chẳng mấy chốc, ứng dụng của bạn thành thiên đường mèo. Ở đây tôi dùng ảnh mèo làm ví dụ, nhưng cùng cơ chế này có thể khuếch đại các bias khác, như phân biệt chủng tộc, phân biệt giới tính và sở thích nội dung khiêu dâm.

Hành động theo user feedback cũng có thể biến một conversational agent thành, không có từ nào hay hơn, một kẻ nói dối. Nhiều nghiên cứu cho thấy huấn luyện model trên user feedback có thể dạy nó đưa cho người dùng điều mà nó nghĩ người dùng muốn, ngay cả khi đó không phải điều chính xác hay có lợi nhất ([Stray, 2023](https://oreil.ly/jtt2m)). [Sharma et al. (2023)](https://arxiv.org/abs/2310.13548) cho thấy các AI model huấn luyện trên feedback của con người có xu hướng sycophancy (xu nịnh). Chúng dễ đưa ra phản hồi của người dùng khớp với quan điểm của người dùng đó hơn.

User feedback rất quan trọng để cải thiện trải nghiệm người dùng, nhưng nếu dùng bừa bãi, nó có thể duy trì bias và phá hỏng sản phẩm của bạn. Trước khi đưa feedback vào sản phẩm, hãy chắc rằng bạn hiểu các hạn chế của feedback này và tác động tiềm tàng của nó.

## Tóm tắt

Nếu mỗi chương trước tập trung vào một khía cạnh cụ thể của AI engineering, chương này xem xét toàn bộ quá trình xây dựng ứng dụng trên nền foundation model.

Chương gồm hai phần. Phần đầu bàn về một kiến trúc phổ biến cho ứng dụng AI. Tuy kiến trúc chính xác của mỗi ứng dụng có thể khác, kiến trúc tổng quan này cung cấp một khung để hiểu các thành phần khác nhau khớp với nhau thế nào. Tôi đã dùng cách tiếp cận từng bước khi xây kiến trúc này để bàn về thách thức ở mỗi bước và các kỹ thuật bạn có thể dùng để giải quyết.

Tuy cần tách các thành phần để giữ hệ thống có tính module và dễ bảo trì, sự tách bạch này rất linh hoạt. Có nhiều cách các thành phần chồng lấn chức năng. Ví dụ, guardrail có thể được triển khai trong inference service, model gateway, hoặc như một thành phần độc lập.

Mỗi thành phần thêm vào có thể làm hệ thống của bạn mạnh hơn, an toàn hơn hoặc nhanh hơn nhưng cũng làm tăng độ phức tạp, khiến nó chịu các failure mode mới. Một phần không thể thiếu của mọi hệ thống phức tạp là monitoring và observability. Observability gồm việc hiểu hệ thống lỗi ra sao, thiết kế metric và alert xoay quanh các lỗi, và bảo đảm hệ thống được thiết kế sao cho các lỗi này phát hiện và trace được. Tuy nhiều best practice và công cụ observability từ kỹ thuật phần mềm và ML truyền thống áp dụng được cho ứng dụng AI engineering, foundation model đưa vào các failure mode mới, đòi hỏi thêm metric và cân nhắc thiết kế.

Đồng thời, giao diện hội thoại cho phép những loại user feedback mới, mà bạn có thể tận dụng cho analytics, cải thiện sản phẩm và data flywheel. Phần thứ hai của chương bàn về các dạng conversational feedback khác nhau và cách thiết kế ứng dụng để thu thập chúng hiệu quả.

Theo truyền thống, thiết kế user feedback được xem là trách nhiệm của sản phẩm hơn là kỹ thuật, nên thường bị kỹ sư bỏ qua. Tuy nhiên, vì user feedback là nguồn dữ liệu trọng yếu để liên tục cải thiện AI model, ngày càng nhiều AI engineer tham gia vào quá trình này để bảo đảm họ nhận được dữ liệu cần thiết. Điều này củng cố ý từ Chương 1 rằng, so với ML engineering truyền thống, AI engineering đang tiến gần sản phẩm hơn. Đó là do cả data flywheel lẫn trải nghiệm sản phẩm ngày càng quan trọng với tư cách lợi thế cạnh tranh.

Nhiều thách thức AI, xét đến cốt lõi, là vấn đề hệ thống. Để giải quyết chúng, thường cần lùi lại và xem xét hệ thống như một tổng thể. Một vấn đề có thể được các thành phần khác nhau xử lý độc lập, hoặc một giải pháp có thể đòi hỏi nhiều thành phần cộng tác. Hiểu thấu đáo hệ thống là điều thiết yếu để giải quyết vấn đề thực, mở ra khả năng mới và bảo đảm an toàn.

**Chú thích**

[1] Một ví dụ là khi một nhân viên Samsung đưa thông tin độc quyền của Samsung vào ChatGPT, vô tình [làm lộ bí mật công ty](https://oreil.ly/_5RFN).

[2] Có thể người dùng yêu cầu model trả về phản hồi rỗng.

[3] Vài độc giả đọc sớm nói với tôi rằng ý tưởng bỏ qua guardrail để ưu tiên latency khiến họ gặp ác mộng.

[4] Tại thời điểm viết sách, tổng vốn hóa thị trường của vài công ty observability lớn nhất (Datadog, Splunk, Dynatrace, New Relic) gần 100 tỷ đô.

[5] Cuốn sách của tôi, [*Designing Machine Learning Systems*](https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/) (O’Reilly, 2022), cũng có một chương về monitoring. Bản nháp sớm của chương có trên blog của tôi tại [“Data Distribution Shifts and Monitoring”](https://huyenchip.com/2022/02/07/data-distribution-shifts-and-monitoring.html).

[6] Vì vậy, một số công cụ orchestrator muốn làm gateway. Thực tế, rất nhiều công cụ dường như muốn trở thành nền tảng end-to-end làm mọi thứ.

[7] Một bất lợi chính của việc ra mắt ứng dụng mã nguồn mở thay vì ứng dụng thương mại là thu thập user feedback khó hơn nhiều. Người dùng có thể lấy ứng dụng mã nguồn mở của bạn và tự deploy, còn bạn không biết ứng dụng được dùng thế nào.

[8] Bạn không chỉ thu thập được feedback về ứng dụng AI, mà còn có thể dùng AI để phân tích feedback.

[9] Giá mà có inpainting cho text-to-speech. Tôi thấy text-to-speech hoạt động tốt 95% thời gian, nhưng 5% còn lại có thể gây bực. AI có thể đọc sai tên hoặc không ngắt nghỉ trong đối thoại. Giá mà có ứng dụng cho tôi sửa đúng chỗ sai thay vì phải sinh lại toàn bộ audio.

[10] Khi tôi đặt câu hỏi này ở các sự kiện mình diễn thuyết, câu trả lời trái ngược nhau. Một số người cho rằng hiển thị phản hồi đầy đủ cho feedback đáng tin hơn vì cho người dùng nhiều thông tin hơn để quyết định. Đồng thời, một số người cho rằng một khi người dùng đã đọc hết phản hồi, không còn động lực để họ bấm vào cái tốt hơn.

[11] Xem [“Ted Cruz Blames Staffer for ‘Liking’ Porn Tweet”](https://oreil.ly/xKEVc) (Nelson and Everett, *POLITICO*, September 2017) và [“Kentucky Senator Whose Twitter Account ‘Liked’ Obscene Tweets Says He Was Hacked”](https://oreil.ly/ve1DN) (Liam Niemeyer, WKU Public Radio, March 2023).

[12] Các tùy chọn gợi ý ở đây chỉ để cho thấy cách viết lại tùy chọn. Chúng chưa được kiểm chứng.
