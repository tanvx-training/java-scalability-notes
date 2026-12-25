# Chương 1. Giới thiệu về xây dựng ứng dụng AI với Foundation Models

Nếu chỉ được dùng một từ để mô tả AI từ sau năm 2020, đó sẽ là *scale* (quy mô). Các AI model đằng sau những ứng dụng như ChatGPT, Gemini của Google và Midjourney có quy mô lớn đến mức chúng đang tiêu thụ [một phần không nhỏ](https://oreil.ly/J0IyO) điện năng của thế giới, và chúng ta có nguy cơ [cạn kiệt dữ liệu internet công khai](https://arxiv.org/abs/2211.04325) để huấn luyện chúng.

Việc scale up các AI model có hai hệ quả lớn. Thứ nhất, AI model ngày càng mạnh hơn và làm được nhiều task hơn, mở ra nhiều ứng dụng hơn. Ngày càng nhiều cá nhân và đội nhóm tận dụng AI để tăng năng suất, tạo giá trị kinh tế và nâng cao chất lượng cuộc sống.

Thứ hai, việc huấn luyện large language model (LLM) đòi hỏi dữ liệu, tài nguyên compute và nhân lực chuyên môn mà chỉ một số ít tổ chức đủ khả năng chi trả. Điều này dẫn đến sự xuất hiện của *model as a service*: model do số ít tổ chức này phát triển được cung cấp cho người khác sử dụng dưới dạng dịch vụ. Bất kỳ ai muốn tận dụng AI để xây dựng ứng dụng giờ đây đều có thể dùng các model này mà không cần đầu tư trước vào việc xây dựng model.

Tóm lại, nhu cầu về ứng dụng AI tăng lên trong khi rào cản gia nhập để xây dựng ứng dụng AI giảm xuống. Điều này đã biến *AI engineering* (quá trình xây dựng ứng dụng trên nền các model có sẵn) thành một trong những ngành kỹ thuật phát triển nhanh nhất.

Xây dựng ứng dụng trên nền các model machine learning (ML) không phải là điều mới. Rất lâu trước khi LLM nổi bật, AI đã vận hành nhiều ứng dụng, gồm gợi ý sản phẩm, phát hiện gian lận và dự đoán churn. Trong khi nhiều nguyên tắc đưa ứng dụng AI vào production vẫn giữ nguyên, thế hệ model quy mô lớn, sẵn dùng mới mang đến những khả năng mới và thách thức mới, và đó là trọng tâm của cuốn sách này.

Chương này mở đầu bằng phần tổng quan về foundation model, chất xúc tác chính đằng sau sự bùng nổ của AI engineering. Sau đó tôi sẽ bàn về một loạt use case AI thành công, mỗi use case minh họa điều AI làm tốt và chưa làm tốt. Khi khả năng của AI mở rộng từng ngày, việc dự đoán những khả năng tương lai của nó ngày càng khó. Tuy nhiên, các pattern ứng dụng hiện có có thể giúp phát hiện cơ hội ở hiện tại và gợi ý cách AI có thể tiếp tục được dùng trong tương lai.

Để khép lại chương, tôi sẽ trình bày tổng quan về AI stack mới, gồm những gì đã thay đổi với foundation model, những gì vẫn giữ nguyên, và vai trò của AI engineer ngày nay khác với ML engineer truyền thống thế nào.[1]

## Sự trỗi dậy của AI Engineering

Foundation model ra đời từ large language model, vốn lại bắt nguồn chỉ từ language model. Dù các ứng dụng như ChatGPT và Copilot của GitHub có vẻ như từ trên trời rơi xuống, chúng là đỉnh cao của hàng thập kỷ tiến bộ công nghệ, với những language model đầu tiên xuất hiện từ thập niên 1950. Phần này lần theo những đột phá then chốt đã cho phép sự tiến hóa từ language model đến AI engineering.

### Từ Language Model đến Large Language Model

Language model đã tồn tại từ lâu, nhưng chúng chỉ có thể phát triển đến quy mô như ngày nay nhờ *self-supervision*. Phần này điểm nhanh language model và self-supervision nghĩa là gì. Nếu đã quen với chúng, bạn cứ bỏ qua phần này.

#### Language model

Một *language model* mã hóa thông tin thống kê về một hoặc nhiều ngôn ngữ. Một cách trực quan, thông tin này cho biết một từ có khả năng xuất hiện đến đâu trong một context cho trước. Ví dụ, với context “My favorite color is __”, một language model mã hóa tiếng Anh sẽ dự đoán “blue” thường xuyên hơn “car”.

Bản chất thống kê của ngôn ngữ đã được phát hiện từ nhiều thế kỷ trước. Trong truyện năm 1905 [“The Adventure of the Dancing Men”](https://en.wikipedia.org/wiki/The_Adventure_of_the_Dancing_Men), Sherlock Holmes tận dụng thông tin thống kê đơn giản của tiếng Anh để giải mã những chuỗi hình người que bí ẩn. Vì chữ cái phổ biến nhất trong tiếng Anh là *E*, Holmes suy ra hình người que xuất hiện nhiều nhất hẳn phải đại diện cho *E*.

Về sau, Claude Shannon dùng những phương pháp thống kê tinh vi hơn để giải mã thông điệp của đối phương trong Thế chiến thứ hai. Công trình của ông về cách mô hình hóa tiếng Anh được công bố trong bài báo mang tính bước ngoặt năm 1951 [“Prediction and Entropy of Printed English”](https://oreil.ly/G_HBp). Nhiều khái niệm được giới thiệu trong bài báo này, gồm entropy, ngày nay vẫn được dùng trong language modeling.

Thuở ban đầu, một language model chỉ liên quan đến một ngôn ngữ. Tuy nhiên, ngày nay một language model có thể bao gồm nhiều ngôn ngữ.

Đơn vị cơ bản của language model là *token*. Một token có thể là một ký tự, một từ, hoặc một phần của từ (như -tion), tùy theo model.[2] Ví dụ, GPT-4, một model đằng sau ChatGPT, tách cụm “I can’t wait to build AI applications” thành chín token, như trong Hình 1-1. Lưu ý rằng trong ví dụ này, từ “can’t” được tách thành hai token, *can* và *’t*. Bạn có thể xem các model khác nhau của OpenAI tokenize văn bản thế nào trên [website của OpenAI](https://oreil.ly/0QI91).

![Hình 1-1. Ví dụ về cách GPT-4 tokenize một cụm từ.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-01.png)

*Hình 1-1. Ví dụ về cách GPT-4 tokenize một cụm từ.*

Quá trình tách văn bản gốc thành token gọi là *tokenization*. Với GPT-4, một token trung bình dài xấp xỉ [¾ độ dài một từ](https://oreil.ly/EYccr). Vậy 100 token tương đương khoảng 75 từ.

Tập hợp tất cả token mà model có thể làm việc được gọi là *vocabulary* của model. Bạn có thể dùng một số lượng token nhỏ để tạo ra rất nhiều từ khác nhau, tương tự cách bạn dùng vài chữ cái trong bảng chữ cái để tạo nhiều từ. Model [Mixtral 8x7B](https://oreil.ly/bxMcW) có vocabulary size 32.000. Vocabulary size của GPT-4 là [100.256](https://github.com/openai/tiktoken/blob/main/tiktoken/model.py). Phương pháp tokenization và vocabulary size do nhà phát triển model quyết định.

> **Lưu ý**
>
> Vì sao language model dùng *token* làm đơn vị thay vì *từ* hay *ký tự*? Có ba lý do chính:
>
> 1. So với ký tự, token cho phép model tách từ thành các thành phần có nghĩa. Ví dụ, “cooking” có thể tách thành “cook” và “ing”, cả hai thành phần đều mang một phần nghĩa của từ gốc.
> 2. Vì số token duy nhất ít hơn số từ duy nhất, vocabulary size của model giảm, giúp model hiệu quả hơn (như bàn ở Chương 2).
> 3. Token cũng giúp model xử lý các từ chưa biết. Chẳng hạn, một từ tự chế như “chatgpting” có thể tách thành “chatgpt” và “ing”, giúp model hiểu cấu trúc của nó. Token cân bằng giữa việc có ít đơn vị hơn từ mà vẫn giữ được nhiều nghĩa hơn từng ký tự.

Có hai loại language model chính: *masked language model* và *autoregressive language model*. Chúng khác nhau ở thông tin được dùng để dự đoán một token:

- **Masked language model**: Masked language model được huấn luyện để dự đoán các token bị thiếu ở bất kỳ vị trí nào trong một chuỗi, *dùng context cả trước lẫn sau token bị thiếu*. Về bản chất, masked language model được huấn luyện để điền vào chỗ trống. Ví dụ, với context “My favorite __ is blue”, masked language model sẽ dự đoán chỗ trống nhiều khả năng là “color”. Một ví dụ nổi tiếng về masked language model là bidirectional encoder representations from transformers, hay BERT ([Devlin et al., 2018](https://arxiv.org/abs/1810.04805)).

  Tại thời điểm viết sách, masked language model thường được dùng cho các task không sinh nội dung như sentiment analysis và phân loại văn bản. Chúng cũng hữu ích cho các task đòi hỏi hiểu context tổng thể, như debug code, khi model cần hiểu cả code phía trước lẫn phía sau để nhận ra lỗi.
- **Autoregressive language model**: Autoregressive language model được huấn luyện để dự đoán token tiếp theo trong một chuỗi, *chỉ dùng các token đứng trước*. Nó dự đoán phần tiếp theo của “My favorite color is __.” Autoregressive model[3] có thể liên tục sinh hết token này đến token khác. Ngày nay, autoregressive language model là lựa chọn hàng đầu cho việc sinh văn bản, và vì vậy phổ biến hơn masked language model rất nhiều.[4]

Hình 1-2 minh họa hai loại language model này.

![Hình 1-2. Autoregressive language model và masked language model.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-02.png)

*Hình 1-2. Autoregressive language model và masked language model.*

> **Lưu ý**
>
> Trong cuốn sách này, trừ khi nói rõ khác đi, *language model* chỉ autoregressive model.

Đầu ra của language model là open-ended. Language model có thể dùng vocabulary cố định, hữu hạn của nó để tạo ra vô số đầu ra khả dĩ. Model có thể sinh đầu ra open-ended được gọi là *generative*, từ đó có thuật ngữ *generative AI*.

Bạn có thể xem language model như một *completion machine* (cỗ máy hoàn thành văn bản): cho một đoạn văn bản (prompt), nó cố hoàn thành đoạn đó. Đây là một ví dụ:

```text
Prompt (from user): "To be or not to be"
Completion (from language model): ", that is the question."
```

Điều quan trọng cần lưu ý là completion là dự đoán dựa trên xác suất và không đảm bảo đúng. Bản chất xác suất này khiến language model vừa thú vị vừa gây bực bội khi dùng. Chúng ta sẽ tìm hiểu thêm ở Chương 2.

Nghe đơn giản vậy, nhưng completion cực kỳ mạnh mẽ. Nhiều task, gồm dịch thuật, tóm tắt, viết code và giải toán, có thể được đóng khung thành task completion. Ví dụ, với prompt: “How are you in French is …”, language model có thể hoàn thành bằng “Comment ça va”, tức là dịch hiệu quả từ ngôn ngữ này sang ngôn ngữ khác.

Một ví dụ khác, với prompt:

```text
Question: Is this email likely spam? Here’s the email: <email content>
Answer:
```

Language model có thể hoàn thành bằng “Likely spam”, biến language model này thành một bộ phân loại spam.

Dù completion mạnh mẽ, completion không giống với việc tham gia một cuộc hội thoại. Ví dụ, nếu bạn hỏi một completion machine một câu, nó có thể hoàn thành lời bạn nói bằng cách thêm một câu hỏi khác thay vì trả lời. Phần “Post-Training” bàn về cách làm cho model phản hồi phù hợp với yêu cầu của người dùng.

#### Self-supervision

Language modeling chỉ là một trong nhiều thuật toán ML. Còn có model cho object detection, topic modeling, recommender system, dự báo thời tiết, dự đoán giá cổ phiếu, v.v. Điều gì đặc biệt ở language model khiến chúng trở thành trung tâm của cách tiếp cận scaling đã tạo nên khoảnh khắc ChatGPT?

Câu trả lời là language model có thể được huấn luyện bằng *self-supervision*, trong khi nhiều model khác cần *supervision*. Supervision là quá trình huấn luyện thuật toán ML bằng dữ liệu đã gán nhãn, vốn có thể tốn kém và chậm khi thu thập. Self-supervision giúp vượt qua nút thắt gán nhãn dữ liệu này để tạo ra các tập dữ liệu lớn hơn cho model học, từ đó cho phép model scale up. Cách thức như sau.

Với supervision, bạn gán nhãn cho các ví dụ để thể hiện hành vi bạn muốn model học, rồi huấn luyện model trên các ví dụ đó. Sau khi được huấn luyện, model có thể áp dụng cho dữ liệu mới. Chẳng hạn, để huấn luyện model phát hiện gian lận, bạn dùng các ví dụ giao dịch, mỗi giao dịch gắn nhãn “fraud” hoặc “not fraud”. Khi model đã học từ các ví dụ này, bạn có thể dùng nó để dự đoán một giao dịch có gian lận hay không.

Thành công của các AI model trong thập niên 2010 nằm ở supervision. Model khởi đầu cuộc cách mạng deep learning, AlexNet ([Krizhevsky et al., 2012](https://oreil.ly/WEQFj)), là supervised. Nó được huấn luyện để học cách phân loại hơn 1 triệu ảnh trong tập dữ liệu ImageNet. Nó phân mỗi ảnh vào một trong 1.000 loại như “car”, “balloon” hay “monkey”.

Một nhược điểm của supervision là gán nhãn dữ liệu tốn kém và mất thời gian. Nếu một người gán nhãn một ảnh tốn 5 cent, thì gán nhãn một triệu ảnh cho ImageNet tốn 50.000 USD.[5] Nếu bạn muốn hai người khác nhau gán nhãn mỗi ảnh (để có thể kiểm chéo chất lượng nhãn), chi phí sẽ gấp đôi. Vì thế giới chứa nhiều hơn 1.000 đối tượng rất nhiều, để mở rộng khả năng của model sang nhiều đối tượng hơn, bạn cần thêm nhãn cho nhiều loại hơn. Để scale lên 1 triệu loại, riêng chi phí gán nhãn đã tăng lên 50 triệu USD.

Gán nhãn đồ vật hằng ngày là việc hầu hết mọi người làm được mà không cần đào tạo trước. Vì vậy, có thể làm với chi phí tương đối rẻ. Tuy nhiên, không phải task gán nhãn nào cũng đơn giản như thế. Tạo bản dịch tiếng Latin cho model Anh–Latin tốn kém hơn. Gán nhãn xem một ảnh CT có dấu hiệu ung thư hay không thì chi phí sẽ cao ngất ngưởng.

Self-supervision giúp vượt qua nút thắt gán nhãn dữ liệu. Trong self-supervision, thay vì yêu cầu nhãn tường minh, model có thể suy ra nhãn từ dữ liệu đầu vào. Language modeling là self-supervised vì mỗi chuỗi đầu vào cung cấp cả nhãn (các token cần dự đoán) lẫn context mà model có thể dùng để dự đoán các nhãn đó. Ví dụ, câu “I love street food.” cho sáu mẫu huấn luyện, như trong Bảng 1-1.

**Bảng 1-1. Các mẫu huấn luyện từ câu “I love street food.” cho language modeling.**

| **Đầu vào (context)** | **Đầu ra (token tiếp theo)** |
|---|---|
| `<BOS>` | `I` |
| `<BOS>, I` | `love` |
| `<BOS>, I, love` | `street` |
| `<BOS>, I, love, street` | `food` |
| `<BOS>, I, love, street, food` | `.` |
| `<BOS>, I, love, street, food, .` | `<EOS>` |

Trong Bảng 1-1, `<BOS>` và `<EOS>` đánh dấu đầu và cuối của một chuỗi. Các marker này cần thiết để language model làm việc với nhiều chuỗi. Mỗi marker thường được model xem là một token đặc biệt. Marker kết thúc chuỗi đặc biệt quan trọng vì nó giúp language model biết khi nào nên kết thúc phản hồi.[6]

> **Lưu ý**
>
> Self-supervision khác với unsupervision. Trong self-supervised learning, nhãn được suy ra từ dữ liệu đầu vào. Trong unsupervised learning, bạn hoàn toàn không cần nhãn.

Self-supervised learning nghĩa là language model có thể học từ các chuỗi văn bản mà không cần gán nhãn gì. Vì chuỗi văn bản có ở khắp nơi (trong sách, bài blog, bài báo và bình luận trên Reddit), ta có thể xây dựng một lượng dữ liệu huấn luyện khổng lồ, cho phép language model scale up thành LLM.

Tuy vậy, LLM hầu như không phải thuật ngữ khoa học. Language model phải lớn đến mức nào thì được coi là *large*? Cái lớn hôm nay ngày mai có thể bị xem là nhỏ xíu. Kích thước model thường được đo bằng số parameter. *Parameter* là một biến bên trong model ML được cập nhật qua quá trình huấn luyện.[7] Nhìn chung, dù không phải lúc nào cũng đúng, model càng nhiều parameter thì càng có khả năng lớn để học các hành vi mong muốn.

Khi model generative pre-trained transformer (GPT) đầu tiên của OpenAI ra mắt vào tháng 6/2018, nó có 117 triệu parameter, và thế được coi là lớn. Tháng 2/2019, khi OpenAI giới thiệu GPT-2 với 1,5 tỷ parameter, 117 triệu bị hạ xuống hạng nhỏ. Tại thời điểm viết cuốn sách này, model có 100 tỷ parameter được coi là lớn. Có lẽ một ngày nào đó, kích thước này sẽ bị coi là nhỏ.

Trước khi chuyển sang phần tiếp theo, tôi muốn đề cập một câu hỏi thường được coi là hiển nhiên: *Vì sao model lớn hơn cần nhiều dữ liệu hơn?* Model lớn hơn có capacity học cao hơn, do đó cần nhiều dữ liệu huấn luyện hơn để tối đa hóa hiệu năng.[8] Bạn cũng có thể huấn luyện một model lớn trên tập dữ liệu nhỏ, nhưng như vậy là lãng phí compute. Bạn có thể đạt kết quả tương tự hoặc tốt hơn trên tập dữ liệu đó bằng model nhỏ hơn.

### Từ Large Language Model đến Foundation Model

Dù language model làm được những task đáng kinh ngạc, chúng bị giới hạn ở văn bản. Là con người, ta nhận thức thế giới không chỉ qua ngôn ngữ mà còn qua thị giác, thính giác, xúc giác, v.v. Khả năng xử lý dữ liệu ngoài văn bản là thiết yếu để AI hoạt động trong thế giới thực.

Vì lý do đó, language model đang được mở rộng để tích hợp thêm nhiều data modality. GPT-4V và Claude 3 có thể hiểu ảnh và văn bản. Một số model thậm chí hiểu được video, 3D asset, cấu trúc protein, v.v. Tích hợp thêm nhiều data modality vào language model khiến chúng còn mạnh hơn. Năm 2023, OpenAI [ghi trong GPT-4V system card](https://oreil.ly/NoGX7) rằng “việc tích hợp thêm các modality khác (chẳng hạn đầu vào hình ảnh) vào LLM được một số người xem là một biên giới then chốt trong nghiên cứu và phát triển AI”.

Dù nhiều người vẫn gọi Gemini và GPT-4V là LLM, chúng được mô tả đúng hơn là [*foundation model*](https://arxiv.org/abs/2108.07258). Từ *foundation* (nền móng) vừa biểu thị tầm quan trọng của các model này trong ứng dụng AI, vừa cho thấy có thể xây dựng tiếp trên chúng cho các nhu cầu khác nhau.

Foundation model đánh dấu một bước đột phá so với cấu trúc nghiên cứu AI truyền thống. Trong thời gian dài, nghiên cứu AI được chia theo data modality. Natural language processing (NLP) chỉ xử lý văn bản. Computer vision chỉ xử lý thị giác. Model chỉ xử lý văn bản có thể dùng cho các task như dịch và phát hiện spam. Model chỉ xử lý ảnh có thể dùng cho object detection và phân loại ảnh. Model chỉ xử lý âm thanh đảm nhận speech recognition (speech-to-text, hay STT) và speech synthesis (text-to-speech, hay TTS).

Model làm việc được với nhiều hơn một data modality cũng được gọi là *multimodal model*. Một generative multimodal model còn được gọi là large multimodal model (LMM). Nếu language model sinh token tiếp theo dựa trên các token chỉ là văn bản, thì multimodal model sinh token tiếp theo dựa trên cả token văn bản lẫn token ảnh, hay bất kỳ modality nào model hỗ trợ, như trong Hình 1-3.

![Hình 1-3. Multimodal model có thể sinh token tiếp theo dùng thông tin từ cả token văn bản lẫn token hình ảnh.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-03.png)

*Hình 1-3. Multimodal model có thể sinh token tiếp theo dùng thông tin từ cả token văn bản lẫn token hình ảnh.*

Giống language model, multimodal model cần dữ liệu để scale up. Self-supervision cũng dùng được cho multimodal model. Ví dụ, OpenAI dùng một biến thể của self-supervision gọi là *natural language supervision* để huấn luyện model ngôn ngữ–ảnh của họ, [CLIP (OpenAI, 2021)](https://oreil.ly/zcqdu). Thay vì tự tay tạo nhãn cho từng ảnh, họ tìm các cặp (ảnh, văn bản) cùng xuất hiện trên internet. Họ tạo được tập dữ liệu 400 triệu cặp (ảnh, văn bản), lớn gấp 400 lần ImageNet, mà không tốn chi phí gán nhãn thủ công. Tập dữ liệu này giúp CLIP trở thành model đầu tiên có thể khái quát hóa sang nhiều task phân loại ảnh mà không cần huấn luyện thêm.

> **Lưu ý**
>
> Cuốn sách này dùng thuật ngữ foundation model để chỉ cả large language model và large multimodal model.

Lưu ý rằng CLIP không phải generative model: nó không được huấn luyện để sinh đầu ra open-ended. CLIP là một *embedding model*, được huấn luyện để tạo ra joint embedding cho cả văn bản và ảnh. Phần “Introduction to Embedding” bàn chi tiết về embedding. Lúc này, bạn có thể hình dung embedding là các vector nhằm nắm bắt ý nghĩa của dữ liệu gốc. Các multimodal embedding model như CLIP là xương sống của những generative multimodal model như Flamingo, LLaVA và Gemini (trước đây là Bard).

Foundation model cũng đánh dấu sự chuyển dịch từ model chuyên biệt theo task sang model đa dụng. Trước đây, model thường được phát triển cho task cụ thể, như sentiment analysis hay dịch thuật. Model huấn luyện cho sentiment analysis sẽ không dịch được, và ngược lại.

*Foundation model, nhờ quy mô và cách chúng được huấn luyện, có khả năng làm rất nhiều loại task.* Ngay khi dùng nguyên bản, model đa dụng có thể hoạt động tương đối tốt cho nhiều task. Một LLM làm được cả sentiment analysis lẫn dịch thuật. Tuy nhiên, bạn thường có thể tinh chỉnh một model đa dụng để tối đa hóa hiệu năng trên một task cụ thể.

Hình 1-4 cho thấy các task được benchmark Super-NaturalInstructions dùng để đánh giá foundation model ([Wang et al., 2022](https://arxiv.org/abs/2204.07705)), cho ta hình dung về các loại task mà foundation model có thể thực hiện.

Hãy tưởng tượng bạn đang cùng một nhà bán lẻ xây dựng ứng dụng sinh mô tả sản phẩm cho website của họ. Một model dùng nguyên bản có thể sinh ra mô tả chính xác nhưng không nắm được giọng điệu thương hiệu hoặc không làm nổi bật thông điệp của thương hiệu. Các mô tả sinh ra thậm chí có thể đầy lời lẽ quảng cáo và sáo rỗng.

![Hình 1-4. Phạm vi các task trong benchmark Super-NaturalInstructions (Wang et al., 2022).](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-04.png)

*Hình 1-4. Phạm vi các task trong benchmark Super-NaturalInstructions (Wang et al., 2022).*

Có nhiều kỹ thuật để khiến model sinh ra đúng thứ bạn muốn. Ví dụ, bạn có thể soạn chỉ dẫn chi tiết kèm ví dụ về các mô tả sản phẩm mong muốn. Cách này là *prompt engineering*. Bạn có thể kết nối model với cơ sở dữ liệu đánh giá của khách hàng để model tận dụng nhằm sinh mô tả tốt hơn. Dùng cơ sở dữ liệu để bổ sung cho chỉ dẫn gọi là *retrieval-augmented generation* (RAG). Bạn cũng có thể *finetune* (huấn luyện thêm) model trên một tập dữ liệu mô tả sản phẩm chất lượng cao.

Prompt engineering, RAG và finetuning là ba kỹ thuật AI engineering rất phổ biến mà bạn có thể dùng để điều chỉnh model theo nhu cầu. Phần còn lại của cuốn sách sẽ bàn chi tiết về cả ba.

Điều chỉnh một model mạnh có sẵn cho task của bạn thường dễ hơn nhiều so với xây model từ đầu, ví dụ mười ví dụ và một cuối tuần so với 1 triệu ví dụ và sáu tháng. Foundation model giúp phát triển ứng dụng AI rẻ hơn và rút ngắn thời gian ra thị trường. Cần chính xác bao nhiêu dữ liệu để điều chỉnh model tùy vào kỹ thuật bạn dùng. Cuốn sách cũng sẽ đề cập câu hỏi này khi bàn từng kỹ thuật. Tuy nhiên, model chuyên biệt theo task vẫn có nhiều lợi ích, chẳng hạn chúng có thể nhỏ hơn nhiều, nên nhanh hơn và rẻ hơn khi dùng.

Tự xây model hay tận dụng model có sẵn là câu hỏi mua-hay-xây kinh điển mà các đội sẽ phải tự trả lời. Các thảo luận trong suốt cuốn sách có thể giúp bạn quyết định.

### Từ Foundation Model đến AI Engineering

*AI engineering* là quá trình xây dựng ứng dụng trên nền foundation model. Người ta đã xây dựng ứng dụng AI hơn một thập kỷ nay, một quá trình thường được gọi là ML engineering hay MLOps (viết tắt của ML operations). Vậy vì sao bây giờ ta nói về AI engineering?

Nếu ML engineering truyền thống liên quan đến việc phát triển model ML, thì AI engineering tận dụng các model có sẵn. Sự sẵn có và dễ tiếp cận của các foundation model mạnh dẫn đến ba yếu tố, cùng nhau tạo điều kiện lý tưởng để AI engineering phát triển nhanh như một ngành:

- **Yếu tố 1: Năng lực AI đa dụng**: Foundation model mạnh không chỉ vì chúng làm các task hiện có tốt hơn. Chúng mạnh còn vì làm được nhiều task hơn. Những ứng dụng trước đây tưởng là không thể nay đã khả thi, và những ứng dụng chưa ai nghĩ tới đang xuất hiện. Ngay cả những ứng dụng hôm nay tưởng là không thể, ngày mai có thể khả thi. Điều này khiến AI hữu ích cho nhiều khía cạnh cuộc sống hơn, tăng mạnh cả số người dùng lẫn nhu cầu về ứng dụng AI.

  Ví dụ, vì giờ AI viết tốt ngang con người, đôi khi còn hơn, AI có thể tự động hóa toàn bộ hoặc một phần mọi task cần giao tiếp, tức là gần như mọi thứ. AI được dùng để viết email, trả lời yêu cầu của khách hàng và giải thích các hợp đồng phức tạp. Ai có máy tính đều tiếp cận được các công cụ sinh tức thì ảnh và video tùy biến, chất lượng cao để hỗ trợ làm tài liệu marketing, chỉnh ảnh chân dung chuyên nghiệp, hình dung ý tưởng nghệ thuật, minh họa sách, v.v. AI thậm chí có thể dùng để tổng hợp dữ liệu huấn luyện, phát triển thuật toán và viết code, tất cả đều giúp huấn luyện những model mạnh hơn nữa trong tương lai.
- **Yếu tố 2: Đầu tư vào AI tăng lên**: Thành công của ChatGPT khiến đầu tư vào AI tăng vọt, từ cả quỹ đầu tư mạo hiểm lẫn doanh nghiệp. Khi ứng dụng AI ngày càng rẻ để xây và nhanh ra thị trường, lợi tức đầu tư cho AI càng hấp dẫn. Các công ty đổ xô đưa AI vào sản phẩm và quy trình. Matt Ross, quản lý cấp cao mảng nghiên cứu ứng dụng tại Scribd, cho tôi biết chi phí AI ước tính cho các use case của anh đã giảm hai bậc độ lớn từ tháng 4/2022 đến tháng 4/2023.

  [Goldman Sachs Research](https://oreil.ly/okMw6) ước tính đầu tư vào AI có thể gần 100 tỷ USD ở Mỹ và 200 tỷ USD trên toàn cầu vào năm 2025.[9] AI thường được nhắc đến như một lợi thế cạnh tranh. [FactSet](https://oreil.ly/tgm-a) nhận thấy cứ ba công ty trong S&P 500 thì có một công ty nhắc đến AI trong earnings call quý 2/2023, gấp ba lần năm trước đó. Hình 1-5 cho thấy số công ty S&P 500 nhắc đến AI trong earnings call từ 2018 đến 2023.

![Hình 1-5. Số công ty S&P 500 nhắc đến AI trong earnings call đạt mức cao kỷ lục năm 2023. Dữ liệu từ FactSet.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-05.png)

*Hình 1-5. Số công ty S&P 500 nhắc đến AI trong earnings call đạt mức cao kỷ lục năm 2023. Dữ liệu từ FactSet.*

Theo WallStreetZen, các công ty nhắc đến AI trong earnings call có giá cổ phiếu tăng nhiều hơn những công ty không nhắc: [mức tăng trung bình 4,6% so với 2,4%](https://oreil.ly/fK5uh). Chưa rõ đây là quan hệ nhân quả (AI giúp các công ty này thành công hơn) hay tương quan (các công ty thành công vì nhanh chóng thích ứng với công nghệ mới).

- **Yếu tố 3: Rào cản gia nhập thấp để xây dựng ứng dụng AI**: Cách tiếp cận model as a service được OpenAI và các nhà cung cấp model khác phổ biến giúp việc tận dụng AI để xây ứng dụng dễ hơn. Theo cách này, model được cung cấp qua API nhận truy vấn của người dùng và trả về đầu ra của model. Không có các API này, dùng AI model đòi hỏi hạ tầng để host và serve model đó. Những API này cho bạn truy cập các model mạnh chỉ bằng từng lời gọi API.

  Không chỉ vậy, AI còn cho phép xây ứng dụng với rất ít việc viết code. Thứ nhất, AI có thể viết code cho bạn, cho phép người không có nền tảng software engineering nhanh chóng biến ý tưởng thành code và đưa đến người dùng. Thứ hai, bạn có thể làm việc với các model này bằng tiếng Anh thông thường thay vì phải dùng ngôn ngữ lập trình. *Bất kỳ ai, ý tôi là bất kỳ ai, giờ đây đều có thể phát triển ứng dụng AI.*

Do nguồn lực cần để phát triển foundation model, quá trình này chỉ khả thi với các tập đoàn lớn (Google, Meta, Microsoft, Baidu, Tencent), chính phủ ([Nhật Bản](https://oreil.ly/r86Qz), [UAE](https://oreil.ly/IUcVg)) và các startup tham vọng, được đầu tư mạnh (OpenAI, Anthropic, Mistral). Trong một cuộc phỏng vấn tháng 9/2022, [Sam Altman, CEO của OpenAI](https://oreil.ly/D9QBM), nói rằng cơ hội lớn nhất cho đại đa số mọi người sẽ là điều chỉnh các model này cho những ứng dụng cụ thể.

Thế giới nhanh chóng đón nhận cơ hội này. AI engineering đã nhanh chóng nổi lên như một trong những ngành kỹ thuật phát triển nhanh nhất, rất có thể là nhanh nhất. Công cụ cho AI engineering đang được đón nhận nhanh hơn mọi công cụ software engineering trước đây. Chỉ trong hai năm, bốn công cụ AI engineering open source (AutoGPT, Stable Diffusion web UI, LangChain, Ollama) đã thu được nhiều star trên GitHub hơn Bitcoin. Chúng đang trên đà vượt cả những framework phát triển web phổ biến nhất, gồm React và Vue, về số star. Hình 1-6 cho thấy mức tăng GitHub star của các công cụ AI engineering so với Bitcoin, Vue và React.

Một khảo sát của LinkedIn từ tháng 8/2023 cho thấy số người đi làm thêm các cụm như “Generative AI”, “ChatGPT”, “Prompt Engineering” và “Prompt Crafting” vào hồ sơ tăng [trung bình 75% mỗi tháng](https://oreil.ly/m8SvB). [*ComputerWorld*](https://oreil.ly/47sGE) tuyên bố rằng “dạy AI cư xử là kỹ năng nghề nghiệp phát triển nhanh nhất”.

![Hình 1-6. Công cụ AI engineering open source phát triển nhanh hơn mọi công cụ software engineering khác, tính theo số GitHub star.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-06.png)

*Hình 1-6. Công cụ AI engineering open source phát triển nhanh hơn mọi công cụ software engineering khác, tính theo số GitHub star.*

> **Vì sao dùng thuật ngữ “AI engineering”?**
>
> Nhiều thuật ngữ đang được dùng để mô tả quá trình xây dựng ứng dụng trên nền foundation model, gồm ML engineering, MLOps, AIOps, LLMOps, v.v. Vì sao tôi chọn AI engineering cho cuốn sách này?
>
> Tôi không chọn thuật ngữ ML engineering vì, như bàn trong phần “AI Engineering Versus ML Engineering”, làm việc với foundation model khác với làm việc với model ML truyền thống ở nhiều khía cạnh quan trọng. Thuật ngữ ML engineering không đủ để diễn đạt sự khác biệt này. Tuy vậy, ML engineering là một thuật ngữ rất hay để bao trùm cả hai quá trình.
>
> Tôi không chọn các thuật ngữ kết thúc bằng “Ops” vì dù quá trình có các thành phần vận hành, trọng tâm nằm nhiều hơn ở việc tinh chỉnh (engineering) foundation model để làm điều bạn muốn.
>
> Cuối cùng, tôi khảo sát 20 người đang phát triển ứng dụng trên nền foundation model xem họ dùng thuật ngữ gì để mô tả công việc của mình. Phần lớn chuộng *AI engineering*. Tôi quyết định theo số đông.

Cộng đồng AI engineer đang mở rộng nhanh chóng đã thể hiện sự sáng tạo đáng kinh ngạc với vô số ứng dụng thú vị. Phần tiếp theo sẽ khám phá một số pattern ứng dụng phổ biến nhất.

## Các use case của Foundation Model

Nếu bạn chưa xây ứng dụng AI, tôi hy vọng phần trước đã thuyết phục bạn rằng bây giờ là thời điểm tuyệt vời để làm việc đó. Nếu đã có sẵn một ứng dụng trong đầu, bạn có thể nhảy tới phần “Planning AI Applications”. Nếu đang tìm cảm hứng, phần này đề cập nhiều use case hứa hẹn và đã được ngành kiểm chứng.

Số ứng dụng tiềm năng bạn có thể xây với foundation model dường như vô tận. Bất kỳ use case nào bạn nghĩ ra, có lẽ đã có một AI cho nó.[10] Không thể liệt kê hết mọi use case tiềm năng của AI.

Ngay cả việc thử phân loại các use case này cũng khó, vì các khảo sát khác nhau dùng cách phân loại khác nhau. Ví dụ, [Amazon Web Services (AWS)](https://oreil.ly/-k_QX) chia các use case generative AI trong doanh nghiệp thành ba nhóm: trải nghiệm khách hàng, năng suất nhân viên và tối ưu quy trình. Một [khảo sát O’Reilly 2024](https://oreil.ly/Kul5E) chia thành tám loại: lập trình, phân tích dữ liệu, hỗ trợ khách hàng, nội dung marketing, nội dung khác, nghiên cứu, thiết kế web và nghệ thuật.

Một số tổ chức, như [Deloitte](https://oreil.ly/T272_), phân loại use case theo giá trị thu được, như giảm chi phí, hiệu quả quy trình, tăng trưởng và thúc đẩy đổi mới. Về giá trị thu được, [Gartner](https://oreil.ly/OyIUP) có một loại là *business continuity* (duy trì hoạt động kinh doanh), nghĩa là tổ chức có thể phải đóng cửa nếu không áp dụng generative AI. Trong 2.500 lãnh đạo Gartner khảo sát năm 2023, 7% nêu business continuity là động lực để đón nhận generative AI.

[Eloundou et al. (2023)](https://arxiv.org/abs/2303.10130) có nghiên cứu xuất sắc về mức độ các nghề khác nhau bị AI tác động (exposed). Họ định nghĩa một task là exposed nếu AI và phần mềm dùng AI có thể giảm ít nhất 50% thời gian cần để hoàn thành task đó. Một nghề có exposure 80% nghĩa là 80% số task của nghề đó bị exposed. Theo nghiên cứu, các nghề có exposure 100% hoặc gần 100% gồm thông dịch viên và biên dịch viên, người làm hồ sơ thuế, nhà thiết kế web và người viết. Một số được trình bày trong Bảng 1-2. Không có gì ngạc nhiên khi các nghề không bị AI tác động gồm đầu bếp, thợ đá và vận động viên. Nghiên cứu này cho ta hình dung tốt về những use case mà AI phù hợp.

**Bảng 1-2. Các nghề bị AI tác động nhiều nhất theo gán nhãn của con người. α chỉ mức tác động trực tiếp bởi AI model, còn β và ζ chỉ mức tác động bởi phần mềm dùng AI. Bảng từ Eloundou et al. (2023).**

| **Nhóm** | **Nghề bị tác động nhiều nhất** | **% Exposure** |
|---|---|---|
| Human α | Thông dịch viên và biên dịch viên<br>Nhà nghiên cứu khảo sát<br>Nhà thơ, người viết lời bài hát và người viết sáng tạo<br>Nhà khoa học động vật<br>Chuyên viên quan hệ công chúng | 76.5<br>75.0<br>68.8<br>66.7<br>66.7 |
| Human β | Nhà nghiên cứu khảo sát<br>Người viết và tác giả<br>Thông dịch viên và biên dịch viên<br>Chuyên viên quan hệ công chúng<br>Nhà khoa học động vật | 84.4<br>82.5<br>82.4<br>80.6<br>77.8 |
| Human ζ | Nhà toán học<br>Người làm hồ sơ thuế<br>Chuyên viên phân tích định lượng tài chính<br>Người viết và tác giả<br>Nhà thiết kế web và giao diện số<br>*Con người gán nhãn 15 nghề là “fully exposed”.* | 100.0<br>100.0<br>100.0<br>100.0<br>100.0 |

Khi phân tích các use case, tôi xem xét cả ứng dụng cho doanh nghiệp lẫn cho người tiêu dùng. Để hiểu use case doanh nghiệp, tôi phỏng vấn 50 công ty về chiến lược AI của họ và đọc hơn 100 case study. Để hiểu ứng dụng cho người tiêu dùng, tôi khảo sát 205 ứng dụng AI open source có ít nhất 500 star trên GitHub.[11] Tôi phân loại ứng dụng thành tám nhóm, như trong Bảng 1-3. Danh sách giới hạn ở đây phù hợp nhất để làm tài liệu tham khảo. Khi tìm hiểu thêm về cách xây dựng foundation model ở Chương 2 và cách đánh giá chúng ở Chương 3, bạn cũng sẽ hình dung rõ hơn foundation model có thể và nên được dùng cho use case nào.

**Bảng 1-3. Các use case generative AI phổ biến trong ứng dụng cho người tiêu dùng và doanh nghiệp.**

| **Loại** | **Ví dụ use case cho người tiêu dùng** | **Ví dụ use case cho doanh nghiệp** |
|---|---|---|
| Coding | Coding | Coding |
| Sản xuất ảnh và video | Chỉnh sửa ảnh và video<br>Thiết kế | Thuyết trình<br>Sinh quảng cáo |
| Viết | Email<br>Mạng xã hội và bài blog | Copywriting, search engine optimization (SEO)<br>Báo cáo, memo, design doc |
| Giáo dục | Gia sư<br>Chấm bài luận | Onboarding nhân viên<br>Đào tạo nâng cao kỹ năng nhân viên |
| Conversational bot | Chatbot đa dụng<br>Bạn đồng hành AI | Hỗ trợ khách hàng<br>Product copilot |
| Tổng hợp thông tin | Tóm tắt<br>Talk-to-your-docs | Tóm tắt<br>Nghiên cứu thị trường |
| Tổ chức dữ liệu | Tìm kiếm ảnh<br>[Memex](https://en.wikipedia.org/wiki/Memex) | Quản lý tri thức<br>Xử lý tài liệu |
| Tự động hóa workflow | Lên kế hoạch du lịch<br>Lên kế hoạch sự kiện | Trích xuất, nhập và annotation dữ liệu<br>Lead generation |

Vì foundation model có tính đa dụng, ứng dụng xây trên chúng có thể giải quyết nhiều vấn đề. Điều này nghĩa là một ứng dụng có thể thuộc nhiều loại. Ví dụ, một bot có thể vừa làm bạn đồng hành vừa tổng hợp thông tin. Một ứng dụng có thể giúp bạn trích xuất dữ liệu có cấu trúc từ một file PDF và trả lời câu hỏi về file đó.

Hình 1-7 cho thấy phân bố các use case này trong 205 ứng dụng open source. Lưu ý rằng tỷ lệ nhỏ của các use case giáo dục, tổ chức dữ liệu và viết không có nghĩa là chúng không phổ biến. Nó chỉ có nghĩa là các ứng dụng này không open source. Người xây chúng có thể thấy chúng phù hợp hơn với use case doanh nghiệp.

![Hình 1-7. Phân bố các use case trong 205 repository open source trên GitHub.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-07.png)

*Hình 1-7. Phân bố các use case trong 205 repository open source trên GitHub.*

Giới doanh nghiệp nhìn chung ưa các ứng dụng rủi ro thấp hơn. Ví dụ, một [báo cáo a16z Growth 2024](https://oreil.ly/XWeDt) cho thấy các công ty triển khai ứng dụng nội bộ (quản lý tri thức nội bộ) nhanh hơn ứng dụng hướng ra ngoài (chatbot hỗ trợ khách hàng), như trong Hình 1-8. Ứng dụng nội bộ giúp công ty phát triển chuyên môn AI engineering đồng thời giảm thiểu rủi ro liên quan đến quyền riêng tư dữ liệu, tuân thủ và các sự cố nghiêm trọng tiềm tàng. Tương tự, dù foundation model là open-ended và có thể dùng cho bất kỳ task nào, nhiều ứng dụng xây trên chúng vẫn là close-ended, như phân loại. Task phân loại dễ đánh giá hơn, nên rủi ro cũng dễ ước lượng hơn.

![Hình 1-8. Các công ty sẵn lòng triển khai ứng dụng nội bộ hơn](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-08.png)

*Hình 1-8. Các công ty sẵn lòng triển khai ứng dụng nội bộ hơn*

Ngay cả sau khi xem hàng trăm ứng dụng AI, mỗi tuần tôi vẫn thấy những ứng dụng mới khiến mình bất ngờ. Thuở đầu của internet, ít ai tiên đoán được rằng một ngày nào đó use case thống trị trên internet sẽ là mạng xã hội. Khi ta học cách tận dụng AI tối đa, use case rốt cuộc thống trị có thể sẽ khiến ta bất ngờ. Nếu may mắn, đó sẽ là bất ngờ tốt đẹp.

### Coding

Trong nhiều khảo sát về generative AI, coding rõ ràng là use case phổ biến nhất. Công cụ AI coding phổ biến cả vì AI giỏi viết code lẫn vì những AI engineer đầu tiên là lập trình viên, những người tiếp xúc nhiều hơn với các thách thức lập trình.

Một trong những thành công sớm nhất của foundation model trong production là công cụ code completion GitHub Copilot, với [annual recurring revenue vượt 100 triệu USD](https://oreil.ly/Xamik) chỉ hai năm sau khi ra mắt. Tại thời điểm viết sách, các startup coding dùng AI đã huy động hàng trăm triệu USD, với [Magic huy động 320 triệu USD](https://oreil.ly/t0xDf) và [Anysphere huy động 60 triệu USD](https://oreil.ly/BW5Hk), đều vào tháng 8/2024. Các công cụ coding open source như [gpt-engineer](https://github.com/gpt-engineer-org/gpt-engineer) và [screenshot-to-code](https://github.com/abi/screenshot-to-code) đều đạt 50.000 star trên GitHub trong vòng một năm, và còn nhiều công cụ khác đang được giới thiệu nhanh chóng.

Ngoài các công cụ hỗ trợ lập trình nói chung, nhiều công cụ chuyên về một số task lập trình nhất định. Sau đây là ví dụ về các task này:

- Trích xuất dữ liệu có cấu trúc từ trang web và PDF ([AgentGPT](https://github.com/reworkd/AgentGPT))
- Chuyển tiếng Anh thành code ([DB-GPT](https://github.com/eosphoros-ai/DB-GPT), [SQL Chat](https://github.com/sqlchat/sqlchat), [PandasAI](https://github.com/Sinaptik-AI/pandas-ai))
- Từ một thiết kế hoặc ảnh chụp màn hình, sinh code render ra website trông giống ảnh đã cho (screenshot-to-code, [draw-a-ui](https://github.com/sawyerhood/draw-a-ui))
- Chuyển đổi từ ngôn ngữ lập trình hoặc framework này sang cái khác ([GPT-Migrate](https://github.com/joshpxyne/gpt-migrate), [AI Code Translator](https://github.com/mckaywrigley/ai-code-translator))
- Viết tài liệu ([Autodoc](https://github.com/context-labs/autodoc))
- Tạo test ([PentestGPT](https://github.com/GreyDGL/PentestGPT))
- Sinh commit message ([AI Commits](https://github.com/Nutlope/aicommits))

Rõ ràng AI làm được nhiều task software engineering. Câu hỏi là liệu AI có thể tự động hóa hoàn toàn software engineering hay không. Ở một đầu phổ, [Jensen Huang, CEO của NVIDIA](https://oreil.ly/zUpGu), dự đoán AI sẽ thay thế software engineer con người và rằng chúng ta nên thôi bảo trẻ con phải học code. Trong một bản ghi âm bị rò rỉ, [CEO AWS Matt Garman](https://oreil.ly/Hz_3i) chia sẻ rằng trong tương lai gần, phần lớn developer sẽ ngừng viết code. Ông không có ý đó là dấu chấm hết cho software developer; chỉ là công việc của họ sẽ thay đổi.

Ở đầu bên kia là nhiều software engineer tin chắc rằng mình sẽ không bao giờ bị AI thay thế, vì cả lý do kỹ thuật lẫn cảm xúc (người ta không thích thừa nhận mình có thể bị thay thế).

Software engineering gồm nhiều task. AI làm một số task tốt hơn những task khác. Các nhà nghiên cứu của [McKinsey](https://oreil.ly/aqUmX) nhận thấy AI có thể giúp developer tăng gấp đôi năng suất khi viết tài liệu, và tăng 25–50% năng suất khi sinh code và refactor code. Với các task rất phức tạp, mức cải thiện năng suất được ghi nhận là tối thiểu, như trong Hình 1-9. Trong các cuộc trò chuyện của tôi với những người phát triển công cụ AI coding, nhiều người cho biết họ nhận thấy AI giỏi frontend development hơn hẳn backend development.

![Hình 1-9. AI có thể giúp developer năng suất hơn đáng kể, đặc biệt với task đơn giản, nhưng ít hơn với task rất phức tạp. Dữ liệu của McKinsey.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-09.png)

*Hình 1-9. AI có thể giúp developer năng suất hơn đáng kể, đặc biệt với task đơn giản, nhưng ít hơn với task rất phức tạp. Dữ liệu của McKinsey.*

Dù AI có thay thế software engineer hay không, AI chắc chắn có thể làm họ năng suất hơn. Điều này nghĩa là các công ty giờ có thể làm được nhiều hơn với ít engineer hơn. AI cũng có thể làm xáo trộn ngành outsourcing, vì các task được thuê ngoài thường là những task đơn giản hơn, nằm ngoài hoạt động cốt lõi của công ty.

### Sản xuất ảnh và video

Nhờ bản chất xác suất, AI rất hợp với các task sáng tạo. Một số startup AI thành công nhất là các ứng dụng sáng tạo, như Midjourney để sinh ảnh, Adobe Firefly để chỉnh ảnh, và Runway, Pika Labs, Sora để sinh video. Cuối năm 2023, khi mới một năm rưỡi tuổi, [Midjourney](https://oreil.ly/EAzCl) đã đạt 200 triệu USD annual recurring revenue. Tính đến tháng 12/2023, trong top 10 ứng dụng miễn phí mảng Graphics & Design trên Apple App Store, một nửa có chữ AI trong tên. Tôi ngờ rằng chẳng bao lâu nữa, các ứng dụng đồ họa và thiết kế sẽ mặc định tích hợp AI, và không còn cần chữ “AI” trong tên. Chương 2 bàn kỹ hơn về bản chất xác suất của AI.

Giờ đây việc dùng AI để tạo ảnh đại diện cho mạng xã hội, từ LinkedIn đến TikTok, đã phổ biến. Nhiều ứng viên tin rằng ảnh chân dung do AI tạo có thể giúp họ thể hiện mặt tốt nhất và [tăng cơ hội tìm được việc](https://oreil.ly/fZLVg). Cách nhìn về ảnh đại diện do AI tạo đã thay đổi đáng kể. Năm 2019, [Facebook](https://oreil.ly/WNqUw) cấm các tài khoản dùng ảnh đại diện do AI tạo vì lý do an toàn. Năm 2023, nhiều ứng dụng mạng xã hội cung cấp công cụ cho người dùng dùng AI tạo ảnh đại diện.

Với doanh nghiệp, quảng cáo và marketing đã nhanh chóng đưa AI vào.[12] AI có thể dùng để sinh trực tiếp ảnh và video quảng bá. Nó có thể giúp brainstorm ý tưởng hoặc sinh bản nháp đầu tiên để chuyên gia con người chỉnh sửa tiếp. Bạn có thể dùng AI sinh nhiều quảng cáo và thử xem cái nào hiệu quả nhất với khán giả. AI có thể sinh các biến thể quảng cáo theo mùa và địa điểm. Ví dụ, bạn có thể dùng AI đổi màu lá vào mùa thu hoặc thêm tuyết trên mặt đất vào mùa đông.

### Viết

AI từ lâu đã được dùng để hỗ trợ việc viết. Nếu dùng smartphone, hẳn bạn quen với autocorrect và auto-completion, cả hai đều chạy bằng AI. Viết là ứng dụng lý tưởng cho AI vì ta viết rất nhiều, việc này khá tẻ nhạt, và ta chịu được sai sót ở mức cao. Nếu model gợi ý điều bạn không thích, bạn cứ bỏ qua.

Không có gì ngạc nhiên khi LLM giỏi viết, vì chúng được huấn luyện cho text completion. Để nghiên cứu tác động của ChatGPT đến việc viết, một nghiên cứu của MIT ([Noy and Zhang, 2023](https://oreil.ly/IzQ6F)) giao các task viết đặc thù theo nghề cho 453 chuyên viên có bằng đại học và ngẫu nhiên cho một nửa trong số họ tiếp xúc với ChatGPT. Kết quả cho thấy ở nhóm được dùng ChatGPT, thời gian trung bình giảm 40% và chất lượng đầu ra tăng 18%. ChatGPT giúp thu hẹp khoảng cách chất lượng đầu ra giữa những người lao động, nghĩa là nó hữu ích hơn cho những người ít năng khiếu viết. Những người được dùng ChatGPT trong thí nghiệm có khả năng cho biết đã dùng nó trong công việc thực cao gấp 2 lần sau hai tuần và gấp 1,6 lần sau hai tháng.

Với người tiêu dùng, các use case rất hiển nhiên. Nhiều người dùng AI để giao tiếp tốt hơn. Bạn có thể viết email đầy giận dữ rồi nhờ AI làm cho dễ nghe. Bạn có thể đưa các gạch đầu dòng và nhận lại những đoạn văn hoàn chỉnh. Một số người cho biết họ không còn gửi email quan trọng nào mà không nhờ AI cải thiện trước.

Sinh viên đang dùng AI để viết bài luận. Người viết đang dùng AI để viết sách.[13] Nhiều startup đã dùng AI để sinh sách thiếu nhi, fan fiction, truyện lãng mạn và giả tưởng. Khác với sách truyền thống, sách do AI sinh có thể tương tác, vì cốt truyện có thể thay đổi theo sở thích của người đọc. Điều này nghĩa là người đọc có thể chủ động tham gia tạo nên câu chuyện mình đang đọc. Một ứng dụng đọc cho trẻ em xác định những từ trẻ gặp khó và sinh các câu chuyện xoay quanh những từ đó.

Các ứng dụng ghi chú và email như Google Docs, Notion và Gmail đều dùng AI để giúp người dùng cải thiện bài viết. [Grammarly](https://arxiv.org/abs/2305.09857), một ứng dụng trợ lý viết, finetune một model để làm cho bài viết của người dùng trôi chảy, mạch lạc và rõ ràng hơn.

Khả năng viết của AI cũng có thể bị lạm dụng. Năm 2023, [New York Times](https://oreil.ly/LB72P) đưa tin Amazon tràn ngập các sách hướng dẫn du lịch cẩu thả do AI sinh, mỗi cuốn kèm tiểu sử tác giả, website và các đánh giá tán dương, tất cả đều do AI tạo.

Với doanh nghiệp, viết bằng AI phổ biến trong bán hàng, marketing và giao tiếp nội bộ nói chung. Nhiều quản lý cho tôi biết họ đã dùng AI để hỗ trợ viết báo cáo đánh giá hiệu suất. AI có thể giúp soạn email tiếp cận khách hàng tiềm năng hiệu quả, nội dung quảng cáo và mô tả sản phẩm. Các ứng dụng customer relationship management (CRM) như HubSpot và Salesforce cũng có công cụ cho người dùng doanh nghiệp sinh nội dung web và email tiếp cận.

AI có vẻ đặc biệt giỏi SEO, có lẽ vì nhiều AI model được huấn luyện bằng dữ liệu từ internet, nơi đầy văn bản được tối ưu SEO. AI giỏi SEO đến mức đã tạo ra một thế hệ content farm mới. Các farm này dựng website rác và lấp đầy bằng nội dung do AI sinh để được xếp hạng cao trên Google nhằm kéo traffic về. Sau đó họ bán chỗ quảng cáo qua các ad exchange. Tháng 6/2023, [NewsGuard](https://oreil.ly/mZKjr) phát hiện gần 400 quảng cáo của 141 thương hiệu phổ biến trên các website rác do AI sinh. Một trong những website rác đó đăng 1.200 bài mỗi ngày. Trừ khi có biện pháp ngăn chặn, tương lai nội dung internet sẽ do AI sinh, và nó sẽ khá ảm đạm.[14]

### Giáo dục

Mỗi khi ChatGPT sập, server Discord của OpenAI tràn ngập sinh viên, học sinh than phiền không làm được bài tập về nhà. Một số sở giáo dục, gồm New York City Public Schools và Los Angeles Unified School District, đã nhanh chóng [cấm ChatGPT](https://oreil.ly/pqI5z) vì sợ học sinh dùng nó để gian lận, nhưng chỉ vài tháng sau đã [đảo ngược quyết định](https://oreil.ly/nxtzw).

Thay vì cấm AI, trường học có thể đưa AI vào để giúp học sinh học nhanh hơn. AI có thể tóm tắt sách giáo khoa và sinh giáo án cá nhân hóa cho từng học sinh. Tôi thấy lạ khi quảng cáo được cá nhân hóa vì ta biết mỗi người mỗi khác, nhưng giáo dục thì không. AI có thể giúp chuyển tài liệu sang định dạng phù hợp nhất với từng học sinh. Người học bằng thính giác có thể nhờ AI đọc to tài liệu. Học sinh yêu động vật có thể dùng AI chỉnh hình minh họa để có nhiều động vật hơn. Ai thấy đọc code dễ hơn đọc phương trình toán có thể nhờ AI chuyển phương trình toán thành code.

AI đặc biệt hữu ích cho việc học ngôn ngữ, vì bạn có thể nhờ AI đóng vai trong các tình huống luyện tập khác nhau. [Pajak and Bicknell (Duolingo, 2022)](https://oreil.ly/C8kmI) nhận thấy trong bốn giai đoạn tạo khóa học, cá nhân hóa bài học là giai đoạn hưởng lợi từ AI nhiều nhất, như trong Hình 1-10.

![Hình 1-10. AI có thể được dùng trong cả bốn giai đoạn tạo khóa học ở Duolingo, nhưng hữu ích nhất ở giai đoạn cá nhân hóa. Hình từ Pajak and Bicknell (Duolingo, 2022).](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-10.png)

*Hình 1-10. AI có thể được dùng trong cả bốn giai đoạn tạo khóa học ở Duolingo, nhưng hữu ích nhất ở giai đoạn cá nhân hóa. Hình từ Pajak and Bicknell (Duolingo, 2022).*

AI có thể sinh câu đố, cả trắc nghiệm lẫn câu hỏi mở, và chấm câu trả lời. AI có thể trở thành đối thủ tranh luận vì nó giỏi trình bày các quan điểm khác nhau về cùng một chủ đề hơn người bình thường rất nhiều. Ví dụ, [Khan Academy](https://oreil.ly/tC7-g) cung cấp trợ giảng [dùng AI](https://oreil.ly/_N1JR) cho học sinh và trợ lý khóa học cho giáo viên. Một phương pháp giảng dạy sáng tạo tôi từng thấy là giáo viên giao các bài luận do AI sinh để học sinh tìm và sửa lỗi.

Trong khi nhiều công ty giáo dục đón nhận AI để xây sản phẩm tốt hơn, nhiều công ty lại thấy miếng cơm của mình bị AI giành mất. Ví dụ, Chegg, công ty giúp sinh viên làm bài tập về nhà, chứng kiến giá cổ phiếu lao dốc từ 28 USD khi ChatGPT ra mắt vào tháng 11/2022 xuống 2 USD vào tháng 9/2024, khi [sinh viên chuyển sang nhờ AI giúp](https://oreil.ly/Y-hBW).

Nếu rủi ro là AI có thể thay thế nhiều kỹ năng, thì cơ hội là AI có thể được dùng làm gia sư để học bất kỳ kỹ năng nào. Với nhiều kỹ năng, AI có thể giúp người ta nhanh chóng bắt nhịp rồi tự học tiếp để giỏi hơn cả AI.

### Conversational Bot

Conversational bot rất đa năng. Chúng có thể giúp ta tìm thông tin, giải thích khái niệm và brainstorm ý tưởng. AI có thể là bạn đồng hành và nhà trị liệu của bạn. Nó có thể mô phỏng tính cách, cho phép bạn trò chuyện với bản sao số của bất kỳ ai bạn thích. Bạn gái và bạn trai ảo đã trở nên phổ biến một cách kỳ lạ trong thời gian cực ngắn. Nhiều người đã dành nhiều thời gian trò chuyện với bot hơn với người (xem các thảo luận [ở đây](https://oreil.ly/dZbym) và [ở đây](https://oreil.ly/svWj8)). Một số người lo ngại AI sẽ [phá hỏng](https://oreil.ly/SNme7) [chuyện hẹn hò](https://oreil.ly/Jbt4R).

Trong nghiên cứu, người ta cũng phát hiện có thể dùng một nhóm conversational bot để mô phỏng một xã hội, cho phép tiến hành các nghiên cứu về động lực xã hội ([Park et al., 2023](https://arxiv.org/abs/2304.03442)).

Với doanh nghiệp, loại bot phổ biến nhất là bot hỗ trợ khách hàng. Chúng có thể giúp công ty tiết kiệm chi phí đồng thời cải thiện trải nghiệm khách hàng vì phản hồi người dùng nhanh hơn nhân viên. AI cũng có thể là product copilot hướng dẫn khách hàng qua những việc phiền phức và khó hiểu như nộp yêu cầu bồi thường bảo hiểm, khai thuế hay tra cứu chính sách công ty.

Thành công của ChatGPT đã kéo theo làn sóng conversational bot dạng văn bản. Tuy nhiên, văn bản không phải giao diện duy nhất cho conversational agent. Trợ lý giọng nói như Google Assistant, Siri và Alexa đã có từ nhiều năm nay.[15] Conversational bot 3D đã phổ biến trong game và đang được đón nhận trong bán lẻ và marketing.

Một use case của nhân vật 3D dùng AI là smart NPC (non-player character, nhân vật không do người chơi điều khiển) (xem demo của NVIDIA về [Inworld](https://oreil.ly/yn-DN) và [Convai](https://oreil.ly/zAHwz)).[16] NPC thiết yếu để thúc đẩy cốt truyện của nhiều game. Không có AI, NPC thường được lập kịch bản làm các hành động đơn giản với lượng hội thoại hạn chế. AI có thể làm các NPC này thông minh hơn nhiều. Bot thông minh có thể thay đổi động lực của các game hiện có như *The Sims* và *Skyrim*, cũng như cho phép tạo ra những game mới trước đây không thể có.

### Tổng hợp thông tin

Nhiều người tin rằng thành công của chúng ta phụ thuộc vào khả năng lọc và tiêu hóa thông tin hữu ích. Tuy nhiên, theo kịp email, tin nhắn Slack và tin tức đôi khi có thể quá sức. May thay, AI đã đến giải cứu. AI đã chứng tỏ khả năng tổng hợp thông tin và tóm tắt. Theo [Salesforce’s 2023 Generative AI Snapshot Research](https://oreil.ly/74soT), 74% người dùng generative AI dùng nó để chắt lọc các ý tưởng phức tạp và tóm tắt thông tin.

Với người tiêu dùng, nhiều ứng dụng có thể xử lý tài liệu của bạn (hợp đồng, bản công bố thông tin, bài báo) và cho bạn truy xuất thông tin theo kiểu hội thoại. Use case này còn gọi là *talk-to-your-docs*. AI có thể giúp bạn tóm tắt website, nghiên cứu và tạo báo cáo về chủ đề bạn chọn. Trong quá trình viết cuốn sách này, tôi thấy AI hữu ích để tóm tắt và so sánh các bài báo.

Tổng hợp và chắt lọc thông tin là thiết yếu cho hoạt động doanh nghiệp. Tổng hợp và phổ biến thông tin hiệu quả hơn có thể giúp tổ chức tinh gọn hơn, vì giảm gánh nặng cho quản lý cấp trung. Khi [Instacart](https://oreil.ly/Qq5-g) ra mắt một prompt marketplace nội bộ, họ phát hiện một trong những prompt template phổ biến nhất là “Fast Breakdown”. Template này yêu cầu AI tóm tắt biên bản họp, email và trao đổi trên Slack kèm các sự kiện, câu hỏi còn mở và action item. Các action item này sau đó có thể được tự động đưa vào công cụ theo dõi dự án và giao cho đúng người phụ trách.

AI có thể giúp bạn làm nổi bật thông tin then chốt về khách hàng tiềm năng và chạy phân tích đối thủ cạnh tranh.

Bạn thu thập càng nhiều thông tin, việc tổ chức nó càng quan trọng. Tổng hợp thông tin đi đôi với tổ chức dữ liệu.

### Tổ chức dữ liệu

Một điều chắc chắn về tương lai là chúng ta sẽ tiếp tục tạo ra ngày càng nhiều dữ liệu. Người dùng smartphone sẽ tiếp tục chụp ảnh và quay video. Các công ty sẽ tiếp tục log mọi thứ về sản phẩm, nhân viên và khách hàng. Mỗi năm có hàng tỷ hợp đồng được tạo ra. Ảnh, video, log và PDF đều là dữ liệu phi cấu trúc hoặc bán cấu trúc. Việc tổ chức tất cả dữ liệu này sao cho sau này tìm kiếm được là điều thiết yếu.

AI có thể giúp đúng việc đó. AI có thể tự động sinh mô tả văn bản cho ảnh và video, hoặc giúp khớp truy vấn văn bản với hình ảnh tương ứng. Các dịch vụ như Google Photos đã dùng AI để đưa ra những ảnh khớp với truy vấn tìm kiếm.[17] Google Image Search còn đi xa hơn: nếu không có ảnh nào sẵn đáp ứng nhu cầu người dùng, nó có thể sinh ra ảnh.

AI rất giỏi phân tích dữ liệu. Nó có thể viết chương trình để trực quan hóa dữ liệu, nhận diện outlier và đưa ra dự đoán như dự báo doanh thu.[18]

Doanh nghiệp có thể dùng AI để trích xuất thông tin có cấu trúc từ dữ liệu phi cấu trúc, rồi dùng để tổ chức và tìm kiếm dữ liệu. Các use case đơn giản gồm tự động trích xuất thông tin từ thẻ tín dụng, giấy phép lái xe, biên lai, vé, thông tin liên hệ ở chân email, v.v. Các use case phức tạp hơn gồm trích xuất dữ liệu từ hợp đồng, báo cáo, biểu đồ, v.v. Ước tính ngành IDP (intelligent data processing) sẽ đạt [12,81 tỷ USD vào năm 2030](https://oreil.ly/vnDNK), tăng 32,9% mỗi năm.

### Tự động hóa Workflow

Rốt cuộc, AI nên tự động hóa càng nhiều càng tốt. Với người dùng cuối, tự động hóa có thể giúp các việc vặt nhàm chán hằng ngày như đặt bàn nhà hàng, yêu cầu hoàn tiền, lên kế hoạch chuyến đi và điền biểu mẫu.

Với doanh nghiệp, AI có thể tự động hóa các task lặp đi lặp lại như quản lý lead, lập hóa đơn, hoàn ứng chi phí, quản lý yêu cầu khách hàng, nhập liệu, v.v. Một use case đặc biệt thú vị là dùng AI model để tổng hợp dữ liệu, sau đó dữ liệu này được dùng để cải thiện chính các model. Bạn có thể dùng AI tạo nhãn cho dữ liệu, đưa con người vào vòng lặp để cải thiện nhãn. Chúng ta bàn về tổng hợp dữ liệu ở Chương 8.

Nhiều task đòi hỏi quyền truy cập công cụ bên ngoài mới hoàn thành được. Để đặt bàn nhà hàng, ứng dụng có thể cần quyền mở search engine để tra số điện thoại nhà hàng, dùng điện thoại của bạn để gọi và thêm lịch hẹn vào lịch của bạn. AI biết lập kế hoạch và dùng công cụ được gọi là *agent*. Mức độ quan tâm quanh agent gần như ám ảnh, nhưng không hẳn vô cớ. AI agent có tiềm năng làm mỗi người năng suất hơn rất nhiều và tạo ra giá trị kinh tế lớn hơn rất nhiều. Agent là chủ đề trọng tâm ở Chương 6.

Tìm hiểu các ứng dụng AI khác nhau thật thú vị. Một trong những điều tôi thích mơ mộng là các ứng dụng khác nhau mà tôi có thể xây. Tuy nhiên, không phải ứng dụng nào cũng nên được xây. Phần tiếp theo bàn về những điều cần cân nhắc trước khi xây một ứng dụng AI.

## Planning AI Applications

Trước tiềm năng tưởng như vô hạn của AI, thật dễ bị cám dỗ lao vào xây ứng dụng. Nếu bạn chỉ muốn học và vui, cứ lao vào. Xây dựng là một trong những cách học tốt nhất. Thuở đầu của foundation model, một số trưởng mảng AI cho tôi biết họ khuyến khích đội mình thử nghiệm với các ứng dụng AI để nâng cao kỹ năng.

Tuy nhiên, nếu làm để kiếm sống, có lẽ đáng lùi một bước và cân nhắc vì sao bạn xây thứ này và nên làm thế nào. Xây một demo ngầu với foundation model thì dễ. Tạo ra một sản phẩm có lãi thì khó.

### Đánh giá Use Case

Câu hỏi đầu tiên cần đặt ra là vì sao bạn muốn xây ứng dụng này. Giống nhiều quyết định kinh doanh, xây ứng dụng AI thường là phản ứng trước rủi ro và cơ hội. Sau đây là vài ví dụ về các mức rủi ro khác nhau, xếp từ cao đến thấp:

1. *Nếu bạn không làm, đối thủ có AI có thể khiến bạn trở nên lỗi thời.* Nếu AI là mối đe dọa sống còn lớn với doanh nghiệp, việc đưa AI vào phải được ưu tiên cao nhất. Trong [nghiên cứu Gartner](https://oreil.ly/gqi3d) năm 2023, 7% nêu business continuity là lý do đón nhận AI. Điều này phổ biến hơn ở các doanh nghiệp liên quan đến xử lý tài liệu và tổng hợp thông tin, như phân tích tài chính, bảo hiểm và xử lý dữ liệu. Nó cũng phổ biến ở công việc sáng tạo như quảng cáo, thiết kế web và sản xuất hình ảnh. Bạn có thể tham khảo nghiên cứu năm 2023 của OpenAI, “GPTs are GPTs” ([Eloundou et al., 2023](https://arxiv.org/abs/2303.10130)), để xem các ngành xếp hạng ra sao về mức độ bị AI tác động.
2. *Nếu bạn không làm, bạn sẽ bỏ lỡ cơ hội tăng lợi nhuận và năng suất.* Phần lớn công ty đón nhận AI vì những cơ hội nó mang lại. AI có thể giúp ích trong hầu hết, nếu không muốn nói là mọi, hoạt động kinh doanh. AI có thể làm cho việc thu hút người dùng rẻ hơn bằng cách soạn nội dung quảng cáo, mô tả sản phẩm và hình ảnh quảng bá hiệu quả hơn. AI có thể tăng tỷ lệ giữ chân người dùng bằng cách cải thiện hỗ trợ khách hàng và tùy biến trải nghiệm người dùng. AI cũng có thể giúp tạo lead bán hàng, giao tiếp nội bộ, nghiên cứu thị trường và theo dõi đối thủ.
3. *Bạn chưa chắc AI sẽ khớp vào đâu trong doanh nghiệp mình, nhưng không muốn bị bỏ lại.* Dù công ty không nên chạy theo mọi cơn sốt, nhiều công ty đã thất bại vì chờ quá lâu mới dấn bước (ví dụ Kodak, Blockbuster và BlackBerry). Đầu tư nguồn lực để hiểu một công nghệ mới mang tính chuyển đổi có thể tác động thế nào đến doanh nghiệp không phải ý tồi nếu bạn đủ khả năng. Ở các công ty lớn, việc này có thể thuộc bộ phận R&D.[19]

Khi đã tìm được lý do đủ tốt để phát triển use case này, bạn có thể cân nhắc liệu mình có phải tự xây không. Nếu AI là mối đe dọa sống còn với doanh nghiệp, bạn có thể muốn làm AI nội bộ thay vì giao cho đối thủ. Tuy nhiên, nếu bạn dùng AI để tăng lợi nhuận và năng suất, có thể có nhiều lựa chọn mua ngoài giúp tiết kiệm thời gian và tiền bạc mà hiệu năng còn tốt hơn.

#### Vai trò của AI và con người trong ứng dụng

Vai trò của AI trong sản phẩm AI ảnh hưởng đến việc phát triển ứng dụng và các yêu cầu của nó. [Apple](https://oreil.ly/Dz1HE) có một tài liệu rất hay giải thích các cách dùng AI trong sản phẩm. Sau đây là ba điểm chính liên quan đến thảo luận hiện tại:

- **Critical hay complementary (thiết yếu hay bổ trợ)**: Nếu ứng dụng vẫn chạy được khi không có AI, thì AI mang tính bổ trợ cho ứng dụng. Ví dụ, Face ID sẽ không hoạt động nếu không có nhận dạng khuôn mặt bằng AI, trong khi Gmail vẫn hoạt động dù không có Smart Compose.

  AI càng thiết yếu với ứng dụng thì phần AI càng phải chính xác và đáng tin cậy. Người ta dễ chấp nhận lỗi hơn khi AI không phải cốt lõi của ứng dụng.
- **Reactive hay proactive (phản ứng hay chủ động)**: Tính năng reactive đưa ra phản hồi để đáp lại yêu cầu hoặc hành động cụ thể của người dùng, còn tính năng proactive đưa ra phản hồi khi có cơ hội thích hợp. Ví dụ, chatbot là reactive, còn cảnh báo giao thông trên Google Maps là proactive.

  Vì tính năng reactive được sinh để đáp lại sự kiện, chúng thường, nhưng không phải luôn luôn, cần diễn ra nhanh. Ngược lại, tính năng proactive có thể được tính sẵn và hiển thị khi thuận tiện, nên latency ít quan trọng hơn.

  Vì người dùng không yêu cầu các tính năng proactive, họ có thể thấy chúng gây phiền nếu chất lượng thấp. Do đó, dự đoán và nội dung sinh ra theo kiểu proactive thường phải đạt ngưỡng chất lượng cao hơn.
- **Dynamic hay static (động hay tĩnh)**: Tính năng dynamic được cập nhật liên tục theo phản hồi của người dùng, còn tính năng static được cập nhật định kỳ. Ví dụ, Face ID cần được cập nhật khi khuôn mặt người ta thay đổi theo thời gian. Tuy nhiên, object detection trong Google Photos có lẽ chỉ được cập nhật khi Google Photos được nâng cấp.

  Với AI, tính năng dynamic có thể nghĩa là mỗi người dùng có model riêng, được finetune liên tục trên dữ liệu của họ, hoặc các cơ chế cá nhân hóa khác như tính năng memory của ChatGPT, cho phép ChatGPT nhớ sở thích của từng người dùng. Còn tính năng static có thể dùng một model cho một nhóm người dùng. Khi đó, các tính năng này chỉ được cập nhật khi model dùng chung được cập nhật.

Cũng cần làm rõ vai trò của con người trong ứng dụng. AI sẽ hỗ trợ ngầm cho con người, trực tiếp ra quyết định, hay cả hai? Ví dụ, với chatbot hỗ trợ khách hàng, phản hồi của AI có thể được dùng theo nhiều cách:

- AI đưa ra vài phản hồi để nhân viên hỗ trợ tham khảo nhằm viết phản hồi nhanh hơn.
- AI chỉ trả lời các yêu cầu đơn giản và chuyển các yêu cầu phức tạp hơn cho con người.

- AI trả lời trực tiếp mọi yêu cầu, không có con người tham gia.

Việc đưa con người vào quy trình ra quyết định của AI được gọi là *human-in-the-loop*.

Microsoft (2023) đề xuất một framework để tăng dần mức tự động hóa bằng AI trong sản phẩm mà họ gọi là [Crawl-Walk-Run](https://oreil.ly/JW4_A):

1. Crawl (bò) nghĩa là bắt buộc có con người tham gia.
2. Walk (đi) nghĩa là AI có thể tương tác trực tiếp với nhân viên nội bộ.
3. Run (chạy) nghĩa là tăng mức tự động hóa, có thể gồm cả việc AI tương tác trực tiếp với người dùng bên ngoài.

Vai trò của con người có thể thay đổi theo thời gian khi chất lượng hệ thống AI được cải thiện. Ví dụ, lúc đầu, khi còn đang đánh giá khả năng của AI, bạn có thể dùng nó để sinh gợi ý cho nhân viên hỗ trợ. Nếu tỷ lệ nhân viên chấp nhận cao, ví dụ 95% phản hồi do AI gợi ý cho các yêu cầu đơn giản được nhân viên dùng nguyên văn, bạn có thể để khách hàng tương tác trực tiếp với AI cho các yêu cầu đơn giản đó.

#### Khả năng phòng thủ của sản phẩm AI

Nếu bạn bán ứng dụng AI như sản phẩm độc lập, điều quan trọng là cân nhắc khả năng phòng thủ của nó. Rào cản gia nhập thấp vừa là phúc vừa là họa. Nếu thứ gì dễ cho bạn xây thì cũng dễ cho đối thủ. Bạn có hào lũy (moat) nào để bảo vệ sản phẩm?

Theo một nghĩa nào đó, xây ứng dụng trên nền foundation model nghĩa là cung cấp một lớp bên trên các model này.[20] Điều này cũng nghĩa là nếu các model nền mở rộng khả năng, lớp bạn cung cấp có thể bị model nuốt mất, khiến ứng dụng của bạn lỗi thời. Hãy tưởng tượng bạn xây một ứng dụng parse PDF trên ChatGPT dựa trên giả định rằng ChatGPT không parse PDF tốt hoặc không làm được ở quy mô lớn. Khả năng cạnh tranh của bạn sẽ yếu đi nếu giả định này không còn đúng. Tuy nhiên, ngay cả trong trường hợp đó, ứng dụng parse PDF vẫn có thể hợp lý nếu được xây trên model open source, hướng giải pháp đến những người dùng muốn host model nội bộ.

Một general partner tại một quỹ đầu tư mạo hiểm lớn cho tôi biết bà đã thấy nhiều startup mà toàn bộ sản phẩm có thể chỉ là một tính năng của Google Docs hay Microsoft Office. Nếu sản phẩm của họ cất cánh, điều gì ngăn Google hay Microsoft phân công ba engineer sao chép các sản phẩm đó trong hai tuần?

Trong AI, nhìn chung có ba loại lợi thế cạnh tranh: công nghệ, dữ liệu và phân phối (khả năng đưa sản phẩm đến trước mặt người dùng). Với foundation model, công nghệ cốt lõi của phần lớn công ty sẽ tương tự nhau. Lợi thế phân phối có lẽ thuộc về các công ty lớn.

Lợi thế dữ liệu thì tinh tế hơn. Các công ty lớn có lẽ có nhiều dữ liệu sẵn hơn. Tuy nhiên, nếu một startup ra thị trường trước và thu thập đủ dữ liệu sử dụng để liên tục cải thiện sản phẩm, dữ liệu sẽ là moat của họ. Ngay cả trong những tình huống không thể dùng dữ liệu người dùng để huấn luyện model trực tiếp, thông tin sử dụng vẫn đem lại hiểu biết vô giá về hành vi người dùng và thiếu sót của sản phẩm, có thể dùng để định hướng việc thu thập dữ liệu và huấn luyện.[21]

Đã có nhiều công ty thành công mà sản phẩm ban đầu của họ đáng lẽ chỉ là tính năng của sản phẩm lớn hơn. Calendly có thể đã là một tính năng của Google Calendar. Mailchimp có thể đã là một tính năng của Gmail. Photoroom có thể đã là một tính năng của Google Photos.[22] Nhiều startup cuối cùng vượt qua các đối thủ lớn hơn, khởi đầu bằng cách xây một tính năng mà các đối thủ đó bỏ qua. Biết đâu startup của bạn sẽ là cái tiếp theo.

### Đặt kỳ vọng

Khi đã quyết định cần tự mình xây ứng dụng AI tuyệt vời này, bước tiếp theo là xác định thành công trông ra sao: bạn sẽ đo thành công thế nào? Metric quan trọng nhất là tác động đến doanh nghiệp. Ví dụ, nếu là chatbot hỗ trợ khách hàng, các business metric có thể gồm:

- Bạn muốn chatbot tự động hóa bao nhiêu phần trăm tin nhắn khách hàng?
- Chatbot nên cho phép bạn xử lý thêm bao nhiêu tin nhắn?
- Dùng chatbot, bạn có thể phản hồi nhanh hơn bao nhiêu?
- Chatbot có thể tiết kiệm cho bạn bao nhiêu công sức con người?

Chatbot có thể trả lời nhiều tin nhắn hơn, nhưng điều đó không có nghĩa là nó làm người dùng hài lòng, nên cần theo dõi mức độ hài lòng và phản hồi của khách hàng nói chung. Phần “User Feedback” bàn về cách thiết kế hệ thống phản hồi.

Để đảm bảo sản phẩm không bị đưa đến khách hàng khi chưa sẵn sàng, hãy có kỳ vọng rõ ràng về usefulness threshold (ngưỡng hữu ích): nó phải tốt đến mức nào mới hữu ích. Usefulness threshold có thể gồm các nhóm metric sau:

- Quality metric đo chất lượng phản hồi của chatbot.
- Latency metric gồm TTFT (time to first token), TPOT (time per output token) và total latency. Latency thế nào là chấp nhận được tùy vào use case. Nếu mọi yêu cầu khách hàng hiện đang do con người xử lý với thời gian phản hồi trung vị một giờ, thì bất cứ thứ gì nhanh hơn thế có thể đã đủ tốt.
- Cost metric: chi phí cho mỗi inference request.
- Các metric khác như interpretability và fairness.

Nếu chưa chắc muốn dùng metric nào, đừng lo. Phần còn lại của cuốn sách sẽ đề cập nhiều metric trong số này.

### Lập kế hoạch milestone

Khi đã đặt các mục tiêu đo lường được, bạn cần kế hoạch để đạt chúng. Cách đạt mục tiêu tùy vào điểm xuất phát. Hãy đánh giá các model hiện có để hiểu khả năng của chúng. Model có sẵn càng mạnh, bạn càng phải làm ít việc. Ví dụ, nếu mục tiêu của bạn là tự động hóa 60% ticket hỗ trợ khách hàng và model có sẵn bạn muốn dùng đã tự động hóa được 30% số ticket, công sức cần bỏ ra có thể ít hơn so với khi nó không tự động hóa được ticket nào.

Nhiều khả năng mục tiêu của bạn sẽ thay đổi sau khi đánh giá. Ví dụ, sau đánh giá, bạn có thể nhận ra nguồn lực cần để đưa ứng dụng đến usefulness threshold sẽ lớn hơn lợi ích tiềm năng, và do đó không muốn theo đuổi nữa.

Lập kế hoạch cho sản phẩm AI cần tính đến thách thức ở chặng cuối (last mile). Thành công ban đầu với foundation model có thể đánh lừa. Vì khả năng cơ bản của foundation model đã khá ấn tượng, xây một demo vui có thể không tốn nhiều thời gian. Tuy nhiên, demo ban đầu tốt không hứa hẹn sản phẩm cuối tốt. Xây demo có thể mất một cuối tuần nhưng xây sản phẩm mất hàng tháng, thậm chí hàng năm.

Trong bài báo UltraChat, [Ding et al. (2023)](https://arxiv.org/abs/2305.14233) chia sẻ rằng “hành trình từ 0 đến 60 thì dễ, còn tiến từ 60 đến 100 trở nên cực kỳ khó khăn”. [LinkedIn (2024)](https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product) cũng chia sẻ cảm nhận tương tự. Họ mất một tháng để đạt 80% trải nghiệm mong muốn. Thành công ban đầu này khiến họ đánh giá quá thấp thời gian cần để cải thiện sản phẩm. Họ mất thêm bốn tháng nữa mới vượt được 95%. Nhiều thời gian được dành để xử lý các trục trặc của sản phẩm và đối phó với hallucination. Tốc độ chậm chạp để đạt thêm mỗi 1% thật đáng nản.

### Bảo trì

Lập kế hoạch sản phẩm không dừng ở việc đạt mục tiêu. Bạn cần nghĩ xem sản phẩm có thể thay đổi thế nào theo thời gian và nên được bảo trì ra sao. Bảo trì sản phẩm AI có thêm thách thức là tốc độ thay đổi nhanh của AI. Lĩnh vực AI đã chuyển động cực nhanh trong thập kỷ qua. Có lẽ nó sẽ tiếp tục nhanh trong thập kỷ tới. Xây trên foundation model ngày nay nghĩa là cam kết đi trên chuyến tàu siêu tốc này.

Nhiều thay đổi là tốt. Ví dụ, hạn chế của nhiều model đang được khắc phục. Context length ngày càng dài. Đầu ra của model ngày càng tốt hơn. Model *inference*, quá trình tính đầu ra từ một đầu vào, ngày càng nhanh và rẻ. Hình 1-11 cho thấy sự tiến hóa của chi phí inference và hiệu năng model trên Massive Multitask Language Understanding (MMLU) ([Hendrycks et al., 2020](https://arxiv.org/abs/2009.03300)), một benchmark foundation model phổ biến, giữa năm 2022 và 2024.

![Hình 1-11. Chi phí suy luận của AI giảm nhanh theo thời gian. Hình từ Katrina Nguyen (2024).](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-11.png)

*Hình 1-11. Chi phí suy luận của AI giảm nhanh theo thời gian. Hình từ [Katrina Nguyen](https://oreil.ly/UyL8r) (2024).*

Tuy nhiên, ngay cả những thay đổi tốt này cũng có thể gây xáo trộn workflow của bạn. Bạn phải luôn cảnh giác và phân tích chi phí–lợi ích cho từng khoản đầu tư công nghệ. Lựa chọn tốt nhất hôm nay có thể thành lựa chọn tệ nhất ngày mai. Bạn có thể quyết định tự xây model vì có vẻ rẻ hơn trả tiền cho nhà cung cấp, để rồi ba tháng sau phát hiện các nhà cung cấp đã giảm giá một nửa, khiến tự làm thành lựa chọn đắt đỏ. Bạn có thể đầu tư vào một giải pháp bên thứ ba và điều chỉnh hạ tầng quanh nó, rồi nhà cung cấp phá sản vì không gọi được vốn.

Một số thay đổi dễ thích ứng hơn. Ví dụ, khi các nhà cung cấp model hội tụ về cùng một API, việc chuyển từ model API này sang model API khác ngày càng dễ. Tuy nhiên, vì mỗi model có tính khí, điểm mạnh và điểm yếu riêng, developer làm việc với model mới sẽ cần điều chỉnh workflow, prompt và dữ liệu cho model đó. Không có hạ tầng phù hợp cho versioning và đánh giá, quá trình này có thể gây rất nhiều đau đầu.

Một số thay đổi khó thích ứng hơn, đặc biệt là những thay đổi về quy định. Công nghệ xoay quanh AI được nhiều quốc gia coi là vấn đề an ninh quốc gia, nghĩa là nguồn lực cho AI, gồm compute, nhân lực và dữ liệu, bị quản lý chặt. Chẳng hạn, việc ban hành General Data Protection Regulation (GDPR) của châu Âu được ước tính khiến doanh nghiệp tốn [9 tỷ USD](https://oreil.ly/eDfB8) để tuân thủ. Khả năng có compute có thể thay đổi chỉ sau một đêm khi luật mới siết thêm ai được mua và bán tài nguyên compute (xem [Sắc lệnh hành pháp của Mỹ tháng 10/2023](https://oreil.ly/eYTmr)). Nếu nhà cung cấp GPU của bạn đột nhiên bị cấm bán GPU cho nước bạn, bạn gặp rắc rối.

Một số thay đổi thậm chí có thể chí mạng. Ví dụ, quy định quanh sở hữu trí tuệ (IP) và việc sử dụng AI vẫn đang phát triển. Nếu bạn xây sản phẩm trên model được huấn luyện bằng dữ liệu của người khác, bạn có chắc IP của sản phẩm sẽ luôn thuộc về bạn? Nhiều công ty nặng về IP mà tôi trò chuyện, như các studio game, ngại dùng AI vì sợ sau này mất IP.

Khi đã cam kết xây một sản phẩm AI, hãy xem engineering stack cần để xây các ứng dụng này.

## AI Engineering Stack

Sự tăng trưởng nhanh của AI engineering cũng kéo theo vô số hype và FOMO (fear of missing out, sợ bỏ lỡ). Số công cụ, kỹ thuật, model và ứng dụng mới được giới thiệu mỗi ngày có thể khiến bạn choáng ngợp. Thay vì cố theo kịp lớp cát luôn dịch chuyển, hãy xem các khối nền tảng của AI engineering.

Để hiểu AI engineering, cần nhận ra rằng AI engineering tiến hóa từ ML engineering. Khi một công ty bắt đầu thử nghiệm với foundation model, việc đội ML hiện có dẫn dắt nỗ lực này là tự nhiên. Một số công ty coi AI engineering giống như ML engineering, như trong Hình 1-12.

![Hình 1-12. Nhiều công ty xếp AI engineering và ML engineering dưới cùng một mái, như thể hiện qua tiêu đề tin tuyển dụng trên LinkedIn ngày 17/12/2023.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-12.png)

*Hình 1-12. Nhiều công ty xếp AI engineering và ML engineering dưới cùng một mái, như thể hiện qua tiêu đề tin tuyển dụng trên LinkedIn ngày 17/12/2023.*

Một số công ty có mô tả công việc riêng cho AI engineering, như trong Hình 1-13.

Dù tổ chức đặt AI engineer và ML engineer ở đâu, vai trò của họ chồng lấn đáng kể. ML engineer hiện tại có thể thêm AI engineering vào danh sách kỹ năng để mở rộng cơ hội việc làm. Tuy nhiên, cũng có những AI engineer không có kinh nghiệm ML trước đó.

Để hiểu rõ nhất AI engineering và nó khác ML engineering truyền thống ra sao, phần sau đây phân tách các lớp khác nhau của quá trình xây ứng dụng AI và xem vai trò của mỗi lớp trong AI engineering và ML engineering.

![Hình 1-13. Một số công ty có mô tả công việc riêng cho AI engineering, như thể hiện qua tiêu đề tin tuyển dụng trên LinkedIn ngày 17/12/2023.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-13.png)

*Hình 1-13. Một số công ty có mô tả công việc riêng cho AI engineering, như thể hiện qua tiêu đề tin tuyển dụng trên LinkedIn ngày 17/12/2023.*

### Ba lớp của AI Stack

Mọi AI application stack có ba lớp: application development, model development và infrastructure. Khi phát triển ứng dụng AI, bạn thường bắt đầu từ lớp trên cùng và đi xuống khi cần:

- **Application development**: Với các model sẵn có, ai cũng có thể dùng chúng để phát triển ứng dụng. Đây là lớp sôi động nhất trong hai năm qua, và vẫn đang tiến hóa nhanh. Application development gồm việc cung cấp cho model prompt tốt và context cần thiết. Lớp này đòi hỏi đánh giá nghiêm ngặt. Ứng dụng tốt cũng đòi hỏi giao diện tốt.
- **Model development**: Lớp này cung cấp công cụ để phát triển model, gồm framework cho modeling, training, finetuning và inference optimization. Vì dữ liệu là trung tâm của phát triển model, lớp này cũng gồm dataset engineering. Model development cũng đòi hỏi đánh giá nghiêm ngặt.
- **Infrastructure**: Ở đáy stack là infrastructure, gồm công cụ cho model serving, quản lý dữ liệu và compute, và monitoring.

Ba lớp này cùng ví dụ về trách nhiệm của từng lớp được trình bày trong Hình 1-14.

![Hình 1-14. Ba lớp của AI engineering stack.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-14.png)

*Hình 1-14. Ba lớp của AI engineering stack.*

Để hình dung bức tranh đã tiến hóa thế nào cùng foundation model, tháng 3/2024, tôi tìm trên GitHub mọi repository liên quan đến AI có ít nhất 500 star. Vì GitHub rất phổ biến, tôi tin dữ liệu này là đại diện tốt để hiểu hệ sinh thái. Trong phân tích, tôi cũng đưa vào các repository cho ứng dụng và model, vốn lần lượt là sản phẩm của lớp application development và model development. Tôi tìm được tổng cộng 920 repository. Hình 1-15 cho thấy số repository cộng dồn ở mỗi loại theo từng tháng.

![Hình 1-15. Số repository cộng dồn theo loại qua thời gian.](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-15.png)

*Hình 1-15. Số repository cộng dồn theo loại qua thời gian.*

Dữ liệu cho thấy số lượng AI tooling tăng vọt trong năm 2023, sau khi Stable Diffusion và ChatGPT ra đời. Năm 2023, các loại tăng mạnh nhất là application và application development. Lớp infrastructure có tăng trưởng, nhưng ít hơn nhiều so với các lớp khác. Điều này nằm trong dự đoán. Dù model và ứng dụng đã thay đổi, nhu cầu hạ tầng cốt lõi (quản lý tài nguyên, serving, monitoring, v.v.) vẫn như cũ.

Điều này dẫn ta đến điểm tiếp theo. Dù mức độ hào hứng và sáng tạo quanh foundation model là chưa từng có, nhiều nguyên tắc xây ứng dụng AI vẫn giữ nguyên. Với use case doanh nghiệp, ứng dụng AI vẫn cần giải quyết bài toán kinh doanh, và do đó vẫn thiết yếu phải ánh xạ từ business metric sang ML metric và ngược lại. Bạn vẫn cần thử nghiệm có hệ thống. Với ML engineering cổ điển, bạn thử các hyperparameter khác nhau. Với foundation model, bạn thử các model, prompt, retrieval algorithm, sampling variable khác nhau và nhiều thứ nữa. (Sampling variable được bàn ở Chương 2.) Ta vẫn muốn model chạy nhanh hơn và rẻ hơn. Việc thiết lập feedback loop để có thể cải thiện ứng dụng từng bước bằng dữ liệu production vẫn quan trọng.

Điều này nghĩa là phần lớn những gì ML engineer đã học và chia sẻ trong thập kỷ qua vẫn áp dụng được. Kinh nghiệm tập thể này giúp mọi người dễ bắt đầu xây ứng dụng AI hơn. Tuy nhiên, bên trên những nguyên tắc bền vững này là nhiều đổi mới riêng của AI engineering, mà chúng ta sẽ khám phá trong cuốn sách này.

### AI Engineering so với ML Engineering

Dù các nguyên tắc không đổi của việc triển khai ứng dụng AI khiến ta yên tâm, cũng cần hiểu mọi thứ đã thay đổi thế nào. Điều này hữu ích cho các đội muốn điều chỉnh platform hiện có cho use case AI mới và cho developer quan tâm nên học kỹ năng nào để giữ sức cạnh tranh trong thị trường mới.

Ở mức tổng quát, xây ứng dụng bằng foundation model ngày nay khác ML engineering truyền thống ở ba điểm chính:

1. Không có foundation model, bạn phải tự huấn luyện model cho ứng dụng của mình. Với AI engineering, bạn dùng model người khác đã huấn luyện sẵn cho bạn. Điều này nghĩa là AI engineering ít tập trung vào modeling và training, mà tập trung nhiều hơn vào model adaptation.
2. AI engineering làm việc với các model lớn hơn, tiêu tốn nhiều tài nguyên compute hơn và có latency cao hơn so với ML engineering truyền thống. Điều này nghĩa là áp lực về training hiệu quả và inference optimization lớn hơn. Một hệ quả của model ngốn compute là nhiều công ty giờ cần nhiều GPU hơn và làm việc với compute cluster lớn hơn trước, nghĩa là cần nhiều engineer biết làm việc với GPU và cluster lớn hơn.[23]
3. AI engineering làm việc với các model có thể sinh đầu ra open-ended. Đầu ra open-ended cho model sự linh hoạt để dùng cho nhiều task hơn, nhưng cũng khó đánh giá hơn. Điều này khiến đánh giá trở thành vấn đề lớn hơn nhiều trong AI engineering.

Tóm lại, AI engineering khác ML engineering ở chỗ ít xoay quanh phát triển model mà nhiều hơn quanh việc điều chỉnh và đánh giá model. Tôi đã nhắc đến model adaptation vài lần trong chương này, nên trước khi đi tiếp, tôi muốn chắc rằng chúng ta hiểu giống nhau về nghĩa của model adaptation. Nhìn chung, các kỹ thuật model adaptation chia thành hai loại, tùy chúng có cần cập nhật model weight hay không.

*Các kỹ thuật dựa trên prompt, gồm prompt engineering, điều chỉnh model mà không cập nhật model weight.* Bạn điều chỉnh model bằng cách đưa cho nó chỉ dẫn và context thay vì thay đổi bản thân model. Prompt engineering dễ bắt đầu hơn và cần ít dữ liệu hơn. Nhiều ứng dụng thành công được xây chỉ với prompt engineering. Sự dễ dùng cho phép bạn thử nghiệm nhiều model hơn, tăng cơ hội tìm được model tốt bất ngờ cho ứng dụng của bạn. Tuy nhiên, prompt engineering có thể không đủ cho task phức tạp hoặc ứng dụng có yêu cầu hiệu năng nghiêm ngặt.

*Ngược lại, finetuning cần cập nhật model weight.* Bạn điều chỉnh model bằng cách thay đổi chính model đó. Nhìn chung, kỹ thuật finetuning phức tạp hơn và cần nhiều dữ liệu hơn, nhưng có thể cải thiện đáng kể chất lượng, latency và chi phí của model. Nhiều điều không thể làm được nếu không thay đổi model weight, chẳng hạn điều chỉnh model cho một task mới mà nó không được tiếp xúc trong quá trình huấn luyện.

Giờ hãy đi vào lớp application development và model development để xem mỗi lớp đã thay đổi thế nào với AI engineering, bắt đầu bằng phần mà các ML engineer hiện tại quen thuộc hơn. Phần này tổng quan các quy trình khác nhau trong việc phát triển ứng dụng AI. Cách các quy trình này hoạt động sẽ được bàn xuyên suốt cuốn sách.

#### Model development

*Model development* là lớp thường gắn với ML engineering truyền thống nhất. Nó có ba trách nhiệm chính: modeling và training, dataset engineering và inference optimization. Đánh giá cũng cần thiết, nhưng vì phần lớn mọi người gặp nó đầu tiên ở lớp application development, tôi sẽ bàn về đánh giá ở mục sau.

**Modeling và training**

*Modeling và training* là quá trình thiết kế kiến trúc model, huấn luyện và finetune nó. Ví dụ công cụ loại này là TensorFlow của Google, Transformers của Hugging Face và PyTorch của Meta.

Phát triển model ML đòi hỏi kiến thức ML chuyên sâu. Cần biết các loại thuật toán ML khác nhau (như clustering, logistic regression, decision tree và collaborative filtering) và các kiến trúc neural network (như feedforward, recurrent, convolutional và transformer). Cũng cần hiểu model học thế nào, gồm các khái niệm như gradient descent, loss function, regularization, v.v.

Khi đã có foundation model, kiến thức ML không còn là điều bắt buộc để xây ứng dụng AI. Tôi đã gặp nhiều người xây ứng dụng AI tuyệt vời và thành công mà chẳng hứng thú gì với việc học về gradient descent. Tuy nhiên, kiến thức ML vẫn cực kỳ giá trị, vì nó mở rộng bộ công cụ bạn có thể dùng và giúp troubleshooting khi model không hoạt động như mong đợi.

> **Về sự khác biệt giữa training, pre-training, finetuning và post-training**
>
> Training luôn liên quan đến việc thay đổi model weight, nhưng không phải mọi thay đổi model weight đều là training. Ví dụ, quantization, quá trình giảm độ chính xác của model weight, về kỹ thuật có thay đổi giá trị weight của model nhưng không được coi là training.
>
> Thuật ngữ training thường có thể dùng thay cho pre-training, finetuning và post-training, là các giai đoạn huấn luyện khác nhau:
>
> - **Pre-training**: *Pre-training* là huấn luyện model từ đầu, với model weight được khởi tạo ngẫu nhiên. Với LLM, pre-training thường là huấn luyện model cho text completion. Trong tất cả các bước huấn luyện, pre-training thường tốn tài nguyên nhất, hơn rất xa. Với model InstructGPT, pre-training chiếm đến [98% tổng tài nguyên compute và dữ liệu](https://oreil.ly/G3LUh). Pre-training cũng mất nhiều thời gian. Một sai lầm nhỏ trong pre-training có thể gây tổn thất tài chính đáng kể và làm dự án thụt lùi nghiêm trọng. Do bản chất ngốn tài nguyên, pre-training đã trở thành một nghệ thuật mà chỉ ít người thực hành. Tuy nhiên, những người có chuyên môn pre-train model lớn được săn đón ráo riết.[24]
> - **Finetuning**: Finetuning nghĩa là tiếp tục huấn luyện một model đã được huấn luyện trước đó, với model weight lấy từ quá trình huấn luyện trước. Vì model đã có sẵn một số kiến thức từ pre-training, finetuning thường cần ít tài nguyên (ví dụ dữ liệu và compute) hơn pre-training.
> - **Post-training**: Nhiều người dùng *post-training* để chỉ quá trình huấn luyện model sau giai đoạn pre-training. Về khái niệm, post-training và finetuning là một và có thể dùng thay nhau. Tuy nhiên, đôi khi người ta dùng chúng khác nhau để biểu thị mục tiêu khác nhau. Thường gọi là post-training khi do nhà phát triển model thực hiện. Ví dụ, OpenAI có thể post-train một model để nó tuân theo chỉ dẫn tốt hơn trước khi phát hành. Gọi là finetuning khi do nhà phát triển ứng dụng thực hiện. Ví dụ, bạn có thể finetune một model của OpenAI (bản thân nó có thể đã được post-train) để điều chỉnh theo nhu cầu.
>
> Pre-training và post-training tạo thành một phổ.[25] Quy trình và công cụ của chúng rất giống nhau. Khác biệt của chúng được khám phá thêm ở Chương 2 và 7.
>
> Một số người dùng thuật ngữ training để chỉ prompt engineering, điều này không đúng. Tôi đọc một [bài viết](https://oreil.ly/0VqmX) trên [*Business Insider*](https://oreil.ly/0VqmX), trong đó tác giả nói cô đã train ChatGPT để bắt chước chính mình thời trẻ. Cô làm vậy bằng cách đưa các trang nhật ký thời thơ ấu vào ChatGPT. Theo cách nói thông thường, tác giả dùng từ *training* là đúng, vì cô đang dạy model làm một việc. Nhưng về kỹ thuật, nếu bạn dạy model phải làm gì qua context đưa vào model, bạn đang làm prompt engineering. Tương tự, tôi từng thấy người ta dùng thuật ngữ *finetuning* trong khi việc họ làm là prompt engineering.

**Dataset engineering**

*Dataset engineering* là việc tuyển chọn, sinh và annotate dữ liệu cần để huấn luyện và điều chỉnh AI model.

Trong ML engineering truyền thống, phần lớn use case là close-ended: đầu ra của model chỉ có thể nằm trong các giá trị định trước. Ví dụ, phân loại spam chỉ có hai đầu ra khả dĩ, “spam” và “not spam”, là close-ended. Trong khi đó, foundation model là open-ended. Annotate truy vấn open-ended khó hơn nhiều so với annotate truy vấn close-ended: xác định một email có phải spam dễ hơn viết một bài luận. Vì vậy, data annotation là thách thức lớn hơn nhiều với AI engineering.

Một khác biệt nữa là ML engineering truyền thống làm việc nhiều hơn với dữ liệu dạng bảng, còn foundation model làm việc với dữ liệu phi cấu trúc. Trong AI engineering, thao tác dữ liệu xoay quanh deduplication, tokenization, context retrieval và kiểm soát chất lượng, gồm cả việc loại bỏ thông tin nhạy cảm và dữ liệu độc hại. Dataset engineering là trọng tâm của Chương 8.

Nhiều người cho rằng vì model giờ là hàng hóa phổ thông, dữ liệu sẽ là yếu tố tạo khác biệt chính, khiến dataset engineering quan trọng hơn bao giờ hết. Cần bao nhiêu dữ liệu tùy vào kỹ thuật adapter bạn dùng. Huấn luyện model từ đầu thường cần nhiều dữ liệu hơn finetuning, mà finetuning lại cần nhiều dữ liệu hơn prompt engineering.

Dù cần bao nhiêu dữ liệu, chuyên môn về dữ liệu cũng hữu ích khi xem xét một model, vì dữ liệu huấn luyện của nó cho những manh mối quan trọng về điểm mạnh và điểm yếu của model đó.

**Inference optimization**

*Inference optimization* nghĩa là làm cho model nhanh hơn và rẻ hơn. Inference optimization luôn quan trọng với ML engineering. Người dùng không bao giờ từ chối model nhanh hơn, và công ty luôn được lợi từ inference rẻ hơn. Tuy nhiên, khi foundation model scale up đến mức chi phí inference và latency còn cao hơn, inference optimization trở nên quan trọng hơn nữa.

Một thách thức với foundation model là chúng thường *autoregressive*: token được sinh tuần tự. Nếu model mất 10 ms để sinh một token, nó sẽ mất một giây để sinh đầu ra 100 token, và còn lâu hơn với đầu ra dài hơn. Người dùng vốn nổi tiếng là thiếu kiên nhẫn, lại ngày càng khó tính hơn, nên việc giảm latency của ứng dụng AI xuống mức [100 ms](https://oreil.ly/gGXZ-) như kỳ vọng ở một ứng dụng internet thông thường là thách thức lớn. Inference optimization đã trở thành một phân ngành sôi động cả trong công nghiệp lẫn học thuật.

Bảng 1-4 tóm tắt mức độ quan trọng của các loại trách nhiệm trong model development thay đổi thế nào với AI engineering.

**Bảng 1-4. Các trách nhiệm khác nhau của model development đã thay đổi thế nào với foundation model.**

| **Loại** | **Xây với ML truyền thống** | **Xây với foundation model** |
|---|---|---|
| Modeling và training | Cần kiến thức ML để huấn luyện model từ đầu | Kiến thức ML là điểm cộng, không phải bắt buộc **a** |
| Dataset engineering | Thiên về feature engineering, đặc biệt với dữ liệu dạng bảng | Ít feature engineering hơn, nhiều data deduplication, tokenization, context retrieval và kiểm soát chất lượng hơn |
| Inference optimization | Quan trọng | Còn quan trọng hơn |

**a** Nhiều người sẽ phản đối khẳng định này, cho rằng kiến thức ML là bắt buộc.

Các kỹ thuật inference optimization, gồm quantization, distillation và parallelism, được bàn từ Chương 7 đến Chương 9.

#### Application development

Với ML engineering truyền thống, khi các đội xây ứng dụng bằng model độc quyền của mình, chất lượng model là yếu tố tạo khác biệt. Với foundation model, khi nhiều đội dùng cùng một model, sự khác biệt phải đến từ quá trình phát triển ứng dụng.

Lớp application development gồm các trách nhiệm: đánh giá, prompt engineering và AI interface.

**Đánh giá**

*Đánh giá* (evaluation) là giảm thiểu rủi ro và phát hiện cơ hội. Đánh giá cần thiết trong toàn bộ quá trình model adaptation. Cần đánh giá để chọn model, benchmark tiến độ, xác định ứng dụng đã sẵn sàng deploy chưa, và phát hiện vấn đề cũng như cơ hội cải thiện trong production.

Đánh giá luôn quan trọng trong ML engineering, nhưng với foundation model còn quan trọng hơn, vì nhiều lý do. Các thách thức khi đánh giá foundation model được bàn ở Chương 3. Tóm lại, những thách thức này chủ yếu xuất phát từ bản chất open-ended và khả năng mở rộng của foundation model. Ví dụ, trong các task ML close-ended như phát hiện gian lận, thường có ground truth kỳ vọng để so sánh đầu ra của model. Nếu đầu ra của model khác đầu ra kỳ vọng, bạn biết model sai. Tuy nhiên, với task như chatbot, mỗi prompt có quá nhiều phản hồi khả dĩ đến mức không thể tuyển chọn một danh sách ground truth đầy đủ để so sánh phản hồi của model.

Việc tồn tại quá nhiều kỹ thuật adaptation cũng làm đánh giá khó hơn. Một hệ thống hoạt động kém với kỹ thuật này có thể hoạt động tốt hơn nhiều với kỹ thuật khác. Khi Google ra mắt Gemini tháng 12/2023, họ tuyên bố Gemini tốt hơn ChatGPT trên benchmark MMLU ([Hendrycks et al., 2020](https://arxiv.org/abs/2009.03300)). Google đã đánh giá Gemini bằng một kỹ thuật prompt engineering gọi là [CoT@32](https://oreil.ly/VDwaR). Trong kỹ thuật này, Gemini được cho xem 32 ví dụ, còn ChatGPT chỉ được xem 5 ví dụ. Khi cả hai cùng được xem năm ví dụ, ChatGPT làm tốt hơn, như trong Bảng 1-5.

**Bảng 1-5. Các prompt khác nhau có thể khiến model cho hiệu năng rất khác nhau, như thấy trong technical report của Gemini (tháng 12/2023).**

|  | **Gemini Ultra** | **Gemini Pro** | **GPT-4** | **GPT-3.5** | **PaLM 2-L** | **Claude 2** | **Inflection-2** | **Grok** |
|---|---|---|---|---|---|---|---|---|
| Hiệu năng MMLU | 90.04%<br>CoT@32 | 79.13%<br>CoT@8 | 87.29%<br>CoT@32<br>(via API) | 70%<br>5-shot | 78.4%<br>5-shot | 78.5%<br>5-shot CoT | 79.6%<br>5-shot | 73.0%<br>5-shot |
|  | 83.7%<br>5-shot | 71.8%<br>5-shot | 86.4%<br>5-shot<br>(reported) |  |  |  |  |  |

**Prompt engineering và xây dựng context**

*Prompt engineering* là làm cho AI model thể hiện các hành vi mong muốn chỉ từ đầu vào, không thay đổi model weight. Câu chuyện đánh giá Gemini làm nổi bật tác động của prompt engineering đến hiệu năng model. Bằng một kỹ thuật prompt engineering khác, hiệu năng của Gemini Ultra trên MMLU đi từ 83,7% lên 90,04%.

Chỉ với prompt, ta có thể khiến model làm những điều đáng kinh ngạc. Chỉ dẫn đúng có thể giúp model thực hiện task bạn muốn, theo định dạng bạn chọn. Prompt engineering không chỉ là bảo model làm gì. Nó còn là cung cấp cho model context và công cụ cần thiết để làm một task. Với task phức tạp có context dài, bạn có thể còn phải cung cấp cho model một hệ thống quản lý memory để model theo dõi được lịch sử của nó. Chương 5 bàn về prompt engineering, và Chương 6 bàn về xây dựng context.

**AI interface**

*AI interface* nghĩa là tạo giao diện để người dùng cuối tương tác với ứng dụng AI của bạn. Trước foundation model, chỉ các tổ chức đủ nguồn lực phát triển AI model mới phát triển được ứng dụng AI. Các ứng dụng này thường được nhúng vào sản phẩm sẵn có của tổ chức. Ví dụ, phát hiện gian lận được nhúng vào Stripe, Venmo và PayPal. Recommender system là một phần của mạng xã hội và ứng dụng media như Netflix, TikTok và Spotify.

Với foundation model, ai cũng có thể xây ứng dụng AI. Bạn có thể serve ứng dụng AI như sản phẩm độc lập hoặc nhúng vào sản phẩm khác, kể cả sản phẩm do người khác phát triển. Ví dụ, ChatGPT và Perplexity là sản phẩm độc lập, còn Copilot của GitHub thường được dùng như plug-in trong VSCode, và Grammarly thường được dùng như browser extension cho Google Docs. Midjourney có thể được dùng qua web app độc lập hoặc qua tích hợp trong Discord.

Cần có các công cụ cung cấp giao diện cho ứng dụng AI độc lập hoặc giúp dễ tích hợp AI vào sản phẩm sẵn có. Sau đây chỉ là một số giao diện đang được ưa chuộng cho ứng dụng AI:

- Ứng dụng web, desktop và mobile độc lập.[26]
- Browser extension cho phép người dùng nhanh chóng truy vấn AI model khi duyệt web.
- Chatbot tích hợp vào ứng dụng chat như Slack, Discord, WeChat và WhatsApp.
- Nhiều sản phẩm, gồm VSCode, Shopify và Microsoft 365, cung cấp API cho developer tích hợp AI vào sản phẩm của họ dưới dạng plug-in và add-on. AI agent cũng có thể dùng các API này để tương tác với thế giới, như bàn ở Chương 6.

Tuy giao diện chat phổ biến nhất, AI interface cũng có thể dựa trên giọng nói (như trợ lý giọng nói) hoặc embodied (như trong augmented reality và virtual reality).

Các AI interface mới cũng đồng nghĩa với cách mới để thu thập và trích xuất phản hồi người dùng. Giao diện hội thoại giúp người dùng phản hồi bằng ngôn ngữ tự nhiên dễ hơn rất nhiều, nhưng phản hồi này lại khó trích xuất hơn. Thiết kế phản hồi người dùng được bàn ở Chương 10.

Bảng 1-6 tóm tắt mức độ quan trọng của các loại trách nhiệm trong phát triển ứng dụng thay đổi thế nào với AI engineering.

**Bảng 1-6. Mức độ quan trọng của các loại trách nhiệm trong phát triển ứng dụng với AI engineering và ML engineering.**

| **Loại** | **Xây với ML truyền thống** | **Xây với foundation model** |
|---|---|---|
| AI interface | Ít quan trọng | Quan trọng |
| Prompt engineering | Không áp dụng | Quan trọng |
| Đánh giá | Quan trọng | Quan trọng hơn |

### AI Engineering so với Full-Stack Engineering

Việc nhấn mạnh hơn vào application development, đặc biệt là giao diện, đưa AI engineering lại gần full-stack development.[27] Tầm quan trọng ngày càng tăng của giao diện dẫn đến sự chuyển dịch trong thiết kế AI tooling nhằm thu hút nhiều frontend engineer hơn. Theo truyền thống, ML engineering xoay quanh Python. Trước foundation model, các ML framework phổ biến nhất chủ yếu hỗ trợ API Python. Ngày nay, Python vẫn phổ biến, nhưng hỗ trợ cho API JavaScript cũng ngày càng nhiều, với [LangChain.js](https://github.com/langchain-ai/langchainjs), [Transformers.js](https://github.com/huggingface/transformers.js), [thư viện Node của OpenAI](https://github.com/openai/openai-node) và [AI SDK của Vercel](https://github.com/vercel/ai).

Dù nhiều AI engineer đến từ nền tảng ML truyền thống, ngày càng nhiều người đến từ nền tảng web development hoặc full-stack. Một lợi thế của full-stack engineer so với ML engineer truyền thống là khả năng nhanh chóng biến ý tưởng thành demo, lấy phản hồi và lặp lại.

Với ML engineering truyền thống, bạn thường bắt đầu bằng thu thập dữ liệu và huấn luyện model. Xây sản phẩm là bước cuối. Tuy nhiên, khi AI model đã sẵn có như ngày nay, bạn có thể bắt đầu bằng việc xây sản phẩm trước, và chỉ đầu tư vào dữ liệu và model khi sản phẩm cho thấy triển vọng, như minh họa trong Hình 1-16.

![Hình 1-16. Workflow AI engineering mới tưởng thưởng những ai lặp nhanh. Hình vẽ lại từ bài The Rise of the AI Engineer (Shawn Wang, 2023).](images/01-introduction-to-building-ai-applications-with-foundation-models/fig-16.png)

*Hình 1-16. Workflow AI engineering mới tưởng thưởng những ai lặp nhanh. Hình vẽ lại từ bài “The Rise of the AI Engineer” ([Shawn Wang, 2023](https://oreil.ly/OOZK-)).*

Trong ML engineering truyền thống, phát triển model và phát triển sản phẩm thường là hai quy trình tách rời, và ở nhiều tổ chức ML engineer hiếm khi tham gia quyết định sản phẩm. Tuy nhiên, với foundation model, AI engineer có xu hướng tham gia xây sản phẩm nhiều hơn hẳn.

## Tóm tắt

Tôi viết chương này với hai mục đích. Một là giải thích sự xuất hiện của AI engineering như một ngành, nhờ sự sẵn có của foundation model. Hai là tổng quan quy trình cần để xây ứng dụng trên các model này. Tôi hy vọng chương đã đạt mục tiêu đó. Là chương tổng quan, nó chỉ lướt qua nhiều khái niệm. Các khái niệm này sẽ được khám phá thêm trong phần còn lại của sách.

Chương đã bàn về sự tiến hóa nhanh chóng của AI những năm gần đây. Chương điểm qua một số chuyển đổi đáng chú ý nhất, bắt đầu từ sự chuyển dịch từ language model sang large language model, nhờ một cách huấn luyện gọi là self-supervision. Sau đó chương lần theo cách language model tích hợp thêm các data modality khác để trở thành foundation model, và cách foundation model sinh ra AI engineering.

Sự tăng trưởng nhanh của AI engineering được thúc đẩy bởi nhiều ứng dụng mà các khả năng mới nổi của foundation model cho phép. Chương này bàn về một số pattern ứng dụng thành công nhất, cả cho người tiêu dùng lẫn doanh nghiệp. Dù số ứng dụng AI đã vào production nhiều đến khó tin, ta vẫn đang ở giai đoạn đầu của AI engineering, còn vô số đổi mới chờ được xây.

Trước khi xây một ứng dụng, một câu hỏi quan trọng nhưng thường bị bỏ qua là liệu bạn có nên xây nó hay không. Chương này đã bàn câu hỏi đó cùng những cân nhắc chính khi xây ứng dụng AI.

Dù AI engineering là thuật ngữ mới, nó tiến hóa từ ML engineering, ngành bao trùm việc xây ứng dụng với mọi loại model ML. Nhiều nguyên tắc của ML engineering vẫn áp dụng được cho AI engineering. Tuy nhiên, AI engineering cũng mang đến thách thức và giải pháp mới. Phần cuối chương bàn về AI engineering stack, gồm cả việc nó đã thay đổi thế nào so với ML engineering.

Một khía cạnh của AI engineering đặc biệt khó diễn đạt bằng chữ là lượng năng lượng, sáng tạo và tài năng engineering tập thể khổng lồ mà cộng đồng mang lại. Sự nhiệt huyết tập thể này thường có thể khiến bạn choáng ngợp, vì không thể cập nhật kịp các kỹ thuật, khám phá và kỳ tích engineering dường như diễn ra liên tục.

Một niềm an ủi là vì AI giỏi tổng hợp thông tin, nó có thể giúp ta gom và tóm tắt tất cả những cập nhật mới này. Nhưng công cụ chỉ giúp được đến một mức nhất định. Một lĩnh vực càng choáng ngợp, việc có một khung để giúp ta định hướng càng quan trọng. Cuốn sách này nhằm cung cấp một khung như vậy.

Phần còn lại của sách sẽ khám phá khung này từng bước, bắt đầu từ khối nền tảng của AI engineering: các foundation model làm nên vô số ứng dụng tuyệt vời.

**Chú thích**

[1] Trong cuốn sách này, tôi dùng *traditional ML* để chỉ toàn bộ ML trước foundation model.

[2] Với các ngôn ngữ không phải tiếng Anh, một ký tự Unicode đôi khi có thể được biểu diễn bằng nhiều token.

[3] Autoregressive language model đôi khi được gọi là [causal language model](https://oreil.ly/h0Y8x).

[4] Về kỹ thuật, một masked language model như BERT cũng có thể dùng để sinh văn bản nếu bạn thật sự cố gắng.

[5] Chi phí gán nhãn dữ liệu thực tế thay đổi theo nhiều yếu tố, gồm độ phức tạp của task, quy mô (tập dữ liệu lớn hơn thường có chi phí trên mỗi mẫu thấp hơn) và nhà cung cấp dịch vụ gán nhãn. Ví dụ, tính đến tháng 9/2024, [Amazon SageMaker Ground Truth](https://oreil.ly/EVXJl) tính 8 cent mỗi ảnh khi gán nhãn dưới 50.000 ảnh, nhưng chỉ 2 cent mỗi ảnh khi gán nhãn hơn 1 triệu ảnh.

[6] Điều này tương tự việc con người cần biết khi nào nên ngừng nói.

[7] Ở trường, tôi được dạy rằng parameter của model gồm cả model weight và model bias. Tuy nhiên, ngày nay ta thường dùng model weight để chỉ mọi parameter.

[8] Việc model lớn hơn cần nhiều dữ liệu huấn luyện hơn có vẻ phản trực giác. Nếu model mạnh hơn, chẳng phải nó nên cần ít ví dụ hơn để học sao? Tuy nhiên, ta không cố làm cho model lớn đạt hiệu năng của model nhỏ với cùng dữ liệu. Ta đang cố tối đa hóa hiệu năng model.

[9] Để so sánh, toàn bộ chi tiêu của Mỹ cho trường tiểu học và trung học công lập khoảng 900 tỷ USD, chỉ gấp chín lần đầu tư vào AI ở Mỹ.

[10] Thông tin thú vị: tính đến ngày 16/9/2024, website [*theresanaiforthat.com*](https://theresanaiforthat.com/) liệt kê 16.814 AI cho 14.688 task và 4.803 công việc.

[11] Khám phá các ứng dụng AI khác nhau có lẽ là một trong những điều tôi thích nhất khi viết cuốn sách này. Xem mọi người đang xây gì rất vui. Bạn có thể tìm [danh sách ứng dụng AI open source](https://huyenchip.com/llama-police) mà tôi theo dõi. Danh sách được cập nhật mỗi 12 giờ.

[12] Vì doanh nghiệp thường chi nhiều tiền cho quảng cáo và marketing, tự động hóa ở đó có thể tiết kiệm rất lớn. Trung bình, 11% ngân sách công ty chi cho marketing. Xem [“Marketing Budgets Vary by Industry”](https://oreil.ly/D0-yA) (Christine Moorman, *WSJ*, 2017).

[13] Tôi thấy AI rất hữu ích trong quá trình viết cuốn sách này, và tôi thấy được AI sẽ có thể tự động hóa nhiều phần của quá trình viết. Khi viết hư cấu, tôi thường nhờ AI brainstorm ý tưởng về điều nó nghĩ sẽ xảy ra tiếp theo hoặc một nhân vật có thể phản ứng thế nào trước một tình huống. Tôi vẫn đang đánh giá loại viết nào có thể tự động hóa và loại nào không.

[14] Giả thuyết của tôi là chúng ta sẽ trở nên ngờ vực nội dung trên internet đến mức chỉ đọc nội dung do những người hoặc thương hiệu mình tin tưởng tạo ra.

[15] Tôi ngạc nhiên vì Apple và Amazon mất quá lâu để đưa các tiến bộ generative AI vào Siri và Alexa. Một người bạn nghĩ đó là vì các công ty này có thể có ngưỡng chất lượng và tuân thủ cao hơn, và phát triển giao diện giọng nói mất nhiều thời gian hơn giao diện chat.

[16] Công bố lợi ích: tôi là cố vấn của Convai.

[17] Hiện tôi có hơn 40.000 ảnh và video trong Google Photos. Không có AI, gần như không thể tìm được những ảnh mình muốn, khi mình muốn.

[18] Cá nhân tôi cũng thấy AI giỏi giải thích dữ liệu và đồ thị. Khi gặp một đồ thị rối rắm quá nhiều thông tin, tôi nhờ ChatGPT phân tích cho mình.

[19] Tuy nhiên, các startup nhỏ hơn có thể phải ưu tiên tập trung vào sản phẩm và không đủ sức dành dù chỉ một người để “ngó nghiêng xung quanh”.

[20] Một câu đùa phổ biến thuở đầu generative AI là các AI startup chỉ là wrapper của OpenAI hoặc Claude.

[21] Trong quá trình viết cuốn sách này, tôi hầu như không thể trò chuyện với AI startup nào mà không nghe cụm “data flywheel”.

[22] Công bố lợi ích: tôi là nhà đầu tư của Photoroom.

[23] Như trưởng mảng AI tại một công ty Fortune 500 nói với tôi: đội của anh biết cách làm việc với 10 GPU, nhưng không biết cách làm việc với 1.000 GPU.

[24] Và họ được đề nghị [các gói đãi ngộ đáng kinh ngạc.](https://oreil.ly/AhANP)

[25] Nếu bạn thấy các thuật ngữ “pre-training” và “post-training” thiếu trí tưởng tượng, bạn không đơn độc. Cộng đồng nghiên cứu AI giỏi nhiều thứ, nhưng đặt tên không nằm trong số đó. Ta đã nói về việc “large language model” hầu như không phải thuật ngữ khoa học vì sự mơ hồ của từ “large”. Và tôi thật sự mong người ta ngừng xuất bản bài báo với tiêu đề “X is all you need”.

[26] Streamlit, Gradio và Plotly Dash là các công cụ phổ biến để xây AI web app.

[27] Anton Bacaj nói với tôi rằng “AI engineering chỉ là software engineering có thêm AI model ném vào stack”.
