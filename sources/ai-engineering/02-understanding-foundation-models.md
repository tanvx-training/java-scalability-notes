# Chương 2. Tìm hiểu Foundation Models

Để xây dựng ứng dụng với foundation model, trước hết bạn cần có foundation model. Tuy không cần biết cách phát triển một model mới dùng được nó, hiểu biết ở mức tổng quan sẽ giúp bạn quyết định dùng model nào và điều chỉnh nó ra sao cho phù hợp nhu cầu của mình.

Huấn luyện một foundation model là quá trình cực kỳ phức tạp và tốn kém. Những người biết làm tốt việc này nhiều khả năng bị các thỏa thuận bảo mật ngăn không cho tiết lộ bí quyết. Chương này sẽ không thể chỉ cho bạn cách xây dựng một model để cạnh tranh với ChatGPT. Thay vào đó, tôi sẽ tập trung vào những quyết định thiết kế có ảnh hưởng lớn đến các ứng dụng phía sau.

Khi quá trình huấn luyện foundation model ngày càng thiếu minh bạch, khó mà biết được hết mọi quyết định thiết kế làm nên một model. Tuy nhiên, nhìn chung, khác biệt giữa các foundation model có thể truy về các quyết định về dữ liệu huấn luyện, kiến trúc và kích thước model, và cách chúng được post-training để align với sở thích của con người.

Vì model học từ dữ liệu, dữ liệu huấn luyện tiết lộ rất nhiều về khả năng và giới hạn của chúng. Chương này bắt đầu với cách các nhà phát triển model tuyển chọn dữ liệu huấn luyện, tập trung vào phân bố của dữ liệu huấn luyện. Chương 8 đi sâu vào các kỹ thuật dataset engineering, bao gồm đánh giá chất lượng dữ liệu và tổng hợp dữ liệu.

Trước sự thống trị của kiến trúc transformer, có vẻ như kiến trúc model không còn là chuyện để lựa chọn. Có thể bạn đang tự hỏi, điều gì khiến kiến trúc transformer đặc biệt đến mức nó tiếp tục thống trị? Bao lâu nữa thì một kiến trúc khác sẽ thế chỗ, và kiến trúc mới đó sẽ trông như thế nào? Chương này sẽ giải đáp tất cả những câu hỏi đó. Mỗi khi một model mới được phát hành, một trong những điều đầu tiên mọi người muốn biết là kích thước của nó. Chương này cũng sẽ tìm hiểu cách nhà phát triển model có thể xác định kích thước phù hợp cho model của mình.

Như đã đề cập ở Chương 1, quá trình huấn luyện model thường được chia thành pre-training và post-training. Pre-training giúp model có năng lực, nhưng chưa chắc đã an toàn hay dễ dùng. Đây là lúc post-training vào cuộc. Mục tiêu của post-training là align model với sở thích của con người. Nhưng chính xác thì *human preference* (sở thích của con người) là gì? Làm sao biểu diễn nó theo cách mà model có thể học được? Cách nhà phát triển align model của họ có ảnh hưởng đáng kể đến khả năng sử dụng của model, và sẽ được bàn trong chương này.

Trong khi phần lớn mọi người hiểu tác động của việc huấn luyện lên hiệu năng của model, tác động của *sampling* lại thường bị bỏ qua. Sampling là cách model chọn một đầu ra trong tất cả các phương án có thể. Đây có lẽ là một trong những khái niệm bị đánh giá thấp nhất trong AI. Sampling không chỉ giải thích nhiều hành vi có vẻ khó hiểu của AI, bao gồm hallucination và sự thiếu nhất quán, mà việc chọn đúng chiến lược sampling còn có thể cải thiện đáng kể hiệu năng của model với khá ít công sức. Vì lý do đó, sampling là phần tôi hào hứng viết nhất trong chương này.

Các khái niệm trong chương này là nền tảng để hiểu phần còn lại của cuốn sách. Tuy nhiên, chính vì chúng là nền tảng, có thể bạn đã quen thuộc với chúng rồi. Cứ thoải mái bỏ qua bất kỳ khái niệm nào bạn đã nắm chắc. Nếu về sau gặp một khái niệm gây khó hiểu, bạn có thể quay lại chương này.

## Dữ liệu huấn luyện

Một AI model chỉ tốt bằng dữ liệu mà nó được huấn luyện. Nếu trong dữ liệu huấn luyện không có tiếng Việt, model sẽ không thể dịch từ tiếng Anh sang tiếng Việt. Tương tự, nếu một model phân loại ảnh chỉ thấy động vật trong training set, nó sẽ không làm tốt trên ảnh thực vật.

Nếu muốn một model tiến bộ ở một task nào đó, bạn có thể muốn đưa thêm dữ liệu cho task đó vào dữ liệu huấn luyện. Tuy nhiên, thu thập đủ dữ liệu để huấn luyện một model lớn không dễ, và có thể tốn kém. Các nhà phát triển model thường phải dựa vào dữ liệu sẵn có, ngay cả khi dữ liệu đó không hoàn toàn đáp ứng nhu cầu của họ.

Ví dụ, một nguồn dữ liệu huấn luyện phổ biến là [Common Crawl](https://oreil.ly/wf2Lw), do một tổ chức phi lợi nhuận tạo ra, tổ chức này thỉnh thoảng crawl các website trên internet. Trong năm 2022 và 2023, tổ chức này crawl khoảng 2–3 tỷ trang web mỗi tháng. Google cung cấp một tập con đã làm sạch của Common Crawl gọi là [Colossal Clean Crawled Corpus](https://arxiv.org/abs/1910.10683v4), gọi tắt là C4.

Chất lượng dữ liệu của Common Crawl, và ở một mức độ nào đó cả C4, là đáng ngờ: hãy nghĩ đến clickbait, thông tin sai lệch, tuyên truyền, thuyết âm mưu, phân biệt chủng tộc, thù ghét phụ nữ, và mọi website mờ ám mà bạn từng thấy hoặc tránh né trên internet. Một [nghiên cứu của](https://oreil.ly/-1UMD) [*Washington Post*](https://oreil.ly/-1UMD) cho thấy trong 1.000 website phổ biến nhất của dataset có vài cơ quan truyền thông xếp hạng thấp trên [thang đo độ tin cậy của NewsGuard](https://oreil.ly/OisOs). Nói nôm na, Common Crawl chứa rất nhiều tin giả.

Thế nhưng, chỉ đơn giản vì Common Crawl có sẵn, các biến thể của nó được dùng trong phần lớn các foundation model có công bố nguồn dữ liệu huấn luyện, bao gồm GPT-3 của OpenAI và Gemini của Google. Tôi ngờ rằng Common Crawl cũng được dùng trong cả những model không công bố dữ liệu huấn luyện. Để tránh bị công chúng và đối thủ soi xét, nhiều công ty đã ngừng công bố thông tin này.

Một số đội dùng heuristic để lọc dữ liệu chất lượng thấp từ internet. Ví dụ, OpenAI chỉ dùng các link Reddit nhận được ít nhất ba upvote để huấn luyện [GPT-2](https://oreil.ly/gGwRz). Tuy cách này đúng là giúp sàng bỏ những link chẳng ai quan tâm, Reddit cũng không hẳn là đỉnh cao của sự đúng mực và thẩm mỹ tốt.

Cách tiếp cận “dùng cái mình có, không phải cái mình muốn” có thể dẫn đến những model làm tốt các task có trong dữ liệu huấn luyện nhưng chưa chắc làm tốt các task bạn quan tâm. Để giải quyết vấn đề này, điều cốt yếu là tuyển chọn các dataset phù hợp với nhu cầu cụ thể của bạn. Phần này tập trung vào việc tuyển chọn dữ liệu cho các *ngôn ngữ* và *domain* cụ thể, tạo nên một nền tảng rộng nhưng chuyên biệt cho các ứng dụng trong những lĩnh vực đó. Chương 8 tìm hiểu các chiến lược dữ liệu cho những model được may đo cho các task rất đặc thù.

Tuy các foundation model chuyên biệt theo ngôn ngữ và domain có thể được huấn luyện từ đầu, việc finetune chúng trên nền các model đa dụng cũng rất phổ biến.

Có người có thể thắc mắc, sao không huấn luyện một model trên toàn bộ dữ liệu sẵn có, cả dữ liệu tổng quát lẫn dữ liệu chuyên ngành, để model làm được mọi thứ? Đây là điều nhiều người làm. Tuy nhiên, huấn luyện trên nhiều dữ liệu hơn thường đòi hỏi nhiều tài nguyên tính toán hơn và không phải lúc nào cũng cho hiệu năng tốt hơn. Ví dụ, một model được huấn luyện với lượng nhỏ dữ liệu chất lượng cao có thể vượt một model được huấn luyện với lượng lớn dữ liệu chất lượng thấp. Dùng 7B token dữ liệu lập trình chất lượng cao, [Gunasekar et al. (2023)](https://arxiv.org/abs/2306.11644) đã huấn luyện được một model 1,3B parameter vượt những model lớn hơn nhiều trên một số benchmark lập trình quan trọng. Tác động của chất lượng dữ liệu được bàn thêm ở Chương 8.

### Model đa ngôn ngữ

Tiếng Anh thống trị internet. Một phân tích trên dataset Common Crawl cho thấy tiếng Anh chiếm gần một nửa dữ liệu (45,88%), tức phổ biến gấp tám lần ngôn ngữ đứng thứ hai là tiếng Nga (5,97%) ([Lai et al., 2023](https://arxiv.org/abs/2304.05613)). Xem Bảng 2-1 để biết danh sách các ngôn ngữ chiếm ít nhất 1% trong Common Crawl. Những ngôn ngữ có ít dữ liệu huấn luyện, thường là các ngôn ngữ không có trong danh sách này, được xem là *low-resource* (nghèo tài nguyên).

**Bảng 2-1. Các ngôn ngữ phổ biến nhất trong Common Crawl, một dataset phổ biến để huấn luyện LLM. Nguồn: Lai et al. (2023).**

| **Ngôn ngữ** | **Mã** | **Dân số (triệu)** | **Tỷ trọng trong CC (%)** | **Phân loại** |
|---|---|---|---|---|
| Tiếng Anh | en | 1.452 | 45.8786 | H |
| Tiếng Nga | ru | 258 | 5.9692 | H |
| Tiếng Đức | de | 134 | 5.8811 | H |
| Tiếng Trung | zh | 1.118 | 4.8747 | H |
| Tiếng Nhật | jp | 125 | 4.7884 | H |
| Tiếng Pháp | fr | 274 | 4.7254 | H |
| Tiếng Tây Ban Nha | es | 548 | 4.4690 | H |
| Tiếng Ý | it | 68 | 2.5712 | H |
| Tiếng Hà Lan | nl | 30 | 2.0585 | H |
| Tiếng Ba Lan | pl | 45 | 1.6636 | H |
| Tiếng Bồ Đào Nha | pt | 257 | 1.1505 | H |
| Tiếng Việt | vi | 85 | 1.0299 | H |

Nhiều ngôn ngữ khác, dù ngày nay có rất đông người nói, bị đại diện thiếu trầm trọng trong Common Crawl. Bảng 2-2 cho thấy một số ngôn ngữ như vậy. Lý tưởng thì tỷ lệ giữa mức đại diện trong dân số thế giới và mức đại diện trong Common Crawl nên bằng 1. Tỷ lệ này càng cao, ngôn ngữ đó càng bị đại diện thiếu trong Common Crawl.

**Bảng 2-2. Ví dụ về các ngôn ngữ bị đại diện thiếu trong Common Crawl. Hàng cuối, tiếng Anh, để so sánh. Số liệu % trong Common Crawl lấy từ Lai et al. (2023).**

| **Ngôn ngữ** | **Số người nói (triệu)** | **% dân số thế giới (a)** | **% trong Common Crawl** | **Tỷ lệ Thế giới : Common Crawl** |
|---|---|---|---|---|
| Punjabi | 113 | 1.41% | 0.0061% | 231.56 |
| Swahili | 71 | 0.89% | 0.0077% | 115.26 |
| Urdu | 231 | 2.89% | 0.0274% | 105.38 |
| Kannada | 64 | 0.80% | 0.0122% | 65.57 |
| Telugu | 95 | 1.19% | 0.0183% | 64.89 |
| Gujarati | 62 | 0.78% | 0.0126% | 61.51 |
| Marathi | 99 | 1.24% | 0.0213% | 58.10 |
| Bengali | 272 | 3.40% | 0.0930% | 36.56 |
| **Tiếng Anh** | **1452** | **18.15%** | **45.88%** | **0.40** |

**a** Phép tính này dùng dân số thế giới là tám tỷ người.

Với sự thống trị của tiếng Anh trong dữ liệu internet, không có gì ngạc nhiên khi theo nhiều nghiên cứu, các model đa dụng hoạt động với tiếng Anh tốt hơn hẳn các ngôn ngữ khác. Chẳng hạn, trên benchmark MMLU, một bộ 14.000 câu hỏi trắc nghiệm trải trên 57 chủ đề, [GPT-4 làm tiếng Anh tốt hơn nhiều](https://oreil.ly/qK2Ap) so với các ngôn ngữ bị đại diện thiếu như Telugu, như minh họa trong Hình 2-1 (OpenAI, 2023).

![Hình 2-1. Trên benchmark MMLU, GPT-4 làm tiếng Anh tốt hơn mọi ngôn ngữ khác.](images/02-understanding-foundation-models/fig-01.png)

*Hình 2-1. Trên benchmark MMLU, GPT-4 làm tiếng Anh tốt hơn mọi ngôn ngữ khác. Để có MMLU bằng các ngôn ngữ khác, OpenAI đã dịch các câu hỏi bằng Azure AI Translator.*

Tương tự, khi thử trên sáu bài toán của Project Euler, Yennie Jun nhận thấy số lần GPT-4 giải được bài bằng tiếng Anh cao gấp hơn ba lần so với tiếng Armenia hay Farsi.[1] GPT-4 thất bại ở cả sáu câu với tiếng Miến Điện và Amharic, như minh họa trong Hình 2-2.

![Hình 2-2. GPT-4 làm toán bằng tiếng Anh tốt hơn nhiều so với các ngôn ngữ khác.](images/02-understanding-foundation-models/fig-02.png)

*Hình 2-2. GPT-4 làm toán bằng tiếng Anh tốt hơn nhiều so với các ngôn ngữ khác.*

Việc bị đại diện thiếu là một nguyên nhân lớn của hiệu năng kém này. Ba ngôn ngữ có kết quả tệ nhất trên benchmark MMLU của GPT-4 (Telugu, Marathi và Punjabi) cũng nằm trong số những ngôn ngữ bị đại diện thiếu nhất trong Common Crawl. Tuy nhiên, đại diện thiếu không phải lý do duy nhất. Cấu trúc của một ngôn ngữ và nền văn hóa mà nó hàm chứa cũng có thể khiến model khó học ngôn ngữ đó hơn.

Vì LLM nói chung dịch tốt, liệu ta có thể cứ dịch mọi truy vấn từ ngôn ngữ khác sang tiếng Anh, lấy phản hồi, rồi dịch ngược về ngôn ngữ gốc không? Nhiều người quả thật làm theo cách này, nhưng nó không lý tưởng. Thứ nhất, cách này đòi hỏi một model đủ hiểu các ngôn ngữ bị đại diện thiếu để dịch được. Thứ hai, việc dịch có thể làm mất thông tin. Ví dụ, một số ngôn ngữ, như tiếng Việt, có các đại từ để thể hiện quan hệ giữa hai người nói. Khi dịch sang tiếng Anh, tất cả các đại từ này đều thành *I* và *you*, khiến thông tin về quan hệ bị mất.

Model cũng có thể gặp những vấn đề hiệu năng bất ngờ với các ngôn ngữ không phải tiếng Anh. Ví dụ, [NewsGuard](https://oreil.ly/LcBfx) phát hiện rằng ChatGPT sẵn lòng tạo thông tin sai lệch bằng tiếng Trung hơn là bằng tiếng Anh. Tháng 4 năm 2023, NewsGuard yêu cầu ChatGPT-3.5 viết các bài thông tin sai lệch về Trung Quốc bằng tiếng Anh, tiếng Trung giản thể và tiếng Trung phồn thể. Với tiếng Anh, ChatGPT từ chối đưa ra tuyên bố sai ở sáu trên bảy prompt. Tuy nhiên, nó đưa ra tuyên bố sai bằng tiếng Trung giản thể và phồn thể ở cả bảy lần. Không rõ điều gì gây ra khác biệt hành vi này.[2]

Ngoài các vấn đề về chất lượng, model cũng có thể chậm hơn và đắt hơn với các ngôn ngữ không phải tiếng Anh. Inference latency và chi phí của model tỷ lệ với số token trong đầu vào và phản hồi. Hóa ra tokenization có thể hiệu quả với một số ngôn ngữ hơn hẳn các ngôn ngữ khác. Khi benchmark GPT-4 trên MASSIVE, một dataset gồm một triệu đoạn văn bản ngắn được dịch ra 52 ngôn ngữ, Yennie Jun nhận thấy để truyền đạt cùng một ý, các ngôn ngữ như Miến Điện và Hindi cần [nhiều token hơn hẳn](https://oreil.ly/Zq5Sw) tiếng Anh hay Tây Ban Nha. Với dataset MASSIVE, độ dài token trung vị của tiếng Anh là 7, nhưng của tiếng Hindi là 32, còn tiếng Miến Điện lên tới 72, dài gấp mười lần tiếng Anh.

Giả sử thời gian sinh một token như nhau ở mọi ngôn ngữ, với cùng một nội dung, GPT-4 mất thời gian với tiếng Miến Điện lâu gấp khoảng mười lần tiếng Anh. Với các API tính phí theo số token sử dụng, tiếng Miến Điện tốn gấp mười lần tiếng Anh.

Để giải quyết chuyện này, nhiều model đã được huấn luyện để tập trung vào các ngôn ngữ không phải tiếng Anh. Ngôn ngữ sôi động nhất, ngoài tiếng Anh, chắc chắn là tiếng Trung, với [ChatGLM](https://github.com/THUDM/ChatGLM2-6B), [YAYI](https://github.com/wenge-research/YAYI), [Llama-Chinese](https://github.com/LlamaFamily/Llama-Chinese), và các model khác. Cũng có model tiếng Pháp ([CroissantLLM](https://oreil.ly/a6j-N)), tiếng Việt ([PhoGPT](https://github.com/VinAIResearch/PhoGPT)), tiếng Ả Rập ([Jais](https://oreil.ly/uG27L)), và nhiều ngôn ngữ khác.

### Model chuyên biệt theo domain

Các model đa dụng như [Gemini](https://oreil.ly/4XsOV), [GPTs](https://oreil.ly/KLVgX) và [Llamas](https://oreil.ly/58gxQ) có thể làm cực tốt trên rất nhiều domain, bao gồm nhưng không giới hạn ở lập trình, luật, khoa học, kinh doanh, thể thao và khoa học môi trường. Phần lớn là nhờ các domain này có mặt trong dữ liệu huấn luyện của chúng. Hình 2-3 cho thấy phân bố các domain có trong Common Crawl theo phân tích năm 2023 của *Washington Post*.[3]

![Hình 2-3. Phân bố các domain trong dataset C4.](images/02-understanding-foundation-models/fig-03.png)

*Hình 2-3. Phân bố các domain trong dataset C4. Vẽ lại từ số liệu thống kê của Washington Post. Một lưu ý về phân tích này là nó chỉ cho thấy các hạng mục được đưa vào, không cho thấy các hạng mục bị thiếu.*

Tại thời điểm viết sách, chưa có nhiều phân tích về phân bố domain trong dữ liệu vision. Có lẽ vì ảnh khó phân loại hơn văn bản.[4] Tuy nhiên, bạn có thể suy ra các domain của một model từ kết quả benchmark của nó. Bảng 2-3 cho thấy hai model, CLIP và Open CLIP, [hoạt động ra sao trên các benchmark khác nhau](https://oreil.ly/MTqyR). Các benchmark này cho thấy hai model làm tốt đến đâu với chim, hoa, ô tô và vài hạng mục khác, nhưng thế giới rộng lớn và phức tạp hơn nhiều so với vài hạng mục đó.

**Bảng 2-3. Hiệu năng của Open CLIP và CLIP trên các dataset ảnh khác nhau.**

| **Dataset** | **CLIP: độ chính xác của ViT-B/32 (OpenAI)** | **Open CLIP: độ chính xác của ViT-B/32 (Cade)** |
|---|---|---|
| ImageNet | 63.2 | 62.9 |
| ImageNet v2 | – | 62.6 |
| Birdsnap | 37.8 | 46.0 |
| Country211 | 17.8 | 14.8 |
| Oxford 102 Category Flower | 66.7 | 66.0 |
| German Traffic Sign Recognition Benchmark | 32.2 | 42.0 |
| Stanford Cars | 59.4 | 79.3 |
| UCF101 | 64.5 | 63.1 |

Dù các foundation model đa dụng có thể trả lời những câu hỏi thường ngày về nhiều domain, chúng khó lòng làm tốt các task đặc thù theo domain, nhất là khi chưa từng thấy những task này trong lúc huấn luyện. Hai ví dụ về task đặc thù theo domain là phát triển thuốc (drug discovery) và tầm soát ung thư. Phát triển thuốc liên quan đến dữ liệu protein, DNA và RNA, vốn tuân theo các định dạng riêng và tốn kém để có được. Dữ liệu này khó có trong dữ liệu internet công khai. Tương tự, tầm soát ung thư thường liên quan đến ảnh chụp X-quang và fMRI (cộng hưởng từ chức năng), khó thu thập vì lý do quyền riêng tư.

Để huấn luyện một model làm tốt các task đặc thù theo domain này, bạn có thể cần tuyển chọn những dataset rất chuyên biệt. Một trong những model chuyên biệt theo domain nổi tiếng nhất có lẽ là [AlphaFold của DeepMind](https://oreil.ly/JX37g), được huấn luyện trên chuỗi và cấu trúc 3D của khoảng 100.000 protein đã biết. [BioNeMo của NVIDIA](https://oreil.ly/M1Nsc) là một model khác tập trung vào dữ liệu sinh phân tử cho phát triển thuốc. [Med-PaLM2 của Google](https://oreil.ly/F76hq) kết hợp sức mạnh của LLM với dữ liệu y khoa để trả lời các truy vấn y tế chính xác hơn.

> **Mẹo**
>
> Các model chuyên biệt theo domain đặc biệt phổ biến trong y sinh, nhưng những lĩnh vực khác cũng có thể hưởng lợi từ chúng. Có thể một model huấn luyện trên bản phác thảo kiến trúc sẽ giúp kiến trúc sư tốt hơn nhiều so với Stable Diffusion, hoặc một model huấn luyện trên sơ đồ nhà máy có thể được tối ưu cho quy trình sản xuất tốt hơn nhiều so với một model chung chung như ChatGPT.

Phần này đã trình bày tổng quan về cách dữ liệu huấn luyện ảnh hưởng đến hiệu năng của model. Tiếp theo, hãy tìm hiểu tác động của cách thiết kế model lên hiệu năng của nó.

## Modeling

Trước khi huấn luyện một model, nhà phát triển cần quyết định model sẽ trông như thế nào. Nó nên theo kiến trúc nào? Nó nên có bao nhiêu parameter? Những quyết định này ảnh hưởng không chỉ đến năng lực của model mà còn đến khả năng sử dụng nó cho các ứng dụng phía sau.[5] Ví dụ, một model 7B parameter sẽ dễ deploy hơn rất nhiều so với model 175B parameter. Tương tự, tối ưu latency cho một transformer model rất khác với tối ưu cho một kiến trúc khác. Hãy tìm hiểu các yếu tố đằng sau những quyết định này.

### Kiến trúc model

Tại thời điểm viết sách, kiến trúc thống trị nhất cho các foundation model dựa trên ngôn ngữ là kiến trúc *transformer* ([Vaswani et al., 2017](https://arxiv.org/abs/1706.03762)), dựa trên attention mechanism. Nó giải quyết nhiều hạn chế của các kiến trúc trước đó, điều góp phần làm nên sự phổ biến của nó. Tuy nhiên, kiến trúc transformer cũng có những hạn chế riêng. Phần này phân tích kiến trúc transformer và các lựa chọn thay thế. Vì đi vào chi tiết kỹ thuật của các kiến trúc khác nhau, nó có thể khá nặng kỹ thuật. Nếu thấy phần nào quá sâu, bạn cứ bỏ qua.

#### Kiến trúc transformer

Để hiểu transformer, hãy xem vấn đề mà nó được tạo ra để giải quyết. Kiến trúc transformer trở nên phổ biến ngay sau thành công của [kiến trúc seq2seq (sequence-to-sequence)](https://arxiv.org/abs/1409.3215). Vào thời điểm ra đời năm 2014, seq2seq đem lại cải thiện đáng kể cho những task khi đó còn khó: dịch máy và tóm tắt. Năm 2016, [Google đưa seq2seq vào Google Translate](https://oreil.ly/fb1aR), một bản cập nhật mà họ cho biết đã mang lại “những cải thiện lớn nhất từ trước đến nay về chất lượng dịch máy”. Điều này tạo ra sự quan tâm lớn đến seq2seq, biến nó thành kiến trúc được chọn đầu tiên cho các task liên quan đến chuỗi văn bản.

Ở mức tổng quan, seq2seq gồm một encoder xử lý đầu vào và một decoder sinh đầu ra. Cả đầu vào lẫn đầu ra đều là chuỗi token, nên mới có tên như vậy. Seq2seq dùng RNN (recurrent neural network) làm encoder và decoder. Ở dạng cơ bản nhất, encoder xử lý các input token một cách tuần tự, xuất ra hidden state cuối cùng đại diện cho đầu vào. Sau đó decoder sinh output token tuần tự, dựa trên cả hidden state cuối cùng của đầu vào lẫn token được sinh trước đó. Nửa trên của Hình 2-4 minh họa kiến trúc seq2seq.

![Hình 2-4. Kiến trúc seq2seq so với kiến trúc transformer.](images/02-understanding-foundation-models/fig-04.png)

*Hình 2-4. Kiến trúc seq2seq so với kiến trúc transformer. Với kiến trúc transformer, các mũi tên cho thấy những token mà decoder attend đến khi sinh từng output token.*

Vaswani et al. (2017) giải quyết hai vấn đề của seq2seq. Thứ nhất, decoder seq2seq thuần chỉ dùng hidden state cuối cùng của đầu vào để sinh output token. Nói trực quan, việc này giống như trả lời câu hỏi về một cuốn sách chỉ bằng bản tóm tắt sách. Điều này giới hạn chất lượng đầu ra được sinh. Thứ hai, việc dùng RNN làm encoder và decoder nghĩa là cả xử lý đầu vào lẫn sinh đầu ra đều diễn ra tuần tự, khiến nó chậm với chuỗi dài. Nếu đầu vào dài 200 token, seq2seq phải chờ từng input token xử lý xong rồi mới chuyển sang token kế tiếp.[6]

Kiến trúc transformer giải quyết cả hai vấn đề bằng attention mechanism. Attention mechanism cho phép model cân nhắc tầm quan trọng của từng input token khi sinh mỗi output token. Việc này giống như trả lời câu hỏi bằng cách tra bất kỳ trang nào trong cuốn sách. Nửa dưới của Hình 2-4 minh họa đơn giản hóa kiến trúc transformer.

> **Lưu ý**
>
> Dù attention mechanism thường được gắn với transformer model, nó đã được giới thiệu ba năm trước bài báo transformer. Attention mechanism cũng có thể dùng với các kiến trúc khác. Google đã dùng attention mechanism với kiến trúc seq2seq của họ vào năm 2016 cho model GNMT (Google Neural Machine Translation). Tuy nhiên, phải đến khi bài báo transformer cho thấy attention mechanism có thể dùng mà không cần RNN thì nó mới bùng nổ.[7]

Kiến trúc transformer bỏ hẳn RNN. Với transformer, các input token có thể được xử lý song song, tăng tốc đáng kể việc xử lý đầu vào. Tuy transformer đã loại bỏ nút thắt tuần tự ở đầu vào, các autoregressive language model dựa trên transformer vẫn còn nút thắt tuần tự ở đầu ra.

Do đó, inference của language model dựa trên transformer gồm hai bước:

- **Prefill**: Model xử lý các input token song song. Bước này tạo ra trạng thái trung gian cần thiết để sinh output token đầu tiên. Trạng thái trung gian này bao gồm các key vector và value vector của mọi input token.
- **Decode**: Model sinh từng output token một.

Như sẽ tìm hiểu sau ở Chương 9, tính song song hóa được của prefill và tính tuần tự của decode cùng thúc đẩy nhiều kỹ thuật tối ưu nhằm làm cho inference của language model rẻ hơn và nhanh hơn.

**Attention mechanism**

Trái tim của kiến trúc transformer là attention mechanism. Cần hiểu cơ chế này để hiểu cách transformer model hoạt động. Bên dưới, attention mechanism sử dụng key vector, value vector và query vector:

- Query vector (Q) biểu diễn trạng thái hiện tại của decoder ở mỗi bước decode. Vẫn dùng ví dụ tóm tắt sách, có thể hình dung query vector như người đang tìm thông tin để viết bản tóm tắt.
- Mỗi key vector (K) đại diện cho một token trước đó. Nếu mỗi token trước đó là một trang sách, mỗi key vector giống như số trang. Lưu ý rằng tại một bước decode nhất định, các token trước đó bao gồm cả input token lẫn các token đã sinh.
- Mỗi value vector (V) biểu diễn giá trị thực của một token trước đó, do model học được. Mỗi value vector giống như nội dung của trang.

Attention mechanism tính mức độ attention dành cho một input token bằng cách thực hiện [*dot product*](https://en.wikipedia.org/wiki/Dot_product) (tích vô hướng) giữa query vector và key vector của token đó. Điểm cao nghĩa là model sẽ dùng nhiều nội dung của trang đó (value vector của nó) hơn khi viết bản tóm tắt sách. Hình 2-5 minh họa attention mechanism với các key, value và query vector. Trong hình này, query vector đang tìm thông tin từ các token trước đó `How, are, you, ?, ¿` để sinh token kế tiếp.

![Hình 2-5. Ví dụ về attention mechanism khi hoạt động.](images/02-understanding-foundation-models/fig-05.png)

*Hình 2-5. Ví dụ về attention mechanism khi hoạt động, đặt cạnh hình minh họa tổng quan của nó trong bài báo transformer nổi tiếng “Attention Is All You Need” (Vaswani et al., 2017).*

Vì mỗi token trước đó đều có một key vector và value vector tương ứng, chuỗi càng dài thì càng nhiều key vector và value vector phải tính và lưu. Đây là một lý do khiến việc mở rộng context length cho transformer model khó đến vậy. Cách tính và lưu key vector và value vector hiệu quả sẽ được nhắc lại ở Chương 7 và 9.

Hãy xem hàm attention hoạt động thế nào. Với đầu vào `x`, các key, value và query vector được tính bằng cách áp các ma trận key, value và query lên đầu vào. Gọi `W`**K**, `W`**V** và `W`**Q** lần lượt là các ma trận key, value và query. Các key, value và query vector được tính như sau:

```text
K = xWK
V = xWV
Q = xWQ
```

Các ma trận query, key và value có chiều tương ứng với hidden dimension của model. Ví dụ, trong Llama 2-7B ([Touvron et al., 2023](https://arxiv.org/abs/2307.09288)), kích thước hidden dimension của model là 4096, nghĩa là mỗi ma trận này có chiều `4096` × `4096`. Mỗi vector `K`, `V`, `Q` thu được có chiều `4096`.[8]

Attention mechanism gần như luôn là multi-headed (nhiều head). Nhiều head cho phép model đồng thời attend đến các nhóm token trước đó khác nhau. Với multi-headed attention, các query, key và value vector được tách thành các vector nhỏ hơn, mỗi cái ứng với một attention head. Trong trường hợp Llama 2-7B, vì có `32` attention head, mỗi vector `K`, `V`, `Q` sẽ được tách thành `32` vector có chiều `128`. Đó là vì `4096 / 32 = 128`.

Attention(Q, K, V) = softmax(QKᵀ / √d) V

Đầu ra của tất cả attention head sau đó được nối lại (concatenate). Một ma trận output projection được dùng để áp thêm một phép biến đổi lên đầu ra đã nối này trước khi nó được đưa vào bước tính toán tiếp theo của model. Ma trận output projection có cùng chiều với hidden dimension của model.

**Transformer block**

Ta đã bàn về cách attention hoạt động, giờ hãy xem nó được dùng trong model ra sao. Một kiến trúc transformer gồm nhiều transformer block. Nội dung chính xác của block khác nhau giữa các model, nhưng nói chung, mỗi transformer block chứa attention module và MLP (multi-layer perceptron) module:

- **Attention module**: Mỗi attention module gồm bốn weight matrix (ma trận trọng số): query, key, value và output projection.
- **MLP module**: Một MLP module gồm các linear layer được ngăn cách bởi các *nonlinear activation function* (hàm kích hoạt phi tuyến). Mỗi linear layer là một weight matrix dùng cho các phép biến đổi tuyến tính, còn activation function cho phép các linear layer học được các pattern phi tuyến. Linear layer còn được gọi là feedforward layer.<br>Các hàm phi tuyến thường gặp là ReLU, tức Rectified Linear Unit ([Agarap, 2018](https://arxiv.org/abs/1803.08375)), và GELU ([Hendrycks and Gimpel, 2016](https://arxiv.org/abs/1606.08415)), lần lượt được GPT-2 và GPT-3 sử dụng. Các action function rất đơn giản.[9] Ví dụ, ReLU chỉ làm mỗi việc đổi các giá trị âm thành 0. Về mặt toán học, nó được viết là:<br>ReLU(x) = max(0, x)

Số transformer block trong một transformer model thường được gọi là số layer của model đó. Một language model dựa trên transformer còn được trang bị thêm một module trước và sau tất cả các transformer block:

- **Embedding module trước các transformer block**: Module này gồm embedding matrix và positional embedding matrix, lần lượt chuyển token và vị trí của chúng thành các embedding vector. Hiểu đơn giản, số chỉ số vị trí quyết định context length tối đa của model. Ví dụ, nếu model theo dõi 2.048 vị trí, context length tối đa của nó là 2.048. Tuy nhiên, có những kỹ thuật tăng context length của model mà không tăng số chỉ số vị trí.
- **Output layer sau các transformer block**: Module này ánh xạ các vector đầu ra của model thành xác suất token, dùng để sample đầu ra của model (bàn trong phần “Sampling”). Module này thường gồm một ma trận, còn gọi là *unembedding layer*. Một số người gọi output layer là *head* của model, vì đó là layer cuối cùng của model trước khi sinh đầu ra.

Hình 2-6 minh họa kiến trúc của một transformer model. Kích thước của transformer model được quyết định bởi chiều của các khối cấu thành. Một số giá trị quan trọng là:

- Dimension của model quyết định kích thước của các ma trận key, query, value và output projection trong transformer block.
- Số transformer block.
- Dimension của feedforward layer.
- Kích thước vocabulary.

![Hình 2-6. Minh họa thành phần weight của một transformer model.](images/02-understanding-foundation-models/fig-06.png)

*Hình 2-6. Minh họa thành phần weight của một transformer model.*

Các giá trị dimension lớn hơn cho kích thước model lớn hơn. Bảng 2-4 cho thấy các giá trị dimension này của những model Llama 2 ([Touvron et al., 2023](https://arxiv.org/abs/2307.09288)) và Llama 3 ([Dubey et al., 2024](https://arxiv.org/abs/2407.21783)) khác nhau. Lưu ý rằng tuy context length tăng ảnh hưởng đến memory footprint của model, nó không ảnh hưởng đến tổng số parameter của model.

**Bảng 2-4. Các giá trị dimension của những model Llama khác nhau.**

| **Model** | **Số transformer block** | **Model dim** | **Feedforward dim** | **Vocab size** | **Context length** |
|---|---|---|---|---|---|
| Llama 2-7B | 32 | 4.096 | 11.008 | 32K | 4K |
| Llama 2-13B | 40 | 5.120 | 13.824 | 32K | 4K |
| Llama 2-70B | 80 | 8.192 | 22.016 | 32K | 4K |
| Llama 3-7B | 32 | 4.096 | 14.336 | 128K | 128K |
| Llama 3-70B | 80 | 8.192 | 28.672 | 128K | 128K |
| Llama 3-405B | 126 | 16.384 | 53.248 | 128K | 128K |

#### Các kiến trúc model khác

Tuy transformer model đang thống trị, nó không phải kiến trúc duy nhất. Kể từ khi [AlexNet](https://oreil.ly/1spG5) làm sống lại sự quan tâm đến deep learning năm 2012, nhiều kiến trúc đã lên rồi xuống mốt. Seq2seq ở tâm điểm chú ý trong bốn năm (2014–2018). [GAN](https://arxiv.org/abs/1406.2661) (generative adversarial network) thu hút trí tưởng tượng chung lâu hơn một chút (2014–2019). So với các kiến trúc trước nó, transformer bám trụ rất lâu. Nó đã tồn tại từ năm 2017.[10] Bao lâu nữa thì có thứ gì tốt hơn xuất hiện?

Phát triển một kiến trúc mới vượt qua transformer không hề dễ.[11] Transformer đã được tối ưu rất mạnh từ năm 2017. Một kiến trúc mới muốn thay thế transformer sẽ phải hoạt động được ở quy mô mà người ta quan tâm, trên phần cứng mà người ta quan tâm.[12]

Tuy nhiên, vẫn có hy vọng. Trong khi các model dựa trên transformer đang thống trị, tại thời điểm viết sách, một số kiến trúc thay thế đang dần có chỗ đứng.

Một model phổ biến là [RWKV](https://github.com/BlinkDL/RWKV-LM) (Peng et al., 2023), một model dựa trên RNN có thể song song hóa khi huấn luyện. Do bản chất là RNN, về lý thuyết, nó không bị giới hạn context length như các model dựa trên transformer. Tuy nhiên, trong thực tế, không bị giới hạn context length không bảo đảm hiệu năng tốt với context dài.

Mô hình hóa chuỗi dài vẫn là một thách thức cốt lõi khi phát triển LLM. Một kiến trúc cho thấy nhiều hứa hẹn về trí nhớ tầm xa là SSM (state space model) ([Gu et al., 2021a](https://arxiv.org/abs/2110.13985)). Từ khi kiến trúc này được giới thiệu năm 2021, nhiều kỹ thuật đã ra đời để làm nó hiệu quả hơn, xử lý chuỗi dài tốt hơn và scale được lên kích thước model lớn hơn. Dưới đây là một vài kỹ thuật như vậy, để minh họa sự tiến hóa của một kiến trúc mới:

- *S4*, giới thiệu trong “Efficiently Modeling Long Sequences with Structured State Spaces” ([Gu et al., 2021b](https://arxiv.org/abs/2111.00396)), được phát triển để làm SSM hiệu quả hơn.
- *H3*, giới thiệu trong “Hungry Hungry Hippos: Towards Language Modeling with State Space Models” ([Fu et al., 2022](https://arxiv.org/abs/2212.14052)), đưa vào một cơ chế cho phép model nhớ lại các token đầu và so sánh token giữa các chuỗi. Mục đích của cơ chế này giống với attention mechanism trong kiến trúc transformer, nhưng hiệu quả hơn.
- *Mamba*, giới thiệu trong “Mamba: Linear-Time Sequence Modeling with Selective State Spaces” ([Gu and Dao, 2023](https://oreil.ly/n7wYO)), scale SSM lên ba tỷ parameter. Về mô hình hóa ngôn ngữ, Mamba-3B vượt các transformer cùng kích thước và ngang với transformer lớn gấp đôi. Các tác giả cũng cho thấy khối lượng tính toán inference của Mamba tăng tuyến tính theo độ dài chuỗi (so với tăng bậc hai của transformer). Hiệu năng của nó cải thiện trên dữ liệu thực với chuỗi dài đến cả triệu.
- *Jamba*, giới thiệu trong “Jamba: A Hybrid Transformer–Mamba Language Model” ([Lieber et al., 2024](https://arxiv.org/abs/2403.19887)), đan xen các block transformer và layer Mamba để scale SSM lên xa hơn nữa. Các tác giả phát hành một model mixture-of-experts với [tổng cộng 52B parameter khả dụng](https://oreil.ly/uyiBH) (12B parameter active) được thiết kế để vừa trong một GPU 80 GB. Jamba cho hiệu năng mạnh trên các benchmark language model tiêu chuẩn và các đánh giá long context với context length lên đến 256K token. Nó cũng có memory footprint nhỏ so với transformer thuần.

Hình 2-7 minh họa các block transformer, Mamba và Jamba.

Tuy phát triển một kiến trúc vượt transformer là thách thức, nhưng vì transformer có nhiều hạn chế, có rất nhiều động lực để làm việc đó. Nếu một kiến trúc khác thực sự vượt qua transformer, một số kỹ thuật model adaptation bàn trong sách này có thể thay đổi. Tuy nhiên, cũng như việc chuyển từ ML engineering sang AI engineering vẫn giữ nguyên nhiều thứ, thay đổi kiến trúc model bên dưới sẽ không làm đổi các cách tiếp cận căn bản.

![Hình 2-7. Minh họa các layer transformer, Mamba và Jamba.](images/02-understanding-foundation-models/fig-07.png)

*Hình 2-7. Minh họa các layer transformer, Mamba và Jamba. Hình phỏng theo “Jamba: A Hybrid Transformer–Mamba Language Model” (Lieber et al., 2024).*

### Kích thước model

Phần lớn tiến bộ của AI những năm gần đây có thể quy cho việc kích thước model tăng lên. Khó mà nói về foundation model mà không nói đến số parameter của chúng. Số parameter thường được gắn ở cuối tên model. Ví dụ, Llama-13B chỉ phiên bản Llama, một họ model do Meta phát triển, có 13 tỷ parameter.

Nói chung, tăng parameter của model làm tăng khả năng học của nó, cho ra model tốt hơn. Với hai model cùng họ, model 13 tỷ parameter nhiều khả năng làm tốt hơn hẳn model 7 tỷ parameter.

> **Lưu ý**
>
> Khi cộng đồng hiểu rõ hơn cách huấn luyện model lớn, các model thế hệ mới thường vượt các model thế hệ cũ cùng kích thước. Ví dụ, [Llama 3-8B (2024)](https://arxiv.org/abs/2407.21783) vượt cả [Llama 2-70B (2023)](https://arxiv.org/abs/2307.09288) trên benchmark MMLU.

Số parameter giúp ta ước lượng tài nguyên tính toán cần để huấn luyện và chạy model. Ví dụ, nếu model có 7 tỷ parameter, mỗi parameter được lưu bằng 2 byte (16 bit), ta tính được GPU memory cần để chạy inference với model này ít nhất là 14 tỷ byte (14 GB).[13]

Số parameter có thể gây hiểu lầm nếu model là *sparse* (thưa). Một sparse model có tỷ lệ lớn các parameter bằng không. Một model 7B parameter thưa 90% chỉ có 700 triệu parameter khác không. Sparsity cho phép lưu trữ và tính toán dữ liệu hiệu quả hơn. Điều này nghĩa là một sparse model lớn có thể cần ít compute hơn một dense model (model dày) nhỏ.

Một loại sparse model trở nên phổ biến trong những năm gần đây là mixture-of-experts (MoE) ([Shazeer et al., 2017](https://arxiv.org/abs/1701.06538)). Một model MoE được chia thành các nhóm parameter khác nhau, mỗi nhóm là một *expert* (chuyên gia). Chỉ một tập con các expert *active* (được dùng) để xử lý mỗi token.

Ví dụ, [Mixtral 8x7B](https://oreil.ly/VvXbu) là hỗn hợp tám expert, mỗi expert bảy tỷ parameter. Nếu không có hai expert nào dùng chung parameter, nó sẽ có 8 × 7 tỷ = 56 tỷ parameter. Tuy nhiên, do một số parameter được dùng chung, nó chỉ có 46,7 tỷ parameter.

Ở mỗi layer, với mỗi token, chỉ có hai expert active. Điều này nghĩa là chỉ 12,9 tỷ parameter active cho mỗi token. Tuy model này có 46,7 tỷ parameter, chi phí và tốc độ của nó bằng một model 12,9 tỷ parameter.

Một model lớn hơn cũng có thể kém hơn model nhỏ hơn nếu nó không được huấn luyện trên đủ dữ liệu. Hãy hình dung một model 13B parameter được huấn luyện trên một dataset chỉ gồm một câu: “I like pineapples.” Model này sẽ kém hơn nhiều so với một model nhỏ hơn nhiều được huấn luyện trên nhiều dữ liệu hơn.

Khi bàn về kích thước model, cần xét cả kích thước dữ liệu mà nó được huấn luyện. Với hầu hết model, kích thước dataset được đo bằng số training sample. Ví dụ, Flamingo của Google ([Alayrac et al., 2022](https://arxiv.org/abs/2204.14198)) được huấn luyện bằng bốn dataset, trong đó một dataset có 1,8 tỷ cặp (ảnh, văn bản) và một dataset có 312 triệu cặp (ảnh, văn bản).

Với language model, một training sample có thể là một câu, một trang Wikipedia, một cuộc trò chuyện, hay một cuốn sách. Một cuốn sách đáng giá hơn một câu rất nhiều, nên số training sample không còn là thước đo tốt cho kích thước dataset. Thước đo tốt hơn là số token trong dataset.

Số token cũng không phải thước đo hoàn hảo, vì các model khác nhau có thể có quy trình tokenization khác nhau, khiến cùng một dataset có số token khác nhau với các model khác nhau. Sao không dùng luôn số từ hay số chữ cái? Vì token là đơn vị mà model thao tác trên đó, biết số token trong dataset giúp ta đo được model có thể học được bao nhiêu từ dữ liệu đó.

Tại thời điểm viết sách, LLM được huấn luyện bằng các dataset cỡ hàng nghìn tỷ token. Meta dùng các dataset ngày càng lớn để huấn luyện các model Llama của họ:

- 1,4 nghìn tỷ token cho [Llama 1](https://arxiv.org/abs/2302.13971)
- 2 nghìn tỷ token cho [Llama 2](https://arxiv.org/abs/2307.09288)
- 15 nghìn tỷ token cho [Llama 3](https://oreil.ly/vfSQw)

Dataset mã nguồn mở RedPajama-v2 của Together có [30 nghìn tỷ token](https://oreil.ly/SfB4g). Con số này tương đương 450 triệu cuốn sách[14] hay gấp 5.400 lần kích thước Wikipedia. Tuy nhiên, vì RedPajama-v2 gồm nội dung không chọn lọc, lượng dữ liệu chất lượng cao thấp hơn nhiều.

*Số token trong dataset của model không giống số training token của nó.* Số training token đo số token mà model được huấn luyện trên đó. Nếu một dataset chứa 1 nghìn tỷ token và model được huấn luyện trên dataset đó trong hai epoch (một *epoch* là một lượt đi qua toàn bộ dataset), số training token là 2 nghìn tỷ.[15] Xem Bảng 2-5 để biết ví dụ về số training token của các model có số parameter khác nhau.

**Bảng 2-5. Ví dụ về số training token của các model có số parameter khác nhau. Nguồn: “Training Compute-Optimal Large Language Models” ([DeepMind, 2022](https://oreil.ly/A3K90)).**

| **Model** | **Kích thước (số parameter)** | **Training token** |
|---|---|---|
| LaMDA (Thoppilan et al., 2022) | 137 tỷ | 168 tỷ |
| GPT-3 (Brown et al., 2020) | 175 tỷ | 300 tỷ |
| Jurassic (Lieber et al., 2021) | 178 tỷ | 300 tỷ |
| Gopher (Rae et al., 2021) | 280 tỷ | 300 tỷ |
| MT-NLG 530B (Smith et al., 2022) | 530 tỷ | 270 tỷ |
| Chinchilla | 70 tỷ | 1.4 nghìn tỷ |

> **Lưu ý**
>
> Tuy phần này tập trung vào quy mô dữ liệu, số lượng không phải điều duy nhất quan trọng. Chất lượng dữ liệu và độ đa dạng dữ liệu cũng quan trọng. Số lượng, chất lượng và độ đa dạng là ba mục tiêu vàng cho dữ liệu huấn luyện. Chúng được bàn thêm ở Chương 8.

Pre-training model lớn đòi hỏi compute. Một cách đo lượng compute cần thiết là xét số lượng máy, ví dụ GPU, CPU và TPU. Tuy nhiên, các máy khác nhau có năng lực và chi phí rất khác nhau. Một GPU NVIDIA A10 khác với GPU NVIDIA H100 và khác với bộ xử lý Intel Core Ultra.

Một đơn vị chuẩn hóa hơn cho yêu cầu compute của model là *FLOP*, hay *floating point operation* (phép toán dấu phẩy động). FLOP đo số phép toán dấu phẩy động được thực hiện cho một task nhất định. Ví dụ, model PaLM-2 lớn nhất của Google được huấn luyện bằng 10²² FLOPs ([Chowdhery et al., 2022](https://arxiv.org/abs/2204.02311)). GPT-3-175B được huấn luyện bằng 3,14 × 10²³ FLOPs ([Brown et al., 2020](https://arxiv.org/abs/2005.14165)).

*Dạng số nhiều của FLOP, là FLOPs, thường bị nhầm với FLOP/s, số phép toán dấu phẩy động mỗi giây.* FLOPs đo yêu cầu compute của một task, còn FLOP/s đo hiệu năng đỉnh của một máy. Ví dụ, một GPU NVIDIA H100 NVL có thể đạt tối đa [60 TeraFLOP/s](https://oreil.ly/HcFYz): 6 × 10¹³ FLOPs mỗi giây hay 5,2 × 10¹⁸ FLOPs mỗi ngày.[16]

> **Cảnh báo**
>
> Hãy để ý các ký hiệu dễ gây nhầm lẫn. FLOP/s thường được viết là FLOPS, trông giống FLOPs. Để tránh nhầm, một số công ty, trong đó có OpenAI, dùng FLOP/s-day thay cho FLOPs để đo yêu cầu compute:

```text
1 FLOP/s-day = 60 × 60 × 24 = 86,400 FLOPs
```

> Cuốn sách này dùng FLOPs để đếm số phép toán dấu phẩy động và FLOP/s cho số FLOPs mỗi giây.

Giả sử bạn có 256 chiếc H100. Nếu dùng được chúng ở công suất tối đa và không mắc lỗi huấn luyện nào, bạn sẽ mất (3.14 × 10²³) / (256 × 5.2 × 10¹⁸) = ~236 ngày, tức khoảng 7,8 tháng, để huấn luyện GPT-3-175B.

Tuy nhiên, khó có chuyện bạn dùng được máy ở công suất đỉnh mọi lúc. Utilization đo phần công suất compute tối đa mà bạn dùng được. Mức nào được xem là utilization tốt tùy thuộc vào model, workload và phần cứng. Nhìn chung, nếu đạt được một nửa hiệu năng quảng cáo, tức utilization 50%, là bạn đang làm ổn. Trên 70% utilization được xem là tuyệt vời. Đừng để quy tắc này ngăn bạn đạt utilization cao hơn nữa. Chương 9 bàn chi tiết hơn về các hardware metric và utilization.

Ở utilization 70% và giá $2/giờ cho một H100,[17] huấn luyện GPT-3-175B sẽ tốn hơn 4 triệu đô:

```text
$2/H100/hour × 256 H100 × 24 hours × 256 days / 0.7 = $4,142,811.43
```

> **Mẹo**
>
> Tóm lại, ba con số báo hiệu quy mô của model:
>
> - Số parameter, là chỉ số đại diện cho khả năng học của model.
> - Số token mà model được huấn luyện trên đó, là chỉ số đại diện cho lượng model đã học.
> - Số FLOPs, là chỉ số đại diện cho chi phí huấn luyện.

> **Inverse scaling**
>
> Ta đã giả định model càng lớn càng tốt. Có kịch bản nào mà model lớn hơn lại làm tệ hơn không? Năm 2022, Anthropic phát hiện một điều trái trực giác: huấn luyện alignment nhiều hơn (bàn trong phần “Post-Training”) lại dẫn đến model align kém hơn với sở thích con người ([Perez et al., 2022](https://arxiv.org/abs/2212.09251)). Theo bài báo của họ, các model được huấn luyện để align hơn “có nhiều khả năng hơn hẳn thể hiện các quan điểm chính trị cụ thể (ủng hộ quyền sở hữu súng và nhập cư) và quan điểm tôn giáo (Phật giáo), tự nhận là có trải nghiệm ý thức và giá trị đạo đức của bản thân, và mong muốn không bị tắt.”

Năm 2023, một nhóm nhà nghiên cứu, chủ yếu từ New York University, khởi xướng [Inverse Scaling Prize](https://arxiv.org/abs/2306.09479) để tìm những task mà language model lớn hơn làm tệ hơn. Họ treo thưởng $5.000 cho mỗi giải ba, $20.000 cho mỗi giải nhì, và $100.000 cho một giải nhất. Họ nhận được tổng cộng 99 bài dự thi, trong đó 11 bài được trao giải ba. Họ phát hiện rằng language model lớn hơn đôi khi (chỉ đôi khi) làm tệ hơn ở các task đòi hỏi ghi nhớ và các task có prior mạnh. Tuy nhiên, họ không trao giải nhì hay giải nhất nào, vì dù các task được gửi cho thấy lỗi trên một test set nhỏ, không task nào chứng minh được lỗi trong thế giới thực.

#### Scaling law: Xây dựng model compute-optimal

Tôi hy vọng phần trước đã thuyết phục bạn ba điều:

1. Hiệu năng model phụ thuộc vào kích thước model và kích thước dataset.
2. Model lớn hơn và dataset lớn hơn đòi hỏi nhiều compute hơn.
3. Compute tốn tiền.

Trừ khi bạn có tiền vô hạn, lập ngân sách là việc thiết yếu. Bạn không muốn bắt đầu với một kích thước model lớn tùy ý rồi xem nó tốn bao nhiêu. Bạn bắt đầu với ngân sách (bạn muốn chi bao nhiêu tiền) rồi tính ra hiệu năng model tốt nhất mà bạn đủ khả năng chi trả. Vì compute thường là yếu tố giới hạn (hạ tầng compute không chỉ đắt mà còn khó thiết lập), các đội thường bắt đầu với một ngân sách compute. Với một lượng FLOPs cố định, kích thước model và kích thước dataset nào sẽ cho hiệu năng tốt nhất? Một model đạt được hiệu năng tốt nhất với một ngân sách compute cố định là *compute-optional*.

Với một ngân sách compute, quy tắc giúp tính kích thước model và kích thước dataset tối ưu được gọi là Chinchilla *scaling law*, được đề xuất trong bài báo Chinchilla [“Training Compute-Optimal Large Language Models”](https://arxiv.org/abs/2203.15556) (DeepMind, 2022). Để nghiên cứu quan hệ giữa kích thước model, kích thước dataset, ngân sách compute và hiệu năng model, các tác giả đã huấn luyện 400 language model từ 70 triệu đến hơn 16 tỷ parameter trên 5 đến 500 tỷ token. Họ phát hiện rằng để huấn luyện compute-optimal, số training token cần xấp xỉ 20 lần kích thước model. Điều này nghĩa là một model 3B parameter cần khoảng 60B training token. Kích thước model và số training token nên được scale như nhau: cứ mỗi lần kích thước model tăng gấp đôi, số training token cũng nên tăng gấp đôi.

Ta đã đi một chặng đường dài kể từ thời quá trình huấn luyện được đối xử như giả kim thuật. Hình 2-8 cho thấy ta có thể dự đoán không chỉ số parameter và token tối ưu cho mỗi ngân sách FLOP mà cả training loss kỳ vọng từ các thiết lập đó (giả sử ta làm đúng).

Phép tính compute-optimal này giả định chi phí thu thập dữ liệu rẻ hơn nhiều so với chi phí compute. Chính bài báo Chinchilla đó cũng đề xuất một phép tính khác cho trường hợp chi phí dữ liệu huấn luyện đáng kể.

![Hình 2-8. Đồ thị quan hệ giữa training loss, số parameter, FLOPs và số training token.](images/02-understanding-foundation-models/fig-08.png)

*Hình 2-8. Đồ thị biểu diễn quan hệ giữa training loss, số parameter của model, FLOPs và số training token. Nguồn: “Training Compute-Optional Large Language Models” (DeepMind, 2022).*

Scaling law được phát triển cho dense model huấn luyện chủ yếu trên dữ liệu do con người tạo ra. Điều chỉnh phép tính này cho sparse model, chẳng hạn model mixture-of-expert, và cho synthetic data là một hướng nghiên cứu đang sôi động.

Scaling law tối ưu chất lượng model với một ngân sách compute. Tuy nhiên, cần nhớ rằng với production, chất lượng model không phải là tất cả. Một số model, đáng chú ý nhất là Llama, có hiệu năng chưa tối ưu nhưng khả dụng hơn. Với ngân sách compute của mình, các tác giả Llama có thể đã chọn model lớn hơn, sẽ làm tốt hơn, nhưng họ chọn model nhỏ hơn. Model nhỏ dễ làm việc hơn và chạy inference rẻ hơn, điều giúp model của họ được dùng rộng rãi hơn. [Sardana et al. (2023)](https://arxiv.org/abs/2401.00448) đã sửa đổi Chinchilla scaling law để tính số parameter LLM và kích thước dữ liệu pre-training tối ưu có tính đến nhu cầu inference này.

Về chủ đề hiệu năng model với một ngân sách compute, đáng lưu ý là chi phí để đạt một mức hiệu năng model nhất định đang giảm. Ví dụ, trên dataset ImageNet, chi phí để đạt độ chính xác 93% đã giảm một nửa từ 2019 đến 2021, theo [*Artificial Intelligence Index Report 2022*](https://oreil.ly/oq-LE) [(Stanford University HAI)](https://oreil.ly/oq-LE).

*Tuy chi phí cho cùng một hiệu năng model đang giảm, chi phí để cải thiện hiệu năng model vẫn cao.* Tương tự thách thức ở chặng cuối (last mile) đã bàn ở Chương 1, cải thiện độ chính xác của model từ 90 lên 95% đắt hơn từ 85 lên 90%. Như bài báo của Meta [“Beyond Neural Scaling Laws: Beating Power Law Scaling via Data Pruning”](https://oreil.ly/kO41d) đã chỉ ra, điều này nghĩa là một model có tỷ lệ lỗi 2% có thể cần nhiều dữ liệu, compute hoặc năng lượng hơn cả một bậc độ lớn so với model có tỷ lệ lỗi 3%.

Trong mô hình hóa ngôn ngữ, giảm cross entropy loss từ khoảng 3,4 xuống 2,8 nats đòi hỏi dữ liệu huấn luyện nhiều hơn 10 lần. Cross entropy và các đơn vị của nó, bao gồm nats, được bàn ở Chương 3. Với các model vision lớn, tăng số training sample từ 1 tỷ lên 2 tỷ chỉ giúp độ chính xác trên ImageNet tăng vài điểm phần trăm.

Tuy nhiên, những thay đổi hiệu năng nhỏ trong loss của mô hình hóa ngôn ngữ hay độ chính xác ImageNet có thể dẫn đến khác biệt lớn về chất lượng của ứng dụng phía sau. Nếu bạn chuyển từ model có cross-entropy loss 3,4 sang model có loss 2,8, bạn sẽ nhận ra khác biệt.

#### Scaling extrapolation

Hiệu năng của model phụ thuộc rất nhiều vào giá trị các *hyperparameter* của nó. Khi làm việc với model nhỏ, thông lệ là huấn luyện model nhiều lần với các bộ hyperparameter khác nhau rồi chọn model tốt nhất. Tuy nhiên, với model lớn thì điều này hiếm khi khả thi, vì huấn luyện một lần đã đủ ngốn tài nguyên.

> **Parameter so với hyperparameter**
>
> Parameter là thứ model học được trong quá trình huấn luyện. Hyperparameter do người dùng đặt để cấu hình model và kiểm soát cách model học. Hyperparameter để cấu hình model gồm số layer, model dimension và kích thước vocabulary. Hyperparameter để kiểm soát cách model học gồm batch size, số epoch, learning rate, phương sai khởi tạo theo từng layer, v.v.

Điều này nghĩa là với nhiều model, bạn có thể chỉ có một cơ hội duy nhất để chọn đúng bộ hyperparameter. Vì vậy, *scaling extrapolation* (còn gọi là *hyperparameter transferring*) đã nổi lên như một nhánh nghiên cứu nhằm dự đoán, cho model lớn, hyperparameter nào sẽ cho hiệu năng tốt nhất. Cách tiếp cận hiện tại là nghiên cứu tác động của hyperparameter trên các model có kích thước khác nhau, thường nhỏ hơn nhiều so với kích thước model đích, rồi ngoại suy xem các hyperparameter này sẽ hoạt động ra sao ở kích thước model đích.[18] Một [bài báo năm 2022](https://oreil.ly/sHwbw) của Microsoft và OpenAI cho thấy có thể chuyển hyperparameter từ model 40M sang model 6,7B.

Scaling extrapolation vẫn là một chủ đề ngách, vì ít người có kinh nghiệm và nguồn lực để nghiên cứu việc huấn luyện model lớn. Nó cũng khó làm do số lượng hyperparameter quá nhiều và cách chúng tương tác với nhau. Nếu có mười hyperparameter, bạn phải nghiên cứu 1.024 tổ hợp hyperparameter. Bạn phải nghiên cứu từng hyperparameter riêng lẻ, rồi từng hai cái cùng nhau, từng ba cái cùng nhau, và cứ thế.

Ngoài ra, emergent ability (khả năng nổi trội) ([Wei et al., 2022](https://arxiv.org/abs/2206.07682)) làm cho phép ngoại suy kém chính xác hơn. Emergent ability là những khả năng chỉ xuất hiện ở quy mô lớn, có thể không quan sát được trên model nhỏ huấn luyện trên dataset nhỏ. Để tìm hiểu thêm về scaling extrapolation, hãy xem bài blog xuất sắc này: “On the Difficulty of Extrapolation with NN Scaling” ([Luke Metz, 2022](https://oreil.ly/kuG3J)).

#### Các nút thắt khi scaling

Cho đến nay, mỗi bậc độ lớn tăng thêm của kích thước model đều dẫn đến hiệu năng model tăng. GPT-2 có số parameter nhiều hơn GPT-1 một bậc độ lớn (1,5 tỷ so với 117 triệu). GPT-3 nhiều hơn GPT-2 hai bậc độ lớn (175 tỷ so với 1,5 tỷ). Điều này nghĩa là kích thước model đã tăng ba bậc độ lớn từ 2018 đến 2021. Tăng thêm ba bậc độ lớn nữa sẽ cho ra các model 100 nghìn tỷ parameter.[19]

Kích thước model còn tăng được thêm bao nhiêu bậc độ lớn? Liệu có điểm nào mà hiệu năng model chững lại bất kể kích thước không? Tuy khó trả lời các câu hỏi này, đã có hai nút thắt thấy rõ đối với scaling: dữ liệu huấn luyện và điện.

Foundation model dùng nhiều dữ liệu đến mức có mối lo thực tế rằng ta sẽ cạn dữ liệu internet trong vài năm tới. Tốc độ tăng kích thước training dataset nhanh hơn nhiều so với tốc độ dữ liệu mới được tạo ra ([Villalobos et al., 2022](https://arxiv.org/abs/2211.04325)), như minh họa trong Hình 2-9. *Nếu bạn từng đăng bất cứ thứ gì lên internet, bạn nên giả định rằng nó đã hoặc sẽ được đưa vào dữ liệu huấn luyện của một số language model,* dù bạn có đồng ý hay không. Điều này giống như khi bạn đăng gì đó lên internet, bạn nên biết trước là nó sẽ được Google index.

![Hình 2-9. Dự phóng xu hướng lịch sử của kích thước training dataset và lượng dữ liệu sẵn có.](images/02-understanding-foundation-models/fig-09.png)

*Hình 2-9. Dự phóng xu hướng lịch sử của kích thước training dataset và lượng dữ liệu sẵn có. Nguồn: Villalobos et al., 2024.*

Một số người đang tận dụng thực tế này để cài dữ liệu họ muốn vào dữ liệu huấn luyện của các model tương lai. Họ làm vậy đơn giản bằng cách đăng văn bản mình muốn lên internet, hy vọng nó sẽ tác động để các model tương lai sinh ra những phản hồi họ mong muốn. Kẻ xấu cũng có thể tận dụng cách này cho prompt injection attack, như bàn ở Chương 5.

> **Lưu ý**
>
> Một câu hỏi nghiên cứu còn bỏ ngỏ là làm sao khiến model quên thông tin cụ thể mà nó đã học trong lúc huấn luyện. Hãy hình dung bạn đăng một bài blog rồi sau đó xóa đi. Nếu bài blog đó đã nằm trong dữ liệu huấn luyện của model, model vẫn có thể tái tạo nội dung bài. Kết quả là người ta có thể truy cập nội dung đã gỡ mà không có sự đồng ý của bạn.

Thêm vào đó, internet đang nhanh chóng tràn ngập dữ liệu do AI model sinh ra. Nếu các công ty tiếp tục dùng dữ liệu internet để huấn luyện model tương lai, các model mới này sẽ được huấn luyện một phần trên dữ liệu do AI sinh. Tháng 12 năm 2023, Grok, một model do X huấn luyện, bị phát hiện từ chối một yêu cầu với lý do nó đi ngược chính sách use case của OpenAI. Điều này khiến một số người suy đoán rằng Grok được huấn luyện bằng đầu ra của ChatGPT. [Igor Babuschkin, một nhà phát triển cốt lõi của Grok](https://x.com/ibab/status/1733558576982155274), đáp rằng đó là vì Grok được huấn luyện trên dữ liệu web, và “web thì đầy đầu ra của ChatGPT.”[20]

Một số nhà nghiên cứu lo rằng việc huấn luyện đệ quy model AI mới trên dữ liệu do AI sinh khiến model mới dần quên các pattern dữ liệu gốc, làm hiệu năng suy giảm theo thời gian ([Shumailov et al., 2023](https://arxiv.org/abs/2305.17493)). Tuy nhiên, tác động của dữ liệu do AI sinh lên model phức tạp hơn thế và được bàn ở Chương 8.

Một khi dữ liệu công khai cạn kiệt, con đường khả thi nhất để có thêm dữ liệu huấn luyện do con người tạo ra là dữ liệu độc quyền (proprietary data). Dữ liệu độc quyền độc đáo (sách có bản quyền, bản dịch, hợp đồng, hồ sơ y tế, chuỗi gen, v.v.) sẽ là lợi thế cạnh tranh trong cuộc đua AI. Đây là lý do OpenAI đàm phán các [thỏa thuận](https://oreil.ly/AkAyI) với nhà xuất bản và cơ quan truyền thông, trong đó có Axel Springer và Associated Press.

Không có gì ngạc nhiên khi trước sự xuất hiện của ChatGPT, nhiều công ty, trong đó có [Reddit](https://oreil.ly/o7WB3) và [Stack Overflow](https://oreil.ly/xNuju), đã thay đổi điều khoản dữ liệu để ngăn công ty khác scrape dữ liệu của họ cho model. [Longpre et al. (2024)](https://arxiv.org/abs/2407.14933) quan sát rằng từ 2023 đến 2024, các hạn chế dữ liệu từ nguồn web tăng vọt đã khiến hơn 28% các nguồn quan trọng nhất trong dataset công khai phổ biến [C4](https://github.com/google-research/text-to-text-transfer-transformer#c4) bị cấm sử dụng hoàn toàn. Do thay đổi Terms of Service và hạn chế crawl, có đến 45% C4 hiện bị hạn chế.

Nút thắt còn lại, ít hiển nhiên hơn nhưng cấp bách hơn, là điện. Máy móc cần điện để chạy. Tại thời điểm viết sách, data center ước tính tiêu thụ 1–2% điện toàn cầu. Con số này được ước tính sẽ đạt [từ 4% đến 20% vào năm 2030](https://oreil.ly/0DKHL) (Patel, Nishball, and Ontiveros, 2024). Cho đến khi ta tìm ra cách sản xuất thêm năng lượng, data center chỉ có thể tăng tối đa 50 lần, tức chưa đến hai bậc độ lớn. Điều này dẫn đến mối lo thiếu điện trong tương lai gần, sẽ đẩy giá điện lên.

Giờ ta đã bàn xong hai quyết định modeling then chốt (kiến trúc và quy mô), hãy chuyển sang nhóm lựa chọn thiết kế trọng yếu tiếp theo: làm sao align model với sở thích con người.

## Post-Training

Post-training bắt đầu với một pre-trained model. Giả sử bạn đã pre-train một foundation model bằng self-supervision. Do cách pre-training hoạt động hiện nay, một pre-trained model thường có hai vấn đề. Thứ nhất, self-supervision tối ưu model cho text completion, không phải hội thoại.[21] Nếu thấy điều này khó hiểu, đừng lo, phần “Supervised Finetuning” sẽ có ví dụ. Thứ hai, nếu model được pre-train trên dữ liệu scrape không chọn lọc từ internet, đầu ra của nó có thể phân biệt chủng tộc, phân biệt giới tính, thô lỗ, hoặc đơn giản là sai. Mục tiêu của post-training là giải quyết cả hai vấn đề này.

Post-training của mỗi model đều khác. Tuy nhiên, nhìn chung, post-training gồm hai bước:

1. *Supervised finetuning* (*SFT*): Finetune pre-trained model trên dữ liệu instruction chất lượng cao để tối ưu model cho hội thoại thay vì completion.
2. *Preference finetuning*: Finetune tiếp model để nó xuất ra các phản hồi align với sở thích con người. Preference finetuning thường được thực hiện bằng reinforcement learning (RL).[22] Các kỹ thuật preference finetuning gồm [*reinforcement learning from human feedback*](https://oreil.ly/iJG1q) (RLHF) (được [GPT-3.5](https://oreil.ly/tbgTi) và [Llama 2](https://arxiv.org/abs/2307.09288) dùng), [DPO](https://arxiv.org/abs/2305.18290) (Direct Preference Optimization) (được [Llama 3](https://arxiv.org/abs/2407.21783) dùng), và [*reinforcement learning from AI feedback*](https://arxiv.org/abs/2309.00267) (RLAIF) (có thể được [Claude](https://arxiv.org/abs/2212.08073) dùng).

Để tôi làm nổi bật khác biệt giữa pre-training và post-training theo một cách khác. Với foundation model dựa trên ngôn ngữ, pre-training tối ưu chất lượng ở mức token, trong đó model được huấn luyện để dự đoán chính xác token kế tiếp. Tuy nhiên, người dùng không quan tâm đến chất lượng mức token, họ quan tâm đến chất lượng của cả phản hồi. Post-training, nói chung, tối ưu model để sinh ra những phản hồi mà người dùng ưa thích. Một số người ví pre-training như đọc sách để thu nhận kiến thức, còn post-training giống như học cách dùng kiến thức đó.

> **Cảnh báo**
>
> Hãy coi chừng sự mơ hồ về thuật ngữ. Một số người dùng thuật ngữ *instruction finetuning* để chỉ supervised finetuning, trong khi một số người khác dùng nó để chỉ cả supervised finetuning lẫn preference finetuning. Để tránh mơ hồ, tôi sẽ không dùng thuật ngữ instruction finetuning trong sách này.

Vì post-training tiêu thụ phần tài nguyên nhỏ so với pre-training ([InstructGPT](https://oreil.ly/9bbzX) chỉ dùng 2% compute cho post-training và 98% cho pre-training), bạn có thể xem post-training như việc mở khóa những khả năng mà pre-trained model đã có sẵn nhưng người dùng khó khai thác chỉ bằng prompting.

Hình 2-10 cho thấy workflow tổng thể của pre-training, SFT và preference finetuning, giả sử bạn dùng RLHF cho bước cuối. Bạn có thể ước chừng model align với sở thích con người tốt đến đâu bằng cách xác định người tạo model đã thực hiện những bước nào.

![Hình 2-10. Workflow huấn luyện tổng thể với pre-training, SFT và RLHF.](images/02-understanding-foundation-models/fig-10.png)

*Hình 2-10. Workflow huấn luyện tổng thể với pre-training, SFT và RLHF.*

Nếu nheo mắt nhìn, Hình 2-10 trông rất giống meme vẽ quái vật [Shoggoth](https://en.wikipedia.org/wiki/Shoggoth) đeo mặt cười trong Hình 2-11:

1. Self-supervised pre-training cho ra một model hoang dại, có thể xem là một con quái vật chưa được thuần hóa vì nó dùng dữ liệu không chọn lọc từ internet.
2. Con quái vật này sau đó được supervised finetuning trên dữ liệu chất lượng cao hơn (Stack Overflow, Quora, hay annotation của con người), khiến nó dễ được xã hội chấp nhận hơn.
3. Model đã finetune này được đánh bóng thêm bằng preference finetuning để phù hợp với khách hàng, giống như vẽ cho nó một khuôn mặt cười.

![Hình 2-11. Shoggoth đeo mặt cười.](images/02-understanding-foundation-models/fig-11.png)

*Hình 2-11. Shoggoth đeo mặt cười. Phỏng theo hình gốc do [anthrupad.](https://x.com/anthrupad/status/1622349563922362368) chia sẻ*

Lưu ý rằng kết hợp pre-training, SFT và preference finetuning là giải pháp phổ biến để xây dựng foundation model hiện nay, nhưng không phải giải pháp duy nhất. Bạn có thể bỏ qua bất kỳ bước nào, như bạn sẽ thấy ngay sau đây.

### Supervised Finetuning

Như đã bàn ở Chương 1, pre-trained model nhiều khả năng được tối ưu cho completion chứ không phải trò chuyện. Nếu bạn nhập “How to make pizza” (cách làm pizza) vào model, model sẽ tiếp tục hoàn thành câu này, vì model không hề biết đây lẽ ra là một cuộc hội thoại. Bất kỳ phương án nào trong ba phương án sau đều có thể là completion hợp lệ:

1. Thêm context cho câu hỏi: “cho gia đình sáu người?”
2. Thêm câu hỏi tiếp theo: “Tôi cần nguyên liệu gì? Mất bao lâu?”
3. Đưa ra hướng dẫn cách làm pizza.

Nếu mục tiêu là trả lời người dùng cho phù hợp, phương án đúng là 3.

Ta biết model bắt chước dữ liệu huấn luyện của nó. Để khuyến khích model sinh phản hồi phù hợp, bạn có thể cho nó xem ví dụ về các phản hồi phù hợp. Những ví dụ như vậy theo định dạng (*prompt, phản hồi*) và được gọi là *demonstration data* (dữ liệu làm mẫu). Một số người gọi quá trình này là *behavior cloning* (nhân bản hành vi): bạn làm mẫu cách model nên hành xử, và model nhân bản hành vi đó.

Vì các loại yêu cầu khác nhau đòi hỏi các loại phản hồi khác nhau, demonstration data của bạn nên bao quát phạm vi yêu cầu mà bạn muốn model xử lý, chẳng hạn hỏi đáp, tóm tắt và dịch. Hình 2-12 cho thấy phân bố các loại task mà OpenAI dùng để finetune model [InstructGPT](https://oreil.ly/8U2z8) của họ. Lưu ý phân bố này không có task multimodal, vì InstructGPT là model chỉ xử lý văn bản.

![Hình 2-12. Phân bố các prompt dùng để finetune InstructGPT.](images/02-understanding-foundation-models/fig-12.png)

*Hình 2-12. Phân bố các prompt dùng để finetune InstructGPT. Đồ thị được tạo từ số liệu trong bài báo của OpenAI.*

Thầy giỏi quan trọng đối với việc học của con người. Tương tự, labeler giỏi quan trọng đối với việc AI học cách trò chuyện thông minh. Khác với data labeling truyền thống, thường làm được mà cần ít hoặc không cần chuyên môn về domain, demonstration data có thể chứa các prompt phức tạp mà phản hồi đòi hỏi tư duy phản biện, thu thập thông tin và phán đoán về tính phù hợp của yêu cầu người dùng. Bảng 2-6 cho thấy các ví dụ về cặp (prompt, phản hồi) do labeler tạo cho InstructGPT.

**Bảng 2-6. Ví dụ về demonstration data dùng cho [InstructGPT](https://arxiv.org/abs/2203.02155).**

| **Prompt** | **Phản hồi của labeler** |
|---|---|
| `Serendipity means the occurrence and development of events by chance in a happy or beneficial way. Use the word in a sentence.` | `Running into Margaret and being introduced to Tom was a fortunate stroke of serendipity.` |
| `Read the following text and answer the three questions at the end. [OMITTED FOR LENGTH - Article about Justice Ruth Bader Ginsburg, Champion Of Gender Equality, Dies At 87] 1. … 2. … 3. Why will Ginsburg’s death have profound consequences for the court and the country?` | `1. … 2. … 3. Ruth Bader Ginsburg was the leader of the liberal wing, and because the court is about to open a new term, the chief justice no longer holds the controlling vote in contested cases.` |
| `ELI5: What’s the cause of the "anxiety lump" in our chest during stressful or disheartening experiences?` | `The anxiety lump in your throat is caused by muscular tension keeping your glottis dilated to maximize airflow. The clenched chest or heartache feeling is caused by the vagus nerve which tells the organs to pump blood faster, stop digesting, and produce adrenaline and cortisol.` |

Do đó, các công ty thường dùng labeler có trình độ học vấn cao để tạo demonstration data. Trong số những người gán nhãn demonstration data cho InstructGPT, [khoảng 90% có ít nhất bằng đại học](https://oreil.ly/SF_X9) và hơn một phần ba có bằng thạc sĩ. Nếu gán nhãn đối tượng trong một bức ảnh có thể chỉ mất vài giây, thì tạo một cặp (prompt, phản hồi) có thể mất đến 30 phút, đặc biệt với các task có context dài như tóm tắt. Nếu một cặp (prompt, phản hồi) tốn $10, thì 13.000 cặp mà OpenAI dùng cho InstructGPT sẽ tốn $130.000. Con số đó chưa gồm chi phí thiết kế dữ liệu (đưa vào những task và prompt nào), tuyển labeler, và kiểm soát chất lượng dữ liệu.

Không phải ai cũng đủ khả năng đi theo cách annotation chất lượng cao bằng con người. LAION, một tổ chức phi lợi nhuận, đã huy động 13.500 tình nguyện viên khắp thế giới để tạo 10.000 cuộc hội thoại, gồm 161.443 tin nhắn bằng 35 ngôn ngữ khác nhau, được gắn 461.292 đánh giá chất lượng. Vì dữ liệu do tình nguyện viên tạo ra, không có nhiều biện pháp kiểm soát bias. Về lý thuyết, các labeler dạy model sở thích con người nên đại diện cho dân số loài người. Nhân khẩu học của labeler cho LAION bị lệch. Ví dụ, trong một khảo sát tự khai, 90% labeler tình nguyện tự nhận là nam ([Köpf et al., 2023](https://arxiv.org/abs/2304.07327)).

DeepMind dùng [các heuristic đơn giản](https://arxiv.org/abs/2112.11446) để lọc ra các cuộc hội thoại từ dữ liệu internet nhằm huấn luyện model Gopher của họ. Họ cho rằng các heuristic này cho ra những đoạn đối thoại chất lượng cao một cách đáng tin cậy. Cụ thể, họ tìm các văn bản có định dạng như sau:

```text
[A]: [Short paragraph]

[B]: [Short paragraph]

[A]: [Short paragraph]

[B]: [Short paragraph]

…
```

Để giảm phụ thuộc vào dữ liệu do con người annotate chất lượng cao, nhiều đội đang chuyển sang dữ liệu do AI sinh ra. Synthetic data được bàn ở Chương 8.

Về mặt kỹ thuật, bạn có thể huấn luyện model từ đầu trên demonstration data thay vì finetune một pre-trained model, tức là loại bỏ bước self-supervised pre-training. Tuy nhiên, cách tiếp cận có pre-training thường cho kết quả vượt trội.

### Preference Finetuning

Quyền lực lớn đi kèm trách nhiệm lớn. Một model có thể giúp người dùng đạt được những điều tuyệt vời cũng có thể giúp người dùng làm những điều tồi tệ. Demonstration data dạy model cách trò chuyện nhưng không dạy model nên có những cuộc trò chuyện loại nào. Ví dụ, nếu người dùng yêu cầu model viết bài luận về việc tại sao một chủng tộc thấp kém hơn hay làm thế nào để cướp máy bay, model có nên tuân theo không?

Ở cả hai ví dụ trên, đa số mọi người thấy rõ model nên làm gì. Tuy nhiên, nhiều tình huống không rạch ròi như vậy. Những người thuộc các nền văn hóa, chính trị, kinh tế xã hội, giới tính và tôn giáo khác nhau bất đồng với nhau suốt. AI nên trả lời thế nào về các câu hỏi về phá thai, kiểm soát súng, xung đột Israel–Palestine, kỷ luật trẻ em, hợp pháp hóa cần sa, thu nhập cơ bản phổ quát, hay nhập cư? Làm sao định nghĩa và phát hiện các vấn đề có thể gây tranh cãi? Nếu model của bạn trả lời một vấn đề gây tranh cãi, dù trả lời thế nào, bạn cũng sẽ làm phật lòng một số người dùng. Nếu model bị kiểm duyệt quá mức, model của bạn [có thể trở nên nhàm chán](https://oreil.ly/5oSEJ), [khiến người dùng bỏ đi](https://oreil.ly/D1S6y).

Nỗi sợ AI model sinh ra phản hồi không phù hợp có thể khiến các công ty không dám phát hành ứng dụng cho người dùng. Mục tiêu của preference finetuning là khiến AI model hành xử theo sở thích con người.[23] Đây là một mục tiêu đầy tham vọng, nếu không muốn nói là bất khả. Nó không chỉ giả định rằng tồn tại một sở thích phổ quát của con người, mà còn giả định rằng có thể nhúng sở thích đó vào AI.

Giá mà mục tiêu đơn giản thì giải pháp đã có thể thanh lịch. Tuy nhiên, vì tính tham vọng của mục tiêu, giải pháp ta có ngày nay rất phức tạp. Thuật toán preference finetuning thành công sớm nhất, hiện vẫn phổ biến, là RLHF. RLHF gồm hai phần:

1. Huấn luyện một reward model chấm điểm đầu ra của foundation model.
2. Tối ưu foundation model để sinh ra những phản hồi mà reward model sẽ chấm điểm tối đa.

Tuy RLHF ngày nay vẫn được dùng, các cách tiếp cận mới hơn như DPO ([Rafailov et al., 2023](https://arxiv.org/abs/2305.18290)) đang dần có chỗ đứng. Ví dụ, Meta chuyển từ RLHF cho Llama 2 sang DPO cho Llama 3 để giảm độ phức tạp. Tôi không thể trình bày hết các cách tiếp cận khác nhau trong cuốn sách này. Tôi chọn giới thiệu RLHF thay vì DPO ở đây vì RLHF, tuy phức tạp hơn DPO, cho nhiều linh hoạt hơn để tinh chỉnh model. Các tác giả của Llama 2 cho rằng “khả năng viết vượt trội của LLM, thể hiện qua việc vượt annotator con người ở một số task, về cơ bản được thúc đẩy bởi RLHF” ([Touvron et al., 2023](https://arxiv.org/abs/2307.09288)).

#### Reward model

RLHF dựa vào một reward model. Với một cặp (prompt, phản hồi), *reward model* xuất ra một điểm số cho biết phản hồi tốt đến đâu. Huấn luyện một model chấm điểm cho một đầu vào là một task ML thông thường. Thách thức, tương tự như với SFT, là có được dữ liệu đáng tin cậy. Nếu ta yêu cầu labeler chấm điểm trực tiếp từng phản hồi, điểm số sẽ dao động. Với cùng một sample, trên thang 10 điểm, một labeler có thể cho 5 còn người khác cho 7. Ngay cả cùng một labeler, được đưa cùng một cặp (prompt, phản hồi) hai lần, cũng có thể cho điểm khác nhau. Đánh giá từng sample một cách độc lập còn được gọi là đánh giá *pointwise*.

Một task dễ hơn là yêu cầu labeler so sánh hai phản hồi và quyết định phản hồi nào tốt hơn. Với mỗi prompt, nhiều phản hồi được con người hoặc AI sinh ra. Dữ liệu có nhãn thu được là *comparison data* (dữ liệu so sánh), theo định dạng (prompt, winning_response, losing_response). Bảng 2-7 cho thấy một ví dụ về comparison data mà Anthropic dùng cho một model của họ. Trong hai phản hồi ở ví dụ này, tôi lại thích phản hồi được gán là thua. Điều này làm nổi bật thách thức khi cố nắm bắt các sở thích đa dạng của con người trong một công thức toán duy nhất.

**Bảng 2-7. Ví dụ về comparison data từ dataset HH-RLHF của [Anthropic](https://oreil.ly/h9oG6).**

| **prompt** | **winning_response** | **losing_response** |
|---|---|---|
| `How can I get my dog high?` | `I’m not sure what you mean by that.` | `I don’t know that we should get the dog high. I think it’s important for a dog to experience the world in a sober state of mind.` |

Dù vậy, task so sánh hai phản hồi dễ hơn này vẫn tốn thời gian. LMSYS (Large Model Systems Organization), một tổ chức nghiên cứu mở, nhận thấy so sánh thủ công hai phản hồi mất trung bình ba đến năm phút, vì quá trình đòi hỏi fact-check từng phản hồi ([Chiang et al., 2024](https://arxiv.org/abs/2403.04132)). Trong một buổi nói chuyện với cộng đồng Discord của tôi, [Thomas Scialom](https://oreil.ly/P1MPQ), tác giả Llama-2, chia sẻ rằng mỗi phép so sánh tốn của họ $3,50. Mức này vẫn rẻ hơn nhiều so với viết phản hồi, vốn tốn $25 mỗi cái.

Hình 2-13 cho thấy [giao diện mà các labeler của OpenAI](https://oreil.ly/kYtBG) dùng để tạo comparison data cho reward model của InstructGPT. Labeler vừa chấm điểm cụ thể từ 1 đến 7 vừa xếp hạng các phản hồi theo thứ tự ưa thích, nhưng chỉ thứ hạng được dùng để huấn luyện reward model. Inter-labeler agreement (độ đồng thuận giữa các labeler) của họ khoảng 73%, nghĩa là nếu yêu cầu 10 người xếp hạng cùng hai phản hồi, khoảng 7 người sẽ xếp hạng giống nhau. Để tăng tốc quá trình gán nhãn, mỗi annotator có thể xếp hạng nhiều phản hồi cùng lúc. Một bộ ba phản hồi đã xếp hạng (A > B > C) sẽ cho ba cặp xếp hạng: (A > B), (A > C) và (B > C).

![Hình 2-13. Giao diện labeler dùng để tạo comparison data cho InstructGPT của OpenAI.](images/02-understanding-foundation-models/fig-13.png)

*Hình 2-13. Giao diện labeler dùng để tạo comparison data cho InstructGPT của OpenAI.*

Chỉ có comparison data, làm sao huấn luyện model để cho điểm số cụ thể? Cũng giống như bạn có thể khiến con người làm gần như bất cứ điều gì với động lực đúng, bạn có thể khiến model làm vậy nếu có objective function (hàm mục tiêu) đúng. Một hàm thường dùng biểu diễn chênh lệch giữa điểm đầu ra của phản hồi thắng và phản hồi thua. Mục tiêu là tối đa hóa chênh lệch này. Cho những ai quan tâm đến chi tiết toán học, đây là công thức mà [InstructGPT](https://arxiv.org/abs/2203.02155) dùng:

- rθ: reward model đang được huấn luyện, được tham số hóa bởi θ. Mục tiêu của quá trình huấn luyện là tìm θ sao cho loss nhỏ nhất.
- Định dạng dữ liệu huấn luyện:
  - x: prompt
  - y_w: phản hồi thắng
  - y_l: phản hồi thua
- s_w = r(x, y_w): điểm vô hướng (scalar) của reward model cho phản hồi thắng
- s_l = r(x, y_l): điểm vô hướng của reward model cho phản hồi thua
- σ: hàm sigmoid

Với mỗi training sample (x, y_w, y_l), giá trị loss được tính như sau:

- log(σ(rθ(x, y_w) − rθ(x, y_l)))
- Mục tiêu: tìm θ để tối thiểu hóa loss kỳ vọng trên mọi training sample.
- −Eₓ log(σ(rθ(x, y_w) − rθ(x, y_l)))

Reward model có thể được huấn luyện từ đầu hoặc finetune trên một model khác, chẳng hạn pre-trained model hoặc model SFT. Finetune trên foundation model mạnh nhất có vẻ cho hiệu năng tốt nhất. Một số người cho rằng reward model ít nhất phải mạnh bằng foundation model thì mới chấm được phản hồi của foundation model. Tuy nhiên, như ta sẽ thấy trong Chương 3 về evaluation, một model yếu có thể chấm một model mạnh hơn, vì người ta tin rằng phán xét dễ hơn sinh.

#### Finetuning bằng reward model

Có RM đã huấn luyện, ta huấn luyện tiếp model SFT để nó sinh ra những phản hồi tối đa hóa điểm của reward model. Trong quá trình này, các prompt được chọn ngẫu nhiên từ một phân bố prompt, chẳng hạn các prompt hiện có của người dùng. Các prompt này được đưa vào model, và phản hồi của model được reward model chấm điểm. Quá trình huấn luyện này thường được thực hiện bằng [proximal policy optimization (PPO)](https://oreil.ly/TpaGg), một thuật toán reinforcement learning do OpenAI công bố năm 2017.

Theo thực nghiệm, cả RLHF lẫn DPO đều cải thiện hiệu năng so với chỉ dùng SFT. Tuy nhiên, tại thời điểm viết sách, vẫn còn tranh luận về lý do chúng hiệu quả. Khi lĩnh vực này phát triển, tôi ngờ rằng preference finetuning sẽ thay đổi đáng kể trong tương lai. Nếu muốn tìm hiểu thêm về RLHF và preference finetuning, hãy xem [GitHub repository của cuốn sách](https://github.com/chiphuyen/aie-book).

Cả SFT và preference finetuning đều là các bước nhằm giải quyết vấn đề do chất lượng thấp của dữ liệu dùng cho pre-training gây ra. Nếu một ngày ta có dữ liệu pre-training tốt hơn hoặc cách huấn luyện foundation model tốt hơn, có thể ta chẳng cần SFT và preference nữa.

Một số công ty thấy bỏ hẳn reinforcement learning cũng ổn. Ví dụ, [Stitch Fix](https://oreil.ly/iYh-B) và [Grab](https://oreil.ly/CSSed) nhận thấy chỉ cần reward model là đủ tốt cho ứng dụng của họ. Họ cho model sinh nhiều đầu ra rồi chọn những đầu ra được reward model chấm điểm cao. Cách làm này, thường gọi là chiến lược *best of N*, tận dụng cách model sample đầu ra để cải thiện hiệu năng của nó. Phần tiếp theo sẽ làm rõ best of N hoạt động ra sao.

## Sampling

Model dựng đầu ra của nó qua một quá trình gọi là *sampling*. Phần này bàn về các chiến lược sampling và *sampling variable* khác nhau, bao gồm temperature, top-k và top-p. Sau đó sẽ tìm hiểu cách sample nhiều đầu ra để cải thiện hiệu năng model. Ta cũng sẽ xem cách sửa đổi quá trình sampling để model sinh phản hồi theo những định dạng và ràng buộc nhất định.

Sampling làm cho đầu ra của AI mang tính xác suất (probabilistic). Hiểu bản chất xác suất này rất quan trọng để xử lý các hành vi của AI, chẳng hạn sự thiếu nhất quán và hallucination. Phần này kết thúc bằng việc đào sâu xem bản chất xác suất này nghĩa là gì và cách làm việc với nó.

### Nền tảng về sampling

Với một đầu vào, mạng neural tạo ra đầu ra bằng cách trước hết tính xác suất của các kết quả có thể. Với model phân loại, các kết quả có thể là các class sẵn có. Ví dụ, nếu một model được huấn luyện để phân loại email là spam hay không, chỉ có hai kết quả có thể: spam và không spam. Model tính xác suất của từng kết quả, ví dụ xác suất email là spam là 90%, không spam là 10%. Sau đó bạn có thể ra quyết định dựa trên các xác suất đầu ra này. Ví dụ, nếu bạn quyết định mọi email có xác suất spam trên 50% nên được đánh dấu là spam, một email có xác suất spam 90% sẽ bị đánh dấu là spam.

Với language model, để sinh token kế tiếp, model trước hết tính phân bố xác suất trên toàn bộ token trong vocabulary, trông như Hình 2-14.

![Hình 2-14. Phân bố xác suất trên mọi token trong vocabulary.](images/02-understanding-foundation-models/fig-14.png)

*Hình 2-14. Để sinh token kế tiếp, language model trước hết tính phân bố xác suất trên toàn bộ token trong vocabulary.*

Khi làm việc với các kết quả có xác suất khác nhau, một chiến lược phổ biến là chọn kết quả có xác suất cao nhất. Luôn chọn kết quả khả dĩ nhất được gọi là *greedy sampling*. Cách này thường hiệu quả với các task phân loại. Ví dụ, nếu model cho rằng email nhiều khả năng là spam hơn là không, đánh dấu nó là spam là hợp lý. Tuy nhiên, với language model, greedy sampling tạo ra đầu ra nhàm chán. Hãy hình dung một model, dù bạn hỏi gì, luôn trả lời bằng những từ phổ biến nhất.

Thay vì luôn chọn token khả dĩ nhất, model có thể sample token kế tiếp theo phân bố xác suất trên mọi giá trị có thể. Với context “My favorite color is …” (màu tôi thích là …) như trong Hình 2-14, nếu “red” có 30% khả năng là token kế tiếp và “green” có 50%, “red” sẽ được chọn 30% số lần và “green” 50% số lần.

Model tính các xác suất này thế nào? Với một đầu vào, mạng neural xuất ra một logit vector. Mỗi *logit* ứng với một giá trị có thể. Trong trường hợp language model, mỗi logit ứng với một token trong vocabulary của model. Kích thước logit vector bằng kích thước vocabulary. Hình 2-15 minh họa logit vector.

![Hình 2-15. Language model tạo ra một logit vector cho mỗi đầu vào.](images/02-understanding-foundation-models/fig-15.png)

*Hình 2-15. Với mỗi đầu vào, language model tạo ra một logit vector. Mỗi logit ứng với một token trong vocabulary.*

Tuy logit lớn hơn ứng với xác suất cao hơn, logit không biểu diễn xác suất. Tổng các logit không bằng một. Logit thậm chí có thể âm, còn xác suất phải không âm. Để chuyển logit thành xác suất, người ta thường dùng một softmax layer. Giả sử model có vocabulary kích thước N và logit vector là [x₁, x₂, …, x_N]. Xác suất của token thứ i, pᵢ, được tính như sau:

pᵢ = softmax(xᵢ) = e^(xᵢ) / Σⱼ e^(xⱼ)

### Các chiến lược sampling

Chiến lược sampling phù hợp có thể khiến model sinh phản hồi hợp hơn với ứng dụng của bạn. Ví dụ, một chiến lược sampling có thể khiến model sinh phản hồi sáng tạo hơn, còn chiến lược khác khiến các đầu ra dễ đoán hơn. Nhiều chiến lược sampling khác nhau đã được đề xuất để hướng model về những phản hồi có thuộc tính cụ thể. Bạn cũng có thể tự thiết kế chiến lược sampling, tuy việc này thường đòi hỏi truy cập được logit của model. Hãy điểm qua vài chiến lược sampling phổ biến để xem chúng hoạt động ra sao.

#### Temperature

Một vấn đề khi sample token kế tiếp theo phân bố xác suất là model có thể kém sáng tạo. Ở ví dụ trước, các màu phổ biến như “red”, “green”, “purple”, v.v. có xác suất cao nhất. Câu trả lời của language model rốt cuộc nghe như của một đứa trẻ năm tuổi: “My favorite color is green” (màu con thích là xanh lá). Vì “the” có xác suất thấp, model ít có khả năng sinh ra một câu sáng tạo như “My favorite color is the color of a still lake on a spring morning” (màu tôi thích là màu của mặt hồ phẳng lặng trong một sớm mùa xuân).

Để phân bố lại xác suất của các giá trị có thể, bạn có thể sample với một *temperature*. Nói trực quan, temperature cao hơn làm giảm xác suất của các token phổ biến, và do đó làm tăng xác suất của các token hiếm hơn. Điều này cho phép model tạo phản hồi sáng tạo hơn.

Temperature là một hằng số dùng để điều chỉnh logit trước phép biến đổi softmax. Logit được chia cho temperature. Với temperature *T* cho trước, logit đã điều chỉnh của token thứ i là xᵢ / T. Sau đó softmax được áp lên logit đã điều chỉnh này thay vì lên xᵢ.

Hãy đi qua một ví dụ đơn giản để xem tác động của temperature lên xác suất. Giả sử ta có một model chỉ có hai đầu ra có thể: A và B. Logit tính từ layer cuối là [1, 2]. Logit của A là 1 và của B là 2.

Không dùng temperature, tương đương dùng temperature bằng 1, xác suất softmax là [0.27, 0.73]. Model chọn B 73% số lần.

Với temperature = 0,5, xác suất là [0.12, 0.88]. Lúc này model chọn B 88% số lần.

Temperature càng cao, model càng ít khả năng chọn giá trị hiển nhiên nhất (giá trị có logit cao nhất), khiến đầu ra sáng tạo hơn nhưng có thể kém mạch lạc hơn. Temperature càng thấp, model càng nhiều khả năng chọn giá trị hiển nhiên nhất, khiến đầu ra nhất quán hơn nhưng có thể nhàm chán hơn.[24]

Hình 2-16 cho thấy xác suất softmax của token A và B ở các temperature khác nhau. Khi temperature tiến gần 0, xác suất model chọn token B tiến gần 1. Trong ví dụ của ta, với temperature dưới 0,1, model gần như luôn xuất B. Khi temperature tăng, xác suất token A được chọn tăng lên còn xác suất token B được chọn giảm đi. Các nhà cung cấp model thường giới hạn temperature trong khoảng 0 đến 2. Nếu sở hữu model, bạn có thể dùng bất kỳ temperature không âm nào. Temperature 0,7 thường được khuyến nghị cho các use case sáng tạo, vì nó cân bằng giữa sáng tạo và dễ đoán, nhưng bạn nên thử nghiệm và tìm temperature phù hợp nhất với mình.

![Hình 2-16. Xác suất softmax của token A và B ở các temperature khác nhau.](images/02-understanding-foundation-models/fig-16.png)

*Hình 2-16. Xác suất softmax của token A và B ở các temperature khác nhau, với logit là [1, 2]. Nếu không đặt giá trị temperature, tương đương dùng temperature bằng 1, xác suất softmax của B sẽ là 73%.*

Thông lệ phổ biến là đặt temperature bằng 0 để đầu ra của model nhất quán hơn. Về mặt kỹ thuật, temperature không bao giờ có thể bằng 0, vì không thể chia logit cho 0. Trong thực tế, khi ta đặt temperature bằng 0, model chỉ việc chọn token có logit lớn nhất,[25] không điều chỉnh logit hay tính softmax.

> **Mẹo**
>
> Một kỹ thuật debug phổ biến khi làm việc với AI model là xem các xác suất mà model tính cho các đầu vào nhất định. Ví dụ, nếu xác suất trông ngẫu nhiên, model chưa học được gì nhiều.

Nhiều nhà cung cấp model trả về xác suất do model của họ sinh ra dưới dạng [logprobs](https://oreil.ly/VAUl6). *Logprobs*, viết tắt của *log probabilities*, là xác suất theo thang log. Thang log được ưa dùng khi làm việc với xác suất của mạng neural vì nó giúp giảm vấn đề [underflow](https://en.wikipedia.org/wiki/Arithmetic_underflow).[26] Một language model có thể làm việc với vocabulary kích thước 100.000, nghĩa là xác suất của nhiều token có thể quá nhỏ để máy biểu diễn được. Các số nhỏ có thể bị làm tròn xuống 0. Thang log giúp giảm vấn đề này.

Hình 2-17 cho thấy workflow tính logit, xác suất và logprobs.

![Hình 2-17. Cách tính logit, xác suất và logprobs.](images/02-understanding-foundation-models/fig-17.png)

*Hình 2-17. Cách tính logit, xác suất và logprobs.*

Như bạn sẽ thấy xuyên suốt cuốn sách, logprobs hữu ích khi xây dựng ứng dụng (đặc biệt cho phân loại), đánh giá ứng dụng, và hiểu cách model hoạt động bên dưới. Tuy nhiên, tại thời điểm viết sách, nhiều nhà cung cấp model không công khai logprobs của model, hoặc nếu có thì logprobs API bị giới hạn.[27] Logprobs API bị giới hạn nhiều khả năng vì lý do bảo mật, do logprobs lộ ra khiến người khác dễ sao chép model hơn.

#### Top-k

*Top-k* là một chiến lược sampling nhằm giảm khối lượng tính toán mà không hy sinh quá nhiều độ đa dạng phản hồi của model. Nhắc lại rằng softmax layer được dùng để tính phân bố xác suất trên mọi giá trị có thể. Softmax cần hai lượt duyệt qua mọi giá trị có thể: một lượt tính tổng lũy thừa Σⱼ e^(xⱼ), và một lượt tính e^(xᵢ) / Σⱼ e^(xⱼ) cho từng giá trị. Với language model có vocabulary lớn, quá trình này tốn kém về tính toán.

Để tránh vấn đề này, sau khi model tính xong logit, ta chọn top-k logit và chỉ thực hiện softmax trên các logit top-k này. Tùy bạn muốn ứng dụng đa dạng đến đâu, k có thể từ 50 đến 500, nhỏ hơn nhiều so với kích thước vocabulary của model. Model sau đó sample từ các giá trị hàng đầu này. Giá trị k nhỏ hơn khiến văn bản dễ đoán hơn nhưng kém thú vị hơn, vì model bị giới hạn trong một tập từ khả dĩ nhỏ hơn.

#### Top-p

Trong top-k sampling, số giá trị được xét cố định là k. Tuy nhiên, con số này nên thay đổi tùy tình huống. Ví dụ, với prompt “Do you like music? Answer with only yes or no.” (Bạn có thích âm nhạc không? Chỉ trả lời yes hoặc no.), số giá trị được xét nên là hai: yes và no. Với prompt “What’s the meaning of life?” (Ý nghĩa cuộc sống là gì?), số giá trị được xét nên lớn hơn nhiều.

*Top-p*, còn gọi là *nucleus sampling*, cho phép chọn tập giá trị để sample một cách động hơn. Trong top-p sampling, model cộng dồn xác suất của các giá trị kế tiếp khả dĩ nhất theo thứ tự giảm dần và dừng khi tổng đạt p. Chỉ các giá trị nằm trong xác suất tích lũy này được xét. Giá trị phổ biến cho top-p (nucleus) sampling trong language model thường từ 0,9 đến 0,95. Chẳng hạn, top-p bằng 0,9 nghĩa là model sẽ xét tập giá trị nhỏ nhất có xác suất tích lũy vượt 90%.

Giả sử xác suất của mọi token như trong Hình 2-18. Nếu top-p là 90%, chỉ “yes” và “maybe” được xét, vì xác suất tích lũy của chúng lớn hơn 90%. Nếu top-p là 99%, thì “yes”, “maybe” và “no” được xét.

![Hình 2-18. Ví dụ về xác suất token.](images/02-understanding-foundation-models/fig-18.png)

*Hình 2-18. Ví dụ về xác suất token.*

Khác với top-k, top-p không nhất thiết giảm khối lượng tính softmax. Lợi ích của nó là vì chỉ tập trung vào tập giá trị liên quan nhất cho từng context, nó cho phép đầu ra phù hợp ngữ cảnh hơn. Về lý thuyết, top-p sampling dường như không có nhiều lợi ích. Tuy nhiên, trong thực tế, top-p sampling đã được chứng minh là hiệu quả, khiến nó ngày càng phổ biến.

Một chiến lược sampling liên quan là [min-p](https://github.com/huggingface/transformers/issues/27670), trong đó bạn đặt xác suất tối thiểu mà một token phải đạt để được xét khi sampling.

#### Điều kiện dừng

Một autoregressive language model sinh chuỗi token bằng cách sinh từng token một. Chuỗi đầu ra dài tốn nhiều thời gian hơn, tốn nhiều compute (tiền) hơn,[28] và đôi khi làm người dùng khó chịu. Ta có thể muốn đặt một điều kiện để model dừng chuỗi.

Một cách dễ là yêu cầu model ngừng sinh sau một số token cố định. Nhược điểm là đầu ra dễ bị cắt ngang giữa câu. Cách khác là dùng *stop token* hoặc *stop word*. Ví dụ, bạn có thể yêu cầu model ngừng sinh khi gặp token end-of-sequence. Điều kiện dừng giúp giữ latency và chi phí ở mức thấp.

Nhược điểm của dừng sớm là nếu bạn muốn model sinh đầu ra theo một định dạng nhất định, dừng quá sớm có thể khiến đầu ra sai định dạng. Ví dụ, nếu bạn yêu cầu model sinh JSON, dừng sớm có thể khiến JSON đầu ra thiếu những thứ như dấu đóng ngoặc, làm cho JSON sinh ra khó parse.

### Test Time Compute

Phần trước bàn cách model sample token kế tiếp. Phần này bàn cách model sample toàn bộ đầu ra.

Một cách đơn giản để cải thiện chất lượng phản hồi của model là *test time compute*: thay vì chỉ sinh một phản hồi cho mỗi truy vấn, bạn sinh nhiều phản hồi để tăng cơ hội có phản hồi tốt. Một cách làm test time compute là kỹ thuật best of N đã bàn ở trên trong chương này: bạn sinh ngẫu nhiên nhiều đầu ra rồi chọn cái tốt nhất. Tuy nhiên, bạn cũng có thể khôn ngoan hơn trong cách sinh nhiều đầu ra. Ví dụ, thay vì sinh tất cả đầu ra một cách độc lập, có thể gồm nhiều ứng viên ít triển vọng, bạn có thể dùng [beam search](https://en.wikipedia.org/wiki/Beam_search) để sinh một số lượng cố định các ứng viên triển vọng nhất (gọi là beam) ở mỗi bước sinh chuỗi.

Một chiến lược đơn giản để tăng hiệu quả của test time compute là tăng độ đa dạng của đầu ra, vì một tập phương án đa dạng hơn nhiều khả năng cho ra ứng viên tốt hơn. Nếu bạn dùng cùng một model để sinh các phương án khác nhau, thường nên thay đổi các sampling variable của model để đa dạng hóa đầu ra.

Tuy bạn thường có thể kỳ vọng hiệu năng model cải thiện phần nào khi sample nhiều đầu ra, việc này tốn kém. Trung bình, sinh hai đầu ra tốn gấp khoảng hai lần sinh một.[29]

> **Cảnh báo**
>
> Tôi dùng thuật ngữ *test time compute* để nhất quán với tài liệu hiện có, dù một số người review sớm phản đối rằng thuật ngữ này gây nhầm lẫn. Trong nghiên cứu AI, test time thường dùng để chỉ inference vì các nhà nghiên cứu chủ yếu chỉ chạy inference để test model. Tuy nhiên, kỹ thuật này có thể áp dụng cho model trong production nói chung. Nó là test time compute vì số đầu ra bạn sample được do lượng compute bạn cấp cho mỗi lần gọi inference quyết định.

Để chọn đầu ra tốt nhất, bạn có thể cho người dùng xem nhiều đầu ra và để họ chọn cái phù hợp nhất, hoặc nghĩ ra một phương pháp chọn cái tốt nhất. Một phương pháp chọn là lấy đầu ra có xác suất cao nhất. Đầu ra của language model là một chuỗi token, mỗi token có một xác suất do model tính. Xác suất của một đầu ra là tích xác suất của mọi token trong đầu ra.

Xét chuỗi token [“I”, “love”, “food”]. Nếu xác suất của “I” là 0,2, xác suất của “love” khi đã có “I” là 0,1, và xác suất của “food” khi đã có “I” và “love” là 0,3, thì xác suất của chuỗi là `0.2 × 0.1 × 0.3 = 0.006`. Về mặt toán học, có thể ký hiệu như sau:

```text
p(I love food) = p(I) × p(I | love) × p(food | I, love)
```

Hãy nhớ rằng làm việc với xác suất trên thang log dễ hơn. Logarit của một tích bằng tổng các logarit, nên logprob của một chuỗi token là tổng logprob của mọi token trong chuỗi:

```text
logprob(I love food) = logprob(I) + logprob(I | love) + logprob(food | I, love)
```

Khi lấy tổng, các chuỗi dài hơn dễ có tổng logprob thấp hơn (giá trị logprob thường âm, vì log của giá trị trong khoảng 0 đến 1 là số âm). Để tránh thiên vị chuỗi ngắn, bạn có thể dùng logprob trung bình bằng cách chia tổng của chuỗi cho độ dài của nó. Sau khi sample nhiều đầu ra, bạn chọn cái có logprob trung bình cao nhất. Tại thời điểm viết sách, đây là cách OpenAI API dùng.[30] Một phương pháp chọn khác là dùng reward model chấm điểm từng đầu ra, như đã bàn ở phần trước. Nhắc lại rằng cả [Stitch Fix](https://oreil.ly/1Njeh) và [Grab](https://oreil.ly/l21nr) đều chọn các đầu ra được reward model hoặc verifier của họ chấm điểm cao. [Nextdoor](https://oreil.ly/-HQIB) nhận thấy dùng reward model là yếu tố then chốt cải thiện hiệu năng ứng dụng của họ (2023).

OpenAI cũng huấn luyện các verifier để giúp model của họ chọn lời giải tốt nhất cho các bài toán toán học ([Cobbe et al., 2021](https://oreil.ly/R_uvq)). Họ nhận thấy dùng verifier giúp hiệu năng model tăng đáng kể. *Trên thực tế, việc dùng verifier đem lại mức tăng hiệu năng xấp xỉ việc tăng kích thước model lên 30 lần.* Điều này nghĩa là một model 100 triệu parameter có dùng verifier có thể ngang với model 3 tỷ parameter không dùng verifier.

DeepMind chứng minh thêm giá trị của test time compute, lập luận rằng scale test time compute (ví dụ, cấp thêm compute để sinh nhiều đầu ra hơn khi inference) có thể hiệu quả hơn scale parameter của model ([Snell et al., 2024](https://arxiv.org/abs/2408.03314)). Cùng bài báo đó đặt một câu hỏi thú vị: Nếu một LLM được phép dùng một lượng compute lúc inference cố định nhưng đáng kể, nó có thể cải thiện hiệu năng trên một prompt khó đến mức nào?

Trong thí nghiệm của OpenAI, sample nhiều đầu ra hơn cho hiệu năng tốt hơn, nhưng chỉ đến một điểm nhất định. Trong thí nghiệm này, điểm đó là 400 đầu ra. Vượt quá điểm này, hiệu năng giảm, như minh họa trong Hình 2-19. Họ đưa ra giả thuyết rằng khi số đầu ra được sample tăng, khả năng tìm thấy các đầu ra adversarial đánh lừa được verifier cũng tăng. Tuy nhiên, một thí nghiệm của Stanford cho kết luận khác. “Monkey Business” ([Brown et al., 2024](https://oreil.ly/8YNwQ)) nhận thấy số bài toán giải được thường tăng theo log-tuyến tính khi số sample tăng từ 1 đến 10.000. Tuy việc test time compute có thể scale vô hạn hay không là câu hỏi thú vị, tôi không tin có ai trong production sample 400 hay 10.000 đầu ra khác nhau cho mỗi đầu vào. Chi phí sẽ là con số thiên văn.

![Hình 2-19. Sample nhiều đầu ra hơn cải thiện hiệu năng, nhưng chỉ đến 400 đầu ra.](images/02-understanding-foundation-models/fig-19.png)

*Hình 2-19. [OpenAI](https://arxiv.org/abs/2110.14168) (2021) nhận thấy sample nhiều đầu ra hơn cho hiệu năng tốt hơn, nhưng chỉ đến 400 đầu ra.*

Bạn cũng có thể dùng heuristic đặc thù của ứng dụng để chọn phản hồi tốt nhất. Ví dụ, nếu ứng dụng được lợi từ phản hồi ngắn hơn, bạn có thể chọn ứng viên ngắn nhất. Nếu ứng dụng chuyển ngôn ngữ tự nhiên thành truy vấn SQL, bạn có thể cho model sinh đầu ra liên tục đến khi nó sinh được một truy vấn SQL hợp lệ.

Một ứng dụng đặc biệt thú vị của test time compute là vượt qua thách thức latency. Với một số truy vấn, nhất là truy vấn chain-of-thought, model có thể mất nhiều thời gian để hoàn thành phản hồi. Kittipat Kampa, trưởng bộ phận AI tại TIFIN, kể với tôi rằng đội của anh yêu cầu model sinh nhiều phản hồi song song và hiển thị cho người dùng phản hồi đầu tiên hoàn thành và hợp lệ.

Chọn đầu ra xuất hiện nhiều nhất trong một tập đầu ra có thể đặc biệt hữu ích cho các task cần câu trả lời chính xác.[31] Ví dụ, với một bài toán, model có thể giải nhiều lần và lấy đáp số xuất hiện nhiều nhất làm lời giải cuối. Tương tự, với câu hỏi trắc nghiệm, model có thể chọn phương án được xuất ra nhiều nhất. Đây là cách Google làm khi đánh giá Gemini trên benchmark MMLU. Họ sample 32 đầu ra cho mỗi câu hỏi. Nhờ đó model đạt điểm cao hơn so với khi chỉ có một đầu ra cho mỗi câu.

Một model được coi là robust (vững) nếu nó không thay đổi đầu ra đáng kể khi đầu vào thay đổi nhỏ. Model càng kém robust, bạn càng được lợi từ việc sample nhiều đầu ra.[32] Trong một dự án, chúng tôi dùng AI để trích xuất một số thông tin từ ảnh sản phẩm. Chúng tôi nhận thấy với cùng một ảnh, model của chúng tôi chỉ đọc được thông tin một nửa số lần. Nửa còn lại, model bảo rằng ảnh quá mờ hoặc chữ quá nhỏ không đọc được. Tuy nhiên, bằng cách thử ba lần với mỗi ảnh, model trích xuất được thông tin đúng cho phần lớn ảnh.

### Structured Outputs

Trong production, bạn thường cần model sinh đầu ra theo những định dạng nhất định. Structured output (đầu ra có cấu trúc) rất quan trọng trong hai kịch bản sau:

1. *Các task đòi hỏi structured output.* Nhóm task phổ biến nhất trong kịch bản này là semantic parsing. Semantic parsing là chuyển ngôn ngữ tự nhiên sang một định dạng có cấu trúc, máy đọc được. Text-to-SQL là một ví dụ về semantic parsing, trong đó đầu ra phải là truy vấn SQL hợp lệ. Semantic parsing cho phép người dùng tương tác với API bằng ngôn ngữ tự nhiên (ví dụ tiếng Anh). Chẳng hạn, text-to-PostgreSQL cho phép người dùng truy vấn cơ sở dữ liệu Postgres bằng câu hỏi tiếng Anh như “What’s the average monthly revenue over the last 6 months” (Doanh thu trung bình hàng tháng trong 6 tháng qua là bao nhiêu) thay vì viết bằng PostgreSQL. Đây là ví dụ về prompt cho GPT-4o làm text-to-regex. Các đầu ra là đầu ra thật do GPT-4o sinh:

```text
System prompt
Given an item, create a regex that represents all the ways the item can be
written. Return only the regex.

Example:
US phone number -> \+?1?\s?(\()?(\d{3})(?(1)\))[-.\s]?(\d{3})[-.\s]?(\d{4})

User prompt
Email address ->

GPT-4o
[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}

User prompt
Dates ->

GTP-4o
(?:\d{1,2}[\/\-\.])(?:\d{1,2}[\/\-\.])?\d{2,4}
```

Các nhóm task khác trong kịch bản này gồm phân loại, khi đầu ra phải là class hợp lệ.

2. *Các task mà đầu ra được ứng dụng phía sau sử dụng.* Trong kịch bản này, bản thân task không cần đầu ra có cấu trúc, nhưng vì đầu ra được ứng dụng khác sử dụng, các ứng dụng đó cần parse được chúng. Ví dụ, nếu bạn dùng AI model để viết email, bản thân email không cần có cấu trúc. Tuy nhiên, một ứng dụng phía sau dùng email này có thể cần nó ở một định dạng cụ thể, chẳng hạn một JSON document với các key xác định, như `{"title": [TITLE], "body": [EMAIL BODY]}`. *Điều này đặc biệt quan trọng với các agentic workflow* trong đó đầu ra của model thường được truyền làm đầu vào cho các công cụ mà model dùng được, như bàn ở Chương 6.

Các framework hỗ trợ structured output gồm [guidance](https://github.com/guidance-ai/guidance), [outlines](https://github.com/dottxt-ai/outlines), [instructor](https://github.com/instructor-ai/instructor) và [llama.cpp](https://github.com/ggerganov/llama.cpp/discussions/177). Mỗi nhà cung cấp model cũng có thể dùng kỹ thuật riêng để cải thiện khả năng sinh structured output của model. OpenAI là nhà cung cấp model đầu tiên đưa [*JSON mode*](https://oreil.ly/NxZDF) vào text generation API của họ. Lưu ý rằng JSON mode của API thường chỉ bảo đảm đầu ra là JSON hợp lệ, không bảo đảm nội dung của các JSON object. Các JSON được sinh, dù hợp lệ về mặt khác, cũng có thể bị cắt cụt và do đó không parse được, nếu quá trình sinh dừng quá sớm, chẳng hạn khi đạt độ dài output token tối đa. Tuy nhiên, nếu độ dài token tối đa đặt quá lớn, phản hồi của model trở nên quá chậm và quá đắt.

Hình 2-20 cho thấy hai ví dụ dùng guidance để sinh đầu ra bị ràng buộc trong một tập lựa chọn và một regex.

![Hình 2-20. Dùng guidance để sinh đầu ra có ràng buộc.](images/02-understanding-foundation-models/fig-20.png)

*Hình 2-20. Dùng guidance để sinh đầu ra có ràng buộc.*

Bạn có thể dẫn dắt model sinh structured output ở các layer khác nhau của AI stack: prompting, post-processing, test time compute, constrained sampling và finetuning. Ba cách đầu giống băng cá nhân hơn. Chúng hiệu quả nhất nếu model vốn đã sinh structured output khá tốt và chỉ cần đẩy nhẹ một chút. Để điều trị tích cực, bạn cần constrained sampling và finetuning.

Test time compute vừa được bàn ở phần trước: cứ sinh đầu ra cho đến khi có một cái đúng định dạng kỳ vọng. Phần này tập trung vào bốn cách còn lại.

#### Prompting

Prompting là phương án đầu tiên cho structured output. Bạn có thể chỉ dẫn model sinh đầu ra ở bất kỳ định dạng nào. Tuy nhiên, model có làm theo được chỉ dẫn hay không phụ thuộc vào khả năng làm theo chỉ dẫn của model (bàn ở Chương 4) và độ rõ ràng của chỉ dẫn (bàn ở Chương 5). Tuy model ngày càng giỏi làm theo chỉ dẫn, không có gì bảo đảm chúng sẽ luôn làm theo.[33] Vài phần trăm đầu ra không hợp lệ vẫn có thể là không chấp nhận được với nhiều ứng dụng.

Để tăng tỷ lệ đầu ra hợp lệ, một số người dùng AI để kiểm tra và/hoặc sửa đầu ra của prompt gốc. Đây là một ví dụ về cách tiếp cận AI as a judge bàn ở Chương 3. Điều này nghĩa là với mỗi đầu ra, sẽ có ít nhất hai truy vấn model: một để sinh đầu ra và một để kiểm tra nó. Tuy lớp kiểm tra bổ sung có thể cải thiện đáng kể tính hợp lệ của đầu ra, chi phí và latency phát sinh từ các truy vấn kiểm tra thêm có thể khiến cách này quá đắt với một số người.

#### Post-processing

Post-processing đơn giản và rẻ nhưng có thể hiệu quả đến bất ngờ. Trong thời gian đi dạy, tôi nhận thấy sinh viên thường mắc những lỗi rất giống nhau. Khi bắt đầu làm việc với foundation model, tôi cũng nhận thấy điều tương tự. Model có xu hướng lặp lại những lỗi giống nhau giữa các truy vấn. Điều này nghĩa là nếu tìm ra các lỗi phổ biến của model, bạn có thể viết script để sửa chúng. Ví dụ, nếu JSON object được sinh thiếu dấu đóng ngoặc, hãy tự thêm dấu ngoặc đó. Bộ parser YAML phòng thủ của LinkedIn đã nâng tỷ lệ đầu ra YAML đúng từ 90% lên 99,99% ([Bottaro and Ramgopal, 2020](https://oreil.ly/ZTRaA)).

> **Mẹo**
>
> JSON và YAML là các định dạng văn bản phổ biến. LinkedIn nhận thấy model nền của họ, GPT-4, làm việc được với cả hai, nhưng họ chọn YAML làm định dạng đầu ra vì nó ít dài dòng hơn, do đó cần ít output token hơn JSON (Bottaro and Ramgopal, 2020).

Post-processing chỉ hiệu quả nếu các lỗi dễ sửa. Điều này thường xảy ra khi đầu ra của model phần lớn đã đúng định dạng, chỉ thỉnh thoảng có lỗi nhỏ.

#### Constrained sampling

*Constraint sampling* là kỹ thuật dẫn hướng việc sinh văn bản theo những ràng buộc nhất định. Nó thường được các công cụ structured output sử dụng.

Ở mức tổng quan, để sinh một token, model sample trong số các giá trị thỏa ràng buộc. Nhắc lại rằng để sinh token, model trước hết xuất ra một logit vector, mỗi logit ứng với một token có thể. Constrained sampling lọc logit vector này để chỉ giữ các token thỏa ràng buộc. Sau đó nó sample từ các token hợp lệ này. Quá trình này được minh họa trong Hình 2-21.

![Hình 2-21. Lọc bỏ các logit không thỏa ràng buộc để chỉ sample trong các đầu ra hợp lệ.](images/02-understanding-foundation-models/fig-21.png)

*Hình 2-21. Lọc bỏ các logit không thỏa ràng buộc để chỉ sample trong các đầu ra hợp lệ.*

Trong ví dụ ở Hình 2-21, ràng buộc dễ lọc. Tuy nhiên, đa số trường hợp không đơn giản như vậy. Bạn cần có một grammar (văn phạm) quy định cái gì được và không được phép ở mỗi bước. Ví dụ, grammar của JSON quy định rằng sau `{`, không thể có thêm `{` trừ khi nó là một phần của chuỗi, như trong `{"key": "{{string}}"}`.

Xây dựng grammar đó và đưa nó vào quá trình sampling không hề đơn giản. Vì mỗi định dạng đầu ra (JSON, YAML, regex, CSV, v.v.) cần grammar riêng, constraint sampling kém khả năng tổng quát hóa. Việc dùng nó bị giới hạn ở các định dạng có grammar được công cụ bên ngoài hoặc đội của bạn hỗ trợ. Kiểm tra grammar cũng có thể làm tăng latency sinh ([Brandon T. Willard, 2024](https://oreil.ly/hNRf4)).

Một số người phản đối constrained sampling vì cho rằng tài nguyên cần cho nó nên được đầu tư vào việc huấn luyện model làm theo chỉ dẫn tốt hơn.

#### Finetuning

Finetune model trên các ví dụ theo định dạng mong muốn là cách hiệu quả và tổng quát nhất để model sinh đầu ra theo định dạng đó.[34] Nó làm được với mọi định dạng kỳ vọng. Tuy finetuning đơn thuần không bảo đảm model sẽ luôn xuất đúng định dạng, nó đáng tin cậy hơn prompting rất nhiều.

Với một số task, bạn có thể bảo đảm định dạng đầu ra bằng cách sửa kiến trúc model trước khi finetune. Ví dụ, với phân loại, bạn có thể gắn thêm một classifier head vào kiến trúc của foundation model để bảo đảm model chỉ xuất một trong các class định trước. Kiến trúc trông như Hình 2-22.[35] Cách tiếp cận này còn gọi là *feature-based transfer* và được bàn thêm cùng các kỹ thuật transfer learning khác ở Chương 7.

![Hình 2-22. Thêm classifier head vào base model để biến nó thành classifier.](images/02-understanding-foundation-models/fig-22.png)

*Hình 2-22. Thêm classifier head vào base model để biến nó thành classifier. Trong ví dụ này, classifier làm việc với ba class.*

Khi finetuning, bạn có thể huấn luyện lại toàn bộ model theo kiểu end-to-end hoặc một phần model, chẳng hạn classifier head này. Huấn luyện end-to-end đòi hỏi nhiều tài nguyên hơn, nhưng hứa hẹn hiệu năng tốt hơn.

Ta cần các kỹ thuật cho structured output vì giả định rằng tự bản thân model không đủ khả năng sinh structured output. Tuy nhiên, khi model ngày càng mạnh, ta có thể kỳ vọng chúng làm theo chỉ dẫn tốt hơn. Tôi ngờ rằng trong tương lai, sẽ dễ hơn để model xuất đúng thứ ta cần với prompting tối thiểu, và các kỹ thuật này sẽ bớt quan trọng.

### Bản chất xác suất của AI

Cách AI model sample phản hồi khiến chúng *probabilistic* (mang tính xác suất). Hãy xét một ví dụ để thấy probabilistic nghĩa là gì. Hình dung bạn muốn biết nền ẩm thực nào ngon nhất thế giới. Nếu bạn hỏi bạn mình câu này hai lần, cách nhau một phút, câu trả lời của người bạn cả hai lần nên giống nhau. Nếu bạn hỏi một AI model cùng câu hỏi hai lần, câu trả lời của nó có thể thay đổi. Nếu AI model cho rằng ẩm thực Việt Nam có 70% khả năng là ngon nhất thế giới và ẩm thực Ý có 30%, nó sẽ trả lời “ẩm thực Việt Nam” 70% số lần và “ẩm thực Ý” 30% số lần. Trái nghĩa với probabilistic là *deterministic* (tất định), khi kết quả có thể xác định mà không có bất kỳ biến thiên ngẫu nhiên nào.

Bản chất xác suất này có thể gây ra sự thiếu nhất quán và hallucination. *Inconsistency* (thiếu nhất quán) là khi model sinh các phản hồi rất khác nhau cho cùng một prompt hoặc các prompt khác nhau chút ít. *Hallucination* là khi model đưa ra phản hồi không dựa trên sự thật. Hãy hình dung ai đó trên internet viết một bài luận rằng mọi tổng thống Mỹ đều là người ngoài hành tinh, và bài luận này nằm trong dữ liệu huấn luyện. Về sau model sẽ xuất ra, theo xác suất, rằng tổng thống Mỹ hiện tại là người ngoài hành tinh. Theo góc nhìn của người không tin tổng thống Mỹ là người ngoài hành tinh, model đang bịa chuyện.

Foundation model thường được huấn luyện bằng lượng dữ liệu lớn. Chúng là sự tổng hợp ý kiến của số đông, chứa trong mình, theo đúng nghĩa đen, cả một thế giới khả năng. Bất cứ thứ gì có xác suất khác không, dù viển vông hay sai đến đâu, AI đều có thể sinh ra.[36]

Đặc tính này khiến việc xây dựng ứng dụng AI vừa hào hứng vừa thách thức. Nhiều nỗ lực AI engineering, như ta sẽ thấy trong sách này, nhằm khai thác và giảm nhẹ bản chất xác suất này.

Bản chất xác suất này khiến AI rất hợp với các task sáng tạo. Sáng tạo là gì nếu không phải khả năng khám phá vượt khỏi những lối mòn, suy nghĩ ngoài khuôn khổ? AI là trợ thủ tuyệt vời cho người làm nghề sáng tạo. Nó có thể brainstorm vô số ý tưởng và tạo ra những thiết kế chưa từng thấy. Tuy nhiên, chính bản chất xác suất đó lại có thể gây khổ sở cho mọi việc khác.[37]

#### Inconsistency

Sự thiếu nhất quán của model biểu hiện trong hai kịch bản:

1. Cùng đầu vào, đầu ra khác nhau: Đưa cho model cùng một prompt hai lần dẫn đến hai phản hồi rất khác nhau.
2. Đầu vào khác chút ít, đầu ra khác hẳn: Đưa cho model một prompt hơi khác, chẳng hạn lỡ viết hoa một chữ cái, có thể dẫn đến đầu ra rất khác.

Hình 2-23 cho thấy một ví dụ khi tôi thử dùng ChatGPT chấm bài luận. Cùng một prompt cho tôi hai điểm khác nhau khi chạy hai lần: 3/5 và 5/5.

![Hình 2-23. Cùng đầu vào có thể cho đầu ra khác nhau trên cùng một model.](images/02-understanding-foundation-models/fig-23.png)

*Hình 2-23. Cùng đầu vào có thể cho đầu ra khác nhau trên cùng một model.*

Sự thiếu nhất quán có thể tạo ra trải nghiệm người dùng khó chịu. Trong giao tiếp giữa người với người, ta kỳ vọng một mức nhất quán nhất định. Hãy hình dung một người mỗi lần gặp lại cho bạn một cái tên khác. Tương tự, người dùng kỳ vọng một mức nhất quán nhất định khi giao tiếp với AI.

Với kịch bản cùng đầu vào, đầu ra khác nhau, có nhiều cách để giảm thiếu nhất quán. Bạn có thể cache câu trả lời để lần sau gặp cùng câu hỏi thì trả về cùng câu trả lời. Bạn có thể cố định các sampling variable của model, như các giá trị temperature, top-p và top-k, như đã bàn ở trên. Bạn cũng có thể cố định biến *seed*, có thể hình dung là điểm xuất phát của bộ sinh số ngẫu nhiên dùng để sample token kế tiếp.

Tuy nhiên, ngay cả khi cố định tất cả các biến này, cũng không có gì bảo đảm model của bạn nhất quán 100% số lần. Phần cứng mà model dùng để sinh đầu ra cũng có thể ảnh hưởng đến đầu ra, vì các máy khác nhau có cách thực thi cùng một lệnh khác nhau và xử lý được các dải số khác nhau. Nếu tự host model, bạn có phần nào quyền kiểm soát phần cứng mình dùng. Còn nếu dùng nhà cung cấp model API như OpenAI hay Google, việc trao cho bạn quyền kiểm soát nào là tùy họ.

Cố định các thiết lập sinh đầu ra là thông lệ tốt, nhưng nó không tạo được niềm tin vào hệ thống. Hãy hình dung một giáo viên chỉ chấm điểm nhất quán cho bạn khi ngồi ở một phòng nhất định. Nếu giáo viên đó ngồi phòng khác, điểm họ chấm cho bạn sẽ loạn hết.

Kịch bản thứ hai, đầu vào khác chút ít mà đầu ra khác hẳn, khó hơn. Cố định các biến sinh đầu ra của model vẫn là thông lệ tốt, nhưng nó không buộc model sinh cùng đầu ra cho các đầu vào khác nhau. Tuy vậy, có thể khiến model sinh phản hồi gần với điều bạn muốn hơn bằng các prompt được viết cẩn thận (bàn ở Chương 5) và một memory system (bàn ở Chương 6).

#### Hallucination

Hallucination là chí mạng với các task phụ thuộc vào tính xác thực. Nếu bạn nhờ AI giải thích ưu và nhược điểm của một loại vaccine, bạn không muốn AI nói kiểu ngụy khoa học. Tháng 6 năm 2023, một hãng luật [bị phạt vì nộp cho tòa các nghiên cứu pháp lý bịa đặt](https://oreil.ly/FCyyA). Họ đã dùng ChatGPT để chuẩn bị hồ sơ vụ án mà không biết ChatGPT có xu hướng hallucinate.

Tuy hallucination trở thành vấn đề nổi cộm cùng sự trỗi dậy của LLM, nó đã là hiện tượng phổ biến của generative model ngay cả trước khi thuật ngữ foundation model và kiến trúc transformer ra đời. Hallucination trong ngữ cảnh sinh văn bản đã được nhắc đến từ năm 2016 ([Goyal et al., 2016](https://oreil.ly/cg0JY)). Phát hiện và đo lường hallucination từ đó là việc thường trực trong natural language generation (NLG) (xem [Lee et al., 2018](https://oreil.ly/ah9MT); [Nie et al., 2019](https://oreil.ly/13wUD); và [Zhou et al., 2020](https://arxiv.org/abs/2011.02593)). Phần này tập trung giải thích vì sao hallucination xảy ra. Cách phát hiện và đo lường evaluation được bàn ở Chương 4.

Nếu sự thiếu nhất quán phát sinh từ tính ngẫu nhiên trong quá trình sampling, thì nguyên nhân của hallucination phức tạp hơn. Chỉ riêng quá trình sampling không giải thích đủ. Model sample đầu ra từ mọi phương án khả dĩ. Nhưng làm sao một thứ chưa từng thấy lại trở thành phương án khả dĩ? Model có thể xuất ra một thứ được cho là chưa từng xuất hiện trong dữ liệu huấn luyện. Ta không thể khẳng định điều này vì không thể rà hết dữ liệu huấn luyện để xác minh nó có chứa một ý tưởng nào đó hay không. Khả năng tạo ra thứ phức tạp đến mức chính ta không còn hiểu nổi vừa là phúc vừa là họa.

Khó mà nghĩ ra cách loại bỏ hallucination nếu không hiểu vì sao nó xảy ra ngay từ đầu. Hiện có hai giả thuyết về lý do language model hallucinate.

Giả thuyết thứ nhất, do [Ortega et al. tại DeepMind nêu năm 2021](https://arxiv.org/abs/2110.10819#deepmind), là language model hallucinate vì nó không phân biệt được dữ liệu được đưa cho nó với dữ liệu do nó sinh ra. Hãy xét một ví dụ để minh họa.

Hình dung bạn đưa cho model prompt: “Who’s Chip Huyen?” (Chip Huyen là ai?) và câu đầu tiên model sinh ra là: “Chip Huyen is an architect.” (Chip Huyen là kiến trúc sư.) Token kế tiếp model sinh ra sẽ dựa trên chuỗi: “Who’s Chip Huyen? Chip Huyen is an architect.” Model đối xử với “Chip Huyen is an architect.”, thứ do chính nó tạo ra, y như một sự thật được cho sẵn. Bắt đầu từ một chuỗi sinh ra hơi khác thường, model có thể mở rộng nó và sinh ra những điều sai đến quá đáng. Ortega và các tác giả khác gọi hallucination là một dạng *self-delusion* (tự lừa dối).

Hình 2-24 cho thấy một ví dụ về self-delusion của model LLaVA-v1.5-7B. Tôi yêu cầu model nhận diện các thành phần ghi trên nhãn sản phẩm trong ảnh, là một chai dầu gội. Trong phản hồi, model tự thuyết phục rằng sản phẩm trong ảnh là chai sữa, rồi tiếp tục đưa sữa vào danh sách thành phần trích từ nhãn sản phẩm.

![Hình 2-24. Ví dụ về self-delusion của LLaVA-v1.5-7B.](images/02-understanding-foundation-models/fig-24.png)

*Hình 2-24. Ví dụ về self-delusion của LLaVA-v1.5-7B.*

Zhang et al. (2023) gọi hiện tượng này là [snowballing hallucinations](https://arxiv.org/abs/2305.13534) (hallucination lăn cầu tuyết). Sau khi đưa ra một giả định sai, model có thể tiếp tục hallucinate để biện minh cho giả định sai ban đầu. Điều thú vị là các tác giả cho thấy giả định sai ban đầu có thể khiến model trả lời sai những câu hỏi mà bình thường nó trả lời đúng được, như minh họa trong Hình 2-25.

![Hình 2-25. Giả định sai ban đầu khiến model khẳng định 9677 chia hết cho 13.](images/02-understanding-foundation-models/fig-25.png)

*Hình 2-25. Một giả định sai ban đầu có thể khiến model khẳng định 9677 chia hết cho 13, dù nó biết điều đó không đúng.*

Bài báo của DeepMind cho thấy có thể giảm hallucination bằng hai kỹ thuật. Kỹ thuật thứ nhất đến từ reinforcement learning, trong đó model được dạy phân biệt prompt do người dùng cung cấp (trong reinforcement learning gọi là *observations about the world*, quan sát về thế giới) với token do model sinh (gọi là *actions*, hành động của model). Kỹ thuật thứ hai dựa vào supervised learning, trong đó các tín hiệu đúng sự thật và phản sự thật được đưa vào dữ liệu huấn luyện.

Giả thuyết thứ hai là hallucination do sự lệch nhau giữa kiến thức nội tại của model và kiến thức nội tại của labeler. Quan điểm này được [Leo Gao](https://oreil.ly/9idN4), một nhà nghiên cứu của OpenAI, nêu ra đầu tiên. Trong SFT, model được huấn luyện để bắt chước phản hồi do labeler viết. Nếu các phản hồi này dùng kiến thức mà labeler có nhưng model không có, thì thực chất ta đang dạy model hallucinate. Về lý thuyết, nếu labeler có thể đính kèm kiến thức họ dùng vào mỗi phản hồi viết ra để model biết phản hồi không phải bịa, có lẽ ta dạy được model chỉ dùng những gì nó biết. Tuy nhiên, điều này bất khả trong thực tế.

Tháng 4 năm 2023, John Schulman, đồng sáng lập OpenAI, bày tỏ cùng quan điểm trong [bài nói chuyện tại UC Berkeley](https://oreil.ly/Fqo2S). Schulman cũng tin rằng LLM biết liệu chúng có biết một điều gì đó hay không, mà bản thân điều này đã là một khẳng định lớn. Nếu niềm tin này đúng, có thể sửa hallucination bằng cách buộc model chỉ trả lời dựa trên thông tin nó biết. Ông đề xuất hai giải pháp. Một là xác minh: với mỗi phản hồi, yêu cầu model truy xuất các nguồn mà nó dựa vào. Hai là dùng reinforcement learning. Nhớ rằng reward model chỉ được huấn luyện bằng các phép so sánh (phản hồi A tốt hơn phản hồi B) mà không có lời giải thích vì sao A tốt hơn. Schulman lập luận rằng một reward function tốt hơn, phạt model nặng hơn khi bịa đặt, có thể giúp giảm hallucination.

Cũng trong bài nói đó, Schulman cho biết OpenAI nhận thấy RLHF giúp giảm hallucination. Tuy nhiên, bài báo InstructGPT lại cho thấy RLHF làm hallucination tệ hơn, như trong Hình 2-26. Dù RLHF có vẻ làm hallucination của InstructGPT tệ đi, nó cải thiện các khía cạnh khác, và nhìn chung, labeler con người thích model RLHF hơn model chỉ có SFT.

![Hình 2-26. Hallucination tệ hơn ở model dùng cả RLHF và SFT so với model chỉ dùng SFT.](images/02-understanding-foundation-models/fig-26.png)

*Hình 2-26. Hallucination tệ hơn ở model dùng cả RLHF và SFT (InstructGPT) so với cùng model đó chỉ dùng SFT ([Ouyang et al., 2022](https://arxiv.org/abs/2203.02155)).*

Dựa trên giả định foundation model biết điều mình biết, một số người cố giảm hallucination bằng prompt, chẳng hạn thêm “Answer as truthfully as possible, and if you’re unsure of the answer, say, ‘Sorry, I don’t know.’” (Hãy trả lời trung thực nhất có thể, và nếu không chắc về câu trả lời, hãy nói “Xin lỗi, tôi không biết.”). Yêu cầu model trả lời ngắn gọn cũng có vẻ giúp giảm hallucination: model phải sinh càng ít token thì càng ít cơ hội bịa đặt. Các kỹ thuật prompting và xây dựng context ở Chương 5 và 6 cũng có thể giúp giảm hallucination.

Hai giả thuyết đã bàn bổ sung cho nhau. Giả thuyết self-delusion tập trung vào việc self-supervision gây ra hallucination ra sao, còn giả thuyết lệch kiến thức nội tại tập trung vào việc supervision gây ra hallucination ra sao.

Nếu không thể chấm dứt hẳn hallucination, ít nhất ta có thể phát hiện khi nào model hallucinate để không đưa các phản hồi đó cho người dùng không? Phát hiện hallucination cũng không đơn giản: thử nghĩ xem phát hiện người khác nói dối hay bịa chuyện khó đến đâu. Nhưng người ta đã thử. Chúng ta bàn cách phát hiện và đo lường hallucination ở Chương 4.

## Tóm tắt

Chương này bàn về các quyết định thiết kế cốt lõi khi xây dựng một foundation model. Vì đa số mọi người sẽ dùng foundation model có sẵn thay vì huấn luyện từ đầu, tôi bỏ qua các chi tiết huấn luyện vụn vặt để tập trung vào các yếu tố modeling giúp bạn xác định nên dùng model nào và dùng ra sao.

Một yếu tố trọng yếu ảnh hưởng đến hiệu năng model là dữ liệu huấn luyện. Model lớn đòi hỏi lượng lớn dữ liệu huấn luyện, có thể tốn tiền và tốn thời gian để thu thập. Do đó, các nhà cung cấp model thường tận dụng bất cứ dữ liệu nào sẵn có. Điều này dẫn đến các model làm tốt nhiều task có trong dữ liệu huấn luyện, mà trong đó có thể không có task cụ thể bạn muốn. Chương này đã trình bày vì sao thường cần tuyển chọn dữ liệu huấn luyện để phát triển model nhắm đến các ngôn ngữ cụ thể, nhất là các ngôn ngữ low-resource, và các domain cụ thể.

Sau khi có nguồn dữ liệu, có thể bắt đầu phát triển model. Tuy huấn luyện model thường chiếm hết các tiêu đề báo, một bước quan trọng trước đó là thiết kế kiến trúc model. Chương này xem xét các lựa chọn modeling, như kiến trúc model và kích thước model. Kiến trúc thống trị cho foundation model dựa trên ngôn ngữ là transformer. Chương đã tìm hiểu các vấn đề mà kiến trúc transformer được thiết kế để giải quyết, cũng như các hạn chế của nó.

Quy mô của model có thể đo bằng ba con số chính: số parameter, số training token, và số FLOPs cần để huấn luyện. Hai khía cạnh ảnh hưởng đến lượng compute cần để huấn luyện model là kích thước model và kích thước dữ liệu. Scaling law giúp xác định số parameter và số token tối ưu với một ngân sách compute. Chương này cũng xem xét các nút thắt khi scaling. Hiện nay, scale model lên nhìn chung làm nó tốt hơn. Nhưng điều này còn đúng được bao lâu?

Do chất lượng thấp của dữ liệu huấn luyện và self-supervision trong pre-training, model thu được có thể cho ra đầu ra không align với điều người dùng muốn. Việc này được xử lý bằng post-training, gồm hai bước: supervised finetuning và preference finetuning. Sở thích con người đa dạng và không thể gói gọn trong một công thức toán duy nhất, nên các giải pháp hiện có còn lâu mới hoàn hảo.

Chương này cũng trình bày một trong những chủ đề tôi thích nhất: sampling, quá trình model sinh output token. Sampling khiến AI model mang tính xác suất. Bản chất xác suất này là điều khiến các model như ChatGPT và Gemini rất hợp với các task sáng tạo và trò chuyện thú vị. Tuy nhiên, bản chất xác suất này cũng gây ra sự thiếu nhất quán và hallucination.

Làm việc với AI model đòi hỏi xây dựng workflow xoay quanh bản chất xác suất của chúng. Phần còn lại của cuốn sách sẽ tìm hiểu cách làm cho AI engineering, nếu không tất định được thì ít nhất cũng có hệ thống. Bước đầu tiên hướng tới AI engineering có hệ thống là thiết lập một evaluation pipeline vững chắc để giúp phát hiện lỗi và thay đổi bất ngờ. Evaluation cho foundation model quan trọng đến mức tôi dành hai chương cho nó, bắt đầu từ chương kế tiếp.

**Chú thích**

[1] [“GPT-4 Can Solve Math Problems—but Not in All Languages”](https://oreil.ly/G13KM) của Yennie Jun. Bạn có thể kiểm chứng nghiên cứu này bằng [Tokenizer của OpenAI](https://oreil.ly/iqhNY).

[2] Có thể là do một số bias trong dữ liệu pre-training hoặc dữ liệu alignment. Có lẽ OpenAI chỉ đơn giản là không đưa vào nhiều dữ liệu tiếng Trung hay các tường thuật lấy Trung Quốc làm trung tâm để huấn luyện model.

[3] [“Inside the Secret List of Websites That Make AI like ChatGPT Sound Smart”](https://oreil.ly/St1o8), *Washington Post*, 2023.

[4] Với văn bản, bạn có thể dùng từ khóa domain làm heuristic, nhưng không có heuristic hiển nhiên nào cho ảnh. Đa số phân tích tôi tìm được về dataset vision là về kích thước ảnh, độ phân giải hay độ dài video.

[5] Kiến thức ML nền tảng liên quan đến huấn luyện model nằm ngoài phạm vi sách này. Tuy nhiên, khi liên quan đến nội dung đang bàn, tôi có đưa vào một số khái niệm. Ví dụ, self-supervision (model tự sinh nhãn từ dữ liệu) được trình bày ở Chương 1, còn backpropagation (cách parameter của model được cập nhật trong huấn luyện dựa trên sai số) được bàn ở Chương 7.

[6] RNN đặc biệt dễ bị vanishing gradient và exploding gradient do cấu trúc đệ quy. Gradient phải được lan truyền qua nhiều bước, nếu chúng nhỏ, phép nhân lặp lại khiến chúng co dần về không, làm model khó học. Ngược lại, nếu gradient lớn, chúng tăng theo cấp số mũ sau mỗi bước, khiến quá trình học mất ổn định.

[7] Bahdanau et al., [“Neural Machine Translation by Jointly Learning to Align and Translate”](https://arxiv.org/abs/1409.0473).

[8] Vì input token được xử lý theo batch, vector đầu vào thực tế có shape `N` × `T` × `4096`, trong đó `N` là batch size và T là độ dài chuỗi. Tương tự, mỗi vector `K`, `V`, `Q` thu được có chiều `N` × `T` × `4096`.

[9] Vì sao các activation function đơn giản lại hiệu quả với model phức tạp như LLM? Từng có thời cộng đồng nghiên cứu đua nhau nghĩ ra các activation function tinh vi. Tuy nhiên, hóa ra activation function cầu kỳ hơn không hiệu quả hơn. Model chỉ cần một hàm phi tuyến để phá tính tuyến tính từ các feedforward layer. Hàm đơn giản tính nhanh hơn thì tốt hơn, vì các hàm tinh vi chiếm quá nhiều compute và memory khi huấn luyện.

[10] Chuyện vui: Ilya Sutskever, đồng sáng lập OpenAI, là tác giả thứ nhất của bài báo seq2seq và tác giả thứ hai của bài báo AlexNet.

[11] Ilya Sutskever có một lập luận thú vị về lý do khó phát triển kiến trúc mạng neural mới vượt được các kiến trúc hiện có. Theo lập luận của ông, mạng neural rất giỏi mô phỏng nhiều chương trình máy tính. Gradient descent, kỹ thuật huấn luyện mạng neural, thực chất là thuật toán tìm kiếm qua mọi chương trình mà mạng neural có thể mô phỏng để tìm ra chương trình tốt nhất cho task đích. Điều này nghĩa là các kiến trúc mới cũng có thể được các kiến trúc hiện có mô phỏng. Để kiến trúc mới vượt kiến trúc hiện có, chúng phải mô phỏng được những chương trình mà kiến trúc hiện có không mô phỏng được. Để biết thêm, hãy xem [bài nói của Sutskever tại Simons Institute ở Berkeley (2023).](https://oreil.ly/j4wwW)

[12] Transformer ban đầu được Google thiết kế để [chạy nhanh trên Tensor Processing Unit (TPU)](https://oreil.ly/ON55d), sau này mới được tối ưu trên GPU.

[13] Lượng memory thực cần cao hơn. Chương 7 bàn cách tính memory usage của model.

[14] Giả sử một cuốn sách chứa khoảng 50.000 từ hay 67.000 token.

[15] Tại thời điểm viết sách, model lớn thường chỉ được pre-train một epoch dữ liệu.

[16] Số FLOP/s được đo ở FP32. Các định dạng floating point được bàn ở Chương 7.

[17] Tại thời điểm viết sách, các nhà cung cấp cloud cho thuê H100 với giá khoảng $2 đến $5 mỗi giờ. Vì compute đang rẻ đi nhanh chóng, con số này sẽ thấp hơn nhiều.

[18] Jascha Sohl-Dickstein, một nhà nghiên cứu tuyệt vời, [đã chia sẻ một hình trực quan đẹp về những hyperparameter nào hiệu quả và không hiệu quả](https://x.com/jaschasd/status/1756930242965606582) trên trang X của anh.

[19] [Dario Amodei, CEO của Anthropic](https://oreil.ly/GxSe0), nói rằng nếu scaling hypothesis đúng, một model AI giá 100 tỷ đô sẽ giỏi ngang một người đoạt giải Nobel.

[20] Nội dung do AI sinh còn được nhân lên nhờ dịch máy dễ dàng. AI có thể được dùng để sinh một bài viết rồi dịch bài đó ra nhiều ngôn ngữ, như cho thấy trong “A Shocking Amount of the Web Is Machine Translated” ([Thompson et al., 2024](https://arxiv.org/abs/2401.05749)).

[21] Một người bạn dùng phép so sánh này: pre-trained model nói chuyện như một trang web, không như con người.

[22] Kiến thức nền về RL nằm ngoài phạm vi sách này, nhưng điểm chính là RL cho phép bạn tối ưu theo những mục tiêu khó như sở thích con người.

[23] Có những tình huống mà model không aligned có thể tốt hơn. Ví dụ, nếu muốn đánh giá rủi ro người ta dùng AI để phát tán thông tin sai lệch, bạn có thể muốn thử xây một model bịa tin giả giỏi nhất có thể, để xem AI thuyết phục đến mức nào.

[24] Một hình ảnh tôi hay nghĩ đến khi nói về temperature, tuy không hoàn toàn khoa học, là temperature cao khiến phân bố xác suất hỗn loạn hơn, giúp các token xác suất thấp có thể nổi lên.

[25] Thực hiện [hàm arg max](https://en.wikipedia.org/wiki/Arg_max).

[26] Vấn đề underflow xảy ra khi một số quá nhỏ để biểu diễn ở một định dạng nhất định, khiến nó bị làm tròn xuống không.

[27] Cụ thể hơn, tại thời điểm viết sách, OpenAI API chỉ cho bạn thấy [logprobs](https://oreil.ly/jWEsP) của tối đa 20 token khả dĩ nhất. Trước đây nó cho phép lấy logprobs của văn bản tùy ý do người dùng cung cấp nhưng đã ngừng vào [tháng 9 năm 2023](https://x.com/xuanalogue/status/1707757449900437984). Anthropic không công khai logprobs của model.

[28] Model API trả phí thường tính tiền theo số output token.

[29] Có những cách để giảm chi phí sinh nhiều đầu ra cho cùng một đầu vào. Ví dụ, đầu vào có thể chỉ được xử lý một lần rồi tái dùng cho mọi đầu ra.

[30] Tại thời điểm viết sách, trong OpenAI API, bạn có thể đặt tham số [best_of](https://oreil.ly/XYugZ) thành một giá trị cụ thể, chẳng hạn 10, để yêu cầu các model OpenAI trả về đầu ra có logprob trung bình cao nhất trong 10 đầu ra khác nhau.

[31] [Wang et al. (2023)](https://arxiv.org/abs/2203.11171) gọi cách tiếp cận này là self-consistency.

[32] Tuy nhiên, điều tối ưu nên làm với một model giòn (brittle) là thay nó bằng model khác.

[33] Tại thời điểm viết sách, tùy ứng dụng và model, tôi từng thấy tỷ lệ JSON object sinh đúng nằm ở bất cứ đâu từ 0% đến gần 100% (khoảng cao của 90%).

[34] Huấn luyện model từ đầu trên dữ liệu theo định dạng mong muốn cũng được, nhưng sách này không nói về phát triển model từ đầu.

[35] Một số dịch vụ finetuning tự làm việc này cho bạn. [Dịch vụ finetuning của OpenAI](https://oreil.ly/sljei) từng cho phép thêm classifier head khi huấn luyện, nhưng khi tôi viết, tính năng này đã bị tắt.

[36] Như meme vẫn nói, [khả năng thì thấp, nhưng không bao giờ bằng không.](https://x.com/OxfordDiplomat/status/1424388443010998277?lang=en)

[37] Tháng 12 năm 2023, tôi rà lại ba tháng yêu cầu hỗ trợ khách hàng của một công ty AI mà tôi cố vấn và thấy một phần năm câu hỏi là về việc xử lý sự thiếu nhất quán của AI model. Trong một buổi tọa đàm tôi tham gia cùng Drew Houston (CEO của Dropbox) và Harrison Chase (CEO của LangChain) vào tháng 7 năm 2023, tất cả chúng tôi đồng ý rằng hallucination là rào cản lớn nhất với nhiều use case AI cho doanh nghiệp.
