# Chương 7. Finetuning

Finetuning là quá trình điều chỉnh model cho một task cụ thể bằng cách huấn luyện thêm toàn bộ hoặc một phần model. Chương 5 và 6 đã bàn về các phương pháp dựa trên prompt, tức điều chỉnh model bằng cách đưa cho nó chỉ dẫn, context và công cụ. Finetuning thì điều chỉnh model bằng cách thay đổi weight của nó.

Finetuning có thể cải thiện nhiều khía cạnh của model. Nó có thể nâng cao năng lực chuyên ngành của model, chẳng hạn lập trình hay trả lời câu hỏi y khoa, và cũng có thể tăng độ an toàn. Tuy nhiên, nó thường được dùng nhất để cải thiện khả năng làm theo chỉ dẫn của model, đặc biệt là để bảo đảm model tuân theo đúng phong cách và định dạng đầu ra.

Finetuning giúp tạo ra những model được tùy biến sát với nhu cầu của bạn hơn, nhưng cũng đòi hỏi đầu tư ban đầu nhiều hơn. Một câu hỏi tôi rất hay nghe là khi nào nên finetune và khi nào nên làm RAG. Sau phần tổng quan về finetuning, chương này sẽ bàn về những lý do nên và không nên finetune, cùng một framework đơn giản để cân nhắc lựa chọn giữa finetuning và các phương pháp khác.

So với các phương pháp dựa trên prompt, finetuning có memory footprint cao hơn nhiều. Ở quy mô của các foundation model ngày nay, finetuning theo cách naive thường cần nhiều bộ nhớ hơn dung lượng có trên một GPU. Điều này khiến finetuning tốn kém và khó thực hiện. Như sẽ bàn xuyên suốt chương, giảm yêu cầu bộ nhớ là động lực chính của nhiều kỹ thuật finetuning. Chương này dành riêng một phần để phác ra các yếu tố góp phần tạo nên memory footprint của model, điều quan trọng để hiểu những kỹ thuật này.

Một cách tiếp cận tiết kiệm bộ nhớ đã trở nên chủ đạo trong lĩnh vực finetuning là PEFT (parameter-efficient finetuning). Chương này tìm hiểu PEFT và nó khác finetuning truyền thống ra sao; đồng thời tổng quan về các kỹ thuật đang phát triển của nó. Tôi sẽ đặc biệt tập trung vào một nhóm rất đáng chú ý: các kỹ thuật dựa trên adapter.

Với các phương pháp dựa trên prompt, hiểu biết về cách các ML model hoạt động bên trong là nên có nhưng không thật sự bắt buộc. Còn finetuning đưa bạn vào lãnh địa của model training, nơi kiến thức ML là cần thiết. Kiến thức ML cơ bản nằm ngoài phạm vi cuốn sách. Nếu bạn muốn ôn nhanh, [GitHub repository](https://github.com/chiphuyen/aie-book) của sách có chỉ tới các tài liệu hữu ích. Trong chương này, tôi sẽ trình bày một vài khái niệm cốt lõi liên quan trực tiếp đến nội dung thảo luận.

Với tôi, đây là chương khó viết nhất về mặt kỹ thuật, không phải vì các khái niệm phức tạp mà vì phạm vi rộng mà chúng bao trùm. Tôi đoán đọc nó cũng có thể khó về mặt kỹ thuật. Nếu có lúc nào bạn thấy mình đang đi quá sâu vào những chi tiết không liên quan đến công việc, cứ thoải mái bỏ qua.

Có rất nhiều điều để bàn. Bắt đầu thôi!

## Tổng quan về Finetuning

Để finetune, bạn bắt đầu với một base model có một phần, nhưng không phải tất cả, những năng lực bạn cần. Mục tiêu của finetuning là làm cho model này đạt hiệu năng đủ tốt cho task cụ thể của bạn.

Finetuning là một cách thực hiện *transfer learning* (học chuyển giao), khái niệm được [Bozinovski và Fulgosi](https://oreil.ly/Udw0Z) giới thiệu lần đầu năm 1976. Transfer learning tập trung vào cách chuyển kiến thức thu được từ một task để tăng tốc việc học một task mới có liên quan. Về ý tưởng, nó giống cách con người chuyển giao kỹ năng: ví dụ, biết chơi piano có thể giúp bạn học một nhạc cụ khác dễ hơn.

Một thành công quy mô lớn sớm của transfer learning là hệ thống dịch đa ngôn ngữ của Google ([Johnson et. al, 2016](https://arxiv.org/abs/1611.04558)). Model đã chuyển kiến thức dịch Bồ Đào Nha–Anh và Anh–Tây Ban Nha để dịch thẳng từ tiếng Bồ Đào Nha sang tiếng Tây Ban Nha, dù trong training data không hề có ví dụ Bồ Đào Nha–Tây Ban Nha nào.

Từ những ngày đầu của deep learning, transfer learning đã đem đến lời giải cho những task có training data hạn chế hoặc đắt đỏ. Bằng cách huấn luyện base model trên những task có dữ liệu dồi dào, sau đó bạn có thể chuyển kiến thức ấy sang task đích.

Với LLM, kiến thức thu được từ pre-training trên text completion (một task có dữ liệu dồi dào) được chuyển sang các task chuyên biệt hơn, như trả lời câu hỏi pháp lý hay text-to-SQL, vốn thường có ít dữ liệu hơn. Khả năng transfer learning này khiến foundation model đặc biệt giá trị.

Transfer learning cải thiện *sample efficiency* (hiệu quả sử dụng mẫu), cho phép model học được cùng một hành vi với ít ví dụ hơn. Một model *sample-efficient* học hiệu quả từ ít mẫu hơn. Ví dụ, trong khi huấn luyện model từ đầu để trả lời câu hỏi pháp lý có thể cần hàng triệu ví dụ, finetuning một base model tốt có thể chỉ cần vài trăm.

Lý tưởng nhất là phần lớn những gì model cần học đã có sẵn trong base model, và finetuning chỉ tinh chỉnh hành vi của model. [Bài báo InstructGPT](https://oreil.ly/5-5lw) (2022) của OpenAI gợi ý xem finetuning như việc mở khóa những năng lực model đã có sẵn nhưng người dùng khó khai thác được chỉ bằng prompting.

> **Lưu ý**
>
> Finetuning không phải cách duy nhất để làm transfer learning. Một cách khác là *feature-based transfer*. Theo cách này, một model được huấn luyện để trích xuất feature từ dữ liệu, thường ở dạng embedding vector, rồi các vector đó được một model khác sử dụng. Tôi đã nhắc ngắn đến feature-based transfer ở Chương 2, khi bàn cách tái sử dụng một phần foundation model cho task classification bằng cách *thêm một classifier head*.
>
> Feature-based transfer rất phổ biến trong computer vision. Chẳng hạn, vào nửa sau thập niên 2010, nhiều người dùng các model huấn luyện trên dataset ImagetNet để trích xuất feature từ ảnh rồi dùng các feature này cho những task computer vision khác như object detection hay image segmentation.

Finetuning là một phần của quá trình huấn luyện model. Nó là phần nối dài của pre-training. Vì mọi việc huấn luyện diễn ra sau pre-training đều là finetuning, nên finetuning có thể mang nhiều hình thức khác nhau. Chương 2 đã bàn về hai loại: supervised finetuning và preference finetuning. Hãy ôn nhanh hai phương pháp này và cách bạn, với tư cách nhà phát triển ứng dụng, có thể tận dụng chúng.

Nhắc lại rằng quá trình huấn luyện model bắt đầu bằng *pre-training*, thường được thực hiện bằng self-supervision. Self-supervision cho phép model học từ một lượng lớn dữ liệu không gán nhãn. Với language model, dữ liệu self-supervised thường chỉ là các *chuỗi văn bản* không cần annotation.

Trước khi finetune model đã pre-train này bằng dữ liệu đặc thù cho task vốn đắt đỏ, bạn có thể finetune nó bằng self-supervision với dữ liệu rẻ liên quan đến task. Ví dụ, để finetune model cho việc trả lời câu hỏi pháp lý, trước khi finetune trên dữ liệu (câu hỏi, câu trả lời) có annotation tốn kém, bạn có thể finetune nó trên các văn bản pháp luật thô. Tương tự, để finetune model tóm tắt sách bằng tiếng Việt, trước tiên bạn có thể finetune nó trên một bộ sưu tập lớn văn bản tiếng Việt. *Self-supervised finetuning* còn được gọi là *continued pre-training*.

Như đã bàn ở Chương 1, language model có thể là autoregressive hoặc masked. Model autoregressive dự đoán token tiếp theo trong chuỗi, dùng các token trước đó làm context. Model masked điền vào chỗ trống bằng các token cả trước lẫn sau nó. Tương tự, với supervised finetuning, bạn cũng có thể finetune model để dự đoán token tiếp theo hoặc điền vào chỗ trống. Cách sau, còn gọi là *infilling finetuning*, đặc biệt hữu ích cho các task như biên tập văn bản và debug code. Bạn có thể finetune model để infilling ngay cả khi nó được pre-train theo kiểu autoregressive.

Lượng dữ liệu khổng lồ mà model học được trong self-supervised learning trang bị cho nó hiểu biết phong phú về thế giới, nhưng người dùng có thể khó khai thác kiến thức đó cho task của mình, hoặc cách model hành xử có thể không khớp với sở thích của con người. Supervised finetuning dùng dữ liệu có annotation chất lượng cao để tinh chỉnh model cho phù hợp với cách con người sử dụng và ưa thích.

Trong *supervised finetuning*, model được huấn luyện bằng các cặp (input, output): input có thể là một chỉ dẫn và output có thể là một phản hồi. Phản hồi có thể là dạng mở, như trong task tóm tắt sách. Phản hồi cũng có thể là dạng đóng, như trong task classification. Dữ liệu chỉ dẫn chất lượng cao có thể khó và tốn kém để tạo ra, đặc biệt với những chỉ dẫn đòi hỏi tính nhất quán về sự thật, chuyên môn ngành hoặc đúng đắn về chính trị. Chương 8 bàn cách thu thập dữ liệu chỉ dẫn.

Model cũng có thể được finetune bằng reinforcement learning để sinh phản hồi tối đa hóa sở thích của con người. Preference finetuning cần dữ liệu so sánh, thường theo định dạng (chỉ dẫn, phản hồi thắng, phản hồi thua).

Có thể finetune model để mở rộng context length của nó. *Long-context finetuning* thường đòi hỏi sửa kiến trúc model, chẳng hạn điều chỉnh positional embedding. Chuỗi dài nghĩa là có nhiều vị trí khả dĩ hơn cho token, và positional embedding phải xử lý được chúng. So với các kỹ thuật finetuning khác, long-context finetuning khó làm hơn. Model thu được cũng có thể kém đi trên các chuỗi ngắn hơn.

Hình 7-1 cho thấy cách tạo ra các model Code Llama khác nhau ([Rozière et al., 2024](https://arxiv.org/abs/2308.12950)), từ base model Llama 2, bằng các kỹ thuật finetuning khác nhau. Nhờ long-context finetuning, họ tăng được context length tối đa của model từ 4.096 token lên 16.384 token để chứa được các file code dài hơn. Trong hình, instruction finetuning chỉ supervised finetuning.

Cả nhà phát triển model lẫn nhà phát triển ứng dụng đều có thể thực hiện finetuning. Nhà phát triển model thường post-train model bằng nhiều kỹ thuật finetuning khác nhau trước khi phát hành. Họ cũng có thể phát hành nhiều phiên bản model, mỗi bản được finetune ở mức độ khác nhau, để nhà phát triển ứng dụng chọn phiên bản phù hợp nhất với mình.

![Hình 7-1. Các kỹ thuật finetuning khác nhau được dùng để tạo ra các model Code Llama khác nhau. Hình từ Rozière et al. (2024). Phỏng theo hình gốc được cấp phép theo CC BY 4.0.](images/07-finetuning/fig-01.png)

*Hình 7-1. Các kỹ thuật finetuning khác nhau được dùng để tạo ra các model Code Llama khác nhau. Hình từ Rozière et al. (2024). Phỏng theo hình gốc được cấp phép theo CC BY 4.0.*

Là nhà phát triển ứng dụng, bạn có thể finetune một model đã pre-train, nhưng nhiều khả năng hơn, bạn sẽ finetune một model đã được post-train. Model càng được tinh chỉnh và kiến thức của nó càng liên quan đến task của bạn thì bạn càng tốn ít công để điều chỉnh nó.

## Khi nào nên Finetune

Trước khi đi vào các kỹ thuật finetuning, cần cân nhắc xem finetuning có phải là lựa chọn đúng cho bạn không. So với các phương pháp dựa trên prompt, finetuning đòi hỏi nhiều tài nguyên hơn đáng kể, không chỉ về dữ liệu và phần cứng mà cả về nhân lực ML. Vì vậy, người ta thường chỉ thử finetuning *sau khi* đã thử nghiệm kỹ các phương pháp dựa trên prompt. Tuy nhiên, finetuning và prompting không loại trừ nhau. Các bài toán thực tế thường cần cả hai.

### Lý do nên Finetune

Lý do chính để finetune là cải thiện chất lượng model, cả về năng lực tổng quát lẫn năng lực đặc thù cho task. Finetuning thường được dùng để cải thiện khả năng sinh đầu ra theo cấu trúc cụ thể của model, chẳng hạn định dạng JSON hay YAML.

Một model đa dụng đạt kết quả tốt trên nhiều benchmark có thể không làm tốt task cụ thể của bạn. Nếu model bạn muốn dùng chưa được huấn luyện đủ cho task của bạn, finetuning nó bằng dữ liệu của bạn có thể đặc biệt hữu ích.

Ví dụ, một model dùng ngay (out-of-the-box) có thể chuyển văn bản sang phương ngữ SQL chuẩn rất tốt nhưng lại thất bại với một phương ngữ SQL ít phổ biến hơn. Khi đó, finetuning model trên dữ liệu chứa phương ngữ SQL này sẽ giúp ích. Tương tự, nếu model xử lý tốt SQL chuẩn cho các truy vấn thông thường nhưng hay thất bại với các truy vấn đặc thù của khách hàng, finetuning model trên các truy vấn đặc thù đó có thể có tác dụng.

Một use case đặc biệt thú vị của finetuning là giảm thiểu bias. Ý tưởng là nếu base model duy trì một số bias từ training data, việc cho nó tiếp xúc với dữ liệu được chọn lọc cẩn thận trong lúc finetuning có thể trung hòa các bias này ([Wang and Russakovsky, 2023](https://oreil.ly/iPwB_)). Ví dụ, nếu model luôn gán cho các CEO những cái tên nghe như nam giới, finetuning nó trên một dataset có nhiều CEO nữ có thể giảm bias này. [Garimella et al. (2022)](https://oreil.ly/RoPL4) nhận thấy finetuning các language model kiểu BERT trên văn bản do phụ nữ viết có thể giảm bias giới của model, còn finetuning trên văn bản của các tác giả người châu Phi có thể giảm bias chủng tộc.

Bạn có thể finetune một model lớn để nó còn tốt hơn nữa, nhưng finetuning các model nhỏ hơn phổ biến hơn nhiều. Model nhỏ cần ít bộ nhớ hơn nên dễ finetune hơn. Chúng cũng rẻ hơn và nhanh hơn khi dùng trong production.

Một cách làm phổ biến là finetune một model nhỏ để bắt chước hành vi của model lớn hơn bằng dữ liệu do model lớn đó sinh ra. Vì cách này chưng cất (distill) kiến thức của model lớn vào model nhỏ, nó được gọi là *distillation*. Nội dung này được bàn ở Chương 8 cùng các kỹ thuật tổng hợp dữ liệu khác.

Một model nhỏ được finetune cho một task cụ thể có thể vượt một model lớn hơn nhiều dùng ngay trên task đó. Ví dụ, Grammarly nhận thấy các model Flan-T5 họ finetune ([Chung et al., 2022](https://arxiv.org/abs/2210.11416)) vượt một biến thể GPT-3 chuyên biên tập văn bản trên nhiều task trợ lý viết, dù nhỏ hơn 60 lần. Quá trình finetuning chỉ dùng 82.000 cặp (chỉ dẫn, output), ít hơn lượng dữ liệu thường cần để huấn luyện một model biên tập văn bản từ đầu.

Trong những ngày đầu của foundation model, khi các model mạnh nhất là model thương mại và quyền finetuning bị hạn chế, không có nhiều model cạnh tranh để finetune. Tuy nhiên, khi cộng đồng open source sinh sôi với các model chất lượng cao đủ mọi kích cỡ, được may đo cho rất nhiều lĩnh vực, finetuning đã trở nên khả thi và hấp dẫn hơn nhiều.

### Lý do không nên Finetune

Finetuning có thể cải thiện model theo nhiều cách, nhưng nhiều cải thiện trong số đó cũng đạt được, ở một mức độ nào đó, mà không cần finetuning. Finetuning có thể nâng cao hiệu năng của model, nhưng prompt và context được soạn cẩn thận cũng làm được vậy. Finetuning có thể giúp với structured output, nhưng nhiều kỹ thuật khác, như đã bàn ở Chương 2, cũng làm được điều đó.

Thứ nhất, dù finetuning model cho một task cụ thể có thể cải thiện hiệu năng cho task đó, nó có thể làm giảm hiệu năng cho các task khác.[1] Điều này có thể gây bực bội khi bạn định dùng model cho một ứng dụng phải nhận nhiều loại prompt.

Hãy hình dung bạn cần một model cho ba loại truy vấn: gợi ý sản phẩm, đổi đơn hàng và phản hồi chung. Ban đầu, model làm tốt gợi ý sản phẩm và phản hồi chung nhưng kém ở việc đổi đơn hàng. Để khắc phục, bạn finetune model trên một dataset gồm các cặp (truy vấn, phản hồi) về đổi đơn hàng. Model sau finetune có thể đúng là làm tốt hơn với loại truy vấn này, nhưng lại kém hơn ở hai task kia.

Bạn làm gì trong tình huống này? Bạn có thể finetune model trên tất cả các truy vấn bạn quan tâm, không chỉ việc đổi đơn hàng. Nếu dường như không thể có một model làm tốt mọi task của bạn, hãy cân nhắc dùng các model riêng cho các task khác nhau. Nếu muốn gộp các model riêng này thành một để việc serving dễ hơn, bạn cũng có thể cân nhắc merge chúng lại, như sẽ bàn ở phần sau của chương.

Nếu bạn mới bắt đầu thử nghiệm một dự án, finetuning hiếm khi là việc đầu tiên nên thử. Finetuning đòi hỏi đầu tư ban đầu lớn và bảo trì liên tục. Thứ nhất, bạn cần dữ liệu. Thu thập thủ công dữ liệu có annotation có thể chậm và tốn kém, đặc biệt với các task đòi hỏi tư duy phản biện và chuyên môn ngành. Dữ liệu open source và dữ liệu do AI sinh có thể giảm chi phí, nhưng hiệu quả của chúng rất thất thường.

Thứ hai, finetuning đòi hỏi kiến thức về cách huấn luyện model. Bạn cần đánh giá các base model để chọn một model mà finetune. Tùy nhu cầu và tài nguyên, lựa chọn có thể hạn chế. Dù các framework và API finetuning có thể tự động hóa nhiều bước trong quá trình finetuning thực sự, bạn vẫn cần hiểu các nút chỉnh khác nhau khi huấn luyện, theo dõi quá trình học và debug khi có gì sai. Ví dụ, bạn cần hiểu optimizer hoạt động ra sao, dùng learning rate nào, cần bao nhiêu training data, xử lý overfitting/underfitting thế nào và đánh giá model ra sao trong suốt quá trình.

Thứ ba, khi đã có model finetune, bạn sẽ phải tìm cách serving nó. Bạn sẽ tự host hay dùng API service? Như sẽ bàn ở Chương 9, inference optimization cho model lớn, đặc biệt là LLM, không hề tầm thường. Finetuning đòi hỏi bước nhảy kỹ thuật nhỏ hơn nếu bạn đã tự host model nội bộ và quen vận hành model.

Quan trọng hơn, bạn cần thiết lập chính sách và ngân sách cho việc monitoring, bảo trì và cập nhật model. Trong khi bạn lặp cải tiến model finetune của mình, các base model mới đang được phát triển với tốc độ chóng mặt. Những base model này có thể tiến bộ nhanh hơn tốc độ bạn cải thiện model finetune. Nếu một base model mới vượt model finetune của bạn trên task cụ thể, mức cải thiện phải đáng kể đến đâu thì bạn mới chuyển sang base model mới? Nếu một base model mới không vượt ngay model hiện tại nhưng có tiềm năng làm được sau khi finetune thì sao, bạn có thử nghiệm với nó không?

Trong nhiều trường hợp, chuyển sang model tốt hơn chỉ đem lại cải thiện nhỏ từng chút, và task của bạn có thể bị xếp ưu tiên thấp hơn những dự án có lợi ích lớn hơn, như mở ra các use case mới.[2]

Các thử nghiệm AI engineering nên bắt đầu bằng prompting, theo các best practice đã bàn ở Chương 6. Chỉ khám phá các giải pháp nâng cao hơn khi riêng prompting tỏ ra không đủ. Hãy bảo đảm bạn đã kiểm thử kỹ nhiều prompt khác nhau, vì hiệu năng của model có thể chênh lệch rất lớn giữa các prompt.

Nhiều người làm thực tế mà tôi trò chuyện đều kể một câu chuyện tương tự thế này. Ai đó phàn nàn rằng prompting không hiệu quả và khăng khăng đòi finetune. Điều tra ra mới biết các thử nghiệm prompt còn rất ít và thiếu hệ thống. Chỉ dẫn không rõ ràng, ví dụ không đại diện cho dữ liệu thực, và metric được định nghĩa sơ sài. Sau khi chỉnh lại quy trình thử nghiệm prompt, chất lượng prompt cải thiện đến mức đủ cho ứng dụng của họ.[3]

> **Finetuning các task đặc thù theo lĩnh vực**
>
> Hãy cảnh giác với lập luận rằng model đa dụng không làm tốt các task đặc thù theo lĩnh vực, và do đó bạn phải finetune hoặc huấn luyện model cho task cụ thể của mình. Khi model đa dụng ngày càng giỏi, chúng cũng giỏi hơn ở các task đặc thù theo lĩnh vực và có thể vượt các model chuyên ngành.
>
> Một model chuyên biệt sớm đáng chú ý là BloombergGPT, được Bloomberg giới thiệu tháng 3/2023. Các model mạnh nhất trên thị trường khi đó đều là model độc quyền, và Bloomberg muốn một model cỡ trung làm tốt các task tài chính và có thể tự host nội bộ cho những use case có dữ liệu nhạy cảm. Model này, với 50 tỷ parameter, cần 1,3 triệu giờ GPU A100 để huấn luyện. Chi phí compute ước tính từ 1,3 đến 2,6 triệu USD, chưa kể chi phí dữ liệu ([Wu et al., 2023](https://arxiv.org/abs/2303.17564)).
>
> Cùng tháng đó, OpenAI phát hành GPT-4-0314.[4] Nghiên cứu của [Li et al. (2023)](https://arxiv.org/abs/2305.05862) cho thấy GPT-4-0314 vượt BloombergGPT đáng kể trên nhiều benchmark tài chính. Bảng 7-1 cho chi tiết hai benchmark như vậy.

**Bảng 7-1. Các model đa dụng như GPT-4 có thể vượt model tài chính trong lĩnh vực tài chính.**

| **Model** | **FiQA sentiment analysis (weighted F1)** | **ConvFinQA (accuracy)** |
|---|---|---|
| GPT-4-0314 (zero-shot) | 87.15 | 76.48 |
| BloombergGPT | 75.07 | 43.41 |

Kể từ đó, nhiều model cỡ trung có hiệu năng tương đương GPT-4 đã được phát hành, gồm [Claude 3.5 Sonnet](https://oreil.ly/J-soV) (70B parameter), [Llama 3-70B-Instruct](https://oreil.ly/6lt6-) và [Qwen2-72B-Instruct](https://oreil.ly/HZnfa). Hai model sau là open weight và có thể tự host.

Vì benchmark không đủ để phản ánh hiệu năng thực tế, có thể BloombergGPT vẫn hoạt động tốt cho các use case cụ thể của Bloomberg. Đội ngũ Bloomberg chắc chắn đã thu được kinh nghiệm vô giá qua việc huấn luyện model này, điều có thể giúp họ phát triển và vận hành các model tương lai tốt hơn.

Cả thử nghiệm finetuning lẫn prompting đều cần quy trình có hệ thống. Làm thử nghiệm prompt giúp nhà phát triển xây dựng evaluation pipeline, hướng dẫn annotation dữ liệu và thói quen experiment tracking, là những bàn đạp cho finetuning.

Một lợi ích của finetuning, trước khi prompt caching ra đời, là nó có thể giúp tối ưu việc dùng token. Bạn thêm càng nhiều ví dụ vào prompt thì model càng dùng nhiều input token, làm tăng cả latency lẫn chi phí. Thay vì đưa ví dụ vào từng prompt, bạn có thể finetune model trên các ví dụ đó. Nhờ vậy bạn dùng được prompt ngắn hơn với model đã finetune, như trong Hình 7-2.

Với prompt caching, cho phép cache các đoạn prompt lặp lại để tái sử dụng, lợi ích này không còn mạnh nữa. Prompt caching được bàn thêm ở Chương 9. Tuy nhiên, số ví dụ bạn dùng được trong một prompt vẫn bị giới hạn bởi context length tối đa. Với finetuning, không có giới hạn nào về số ví dụ bạn có thể dùng.

![Hình 7-2. Thay vì đưa ví dụ vào mỗi prompt, làm tăng chi phí và latency, bạn finetune model trên các ví dụ này.](images/07-finetuning/fig-02.png)

*Hình 7-2. Thay vì đưa ví dụ vào mỗi prompt, làm tăng chi phí và latency, bạn finetune model trên các ví dụ này.*

### Finetuning và RAG

Sau khi đã khai thác tối đa hiệu năng từ prompting, bạn có thể băn khoăn nên làm RAG hay finetuning tiếp theo. Câu trả lời phụ thuộc vào việc lỗi của model thuộc về thông tin hay về hành vi.

*Nếu model thất bại vì thiếu thông tin, một hệ thống RAG cho model truy cập các nguồn thông tin liên quan có thể giúp ích*. Lỗi về thông tin xảy ra khi đầu ra sai sự thật hoặc lỗi thời. Sau đây là hai tình huống ví dụ xảy ra lỗi về thông tin:

- **Model không có thông tin**: Các model công khai khó có thông tin riêng của bạn hay tổ chức bạn. Khi không có thông tin, model hoặc nói cho bạn biết, hoặc hallucinate ra câu trả lời.
- **Model có thông tin lỗi thời**: Nếu bạn hỏi: “Taylor Swift đã phát hành bao nhiêu album phòng thu?” và đáp án đúng là 11, nhưng model trả lời 10, có thể là vì cut-off date của model nằm trước khi album mới nhất ra mắt.

Bài báo [“Fine-Tuning or Retrieval?”](https://oreil.ly/t9HTH) của Ovadia et al. (2024) cho thấy với các task cần thông tin cập nhật, như câu hỏi về thời sự, RAG vượt các model finetune. Không chỉ vậy, RAG với base model còn vượt RAG với model finetune, như trong Bảng 7-2. Phát hiện này cho thấy *dù finetuning có thể nâng cao hiệu năng của model trên một task cụ thể, nó cũng có thể làm giảm hiệu năng ở các lĩnh vực khác.*

**Bảng 7-2. RAG vượt finetuning trên task hỏi đáp về thời sự, do Ovadia et al. (2024) tuyển chọn. FT-reg và FT-par là hai cách finetuning khác nhau mà tác giả đã dùng.**

|  | **Base model** | **Base model + RAG** | **FT-reg** | **FT-par** | **FT-reg + RAG** | **FT-par + RAG** |
|---|---|---|---|---|---|---|
| Mistral-7B | 0.481 | 0.875 | 0.504 | 0.588 | 0.810 | 0.830 |
| Llama 2-7B | 0.353 | 0.585 | 0.219 | 0.392 | 0.326 | 0.520 |
| Orca 2-7B | 0.456 | 0.876 | 0.511 | 0.566 | 0.820 | 0.826 |

Ngược lại, *nếu model có vấn đề về hành vi, finetuning có thể giúp ích*. Một vấn đề hành vi là khi đầu ra của model đúng sự thật nhưng không liên quan đến task. Ví dụ, bạn yêu cầu model sinh đặc tả kỹ thuật cho một dự án phần mềm để giao cho các đội kỹ thuật. Đặc tả sinh ra tuy chính xác nhưng thiếu những chi tiết mà các đội cần. Finetuning model bằng các đặc tả kỹ thuật được định nghĩa rõ ràng có thể làm đầu ra liên quan hơn.

Một vấn đề khác là khi model không tuân theo định dạng đầu ra mong đợi. Ví dụ, nếu bạn yêu cầu model viết code HTML nhưng code sinh ra không compile được, có thể là vì model chưa được tiếp xúc đủ với HTML trong training data. Bạn có thể khắc phục bằng cách cho model tiếp xúc với nhiều code HTML hơn trong lúc finetuning.

Semantic parsing là một nhóm task mà thành công phụ thuộc vào khả năng sinh đầu ra đúng định dạng mong đợi của model, và do đó thường cần finetuning. Semantic parsing được bàn ngắn ở Chương 2 và 6. Nhắc lại, semantic parsing nghĩa là chuyển ngôn ngữ tự nhiên thành định dạng có cấu trúc như JSON. Các model có sẵn mạnh thường làm tốt với những cú pháp phổ biến, ít phức tạp như JSON, YAML và regex. Tuy nhiên, chúng có thể không giỏi bằng với những cú pháp có ít ví dụ trên internet, chẳng hạn một domain-specific language cho một công cụ ít phổ biến hay một cú pháp phức tạp.

*Tóm lại, finetuning là cho hình thức, còn RAG là cho sự thật*. Hệ thống RAG cung cấp cho model kiến thức bên ngoài để xây dựng câu trả lời chính xác và giàu thông tin hơn. Hệ thống RAG có thể giúp giảm hallucination của model. Còn finetuning giúp model hiểu và tuân theo cú pháp và phong cách.[5] Dù finetuning có khả năng giảm hallucination nếu được làm với đủ dữ liệu chất lượng cao, nó cũng có thể làm hallucination tệ hơn nếu chất lượng dữ liệu thấp.

Nếu model của bạn có cả vấn đề về thông tin lẫn hành vi, hãy bắt đầu với RAG. RAG thường dễ hơn vì bạn không phải lo tuyển chọn training data hay host các model finetune. Khi làm RAG, hãy bắt đầu với các giải pháp term-based đơn giản như BM25 thay vì nhảy thẳng vào thứ cần vector database.

RAG cũng có thể mang lại mức tăng hiệu năng đáng kể hơn finetuning. Ovadia et al. (2024) cho thấy với gần như mọi nhóm câu hỏi trong [MMLU benchmark](https://arxiv.org/abs/2009.03300), RAG vượt finetuning ở ba model khác nhau: Mistral 7B, Llama 2-7B và Orca 2-7B.

Tuy nhiên, RAG và finetuning không loại trừ nhau. Đôi khi có thể dùng kết hợp để tối đa hóa hiệu năng ứng dụng. Trong cùng thí nghiệm, [Ovadia et al. (2024)](https://oreil.ly/t9HTH) cho thấy việc đặt thêm RAG lên trên model finetune có thể tăng hiệu năng của nó trên MMLU benchmark trong 43% trường hợp. Điều quan trọng cần lưu ý là trong thí nghiệm này, dùng RAG với model finetune không cải thiện hiệu năng trong 57% trường hợp so với chỉ dùng RAG.

Không có workflow chung cho mọi ứng dụng. Hình 7-3 cho thấy một số con đường mà quá trình phát triển ứng dụng có thể đi theo thời gian. Mũi tên chỉ bước tiếp theo bạn có thể thử. Hình này lấy cảm hứng từ một workflow ví dụ do [OpenAI](https://oreil.ly/Ny1WI) (2023) trình bày.

![Hình 7-3. Các luồng phát triển ứng dụng ví dụ. Sau retrieval đơn giản (như term-based retrieval), việc thử retrieval phức tạp hơn (như hybrid search) hay finetuning tùy thuộc vào từng ứng dụng và các failure mode của nó.](images/07-finetuning/fig-03.png)

*Hình 7-3. Các luồng phát triển ứng dụng ví dụ. Sau retrieval đơn giản (như term-based retrieval), việc thử retrieval phức tạp hơn (như hybrid search) hay finetuning tùy thuộc vào từng ứng dụng và các failure mode của nó.*

Vậy workflow điều chỉnh model cho một task có thể diễn ra như sau. Lưu ý rằng trước bất kỳ bước điều chỉnh nào, bạn nên định nghĩa tiêu chí đánh giá và thiết kế evaluation pipeline, như đã bàn ở Chương 4. Evaluation pipeline này là thứ bạn sẽ dùng để đo tiến độ khi phát triển ứng dụng. Đánh giá không chỉ diễn ra lúc đầu. Nó phải hiện diện trong mọi bước của quá trình:

1. Thử làm cho model thực hiện task của bạn chỉ bằng prompting. Dùng các best practice về prompt engineering ở Chương 5, gồm cả việc đánh version cho prompt một cách có hệ thống.
2. Thêm nhiều ví dụ vào prompt. Tùy use case, số ví dụ cần có thể từ 1 đến 50.
3. Nếu model thường xuyên thất bại vì thiếu thông tin, hãy kết nối nó với các nguồn dữ liệu có thể cung cấp thông tin liên quan. Khi mới bắt đầu với RAG, hãy dùng các phương pháp retrieval cơ bản như term-based search. Ngay cả với retrieval đơn giản, việc bổ sung kiến thức liên quan và chính xác cũng sẽ cải thiện phần nào hiệu năng của model.
4. Tùy failure mode của model, bạn có thể thử một trong các bước tiếp theo sau: a. Nếu model vẫn gặp lỗi về thông tin, bạn có thể thử các phương pháp RAG nâng cao hơn nữa, như embedding-based retrieval. b. Nếu model vẫn gặp vấn đề về hành vi, chẳng hạn cứ sinh ra phản hồi không liên quan, sai định dạng hoặc không an toàn, bạn có thể chọn finetuning. Embedding-based retrieval làm tăng độ phức tạp của inference vì thêm thành phần vào pipeline, còn finetuning làm tăng độ phức tạp của việc phát triển model nhưng giữ nguyên inference.
5. Kết hợp cả RAG và finetuning để tăng hiệu năng hơn nữa.

Nếu sau khi cân nhắc mọi ưu nhược điểm của finetuning và các kỹ thuật thay thế khác, bạn quyết định finetune model, phần còn lại của chương là dành cho bạn. Trước tiên, hãy xem thách thức số một của finetuning: nút thắt bộ nhớ.

## Nút thắt bộ nhớ

Vì finetuning ngốn nhiều bộ nhớ, nhiều kỹ thuật finetuning nhằm giảm thiểu memory footprint. Hiểu điều gì gây ra nút thắt bộ nhớ này là cần thiết để hiểu tại sao và bằng cách nào các kỹ thuật đó hoạt động. Hiểu biết này đến lượt nó có thể giúp bạn chọn phương pháp finetuning phù hợp nhất với mình.

Ngoài việc giải thích nút thắt bộ nhớ của finetuning, phần này còn giới thiệu các công thức để tính nhẩm mức dùng bộ nhớ của mỗi model. Phép tính này hữu ích để ước lượng phần cứng bạn cần để serving hay finetune một model.

Vì việc tính bộ nhớ đòi hỏi phải phân tích các khái niệm ML và tính toán ở mức thấp, phần này đậm đặc kỹ thuật. Nếu bạn đã quen với các khái niệm này, cứ thoải mái bỏ qua.

> **Các điểm cốt lõi để hiểu nút thắt bộ nhớ**
>
> Nếu bạn quyết định bỏ qua phần này, đây là một vài điểm cốt lõi. Nếu thấy điểm nào còn lạ, các khái niệm trong phần này sẽ giúp giải thích:
>
> 1. Do quy mô của foundation model, bộ nhớ là nút thắt khi làm việc với chúng, cả khi inference lẫn finetuning. Bộ nhớ cần cho finetuning thường cao hơn nhiều so với bộ nhớ cần cho inference, do cách neural network được huấn luyện.
> 2. Các yếu tố chính góp vào memory footprint của model khi finetuning là số parameter, số trainable parameter và cách biểu diễn số của nó.
> 3. Càng nhiều trainable parameter thì memory footprint càng cao. Bạn có thể giảm yêu cầu bộ nhớ cho finetuning bằng cách giảm số trainable parameter. Giảm số trainable parameter là động lực của PEFT, parameter-efficient finetuning.
> 4. Quantization là việc chuyển model từ định dạng nhiều bit sang định dạng ít bit hơn. Quantization là cách đơn giản và hiệu quả để giảm memory footprint của model. Với model 13 tỷ parameter, dùng FP32 nghĩa là 4 byte mỗi weight, tức 52 GB cho toàn bộ weight. Nếu bạn giảm được mỗi giá trị xuống chỉ 2 byte, bộ nhớ cần cho weight của model giảm còn 26 GB.
> 5. Inference thường được thực hiện với càng ít bit càng tốt, chẳng hạn 16 bit, 8 bit, thậm chí 4 bit.
> 6. Training nhạy cảm hơn với độ chính xác số, nên huấn luyện model ở độ chính xác thấp khó hơn. Training thường được làm ở mixed precision, với một số phép toán ở độ chính xác cao (ví dụ 32-bit) và một số ở độ chính xác thấp (ví dụ 16-bit hay 8-bit).

### Backpropagation và Trainable Parameters

Một yếu tố then chốt quyết định memory footprint của model khi finetuning là số *trainable parameter*. Trainable parameter là parameter có thể được cập nhật trong lúc finetuning. Trong pre-training, mọi parameter của model đều được cập nhật. Trong inference, không parameter nào được cập nhật. Trong finetuning, một phần hoặc toàn bộ parameter có thể được cập nhật. Những parameter được giữ nguyên là *frozen parameter*.

Bộ nhớ cần cho mỗi trainable parameter xuất phát từ cách model được huấn luyện. Tại thời điểm viết sách, neural network thường được huấn luyện bằng cơ chế gọi là *backpropagation* (lan truyền ngược). Với backpropagation, mỗi[6] bước huấn luyện gồm hai pha:

1. Forward pass: quá trình tính đầu ra từ đầu vào.
2. Backward pass: quá trình cập nhật weight của model bằng các tín hiệu tổng hợp từ forward pass.

Trong inference, chỉ forward pass được thực thi. Trong training, cả hai pass đều được thực thi. Ở mức tổng quan, backward pass hoạt động như sau:

1. So sánh đầu ra tính được từ forward pass với đầu ra mong đợi (ground truth). Nếu khác nhau, model đã sai và các parameter cần được điều chỉnh. Chênh lệch giữa đầu ra tính được và đầu ra mong đợi gọi là *loss*.
2. Tính xem mỗi trainable parameter đóng góp bao nhiêu vào lỗi sai. Giá trị này gọi là *gradient*. Về toán học, gradient được tính bằng cách lấy đạo hàm của loss theo từng trainable parameter. Mỗi trainable parameter có một giá trị gradient.[7] Nếu một parameter có gradient cao, nó đóng góp đáng kể vào loss và cần được điều chỉnh nhiều hơn.
3. Điều chỉnh giá trị các trainable parameter bằng gradient tương ứng. Mỗi parameter cần chỉnh lại bao nhiêu, với giá trị gradient của nó, do *optimizer* quyết định. Các optimizer phổ biến gồm SGD (stochastic gradient descent) và Adam. Với các model dựa trên transformer, Adam là optimizer được dùng rộng rãi nhất, bỏ xa phần còn lại.

Forward pass và backward pass của một neural network giả định có ba parameter và một hàm kích hoạt phi tuyến được minh họa trong Hình 7-4. Tôi dùng neural network giả này để đơn giản hóa hình minh họa.

![Hình 7-4. Forward pass và backward pass của một neural network đơn giản.](images/07-finetuning/fig-04.png)

*Hình 7-4. Forward pass và backward pass của một neural network đơn giản.*

Trong backward pass, mỗi trainable parameter đi kèm thêm các giá trị: gradient và các optimizer state của nó. Vì vậy, càng nhiều trainable parameter thì càng cần nhiều bộ nhớ để lưu các giá trị bổ sung này.

### Phép tính bộ nhớ

Biết một model cần bao nhiêu bộ nhớ rất hữu ích để dùng đúng phần cứng cho nó. Thường thì bạn đã có sẵn phần cứng và cần tính xem có đủ sức chạy một model nào đó không. Nếu một model cần 30 GB bộ nhớ để inference, một chip có 24 GB bộ nhớ sẽ không đủ.

Memory footprint của model phụ thuộc vào model cũng như workload và các kỹ thuật tối ưu dùng để giảm mức dùng bộ nhớ. Vì không thể tính đến mọi kỹ thuật tối ưu và workload, trong phần này tôi chỉ phác các công thức tính gần đúng, giúp bạn hình dung sơ bộ cần bao nhiêu bộ nhớ để vận hành một model, cả khi inference lẫn training.

> **Lưu ý**
>
> Việc inference và training có memory profile khác nhau là một trong những lý do khiến chip cho training và cho inference phân hóa, như sẽ bàn ở Chương 9.

#### Bộ nhớ cần cho inference

Trong inference, chỉ forward pass được thực thi. Forward pass cần bộ nhớ cho weight của model. Gọi N là số parameter của model và M là bộ nhớ cần cho mỗi parameter; bộ nhớ cần để nạp các parameter của model là:

```text
N × M
```

Forward pass cũng cần bộ nhớ cho các giá trị activation. Model transformer cần bộ nhớ cho các key-value vector của attention mechanism. Bộ nhớ cho cả giá trị activation lẫn key-value vector tăng tuyến tính theo sequence length và batch size.

Với nhiều ứng dụng, có thể giả định bộ nhớ cho activation và key-value vector bằng 20% bộ nhớ cho weight của model. Nếu ứng dụng của bạn dùng context dài hơn hoặc batch size lớn hơn, bộ nhớ thực tế cần sẽ cao hơn. Với giả định này, memory footprint của model là:

```text
N × M × 1.2
```

Xét một model 13B parameter. Nếu mỗi parameter cần 2 byte, weight của model sẽ cần 13B × 2 byte = 26 GB. Tổng bộ nhớ cho inference sẽ là 26 GB × 1,2 = 31,2 GB.

Memory footprint của model tăng nhanh theo kích thước. Khi model ngày càng lớn, bộ nhớ trở thành nút thắt khi vận hành chúng.[8] Một model 70B parameter với 2 byte mỗi parameter sẽ cần tới 140 GB bộ nhớ chỉ cho weight.[9]

#### Bộ nhớ cần cho training

Để huấn luyện model, bạn cần bộ nhớ cho weight và activation của model, điều đã bàn ở trên. Ngoài ra, bạn cần bộ nhớ cho gradient và optimizer state, tỷ lệ theo số trainable parameter.

Nhìn chung, bộ nhớ cần cho training được tính như sau:

- Training memory = model weights + activations + gradients + optimizer states

> **Mẹo**
>
> Trong backward pass, mỗi trainable parameter cần một giá trị cho gradient cộng từ không đến hai giá trị cho optimizer state, tùy optimizer:
>
> - Optimizer SGD thuần không có state.
> - Optimizer momentum lưu một giá trị cho mỗi trainable parameter.
> - Optimizer Adam lưu hai giá trị cho mỗi trainable parameter.

Hãy hình dung bạn cập nhật mọi parameter trong một model 13B parameter bằng optimizer Adam. Vì mỗi trainable parameter có ba giá trị cho gradient và optimizer state, nếu mỗi giá trị cần hai byte để lưu, bộ nhớ cần cho gradient và optimizer state sẽ là:

```text
13 billion × 3 × 2 bytes = 78 GB
```

Tuy nhiên, nếu bạn chỉ có 1B trainable parameter, bộ nhớ cần cho gradient và optimizer state sẽ chỉ là:

```text
1 billion × 3 × 2 bytes = 6 GB
```

Một điều quan trọng cần lưu ý là trong công thức trước, tôi giả định bộ nhớ cần cho activation ít hơn bộ nhớ cần cho weight của model. Tuy nhiên, trong thực tế, bộ nhớ cho activation có thể lớn hơn nhiều. Nếu activation được lưu để tính gradient, bộ nhớ cho activation có thể lấn át hẳn bộ nhớ cho weight của model. Hình 7-5 cho thấy bộ nhớ cần cho activation so với bộ nhớ cần cho weight của các model Megatron ở nhiều quy mô khác nhau, theo bài báo [“Reducing Activation Recomputation in Large Transformer Models”](https://arxiv.org/abs/2205.05198) của Korthikanti et al. (2022).

Một cách giảm bộ nhớ cần cho activation là không lưu chúng. Thay vì lưu activation để dùng lại, bạn tính lại activation khi cần. Kỹ thuật này gọi là *gradient checkpointing* hay *activation recomputation*. Nó giảm yêu cầu bộ nhớ nhưng làm tăng thời gian training do phải tính lại.[10]

![Hình 7-5. Bộ nhớ cần cho activation có thể lấn át bộ nhớ cần cho weight của model. Hình từ Korthikanti et al., 2022.](images/07-finetuning/fig-05.png)

*Hình 7-5. Bộ nhớ cần cho activation có thể lấn át bộ nhớ cần cho weight của model. Hình từ Korthikanti et al., 2022.*

### Biểu diễn số

Trong các phép tính bộ nhớ cho đến giờ, tôi giả định mỗi giá trị chiếm hai byte bộ nhớ. Bộ nhớ cần để biểu diễn mỗi giá trị trong model đóng góp trực tiếp vào tổng memory footprint của model. Nếu bạn giảm một nửa bộ nhớ cần cho mỗi giá trị, bộ nhớ cần cho weight của model cũng giảm một nửa.

Trước khi bàn cách giảm bộ nhớ cần cho mỗi giá trị, nên hiểu về biểu diễn số. Các giá trị số trong neural network theo truyền thống được biểu diễn dưới dạng [số float](https://en.wikipedia.org/wiki/Floating-point_arithmetic). Họ định dạng floating point phổ biến nhất là họ FP, tuân theo chuẩn Floating-Point Arithmetic của Institute of Electrical and Electronics Engineers (IEEE) ([IEEE 754](https://en.wikipedia.org/wiki/IEEE_754)):

- FP32 dùng 32 bit (4 byte) để biểu diễn một số float. Định dạng này gọi là single precision.
- FP64 dùng 64 bit (8 byte) và gọi là double precision.
- FP16 dùng 16 bit (2 byte) và gọi là half precision.

Dù FP64 vẫn được dùng trong nhiều phép tính (tại thời điểm viết sách, FP64 là định dạng mặc định của NumPy và pandas), nó hiếm khi được dùng trong neural network vì memory footprint của nó. FP32 và FP16 phổ biến hơn. Các định dạng floating point phổ biến khác trong workload AI gồm *BF16* (BFloat16) và *TF32* (TensorFloat-32). BF16 được Google thiết kế để tối ưu hiệu năng AI trên [TPU](https://oreil.ly/BGXtn), còn TF32 được NVIDIA thiết kế cho [GPU](https://oreil.ly/0pZgw).[11]

Số cũng có thể được biểu diễn dưới dạng số nguyên. Dù chưa phổ biến bằng các định dạng floating, biểu diễn số nguyên đang ngày càng được ưa chuộng. Các định dạng số nguyên phổ biến là INT8 (số nguyên 8-bit) và INT4 (số nguyên 4-bit).[12]

Mỗi định dạng float thường có 1 bit biểu diễn dấu của số, tức âm hay dương. Các bit còn lại được chia giữa *range* (miền giá trị) và *precision* (độ chính xác):[13]

- **Range**: Số bit range quyết định miền giá trị mà định dạng biểu diễn được. Nhiều bit hơn nghĩa là miền rộng hơn. Điều này giống như có nhiều chữ số hơn cho phép bạn biểu diễn miền số rộng hơn.
- **Precision**: Số bit precision quyết định một số được biểu diễn chính xác đến đâu. Giảm số bit precision làm số kém chính xác đi. Ví dụ, nếu bạn chuyển 10,1234 sang định dạng chỉ hỗ trợ hai chữ số thập phân, giá trị này thành 10,12, kém chính xác hơn giá trị gốc.

Hình 7-6 cho thấy các định dạng floating point khác nhau cùng số bit range và precision của chúng.[14]

![Hình 7-6. Các định dạng số khác nhau với range và precision của chúng.](images/07-finetuning/fig-06.png)

*Hình 7-6. Các định dạng số khác nhau với range và precision của chúng.*

Các định dạng nhiều bit hơn được coi là *higher precision*. Chuyển một số từ định dạng độ chính xác cao sang định dạng độ chính xác thấp (ví dụ từ FP32 sang FP16) nghĩa là *giảm precision* của nó. Giảm precision có thể làm giá trị thay đổi hoặc gây lỗi. Bảng 7-3 cho thấy cách các giá trị FP32 được chuyển sang FP16, BF16 và TF32.

**Bảng 7-3. Chuyển từ giá trị FP32 sang các định dạng độ chính xác thấp hơn. Phần sai lệch in nghiêng.**

| **FP32** | **FP16** | **BF16** | **TF32** |
|---|---|---|---|
| 0.0123456789 | 0.01234*43603515625* | 0.0123*291* | 0.01234*43603515625* |
| 0.123456789 | 0.1234*7412109375* | 0.123*535* | 0.1234*130859375* |
| 1.23456789 | 1.234*375* | 1.234*38* | 1.234*375* |
| 12.3456789 | 12.34*375* | 12.3*75* | 12.34*375* |
| 123.456789 | 123.4*375* | 123.*5* | 123.4*375* |
| 1234.56789 | 123*5.0* | 123*2.0* | 1234.*0* |
| 12345.6789 | 1234*4.0* | 123*52.0* | 1234*4.0* |
| 123456.789 | **a** *INF* | 123*392.0* | 123456.*0* |
| 1234567.89 | *INF* | 123*6990.0* | 123*3920.0* |

**a** Các giá trị vượt ngoài miền của FP16 được làm tròn thành vô cực.

Lưu ý trong Bảng 7-3 rằng dù BF16 và FP16 có cùng số bit, BF16 dành nhiều bit cho range hơn và ít bit cho precision hơn. Điều này cho phép BF16 biểu diễn các giá trị lớn vượt ngoài miền của FP16. Tuy nhiên, nó cũng khiến BF16 kém chính xác hơn FP16. Ví dụ, 1.234,56789 là 1.235,0 ở FP16 (giá trị thay đổi 0,035%) nhưng là 1.232,0 ở BF16 (giá trị thay đổi 0,208%).

> **Cảnh báo**
>
> Khi dùng model, hãy bảo đảm nạp model đúng định dạng nó được thiết kế. Nạp model vào sai định dạng số có thể làm model thay đổi đáng kể. Ví dụ, Llama 2 khi ra mắt có weight ở BF16. Tuy nhiên, nhiều đội đã nạp model ở FP16 rồi bực bội khi thấy chất lượng model kém xa quảng cáo.[15] Dù sự hiểu lầm này làm nhiều người mất thời gian, mặt tích cực là nó buộc nhiều người phải tìm hiểu về biểu diễn số.

Định dạng phù hợp với bạn phụ thuộc vào phân bố giá trị số trong workload (chẳng hạn miền giá trị bạn cần), workload nhạy cảm thế nào với những thay đổi số nhỏ, và phần cứng bên dưới.[16]

### Quantization

Số bit cần để biểu diễn các giá trị của model càng ít thì memory footprint của model càng thấp. Một model 10B parameter ở định dạng 32-bit cần 40 GB cho weight, nhưng cùng model đó ở định dạng 16-bit chỉ cần 20 GB. Giảm precision, còn gọi là quantization, là cách rẻ và cực kỳ hiệu quả để giảm memory footprint của model. Nó dễ thực hiện và áp dụng được tổng quát cho nhiều task và kiến trúc. Trong bối cảnh ML, low precision thường chỉ mọi định dạng có ít bit hơn FP32 tiêu chuẩn.

> **Quantization và giảm precision**
>
> Nói chặt chẽ, chỉ khi định dạng đích là số nguyên thì mới là quantization. Tuy nhiên, trong thực tế, quantization được dùng để chỉ mọi kỹ thuật chuyển giá trị sang định dạng độ chính xác thấp hơn. Trong sách này, tôi dùng quantization để chỉ việc giảm precision, cho nhất quán với tài liệu trong ngành.

Để làm quantization, bạn cần quyết định quantize cái gì và khi nào:

- **Quantize cái gì**: Lý tưởng là bạn quantize thứ gì tiêu tốn nhiều bộ nhớ nhất, nhưng điều đó cũng phụ thuộc vào việc bạn quantize được gì mà không làm hại hiệu năng quá nhiều. Như đã bàn trong “Phép tính bộ nhớ”, những yếu tố đóng góp lớn vào memory footprint của model khi inference là weight và activation của model.[17] Weight quantization phổ biến hơn activation quantization, vì weight activation thường có tác động ổn định hơn lên hiệu năng và mất ít độ chính xác hơn.
- **Quantize khi nào**: Quantization có thể diễn ra trong khi training hoặc sau training. Post-training quantization (PTQ) nghĩa là quantize model sau khi nó đã được huấn luyện xong hoàn toàn. PTQ phổ biến hơn hẳn. Nó cũng liên quan hơn đến các nhà phát triển ứng dụng AI, những người thường không huấn luyện model.

#### Inference quantization

Trong những ngày đầu của deep learning, chuẩn mực là huấn luyện và serving model ở 32 bit với FP32. Từ cuối thập niên 2010, việc serving model ở 16 bit và thậm chí độ chính xác thấp hơn ngày càng phổ biến. Ví dụ, [Dettmers et al. (2022)](https://arxiv.org/abs/2208.07339) đã làm rất tốt việc quantize LLM xuống 8 bit với LLM.int8() và xuống 4 bit với QLoRA ([Dettmers et al., 2023](https://arxiv.org/abs/2305.14314)).

Model cũng có thể được serving ở *mixed precision*, trong đó giá trị được giảm precision khi có thể và giữ ở precision cao khi cần. Để serving model trên thiết bị, [Apple](https://oreil.ly/lqLfv) (2024) dùng một sơ đồ quantization pha trộn định dạng 2-bit và 4-bit, trung bình 3,5 bit mỗi weight. Cũng trong năm 2024, đón đầu các neural network 4-bit, NVIDIA công bố kiến trúc GPU mới, [Blackwell](https://oreil.ly/FIP9V), hỗ trợ inference model ở float 4-bit.

Khi xuống tới 8 bit trở xuống, biểu diễn số trở nên rắc rối hơn. Bạn có thể giữ giá trị parameter dạng float bằng một trong các định dạng [minifloat](https://en.wikipedia.org/wiki/Minifloat), như FP8 (8 bit) và FP4 (4 bit).[18] Tuy nhiên, phổ biến hơn là giá trị parameter được chuyển sang định dạng số nguyên, như INT8 hay INT4.

Quantization hiệu quả, nhưng có giới hạn. Bạn không thể dùng ít hơn 1 bit cho mỗi giá trị, và một số người đã thử biểu diễn 1-bit, ví dụ BinaryConnect ([Courbariaux et al., 2015](https://arxiv.org/abs/1511.00363)), Xnor-Net ([Rastegari et al., 2016](https://arxiv.org/abs/1603.05279)) và BitNet ([Wang et al., 2023](https://arxiv.org/abs/2310.11453)).[19]

Năm 2024, các nhà nghiên cứu Microsoft ([Ma et al.](https://arxiv.org/abs/2402.17764)) tuyên bố chúng ta đang bước vào kỷ nguyên LLM 1-bit khi giới thiệu BitNet b1.58, một language model dựa trên transformer chỉ cần 1,58 bit mỗi parameter và có hiệu năng tương đương Llama 2 16-bit ([Touvron et al., 2023](https://arxiv.org/abs/2307.09288)) ở quy mô tới 3,9B parameter, như trong Bảng 7-4.

**Bảng 7-4. Hiệu năng của BitNet b1.58 so với Llama 2 16-bit trên các benchmark khác nhau và ở các kích thước model khác nhau, tới 3,9B parameter (Ma et al., 2024).**

| **Model** | **Size** | **ARCe** | **ARCc** | **HS** | **BQ** | **OQ** | **PQ** | **WGe** |
|---|---|---|---|---|---|---|---|---|
| Llama LLM | 700M | 54.7 | 23.0 | 37.0 | 60.0 | 20.2 | 68.9 | 54.8 |
| BitNet b1.58 | 700M | 51.8 | 21.4 | 35.1 | 58.2 | 20.0 | 68.1 | 55.2 |
| Llama LLM | 1.3B | 56.9 | 23.5 | 38.5 | 59.1 | 21.6 | 70.0 | 53.9 |
| BitNet b1.58 | 1.3B | 54.9 | 24.2 | 37.7 | 56.7 | 19.6 | 68.8 | 55.8 |
| Llama LLM | 3B | 62.1 | 25.6 | 43.3 | 61.8 | 24.6 | 72.1 | 58.2 |
| BitNet b1.58 | 3B | 61.4 | 28.3 | 42.9 | 61.5 | 26.6 | 71.5 | 59.3 |
| BitNet b1.58 | 3.9B | 64.2 | 28.7 | 44.2 | 63.5 | 24.2 | 73.2 | 60.5 |

Giảm precision không chỉ giảm memory footprint mà thường còn cải thiện tốc độ tính toán. Thứ nhất, nó cho phép batch size lớn hơn, giúp model xử lý nhiều input song song hơn. Thứ hai, giảm precision tăng tốc tính toán, từ đó giảm thêm latency khi inference và thời gian training. Để minh họa, hãy xét phép cộng hai số. Nếu ta cộng từng bit một, và mỗi bit mất *t* nanô giây, thì 32 bit mất *32t* nanô giây còn 16 bit chỉ mất *16t* nanô giây. Tuy nhiên, giảm precision không phải lúc nào cũng giảm latency, do phải tính thêm để chuyển đổi định dạng.

Giảm precision cũng có mặt trái. Mỗi lần chuyển đổi thường gây một thay đổi nhỏ về giá trị, và nhiều thay đổi nhỏ có thể gây thay đổi lớn về hiệu năng. Nếu một giá trị nằm ngoài miền mà định dạng giảm precision biểu diễn được, nó có thể bị chuyển thành vô cực hoặc một giá trị tùy ý, làm chất lượng model giảm thêm. Làm thế nào để giảm precision mà ảnh hưởng ít nhất đến hiệu năng model là một lĩnh vực nghiên cứu sôi động, được các nhà phát triển model cũng như nhà sản xuất phần cứng và nhà phát triển ứng dụng theo đuổi.

Inference ở độ chính xác thấp đã trở thành chuẩn mực. Model được huấn luyện bằng định dạng độ chính xác cao để tối đa hóa hiệu năng, sau đó precision được giảm xuống cho inference. Các framework ML lớn, gồm PyTorch, TensorFlow và transformers của Hugging Face, cung cấp PTQ miễn phí chỉ với vài dòng code.

Một số thiết bị edge chỉ hỗ trợ inference đã quantize. Vì vậy, các framework cho inference trên thiết bị, như TensorFlow Lite và PyTorch Mobile, cũng cung cấp PTQ.

#### Training quantization

Quantization trong khi training chưa phổ biến bằng PTQ, nhưng đang được chú ý. Training quantization có hai mục tiêu riêng biệt:

1. Tạo ra một model hoạt động tốt ở độ chính xác thấp khi inference. Đây là để giải quyết thách thức chất lượng model có thể suy giảm trong post-training quantization.
2. Giảm thời gian và chi phí training. Quantization giảm memory footprint của model, cho phép huấn luyện model trên phần cứng rẻ hơn hoặc huấn luyện model lớn hơn trên cùng phần cứng. Quantization cũng tăng tốc tính toán, giúp giảm chi phí thêm nữa.

Một kỹ thuật quantization có thể giúp đạt một hoặc cả hai mục tiêu này.

Quantization-aware training (QAT) nhằm tạo ra model có chất lượng cao ở độ chính xác thấp khi inference. Với QAT, model mô phỏng hành vi độ chính xác thấp (ví dụ 8-bit) trong lúc training, nhờ đó model học được cách tạo đầu ra chất lượng cao ở độ chính xác thấp. Tuy nhiên, QAT không giảm thời gian training của model vì các phép tính vẫn được thực hiện ở độ chính xác cao. QAT thậm chí có thể làm tăng thời gian training do phải làm thêm việc mô phỏng hành vi độ chính xác thấp.

Ngược lại, huấn luyện model trực tiếp ở độ chính xác thấp có thể giúp đạt cả hai mục tiêu. Người ta đã thử huấn luyện model ở độ chính xác giảm từ năm 2016; xem [Hubara et al. (2016)](https://oreil.ly/D-wIG) và [Jacob et al. (2017)](https://arxiv.org/abs/1712.05877). [Character.AI (2024)](https://oreil.ly/J7kVB) chia sẻ rằng họ đã huấn luyện được model hoàn toàn ở INT8, giúp loại bỏ sự lệch precision giữa training và serving, đồng thời cải thiện đáng kể hiệu quả training. Tuy nhiên, training ở độ chính xác thấp khó làm hơn, vì backpropgation nhạy cảm hơn với độ chính xác thấp.[20] Training ở độ chính xác thấp thường được thực hiện ở [*mixed precision*](https://oreil.ly/pBaQM), trong đó một bản sao của weight được giữ ở precision cao nhưng các giá trị khác, như gradient và activation, được giữ ở precision thấp.[21] Bạn cũng có thể tính các giá trị weight ít nhạy cảm ở precision thấp và các giá trị weight nhạy cảm hơn ở precision cao. Ví dụ, LLM-QAT ([Liu et al., 2023](https://arxiv.org/abs/2305.17888)) quantize weight và activation xuống 4 bit nhưng giữ embedding ở 16 bit.

Các phần của model nên ở precision thấp có thể được thiết lập tự động bằng chức năng [*automatic mixed precision*](https://oreil.ly/JZRsd) (AMP) mà nhiều ML framework cung cấp.

Cũng có thể để các giai đoạn training khác nhau ở các mức precision khác nhau. Ví dụ, model có thể được huấn luyện ở precision cao nhưng finetune ở precision thấp. Điều này đặc biệt phổ biến với foundation model, khi đội huấn luyện model từ đầu có thể là một tổ chức có đủ compute để training ở precision cao. Sau khi model được công bố, các nhà phát triển có ít compute hơn có thể finetune model đó ở precision thấp.

## Các kỹ thuật Finetuning

Hy vọng phần trước đã làm rõ vì sao finetuning model quy mô lớn lại ngốn bộ nhớ đến vậy. Finetuning càng cần nhiều bộ nhớ thì càng ít người có đủ khả năng làm. Các kỹ thuật giảm memory footprint của model làm finetuning dễ tiếp cận hơn, cho phép nhiều người điều chỉnh model cho ứng dụng của mình hơn. Phần này tập trung vào các kỹ thuật finetuning tiết kiệm bộ nhớ, xoay quanh parameter-efficient finetuning.

Tôi cũng sẽ trình bày model merging, một cách tiếp cận thú vị nhưng mang tính thử nghiệm hơn để tạo model tùy biến. Dù model merging thường không được coi là finetuning, tôi đưa nó vào phần này vì nó bổ trợ cho finetuning. Finetuning may đo một model cho nhu cầu cụ thể. Model merging kết hợp nhiều model, thường là các model đã finetune, cho cùng mục đích đó.

Kết hợp nhiều model không phải ý tưởng mới, nhưng các loại model và kỹ thuật finetuning mới đã truyền cảm hứng cho nhiều kỹ thuật model merging sáng tạo, khiến phần này đặc biệt thú vị khi viết.

### Parameter-Efficient Finetuning

Trong những ngày đầu của finetuning, model đủ nhỏ để người ta finetune toàn bộ. Cách này gọi là *full finetuning*. Trong full finetuning, số trainable parameter đúng bằng số parameter.

Full finetuning có thể trông giống training. Khác biệt chính là training bắt đầu với weight được khởi tạo ngẫu nhiên, còn finetuning bắt đầu với weight đã được huấn luyện trước.

Như đã bàn trong “Phép tính bộ nhớ”, càng nhiều trainable parameter thì càng cần nhiều bộ nhớ. Xét một model 7B parameter:

- Nếu dùng định dạng 16-bit như FP16, chỉ riêng việc nạp weight của model đã cần 14 GB bộ nhớ.
- Full finetuning model này bằng optimizer Adam, cũng ở định dạng 16-bit, cần thêm 7B × 3 × 2 byte = 42 GB bộ nhớ.
- Tổng bộ nhớ cần cho weight, gradient và optimizer state của model khi đó là 14 GB + 42 GB = 56 GB.

56 GB vượt dung lượng bộ nhớ của hầu hết GPU phổ thông, vốn thường có 12–24 GB bộ nhớ, các GPU cao cấp hơn lên đến 48 GB. Và ước tính này còn chưa tính đến bộ nhớ cho activation.

> **Lưu ý**
>
> Để một model vừa với phần cứng cho trước, bạn có thể giảm memory footprint của model hoặc tìm cách dùng bộ nhớ phần cứng hiệu quả hơn. Các kỹ thuật như quantization và PEFT giúp giảm thiểu tổng memory footprint. Các kỹ thuật tập trung vào việc tận dụng bộ nhớ phần cứng tốt hơn gồm *CPU offloading*. Thay vì cố nhét cả model vào GPU, bạn có thể đẩy phần bộ nhớ dư sang CPU, như DeepSpeed đã minh chứng ([Rasley et al., 2020](https://oreil.ly/Np1Hn)).

Ta cũng chưa đề cập đến thực tế là full finetuning, đặc biệt là supervised finetuning và preference finetuning, thường cần rất nhiều dữ liệu có annotation chất lượng cao mà hầu hết mọi người không đủ khả năng có được. Do yêu cầu cao về bộ nhớ và dữ liệu của full finetuning, người ta bắt đầu làm *partial finetuning*. Trong partial finetuning, chỉ một số parameter của model được cập nhật. Ví dụ, nếu model có mười layer, bạn có thể đóng băng chín layer đầu và chỉ finetune layer cuối,[22] giảm số trainable parameter xuống còn 10% so với full finetuning.

Dù partial finetuning giảm được memory footprint, nó *parameter-inefficient* (kém hiệu quả về parameter). Partial finetuning cần nhiều trainable parameter để đạt hiệu năng gần với full finetuning. Một nghiên cứu của [Houlsby et al. (2019)](https://arxiv.org/abs/1902.00751) cho thấy với BERT large ([Devlin et al., 2018](https://arxiv.org/abs/1810.04805)), bạn cần cập nhật xấp xỉ 25% số parameter để đạt hiệu năng tương đương full finetuning trên benchmark GLUE ([Wang et al., 2018](https://arxiv.org/abs/1804.07461)). Hình 7-7 cho thấy đường cong hiệu năng của partial finetuning với các số lượng trainable parameter khác nhau.

![Hình 7-7. Đường màu xanh cho thấy partial finetuning cần nhiều trainable parameter để đạt hiệu năng tương đương full finetuning. Hình từ Houlsby et al. (2019).](images/07-finetuning/fig-07.png)

*Hình 7-7. Đường màu xanh cho thấy partial finetuning cần nhiều trainable parameter để đạt hiệu năng tương đương full finetuning. Hình từ Houlsby et al. (2019).*

Điều này đặt ra câu hỏi: Làm sao đạt hiệu năng gần với full finetuning trong khi dùng ít trainable parameter hơn đáng kể? Các kỹ thuật finetuning ra đời từ cuộc tìm kiếm này là parameter-efficient. Không có ngưỡng rõ ràng nào mà một phương pháp finetuning phải vượt qua để được coi là parameter-efficient. Tuy nhiên, nhìn chung, một kỹ thuật được coi là parameter-efficient nếu đạt được hiệu năng gần với full finetuning trong khi dùng ít hơn vài bậc độ lớn trainable parameter.

Ý tưởng PEFT (parameter-efficient finetuning) do Houlsby et al. (2019) đưa ra. Các tác giả cho thấy bằng cách chèn thêm parameter vào đúng chỗ trong model, bạn có thể đạt hiệu năng finetuning cao với một số ít trainable parameter. Họ chèn hai adapter module vào mỗi transformer block của một model BERT, như trong Hình 7-8.

![Hình 7-8. Bằng cách chèn hai adapter module vào mỗi transformer layer của model BERT và chỉ cập nhật các adapter, Houlsby et al. (2019) đạt được hiệu năng finetuning cao với một số ít trainable parameter.](images/07-finetuning/fig-08.png)

*Hình 7-8. Bằng cách chèn hai adapter module vào mỗi transformer layer của model BERT và chỉ cập nhật các adapter, Houlsby et al. (2019) đạt được hiệu năng finetuning cao với một số ít trainable parameter.*

Trong lúc finetuning, họ giữ nguyên các parameter gốc của model và chỉ cập nhật các adapter. Số trainable parameter là số parameter trong các adapter. Trên benchmark GLUE, họ đạt hiệu năng chỉ kém full finetuning 0,4% mà chỉ dùng 3% số trainable parameter. Đường màu cam trong Hình 7-7 cho thấy chênh lệch hiệu năng giữa full finetuning và finetuning dùng các kích thước adapter khác nhau.

Tuy nhiên, nhược điểm của cách này là làm tăng inference latency của model finetune. Các adapter đưa thêm layer, thêm bước tính toán vào forward pass, làm chậm inference.

PEFT cho phép finetuning trên phần cứng rẻ hơn, giúp nhiều nhà phát triển hơn hẳn tiếp cận được. Các phương pháp PEFT thường không chỉ parameter-efficient mà còn sample-efficient. Trong khi full finetuning có thể cần hàng chục nghìn đến hàng triệu ví dụ để đạt cải thiện chất lượng đáng kể, một số phương pháp PEFT có thể cho hiệu năng cao chỉ với vài nghìn ví dụ.

Vì sức hấp dẫn rõ ràng của PEFT, các kỹ thuật PEFT đang được phát triển nhanh chóng. Phần tiếp theo sẽ tổng quan các kỹ thuật này trước khi đi sâu vào kỹ thuật PEFT phổ biến nhất: LoRA.

#### Các kỹ thuật PEFT

Thế giới PEFT phong phú hiện nay nhìn chung chia thành hai nhóm: *phương pháp dựa trên adapter* và *phương pháp dựa trên soft prompt*. Tuy nhiên, có khả năng sẽ xuất hiện các nhóm mới trong tương lai.

*Phương pháp dựa trên adapter* chỉ mọi phương pháp thêm các module vào weight của model, chẳng hạn phương pháp của [Houlsby et al. (2019)](https://arxiv.org/abs/1902.00751). Vì các phương pháp dựa trên adapter bao gồm việc thêm parameter, chúng còn được gọi là *additive method*.

Tại thời điểm viết sách, LoRA ([Hu et al., 2021](https://arxiv.org/abs/2106.09685)) là phương pháp dựa trên adapter phổ biến nhất, bỏ xa phần còn lại, và sẽ là chủ đề của phần sau. Các phương pháp dựa trên adapter khác gồm BitFit ([Zaken et al., 2021](https://arxiv.org/abs/2106.10199)), ra đời khoảng cùng thời với LoRA. Các phương pháp adapter mới hơn gồm IA3 ([Liu et al., 2022](https://oreil.ly/avDPk)), có chiến lược batching hỗn hợp task hiệu quả nên đặc biệt hấp dẫn cho multi-task finetuning. Nó được chứng minh là vượt LoRA và thậm chí full finetuning trong một số trường hợp. LongLoRA ([Chen et al., 2023](https://arxiv.org/abs/2309.12307)) là một biến thể LoRA tích hợp các kỹ thuật sửa đổi attention để mở rộng context length.

Nếu các phương pháp dựa trên adapter thêm trainable parameter vào kiến trúc model, thì các phương pháp dựa trên soft prompt thay đổi cách model xử lý input bằng cách đưa vào các token đặc biệt huấn luyện được. Các token thêm này được đưa vào model cùng với input token. Chúng được gọi là *soft prompt* vì, giống như input (hard prompt), soft prompt cũng dẫn hướng hành vi của model. Tuy nhiên, soft prompt khác hard prompt ở hai điểm:

- Hard prompt con người đọc được. Chúng thường gồm các token *rời rạc* như “I”, “write”, “a” và “lot”. Ngược lại, soft prompt là các vector liên tục, giống embedding vector, và con người không đọc được.
- Hard prompt là tĩnh và không huấn luyện được, còn soft prompt có thể được tối ưu bằng backpropagation trong quá trình tuning, cho phép điều chỉnh chúng cho các task cụ thể.

Một số người mô tả soft prompting là sự giao thoa giữa prompt engineering và finetuning. Hình 7-9 minh họa cách dùng soft prompt cùng hard prompt để dẫn hướng hành vi của model.

![Hình 7-9. Hard prompt và soft prompt có thể được kết hợp để thay đổi hành vi của model.](images/07-finetuning/fig-09.png)

*Hình 7-9. Hard prompt và soft prompt có thể được kết hợp để thay đổi hành vi của model.*

Soft prompt tuning với tư cách một lĩnh vực con có đặc trưng là một loạt kỹ thuật tên nghe na ná nhau dễ gây nhầm lẫn, như prefix-tuning ([Li and Liang, 2021](https://arxiv.org/abs/2101.00190)), P-Tuning ([Liu et al., 2021](https://arxiv.org/abs/2103.10385)) và prompt tuning ([Lester et al., 2021](https://arxiv.org/abs/2104.08691)).[23] Chúng khác nhau chủ yếu ở vị trí chèn soft prompt. Ví dụ, prefix tuning thêm các soft prompt token vào trước input ở mỗi transformer layer, còn prompt tuning chỉ thêm soft prompt token vào trước input đã được embed. Nếu bạn muốn dùng bất kỳ kỹ thuật nào trong số này, nhiều PEFT framework đã cài đặt sẵn cho bạn.

Để hình dung những phương pháp PEFT nào đang được dùng, tôi đã phân tích hơn 1.000 issue đang mở trên [GitHub repository huggingface/peft](https://github.com/huggingface/peft) vào tháng 10/2024. Giả định là nếu ai đó dùng một kỹ thuật, họ dễ báo lỗi hoặc hỏi về nó hơn. Hình 7-10 cho thấy kết quả. Với “P-Tuning”, tôi tìm các từ khóa “p_tuning” và “p tuning” để tính đến các cách viết khác nhau.

![Hình 7-10. Số issue tương ứng với các kỹ thuật finetuning khác nhau từ GitHub repository huggingface/peft. Đây là chỉ số đại diện để ước lượng độ phổ biến của từng kỹ thuật.](images/07-finetuning/fig-10.png)

*Hình 7-10. Số issue tương ứng với các kỹ thuật finetuning khác nhau từ GitHub repository huggingface/peft. Đây là chỉ số đại diện để ước lượng độ phổ biến của từng kỹ thuật.*

Từ phân tích này, rõ ràng LoRA chiếm ưu thế. Soft prompt ít phổ biến hơn, nhưng dường như đang được quan tâm ngày càng nhiều từ những người muốn tùy biến hơn mức prompt engineering cho phép nhưng không muốn đầu tư vào finetuning.

Vì LoRA phổ biến, phần tiếp theo tập trung vào cách LoRA hoạt động và cách nó giải quyết thách thức mà các phương pháp dựa trên adapter thời đầu đặt ra. Kể cả khi bạn không dùng LoRA, phần đào sâu này cũng sẽ cho bạn một framework để khám phá các phương pháp finetuning khác.

#### LoRA

Khác với phương pháp adapter gốc của [Houlsby et al. (2019)](https://arxiv.org/abs/1902.00751), LoRA (Low-Rank Adaptation) ([Hu et al., 2021](https://arxiv.org/abs/2106.09685)) đưa thêm parameter theo cách không phát sinh thêm inference latency. Thay vì thêm layer vào base model, LoRA dùng các module có thể merge trở lại vào layer gốc.

Bạn có thể áp dụng LoRA cho từng weight matrix riêng lẻ. Cho một weight matrix, LoRA phân rã ma trận này thành tích của hai ma trận nhỏ hơn, rồi cập nhật hai ma trận nhỏ đó trước khi merge chúng trở lại vào ma trận gốc.

Xét weight matrix *W* có kích thước *n* × *m*. LoRA hoạt động như sau:

1. Trước tiên, chọn kích thước của các ma trận nhỏ hơn. Gọi *r* là giá trị được chọn. Tạo hai ma trận: *A* (kích thước *n* × *r*) và *B* (kích thước *r* × *m*). Tích của chúng là *W*_AB, có cùng kích thước với *W*. *r* là LoRA *rank*.
2. Cộng *W*_AB vào weight matrix gốc *W* để tạo weight matrix mới *W*ʹ. Dùng *W*ʹ thay cho *W* như một phần của model. Bạn có thể dùng hyperparameter α để quyết định *W*_AB đóng góp bao nhiêu vào ma trận mới: *W*ʹ = *W* + (α/*r*) *W*_AB
3. Trong lúc finetuning, chỉ cập nhật các parameter trong *A* và *B*. *W* được giữ nguyên.

Hình 7-11 minh họa quá trình này.

![Hình 7-11. Để áp dụng LoRA cho weight matrix W, hãy phân rã nó thành tích của hai ma trận A và B. Trong lúc finetuning, chỉ A và B được cập nhật. W được giữ nguyên.](images/07-finetuning/fig-11.png)

*Hình 7-11. Để áp dụng LoRA cho weight matrix W, hãy phân rã nó thành tích của hai ma trận A và B. Trong lúc finetuning, chỉ A và B được cập nhật. W được giữ nguyên.*

> **Lưu ý**
>
> LoRA (Low-Rank Adaptation) được xây dựng trên khái niệm *low-rank factorization* (phân rã hạng thấp), một kỹ thuật giảm chiều đã có từ lâu. Ý tưởng chính là bạn có thể phân rã một ma trận lớn thành tích của hai ma trận nhỏ hơn để giảm số parameter, từ đó giảm cả yêu cầu tính toán lẫn bộ nhớ. Ví dụ, một ma trận `9 × 9` có thể được phân rã thành tích của hai ma trận kích thước `9 × 1` và `1 × 9`. Ma trận gốc có 81 parameter, còn hai ma trận thừa số cộng lại chỉ có 18 parameter.
>
> Số cột của ma trận phân rã thứ nhất và số cột của ma trận phân rã thứ hai tương ứng với rank của phép phân rã. Ma trận gốc là *full-rank*, còn hai ma trận nhỏ hơn biểu diễn một xấp xỉ low-rank.
>
> Dù phép phân rã có thể giảm đáng kể số parameter, nó là lossy vì chỉ xấp xỉ ma trận gốc. Rank càng cao, phép phân rã giữ lại được càng nhiều thông tin từ ma trận gốc.

Giống phương pháp adapter gốc, LoRA là parameter-efficient và sample-efficient. Phép phân rã cho phép LoRA dùng còn ít trainable parameter hơn nữa. Bài báo LoRA cho thấy, với GPT-3, LoRA đạt hiệu năng tương đương hoặc tốt hơn full finetuning trên một số task trong khi chỉ dùng ~4,7M trainable parameter, tức 0,0027% so với full finetuning.

**Vì sao LoRA hiệu quả?**

Các phương pháp parameter-efficient như LoRA đã phổ biến đến mức nhiều người coi chúng là hiển nhiên. *Nhưng tại sao parameter efficiency lại khả thi?* Nếu một model cần nhiều parameter để học một số hành vi trong pre-training, chẳng phải nó cũng nên cần nhiều parameter để thay đổi hành vi trong finetuning sao?

Có thể đặt câu hỏi tương tự cho dữ liệu. Nếu model cần nhiều dữ liệu để học một hành vi, chẳng phải nó cũng nên cần nhiều dữ liệu để thay đổi hành vi đó một cách đáng kể sao? Sao lại có chuyện bạn cần hàng triệu hay hàng tỷ ví dụ để pre-train một model, nhưng chỉ cần vài trăm hay vài nghìn ví dụ để finetune nó?

Nhiều bài báo lập luận rằng tuy LLM có nhiều parameter, chúng có intrinsic dimension (số chiều nội tại) rất thấp; xem [Li et al. (2018)](https://arxiv.org/abs/1804.08838); [Aghajanyan et al. (2020)](https://arxiv.org/abs/2012.13255); và [Hu et al. (2021)](https://arxiv.org/abs/2106.09685). Họ cho thấy *pre-training ngầm tối thiểu hóa intrinsic dimension của model*. Đáng ngạc nhiên là model lớn hơn thường có intrinsic dimension thấp hơn sau pre-training. Điều này gợi ý rằng pre-training đóng vai trò như một framework nén cho các task downstream. Nói cách khác, LLM được huấn luyện càng tốt thì càng dễ finetune bằng một số ít trainable parameter và một lượng nhỏ dữ liệu.

Bạn có thể thắc mắc, nếu low-rank factorization hiệu quả đến thế, *sao không dùng LoRA cho cả pre-training?* Thay vì pre-train một model lớn rồi chỉ áp dụng low-rank factorization khi finetuning, liệu ta có thể phân rã model ngay từ đầu cho pre-training? Low-rank pre-training có thể giảm đáng kể số parameter của model, giảm đáng kể thời gian và chi phí pre-training.

Suốt thập niên 2010, nhiều người đã thử huấn luyện neural network low-rank, tiêu biểu trong các nghiên cứu như “Low-Rank Matrix Factorization for Deep Neural Network Training with High-Dimensional Output Targets” ([Sainath et al., 2013](https://oreil.ly/xzdiG)), “Semi-Orthogonal Low-Rank Matrix Factorization for Deep Neural Networks” ([Povey et al., 2018](https://oreil.ly/LHLNz)) và “Speeding up Convolutional Neural Networks with Low Rank Expansions” ([Jaderberg et al., 2014](https://oreil.ly/BR63I)).

Low-rank factorization đã được chứng minh là hiệu quả ở quy mô nhỏ hơn. Ví dụ, bằng cách áp dụng nhiều chiến lược phân rã, gồm thay phép convolution 3 × 3 bằng convolution 1 × 1, SqueezeNet ([Iandola et al., 2016](https://arxiv.org/abs/1602.07360)) đạt độ chính xác ngang AlexNet trên ImageNet mà dùng ít hơn 50 lần số parameter.

Những nỗ lực gần đây hơn nhằm huấn luyện LLM low-rank gồm ReLoRA ([Lialin et al., 2023](https://arxiv.org/abs/2307.05695)) và GaLore ([Zhao et al., 2024](https://arxiv.org/abs/2403.03507)). ReLoRA hoạt động với các model dựa trên transformer tới 1,3B parameter. GaLore đạt hiệu năng tương đương model full-rank ở 1B parameter và hiệu năng đầy hứa hẹn ở 7B parameter.

Có thể một ngày không xa, các nhà nghiên cứu sẽ tìm ra cách mở rộng low-rank pre-training lên hàng trăm tỷ parameter. Tuy nhiên, nếu [lập luận của Aghajanyan et al.](https://arxiv.org/abs/2012.13255) là đúng (rằng pre-training ngầm nén intrinsic dimension của model) thì full-rank pre-training vẫn cần thiết để giảm intrinsic dimension của model đủ đến mức low-rank factorization có thể hoạt động. Sẽ rất thú vị khi nghiên cứu xem chính xác cần bao nhiêu full-rank training trước khi có thể chuyển sang low-rank training.

**Cấu hình LoRA**

Để áp dụng LoRA, bạn cần quyết định áp dụng LoRA cho những weight matrix nào và rank của mỗi phép phân rã. Phần này bàn các cân nhắc cho từng quyết định đó.

LoRA có thể được áp dụng cho từng weight matrix riêng lẻ. Do đó, hiệu quả của LoRA không chỉ phụ thuộc vào việc LoRA được áp dụng cho ma trận nào mà còn vào kiến trúc model, vì các kiến trúc khác nhau có các weight matrix khác nhau.

Dù đã có ví dụ dùng LoRA với các kiến trúc khác, như convolutional neural network ([Dutt et al., 2023](https://arxiv.org/abs/2305.08252); [Zhong et al., 2024](https://arxiv.org/abs/2401.17868); [Aleem et al., 2024](https://arxiv.org/abs/2402.04964)), LoRA chủ yếu được dùng cho model transformer.[24] LoRA thường được áp dụng nhất cho bốn weight matrix trong các attention module: ma trận query (*W*_q), key (*W*_k), value (*W*_v) và output projection (*W*_o).

Thông thường, LoRA được áp dụng đồng đều cho mọi ma trận cùng loại trong model. Ví dụ, áp dụng LoRA cho ma trận query nghĩa là áp dụng LoRA cho mọi ma trận query trong model.

Cách đơn giản nhất là bạn có thể áp dụng LoRA cho tất cả các ma trận attention này. Tuy nhiên, thường thì bạn bị giới hạn bởi bộ nhớ phần cứng và chỉ chứa được một số trainable parameter cố định. Với ngân sách trainable parameter cố định, bạn nên áp dụng LoRA cho ma trận nào để tối đa hóa hiệu năng?

Khi finetune GPT-3 175B, Hu et al. (2021) đặt ngân sách trainable parameter là 18M, tức 0,01% tổng số parameter của model. Ngân sách này cho phép họ áp dụng LoRA cho:

1. Một ma trận với rank 8
2. Hai ma trận với rank 4
3. Cả bốn ma trận với rank 2

> **Lưu ý**
>
> GPT-3 175B có 96 transformer layer với model dimension 12.288. Áp dụng LoRA với rank = 2 cho cả bốn ma trận sẽ cho (12.288 × 2 × 2) × 4 = 196.608 trainable parameter mỗi layer, hay 18.874.368 trainable parameter cho toàn bộ model.

Họ nhận thấy áp dụng LoRA cho cả bốn ma trận với rank = 2 cho hiệu năng tốt nhất trên các benchmark WikiSQL ([Zhong et al., 2017](https://arxiv.org/abs/1709.00103)) và MultiNLI (Multi-Genre Natural Language Inference) ([Williams et al., 2017](https://oreil.ly/mqHMU)). Bảng 7-5 cho thấy kết quả của họ. Tuy nhiên, các tác giả gợi ý rằng nếu chỉ chọn được hai ma trận attention thì ma trận query và value thường cho kết quả tốt nhất.

**Bảng 7-5. Hiệu năng của LoRA với ngân sách 18M trainable parameter. Kết quả từ LoRA (Hu et al., 2021).**

|  | **Số trainable parameter = 18M** |  |  |  |  |  |  |
|---|---|---|---|---|---|---|---|
| Weight type | W_q | W_k | W_v | W_o | W_q, W_k | W_q, W_v | W_q, W_k, W_v, W_o |
| Rank r | 8 | 8 | 8 | 8 | 4 | 4 | 2 |
| WikiSQL (± 0.5%) | 70.4 | 70.0 | 73.0 | 73.2 | 71.4 | **73.7** | **73.7** |
| MultiNLI (± 0.1%) | 91.0 | 90.8 | 91.0 | 91.3 | 91.3 | 91.3 | **91.7** |

Quan sát thực nghiệm cho thấy áp dụng LoRA cho nhiều weight matrix hơn, gồm cả các ma trận feedforward, cho kết quả tốt hơn. Ví dụ, Databricks cho thấy mức tăng hiệu năng lớn nhất họ có được là từ việc áp dụng LoRA cho tất cả các feedforward layer ([Sooriyarachchi, 2023](https://oreil.ly/zzREV)). [Fomenko et al. (2024)](https://arxiv.org/html/2404.05086v1) lưu ý rằng LoRA dựa trên feedforward có thể bổ trợ cho LoRA dựa trên attention, dù LoRA dựa trên attention thường hiệu quả hơn trong giới hạn bộ nhớ.

Cái hay của LoRA là dù hiệu năng phụ thuộc vào rank, các nghiên cứu cho thấy *một r nhỏ, chẳng hạn từ 4 đến 64, thường đủ cho nhiều use case*. *r* nhỏ hơn nghĩa là ít LoRA parameter hơn, tức memory footprint thấp hơn.

Các tác giả LoRA ngạc nhiên nhận thấy tăng giá trị *r* không làm tăng hiệu năng finetuning. Quan sát này nhất quán với báo cáo của Databricks rằng “tăng *r* quá một giá trị nhất định có thể không đem lại cải thiện nào nhận thấy được về chất lượng đầu ra của model” (Sooriyarachchi, 2023).[25] Một số người cho rằng *r* cao hơn thậm chí có thể gây hại vì dẫn đến overfitting. Tuy nhiên, trong một số trường hợp, có thể cần rank cao hơn. [Raschka (2023)](https://oreil.ly/A-d5f) nhận thấy *r* = 256 đạt hiệu năng tốt nhất trên các task của ông.

Một hyperparameter LoRA khác bạn có thể cấu hình là giá trị α quyết định tích *W*_AB đóng góp bao nhiêu vào ma trận mới khi merge: *W*ʹ = *W* + (α/*r*) *W*_AB. Trong thực tế, tôi thường thấy α được chọn sao cho tỉ lệ α : *r* nằm trong khoảng từ 1:8 đến 8:1, nhưng tỉ lệ tối ưu thay đổi tùy trường hợp. Ví dụ, nếu *r* nhỏ, bạn có thể muốn α lớn hơn, và nếu *r* lớn, bạn có thể muốn α nhỏ hơn. Cần thử nghiệm để xác định tổ hợp (*r*, α) tốt nhất cho use case của bạn.

**Serving LoRA adapter**

LoRA không chỉ cho phép bạn finetune model với ít bộ nhớ và dữ liệu hơn, mà còn đơn giản hóa việc serving nhiều model nhờ tính module hóa. Để hiểu lợi ích này, hãy xem cách serving một model đã finetune bằng LoRA.

Nhìn chung, có hai cách serving một model đã finetune bằng LoRA:

1. Merge LoRA weight *A* và *B* vào model gốc để tạo ma trận mới Wʹ trước khi serving model finetune. Vì không phải tính thêm gì trong lúc inference, không phát sinh thêm latency.
2. Giữ *W*, *A* và *B* tách biệt khi serving. Việc merge *A* và *B* trở lại *W* diễn ra trong lúc inference, làm tăng latency. Lựa chọn thứ nhất thường tốt hơn nếu bạn chỉ phải serving một model LoRA, còn lựa chọn thứ hai thường tốt hơn cho *multi-LoRA serving*, tức serving nhiều model LoRA dùng chung một base model. Hình 7-12 minh họa multi-LoRA serving khi bạn giữ các LoRA adapter tách biệt.

![Hình 7-12. Giữ các LoRA adapter tách biệt cho phép tái sử dụng cùng một ma trận full-rank W trong multi-LoRA serving.](images/07-finetuning/fig-12.png)

*Hình 7-12. Giữ các LoRA adapter tách biệt cho phép tái sử dụng cùng một ma trận full-rank W trong multi-LoRA serving.*

Với multi-LoRA serving, tuy lựa chọn 2 thêm overhead về latency, nó giảm đáng kể dung lượng lưu trữ cần thiết. Xét tình huống bạn finetune một model cho mỗi khách hàng bằng LoRA. Với 100 khách hàng, bạn có 100 model finetune, tất cả dùng chung một base model. Với lựa chọn 1, bạn phải lưu 100 ma trận full-rank *W*ʹ. Với lựa chọn 2, bạn chỉ phải lưu một ma trận full-rank *W* và 100 bộ ma trận nhỏ hơn (*A*, *B*).

Để dễ hình dung, giả sử ma trận gốc *W* có kích thước `4096 × 4096` (16,8M parameter). Nếu rank của LoRA là 8, số parameter trong *A* và *B* là `4096 × 8 × 2 = 65,536`:

- Với lựa chọn 1, 100 ma trận full-rank *W*ʹ tổng cộng `16.8M × 100 = 1.68B` parameter.
- Với lựa chọn 2, một ma trận full-rank *W* và 100 bộ ma trận nhỏ (*A*, *B*) tổng cộng: `16.8M + 65,536 × 100 = 23.3M` parameter.

Lựa chọn 2 cũng giúp chuyển giữa các task nhanh hơn. Giả sử bạn đang serving khách hàng *X* bằng model của khách hàng này. Để chuyển sang serving khách hàng *Y*, thay vì nạp toàn bộ weight matrix của khách hàng này, bạn chỉ cần nạp LoRA adapter của Y, có thể giảm đáng kể thời gian nạp. Tuy giữ *A* và *B* tách biệt phát sinh thêm latency, có những kỹ thuật tối ưu để giảm thiểu phần latency thêm đó. [GitHub repository của sách](https://github.com/chiphuyen/aie-book) có hướng dẫn từng bước cách làm.

Multi-LoRA serving giúp dễ dàng kết hợp nhiều model chuyên biệt. Thay vì một model lớn mạnh cho nhiều task, bạn có thể có một LoRA adapter cho mỗi task. Ví dụ, Apple dùng nhiều [LoRA adapter](https://oreil.ly/vfXqE) để điều chỉnh cùng một base model 3B parameter cho các tính năng khác nhau của iPhone (2024). Họ dùng các kỹ thuật quantization để giảm thêm memory footprint của base model và các adapter này, cho phép serving tất cả ngay trên thiết bị.

Tính module hóa của LoRA adapter nghĩa là LoRA adapter có thể được chia sẻ và tái sử dụng. Có những LoRA adapter đã finetune công khai mà bạn có thể dùng như dùng model pre-trained. Bạn có thể tìm chúng trên [Hugging Face](https://oreil.ly/T08JJ)[26] hoặc các sáng kiến như [AdapterHub](https://adapterhub.ml/).

Bạn có thể thắc mắc: “LoRA nghe hay đấy, nhưng cái giá là gì?” Nhược điểm chính của LoRA là hiệu năng không mạnh bằng full finetuning. Nó cũng khó làm hơn full finetuning vì phải sửa phần cài đặt của model, đòi hỏi hiểu kiến trúc model và kỹ năng lập trình. Tuy nhiên, đây thường chỉ là vấn đề với các base model ít phổ biến. Các PEFT framework (như [PEFT của Hugging Face](https://github.com/huggingface/peft), [Axolotl](https://github.com/axolotl-ai-cloud/axolotl), [unsloth](https://github.com/unslothai/unsloth) và [LitGPT](https://github.com/Lightning-AI/litgpt)) nhiều khả năng hỗ trợ sẵn LoRA cho các base model phổ biến.

**Quantized LoRA**

Sự trỗi dậy nhanh chóng của LoRA đã dẫn đến vô số biến thể LoRA. Một số nhằm giảm số trainable parameter hơn nữa. Tuy nhiên, như trong Bảng 7-6, bộ nhớ của một LoRA adapter rất nhỏ so với bộ nhớ của weight model. Giảm số LoRA parameter chỉ làm giảm tổng memory footprint một tỷ lệ nhỏ.

**Bảng 7-6. Bộ nhớ cần cho LoRA weight so với bộ nhớ cần cho weight của model.**

|  | **Bộ nhớ weight của model (16 bit)** | **LoRA trainable params (r=2, ma trận query & key)** | **Bộ nhớ LoRA adapter (16 bit)** |
|---|---|---|---|
| Llama 2 (13B) | 26 GB | 3.28M | 6.55 MB |
| GPT-3 (175B) | 350 GB | 18.87M | 37.7 MB |

Thay vì cố giảm số parameter của LoRA, bạn có thể giảm mức dùng bộ nhớ hiệu quả hơn bằng cách quantize weight, activation và/hoặc gradient của model trong lúc finetuning. Một phiên bản LoRA quantize sớm đầy hứa hẹn là QLoRA ([Dettmers et al., 2023](https://arxiv.org/abs/2305.14314)).[27] Trong bài báo LoRA gốc, khi finetuning, weight của model được lưu bằng 16 bit. QLoRA lưu weight của model ở 4 bit nhưng dequantize (chuyển ngược) chúng về BF16 khi tính forward pass và backward pass.

Định dạng 4-bit mà QLoRA dùng là NF4 (NormalFloat-4), quantize giá trị dựa trên nhận định rằng weight pre-trained thường theo phân phối chuẩn với trung vị bằng không. Ngoài quantization 4-bit, QLoRA còn dùng paged optimizer để tự động chuyển dữ liệu giữa CPU và GPU khi GPU hết bộ nhớ, đặc biệt với sequence length dài. Các kỹ thuật này cho phép finetune model 65B parameter trên một GPU 48 GB duy nhất.

Các tác giả finetune nhiều model, gồm Llama 7B đến 65B, ở chế độ 4-bit. Họ model thu được, gọi là Guanaco, cho hiệu năng cạnh tranh trên cả benchmark công khai lẫn comparative evaluation. Bảng 7-7 cho thấy điểm Elo của các model Guanaco, GPT-4 và ChatGPT vào tháng 5/2023, do GPT-4 chấm. Dù Guanaco 65B không vượt GPT-4, nó thường được ưa thích hơn ChatGPT.

**Bảng 7-7. Điểm Elo của các model Guanaco so với các model phổ biến vào tháng 5/2023, dùng GPT-4 làm giám khảo. Thí nghiệm từ QLoRA (Dettmers et al., 2023).**

| **Model** | **Size** | **Elo** |
|---|---|---|
| GPT-4 | - | 1348 ± 1 |
| Guanaco 65B | 41 GB | 1022 ± 1 |
| Guanaco 33B | 21 GB | 992 ± 1 |
| Vicuna 13B | 26 GB | 974 ± 1 |
| ChatGPT | - | 966 ± 1 |
| Guanaco 13B | 10 GB | 916 ± 1 |
| Bard | - | 902 ± 1 |
| Guanaco 7B | 6 GB | 879 ± 1 |

Hạn chế chính của QLoRA là quantization NF4 tốn kém. QLoRA giảm được memory footprint nhưng có thể làm tăng thời gian training do tốn thêm thời gian cho các bước quantize và dequantize.

Vì hứa hẹn tiết kiệm bộ nhớ, quantized LoRA là một lĩnh vực nghiên cứu sôi động. Ngoài QLoRA, các công trình quantized LoRA gồm QA-LoRA ([Xu et al., 2023](https://arxiv.org/abs/2309.14717)), ModuLoRA ([Yin et al., 2023](https://arxiv.org/abs/2309.16119)) và IR-QLoRA ([Qin et al., 2024](https://arxiv.org/abs/2402.05445)).

### Model Merging và Multi-Task Finetuning

Nếu finetuning cho phép bạn tạo model tùy biến bằng cách thay đổi một model duy nhất, model merging cho phép bạn tạo model tùy biến bằng cách kết hợp nhiều model. Model merging linh hoạt hơn so với chỉ finetuning. Bạn có thể lấy hai model có sẵn và merge chúng để tạo ra một model mới, hy vọng là hữu ích hơn. Bạn cũng có thể finetune bất kỳ hoặc tất cả model thành phần trước khi merge.

Dù không bắt buộc phải finetune thêm model đã merge, hiệu năng của nó thường có thể được cải thiện bằng finetuning. Nếu không finetuning, model merging có thể được thực hiện không cần GPU, khiến merging đặc biệt hấp dẫn với những nhà phát triển model độc lập không có nhiều compute.

Mục tiêu của model merging là tạo ra một model duy nhất đem lại nhiều giá trị hơn việc dùng riêng từng model thành phần. Giá trị tăng thêm có thể đến từ hiệu năng cải thiện. Ví dụ, nếu bạn có hai model giỏi những thứ khác nhau trên cùng một task, bạn có thể merge chúng thành một model giỏi hơn cả hai trên task đó. Hãy hình dung một model trả lời được 60% câu hỏi đầu và một model khác trả lời được 60% câu hỏi cuối. Kết hợp lại, có lẽ chúng trả lời được 80% câu hỏi.

Giá trị tăng thêm cũng có thể đến từ memory footprint giảm, dẫn đến giảm chi phí. Ví dụ, nếu bạn có hai model làm được các task khác nhau, chúng có thể được merge thành một model làm được cả hai task nhưng ít parameter hơn. Điều này đặc biệt hấp dẫn với các model dựa trên adapter. Với hai model được finetune trên cùng một base model, bạn có thể gộp các adapter của chúng thành một adapter duy nhất.

Một use case quan trọng của model merging là multi-task finetuning. Không có model merging, nếu muốn finetune model cho nhiều task, bạn thường phải theo một trong các cách sau:

- **Simultaneous finetuning**: Bạn tạo một dataset có ví dụ cho tất cả các task và finetune model trên dataset này để model học mọi task cùng lúc. Tuy nhiên, vì học nhiều kỹ năng cùng lúc thường khó hơn, cách này thường cần nhiều dữ liệu và training hơn.
- **Sequential finetuning**: Bạn có thể finetune model trên từng task riêng nhưng lần lượt. Sau khi huấn luyện model trên task A, huấn luyện nó trên task B, và cứ thế. Giả định là model học từng task một sẽ dễ hơn. Đáng tiếc, neural network dễ bị catastrophic forgetting (quên thảm khốc) ([Kirkpatrick et al., 2016](https://arxiv.org/abs/1612.00796)). Model có thể quên cách làm task cũ khi được huấn luyện trên task mới, khiến hiệu năng trên các task trước giảm đáng kể.

Model merging đem đến một phương pháp khác cho multi-task finetuning. Bạn có thể finetune model trên các task khác nhau riêng rẽ nhưng song song. Xong rồi, các model khác nhau này được merge lại. Finetune riêng trên từng task cho phép model học task đó tốt hơn. Vì không có học tuần tự, ít rủi ro catastrophic forgetting hơn.

Model merging cũng hấp dẫn khi bạn phải deploy model lên các thiết bị như điện thoại, laptop, ô tô, đồng hồ thông minh và robot trong kho hàng. On-device deployment thường khó vì dung lượng bộ nhớ trên thiết bị hạn chế. Thay vì nhồi nhiều model cho các task khác nhau vào một thiết bị, bạn có thể merge các model này thành một model làm được nhiều task mà cần ít bộ nhớ hơn nhiều.

On-device deployment là cần thiết cho các use case mà dữ liệu không được rời khỏi thiết bị (thường vì quyền riêng tư), hoặc nơi truy cập internet hạn chế hay không ổn định. On-device deployment cũng có thể giảm đáng kể chi phí inference. Càng đẩy được nhiều tính toán xuống thiết bị người dùng, bạn càng ít phải trả cho data center.[28]

Model merging là một cách để làm *federated learning* ([McMahan et al., 2016](https://arxiv.org/abs/1602.05629)), trong đó nhiều thiết bị huấn luyện cùng một model bằng dữ liệu riêng. Ví dụ, nếu bạn deploy model X lên nhiều thiết bị, mỗi bản sao của X có thể tiếp tục học riêng từ dữ liệu trên thiết bị. Sau một thời gian, bạn có nhiều bản sao X, tất cả được huấn luyện trên dữ liệu khác nhau. Bạn có thể merge các bản sao này thành một base model mới chứa những gì tất cả model thành phần đã học.

Ý tưởng kết hợp các model để đạt hiệu năng tốt hơn bắt đầu với *model ensemble method*. Theo [Wikipedia](https://en.wikipedia.org/wiki/Ensemble_learning), ensembling kết hợp “nhiều thuật toán học để đạt hiệu năng dự đoán tốt hơn so với bất kỳ thuật toán học thành phần nào khi dùng riêng”. Nếu model merging thường là trộn parameter của các model thành phần, thì ensembling thường chỉ kết hợp đầu ra của model trong khi giữ nguyên từng model thành phần.

Ví dụ, trong ensembling, với một truy vấn, bạn có thể dùng ba model để sinh ba câu trả lời khác nhau. Sau đó, câu trả lời cuối cùng được tạo dựa trên ba câu trả lời này, dùng bỏ phiếu đa số đơn giản hoặc một ML module huấn luyện được khác.[29] Dù ensembling thường cải thiện được hiệu năng, nó có chi phí inference cao hơn vì cần nhiều lần gọi inference cho mỗi request.

Hình 7-13 so sánh ensembling và model merging. Cũng như model ensemble từng thống trị các leaderboard, nhiều model ở đầu [Open LLM Leaderboard của Hugging Face](https://oreil.ly/hRV9P) là model merge.

![Hình 7-13. Cách ensembling và model merging hoạt động.](images/07-finetuning/fig-13.png)

*Hình 7-13. Cách ensembling và model merging hoạt động.*

Nhiều kỹ thuật model merging còn mang tính thử nghiệm và có thể lỗi thời khi cộng đồng hiểu rõ hơn lý thuyết nền tảng. Vì lý do này, tôi sẽ tập trung vào các cách merge ở mức tổng quan thay vì một kỹ thuật riêng lẻ nào.

Các cách model merging khác nhau ở cách kết hợp parameter thành phần. Ba cách được trình bày ở đây là summing, layer stacking và concatenation. Hình 7-14 cho thấy khác biệt tổng quan của chúng.

![Hình 7-14. Ba cách tiếp cận chính của model merging: summing, layer stacking và concatenation.](images/07-finetuning/fig-14.png)

*Hình 7-14. Ba cách tiếp cận chính của model merging: summing, layer stacking và concatenation.*

Bạn có thể pha trộn các cách này khi merge model, ví dụ cộng một số layer và xếp chồng các layer khác. Hãy xem từng cách.

#### Summing

Cách này là cộng các giá trị weight của các model thành phần lại với nhau. Tôi sẽ bàn hai phương pháp summing: linear combination và spherical linear interpolation. Nếu parameter của hai model ở các thang khác nhau, ví dụ giá trị parameter của một model lớn hơn nhiều so với model kia, bạn có thể rescale các model trước khi cộng để giá trị parameter của chúng nằm cùng một miền.

**Linear combination**

Linear combination gồm cả trung bình cộng lẫn trung bình có trọng số. Cho hai model A và B, trung bình có trọng số của chúng là:

Merge(A, B) = (w_A·A + w_B·B) / (w_A + w_B)

Hình 7-15 cho thấy cách kết hợp tuyến tính hai layer khi w_A = w_B = 1.

![Hình 7-15. Merge parameter bằng cách lấy trung bình.](images/07-finetuning/fig-15.png)

*Hình 7-15. Merge parameter bằng cách lấy trung bình.*

Linear combination hiệu quả đến bất ngờ so với sự đơn giản của nó.[30] Ý tưởng rằng nhiều model có thể được kết hợp tuyến tính để tạo ra một model tốt hơn đã được nghiên cứu từ đầu thập niên 1990 ([Perrone, 1993](https://oreil.ly/eXC02)). Linear combination thường được dùng trong federated learning ([Wang et al., 2020](https://oreil.ly/ZKRPR)).

Bạn có thể kết hợp tuyến tính toàn bộ model hoặc các phần của model. Model soups ([Wortsman et al., 2022](https://arxiv.org/abs/2203.05482)) cho thấy lấy trung bình toàn bộ weight của nhiều model finetune có thể cải thiện độ chính xác mà không tăng thời gian inference. Tuy nhiên, phổ biến hơn là merge model bằng cách kết hợp tuyến tính các thành phần cụ thể, chẳng hạn adapter của chúng.

Tuy bạn có thể kết hợp tuyến tính bất kỳ tập model nào, *linear combination hiệu quả nhất với các model được finetune trên cùng một base model.* Trong trường hợp này, có thể nhìn linear combination qua khái niệm *task vector*. Ý tưởng là khi bạn đã finetune model cho một task cụ thể, lấy nó trừ đi base model sẽ cho bạn một vector nắm bắt được cốt lõi của task. Task vector còn được gọi là *delta parameter*. Nếu finetune bằng LoRA, bạn có thể dựng task vector từ LoRA weight.

Task vector cho phép ta làm *task arithmetic* (phép toán trên task) ([Ilharco et al., 2022](https://arxiv.org/abs/2212.04089)), chẳng hạn cộng hai task vector để gộp năng lực của hai task hoặc trừ một task vector để giảm bớt năng lực cụ thể. Phép trừ task có thể hữu ích để loại bỏ những hành vi không mong muốn của model, như các năng lực xâm phạm như nhận diện khuôn mặt hay những bias thu được trong pre-training.

Linear combination đơn giản khi các thành phần cần merge có cùng kiến trúc và cùng kích thước. Tuy nhiên, nó cũng có thể dùng cho các model không cùng kiến trúc hoặc kích thước. Ví dụ, nếu layer của một model lớn hơn layer của model kia, bạn có thể chiếu một hoặc cả hai layer về cùng số chiều.

Một số người đề xuất căn chỉnh (align) các model trước khi lấy trung bình để bảo đảm những parameter có liên quan về chức năng được lấy trung bình cùng nhau, như trong “Model Fusion via Optimal Transport” ([Singh and Jaggi, 2020](https://arxiv.org/abs/1910.05653)), “Git Re-Basin: Merging Models Modulo Permutation Symmetries” ([Ainsworth et al., 2022](https://arxiv.org/abs/2209.04836)) và “Merging by Matching Models in Task Parameter Subspaces” ([Tam et al., 2023](https://arxiv.org/abs/2312.04339)). Kết hợp các parameter đã căn chỉnh là hợp lý, nhưng việc căn chỉnh parameter có thể khó làm, do đó cách này ít phổ biến hơn so với linear combination thuần.

**Spherical linear interpolation (SLERP)**

Một phương pháp model summing phổ biến khác là SLERP, dựa trên toán tử toán học cùng tên, Spherical LinEar inteRPolation.

> **Lưu ý**
>
> Interpolation (nội suy) nghĩa là ước lượng giá trị chưa biết dựa trên các giá trị đã biết. Trong trường hợp model merging, giá trị chưa biết là model đã merge, còn giá trị đã biết là các model thành phần. Linear combination là một kỹ thuật nội suy. SLERP là một kỹ thuật khác.

Vì công thức của SLERP nặng toán, và các công cụ model merging thường đã cài đặt sẵn cho bạn, tôi sẽ không đi vào chi tiết ở đây. Một cách trực quan, bạn có thể coi mỗi thành phần (vector) cần merge là một điểm trên mặt cầu. Để merge hai vector, trước tiên bạn vẽ đường ngắn nhất giữa hai điểm này dọc theo mặt cầu. Điều này giống như vẽ đường ngắn nhất giữa hai thành phố dọc theo bề mặt Trái Đất. Vector merge của hai vector này là một điểm trên đường ngắn nhất đó. Điểm rơi chính xác ở đâu trên đường phụ thuộc vào hệ số nội suy (interpolation factor), mà bạn có thể đặt từ 0 đến 1. Hệ số nhỏ hơn 0,5 đưa vector merge gần vector thứ nhất hơn, nghĩa là task vector thứ nhất sẽ đóng góp nhiều hơn vào kết quả. Hệ số 0,5 nghĩa là bạn chọn điểm nằm đúng giữa. Điểm giữa này là điểm màu xanh trong Hình 7-16.

SLERP, với tư cách một phép toán, chỉ được định nghĩa cho hai vector, nghĩa là mỗi lần bạn chỉ merge được hai vector. Nếu muốn merge nhiều hơn hai vector, bạn có thể làm SLERP tuần tự, tức merge A với B, rồi merge kết quả đó với C.

![Hình 7-16. Cách SLERP hoạt động với hai vector t1 và t2. Đường màu đỏ là đường ngắn nhất giữa chúng trên mặt cầu. Tùy phép nội suy, vector merge có thể là điểm bất kỳ trên đường này. Vector màu xanh là vector merge thu được khi hệ số nội suy là 0,5.](images/07-finetuning/fig-16.png)

*Hình 7-16. Cách SLERP hoạt động với hai vector t1 và t2. Đường màu đỏ là đường ngắn nhất giữa chúng trên mặt cầu. Tùy phép nội suy, vector merge có thể là điểm bất kỳ trên đường này. Vector màu xanh là vector merge thu được khi hệ số nội suy là 0,5.*

**Cắt tỉa (pruning) các task-specific parameter dư thừa**

Trong lúc finetuning, parameter của nhiều model được điều chỉnh. Tuy nhiên, hầu hết các điều chỉnh này là nhỏ và không đóng góp đáng kể vào hiệu năng của model trên task.[31] Những điều chỉnh không đóng góp vào hiệu năng của model được coi là *dư thừa*.

Trong bài báo “TIES-Merging: Resolving Interference When Merging Models”, [Yadav et al. (2023)](https://arxiv.org/abs/2306.01708) cho thấy bạn có thể reset một phần lớn parameter của task vector mà hiệu năng suy giảm rất ít, như trong Hình 7-17. Reset nghĩa là đổi parameter đã finetune về giá trị gốc trong base model, tức là đặt parameter tương ứng của task vector bằng không. (Nhắc lại rằng task vector có thể được tính bằng cách lấy model finetune trừ đi base model.)

![Hình 7-17. Trong thí nghiệm của Yadav et al., giữ lại 20% parameter cao nhất của task vector cho hiệu năng tương đương giữ 100% parameter.](images/07-finetuning/fig-17.png)

*Hình 7-17. Trong thí nghiệm của Yadav et al., giữ lại 20% parameter cao nhất của task vector cho hiệu năng tương đương giữ 100% parameter.*

Những parameter dư thừa này, tuy không gây hại cho một model, có thể gây hại cho model đã merge. Các kỹ thuật merge như TIES (Yadav et al., 2023) và DARE ([Yu et al., 2023](https://arxiv.org/abs/2311.03099)) trước tiên cắt tỉa các parameter dư thừa khỏi task vector rồi mới merge chúng.[32] Cả hai bài báo cho thấy cách làm này có thể cải thiện đáng kể chất lượng model merge cuối cùng. Càng nhiều model cần merge, pruning càng quan trọng, vì có nhiều cơ hội hơn để parameter dư thừa của task này gây nhiễu các task khác.[33]

#### Layer stacking

Trong cách này, bạn lấy các layer khác nhau từ một hoặc nhiều model và xếp chồng chúng lên nhau. Ví dụ, bạn có thể lấy layer thứ nhất từ model 1 và layer thứ hai từ model 2. Cách này còn gọi là *passthrough* hay *frankenmerging*. Nó có thể tạo ra các model có kiến trúc và số parameter độc đáo. Khác với merge bằng summing, các model merge từ layer stacking thường cần finetune thêm để đạt hiệu năng tốt.

Một thành công sớm của frankenmerging là [Goliath-120B](https://oreil.ly/IM0Jc) (alpindale, 2023), được merge từ hai model Llama 2-70B đã finetune, [Xwin](https://oreil.ly/URfbk) và [Euryale](https://oreil.ly/Ftnxd). Nó lấy 72 trên 80 layer từ mỗi model và merge chúng lại.

Layer stacking có thể dùng để huấn luyện model mixture-of-experts (MoE), như được giới thiệu trong “Sparse Upcycling: Training Mixture-of-Experts from Dense Checkpoints” ([Komatsuzaki et al., 2022](https://arxiv.org/abs/2212.05055)). Thay vì huấn luyện MOE từ đầu, bạn lấy một model pre-trained và tạo nhiều bản sao của một số layer hoặc module. Sau đó thêm một router để gửi mỗi input đến bản sao phù hợp nhất. Rồi bạn huấn luyện thêm model đã merge cùng router để tinh chỉnh hiệu năng. Hình 7-18 minh họa quá trình này.

Komatsuzaki et al. cho thấy layer stacking có thể tạo ra các model vượt model MoE huấn luyện từ đầu. Dùng cách này, Together AI trộn sáu model open source yếu hơn thành Mixture-of-Agents, đạt hiệu năng tương đương GPT-4o của OpenAI trên một số benchmark ([Wang et al., 2024](https://arxiv.org/abs/2406.04692)).

![Hình 7-18. Bạn có thể tạo model MoE từ một model pre-trained. Hình phỏng theo Komatsuzaki et al. (2022).](images/07-finetuning/fig-18.png)

*Hình 7-18. Bạn có thể tạo model MoE từ một model pre-trained. Hình phỏng theo Komatsuzaki et al. (2022).*

Một use case thú vị của layer stacking là *model upscaling*. Model upscaling nghiên cứu cách tạo ra model lớn hơn với ít tài nguyên hơn. Đôi khi, bạn có thể muốn một model lớn hơn cái đang có, có lẽ vì model lớn hơn cho hiệu năng tốt hơn. Ví dụ, đội của bạn ban đầu đã huấn luyện một model vừa với GPU 40 GB. Tuy nhiên, bạn có được một máy mới với 80 GB, cho phép serving model lớn hơn. Thay vì huấn luyện model mới từ đầu, bạn có thể dùng layer stacking để tạo model lớn hơn từ model hiện có.

Một cách upscaling theo layer là *depthwise scaling*. [Kim et al. (2023)](https://arxiv.org/abs/2312.15166) dùng kỹ thuật này để tạo SOLAR 10.7B từ một model 7B parameter có 32 layer. Quy trình như sau:

1. Tạo một bản sao của model pre-trained gốc.
2. Merge hai bản sao này bằng cách cộng một số layer (cộng hai layer và biến chúng thành một) và xếp chồng phần còn lại. Các layer được cộng được chọn cẩn thận để khớp với kích thước model đích. Với SOLAR 10.7B, 16 layer được cộng, để lại model cuối có 32 × 2 - 16 = 48 layer.
3. Huấn luyện thêm model đã upscale này để đạt hiệu năng mục tiêu.

Hình 7-19 minh họa quá trình này.

![Hình 7-19. Dùng depthwise scaling để tạo model 48 layer từ model 32 layer. Hình được cấp phép theo CC BY 4.0 và được chỉnh sửa nhẹ cho dễ đọc.](images/07-finetuning/fig-19.png)

*Hình 7-19. Dùng depthwise scaling để tạo model 48 layer từ model 32 layer. Hình được cấp phép theo CC BY 4.0 và được chỉnh sửa nhẹ cho dễ đọc.*

#### Concatenation

Thay vì cộng parameter của các model thành phần theo những cách khác nhau, bạn cũng có thể nối (concatenate) chúng. Số parameter của thành phần merge sẽ là tổng số parameter của tất cả thành phần. Nếu bạn merge hai LoRA adapter có rank *r*₁ và *r*₂, rank của adapter merge sẽ là *r*₁ + *r*₂, như trong Hình 7-20.

![Hình 7-20. Nếu merge hai LoRA adapter bằng concatenation, rank của adapter merge sẽ là tổng rank của cả hai adapter.](images/07-finetuning/fig-20.png)

*Hình 7-20. Nếu merge hai LoRA adapter bằng concatenation, rank của adapter merge sẽ là tổng rank của cả hai adapter.*

Concatenation không được khuyến nghị vì nó không giảm memory footprint so với serving riêng các model. Concatenation có thể cho hiệu năng tốt hơn, nhưng phần hiệu năng tăng thêm có thể không đáng với số parameter phải thêm.[34]

### Các chiến thuật Finetuning

Chương này đã bàn nhiều cách tiếp cận finetuning, các vấn đề chúng giải quyết và cách chúng hoạt động. Trong phần cuối này, tôi sẽ tập trung vào các chiến thuật finetuning thực tiễn hơn.

#### Finetuning framework và base model

Trong khi nhiều thứ xoay quanh finetuning (quyết định có finetune không, thu thập dữ liệu và bảo trì model đã finetune) đều khó, bản thân quá trình finetuning lại đơn giản hơn. Có ba thứ bạn cần chọn: một base model, một phương pháp finetuning và một framework để finetuning.

**Base model**

Chương 4 đã trình bày các tiêu chí chọn model có thể áp dụng cho cả phương pháp dựa trên prompt lẫn finetuning. Một số tiêu chí đã bàn gồm kích thước model, giấy phép và hiệu năng benchmark. Khi bắt đầu một dự án AI, lúc còn đang khám phá tính khả thi của task, nên bắt đầu với model mạnh nhất bạn đủ khả năng chi trả. Nếu model này còn chật vật cho kết quả tốt, các model yếu hơn nhiều khả năng còn tệ hơn. Nếu model mạnh nhất đáp ứng nhu cầu của bạn, lúc đó bạn có thể khám phá các model yếu hơn, dùng model ban đầu làm benchmark so sánh.

Với finetuning, model khởi điểm thay đổi tùy dự án. [Tài liệu best practice về finetuning của OpenAI](https://oreil.ly/7I6Ch) đưa ví dụ về hai hướng phát triển: hướng progression và hướng distillation.

Hướng progression trông như sau:

1. Kiểm thử code finetuning bằng model rẻ nhất và nhanh nhất để bảo đảm code chạy như mong đợi.[35]
2. Kiểm thử dữ liệu bằng cách finetune một model tầm trung. Nếu training loss không giảm khi thêm dữ liệu, có thể có gì đó sai.
3. Chạy thêm vài thử nghiệm với model tốt nhất để xem bạn đẩy hiệu năng được đến đâu.
4. Khi đã có kết quả tốt, chạy training với tất cả các model để vẽ ra đường biên giá/hiệu năng và chọn model hợp lý nhất cho use case của bạn.

Hướng distillation có thể trông như sau:

1. Bắt đầu với một dataset nhỏ và model mạnh nhất bạn đủ khả năng chi trả. Huấn luyện model tốt nhất có thể với dataset nhỏ này. Vì base model đã mạnh, nó cần ít dữ liệu hơn để đạt hiệu năng tốt.
2. Dùng model đã finetune này để sinh thêm training data.
3. Dùng dataset mới này để huấn luyện một model rẻ hơn.

Vì finetuning thường đến sau các thử nghiệm prompt engineering, nên đến lúc bắt đầu finetune, lý tưởng là bạn đã hiểu khá rõ hành vi của các model khác nhau. Bạn nên lên kế hoạch hướng phát triển finetuning dựa trên hiểu biết này.

**Phương pháp finetuning**

Nhắc lại rằng các kỹ thuật adapter như LoRA tiết kiệm chi phí nhưng thường không đạt mức hiệu năng như full finetuning. Nếu bạn mới bắt đầu finetuning, hãy thử thứ gì đó như LoRA, rồi thử full finetuning sau.

Phương pháp finetuning nên dùng cũng phụ thuộc vào lượng dữ liệu của bạn. Tùy base model và task, full finetuning thường cần ít nhất vài nghìn ví dụ và thường là nhiều hơn thế. Trong khi đó, các phương pháp PEFT có thể cho hiệu năng tốt với dataset nhỏ hơn nhiều. Nếu bạn có dataset nhỏ, chẳng hạn vài trăm ví dụ, full finetuning có thể không vượt được LoRA.

Hãy tính đến việc bạn cần bao nhiêu model finetune và muốn serving chúng thế nào khi quyết định phương pháp finetuning. Các phương pháp dựa trên adapter như LoRA cho phép bạn serving hiệu quả hơn nhiều model dùng chung một base model. Với LoRA, bạn chỉ cần serving một model đầy đủ duy nhất, còn full finetuning đòi hỏi serving nhiều model đầy đủ.

**Finetuning framework**

Cách dễ nhất để finetune là dùng một finetuning API, nơi bạn tải dữ liệu lên, chọn base model và nhận về model đã finetune. Giống inference API, finetuning API có thể được cung cấp bởi nhà cung cấp model, nhà cung cấp dịch vụ cloud và bên thứ ba. Một hạn chế của cách này là bạn bị giới hạn trong các base model mà API hỗ trợ. Một hạn chế khác là API có thể không mở ra hết các nút chỉnh bạn cần để đạt hiệu năng finetuning tối ưu. Finetuning API phù hợp với người muốn thứ gì đó nhanh và dễ, nhưng có thể gây bực bội cho người muốn tùy biến nhiều hơn.

Bạn cũng có thể finetune bằng một trong nhiều finetuning framework tuyệt vời hiện có, như [LLaMA-Factory](https://github.com/hiyouga/LLaMA-Factory), [unsloth](https://github.com/unslothai/unsloth), [PEFT](https://github.com/huggingface/peft), [Axolotl](https://github.com/axolotl-ai-cloud/axolotl) và [LitGPT.](https://github.com/Lightning-AI/litgpt) Chúng hỗ trợ nhiều phương pháp finetuning, đặc biệt là các kỹ thuật dựa trên adapter. Nếu muốn full finetuning, nhiều base model cung cấp code training open source trên GitHub để bạn clone và chạy với dữ liệu của mình. [Llama Police](https://huyenchip.com/llama-police) có danh sách các finetuning framework và model repository đầy đủ và cập nhật hơn.

Tự finetune cho bạn nhiều linh hoạt hơn, nhưng bạn phải tự cấp phát compute cần thiết. Nếu chỉ làm các kỹ thuật dựa trên adapter, một GPU tầm trung có thể đủ cho hầu hết model. Nếu cần nhiều compute hơn, bạn có thể chọn framework tích hợp liền mạch với nhà cung cấp cloud của mình.

Để finetune model trên nhiều hơn một máy, bạn sẽ cần framework hỗ trợ distributed training, như [DeepSpeed](https://github.com/microsoft/DeepSpeed), [PyTorch Distributed](https://oreil.ly/hxUAk) và [ColossalAI.](https://github.com/microsoft/DeepSpeed)

#### Finetuning hyperparameter

Tùy base model và phương pháp finetuning, có nhiều hyperparameter bạn có thể tinh chỉnh để cải thiện hiệu quả finetuning. Về các hyperparameter cụ thể cho use case của bạn, hãy xem tài liệu của base model hoặc finetuning framework bạn dùng. Ở đây, tôi sẽ trình bày một vài hyperparameter quan trọng thường gặp.

**Learning rate**

Learning rate quyết định parameter của model nên thay đổi nhanh đến đâu sau mỗi bước học. Nếu coi việc học là tìm đường đến đích, learning rate là độ dài bước chân. Bước quá ngắn thì có thể mất quá lâu mới tới đích. Bước quá dài thì bạn có thể vượt quá đích, và do đó model có thể không bao giờ hội tụ.

Không tồn tại một learning rate tối ưu cho mọi trường hợp. Bạn sẽ phải thử nghiệm các learning rate khác nhau, thường trong khoảng từ 1e-7 đến 1e-3, để xem giá trị nào hiệu quả nhất. Một cách làm phổ biến là lấy learning rate ở cuối giai đoạn pre-training và nhân với một hằng số từ 0,1 đến 1.

Đường cong loss có thể cho bạn gợi ý về learning rate. Nếu đường cong loss dao động mạnh, nhiều khả năng learning rate quá lớn. Nếu đường cong loss ổn định nhưng mất nhiều thời gian mới giảm, có lẽ learning quá nhỏ. Hãy tăng learning rate cao nhất có thể mà đường cong loss vẫn ổn định.

Bạn có thể thay đổi learning rate trong quá trình training. Bạn có thể dùng learning rate lớn hơn lúc đầu và nhỏ hơn về cuối. Các thuật toán quyết định learning rate thay đổi thế nào trong suốt quá trình training được gọi là learning rate schedule.

**Batch size**

Batch size quyết định model học từ bao nhiêu ví dụ trong mỗi bước để cập nhật weight. Batch size quá nhỏ, chẳng hạn dưới tám, có thể khiến training không ổn định.[36] Batch size lớn hơn giúp tổng hợp tín hiệu từ nhiều ví dụ khác nhau, cho các cập nhật ổn định và đáng tin cậy hơn.

Nhìn chung, batch size càng lớn, model càng đi qua các ví dụ training nhanh hơn. Tuy nhiên, batch size càng lớn thì càng cần nhiều bộ nhớ để chạy model. Vì vậy, batch size bị giới hạn bởi phần cứng bạn dùng.

Đây là nơi bạn thấy trade-off giữa chi phí và hiệu quả. Compute đắt tiền hơn cho phép finetuning nhanh hơn.

Tại thời điểm viết sách, compute vẫn là nút thắt của finetuning. Model thường lớn đến mức, và bộ nhớ eo hẹp đến mức, chỉ dùng được batch size nhỏ. Điều này có thể dẫn đến việc cập nhật weight không ổn định. Để giải quyết, thay vì cập nhật weight sau mỗi batch, bạn có thể tích lũy gradient qua nhiều batch và cập nhật weight khi đã tích lũy đủ gradient đáng tin cậy. Kỹ thuật này gọi là *gradient accumulation*.[37] Khi chi phí compute không phải yếu tố quan trọng nhất, bạn có thể thử các batch size khác nhau để xem giá trị nào cho hiệu năng model tốt nhất.

**Số epoch**

Một epoch là một lượt đi qua toàn bộ training data. Số epoch quyết định mỗi ví dụ training được dùng để huấn luyện bao nhiêu lần.

Dataset nhỏ có thể cần nhiều epoch hơn dataset lớn. Với dataset hàng triệu ví dụ, 1–2 epoch có thể là đủ. Dataset hàng nghìn ví dụ có thể vẫn cải thiện hiệu năng sau 4–10 epoch.

Chênh lệch giữa training loss và validation loss có thể cho bạn gợi ý về số epoch. Nếu cả training loss lẫn validation loss vẫn đều đặn giảm, model có thể hưởng lợi từ nhiều epoch hơn (và nhiều dữ liệu hơn). Nếu training loss vẫn giảm nhưng validation loss tăng, model đang overfitting với training data, và bạn có thể thử giảm số epoch.

**Prompt loss weight**

Với instruction finetuning, mỗi ví dụ gồm một prompt và một phản hồi, cả hai đều có thể đóng góp vào loss của model khi training. Tuy nhiên, khi inference, prompt thường do người dùng cung cấp, và model chỉ cần sinh phản hồi. Do đó, response token nên đóng góp vào loss khi training nhiều hơn prompt token.

Prompt model weight quyết định prompt đóng góp bao nhiêu vào loss so với phản hồi. Nếu weight này là 100%, prompt đóng góp vào loss ngang với phản hồi, nghĩa là model học từ cả hai như nhau. Nếu weight này là 0%, model chỉ học từ phản hồi. Thông thường, weight này mặc định là 10%, nghĩa là model nên học một phần từ prompt nhưng chủ yếu từ phản hồi.

## Tóm tắt

Ngoài các chương về evaluation, finetuning là chương khó viết nhất. Nó chạm đến rất nhiều khái niệm, cả cũ (transfer learning) lẫn mới (PEFT), nền tảng (low-rank factorization) lẫn thử nghiệm (model merging), toán học (tính bộ nhớ) lẫn chiến thuật (hyperparameter tuning). Sắp xếp tất cả những khía cạnh khác nhau này thành một cấu trúc mạch lạc mà vẫn dễ tiếp cận là việc khó.

Bản thân quá trình finetuning không khó. Nhiều finetuning framework lo quá trình training cho bạn. Các framework này thậm chí có thể gợi ý các phương pháp finetuning phổ biến với hyperparameter mặc định hợp lý.

Tuy nhiên, bối cảnh xoay quanh finetuning thì phức tạp. Nó bắt đầu từ việc bạn có nên finetune model hay không. Chương này bắt đầu với các lý do nên và không nên finetune. Nó cũng bàn một câu hỏi tôi được hỏi nhiều lần: khi nào finetune và khi nào làm RAG.

Thời đầu, finetuning tương tự pre-training, cả hai đều cập nhật toàn bộ weight của model. Tuy nhiên, khi model ngày càng lớn, full finetuning trở nên không khả thi với hầu hết người làm thực tế. Càng nhiều parameter cần cập nhật khi finetuning thì finetuning càng cần nhiều bộ nhớ. Hầu hết người làm thực tế không có đủ tài nguyên (phần cứng, thời gian và dữ liệu) để full finetuning foundation model.

Nhiều kỹ thuật finetuning đã được phát triển với cùng động lực: đạt hiệu năng cao với memory footprint tối thiểu. Ví dụ, PEFT giảm yêu cầu bộ nhớ của finetuning bằng cách giảm số trainable parameter. Còn quantized training giảm nhẹ nút thắt bộ nhớ này bằng cách giảm số bit cần để biểu diễn mỗi giá trị.

Sau khi tổng quan PEFT, chương này đi sâu vào LoRA, tại sao và bằng cách nào nó hoạt động. LoRA có nhiều đặc tính khiến nó được người làm thực tế ưa chuộng. Ngoài việc parameter-efficient và data-efficient, nó còn có tính module, giúp serving và kết hợp nhiều model LoRA dễ hơn nhiều.

Ý tưởng kết hợp các model đã finetune dẫn chương này đến model merging; mục tiêu của nó là kết hợp nhiều model thành một model hoạt động tốt hơn từng model riêng lẻ. Chương này đã bàn nhiều use case của model merging, từ on-device deployment đến model upscaling, cùng các cách tiếp cận model merging tổng quát.

Một nhận xét tôi thường nghe từ người làm thực tế là finetuning thì dễ, nhưng lấy dữ liệu để finetuning thì khó. Thu được dữ liệu có annotation chất lượng cao, đặc biệt là dữ liệu chỉ dẫn, là việc đầy thách thức. Chương tiếp theo sẽ đi sâu vào những thách thức này.

**Chú thích**

[1] Một số người gọi hiện tượng này là alignment tax ([Bai et al., 2020](https://arxiv.org/abs/2204.05862)), nhưng thuật ngữ này có thể bị nhầm với các hình phạt trong human preference alignment.

[2] Nhiều doanh nghiệp ngại thay đổi công nghệ mà họ coi là “đủ tốt”. Nếu mọi công ty đều nhanh chóng áp dụng giải pháp tối ưu hơn thì máy fax giờ đã lỗi thời.

[3] Tôi cũng nhận thấy vài trường hợp kỹ sư biết rằng finetuning không thật sự cần thiết nhưng vẫn khăng khăng làm vì muốn học cách finetune. Là một kỹ sư thích học kỹ năng mới, tôi trân trọng tư duy này. Tuy nhiên, nếu bạn ở vị trí lãnh đạo, có thể khó phân biệt finetuning là thứ cần hay thứ muốn.

[4] 0314 chỉ ngày phiên bản GPT-4 này ra mắt, 14/3/2024. Mốc ngày cụ thể quan trọng vì các phiên bản khác nhau chênh lệch đáng kể về hiệu năng.

[5] Một số người, như các tác giả bài báo Llama 3.1 ([Dubey et al., 2024](https://arxiv.org/abs/2407.21783)), tuân theo “nguyên tắc rằng post-training nên align model để nó ‘biết điều nó biết’ thay vì bổ sung kiến thức”.

[6] Ngoài backpropagation, một hướng đầy hứa hẹn để huấn luyện neural network là evolutionary strategy. Một ví dụ, do [Maheswaranathan et al.](https://oreil.ly/B59ci) mô tả, kết hợp random search với surrogate gradient, thay vì dùng gradient thực, để cập nhật weight của model. Một cách thú vị khác là direct feedback alignment ([Arild Nøkland, 2016](https://arxiv.org/abs/1609.01596)).

[7] Nếu một parameter không trainable thì không cần cập nhật nó, do đó không cần tính gradient cho nó.

[8] Có người sẽ nói rằng bạn chưa làm AI cho đến khi gặp lỗi “RuntimeError: CUDA out of memory”.

[9] Để tìm hiểu thêm về cách tính bộ nhớ inference, xem [“Transformer Inference Arithmetic”](https://oreil.ly/u7wYx) của Carol Chen, blog của kipply (tháng 3/2022).

[10] Để tìm hiểu thêm về cách tính bộ nhớ training, xem [“Transformer Math 101”](https://oreil.ly/Xe7h6) của EleutherAI (Anthony et al., tháng 4/2023).

[11] Google giới thiệu BFloat16 là [“bí quyết đạt hiệu năng cao trên Cloud TPU”.](https://oreil.ly/atIgi)

[12] Định dạng số nguyên còn được gọi là định dạng *fixed point*.

[13] Các bit range được gọi là *exponent*. Các bit precision được gọi là significand*s*.

[14] Lưu ý rằng thường con số ở cuối tên định dạng cho biết nó chiếm bao nhiêu bit, nhưng TF32 thực ra có 19 bit, không phải 32 bit. Tôi tin rằng nó được đặt tên như vậy để gợi ý khả năng tương thích chức năng với FP32. Nhưng thú thật, việc nó được gọi là TF32 chứ không phải TF19 khiến tôi mất ngủ. Một đồng nghiệp cũ ở NVIDIA tự nguyện đưa ra phỏng đoán rằng người ta có thể hoài nghi các định dạng kỳ lạ (19-bit), nên đặt tên định dạng này là TF32 khiến nó trông thân thiện hơn.

[15] Sự nhầm lẫn FP16 và BF16 tiếp diễn với Llama 3.1. Xem các thảo luận trên X và Threads: [1](https://en.wikipedia.org/wiki/IEEE_754); [2](https://x.com/abacaj/status/1695334296792264792?s=20), [3](https://oreil.ly/U8L4d), [4](https://oreil.ly/8ush1); cùng [benchmark giữa BF16 và FP16](https://github.com/ggerganov/llama.cpp/pull/7150) của llama.cpp, [bài viết của Bloke](https://oreil.ly/0vuze) và [bài viết của Raschka.](https://oreil.ly/WK_zT)

[16] Thiết kế định dạng số là một ngành rất hấp dẫn. Tạo ra được một định dạng độ chính xác thấp hơn mà không làm giảm chất lượng hệ thống có thể giúp hệ thống đó rẻ hơn và nhanh hơn nhiều, mở ra các use case mới.

[17] Một yếu tố đóng góp lớn khác vào memory footprint của các model dựa trên transformer là KV cache, được bàn ở Chương 9.

[18] Kích thước float nhỏ nhất có thể mà vẫn tuân theo mọi nguyên tắc IEEE là 4-bit.

[19] Các tác giả bài báo Xnor-Net đã tách ra lập Xnor.ai, một startup tập trung vào nén model. [Đầu năm 2020, nó được Apple mua lại với giá được cho là 200 triệu USD](https://oreil.ly/V4pma).

[20] Trong lúc training, weight của model được cập nhật qua nhiều bước. Những thay đổi làm tròn nhỏ có thể tích lũy trong quá trình training, khiến model khó đạt hiệu năng mong muốn. Thêm vào đó, giá trị loss đòi hỏi tính toán chính xác. Thay đổi nhỏ trong giá trị loss có thể khiến việc cập nhật parameter đi sai hướng.

[21] Chuyện riêng: phần lớn công việc của đội tôi ở NVIDIA là về mixed precision training. Xem [“Mixed Precision Training for NLP and Speech Recognition with OpenSeq2Seq”](https://oreil.ly/QL2gL) (Huyen et al., NVIDIA Developer Technical Blog, tháng 10/2018).

[22] Trong partial finetuning, người ta thường finetune các layer gần output layer nhất vì các layer đó thường đặc thù cho task hơn, còn các layer trước đó có xu hướng nắm bắt các feature tổng quát hơn.

[23] Tôi chưa từng gặp một ai có thể giải thích cho tôi ngay tại chỗ sự khác nhau giữa các kỹ thuật này.

[24] Để dùng LoRA hiệu quả cho một model, cần hiểu kiến trúc của model đó. Chương 2 đã trình bày cấu tạo weight của một số model dựa trên transformer. Về cấu tạo weight chính xác của một model, hãy xem bài báo của nó.

[25] Tại thời điểm viết sách, một số finetuning framework như [Fireworks](https://oreil.ly/82-jJ) chỉ cho phép LoRA rank tối đa là 32. Tuy nhiên, ràng buộc này khó có khả năng do hiệu năng mà nhiều khả năng do giới hạn bộ nhớ phần cứng của họ.

[26] Tìm các adapter này bằng tag “adapter”, “peft” hoặc “LoRA”.

[27] QLoRA không phải công trình quantized LoRA duy nhất. Nhiều phòng nghiên cứu đã và đang làm quantized LoRA mà không công khai bàn luận.

[28] Sách của tôi, [*Designing Machine Learning Systems*](https://oreil.ly/u_cVP), có một mục về “ML on the Cloud and on the Edge”.

[29] Bạn có thể đọc thêm về ensemble method trong sách của tôi [*Designing Machine Learning Systems*](https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/)[.](https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/)

[30] Lấy trung bình không chỉ hiệu quả với weight mà cả với embedding. Ví dụ, cho một câu, bạn có thể dùng thuật toán word embedding để sinh embedding vector cho mỗi từ trong câu, rồi lấy trung bình tất cả word embedding này thành sentence embedding. Khi mới vào nghề ML, tôi không thể tin việc lấy trung bình dường như cứ thế mà hiệu quả. Thật kỳ diệu khi những thành phần đơn giản, dùng đúng cách, có thể tạo ra thứ phức tạp một cách tuyệt vời đến vậy, như AI.

[31] Giả định là các parameter thay đổi nhiều nhất khi finetuning là những parameter quan trọng nhất cho task đích.

[32] TIES là viết tắt của “TrIm, Elect Sign, and merge”, còn DARE là từ “Drop And REscale”. Tôi biết, mấy chữ viết tắt này cũng làm tôi khổ sở.

[33] Khi task vector được cắt tỉa, chúng trở nên thưa hơn, nhưng model finetune thì không. Pruning trong trường hợp này không nhằm giảm memory footprint hay inference latency mà nhằm cải thiện hiệu năng.

[34] Tôi đã đắn đo rất lâu về việc có đưa kỹ thuật concatenation vào sách không, và quyết định đưa vào cho đầy đủ.

[35] Hồi đại học, tôi đã mắc sai lầm đau đớn là để model train qua đêm, rồi nó crash sau tám tiếng vì tôi cố lưu checkpoint vào một thư mục không tồn tại. Toàn bộ tiến độ đó mất sạch.

[36] Tuy người ta thường thừa nhận batch size nhỏ dẫn đến training không ổn định, tôi không tìm được lời giải thích thỏa đáng cho điều đó. Nếu bạn có tài liệu về việc này, cứ thoải mái gửi cho tôi.

[37] Tôi đã cố tìm bài báo đầu tiên giới thiệu gradient accumulation nhưng không được. Việc dùng nó trong deep learning đã được nhắc đến từ năm 2016 trong [“Ako: Decentralised Deep Learning with Partial Gradient Exchange”](https://oreil.ly/GFeC7) (Watcharapichat et al., *Proceedings of the Seventh ACM Symposium on Cloud Computing*, 2016). Khái niệm này dường như đến từ distributed training, nơi gradient tính trên các máy khác nhau cần được tích lũy và dùng để cập nhật weight của model.
