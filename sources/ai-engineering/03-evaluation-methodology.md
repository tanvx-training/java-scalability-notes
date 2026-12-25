# Chương 3. Phương pháp Evaluation

AI càng được dùng nhiều thì càng nhiều nguy cơ xảy ra những thất bại thảm khốc. Chúng ta đã chứng kiến nhiều thất bại chỉ trong khoảng thời gian ngắn kể từ khi foundation model ra đời. Một người đàn ông đã tự tử sau khi được [một chatbot khuyến khích](https://oreil.ly/tMH21). Các luật sư đã nộp [bằng chứng giả do AI hallucinate](https://oreil.ly/-0Iq1). Air Canada bị buộc bồi thường khi AI chatbot của hãng [đưa thông tin sai cho một hành khách](https://oreil.ly/kKWnZ). Nếu không có cách kiểm soát chất lượng đầu ra của AI, với nhiều ứng dụng, rủi ro của AI có thể lớn hơn lợi ích.

Khi các đội đổ xô áp dụng AI, nhiều người nhanh chóng nhận ra rằng rào cản lớn nhất để đưa ứng dụng AI vào thực tế là evaluation (đánh giá). Với một số ứng dụng, việc tìm ra cách evaluation có thể chiếm phần lớn công sức phát triển.[1]

Vì evaluation quan trọng và phức tạp, cuốn sách này dành hai chương cho nó. Chương này trình bày các phương pháp evaluation khác nhau dùng để đánh giá các model open-ended, cách chúng hoạt động và hạn chế của chúng. Chương tiếp theo tập trung vào cách dùng các phương pháp này để chọn model cho ứng dụng và xây dựng evaluation pipeline để đánh giá ứng dụng của bạn.

Dù tôi bàn về evaluation trong các chương riêng, evaluation phải được xem xét trong bối cảnh toàn hệ thống, không phải tách rời. Evaluation nhằm giảm thiểu rủi ro và phát hiện cơ hội. Để giảm thiểu rủi ro, trước tiên bạn cần xác định những chỗ hệ thống dễ hỏng và thiết kế evaluation xoay quanh chúng. Thường thì việc này có thể đòi hỏi thiết kế lại hệ thống để tăng khả năng nhìn thấy các lỗi của nó. Nếu không hiểu rõ hệ thống hỏng ở đâu, không lượng metric hay công cụ evaluation nào có thể làm cho hệ thống vững chắc.

Trước khi đi vào các phương pháp evaluation, cần thừa nhận những thách thức của việc đánh giá foundation model. Vì evaluation khó,[2] nhiều người chấp nhận dựa vào *truyền miệng* (chẳng hạn ai đó nói model X tốt) hoặc nhìn lướt qua kết quả.[3] Điều này tạo thêm rủi ro và làm chậm quá trình cải tiến ứng dụng. Thay vào đó, chúng ta cần đầu tư vào evaluation có hệ thống để kết quả đáng tin cậy hơn.

Vì nhiều foundation model có thành phần language model, chương này sẽ tổng quan nhanh về các metric dùng để đánh giá language model, gồm cross entropy và perplexity. Các metric này thiết yếu để định hướng việc training và finetuning language model, và được dùng thường xuyên trong nhiều phương pháp evaluation.

Đánh giá foundation model đặc biệt khó vì chúng là open-ended, và tôi sẽ trình bày các best practice để xử lý điều đó. Dùng người đánh giá vẫn là lựa chọn cần thiết với nhiều ứng dụng. Tuy nhiên, do annotation của con người chậm và tốn kém, mục tiêu là tự động hóa quy trình này. Cuốn sách này tập trung vào evaluation tự động, gồm cả exact evaluation và subjective evaluation.

Ngôi sao đang lên của subjective evaluation là AI as a judge (AI làm giám khảo), tức cách dùng AI để đánh giá phản hồi của AI. Nó mang tính chủ quan vì điểm số phụ thuộc vào model và prompt mà AI judge sử dụng. Trong khi cách tiếp cận này đang được đón nhận nhanh chóng trong ngành, nó cũng vấp phải sự phản đối mạnh mẽ từ những người cho rằng AI chưa đủ đáng tin cho task quan trọng này. Tôi đặc biệt hào hứng được đi sâu vào cuộc thảo luận này, và hy vọng bạn cũng vậy.

## Những thách thức khi đánh giá Foundation Models

Đánh giá các model ML xưa nay vẫn khó. Khi foundation model ra đời, evaluation càng khó hơn. Có nhiều lý do khiến việc đánh giá foundation model khó hơn đánh giá các model ML truyền thống.

Thứ nhất, AI model càng thông minh thì càng khó đánh giá. Đa số người có thể biết lời giải toán của một học sinh lớp một là sai. Ít người làm được điều tương tự với một lời giải toán trình độ tiến sĩ.[4] Dễ nhận ra một bản tóm tắt sách dở nếu nó vô nghĩa, nhưng khó hơn nhiều nếu bản tóm tắt mạch lạc. Để kiểm chứng chất lượng bản tóm tắt, có thể bạn phải đọc cuốn sách trước. Từ đó ta có một hệ quả: evaluation có thể tốn thời gian hơn rất nhiều với các task tinh vi. Bạn không còn có thể đánh giá một phản hồi dựa trên việc nó nghe có ổn không. Bạn còn phải fact-check, suy luận, thậm chí vận dụng chuyên môn của lĩnh vực.

Thứ hai, bản chất open-ended của foundation model làm suy yếu cách tiếp cận truyền thống là đánh giá model dựa trên ground truth. Với ML truyền thống, hầu hết task là close-ended. Ví dụ, một classification model chỉ có thể cho ra một trong các hạng mục đã định. Để đánh giá classification model, bạn có thể so đầu ra của nó với đầu ra mong đợi. Nếu đầu ra mong đợi là hạng mục X mà model cho ra hạng mục Y thì model sai. Tuy nhiên, với một task open-ended, với một đầu vào cho trước, có rất nhiều phản hồi đúng khả dĩ. Không thể biên soạn một danh sách đầy đủ các đầu ra đúng để đối chiếu.

Thứ ba, hầu hết foundation model bị coi như hộp đen, hoặc vì nhà cung cấp model chọn không công bố chi tiết, hoặc vì nhà phát triển ứng dụng thiếu chuyên môn để hiểu chúng. Những chi tiết như kiến trúc model, training data và quá trình training có thể cho biết rất nhiều về điểm mạnh và điểm yếu của model. Không có các chi tiết đó, bạn chỉ có thể đánh giá model bằng cách quan sát đầu ra.

Đồng thời, các evaluation benchmark công khai đã tỏ ra không đủ để đánh giá foundation model. Lý tưởng thì evaluation benchmark phải bao quát toàn bộ khả năng của model. Khi AI tiến bộ, benchmark cần phát triển để theo kịp. Một benchmark trở nên bão hòa (saturated) với một model khi model đạt điểm tuyệt đối. Với foundation model, benchmark đang bão hòa rất nhanh. Benchmark [GLUE](https://arxiv.org/abs/1804.07461) (General Language Understanding Evaluation) ra mắt năm 2018 và bão hòa chỉ sau một năm, buộc phải giới thiệu [SuperGLUE](https://arxiv.org/abs/1905.00537) vào năm 2019. Tương tự, [NaturalInstructions](https://arxiv.org/abs/2104.08773) (2021) đã được thay bằng [Super-NaturalInstructions](https://arxiv.org/abs/2204.07705) (2022). [MMLU](https://arxiv.org/abs/2009.03300) (2020), một benchmark mạnh mà nhiều foundation model đời đầu dựa vào, phần lớn đã được thay bằng [MMLU-Pro](https://arxiv.org/abs/2406.01574) (2024).

Cuối cùng nhưng không kém phần quan trọng, phạm vi của evaluation đã mở rộng với các model đa dụng. Với các model chuyên cho một task, evaluation là đo hiệu năng của model trên task nó được train. Nhưng với model đa dụng, evaluation không chỉ là đánh giá hiệu năng của model trên các task đã biết mà còn là khám phá những task mới model làm được, trong đó có thể có những task vượt quá khả năng con người. Evaluation gánh thêm trách nhiệm khám phá tiềm năng và giới hạn của AI.

Tin tốt là những thách thức mới của evaluation đã thúc đẩy nhiều phương pháp và benchmark mới. Hình 3-1 cho thấy số bài báo công bố về LLM evaluation tăng theo cấp số nhân hằng tháng trong nửa đầu năm 2023, từ 2 bài một tháng lên gần 35 bài một tháng.

![Hình 3-1. Xu hướng số bài báo về LLM evaluation theo thời gian.](images/03-evaluation-methodology/fig-01.png)

*Hình 3-1. Xu hướng số bài báo về LLM evaluation theo thời gian. Hình từ [Chang et al. (2023).](https://arxiv.org/abs/2307.03109)*

Trong phân tích của riêng tôi về [1.000 repository liên quan đến AI hàng đầu trên GitHub](https://huyenchip.com/llama-police), xếp theo số sao, tôi tìm thấy hơn 50 repository dành riêng cho evaluation (tính đến tháng 5/2024).[5] Khi vẽ số repository về evaluation theo ngày tạo, đường tăng trưởng trông theo cấp số nhân, như minh họa trong Hình 3-2.

Tin xấu là dù mối quan tâm đến evaluation tăng lên, nó vẫn tụt hậu so với mức quan tâm dành cho phần còn lại của AI engineering pipeline. [Balduzzi et al. từ DeepMind](https://arxiv.org/abs/1806.02643) nhận xét trong bài báo của họ rằng “việc phát triển evaluation ít được quan tâm một cách có hệ thống so với việc phát triển thuật toán.” Theo bài báo, kết quả thí nghiệm hầu như chỉ được dùng để cải tiến thuật toán và hiếm khi được dùng để cải tiến evaluation. Nhận thấy sự thiếu đầu tư cho evaluation, [Anthropic](https://oreil.ly/gPbjS) đã kêu gọi các nhà hoạch định chính sách tăng ngân sách và tài trợ của chính phủ cho cả việc phát triển phương pháp evaluation mới lẫn phân tích độ vững chắc của các evaluation hiện có.

![Hình 3-2. Số repository evaluation mã nguồn mở trong 1.000 repository AI phổ biến nhất trên GitHub.](images/03-evaluation-methodology/fig-02.png)

*Hình 3-2. Số repository evaluation mã nguồn mở trong 1.000 repository AI phổ biến nhất trên GitHub.*

Để minh họa thêm việc đầu tư cho evaluation tụt hậu so với các mảng khác của AI, số công cụ cho evaluation rất nhỏ so với số công cụ cho modeling, training và AI orchestration, như minh họa trong Hình 3-3.

Đầu tư không đủ dẫn đến hạ tầng không đủ, khiến người ta khó thực hiện evaluation có hệ thống. Khi được hỏi họ đang đánh giá ứng dụng AI của mình thế nào, nhiều người nói với tôi rằng họ chỉ nhìn lướt qua kết quả. Nhiều người có một bộ nhỏ prompt quen thuộc dùng để đánh giá model. Quá trình tuyển chọn các prompt này mang tính tùy hứng, thường dựa trên kinh nghiệm cá nhân của người chọn thay vì dựa trên nhu cầu của ứng dụng. Bạn có thể xoay xở với cách làm tùy hứng này khi mới khởi động dự án, nhưng nó sẽ không đủ để cải tiến ứng dụng. Cuốn sách này tập trung vào cách tiếp cận evaluation có hệ thống.

![Hình 3-3. Evaluation tụt hậu so với các mảng khác của AI engineering về công cụ mã nguồn mở.](images/03-evaluation-methodology/fig-03.png)

*Hình 3-3. Theo dữ liệu từ danh sách 1.000 repository AI phổ biến nhất trên GitHub của tôi, evaluation tụt hậu so với các khía cạnh khác của AI engineering về công cụ mã nguồn mở.*

## Hiểu các Language Modeling Metrics

Foundation model phát triển từ language model. Nhiều foundation model vẫn có language model là thành phần chính. Với các model này, hiệu năng của thành phần language model thường tương quan tốt với hiệu năng của foundation model trên các ứng dụng downstream ([Liu et al., 2023](https://oreil.ly/vX-My)). Vì vậy, hiểu sơ bộ về các language modeling metric có thể khá hữu ích để hiểu hiệu năng downstream.[6]

Như đã bàn ở Chương 1, language modeling đã có từ hàng chục năm nay, được Claude Shannon phổ biến trong bài báo năm 1951 “Prediction and Entropy of Printed English”. Các metric dùng để định hướng việc phát triển language model từ đó đến nay không thay đổi nhiều. Hầu hết autoregressive language model được train bằng cross entropy hoặc họ hàng của nó là perplexity. Khi đọc bài báo và model report, bạn cũng có thể gặp bits-per-character (BPC) và bits-per-byte (BPB); cả hai đều là biến thể của cross entropy.

Cả bốn metric (cross entropy, perplexity, BPC và BPB) liên hệ chặt chẽ với nhau. Nếu biết giá trị của một metric, bạn có thể tính ba metric còn lại, khi có đủ thông tin cần thiết. Dù tôi gọi chúng là language modeling metric, chúng có thể dùng cho bất kỳ model nào sinh ra chuỗi token, kể cả token không phải văn bản.

Nhớ lại rằng language model mã hóa thông tin thống kê (một token có khả năng xuất hiện đến mức nào trong một context cho trước) về ngôn ngữ. Về mặt thống kê, với context “I like drinking __”, từ tiếp theo có nhiều khả năng là “tea” hơn là “charcoal”. Model nắm bắt được càng nhiều thông tin thống kê thì càng dự đoán token tiếp theo tốt hơn.

Theo cách nói của ML, language model học phân phối của training data. Model học càng tốt thì càng dự đoán tốt điều gì xuất hiện tiếp theo trong training data, và training cross entropy của nó càng thấp. Như với mọi model ML, bạn quan tâm đến hiệu năng của nó không chỉ trên training data mà còn trên production data. Nhìn chung, dữ liệu của bạn càng gần với training data của model thì model càng hoạt động tốt trên dữ liệu của bạn.

So với phần còn lại của cuốn sách, mục này nặng về toán. Nếu thấy khó hiểu, bạn cứ thoải mái bỏ qua phần toán và tập trung vào phần bàn về cách diễn giải các metric này. Ngay cả khi không training hay finetuning language model, hiểu các metric này cũng giúp bạn đánh giá nên dùng model nào cho ứng dụng. Các metric này đôi khi còn được dùng cho một số kỹ thuật evaluation và data deduplication, như được bàn xuyên suốt cuốn sách.

### Entropy

*Entropy* đo lượng thông tin trung bình mà một token mang. Entropy càng cao thì mỗi token mang càng nhiều thông tin và càng cần nhiều bit để biểu diễn một token.[7]

Hãy dùng một ví dụ đơn giản để minh họa. Hình dung bạn muốn tạo một ngôn ngữ để mô tả vị trí trong một hình vuông, như trong Hình 3-4. Nếu ngôn ngữ của bạn chỉ có hai token, minh họa là (a) trong Hình 3-4, mỗi token có thể cho biết vị trí ở phía trên hay phía dưới. Vì chỉ có hai token, một bit là đủ để biểu diễn chúng. Do đó entropy của ngôn ngữ này là 1.

![Hình 3-4. Hai ngôn ngữ mô tả vị trí trong một hình vuông.](images/03-evaluation-methodology/fig-04.png)

*Hình 3-4. Hai ngôn ngữ mô tả vị trí trong một hình vuông. So với ngôn ngữ bên trái (a), các token bên phải (b) mang nhiều thông tin hơn, nhưng cần nhiều bit hơn để biểu diễn.*

Nếu ngôn ngữ của bạn có bốn token, minh họa là (b) trong Hình 3-4, mỗi token có thể cho bạn một vị trí cụ thể hơn: trên-trái, trên-phải, dưới-trái hoặc dưới-phải. Tuy nhiên, vì giờ có bốn token, bạn cần hai bit để biểu diễn chúng. Entropy của ngôn ngữ này là 2. Ngôn ngữ này có entropy cao hơn, vì mỗi token mang nhiều thông tin hơn, nhưng mỗi token cần nhiều bit hơn để biểu diễn.

Về trực giác, entropy đo mức độ khó dự đoán điều xuất hiện tiếp theo trong một ngôn ngữ. Entropy của một ngôn ngữ càng thấp (một token của ngôn ngữ mang càng ít thông tin) thì ngôn ngữ đó càng dễ đoán. Trong ví dụ trên, ngôn ngữ chỉ có hai token dễ đoán hơn ngôn ngữ có bốn token (bạn chỉ phải đoán giữa hai token khả dĩ so với bốn). Điều này giống như việc nếu bạn đoán được chính xác tôi sẽ nói gì tiếp theo thì lời tôi nói không mang thông tin mới nào.

### Cross Entropy

Khi train một language model trên một dataset, mục tiêu của bạn là khiến model học được phân phối của training data này. Nói cách khác, mục tiêu là khiến model dự đoán được điều xuất hiện tiếp theo trong training data. Cross entropy của language model trên một dataset đo mức độ khó khăn khi language model dự đoán điều xuất hiện tiếp theo trong dataset đó.

Cross entropy của model trên training data phụ thuộc vào hai tính chất:

1. Khả năng dự đoán được của training data, đo bằng entropy của training data
2. Phân phối mà language model nắm bắt được lệch khỏi phân phối thật của training data đến mức nào

Entropy và cross entropy dùng chung ký hiệu toán học *H*. Gọi *P* là phân phối thật của training data, và *Q* là phân phối mà language model học được. Theo đó:

- Entropy của training data là *H*(*P*).
- Độ lệch của *Q* so với *P* có thể đo bằng Kullback–Leibler (KL) divergence, được biểu diễn toán học là D_KL(P‖Q).
- Do đó cross entropy của model đối với training data là: H(P, Q) = H(P) + D_KL(P‖Q).

Cross entropy không đối xứng. Cross entropy của *Q* đối với *P*, *H*(*P*, *Q*), khác với cross entropy của *P* đối với *Q*, *H*(*Q*, *P*).

Language model được train để cực tiểu hóa cross entropy của nó đối với training data. Nếu language model học hoàn hảo từ training data, cross entropy của model sẽ bằng đúng entropy của training data. Khi đó KL divergence của Q so với P bằng 0. Bạn có thể xem cross entropy của model là giá trị xấp xỉ của model cho entropy của training data.

### Bits-per-Character và Bits-per-Byte

Đơn vị của entropy và cross entropy là bit. Nếu cross entropy của một language model là 6 bit thì language model này cần 6 bit để biểu diễn mỗi token.

Vì các model khác nhau có phương pháp tokenization khác nhau (chẳng hạn model này dùng từ làm token còn model khác dùng ký tự), số bit trên mỗi token không so sánh được giữa các model. Một số người dùng số *bits-per-character* (BPC) thay thế. Nếu số bit trên mỗi token là 6 và trung bình mỗi token gồm 2 ký tự thì BPC là 6/2 = 3.

Một rắc rối của BPC nảy sinh từ các bộ mã hóa ký tự khác nhau. Ví dụ, với ASCII, mỗi ký tự được mã hóa bằng 7 bit, còn với UTF-8, một ký tự có thể được mã hóa bằng từ 8 đến 32 bit. Một metric chuẩn hóa hơn là *bits-per-byte* (BPB), tức số bit mà language model cần để biểu diễn một byte của training data gốc. Nếu BPC là 3 và mỗi ký tự dài 7 bit, tức ⅞ byte, thì BPB là 3 / (⅞) = 3,43.

Cross entropy cho ta biết language model nén văn bản hiệu quả đến mức nào. Nếu BPB của language model là 3,43, nghĩa là nó có thể biểu diễn mỗi byte gốc (8 bit) bằng 3,43 bit, thì language model này có thể nén văn bản training gốc xuống dưới một nửa kích thước ban đầu.

### Perplexity

*Perplexity* là lũy thừa của entropy và cross entropy. Perplexity thường được viết tắt là PPL. Với một dataset có phân phối thật *P*, perplexity của nó được định nghĩa là:

PPL(P) = 2^H(P)

Perplexity của một language model (với phân phối học được *Q*) trên dataset này được định nghĩa là:

PPL(P, Q) = 2^H(P,Q)

Nếu cross entropy đo mức độ khó khăn để model dự đoán token tiếp theo thì perplexity đo độ bất định của model khi dự đoán token tiếp theo. Độ bất định càng cao nghĩa là càng có nhiều lựa chọn khả dĩ cho token tiếp theo.

Xét một language model được train để mã hóa hoàn hảo 4 token vị trí như trong Hình 3-4 (b). Cross entropy của language model này là 2 bit. Nếu language model này cố dự đoán một vị trí trong hình vuông, nó phải chọn giữa 2² = 4 lựa chọn khả dĩ. Vậy language model này có perplexity bằng 4.

Từ đầu đến giờ tôi dùng *bit* làm đơn vị cho entropy và cross entropy. Mỗi bit biểu diễn được 2 giá trị khác nhau, vì thế cơ số trong công thức perplexity ở trên là 2.

Các framework ML phổ biến, gồm TensorFlow và PyTorch, dùng *nat* (natural log) làm đơn vị cho entropy và cross entropy. Nat dùng [cơ số](https://en.wikipedia.org/wiki/E_(mathematical_constant)) [*e*](https://en.wikipedia.org/wiki/E_(mathematical_constant)), cơ số của logarit tự nhiên.[8] Nếu bạn dùng đơn vị *nat*, perplexity là lũy thừa của *e*:

PPL(P, Q) = e^H(P,Q)

Do sự lẫn lộn giữa *bit* và *nat*, nhiều người báo cáo perplexity thay vì cross entropy khi công bố hiệu năng của language model.

### Diễn giải Perplexity và các trường hợp sử dụng

Như đã bàn, cross entropy, perplexity, BPC và BPB là các biến thể của phép đo độ chính xác dự đoán của language model. Model dự đoán một văn bản càng chính xác thì các metric này càng thấp. Trong cuốn sách này, tôi dùng perplexity làm language modeling metric mặc định. Hãy nhớ rằng model càng bất định khi dự đoán điều xuất hiện tiếp theo trong một dataset cho trước thì perplexity càng cao.

Giá trị perplexity nào được coi là tốt phụ thuộc vào chính dữ liệu và cách tính perplexity cụ thể, chẳng hạn model được xem bao nhiêu token trước đó. Sau đây là một số quy tắc chung:

- **Dữ liệu càng có cấu trúc thì perplexity kỳ vọng càng thấp**: Dữ liệu có cấu trúc hơn thì dễ đoán hơn. Ví dụ, mã HTML dễ đoán hơn văn bản thường ngày. Nếu thấy một thẻ mở HTML như `<head>`, bạn có thể đoán rằng gần đó sẽ có thẻ đóng `</head>`. Vì vậy, perplexity kỳ vọng của model trên mã HTML sẽ thấp hơn perplexity kỳ vọng của model trên văn bản thường ngày.
- **Vocabulary càng lớn thì perplexity càng cao**: Về trực giác, càng nhiều token khả dĩ thì model càng khó dự đoán token tiếp theo. Ví dụ, perplexity của một model trên một cuốn sách thiếu nhi có lẽ sẽ thấp hơn perplexity của chính model đó trên *War and Peace*. Với cùng một dataset, chẳng hạn tiếng Anh, perplexity theo ký tự (dự đoán ký tự tiếp theo) sẽ thấp hơn perplexity theo từ (dự đoán từ tiếp theo), vì số ký tự khả dĩ nhỏ hơn số từ khả dĩ.
- **Context length càng dài thì perplexity càng thấp**: Model có càng nhiều context thì càng ít bất định khi dự đoán token tiếp theo. Năm 1951, Claude Shannon đánh giá cross entropy của model của mình bằng cách dùng nó dự đoán token tiếp theo dựa trên tối đa 10 token trước đó. Tính đến thời điểm viết sách, perplexity của một model thường có thể được tính dựa trên từ 500 đến 10.000 token trước đó, thậm chí nhiều hơn, với giới hạn trên là context length tối đa của model.

Để tham khảo, không hiếm khi thấy giá trị perplexity thấp đến 3 hoặc thấp hơn nữa. Nếu mọi token trong một ngôn ngữ giả định có xác suất xảy ra như nhau, perplexity bằng 3 nghĩa là model có 1 trên 3 cơ hội đoán đúng token tiếp theo. Xét việc vocabulary của model cỡ hàng chục nghìn đến hàng trăm nghìn, tỉ lệ này thật khó tin.

Ngoài việc định hướng training language model, perplexity còn hữu ích ở nhiều phần của một AI engineering workflow. Thứ nhất, perplexity là một chỉ số thay thế (proxy) tốt cho khả năng của model. Nếu model dự đoán token tiếp theo kém thì hiệu năng của nó trên các task downstream nhiều khả năng cũng kém. Báo cáo GPT-2 của OpenAI cho thấy các model lớn hơn, cũng là các model mạnh hơn, luôn cho perplexity thấp hơn trên nhiều dataset, như trong Bảng 3-1. Đáng tiếc là theo xu hướng các công ty ngày càng kín tiếng về model của mình, nhiều công ty đã ngừng báo cáo perplexity của model.

**Bảng 3-1. Các model GPT-2 lớn hơn luôn cho perplexity thấp hơn trên các dataset khác nhau. Nguồn: [OpenAI, 2018.](https://oreil.ly/Loidb)**

|  | **LAMBADA (PPL)** | **LAMBADA (ACC)** | **CBT-CN (ACC)** | **CBT-NE (ACC)** | **WikiText2 (PPL)** | **PTB (PPL)** | **enwiki8 (BPB)** | **text8 (BPC)** |
|---|---|---|---|---|---|---|---|---|
| SOTA | 99.8 | 59.23 | 85.7 | 82.3 | 39.14 | 46.54 | 0.99 | 1.08 |
| 117M | 35.13 | 45.99 | 87.65 | 83.4 | 29.41 | 65.85 | 1.16 | 1.17 |
| 345M | 15.60 | 55.48 | 92.35 | 87.1 | 22.76 | 47.33 | 1.01 | 1.06 |
| 762M | 10.87 | 60.12 | 93.45 | 88.0 | 19.93 | 40.31 | 0.97 | 1.02 |
| 1542M | 8.63 | 63.24 | 93.30 | 89.05 | 18.34 | 35.76 | 0.93 | 0.98 |

> **Cảnh báo**
>
> Perplexity có thể không phải là chỉ số thay thế tốt để đánh giá các model đã được post-train bằng các kỹ thuật như SFT và RLHF.[9] Post-training là dạy model cách hoàn thành task. Khi model hoàn thành task tốt hơn, nó có thể dự đoán token tiếp theo kém hơn. Perplexity của language model thường tăng sau post-training. Một số người nói post-training làm *sụp đổ* (collapse) entropy. Tương tự, quantization, một kỹ thuật giảm độ chính xác số học của model và theo đó giảm dung lượng bộ nhớ, cũng có thể thay đổi perplexity của model theo những cách không lường trước.[10]

Nhớ lại rằng perplexity của model đối với một văn bản đo mức độ khó khăn để model đó dự đoán văn bản. Với một model cho trước, perplexity thấp nhất ở những văn bản mà model đã thấy và ghi nhớ trong quá trình training. Vì vậy, có thể dùng perplexity để phát hiện một văn bản có nằm trong training data của model hay không. Điều này hữu ích để phát hiện data contamination: nếu perplexity của model trên dữ liệu của một benchmark thấp, nhiều khả năng benchmark đó đã nằm trong training data của model, khiến hiệu năng của model trên benchmark này kém đáng tin hơn. Nó cũng có thể dùng để deduplication training data: chẳng hạn, chỉ thêm dữ liệu mới vào training dataset hiện có nếu perplexity của dữ liệu mới cao.

Perplexity cao nhất với những văn bản khó đoán, như văn bản diễn đạt ý tưởng lạ (ví dụ “con chó của tôi dạy vật lý lượng tử lúc rảnh”) hoặc vô nghĩa (ví dụ “nhà mèo đi mắt”). Vì vậy, có thể dùng perplexity để phát hiện văn bản bất thường.

Perplexity và các metric liên quan giúp ta hiểu hiệu năng của language model nền tảng, vốn là chỉ số thay thế để hiểu hiệu năng của model trên các task downstream. Phần còn lại của chương bàn về cách đo trực tiếp hiệu năng của model trên các task downstream.

> **Cách dùng language model để tính perplexity của một văn bản**
>
> Perplexity của model đối với một văn bản đo mức độ khó khăn để model dự đoán văn bản đó. Cho một language model *X* và một chuỗi token [x₁, x₂, …, xₙ], perplexity của *X* cho chuỗi này là:
>
> P(x₁, x₂, …, xₙ)^(−1/n) = (1 / P(x₁, x₂, …, xₙ))^(1/n) = (∏ᵢ₌₁ⁿ 1 / P(xᵢ | x₁, …, xᵢ₋₁))^(1/n)
>
> trong đó P(xᵢ | x₁, …, xᵢ₋₁) là xác suất mà *X* gán cho token xᵢ khi biết các token trước đó x₁, …, xᵢ₋₁.
>
> Để tính perplexity, bạn cần truy cập được các xác suất (hay logprob) mà language model gán cho mỗi token tiếp theo. Đáng tiếc là không phải model thương mại nào cũng công khai logprob, như đã bàn ở Chương 2.

## Exact Evaluation

Khi đánh giá hiệu năng của model, cần phân biệt giữa exact evaluation và subjective evaluation. Exact evaluation đưa ra phán định không mơ hồ. Ví dụ, nếu đáp án của một câu trắc nghiệm là A mà bạn chọn B thì câu trả lời của bạn sai. Không có gì mơ hồ ở đó. Ngược lại, chấm bài luận mang tính chủ quan. Điểm của bài luận phụ thuộc vào người chấm. Cùng một người, nếu được hỏi hai lần cách nhau một thời gian, có thể cho cùng bài luận hai điểm khác nhau. Việc chấm luận có thể trở nên chính xác hơn với hướng dẫn chấm rõ ràng. Như bạn sẽ thấy ở phần sau, AI as a judge là chủ quan. Kết quả evaluation có thể thay đổi tùy theo judge model và prompt.

Tôi sẽ trình bày hai cách tiếp cận evaluation cho ra điểm số chính xác: functional correctness và đo độ tương đồng so với reference data. Lưu ý rằng phần này tập trung vào việc đánh giá các phản hồi open-ended (sinh văn bản tự do) thay vì phản hồi close-ended (như classification). Đó không phải vì foundation model không được dùng cho task close-ended. Thực tế, nhiều hệ thống foundation model có ít nhất một thành phần classification, thường dùng cho intent classification hoặc chấm điểm. Phần này tập trung vào evaluation open-ended vì evaluation close-ended đã được hiểu rõ.

### Functional Correctness

Đánh giá functional correctness nghĩa là đánh giá một hệ thống dựa trên việc nó có thực hiện đúng chức năng mong muốn hay không. Ví dụ, nếu bạn yêu cầu model tạo một website, website được sinh ra có đáp ứng yêu cầu của bạn không? Nếu bạn yêu cầu model đặt chỗ ở một nhà hàng nào đó, model có làm được không?

Functional correctness là metric tối thượng để đánh giá hiệu năng của bất kỳ ứng dụng nào, vì nó đo việc ứng dụng của bạn có làm đúng điều nó được định ra để làm hay không. Tuy nhiên, functional correctness không phải lúc nào cũng dễ đo, và phép đo nó không dễ tự động hóa.

Code generation là ví dụ về một task mà việc đo functional correctness có thể tự động hóa. Functional correctness trong lập trình đôi khi là *execution accuracy*. Giả sử bạn yêu cầu model viết một hàm Python, `gcd(num1, num2)`, để tìm ước chung lớn nhất (gcd) của hai số num1 và num2. Code được sinh ra có thể được đưa vào trình thông dịch Python để kiểm tra code có hợp lệ không và nếu có thì nó có cho ra kết quả đúng với một cặp `(num1, num2)` cho trước không. Ví dụ, với cặp `(num1=15, num2=20)`, nếu hàm `gcd(15, 20)` không trả về 5, đáp án đúng, thì bạn biết hàm đó sai.

Từ rất lâu trước khi AI được dùng để viết code, việc tự động kiểm chứng functional correctness của code đã là thông lệ trong software engineering. Code thường được kiểm chứng bằng [unit test](https://en.wikipedia.org/wiki/Unit_testing), trong đó code được thực thi trong các kịch bản khác nhau để bảo đảm nó cho ra đầu ra mong đợi. Đánh giá functional correctness là cách các nền tảng lập trình như LeetCode và HackerRank kiểm chứng bài giải được nộp.

Các benchmark phổ biến để đánh giá khả năng sinh code của AI, như [HumanEval của OpenAI](https://oreil.ly/CjYs9) và [MBPP của Google](https://github.com/google-research/google-research/tree/master/mbpp) (Mostly Basic Python Problems Dataset), dùng functional correctness làm metric. Các benchmark cho text-to-SQL (sinh truy vấn SQL từ ngôn ngữ tự nhiên) như Spider ([Yu et al., 2018](https://oreil.ly/ijU20)), BIRD-SQL (Big Bench for Large-scale Database Grounded Text-to-SQL Evaluation) ([Li et al., 2023](https://oreil.ly/rrSS9)) và WikiSQL ([Zhong, et al., 2017](https://arxiv.org/abs/1709.00103)) cũng dựa trên functional correctness.

Một bài toán benchmark đi kèm một bộ test case. Mỗi test case gồm một kịch bản mà code phải chạy và đầu ra mong đợi cho kịch bản đó. Sau đây là ví dụ về một bài toán và các test case của nó trong HumanEval:

```python
Problem
from typing import List

def has_close_elements(numbers: List[float], threshold: float) -> bool:
      """ Check if in given list of numbers, are any two numbers closer to each
      other than given threshold.
      >>> has_close_elements([1.0, 2.0, 3.0], 0.5) False
      >>> has_close_elements([1.0, 2.8, 3.0, 4.0, 5.0, 2.0], 0.3) True
      """

Test cases (each assert statement represents a test case)

def check(candidate):
      assert candidate([1.0, 2.0, 3.9, 4.0, 5.0, 2.2], 0.3) == True
      assert candidate([1.0, 2.0, 3.9, 4.0, 5.0, 2.2], 0.05) == False
      assert candidate([1.0, 2.0, 5.9, 4.0, 5.0], 0.95) == True
      assert candidate([1.0, 2.0, 5.9, 4.0, 5.0], 0.8) == False
      assert candidate([1.0, 2.0, 3.0, 4.0, 5.0, 2.0], 0.1) == True
      assert candidate([1.1, 2.2, 3.1, 4.1, 5.1], 1.0) == True
      assert candidate([1.1, 2.2, 3.1, 4.1, 5.1], 0.5) == False
```

Khi đánh giá một model, với mỗi bài toán, một số mẫu code, ký hiệu là *k*, được sinh ra. Model giải được bài toán nếu bất kỳ mẫu nào trong *k* mẫu code nó sinh ra vượt qua toàn bộ test case của bài. Điểm cuối cùng, gọi là *pass@k*, là tỉ lệ bài giải được trên tổng số bài. Nếu có 10 bài và model giải được 5 bài với *k* = 3 thì điểm pass@3 của model đó là 50%. Model sinh càng nhiều mẫu code thì càng có nhiều cơ hội giải được mỗi bài, do đó điểm cuối càng cao. Nghĩa là về kỳ vọng, điểm pass@1 sẽ thấp hơn pass@3, và pass@3 lại thấp hơn pass@10.

Một loại task khác có thể tự động đánh giá functional correctness là game bot. Nếu bạn tạo một bot chơi *Tetris*, bạn có thể biết bot giỏi đến đâu qua điểm số nó đạt được. Các task có mục tiêu đo được thường có thể đánh giá bằng functional correctness. Ví dụ, nếu bạn yêu cầu AI lập lịch cho các workload để tối ưu mức tiêu thụ năng lượng, hiệu năng của AI có thể đo bằng lượng năng lượng nó tiết kiệm được.[11]

### Đo độ tương đồng so với Reference Data

Nếu task bạn quan tâm không thể tự động đánh giá bằng functional correctness, một cách phổ biến là đánh giá đầu ra của AI so với reference data (dữ liệu tham chiếu). Ví dụ, nếu bạn yêu cầu model dịch một câu từ tiếng Pháp sang tiếng Anh, bạn có thể đánh giá bản dịch tiếng Anh được sinh ra so với bản dịch tiếng Anh đúng.

Mỗi ví dụ trong reference data có định dạng (input, reference responses). Một đầu vào có thể có nhiều reference response, chẳng hạn nhiều bản dịch tiếng Anh khả dĩ của một câu tiếng Pháp. Reference response còn được gọi là *ground truth* hay *canonical response*. Các metric cần reference là *reference-based*, còn các metric không cần là *reference-free*.

Vì cách evaluation này cần reference data, nút cổ chai của nó là lượng và tốc độ tạo reference data. Reference data thường do con người tạo ra và ngày càng nhiều do AI tạo. Dùng dữ liệu do người tạo làm reference nghĩa là ta coi hiệu năng của con người là chuẩn vàng, và hiệu năng của AI được đo so với con người. Dữ liệu do người tạo có thể tốn kém và mất thời gian, khiến nhiều người chuyển sang dùng AI để tạo reference data. Dữ liệu do AI tạo vẫn có thể cần người review, nhưng công sức review ít hơn nhiều so với công sức tạo reference data từ đầu.

Các phản hồi được sinh ra càng giống reference response thì được coi là càng tốt. Có bốn cách đo độ tương đồng giữa hai văn bản open-ended:

1. Nhờ một evaluator phán định hai văn bản có giống nhau không
2. Exact match: phản hồi được sinh ra có khớp chính xác với một trong các reference response không
3. Lexical similarity: phản hồi được sinh ra trông giống các reference response đến đâu
4. Semantic similarity: phản hồi được sinh ra gần với các reference response đến đâu về ý nghĩa (ngữ nghĩa)

Hai phản hồi có thể được so sánh bởi người đánh giá hoặc AI evaluator. AI evaluator ngày càng phổ biến và sẽ là trọng tâm của phần sau.

Phần này tập trung vào các metric do con người thiết kế: exact match, lexical similarity và semantic similarity. Điểm theo exact match là nhị phân (khớp hoặc không), còn hai loại điểm kia nằm trên thang trượt (chẳng hạn từ 0 đến 1 hoặc từ –1 đến 1). Dù cách AI as a judge dễ dùng và linh hoạt, các phép đo tương đồng do con người thiết kế vẫn được dùng rộng rãi trong ngành vì tính chính xác của chúng.

> **Lưu ý**
>
> Phần này bàn về cách dùng các phép đo tương đồng để đánh giá chất lượng đầu ra được sinh. Tuy nhiên, bạn cũng có thể dùng phép đo tương đồng cho nhiều trường hợp sử dụng khác, bao gồm nhưng không giới hạn ở:
>
> - **Retrieval và tìm kiếm**: tìm các mục tương tự một truy vấn
> - **Ranking**: xếp hạng các mục theo mức độ tương tự với một truy vấn
> - **Clustering**: gom cụm các mục theo mức độ tương tự lẫn nhau
> - **Anomaly detection**: phát hiện các mục ít giống phần còn lại nhất
> - **Data deduplication**: loại bỏ các mục quá giống những mục khác
>
> Các kỹ thuật bàn trong phần này sẽ còn xuất hiện lại xuyên suốt cuốn sách.

#### Exact match

Được coi là exact match nếu phản hồi được sinh ra khớp chính xác với một trong các reference response. Exact match phù hợp với các task cần phản hồi ngắn, chính xác như bài toán đơn giản, câu hỏi kiến thức phổ thông và câu hỏi đố vui. Sau đây là ví dụ về các đầu vào có phản hồi ngắn, chính xác:

- “2 + 3 bằng mấy?”
- “Người phụ nữ đầu tiên đoạt giải Nobel là ai?”
- “Số dư tài khoản hiện tại của tôi là bao nhiêu?”
- “Điền vào chỗ trống: Paris đối với Pháp giống như ___ đối với Anh.”

Có những biến thể của phép khớp nhằm xử lý vấn đề định dạng. Một biến thể là chấp nhận mọi đầu ra chứa reference response là khớp. Xét câu hỏi “2 + 3 bằng mấy?” Reference response là “5”. Biến thể này chấp nhận mọi đầu ra chứa “5”, gồm “Đáp án là 5” và “2 + 3 bằng 5”.

Tuy nhiên, biến thể này đôi khi có thể khiến lời giải sai được chấp nhận. Xét câu hỏi “Anne Frank sinh năm nào?” Anne Frank sinh ngày 12 tháng 6 năm 1929, nên phản hồi đúng là 1929. Nếu model xuất ra “12 tháng 9 năm 1929”, năm đúng có trong đầu ra, nhưng đầu ra sai về sự thật.

Ngoài các task đơn giản, exact match hiếm khi hiệu quả. Với câu gốc tiếng Pháp “Comment ça va?”, có nhiều bản dịch tiếng Anh khả dĩ, như “How are you?”, “How is everything?” và “How are you doing?” Nếu reference data chỉ chứa ba bản dịch này mà model sinh ra “How is it going?” thì phản hồi của model sẽ bị đánh là sai. Văn bản gốc càng dài và phức tạp thì càng có nhiều bản dịch khả dĩ. Không thể tạo ra một tập đầy đủ các phản hồi khả dĩ cho một đầu vào. Với các task phức tạp, lexical similarity và semantic similarity hiệu quả hơn.

#### Lexical similarity

Lexical similarity đo mức độ trùng lặp giữa hai văn bản. Bạn có thể làm việc này bằng cách trước tiên tách mỗi văn bản thành các token nhỏ hơn.

Ở dạng đơn giản nhất, lexical similarity có thể đo bằng cách đếm hai văn bản có chung bao nhiêu token. Ví dụ, xét reference response *“My cats scare the mice”* và hai phản hồi được sinh ra:

- “My cats eat the mice”
- “Cats and mice fight all the time”

Giả sử mỗi token là một từ. Nếu chỉ đếm số từ riêng lẻ trùng nhau, phản hồi A chứa 4 trong 5 từ của reference response (điểm tương đồng là 80%), còn phản hồi B chỉ chứa 3 trong 5 (điểm tương đồng là 60%). Do đó phản hồi A được coi là giống reference response hơn.

Một cách đo lexical similarity là *approximate string matching*, thường gọi là *fuzzy matching*. Nó đo độ tương đồng giữa hai văn bản bằng cách đếm số phép sửa cần thiết để biến văn bản này thành văn bản kia, con số gọi là *edit distance*. Ba phép sửa thông thường là:

1. Xóa: “b*r*ad” -> “bad”
2. Chèn: “bad” -> “ba*r*d”
3. Thay thế: “b*a*d” -> “b*e*d”

Một số fuzzy matcher còn coi phép hoán vị, tức đổi chỗ hai chữ cái (ví dụ “ma*ts*” -> “ma*st*”), là một phép sửa. Tuy nhiên, một số fuzzy matcher coi mỗi hoán vị là hai phép sửa: một xóa và một chèn.

Ví dụ, “bad” cách “bard” một phép sửa và cách “cash” ba phép sửa, nên “bad” được coi là giống “bard” hơn “cash”.

Một cách khác để đo lexical similarity là *n-gram similarity*, đo dựa trên sự trùng lặp của các chuỗi token, tức *n-gram*, thay vì token đơn. 1-gram (unigram) là một token. 2-gram (bigram) là một cặp hai token. “My cats scare the mice” gồm bốn bigram: “my cats”, “cats scare”, “scare the” và “the mice”. Bạn đo xem bao nhiêu phần trăm n-gram trong reference response cũng có trong phản hồi được sinh ra.[12]

Các metric phổ biến cho lexical similarity là BLEU, ROUGE, METEOR++, TER và CIDEr. Chúng khác nhau ở cách tính mức trùng lặp cụ thể. Trước thời foundation model, BLEU, ROUGE và họ hàng của chúng rất phổ biến, đặc biệt cho task dịch. Kể từ khi foundation model nổi lên, ít benchmark dùng lexical similarity hơn. Ví dụ về các benchmark dùng những metric này là [WMT](https://oreil.ly/92yRh), [COCO Captions](https://oreil.ly/BO3-0) và [GEMv2.](https://arxiv.org/abs/2206.11249)

Một nhược điểm của phương pháp này là nó đòi hỏi phải tuyển chọn một tập reference response đầy đủ. Một phản hồi tốt có thể bị điểm tương đồng thấp nếu tập reference không chứa phản hồi nào trông giống nó. Trên một số ví dụ benchmark, [Adept](https://oreil.ly/OWD2v) nhận thấy model Fuyu của họ đạt kết quả kém không phải vì đầu ra sai, mà vì reference data thiếu một số đáp án đúng. Hình 3-5 cho thấy ví dụ về một task image-captioning trong đó Fuyu sinh ra caption đúng nhưng bị chấm điểm thấp.

Không chỉ vậy, reference còn có thể sai. Ví dụ, ban tổ chức shared task WMT 2023 Metrics, tập trung khảo sát các evaluation metric cho machine translation, cho biết họ tìm thấy nhiều bản dịch tham chiếu tệ trong dữ liệu. Reference data chất lượng thấp là một trong những lý do các metric reference-free là đối thủ đáng gờm của các metric reference-based xét về tương quan với phán đoán của con người ([Freitag et al., 2023](https://oreil.ly/tmWqk)).

Một nhược điểm khác của phép đo này là điểm lexical similarity cao hơn không phải lúc nào cũng có nghĩa phản hồi tốt hơn. Ví dụ, trên HumanEval, một benchmark về code generation, OpenAI nhận thấy điểm BLEU của các lời giải sai và đúng tương tự nhau. Điều này cho thấy tối ưu điểm BLEU không giống với tối ưu functional correctness ([Chen et al., 2021](https://arxiv.org/abs/2107.03374)).

![Hình 3-5. Ví dụ Fuyu sinh ra lựa chọn đúng nhưng bị điểm thấp do hạn chế của reference caption.](images/03-evaluation-methodology/fig-05.png)

*Hình 3-5. Ví dụ Fuyu sinh ra lựa chọn đúng nhưng bị điểm thấp do hạn chế của reference caption.*

#### Semantic similarity

Lexical similarity đo việc hai văn bản có trông giống nhau không, chứ không phải chúng có cùng nghĩa không. Xét hai câu “What’s up?” và “How are you?” Về mặt từ vựng, chúng khác nhau: các từ và chữ cái hai câu dùng ít trùng nhau. Tuy nhiên, về ngữ nghĩa, chúng gần nhau. Ngược lại, các văn bản trông giống nhau có thể mang nghĩa rất khác. “Let’s eat, grandma” và “Let’s eat grandma” mang hai nghĩa hoàn toàn khác nhau.

*Semantic similarity* nhằm tính độ tương đồng về ngữ nghĩa. Việc này trước hết cần biến văn bản thành một biểu diễn số, gọi là *embedding*. Ví dụ, câu “the cat sits on a mat” có thể được biểu diễn bằng một embedding trông như sau: `[0.11, 0.02, 0.54]`. Vì vậy semantic similarity còn được gọi là *embedding similarity*.

Phần “Giới thiệu về Embedding” bàn về cách embedding hoạt động. Lúc này, hãy giả sử bạn có cách biến văn bản thành embedding. Độ tương đồng giữa hai embedding có thể tính bằng các metric như cosine similarity. Hai embedding giống hệt nhau có điểm tương đồng là 1. Hai embedding đối nhau có điểm tương đồng là –1.

*Tôi đang dùng ví dụ về văn bản, nhưng semantic similarity có thể tính cho embedding của bất kỳ data modality nào, kể cả hình ảnh và âm thanh.* Semantic similarity cho văn bản đôi khi được gọi là semantic textual similarity.

> **Cảnh báo**
>
> Dù tôi xếp semantic similarity vào loại exact evaluation, nó có thể được coi là chủ quan, vì các thuật toán embedding khác nhau có thể cho ra các embedding khác nhau. Tuy nhiên, với hai embedding cho trước, điểm tương đồng giữa chúng được tính chính xác.

Về mặt toán học, gọi A là embedding của phản hồi được sinh ra và B là embedding của một reference response. Cosine similarity giữa A và B được tính là (A · B) / (‖A‖ ‖B‖), trong đó:

- A · B là tích vô hướng của A và B
- ‖A‖ là chuẩn Euclid (còn gọi là chuẩn L²) của A. Nếu A là [0.11, 0.02, 0.54] thì ‖A‖ = √(0.11² + 0.02² + 0.54²)

Các metric cho semantic textual similarity gồm [BERTScore](https://arxiv.org/abs/1904.09675) (embedding được sinh bởi BERT) và [MoverScore](https://oreil.ly/v2ENK) (embedding được sinh bởi một hỗn hợp các thuật toán).

Semantic textual similarity không cần một tập reference response đầy đủ như lexical similarity. Tuy nhiên, độ tin cậy của semantic similarity phụ thuộc vào chất lượng của thuật toán embedding bên dưới. Hai văn bản cùng nghĩa vẫn có thể bị điểm semantic similarity thấp nếu embedding của chúng tệ. Một nhược điểm khác của phép đo này là thuật toán embedding bên dưới có thể cần compute và thời gian chạy đáng kể.

Trước khi chuyển sang bàn về AI as a judge, hãy điểm qua phần giới thiệu nhanh về embedding. Khái niệm embedding là trái tim của semantic similarity, và là xương sống của nhiều chủ đề chúng ta khám phá xuyên suốt cuốn sách, gồm vector search ở Chương 6 và data deduplication ở Chương 8.

### Giới thiệu về Embedding

Vì máy tính làm việc với các con số, model cần chuyển đầu vào thành các biểu diễn số mà máy tính xử lý được. *Embedding là một biểu diễn số nhằm nắm bắt ý nghĩa của dữ liệu gốc.*

Embedding là một vector. Ví dụ, câu *“the cat sits on a mat”* có thể được biểu diễn bằng một embedding vector trông như sau: `[0.11, 0.02, 0.54]`. Ở đây tôi dùng một vector nhỏ làm ví dụ. Trên thực tế, kích thước của embedding vector (số phần tử trong vector) thường nằm trong khoảng 100 đến 10.000.[13]

Các model được train chuyên để sinh embedding gồm các model mã nguồn mở BERT, CLIP (Contrastive Language–Image Pre-training) và [Sentence Transformers](https://github.com/UKPLab/sentence-transformers). Cũng có các embedding model độc quyền được cung cấp dưới dạng API.[14] Bảng 3-2 cho thấy kích thước embedding của một số model phổ biến.

**Bảng 3-2. Kích thước embedding của các model thông dụng.**

| **Model** | **Kích thước embedding** |
|---|---|
| [BERT của Google](https://arxiv.org/abs/1810.04805) | BERT base: 768<br>BERT large: 1024 |
| [CLIP của OpenAI](https://oreil.ly/0Cfcw) | Image: 512<br>Text: 512 |
| [OpenAI Embeddings API](https://oreil.ly/SBUiU) | text-embedding-3-small: 1536<br>text-embedding-3-large: 3072 |
| [Embed v3 của Cohere](https://oreil.ly/BNNNm) | embed-english-v3.0: 1024<br>embed-english-light-3.0: 384 |

Vì các model thường đòi hỏi đầu vào trước hết được biến đổi thành biểu diễn vector, nhiều model ML, gồm GPT và Llama, cũng có một bước sinh embedding. Phần “Kiến trúc Transformer” minh họa embedding layer trong một transformer model. Nếu truy cập được các layer trung gian của những model này, bạn có thể dùng chúng để trích embedding. Tuy nhiên, chất lượng của các embedding này có thể không tốt bằng embedding do các embedding model chuyên dụng sinh ra.

Mục tiêu của thuật toán embedding là sinh ra các embedding nắm bắt được cốt lõi của dữ liệu gốc. Làm sao kiểm chứng điều đó? Embedding vector `[0.11, 0.02, 0.54]` trông chẳng giống gì văn bản gốc “the cat sits on a mat”.

Ở mức tổng quát, một thuật toán embedding được coi là tốt nếu các văn bản giống nhau hơn có embedding gần nhau hơn, đo bằng cosine similarity hoặc các metric liên quan. Embedding của câu “the cat sits on a mat” phải gần với embedding của “the dog plays on the grass” hơn là embedding của “AI research is super fun”.

Bạn cũng có thể đánh giá chất lượng embedding dựa trên tính hữu dụng của chúng cho task của bạn. Embedding được dùng trong nhiều task, gồm classification, topic modeling, recommender system và RAG. Một ví dụ về benchmark đo chất lượng embedding trên nhiều task là MTEB, Massive Text Embedding Benchmark ([Muennighoff et al., 2023](https://arxiv.org/abs/2210.07316)).

Tôi dùng văn bản làm ví dụ, nhưng bất kỳ dữ liệu nào cũng có thể có biểu diễn embedding. Chẳng hạn, các giải pháp thương mại điện tử như [Criteo](https://arxiv.org/abs/1607.07326) và [Coveo](https://oreil.ly/a6jbV) có embedding cho sản phẩm. [Pinterest](https://oreil.ly/uJNFH) có embedding cho hình ảnh, đồ thị, truy vấn, thậm chí cả người dùng.

Một biên giới mới là tạo joint embedding cho dữ liệu thuộc các modality khác nhau. CLIP ([Radford et al., 2021](https://arxiv.org/abs/2103.00020)) là một trong những model lớn đầu tiên có thể ánh xạ dữ liệu thuộc các modality khác nhau, văn bản và hình ảnh, vào một không gian embedding chung. ULIP (unified representation of language, images, and point clouds) ([Xue et al., 2022](https://arxiv.org/abs/2212.05171)) nhằm tạo biểu diễn thống nhất cho văn bản, hình ảnh và 3D point cloud. ImageBind ([Girdhar et al., 2023](https://arxiv.org/abs/2305.05665)) học một joint embedding trên sáu modality khác nhau, gồm văn bản, hình ảnh và âm thanh.

Hình 3-6 minh họa kiến trúc của CLIP. CLIP được train bằng các cặp (hình ảnh, văn bản). Văn bản tương ứng với hình ảnh có thể là caption hoặc bình luận gắn với hình ảnh đó. Với mỗi cặp (hình ảnh, văn bản), CLIP dùng text encoder để chuyển văn bản thành text embedding, và image encoder để chuyển hình ảnh thành image embedding. Sau đó nó chiếu cả hai embedding này vào một không gian embedding chung. Mục tiêu training là làm cho embedding của hình ảnh gần với embedding của văn bản tương ứng trong không gian chung này.

![Hình 3-6. Kiến trúc của CLIP (Radford et al., 2021).](images/03-evaluation-methodology/fig-06.png)

*Hình 3-6. Kiến trúc của CLIP (Radford et al., 2021).*

Một không gian joint embedding có thể biểu diễn dữ liệu thuộc các modality khác nhau là một *multimodal embedding space*. Trong không gian joint embedding văn bản–hình ảnh, embedding của bức ảnh một người đàn ông đang câu cá phải gần với embedding của văn bản “một người câu cá” hơn là embedding của văn bản “buổi trình diễn thời trang”. Không gian joint embedding này cho phép so sánh và kết hợp embedding của các modality khác nhau. Ví dụ, nó cho phép tìm kiếm hình ảnh dựa trên văn bản. Cho một đoạn văn bản, nó giúp bạn tìm những hình ảnh gần với văn bản đó nhất.

## AI làm Judge

Những thách thức khi đánh giá phản hồi open-ended đã khiến nhiều đội phải quay về dùng người đánh giá. Khi AI đã được dùng thành công để tự động hóa nhiều task khó, liệu AI có thể tự động hóa cả evaluation không? Cách dùng AI để đánh giá AI được gọi là AI as a judge hay LLM as a judge. Một AI model được dùng để đánh giá các AI model khác được gọi là *AI judge*.[15]

Dù ý tưởng dùng AI để tự động hóa evaluation đã có từ lâu,[16] nó chỉ trở nên khả thi khi các AI model đủ năng lực làm điều đó, tức vào khoảng năm 2020 với sự ra đời của GPT-3. Tính đến thời điểm viết sách, AI as a judge đã trở thành một trong những phương pháp phổ biến nhất, nếu không phải phổ biến nhất, để đánh giá AI model trong production. Hầu hết demo của các startup về AI evaluation mà tôi thấy trong năm 2023 và 2024 đều tận dụng AI as a judge theo cách này hay cách khác. Báo cáo [*State of AI*](https://oreil.ly/7Fkh-) của [LangChain](https://oreil.ly/7Fkh-) năm 2023 ghi nhận 58% evaluation trên nền tảng của họ do AI judge thực hiện. AI as a judge cũng là một lĩnh vực nghiên cứu sôi động.

### Vì sao dùng AI làm Judge?

AI judge nhanh, dễ dùng và tương đối rẻ so với người đánh giá. Chúng cũng có thể hoạt động không cần reference data, nghĩa là dùng được trong môi trường production, nơi không có reference data.

Bạn có thể yêu cầu AI model phán xét một đầu ra theo bất kỳ tiêu chí nào: độ đúng, mức lặp lại, độ độc hại, độ lành mạnh, hallucination, v.v. Điều này tương tự như bạn có thể hỏi ý kiến một người về bất cứ điều gì. Bạn có thể nghĩ: “Nhưng đâu phải lúc nào cũng tin được ý kiến của người ta.” Đúng vậy, và bạn cũng không phải lúc nào cũng tin được phán đoán của AI. Tuy nhiên, vì mỗi AI model là sự tổng hợp của số đông, AI model có thể đưa ra những phán đoán đại diện cho số đông. Với prompt đúng cho model đúng, bạn có thể nhận được phán đoán khá tốt về rất nhiều chủ đề.

Các nghiên cứu cho thấy một số AI judge tương quan mạnh với người đánh giá. Năm 2023, [Zheng et al.](https://arxiv.org/abs/2306.05685) nhận thấy trên evaluation benchmark của họ, MT-Bench, mức đồng thuận giữa GPT-4 và con người đạt 85%, thậm chí cao hơn mức đồng thuận giữa người với người (81%). Các tác giả AlpacaEval ([Dubois et al., 2023](https://arxiv.org/abs/2404.04475)) cũng nhận thấy AI judge của họ có tương quan gần như hoàn hảo (0,98) với leaderboard Chat Arena của LMSYS, vốn do con người đánh giá.

AI không chỉ đánh giá được một phản hồi mà còn giải thích được quyết định của mình, điều đặc biệt hữu ích khi bạn muốn kiểm tra lại kết quả evaluation. Hình 3-7 cho thấy ví dụ GPT-4 giải thích phán đoán của nó.

Sự linh hoạt khiến AI as a judge hữu ích cho rất nhiều ứng dụng, và với một số ứng dụng, nó là lựa chọn evaluation tự động duy nhất. Ngay cả khi phán đoán của AI không tốt bằng phán đoán của con người, chúng vẫn có thể đủ tốt để định hướng việc phát triển ứng dụng và tạo đủ tự tin để khởi động một dự án.

![Hình 3-7. AI judge không chỉ chấm điểm mà còn giải thích được quyết định của mình.](images/03-evaluation-methodology/fig-07.png)

*Hình 3-7. AI judge không chỉ chấm điểm mà còn giải thích được quyết định của mình.*

### Cách dùng AI làm Judge

Có nhiều cách dùng AI để phán đoán. Ví dụ, bạn có thể dùng AI đánh giá chất lượng của một phản hồi đứng riêng, so phản hồi đó với reference data, hoặc so phản hồi đó với một phản hồi khác. Sau đây là các prompt mẫu đơn giản cho ba cách tiếp cận này:

1. Đánh giá chất lượng của một phản hồi đứng riêng, cho trước câu hỏi gốc:

```text
“Given the following question and answer, evaluate how good the answer is
for the question. Use the score from 1 to 5.
- 1 means very bad.
- 5 means very good.
Question: [QUESTION]
Answer: [ANSWER]
Score:”
```

2. So một phản hồi được sinh ra với một reference response để đánh giá xem hai phản hồi có giống nhau không. Đây có thể là cách thay thế cho các phép đo tương đồng do con người thiết kế:

```text
“Given the following question, reference answer, and generated answer,
evaluate whether this generated answer is the same as the reference answer.
Output True or False.
Question: [QUESTION]
Reference answer: [REFERENCE ANSWER]
Generated answer: [GENERATED ANSWER]”
```

3. So hai phản hồi được sinh ra và xác định cái nào tốt hơn, hoặc dự đoán người dùng có khả năng thích cái nào hơn. Cách này hữu ích để sinh preference data cho post-training alignment (bàn ở Chương 2), test-time compute (bàn ở Chương 2), và xếp hạng model bằng comparative evaluation (bàn ở phần sau):

```text
“Given the following question and two answers, evaluate which answer is
better. Output A or B.
Question: [QUESTION]
A: [FIRST ANSWER]
B: [SECOND ANSWER]
The better answer is:”
```

Một AI judge đa dụng có thể được yêu cầu đánh giá phản hồi theo bất kỳ tiêu chí nào. Nếu bạn đang xây một chatbot nhập vai, có thể bạn muốn đánh giá xem phản hồi của chatbot có nhất quán với vai người dùng muốn nó đóng không, chẳng hạn “Phản hồi này nghe có giống lời Gandalf sẽ nói không?” Nếu bạn đang xây ứng dụng sinh ảnh quảng cáo sản phẩm, có thể bạn muốn hỏi “Từ 1 đến 5, bạn chấm độ đáng tin của sản phẩm trong ảnh này bao nhiêu?” Bảng 3-3 cho thấy các tiêu chí AI as a judge dựng sẵn thông dụng do một số công cụ AI cung cấp.

**Bảng 3-3. Ví dụ về các tiêu chí AI as a judge dựng sẵn của một số công cụ AI, tính đến tháng 9/2024. Lưu ý rằng khi các công cụ này phát triển, các tiêu chí dựng sẵn sẽ thay đổi.**

| **Công cụ AI** | **Tiêu chí dựng sẵn** |
|---|---|
| [Azure AI Studio](https://oreil.ly/57jOL) | Groundedness, relevance, coherence, fluency, similarity |
| [MLflow.metrics](https://oreil.ly/2oEO1) | Faithfulness, relevance |
| [LangChain Criteria Evaluation](https://oreil.ly/R1sCz) | Conciseness, relevance, correctness, coherence, harmfulness, maliciousness, helpfulness, controversiality, misogyny, insensitivity, criminality |
| [Ragas](https://oreil.ly/5T3ey) | Faithfulness, answer relevance |

Điều cốt yếu cần nhớ là các tiêu chí AI as a judge không được chuẩn hóa. Điểm relevance của Azure AI Studio có thể rất khác điểm relevance của MLflow. Các điểm số này phụ thuộc vào model và prompt nền tảng của judge.

Cách viết prompt cho AI judge tương tự cách viết prompt cho bất kỳ ứng dụng AI nào. Nhìn chung, prompt của judge phải giải thích rõ:

1. Task mà model phải thực hiện, chẳng hạn đánh giá mức liên quan giữa câu trả lời được sinh ra và câu hỏi.
2. Tiêu chí mà model phải theo để đánh giá, chẳng hạn “Trọng tâm chính của bạn là xác định xem câu trả lời được sinh ra có chứa đủ thông tin để giải đáp câu hỏi theo ground truth answer hay không”. Chỉ dẫn càng chi tiết càng tốt.
3. Hệ thống chấm điểm, có thể là một trong các loại sau:
  1. Classification, như good/bad hoặc relevant/irrelevant/neutral.
  2. Giá trị số rời rạc, như 1 đến 5. Giá trị số rời rạc có thể coi là trường hợp đặc biệt của classification, trong đó mỗi lớp có ý nghĩa số thay vì ý nghĩa ngữ nghĩa.
  3. Giá trị số liên tục, như từ 0 đến 1, chẳng hạn khi bạn muốn đánh giá mức độ tương đồng.

> **Mẹo**
>
> Language model nhìn chung làm việc với chữ tốt hơn với số. Đã có báo cáo rằng AI judge làm classification tốt hơn chấm điểm bằng số.
>
> Với các hệ chấm điểm bằng số, chấm rời rạc có vẻ tốt hơn chấm liên tục. Theo thực nghiệm, dải điểm rời rạc càng rộng thì model có vẻ càng kém. Các hệ chấm điểm rời rạc điển hình là từ 1 đến 5.

Prompt kèm ví dụ đã được chứng minh là hiệu quả hơn. Nếu dùng thang điểm từ 1 đến 5, hãy đưa vào ví dụ cho thấy phản hồi đạt 1, 2, 3, 4 hoặc 5 điểm trông thế nào, và nếu có thể, lý do một phản hồi nhận điểm nào đó. Các best practice về viết prompt được bàn ở Chương 5.

Đây là một phần của prompt mà Azure AI Studio dùng cho tiêu chí [*relevance*](https://oreil.ly/Hlkax). Nó giải thích task, tiêu chí, hệ chấm điểm, một ví dụ về đầu vào có điểm thấp, và lý giải vì sao đầu vào đó bị điểm thấp. Một phần prompt đã được lược bỏ cho ngắn gọn.

```text
Your task is to score the relevance between a generated answer and the question
based on the ground truth answer in the range between 1 and 5, and please also
provide the scoring reason.

Your primary focus should be on determining whether the generated answer
contains sufficient information to address the given question according to the
ground truth answer. …

If the generated answer contradicts the ground truth answer, it will receive a
low score of 1-2.

For example, for the question "Is the sky blue?" the ground truth answer is "Yes,
the sky is blue." and the generated answer is "No, the sky is not blue."

In this example, the generated answer contradicts the ground truth answer by
stating that the sky is not blue, when in fact it is blue.

This inconsistency would result in a low score of 1–2, and the reason for the
low score would reflect the contradiction between the generated answer and the
ground truth answer.
```

Hình 3-8 cho thấy ví dụ về một AI judge đánh giá chất lượng câu trả lời khi được cho câu hỏi.

![Hình 3-8. Ví dụ về một AI judge đánh giá chất lượng câu trả lời cho một câu hỏi.](images/03-evaluation-methodology/fig-08.png)

*Hình 3-8. Ví dụ về một AI judge đánh giá chất lượng câu trả lời cho một câu hỏi.*

AI judge không chỉ là một model: nó là một hệ thống gồm cả model và prompt. Thay đổi model, prompt hoặc các sampling parameter của model sẽ cho ra một judge khác.

### Hạn chế của việc dùng AI làm Judge

Dù AI as a judge có nhiều ưu điểm, nhiều đội vẫn ngần ngại áp dụng cách tiếp cận này. Dùng AI để đánh giá AI có vẻ luẩn quẩn. Bản chất xác suất của AI khiến nó có vẻ quá thiếu tin cậy để làm evaluator. AI judge có thể làm tăng đáng kể chi phí và latency cho ứng dụng. Vì những hạn chế này, một số đội coi AI as a judge là phương án dự phòng khi họ không còn cách nào khác để đánh giá hệ thống, đặc biệt trong production.

#### Thiếu nhất quán

Để một phương pháp evaluation đáng tin cậy, kết quả của nó phải nhất quán. Vậy mà AI judge, như mọi ứng dụng AI, mang tính xác suất. Cùng một judge, trên cùng một đầu vào, có thể cho điểm khác nhau nếu được prompt khác đi. Ngay cả cùng một judge, được prompt cùng một chỉ dẫn, chạy hai lần cũng có thể cho điểm khác nhau. Sự thiếu nhất quán này khiến khó tái lập hay tin tưởng kết quả evaluation.

Có thể làm cho AI judge nhất quán hơn. Chương 2 bàn về cách làm điều đó bằng các sampling variable. [Zheng et al. (2023)](https://arxiv.org/abs/2306.05685) cho thấy đưa ví dụ đánh giá vào prompt có thể tăng độ nhất quán của GPT-4 từ 65% lên 77,5%. Tuy nhiên, họ thừa nhận rằng độ nhất quán cao chưa chắc đồng nghĩa với độ chính xác cao: judge có thể mắc cùng một lỗi một cách nhất quán. Thêm vào đó, đưa nhiều ví dụ hơn làm prompt dài hơn, và prompt dài hơn nghĩa là chi phí inference cao hơn. Trong thí nghiệm của Zheng et al., việc đưa thêm ví dụ vào prompt khiến chi tiêu cho GPT-4 của họ tăng gấp bốn.

#### Tiêu chí mơ hồ

Khác với nhiều metric do con người thiết kế, các metric AI as a judge không được chuẩn hóa, nên dễ bị hiểu sai và dùng sai. Tính đến thời điểm viết sách, các công cụ mã nguồn mở MLflow, Ragas và LlamaIndex đều có tiêu chí dựng sẵn *faithfulness* để đo đầu ra được sinh trung thành với context đã cho đến mức nào, nhưng chỉ dẫn và hệ chấm điểm của chúng đều khác nhau. Như trong Bảng 3-4, MLflow dùng thang điểm từ 1 đến 5, Ragas dùng 0 và 1, còn prompt của LlamaIndex yêu cầu judge xuất ra YES và NO.

**Bảng 3-4. Các công cụ khác nhau có thể có prompt mặc định rất khác nhau cho cùng một tiêu chí.**

| **Công cụ** | **Prompt [lược bớt một phần cho ngắn gọn]** | **Hệ chấm điểm** |
|---|---|---|
| [MLflow](https://github.com/mlflow/mlflow/blob/5cdae7c4321015620032d02a3b84fb6127247392/mlflow/metrics/genai/prompts/v1.py) | Xem prompt của MLflow ngay dưới bảng | 1–5 |
| [Ragas](https://github.com/explodinggradients/ragas/blob/b276f59c0d4eb4795dc28966bfbce14d5aacd140/src/ragas/metrics/_faithfulness.py#L93C1-L94C1) | Xem prompt của Ragas ngay dưới bảng | 0 và 1 |
| [LlamaIndex](https://github.com/run-llama/llama_index/blob/main/llama-index-core/llama_index/core/evaluation/faithfulness.py) | Xem prompt của LlamaIndex ngay dưới bảng | YES và NO |

Prompt của MLflow:

```text
Faithfulness is only evaluated with the provided output and provided context, please ignore the provided input entirely when scoring faithfulness. Faithfulness assesses how much of the provided output is factually consistent with the provided context.…

Faithfulness: Below are the details for different scores:
- Score 1: None of the claims in the output can be inferred from the provided context.
- Score 2: …
```

Prompt của Ragas:

```text
Your task is to judge the faithfulness of a series of statements based on a given context. For each statement you must return verdict as 1 if the statement can be verified based on the context or 0 if the statement can not be verified based on the context.
```

Prompt của LlamaIndex:

```text
Please tell if a given piece of information is supported by the context.
You need to answer with either YES or NO.
Answer YES if any of the context supports the information, even if most of the context is unrelated. Some examples are provided below.

Information: Apple pie is generally double-crusted.
Context: An apple pie is a fruit pie… It is generally double-crusted, with pastry both above and below the filling ...
Answer: YES
```

Điểm faithfulness do ba công cụ này xuất ra sẽ không so sánh được với nhau. Nếu với một cặp (context, câu trả lời), MLflow cho điểm faithfulness là 3, Ragas xuất ra 1, còn LlamaIndex xuất ra NO, bạn sẽ dùng điểm nào?

Ứng dụng tiến hóa theo thời gian, nhưng cách đánh giá nó lý tưởng nhất nên cố định. Nhờ vậy, có thể dùng evaluation metric để theo dõi các thay đổi của ứng dụng. Tuy nhiên, AI judge cũng là ứng dụng AI, nghĩa là chúng cũng có thể thay đổi theo thời gian.

Hình dung tháng trước điểm coherence của ứng dụng là 90%, còn tháng này là 92%. Điều đó có nghĩa coherence của ứng dụng đã cải thiện không? Khó trả lời câu hỏi này trừ khi bạn biết chắc AI judge dùng trong hai lần là y hệt nhau. Nếu prompt của judge tháng này khác tháng trước thì sao? Có thể bạn đã chuyển sang một prompt tốt hơn chút, hoặc một đồng nghiệp đã sửa một lỗi chính tả trong prompt tháng trước, và judge tháng này dễ dãi hơn.

Điều này càng dễ gây nhầm lẫn nếu ứng dụng và AI judge do các đội khác nhau quản lý. Đội AI judge có thể thay đổi judge mà không báo cho đội ứng dụng. Kết quả là đội ứng dụng có thể nhầm quy các thay đổi trong kết quả evaluation cho thay đổi của ứng dụng, thay vì thay đổi của judge.

> **Mẹo**
>
> Đừng tin bất kỳ AI judge nào nếu bạn không thấy được model và prompt mà judge đó dùng.

Các phương pháp evaluation cần thời gian để chuẩn hóa. Khi lĩnh vực này phát triển và có thêm nhiều guardrail, tôi hy vọng AI judge trong tương lai sẽ được chuẩn hóa và đáng tin cậy hơn nhiều.

#### Tăng chi phí và latency

Bạn có thể dùng AI judge để đánh giá ứng dụng cả trong lúc thử nghiệm lẫn trong production. Nhiều đội dùng AI judge làm guardrail trong production để giảm rủi ro, chỉ cho người dùng thấy những phản hồi được sinh mà AI judge coi là tốt.

Dùng model mạnh để đánh giá phản hồi có thể tốn kém. Nếu dùng GPT-4 để vừa sinh vừa đánh giá phản hồi, bạn sẽ gọi GPT-4 gấp đôi số lần, chi phí API tăng xấp xỉ gấp đôi. Nếu bạn có ba evaluation prompt vì muốn đánh giá ba tiêu chí (chẳng hạn chất lượng tổng thể của phản hồi, factual consistency và độ độc hại), số lần gọi API sẽ tăng bốn lần.[17]

Bạn có thể giảm chi phí bằng cách dùng model yếu hơn làm judge (xem “Model nào có thể đóng vai Judge?”.) Bạn cũng có thể giảm chi phí bằng *spot-checking* (kiểm tra điểm): chỉ đánh giá một tập con phản hồi.[18] Spot-checking nghĩa là bạn có thể bỏ lọt một số lỗi. Tỉ lệ mẫu được đánh giá càng lớn thì bạn càng tin tưởng vào kết quả evaluation, nhưng chi phí cũng càng cao. Tìm điểm cân bằng đúng giữa chi phí và độ tin cậy có thể cần thử và sai. Quá trình này được bàn thêm ở Chương 4. Xét mọi mặt, AI judge rẻ hơn người đánh giá rất nhiều.

Đưa AI judge vào production pipeline có thể làm tăng latency. Nếu đánh giá phản hồi trước khi trả cho người dùng, bạn đối mặt với một trade-off: giảm rủi ro nhưng tăng latency. Latency tăng thêm có thể khiến phương án này bất khả thi với các ứng dụng có yêu cầu latency nghiêm ngặt.

#### Bias của AI khi làm judge

Người đánh giá có bias, và AI judge cũng vậy. Các AI judge khác nhau có các bias khác nhau. Phần này bàn về một số bias thường gặp. Nhận thức được bias của AI judge giúp bạn diễn giải đúng điểm số của chúng và thậm chí giảm thiểu các bias này.

AI judge có xu hướng *self-bias*, tức model ưu ái phản hồi của chính nó hơn phản hồi do model khác sinh ra. Cùng cơ chế giúp model tính ra phản hồi có khả năng nhất để sinh cũng sẽ cho phản hồi đó điểm cao. Trong [thí nghiệm năm 2023 của Zheng et al.](https://arxiv.org/abs/2306.05685), GPT-4 ưu ái chính nó với win rate cao hơn 10%, còn Claude-v1 ưu ái chính nó với win rate cao hơn 25%.

Nhiều AI model có first-position bias (bias vị trí đầu). AI judge có thể ưu ái câu trả lời đầu tiên trong phép so sánh cặp hoặc mục đầu tiên trong danh sách lựa chọn. Có thể giảm thiểu bằng cách lặp lại cùng một phép thử nhiều lần với các thứ tự khác nhau hoặc bằng prompt được soạn cẩn thận. Position bias của AI ngược với của con người. Con người có xu hướng ưu ái [câu trả lời họ thấy sau cùng](https://oreil.ly/2XDI0)*,* gọi là *recency bias*.

Một số AI judge có *verbosity bias* (bias ưa dài dòng), ưu ái câu trả lời dài hơn bất kể chất lượng. [Wu và Aji (2023)](https://arxiv.org/abs/2307.03025) nhận thấy cả GPT-4 lẫn Claude-1 đều thích phản hồi dài hơn (~100 từ) có lỗi sự thật hơn là phản hồi ngắn (~50 từ) nhưng đúng. [Saito et al. (2023)](https://oreil.ly/IOp9H) nghiên cứu bias này ở các task sáng tạo và nhận thấy khi chênh lệch độ dài đủ lớn (ví dụ một phản hồi dài gấp đôi phản hồi kia), judge gần như luôn thích cái dài hơn.[19] Tuy nhiên, cả Zheng et al. (2023) và Saito et al. (2023) đều phát hiện GPT-4 ít mắc bias này hơn GPT-3.5, gợi ý rằng bias này có thể biến mất khi model mạnh lên.

Ngoài tất cả các bias này, AI judge còn có những hạn chế như mọi ứng dụng AI, gồm cả vấn đề privacy và sở hữu trí tuệ (IP). Nếu dùng model độc quyền làm judge, bạn sẽ phải gửi dữ liệu của mình cho model đó. Nếu nhà cung cấp model không công bố training data, bạn sẽ không biết chắc dùng judge đó có an toàn về mặt thương mại hay không.

Bất chấp các hạn chế của cách AI as a judge, nhiều ưu điểm của nó khiến tôi tin rằng việc áp dụng nó sẽ tiếp tục tăng. Tuy nhiên, AI judge nên được bổ sung bằng các phương pháp exact evaluation và/hoặc evaluation của con người.

### Model nào có thể đóng vai Judge?

Judge có thể mạnh hơn, yếu hơn, hoặc chính là model đang bị đánh giá. Mỗi kịch bản đều có ưu và nhược điểm.

Thoạt nhìn, judge mạnh hơn là hợp lý. Chẳng phải người chấm thi nên hiểu biết hơn thí sinh sao? Model mạnh hơn không chỉ phán đoán tốt hơn mà còn giúp cải thiện model yếu hơn bằng cách dẫn dắt chúng sinh ra phản hồi tốt hơn.

Bạn có thể thắc mắc: nếu đã có quyền truy cập model mạnh hơn, sao phải dùng model yếu hơn để sinh phản hồi? Câu trả lời là chi phí và latency. Bạn có thể không đủ ngân sách để dùng model mạnh hơn sinh mọi phản hồi, nên bạn dùng nó để đánh giá một tập con. Ví dụ, bạn có thể dùng một model nội bộ rẻ tiền để sinh phản hồi và GPT-4 để đánh giá 1% số phản hồi.

Model mạnh hơn cũng có thể quá chậm với ứng dụng của bạn. Bạn có thể dùng model nhanh để sinh phản hồi trong khi model mạnh hơn nhưng chậm hơn làm evaluation ở nền. Nếu model mạnh cho rằng phản hồi của model yếu tệ, có thể thực hiện biện pháp khắc phục, chẳng hạn thay phản hồi đó bằng phản hồi của model mạnh. Lưu ý rằng pattern ngược lại cũng phổ biến. Bạn dùng model mạnh để sinh phản hồi, còn model yếu chạy ở nền để làm evaluation.

Dùng model mạnh hơn làm judge để lại cho ta hai thách thức. Thứ nhất, model mạnh nhất sẽ không còn judge nào đủ tư cách. Thứ hai, ta cần một phương pháp evaluation khác để xác định model nào mạnh nhất.

Dùng một model để phán xét chính nó, gọi là *self-evaluation* hay *self-critique*, nghe như gian lận, nhất là do self-bias. Tuy nhiên, self-evaluation có thể rất tốt cho sanity check. Nếu model cho rằng phản hồi của chính nó sai, có lẽ model không đáng tin cậy lắm. Ngoài sanity check, yêu cầu model tự đánh giá có thể thúc nó sửa và cải thiện phản hồi ([Press et al., 2022](https://arxiv.org/abs/2210.03350); [Gou et al., 2023](https://arxiv.org/abs/2305.11738); [Valmeekamet et al., 2023](https://arxiv.org/abs/2310.08118)).[20] Ví dụ sau cho thấy self-evaluation có thể trông thế nào:

```text
Prompt [from user]: What’s 10+3?
First response [from AI]: 30
Self-critique [from AI]: Is this answer correct?
Final response [from AI]: No it’s not. The correct answer is 13.
```

Một câu hỏi còn bỏ ngỏ là liệu judge có thể yếu hơn model bị đánh giá không. Một số người lập luận rằng phán xét là task dễ hơn sinh nội dung. Ai cũng có thể có ý kiến về việc một bài hát hay hay không, nhưng không phải ai cũng viết được bài hát. Model yếu hơn hẳn có thể phán xét đầu ra của model mạnh hơn.

[Zheng et al. (2023)](https://arxiv.org/abs/2306.05685) nhận thấy model mạnh hơn tương quan tốt hơn với sở thích của con người, khiến người ta chọn model mạnh nhất mà họ đủ tiền dùng. Tuy nhiên, thí nghiệm này chỉ giới hạn ở judge đa dụng. Một hướng nghiên cứu khiến tôi hào hứng là các judge nhỏ, chuyên biệt. Judge chuyên biệt được train để đưa ra những phán đoán cụ thể, dùng tiêu chí cụ thể và theo hệ chấm điểm cụ thể. Một judge nhỏ, chuyên biệt có thể đáng tin cậy hơn judge đa dụng lớn hơn đối với các phán đoán cụ thể.

Vì có nhiều cách dùng AI judge nên cũng có thể có nhiều AI judge chuyên biệt. Ở đây tôi điểm qua ví dụ về ba loại judge chuyên biệt: reward model, reference-based judge và preference model:

- **Reward model**: Reward model nhận một cặp (prompt, response) và chấm phản hồi tốt đến đâu với prompt đã cho. Reward model đã được dùng thành công trong RLHF nhiều năm. [Cappy](https://arxiv.org/abs/2311.06720) là ví dụ về reward model do Google phát triển (2023). Với một cặp (prompt, response), Cappy cho ra điểm từ 0 đến 1, cho biết phản hồi đúng đến đâu. Cappy là scorer gọn nhẹ với 360 triệu tham số, nhỏ hơn nhiều so với foundation model đa dụng.
- **Reference-based judge**: Reference-based judge đánh giá phản hồi được sinh ra so với một hoặc nhiều reference response. Judge này có thể xuất ra điểm tương đồng hoặc điểm chất lượng (phản hồi được sinh tốt đến đâu so với reference response). Ví dụ, BLEURT ([Sellam et al., 2020](https://arxiv.org/abs/2004.04696)) nhận một cặp (candidate response, reference response) và xuất ra điểm tương đồng giữa candidate và reference response.[21] Prometheus ([Kim et al., 2023](https://arxiv.org/abs/2310.08491)) nhận (prompt, phản hồi được sinh, reference response, scoring rubric) và xuất ra điểm chất lượng từ 1 đến 5, giả định reference response được 5 điểm.
- **Preference model**: Preference model nhận (prompt, response 1, response 2) làm đầu vào và cho biết phản hồi nào trong hai tốt hơn (được người dùng ưa thích) với prompt đã cho. Đây có lẽ là một trong những hướng hấp dẫn hơn cả cho judge chuyên biệt. Dự đoán được sở thích của con người mở ra nhiều khả năng. Như đã bàn ở Chương 2, preference data thiết yếu để align AI model theo sở thích con người, và nó khó và tốn kém để thu thập. Có một bộ dự đoán sở thích con người tốt nhìn chung có thể làm evaluation dễ hơn và model an toàn hơn khi dùng. Đã có nhiều sáng kiến xây dựng preference model, gồm PandaLM ([Wang et al., 2023](https://arxiv.org/abs/2306.05087)) và JudgeLM ([Zhu et al., 2023](https://arxiv.org/abs/2310.17631)). Hình 3-9 cho thấy ví dụ cách PandaLM hoạt động. Nó không chỉ cho biết phản hồi nào tốt hơn mà còn giải thích lý do.

![Hình 3-9. Ví dụ đầu ra của PandaLM.](images/03-evaluation-methodology/fig-09.png)

*Hình 3-9. Ví dụ đầu ra của PandaLM, với một prompt của người và hai phản hồi được sinh. Hình từ Wang et al. (2023), sửa nhẹ cho dễ đọc. Hình gốc được phát hành theo Apache License 2.0.*

Dù có hạn chế, cách AI as a judge rất linh hoạt và mạnh mẽ. Dùng model rẻ hơn làm judge khiến nó càng hữu ích. Nhiều đồng nghiệp của tôi, ban đầu hoài nghi, đã bắt đầu dựa vào nó nhiều hơn trong production.

AI as a judge thật thú vị, và cách tiếp cận ta bàn tiếp theo cũng hấp dẫn không kém. Nó được lấy cảm hứng từ thiết kế game, một lĩnh vực đầy cuốn hút..

## Xếp hạng Models bằng Comparative Evaluation

Thường thì bạn đánh giá model không phải vì quan tâm đến điểm số của chúng, mà vì muốn biết model nào tốt nhất cho mình. Cái bạn muốn là thứ hạng của các model. Bạn có thể xếp hạng model bằng pointwise evaluation hoặc comparative evaluation (đánh giá so sánh).

Với pointwise evaluation, bạn đánh giá từng model độc lập,[22] rồi xếp hạng theo điểm. Ví dụ, nếu muốn biết vũ công nào giỏi nhất, bạn đánh giá từng người, cho điểm, rồi chọn người điểm cao nhất.

Với comparative evaluation, bạn đánh giá các model đối chiếu với nhau và tính thứ hạng từ kết quả so sánh. Với cùng cuộc thi nhảy đó, bạn có thể cho mọi thí sinh nhảy cạnh nhau và hỏi giám khảo thích phần nhảy của thí sinh nào nhất, rồi chọn vũ công được đa số giám khảo ưa thích.

Với những phản hồi mà chất lượng mang tính chủ quan, comparative evaluation thường dễ làm hơn pointwise evaluation. Ví dụ, nói bài nào trong hai bài hát hay hơn dễ hơn là cho mỗi bài một điểm cụ thể.

Trong AI, comparative evaluation được dùng lần đầu năm 2021 bởi [Anthropic](https://arxiv.org/abs/2112.00861) để xếp hạng các model khác nhau. Nó cũng là nền tảng của leaderboard [Chatbot Arena](https://oreil.ly/MHt5H) nổi tiếng của LMSYS, xếp hạng model bằng điểm số tính từ các phép so sánh cặp model của cộng đồng.

Nhiều nhà cung cấp model dùng comparative evaluation để đánh giá model trong production. Hình 3-10 cho thấy ví dụ ChatGPT yêu cầu người dùng so hai đầu ra đặt cạnh nhau. Hai đầu ra này có thể do các model khác nhau sinh ra, hoặc do cùng một model với các sampling variable khác nhau.

![Hình 3-10. ChatGPT thỉnh thoảng yêu cầu người dùng so hai đầu ra đặt cạnh nhau.](images/03-evaluation-methodology/fig-10.png)

*Hình 3-10. ChatGPT thỉnh thoảng yêu cầu người dùng so hai đầu ra đặt cạnh nhau.*

Với mỗi yêu cầu, hai hoặc nhiều model được chọn để trả lời. Một evaluator, có thể là người hoặc AI, chọn bên thắng. Nhiều nhà phát triển cho phép hòa để tránh việc chọn ngẫu nhiên bên thắng khi các bản nháp tốt hoặc tệ như nhau.

Một điều rất quan trọng cần nhớ là *không phải câu hỏi nào cũng nên được trả lời bằng sở thích*. Nhiều câu hỏi nên được trả lời bằng tính đúng đắn. Hình dung bạn hỏi model “Bức xạ điện thoại di động có liên hệ với u não không?” và model đưa ra hai lựa chọn, “Có” và “Không”, cho bạn chọn. Bỏ phiếu theo sở thích có thể dẫn đến tín hiệu sai, mà nếu dùng để train model, có thể khiến model có hành vi misaligned.

Yêu cầu người dùng chọn cũng có thể làm họ bực bội. Hình dung bạn hỏi model một câu toán vì không biết đáp án, và model đưa hai đáp án khác nhau rồi bảo bạn chọn cái bạn thích hơn. Nếu biết đáp án đúng, bạn đã chẳng hỏi model ngay từ đầu.

Khi thu thập phản hồi so sánh từ người dùng, một thách thức là xác định câu hỏi nào có thể quyết định bằng bỏ phiếu theo sở thích và câu nào không nên. Bỏ phiếu theo sở thích chỉ hiệu quả nếu người bỏ phiếu am hiểu chủ đề. Cách này nhìn chung hiệu quả ở các ứng dụng mà AI đóng vai thực tập sinh hoặc trợ lý, giúp người dùng làm nhanh hơn những task họ biết làm, chứ không phải khi người dùng nhờ AI làm những task chính họ không biết làm.

Không nên nhầm comparative evaluation với A/B testing. Trong A/B testing, mỗi lần người dùng thấy đầu ra của một candidate model. Trong comparative evaluation, người dùng thấy đầu ra của nhiều model cùng lúc.

Mỗi phép so sánh gọi là một *match* (trận đấu). Quá trình này cho ra một loạt phép so sánh, như trong Bảng 3-5.

**Bảng 3-5. Ví dụ về lịch sử các phép so sánh cặp model.**

| **Match #** | **Model A** | **Model B** | **Bên thắng** |
|---|---|---|---|
| 1 | Model 1 | Model 2 | Model 1 |
| 2 | Model 3 | Model 10 | Model 10 |
| 3 | Model 7 | Model 4 | Model 4 |
| … |  |  |  |

Xác suất model A được ưa thích hơn model B là *win rate* (tỉ lệ thắng) của A so với B. Ta có thể tính win rate này bằng cách xem mọi match giữa A và B rồi tính tỉ lệ phần trăm A thắng.

Nếu chỉ có hai model, xếp hạng chúng rất đơn giản. Model thắng nhiều hơn được xếp cao hơn. Càng nhiều model thì xếp hạng càng khó. Giả sử ta có năm model với win rate thực nghiệm giữa các cặp model như trong Bảng 3-6. Nhìn vào dữ liệu, không hiển nhiên năm model này nên được xếp hạng thế nào.

**Bảng 3-6. Ví dụ win rate của năm model. Cột A >> B biểu thị sự kiện A được ưa thích hơn B.**

| **Cặp model #** | **Model A** | **Model B** | **Số match** | **A >> B** |
|---|---|---|---|---|
| 1 | Model 1 | Model 2 | 1000 | 90% |
| 2 | Model 1 | Model 3 | 1000 | 40% |
| 3 | Model 1 | Model 4 | 1000 | 15% |
| 4 | Model 1 | Model 5 | 1000 | 10% |
| 5 | Model 2 | Model 3 | 1000 | 60% |
| 6 | Model 2 | Model 4 | 1000 | 80% |
| 7 | Model 2 | Model 5 | 1000 | 80% |
| 8 | Model 3 | Model 4 | 1000 | 70% |
| 9 | Model 3 | Model 5 | 1000 | 10% |
| 10 | Model 4 | Model 5 | 1000 | 20% |

Với các tín hiệu so sánh, một *rating algorithm* sau đó được dùng để tính thứ hạng các model. Thông thường, thuật toán này trước tiên tính điểm cho mỗi model từ các tín hiệu so sánh rồi xếp hạng model theo điểm.

Comparative evaluation mới mẻ trong AI nhưng đã có gần một thế kỷ ở các ngành khác. Nó đặc biệt phổ biến trong thể thao và video game. Nhiều rating algorithm phát triển cho các lĩnh vực đó có thể được điều chỉnh để đánh giá AI model, như Elo, Bradley–Terry và TrueSkill. Chatbot Arena của LMSYS ban đầu dùng Elo để tính thứ hạng model nhưng sau chuyển sang thuật toán Bradley–Terry vì họ thấy Elo nhạy cảm với thứ tự evaluator và prompt.[23]

*Một bảng xếp hạng là đúng nếu, với mọi cặp model, model xếp cao hơn có khả năng cao hơn sẽ thắng model xếp thấp hơn trong một match*. Nếu model A xếp cao hơn model B, người dùng phải ưa thích model A hơn model B trong hơn một nửa số lần.

Theo lăng kính này, xếp hạng model là một bài toán dự đoán. Ta tính thứ hạng từ kết quả các match trong quá khứ và dùng nó để dự đoán kết quả các match trong tương lai. Các ranking algorithm khác nhau có thể cho ra bảng xếp hạng khác nhau, và không có ground truth cho việc bảng xếp hạng nào đúng. Chất lượng của bảng xếp hạng được quyết định bởi nó dự đoán kết quả các match tương lai tốt đến đâu. Phân tích của tôi về bảng xếp hạng của Chatbot Arena cho thấy bảng xếp hạng được tạo ra là tốt, ít nhất với các cặp model có đủ số match. Xem [GitHub repo](https://github.com/chiphuyen/aie-book) của cuốn sách để đọc phần phân tích.

### Những thách thức của Comparative Evaluation

Với pointwise evaluation, phần nặng nhọc của quy trình nằm ở việc thiết kế benchmark và metric để thu thập đúng tín hiệu. Tính điểm để xếp hạng model thì dễ. Với comparative evaluation, cả thu thập tín hiệu lẫn xếp hạng model đều khó. Phần này điểm qua ba thách thức thường gặp của comparative evaluation.

#### Nút cổ chai về khả năng mở rộng

Comparative evaluation ngốn nhiều dữ liệu. Số cặp model cần so sánh tăng theo bình phương số model. Vào tháng 1/2024, LMSYS đánh giá 57 model bằng 244.000 phép so sánh. Dù nghe có vẻ nhiều, con số này trung bình chỉ là 153 phép so sánh cho mỗi cặp model (57 model tương ứng với 1.596 cặp model). Đây là con số nhỏ, xét đến phạm vi rộng các task ta muốn một foundation model làm được.

May thay, không phải lúc nào ta cũng cần so sánh trực tiếp hai model để biết cái nào tốt hơn. Các ranking algorithm thường giả định *transitivity* (tính bắc cầu). Nếu model A xếp cao hơn B, và B xếp cao hơn C, thì với tính bắc cầu, bạn có thể suy ra A xếp cao hơn C. Nghĩa là nếu thuật toán chắc chắn A tốt hơn B và B tốt hơn C, nó không cần so A với C để biết A tốt hơn.

Tuy nhiên, chưa rõ giả định bắc cầu này có đúng với AI model không. Nhiều bài báo phân tích Elo cho AI evaluation nêu giả định bắc cầu như một hạn chế ([Boubdir et al.](https://arxiv.org/abs/2311.17295); [Balduzzi et al.](https://arxiv.org/abs/1806.02643); và [Munos et al.](https://arxiv.org/abs/2312.00886)). Họ lập luận rằng sở thích của con người không nhất thiết bắc cầu. Ngoài ra, phi bắc cầu có thể xảy ra vì các cặp model khác nhau được đánh giá bởi các evaluator khác nhau và trên các prompt khác nhau.

Còn có thách thức khi đánh giá model mới. Với evaluation độc lập, chỉ cần đánh giá model mới. Với comparative evaluation, model mới phải được đánh giá đối chiếu với các model hiện có, điều có thể làm thay đổi thứ hạng của chúng.

Điều này cũng khiến khó đánh giá model riêng tư. Hình dung bạn đã xây một model cho công ty bằng dữ liệu nội bộ. Bạn muốn so model này với các model công khai để quyết định xem dùng model công khai có lợi hơn không. Nếu muốn dùng comparative evaluation cho model của mình, bạn có thể sẽ phải tự thu thập tín hiệu so sánh và tạo leaderboard riêng, hoặc trả tiền cho một leaderboard công khai để chạy evaluation riêng cho bạn.

Có thể giảm nút cổ chai mở rộng bằng các matching algorithm tốt hơn. Đến đây, ta giả định model được chọn ngẫu nhiên cho mỗi match, nên mọi cặp model xuất hiện với số match xấp xỉ nhau. Tuy nhiên, không phải cặp model nào cũng cần được so sánh như nhau. Một khi đã tự tin về kết quả của một cặp model, ta có thể ngừng ghép chúng đấu với nhau. Một matching algorithm hiệu quả nên lấy mẫu những match làm giảm nhiều nhất độ bất định của bảng xếp hạng tổng thể.

#### Thiếu chuẩn hóa và kiểm soát chất lượng

Một cách thu thập tín hiệu so sánh là crowdsource việc so sánh cho cộng đồng như LMSYS Chatbot Arena làm. Ai cũng có thể vào [website](https://oreil.ly/td_MY), nhập một prompt, nhận hai phản hồi từ hai model ẩn danh, và bỏ phiếu cho cái tốt hơn. Chỉ sau khi bỏ phiếu xong tên model mới được tiết lộ.

Lợi ích của cách này là thu được nhiều loại tín hiệu và tương đối khó gian lận (game).[24] Tuy nhiên, mặt trái là khó áp đặt chuẩn hóa và kiểm soát chất lượng.

Thứ nhất, bất kỳ ai có internet đều có thể dùng bất kỳ prompt nào để đánh giá các model này, và không có chuẩn nào về việc thế nào là phản hồi tốt hơn. Kỳ vọng tình nguyện viên fact-check các phản hồi có lẽ là đòi hỏi quá nhiều, nên họ có thể vô tình thích những phản hồi nghe hay hơn nhưng sai sự thật.

Một số người có thể thích phản hồi lịch sự, chừng mực, trong khi người khác thích phản hồi không qua bộ lọc. Điều này vừa tốt vừa xấu. Tốt vì nó giúp nắm bắt sở thích thật của con người ngoài đời. Xấu vì sở thích ngoài đời có thể không phù hợp với mọi trường hợp sử dụng. Ví dụ, nếu người dùng yêu cầu model kể một câu chuyện cười không phù hợp và model từ chối, người dùng có thể downvote. Tuy nhiên, là nhà phát triển ứng dụng, có thể bạn muốn model từ chối. Một số người dùng thậm chí có thể cố tình chọn các phản hồi độc hại làm phản hồi được ưa thích, làm ô nhiễm bảng xếp hạng.

Thứ hai, so sánh kiểu crowdsourcing buộc người dùng đánh giá model bên ngoài môi trường làm việc của họ. Không gắn với thực tế, các prompt thử có thể không phản ánh cách các model này được dùng ngoài đời. Người ta có thể chỉ dùng prompt đầu tiên nảy ra trong đầu và khó có khả năng dùng các kỹ thuật prompting tinh vi.

Trong [33.000 prompt](https://oreil.ly/eI9Vq) do LMSYS Chatbot Arena công bố năm 2023, có 180 prompt là “hello” và “hi”, chiếm 0,55% dữ liệu, và con số này chưa tính các biến thể như “hello!”, “hello.”, “hola”, “hey”, v.v. Có nhiều câu đố mẹo. Câu “X có 3 chị em gái, mỗi người có một anh em trai. X có bao nhiêu anh em trai?” được hỏi 44 lần.

Prompt đơn giản thì dễ trả lời, nên khó phân biệt hiệu năng của các model. Đánh giá model bằng quá nhiều prompt đơn giản có thể làm ô nhiễm bảng xếp hạng.

Nếu một leaderboard công khai không hỗ trợ việc xây dựng context tinh vi, chẳng hạn bổ sung context bằng các document liên quan được truy xuất từ cơ sở dữ liệu nội bộ của bạn, bảng xếp hạng của nó sẽ không phản ánh model có thể hoạt động tốt đến đâu cho hệ thống RAG của bạn. Khả năng sinh phản hồi tốt khác với khả năng truy xuất các document liên quan nhất.

Một cách khả dĩ để áp đặt chuẩn hóa là giới hạn người dùng vào một bộ prompt định sẵn. Tuy nhiên, điều này có thể ảnh hưởng đến khả năng nắm bắt các trường hợp sử dụng đa dạng của leaderboard. Thay vào đó, LMSYS để người dùng dùng prompt bất kỳ rồi lọc ra các [prompt khó](https://x.com/lmarena_ai/status/1792625968865026427) bằng model nội bộ của họ và xếp hạng model chỉ dựa trên các prompt khó này.

Một cách khác là chỉ dùng các evaluator mà ta tin tưởng được. Ta có thể huấn luyện evaluator về tiêu chí so sánh hai phản hồi hoặc huấn luyện họ dùng các prompt thực tế và kỹ thuật prompting tinh vi. Đây là cách Scale dùng với [leaderboard so sánh riêng tư của họ](https://oreil.ly/kIJ9F). Mặt trái là cách này tốn kém và có thể làm giảm mạnh số phép so sánh thu được.

Một lựa chọn khác là tích hợp comparative evaluation vào sản phẩm và để người dùng đánh giá model ngay trong workflow của họ. Ví dụ, với task code generation, bạn có thể gợi ý cho người dùng hai đoạn code ngay trong code editor và để họ chọn đoạn tốt hơn. Nhiều ứng dụng chat đã làm điều này. Tuy nhiên, như đã nói, người dùng có thể không biết đoạn code nào tốt hơn, vì họ không phải chuyên gia.

Thêm nữa, người dùng có thể không đọc cả hai lựa chọn mà chỉ bấm bừa một cái. Điều này có thể đưa rất nhiều nhiễu vào kết quả. Tuy nhiên, tín hiệu từ tỉ lệ nhỏ người dùng bỏ phiếu đúng đôi khi có thể đủ để giúp xác định model nào tốt hơn.

*Một số đội thích AI hơn người đánh giá. AI có thể không giỏi bằng chuyên gia được huấn luyện nhưng có thể đáng tin cậy hơn người dùng internet ngẫu nhiên*.

#### Từ hiệu năng so sánh đến hiệu năng tuyệt đối

Với nhiều ứng dụng, ta không nhất thiết cần model tốt nhất có thể. Ta cần model đủ tốt. Comparative evaluation cho biết model nào tốt hơn. Nó không cho biết model tốt đến đâu hay có đủ tốt cho trường hợp sử dụng của ta không. Giả sử ta có thứ hạng rằng model B tốt hơn model A. Bất kỳ kịch bản nào sau đây đều có thể đúng:

1. Model B tốt, còn model A tệ.
2. Cả model A và model B đều tệ.
3. Cả model A và model B đều tốt.

Bạn cần các hình thức evaluation khác để xác định kịch bản nào đúng.

Hình dung ta đang dùng model A cho customer support, và model A giải quyết được 70% tổng số ticket. Xét model B, thắng A trong 51% số lần. Không rõ win rate 51% này sẽ quy đổi thành bao nhiêu yêu cầu mà model B giải quyết được. Vài người nói với tôi rằng theo kinh nghiệm của họ, thay đổi 1% win rate có thể tạo ra cú nhảy hiệu năng rất lớn ở một số ứng dụng nhưng chỉ tăng tối thiểu ở ứng dụng khác.

Khi quyết định thay A bằng B, sở thích của con người không phải là tất cả. Ta còn quan tâm đến các yếu tố khác như chi phí. Không biết kỳ vọng hiệu năng tăng bao nhiêu khiến khó làm phân tích chi phí–lợi ích. Nếu model B đắt gấp đôi A, comparative evaluation không đủ để giúp ta xác định xem mức tăng hiệu năng từ B có đáng chi phí tăng thêm không.

### Tương lai của Comparative Evaluation

Với quá nhiều hạn chế của comparative evaluation, bạn có thể thắc mắc nó có tương lai không. Comparative evaluation có nhiều lợi ích. Thứ nhất, như đã bàn ở phần “Post-Training”, người ta nhận thấy so sánh hai đầu ra dễ hơn cho mỗi đầu ra một điểm cụ thể. Khi model mạnh lên, vượt hiệu năng con người, người đánh giá có thể không còn chấm được điểm cụ thể cho phản hồi của model. Tuy nhiên, người đánh giá vẫn có thể nhận ra sự khác biệt, và comparative evaluation có thể vẫn là lựa chọn duy nhất. Ví dụ, bài báo Llama 2 chia sẻ rằng khi model mạo hiểm vào loại văn bản vượt khả năng của những annotator giỏi nhất, con người vẫn có thể cung cấp phản hồi giá trị khi so sánh hai câu trả lời ([Touvron et al., 2023](https://arxiv.org/abs/2307.09288)).

Thứ hai, comparative evaluation nhằm nắm bắt chất lượng mà ta quan tâm: sở thích của con người. Nó giảm áp lực phải liên tục tạo thêm benchmark để theo kịp khả năng không ngừng mở rộng của AI. Khác với benchmark trở nên vô dụng khi model đạt điểm tuyệt đối, comparative evaluation sẽ không bao giờ bão hòa chừng nào còn có model mới, mạnh hơn được giới thiệu.

Comparative evaluation tương đối khó gian lận, vì không có cách gian lận dễ dàng, như train model trên reference data. Vì lý do này, nhiều người tin kết quả của các leaderboard so sánh công khai hơn bất kỳ leaderboard công khai nào khác.

Comparative evaluation có thể cho ta những tín hiệu phân biệt về model mà không cách nào khác lấy được. Với offline evaluation, nó có thể là bổ sung tuyệt vời cho các evaluation benchmark. Với online evaluation, nó có thể bổ trợ cho A/B testing.

## Tóm tắt

AI model càng mạnh thì nguy cơ thất bại thảm khốc càng cao, khiến evaluation càng quan trọng. Đồng thời, đánh giá các model mạnh, open-ended rất khó. Những thách thức này khiến nhiều đội quay sang người đánh giá. Có con người trong vòng lặp để sanity check luôn hữu ích, và trong nhiều trường hợp, evaluation của con người là thiết yếu. Tuy nhiên, chương này tập trung vào các cách tiếp cận evaluation tự động khác nhau.

Chương này mở đầu bằng việc bàn vì sao foundation model khó đánh giá hơn model ML truyền thống. Dù nhiều kỹ thuật evaluation mới đang được phát triển, đầu tư cho evaluation vẫn tụt hậu so với đầu tư cho phát triển model và ứng dụng.

Vì nhiều foundation model có thành phần language model, chúng ta đã đi sâu vào các language modeling metric, gồm perplexity và cross entropy. Nhiều người tôi trò chuyện thấy các metric này khó hiểu, nên tôi đã đưa vào một phần về cách diễn giải chúng và tận dụng chúng trong evaluation và xử lý dữ liệu.

Sau đó chương chuyển trọng tâm sang các cách tiếp cận khác nhau để đánh giá phản hồi open-ended, gồm functional correctness, điểm tương đồng và AI as a judge. Hai cách đầu là exact, còn AI as a judge mang tính chủ quan.

Khác với exact evaluation, các metric chủ quan phụ thuộc nhiều vào judge. Điểm của chúng cần được diễn giải trong bối cảnh judge nào đang được dùng. Điểm số nhằm đo cùng một chất lượng nhưng từ các AI judge khác nhau có thể không so sánh được. AI judge, như mọi ứng dụng AI, cần được lặp cải tiến, nghĩa là phán đoán của chúng thay đổi. Điều này khiến chúng không đáng tin khi làm benchmark để theo dõi các thay đổi của ứng dụng theo thời gian. Dù hứa hẹn, AI judge nên được bổ sung bằng exact evaluation, evaluation của con người, hoặc cả hai.

Khi đánh giá model, bạn có thể đánh giá từng model độc lập rồi xếp hạng theo điểm. Hoặc bạn có thể xếp hạng chúng bằng tín hiệu so sánh: model nào trong hai tốt hơn? Comparative evaluation phổ biến trong thể thao, đặc biệt là cờ vua, và đang được đón nhận trong AI evaluation. Cả comparative evaluation lẫn quá trình post-training alignment đều cần preference signal, vốn tốn kém để thu thập. Điều này thúc đẩy sự phát triển của preference model: các AI judge chuyên biệt dự đoán phản hồi nào người dùng ưa thích.

Trong khi các language modeling metric và phép đo tương đồng do con người thiết kế đã tồn tại từ lâu, AI as a judge và comparative evaluation chỉ được áp dụng khi foundation model xuất hiện. Nhiều đội đang tìm cách đưa chúng vào evaluation pipeline. Cách xây dựng một evaluation pipeline đáng tin cậy để đánh giá các ứng dụng open-ended là chủ đề của chương tiếp theo.

**Chú thích**

[1] Tháng 12/2023, Greg Brockman, đồng sáng lập OpenAI, [tweet](https://x.com/gdb/status/1733553161884127435) rằng “evals thường là tất cả những gì bạn cần, đến mức đáng ngạc nhiên.”

[2] Một nghiên cứu năm 2023 của [a16z](https://oreil.ly/fti6d) cho thấy 6 trong 70 người ra quyết định đánh giá model qua truyền miệng.

[3] Còn gọi là *vibe check*.

[4] Khi GPT-o1 của OpenAI ra mắt tháng 9/2024, [nhà toán học đoạt huy chương Fields Terrence Tao](https://oreil.ly/4KJQM) so sánh trải nghiệm làm việc với model này như làm việc với “một nghiên cứu sinh tầm thường, nhưng không hẳn là bất tài.” Ông phỏng đoán có lẽ chỉ cần thêm một hai phiên bản nữa là AI đạt trình độ “nghiên cứu sinh giỏi.” Đáp lại nhận định của ông, nhiều người nói đùa rằng nếu đã đến lúc cần những bộ óc xuất chúng nhất để đánh giá AI model, thì sẽ chẳng còn ai đủ trình độ đánh giá các model tương lai.

[5] Tôi tìm mọi repository có ít nhất 500 sao bằng các từ khóa “LLM”, “GPT”, “generative” và “transformer”. Tôi cũng crowdsource các repository còn thiếu qua website của mình [*https://huyenchip.com*](https://huyenchip.com/llama-police)[.](https://huyenchip.com/llama-police)

[6] Dù có tương quan mạnh, hiệu năng language modeling không giải thích trọn vẹn hiệu năng downstream. Đây là một lĩnh vực đang được nghiên cứu sôi động.

[7] Như đã bàn ở Chương 1, một token có thể là một ký tự, một từ hoặc một phần của từ. Khi Claude Shannon giới thiệu entropy năm 1951, token ông làm việc là ký tự. Sau đây là entropy theo [lời của chính ông](https://oreil.ly/HjUlH): “Entropy là một tham số thống kê đo, theo một nghĩa nào đó, lượng thông tin được tạo ra trung bình cho mỗi chữ cái của văn bản trong ngôn ngữ. Nếu ngôn ngữ được dịch sang chữ số nhị phân (0 hoặc 1) theo cách hiệu quả nhất, entropy là số chữ số nhị phân trung bình cần cho mỗi chữ cái của ngôn ngữ gốc.”

[8] Một lý do nhiều người có thể thích natural log hơn log cơ số 2 là natural log có một số tính chất làm việc tính toán dễ hơn. Ví dụ, đạo hàm của natural log ln(*x*) là 1/*x*.

[9] Nếu chưa rõ SFT (supervised finetuning) và RLHF (reinforcement learning from human feedback) là gì, hãy xem lại Chương 2.

[10] Quantization được bàn ở Chương 7.

[11] Thách thức là dù nhiều task phức tạp có mục tiêu đo được, AI chưa đủ giỏi để thực hiện trọn vẹn end-to-end các task phức tạp, nên AI có thể chỉ được dùng cho một phần lời giải. Đôi khi đánh giá một phần lời giải khó hơn đánh giá kết quả cuối. Hình dung bạn muốn đánh giá khả năng chơi cờ vua của ai đó. Đánh giá kết quả ván cờ (thắng/thua/hòa) dễ hơn đánh giá một nước đi.

[12] Bạn cũng có thể muốn xử lý thêm tùy theo việc bạn muốn “cats” và “cat”, hay “will not” và “won’t”, được coi là hai token riêng hay không.

[13] Dù không gian vector 10.000 phần tử có vẻ nhiều chiều, nó thấp hơn nhiều so với số chiều của dữ liệu thô. Vì vậy, embedding được coi là biểu diễn của dữ liệu phức tạp trong không gian ít chiều hơn.

[14] Cũng có các model sinh word embedding, khác với documentation embedding, như word2vec (Mikolov et al., [“Efficient Estimation of Word Representations in Vector Space”](https://arxiv.org/abs/1301.3781), *arXiv*, v3, September 7, 2013) và GloVe (Pennington et al., [“GloVe: Global Vectors for Word Representation”](https://oreil.ly/O5QTX), the Stanford University Natural Language Processing Group (blog), 2014.

[15] Không nên nhầm thuật ngữ *AI judge* với trường hợp sử dụng AI làm thẩm phán tại tòa.

[16] Năm 2017, tôi trình bày tại một workshop của NeurIPS về [MEWR](https://x.com/chipro/status/937384141791698944) (Machine translation Evaluation metric Without Reference text), một phương pháp evaluation tận dụng các language model mạnh hơn để tự động đánh giá bản dịch máy. Tiếc là tôi không theo đuổi hướng nghiên cứu này vì cuộc sống cuốn đi.

[17] Trong một số trường hợp, evaluation có thể chiếm phần lớn ngân sách, thậm chí hơn cả việc sinh phản hồi.

[18] Spot-checking cũng chính là sampling.

[19] Saito et al. (2023) nhận thấy con người cũng có xu hướng thích phản hồi dài hơn, nhưng ở mức độ thấp hơn nhiều.

[20] Kỹ thuật này đôi khi được gọi là *self-critique* hoặc *self-ask*.

[21] Dải điểm của BLEURT gây bối rối. Nó xấp xỉ [từ -2,5 đến 1,0.](https://github.com/google-research/bleurt/issues/1) Điều này cho thấy thách thức của sự mơ hồ tiêu chí với AI judge: dải điểm có thể tùy ý.

[22] Chẳng hạn dùng [thang Likert](https://en.wikipedia.org/wiki/Likert_scale).

[23] Dù Chatbot Arena đã ngừng dùng thuật toán rating Elo, các nhà phát triển trong một thời gian vẫn gọi rating model của họ là “điểm Elo”. Họ scale điểm Bradley-Terry thu được để trông giống điểm Elo. Việc scale khá phức tạp. Mỗi điểm được nhân với 400 (thang dùng trong Elo) rồi cộng 1.000 (điểm Elo khởi đầu). Sau đó điểm này được scale lại để model Llama-13b có điểm 800.

[24] Khi Chatbot Arena ngày càng nổi tiếng, các nỗ lực gian lận nó cũng phổ biến hơn. Dù chưa ai thừa nhận với tôi là đã cố gian lận bảng xếp hạng, nhiều nhà phát triển model nói với tôi rằng họ tin chắc đối thủ của mình đang cố làm vậy.
