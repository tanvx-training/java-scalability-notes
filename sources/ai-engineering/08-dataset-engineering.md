# Chương 8. Dataset Engineering

Chất lượng của một model phụ thuộc vào chất lượng training data của nó. Đội ML giỏi nhất thế giới với compute vô hạn cũng không giúp bạn finetune được model tốt nếu bạn không có dữ liệu. Mục tiêu của dataset engineering là tạo ra một dataset cho phép bạn train được model tốt nhất, lý tưởng là trong ngân sách được cấp.

Khi ngày càng ít công ty đủ khả năng phát triển model từ đầu, ngày càng nhiều công ty quay sang dữ liệu để tạo khác biệt về hiệu năng AI. Khi model đòi hỏi nhiều dữ liệu hơn, việc xử lý dữ liệu trở nên khó hơn và đòi hỏi đầu tư nhiều hơn vào nhân lực và hạ tầng.[1]

Công việc vận hành dữ liệu đã tiến hóa từ việc phụ mà người ta làm khi rảnh thành các vai trò chuyên trách. Nhiều công ty AI nay thuê data labeler, dataset creator và data quality engineer, hoặc tích hợp vào, hoặc làm việc song song với các đội kỹ thuật cốt lõi.

Nếu bức tranh về model đã đủ rối với vô số sản phẩm thì bức tranh về dữ liệu còn phức tạp hơn, với ngày càng nhiều dataset và kỹ thuật được giới thiệu. Chương này cho bạn cái nhìn tổng quan về bức tranh dữ liệu và những điều cần cân nhắc khi xây dataset của riêng mình.

Chương bắt đầu với data curation (tuyển chọn dữ liệu), trả lời các câu hỏi như: Bạn cần dữ liệu gì? Bao nhiêu? Dữ liệu chất lượng cao nghĩa là gì? Sau đó chương bàn về các kỹ thuật tổng hợp và xử lý dữ liệu. Curation, sinh và xử lý dữ liệu không đi theo một đường thẳng. Nhiều khả năng bạn sẽ phải đi tới đi lui giữa các bước.

Với cùng một model, các giai đoạn training khác nhau nhằm dạy model những khả năng khác nhau, và do đó cần các dataset có thuộc tính khác nhau. Ví dụ, số lượng dữ liệu cho pre-training thường đo bằng số token, còn số lượng dữ liệu cho supervised finetuning thường đo bằng số ví dụ. Tuy nhiên, ở mức tổng quát, quy trình curation của chúng theo cùng một nguyên tắc. Chương này tập trung vào dữ liệu post-training vì nó liên quan hơn đến nhà phát triển ứng dụng. Dù vậy, tôi cũng sẽ đưa vào các bài học từ dữ liệu pre-training khi chúng hữu ích cho post-training.

Có những best practice bạn có thể theo và công cụ bạn có thể dùng để tự động hóa một phần quy trình. Tuy nhiên, dữ liệu phần lớn vẫn chỉ là lao khổ, nước mắt và mồ hôi.

> **Góc nhìn data-centric về AI**
>
> Việc ngày càng chú trọng đến dữ liệu trong phát triển AI đã làm nảy sinh *data-centric AI*, đối lập với *model-centric AI:*
>
> - Model-centric AI cố cải thiện hiệu năng AI bằng cách nâng cấp chính model. Việc này gồm thiết kế kiến trúc mới, tăng kích thước model hoặc phát triển kỹ thuật training mới.
> - Data-centric AI cố cải thiện hiệu năng AI bằng cách nâng cấp dữ liệu. Việc này gồm phát triển kỹ thuật xử lý dữ liệu mới và tạo các dataset chất lượng cao cho phép train model tốt hơn với ít tài nguyên hơn.
>
> Trong những ngày đầu của deep learning, nhiều benchmark AI là model-centric. Với một dataset cho trước như ImageNet, người ta cố train model tốt nhất có thể trên cùng dataset đó. Những năm gần đây, ngày càng nhiều benchmark trở thành data-centric. Với cùng một model cho trước, người ta cố phát triển dataset giúp model đó đạt hiệu năng tốt nhất.
>
> Năm 2021, Andrew Ng khởi xướng một [cuộc thi data-centric AI](https://oreil.ly/2JlmX), trong đó người tham gia phải cải thiện trên cùng một dataset gốc bằng các kỹ thuật như sửa nhãn sai, thêm ví dụ edge case, augment dữ liệu, v.v.
>
> Năm 2023, DataComp ([Gadre et al., 2023](https://arxiv.org/abs/2304.14108)) tổ chức một [cuộc thi](https://oreil.ly/Xe50R) với mục tiêu tạo ra dataset tốt nhất để train một CLIP model ([Radford et al., 2021](https://arxiv.org/abs/2103.00020)). Một script chuẩn hóa train một CLIP model trên mỗi dataset được nộp. Chất lượng dataset được đánh giá dựa trên hiệu năng của model thu được trên 38 task downstream. Năm 2024, họ tổ chức một cuộc thi tương tự để đánh giá dataset cho language model ở các quy mô từ 412M đến 7B parameter ([Li et al., 2024](https://arxiv.org/abs/2406.11794)). Các benchmark data-centric tương tự khác gồm DataPerf ([MLCommons, 2023](https://oreil.ly/IK-1c)) và dcbench ([Eyuboglu and Karlaš, 2022](https://oreil.ly/BHEh1)).
>
> Sự phân chia model-centric và data-centric giúp định hướng nghiên cứu. Tuy nhiên trên thực tế, tiến bộ công nghệ có ý nghĩa thường đòi hỏi đầu tư vào cả cải thiện model lẫn dữ liệu.

## Data Curation

Dù không phải vấn đề nào của AI model cũng giải quyết được bằng dữ liệu, dữ liệu thường là một phần then chốt của lời giải. Dữ liệu đúng có thể làm model có năng lực hơn, an toàn hơn và xử lý được context dài hơn. Ngược lại, dữ liệu kém có thể khiến model tăng bias và hallucination. Sai sót trong dữ liệu có thể gây hại cho model và lãng phí tài nguyên.

Data curation là một ngành khoa học đòi hỏi hiểu model học thế nào và có những nguồn lực nào để giúp nó học. Người xây dataset nên làm việc chặt chẽ với người phát triển ứng dụng và model. Trong đội nhỏ, họ có thể là cùng một người: người chịu trách nhiệm train model cũng chịu trách nhiệm thu thập dữ liệu cho nó. Tuy nhiên, các tổ chức có nhu cầu dữ liệu cao thường tuyển các vai trò chuyên môn hóa.[2]

Bạn cần dữ liệu gì tùy thuộc vào task và điều bạn muốn dạy model. Với self-supervised finetuning, bạn cần các chuỗi dữ liệu. Với instruction finetuning, bạn cần dữ liệu ở định dạng (instruction, response). Với preference finetuning, bạn cần dữ liệu ở định dạng (instruction, winning response, losing response). Để train reward model, bạn có thể dùng cùng định dạng dữ liệu như preference finetuning hoặc dùng dữ liệu có điểm số được annotate cho từng ví dụ ở định dạng ((instruction, response), score).

Training data phải thể hiện những hành vi bạn muốn model học. Có được data annotation chất lượng cao luôn khó, nhưng còn khó hơn nếu bạn muốn dạy model những hành vi phức tạp như suy luận chain-of-thought (CoT) và tool use. Hãy điểm qua hai ví dụ này để hiểu vì sao:

- **Chain-of-thought**: Như đã bàn ở Chương 5, CoT prompting thúc model giải quyết vấn đề từng bước trước khi đưa ra câu trả lời cuối. Để dạy model sinh phản hồi từng bước, training data của nó nên có các phản hồi CoT. “Scaling Instruction-Finetuned Language Models” ([Chun et al., 2024](https://oreil.ly/imdhy)) cho thấy việc đưa phản hồi từng bước vào dữ liệu finetuning cải thiện đáng kể hiệu năng của các model nhiều kích cỡ trên task CoT, với accuracy gần gấp đôi ở một số task.

  Sinh phản hồi nhiều bước có thể tẻ nhạt và tốn thời gian: giải thích cách giải một bài toán từng bước khó hơn nhiều so với chỉ đưa đáp án cuối. Để minh họa, đây là hai ví dụ, một chỉ có đáp án cuối và một có CoT. Cả hai đều từ Chun et al. (2024):

```text
Instruction: Please answer the following question. What is the boiling point
of Nitrogen?
Response (without CoT): -320.4F

CoT instruction: Answer the following question by reasoning step-by-step.
The cafeteria had 23 apples. If they used 20 for lunch and bought 6 more,
how many apples do they have?
Response (with CoT): The cafeteria had 23 apples originally. They used 20
to make lunch. So they had 23 - 20 = 3. They bought 6 more apples, so they
have 3 + 6 = 9.
```

  Vì vậy, dataset CoT ít phổ biến hơn so với các dataset instruction khác.

- **Tool use**: Với lượng kiến thức khổng lồ mà model thu được trong pre-training, nhiều model có thể tự biết theo trực giác cách dùng một số công cụ. Tuy nhiên, khả năng tool use của model có thể được cải thiện bằng cách cho nó xem các ví dụ tool use. Người ta thường dùng chuyên gia lĩnh vực để tạo dữ liệu tool use, trong đó mỗi prompt là một task đòi hỏi tool use, và phản hồi là các hành động cần để thực hiện task đó. Ví dụ, nếu muốn có dữ liệu để finetune model đóng vai trợ lý cá nhân, bạn có thể hỏi các trợ lý cá nhân chuyên nghiệp xem họ thường làm những loại task nào, làm thế nào và cần công cụ gì. Nếu bạn yêu cầu chuyên gia giải thích cách họ làm, họ có thể bỏ sót một số bước, do nhớ nhầm hoặc vì nghĩ rằng các bước đó không quan trọng. Thường cần quan sát con người thực hiện các task này để bảo đảm chính xác.

  Tuy nhiên, cái hiệu quả với con người chưa chắc hiệu quả với AI, và ngược lại. Do đó, annotation của con người có thể không lý tưởng cho AI agent. Ví dụ, con người có thể thích giao diện web, còn model thì dùng API dễ hơn. Để tìm kiếm thứ gì đó, con người có thể trước tiên mở trình duyệt, copy rồi paste truy vấn vào thanh tìm kiếm, và bấm vào từng kết quả. Trong khi đó, model chỉ cần gửi một request đến search API kèm truy vấn và xử lý mọi kết quả cùng lúc. Vì lý do này, nhiều người dựa vào mô phỏng và các kỹ thuật tổng hợp khác để sinh dữ liệu tool use, như được khám phá ở phần sau của chương.

  Dữ liệu tool use cũng có thể cần các định dạng đặc biệt. Trong dữ liệu hội thoại thông thường, người dùng và AI luân phiên, mỗi lượt chứa một message. Tuy nhiên, với tool use, AI có thể cần sinh nhiều message mỗi lượt, mỗi message gửi đến một nơi khác nhau. Ví dụ, nó có thể gửi một message cho code interpreter và một message cho người dùng (chẳng hạn để báo cho người dùng biết nó đang làm gì). Để hỗ trợ việc này, các tác giả Llama 3 ([Dubey et al., 2024](https://arxiv.org/abs/2407.21783)) đã thiết kế một định dạng chat đa message gồm các message header chỉ rõ nguồn và đích của mỗi message, cùng các token kết thúc đặc biệt để chỉ rõ chỗ bắt đầu lượt của người và của AI.

Khi curation dữ liệu cho ứng dụng có giao diện hội thoại, bạn cần cân nhắc mình cần dữ liệu single-turn, multi-turn hay cả hai. Dữ liệu single-turn giúp train model phản hồi các chỉ dẫn đơn lẻ. Còn dữ liệu multi-turn dạy model cách giải quyết task: nhiều task ngoài đời cần trao đổi qua lại. Chẳng hạn, khi nhận một truy vấn, model có thể cần trước tiên làm rõ ý định của người dùng rồi mới giải quyết task. Sau phản hồi của model, người dùng có thể đính chính hoặc cung cấp thêm thông tin cho bước tiếp theo.

Dữ liệu single-turn đơn giản hơn và do đó dễ kiếm hơn. Dữ liệu multi-turn thường cần các kịch bản dựng riêng hoặc tương tác sâu hơn mới thu được.

Data curation không chỉ là tạo dữ liệu mới để giúp model học hành vi mới mà còn là loại bỏ dữ liệu hiện có để giúp model bỏ (unlearn) các hành vi xấu. Hình dung bạn làm một chatbot như ChatGPT và nghe người dùng phàn nàn rằng chatbot hơi kiêu ngạo, gây khó chịu và lãng phí token của họ. Chẳng hạn, khi người dùng yêu cầu nó kiểm tra xem một phát biểu có đúng sự thật không, chatbot trả lời: “Phát biểu này đúng, nhưng văn phong có thể cải thiện cho tốt hơn.” Rồi nó tiếp tục đưa ra bản viết lại phát biểu dù không ai yêu cầu.

Bạn điều tra và phát hiện trong training data có vài ví dụ annotation kèm những gợi ý không ai yêu cầu. Bạn gửi yêu cầu xóa các ví dụ này khỏi training data và một yêu cầu khác để thu thập các ví dụ mới minh họa việc fact-check mà không tự ý viết lại.

Mỗi ứng dụng có thể cần dữ liệu với đặc tính khác nhau. Các giai đoạn training khác nhau cũng cần tỉ lệ trộn dữ liệu khác nhau. Tuy nhiên, ở mức tổng quát, data curation theo ba tiêu chí: chất lượng dữ liệu, độ phủ dữ liệu và số lượng dữ liệu.

Để hình dung trực quan các thuật ngữ này, nếu xem việc training model như nấu ăn thì dữ liệu đưa vào model là nguyên liệu. Chất lượng dữ liệu tương đương chất lượng nguyên liệu: nguyên liệu hỏng thì món ăn không thể ngon. Độ phủ dữ liệu tương đương việc có đúng tỉ lệ nguyên liệu (ví dụ không nên quá nhiều hay quá ít đường). Số lượng dữ liệu là việc bạn cần bao nhiêu nguyên liệu. Hãy khám phá chi tiết các thuật ngữ này.

### Chất lượng dữ liệu

Một lượng nhỏ dữ liệu chất lượng cao có thể vượt một lượng lớn dữ liệu nhiễu, ví dụ dữ liệu không liên quan hoặc không nhất quán. Các tác giả họ model Yi nhận thấy 10K chỉ dẫn được soạn kỹ tốt hơn hàng trăm nghìn chỉ dẫn nhiễu ([Young et al., 2024](https://arxiv.org/abs/2403.04652)).

Tương tự, “LIMA: Less Is More for Alignment” ([Zhou et al., 2023](https://arxiv.org/abs/2305.11206)) cho thấy một model Llama 65B parameter, được finetune với 1.000 prompt và phản hồi được tuyển chọn kỹ, có thể đưa ra câu trả lời tương đương hoặc được ưa thích hơn hẳn GPT-4 trong 43% trường hợp, theo đánh giá của người annotate. Tuy nhiên, mặt trái của việc có quá ít ví dụ dữ liệu là LIMA không vững chắc bằng các model cấp sản phẩm.

[Đội Llama 3](https://arxiv.org/abs/2407.21783) cũng đi đến cùng kết luận. Đáng chú ý, họ nhận thấy dữ liệu do người sinh dễ có lỗi và thiếu nhất quán hơn, đặc biệt với các safety policy tinh tế. Điều này khiến họ phát triển các công cụ annotation có AI hỗ trợ để bảo đảm chất lượng dữ liệu cao.

Đa số hiểu tầm quan trọng của chất lượng dữ liệu, nhưng dữ liệu chất lượng cao nghĩa là gì? Câu trả lời ngắn: dữ liệu được coi là chất lượng cao nếu nó giúp bạn làm công việc của mình hiệu quả và đáng tin cậy. Còn câu trả lời dài thì mỗi người một khác.[3] Nhìn chung, dữ liệu có thể coi là chất lượng cao nếu có sáu đặc tính sau: liên quan, khớp với yêu cầu của task, nhất quán, đúng định dạng, duy nhất và tuân thủ. Một số trường hợp sử dụng cụ thể có thể có yêu cầu khác:

- **Liên quan (relevant)**: Các ví dụ training phải liên quan đến task bạn đang train model làm. Ví dụ, nếu task là trả lời câu hỏi pháp lý ngày nay, một dataset pháp lý từ thế kỷ 19 có thể không liên quan. Tuy nhiên, nếu task là về hệ thống pháp luật thế kỷ 19 thì dataset này rất liên quan.
- **Khớp với yêu cầu của task (aligned)**: Annotation phải khớp với yêu cầu của task. Ví dụ, nếu task yêu cầu factual consistency, annotation phải đúng sự thật. Nếu task yêu cầu sáng tạo, annotation phải sáng tạo. Nếu task đòi không chỉ điểm số mà cả lý giải cho điểm số đó, annotation phải gồm cả điểm và lý giải. Còn nếu task đòi câu trả lời súc tích, annotation phải súc tích.

  Tôi dùng “aligned” thay vì “chính xác” hay “đúng” vì tùy task, phản hồi chính xác hoặc đúng có thể không phải điều người dùng muốn.

- **Nhất quán (consistent)**: Annotation phải nhất quán giữa các ví dụ và giữa các annotator. Nếu bạn nhờ hai annotator annotate cùng một ví dụ, annotation của họ không nên khác nhau quá nhiều. Nếu task là chấm bài luận từ 1 đến 5, hai bài cùng điểm có cùng chất lượng không? Annotation không nhất quán có thể làm model bối rối, khiến model khó học hơn.

  Có một annotation guideline tốt là điều thiết yếu để annotation vừa khớp với yêu cầu task vừa nhất quán.

- **Đúng định dạng (correctly formatted)**: Mọi ví dụ phải theo định dạng model mong đợi. Các formatting token thừa có thể cản trở việc học của model, nên cần loại bỏ. Ví dụ, nếu scrape đánh giá sản phẩm từ website, bạn nên xóa các thẻ HTML. Hãy cẩn thận với khoảng trắng cuối dòng, dòng mới, viết hoa không nhất quán và định dạng số.[4]
- **Đủ duy nhất (sufficiently unique)**: Ý này nói đến các ví dụ duy nhất trong dữ liệu của bạn.[5] Trong bối cảnh training model, trùng lặp có thể gây bias và data contamination. Tôi dùng “đủ duy nhất” vì các trường hợp sử dụng cụ thể có thể chấp nhận mức trùng lặp khác nhau.
- **Tuân thủ (compliant)**: Dữ liệu phải tuân thủ mọi chính sách nội bộ và bên ngoài liên quan (kể cả luật và quy định). Ví dụ, nếu bạn không được phép dùng dữ liệu PII để train model, dữ liệu của bạn không được chứa bất kỳ PII nào.

Trước khi bắt tay tạo dữ liệu, cần suy nghĩ mỗi đặc tính này có nghĩa gì với bạn. Các kỹ thuật bàn trong phần này nhằm tạo ra dữ liệu có các đặc tính đó.

### Độ phủ dữ liệu

Training data của model phải phủ được phạm vi các vấn đề bạn kỳ vọng nó giải quyết. Người dùng thật thường có rất nhiều loại vấn đề, và cách họ diễn đạt cũng có thể khác nhau đáng kể. Có dữ liệu nắm bắt được các kiểu sử dụng đa dạng của ứng dụng là chìa khóa để model hoạt động tốt. Độ phủ đòi hỏi đủ *data diversity* (độ đa dạng dữ liệu), vì thế nhiều người gọi thuộc tính này là data diversity.

Ví dụ, nếu một số người dùng soạn chỉ dẫn chi tiết với nhiều tài liệu tham chiếu còn số khác thích chỉ dẫn ngắn, dữ liệu finetuning của bạn nên có cả chỉ dẫn chi tiết lẫn ngắn. Nếu truy vấn của người dùng thường có lỗi gõ, bạn nên đưa vào các ví dụ có lỗi gõ. Nếu ứng dụng làm việc với nhiều ngôn ngữ lập trình, training data của bạn nên gồm các ngôn ngữ lập trình mà người dùng quan tâm.

Các ứng dụng khác nhau có các chiều đa dạng khác nhau. Ví dụ, công cụ dịch Pháp–Anh không cần đa dạng ngôn ngữ nhưng có thể được lợi từ đa dạng về chủ đề, độ dài và phong cách nói. Ngược lại, chatbot gợi ý sản phẩm cho khách hàng toàn cầu không nhất thiết cần đa dạng lĩnh vực, nhưng đa dạng về ngôn ngữ và văn hóa sẽ quan trọng.

Với các trường hợp đa dụng như chatbot, dữ liệu finetuning nên đa dạng, đại diện cho nhiều chủ đề và kiểu nói. [Ding et al., (2023)](https://arxiv.org/abs/2305.14233) cho rằng cách đơn giản nhất để cải thiện thêm hiệu năng của chat language model là tăng chất lượng và độ đa dạng của dữ liệu dùng trong quá trình training. Để phát triển Nemotron ([Adler et al., 2024](https://arxiv.org/abs/2406.11704)), các nhà nghiên cứu NVIDIA tập trung tạo một dataset đa dạng về task, chủ đề và chỉ dẫn, gồm các chỉ dẫn với định dạng đầu ra khác nhau, độ dài đầu ra khác nhau, và chỉ dẫn cho cả câu trả lời open-ended lẫn câu trả lời có/không. “The Data Addition Dilemma” ([Shen et al., 2024](https://www.arxiv.org/abs/2408.04154)) chứng minh rằng trong một số trường hợp, thêm dữ liệu không đồng nhất hơn có thể khiến hiệu năng tệ đi.

Meta chia sẻ rằng [Llama 3](https://arxiv.org/abs/2407.21783) không khác biệt đáng kể so với các phiên bản Llama cũ về kiến trúc model. Mức tăng hiệu năng của Llama 3 “chủ yếu nhờ cải thiện chất lượng và độ đa dạng dữ liệu cũng như tăng quy mô training.” Bài báo Llama 3 có nhiều chi tiết phong phú về độ phủ dữ liệu qua cả ba giai đoạn training: pre-training, supervised finetuning và preference finetuning. Dù chương này tập trung vào dữ liệu post-training, việc xem *data mix* (tỉ lệ trộn dữ liệu) của cùng một model qua mọi giai đoạn training là hữu ích để so sánh và làm nổi bật các cân nhắc cho từng giai đoạn.

Một trục đa dạng nhất quán ở cả ba giai đoạn là đa dạng lĩnh vực, dù *đa dạng* cụ thể là gì thì khác nhau, như trong Bảng 8-1. Bảng này chỉ thể hiện các lĩnh vực cấp cao và không gồm các chủ đề chi tiết hơn như “hình học”, vốn là một phân mục của toán. Dữ liệu post-training cũng có các trục đa dạng khác không có trong bảng, chẳng hạn số token (cả context lẫn response) và số lượt. Llama 3 dùng dữ liệu tổng hợp cho post-training, nên một chiều nữa là tỉ lệ dữ liệu do người sinh so với dữ liệu do AI sinh.

**Bảng 8-1. Với Llama 3, các giai đoạn training khác nhau có tỉ lệ trộn lĩnh vực tối ưu khác nhau.**

|  | **Pre-training** | **Supervised finetuning** | **Preference finetuning** |
|---|---|---|---|
| Kiến thức tổng quát (tiếng Anh) | 50% | 52.66% | 81.99% |
| Toán và suy luận | 25% | 21.19% | 5.89% |
| Lập trình | 17% | 14.89% | 6.93% |
| Đa ngôn ngữ | 8% | 3.01% | 5.19% |
| Dạng đề thi | X | 8.14% | X |
| Long context | X | 0.11% | X |

Đáng chú ý là trong pre-training và supervised finetuning, tổng số token toán, suy luận và code chiếm gần một nửa training data. Dù không biết chính xác bao nhiêu phần trăm dữ liệu internet là toán và code, tôi tin là thấp hơn 50% rất nhiều. Các tác giả Llama 3 chia sẻ rằng việc *annealing* model trên một lượng nhỏ dữ liệu code và toán chất lượng cao (train model với learning rate ngày càng nhỏ và ngày càng nhiều dữ liệu code và toán) có thể tăng hiệu năng của model trên các benchmark chính. Điều này xác nhận một quan niệm phổ biến rằng dữ liệu code và toán chất lượng cao hiệu quả hơn văn bản ngôn ngữ tự nhiên trong việc tăng khả năng suy luận của model.

Tỉ lệ dữ liệu code và toán trong preference finetuning nhỏ hơn nhiều (tổng cộng 12,82%), có lẽ vì mục tiêu là phản ánh phân phối thật của sở thích người dùng.

Điều này đặt ra câu hỏi: làm sao quyết định tỉ lệ trộn dữ liệu đúng? Cách đơn giản là chọn tỉ lệ phản ánh chính xác việc sử dụng ứng dụng ngoài thực tế. Bạn cũng có thể thí nghiệm để tìm tỉ lệ tối ưu. Ví dụ, Meta đã thực hiện các thí nghiệm scaling law tương tự như được bàn ở phần “Scaling extrapolation”. Với mỗi data mix ứng viên, họ train vài model nhỏ trên tỉ lệ đó và dùng kết quả để dự đoán hiệu năng của model lớn trên tỉ lệ ấy. Tỉ lệ cuối cùng là tỉ lệ được ước đoán tốt nhất từ kết quả thí nghiệm.

Để đánh giá tác động của độ đa dạng và chất lượng dữ liệu, [Zhou et al. (2023)](https://arxiv.org/abs/2305.11206) thực hiện một thí nghiệm thú vị, trong đó họ train một language model 7B parameter trên ba dataset cùng kích thước (2.000 ví dụ) nhưng đặc tính khác nhau. Dataset thứ nhất chất lượng cao nhưng không đa dạng. Thứ hai đa dạng nhưng chất lượng thấp. Thứ ba vừa đa dạng vừa chất lượng cao. Hình 8-1 cho thấy chất lượng sinh của ba model thu được.

![Hình 8-1. Model 7B parameter finetune trên dataset vừa chất lượng cao vừa đa dạng.](images/08-dataset-engineering/fig-01.png)

*Hình 8-1. Model 7B parameter được finetune trên dataset vừa chất lượng cao vừa đa dạng vượt chính model đó khi finetune trên dataset chỉ đa dạng hoặc chỉ chất lượng cao. Hình từ Zhou et al. (2023). Hình được cấp phép theo CC BY 4.0.*

### Số lượng dữ liệu

Hỏi bạn cần bao nhiêu dữ liệu cũng như hỏi bạn cần bao nhiêu tiền. Câu trả lời khác xa nhau tùy tình huống. Ở một cực, [Jeremy Howard và Jonathan Whitaker](https://oreil.ly/mUEJO) làm một thí nghiệm vui cho thấy LLM có thể học từ một ví dụ duy nhất. Ở cực kia, một số đội đã finetune model với hàng triệu ví dụ.

Dù hàng triệu ví dụ nghe có vẻ nhiều, con số đó nhỏ so với lượng dữ liệu thường cần để train một foundation model từ đầu. Để tham khảo, Llama 2 và Llama 3 được train bằng lần lượt 2 nghìn tỷ và 16 nghìn tỷ token. Nếu mỗi ví dụ dài 2.000 token thì tương đương 1 tỷ và 15 tỷ ví dụ.

> **Lưu ý**
>
> Bạn có thể thắc mắc: nếu có hàng triệu ví dụ, chẳng phải tôi nên train model từ đầu sao? Bạn có thể và nên đánh giá xem train model từ đầu có cải thiện hiệu năng của bạn không. Dù finetuning trên một pre-trained model thường hiệu quả hơn train từ đầu, có những tình huống finetuning lại tệ hơn, nhất là khi bạn có rất nhiều training data. Nguyên nhân là hiện tượng *ossification* (hóa xương), trong đó pre-training có thể làm *cứng lại* (tức đóng băng) các weight của model khiến chúng không thích nghi tốt với dữ liệu finetuning ([Hernandez et al., 2021](https://arxiv.org/abs/2102.01293)). Model nhỏ dễ bị ossification hơn model lớn.

Ngoài chất lượng và độ đa dạng dữ liệu, ba yếu tố khác ảnh hưởng đến lượng dữ liệu bạn cần:

- **Kỹ thuật finetuning**: Full finetuning hứa hẹn hiệu năng tốt nhất, nhưng cần lượng dữ liệu lớn hơn nhiều bậc so với các phương pháp PEFT như LoRA. Nếu bạn có từ hàng chục nghìn đến hàng triệu cặp (instruction, response), có thể bạn muốn thử full finetuning. Nếu chỉ có vài trăm hoặc vài nghìn ví dụ, PEFT có thể hiệu quả nhất.
- **Độ phức tạp của task**: Một task đơn giản, chẳng hạn phân loại đánh giá sản phẩm là tích cực hay tiêu cực, cần ít dữ liệu hơn nhiều so với task phức tạp, chẳng hạn hỏi đáp về hồ sơ tài chính.
- **Hiệu năng của base model**: Base model càng gần hiệu năng mong muốn thì càng cần ít ví dụ để đạt tới. Giả sử base model lớn hơn thì tốt hơn, bạn có thể cần ít ví dụ hơn để finetune model lớn. Điều này ngược với pre-training, nơi model lớn hơn cần nhiều training data hơn.

[Hướng dẫn finetuning của OpenAI](https://oreil.ly/-R3Wd) cho thấy nếu bạn có ít ví dụ (100), các model tiên tiến hơn cho hiệu năng finetuning tốt hơn. Nhiều khả năng là vì model tiên tiến hơn vốn đã làm tốt ngay khi chưa chỉnh. Tuy nhiên, sau khi finetune trên rất nhiều ví dụ (550.000), cả năm model trong thí nghiệm đạt hiệu năng tương tự, như minh họa trong Hình 8-2.

![Hình 8-2. Ảnh hưởng của số ví dụ đến hiệu năng finetuning của các model.](images/08-dataset-engineering/fig-02.png)

*Hình 8-2. Với 100 ví dụ, các model tiên tiến hơn cho hiệu năng tốt hơn nhiều sau finetuning. Với 550.000 ví dụ, mọi model cho hiệu năng tương tự sau finetuning. Thí nghiệm thực hiện trên Stanford Natural Language Inference (SNLI) Corpus.*

Tóm lại, nếu có ít dữ liệu, bạn có thể muốn dùng phương pháp PEFT trên model tiên tiến hơn. Nếu có nhiều dữ liệu, hãy dùng full finetuning với model nhỏ hơn.

Trước khi đầu tư tuyển chọn một dataset lớn, có thể bạn muốn bắt đầu với một dataset nhỏ, soạn kỹ (ví dụ 50 ví dụ) để xem finetuning có cải thiện được model không. Nếu dataset nhỏ này đủ để đạt hiệu năng mong muốn thì thật tuyệt. Cải thiện rõ rệt gợi ý rằng thêm dữ liệu sẽ cải thiện hiệu năng nhiều hơn nữa. Nếu với dữ liệu nhỏ không thấy cải thiện thì dataset lớn hơn hiếm khi làm nên chuyện.

Tuy nhiên, hãy cẩn thận trước khi kết luận rằng finetuning với dataset nhỏ không cải thiện model. Nhiều thứ ngoài dữ liệu có thể ảnh hưởng đến kết quả finetuning, như lựa chọn hyperparameter (ví dụ learning rate quá cao hoặc quá thấp), chất lượng dữ liệu, prompt soạn kém, v.v. *Trong đại đa số trường hợp, bạn sẽ thấy cải thiện sau khi finetune với 50–100 ví dụ.*

> **Mẹo**
>
> Có thể giảm lượng dữ liệu chất lượng cao cần thiết bằng cách trước tiên finetune model với dữ liệu chất lượng thấp hơn hoặc ít liên quan hơn. Đây là ba ví dụ của cách làm này:
>
> - **Self-supervised → supervised**: Bạn muốn finetune model để trả lời câu hỏi pháp lý. Tập (câu hỏi, câu trả lời) của bạn nhỏ, nhưng bạn có nhiều văn bản pháp lý. Bạn có thể trước tiên finetune model trên văn bản pháp lý theo kiểu self-supervised, rồi finetune tiếp trên các cặp (câu hỏi, câu trả lời).
> - **Dữ liệu ít liên quan → dữ liệu liên quan**: Bạn muốn finetune model để phân loại sentiment cho đánh giá sản phẩm, nhưng có ít dữ liệu sentiment sản phẩm và nhiều dữ liệu sentiment tweet hơn hẳn. Bạn có thể trước tiên finetune model để phân loại sentiment tweet, rồi finetune tiếp để phân loại sentiment sản phẩm.
> - **Dữ liệu tổng hợp → dữ liệu thật**: Bạn muốn finetune model để dự đoán tình trạng bệnh từ báo cáo y khoa. Do tính nhạy cảm của task, dữ liệu của bạn hạn chế. Bạn có thể dùng AI model tổng hợp một lượng lớn dữ liệu để finetune model trước, rồi finetune tiếp trên dữ liệu thật. Cách này khó làm đúng hơn, vì bạn phải chạy hai job finetuning riêng biệt trong khi điều phối việc chuyển tiếp giữa chúng. Nếu không biết mình đang làm gì, bạn có thể tốn thêm compute chỉ để tạo ra model tệ hơn cái bạn đã có được nếu chỉ finetune với dữ liệu chất lượng cao.[6]

Thử nghiệm với dataset nhỏ có thể giúp bạn ước lượng cần thêm bao nhiêu dữ liệu. Bạn có thể finetune model trên các tập con của dataset hiện có (ví dụ 25%, 50%, 100%) và vẽ đồ thị hiệu năng thay đổi theo kích thước dataset. Độ dốc tăng hiệu năng lớn khi tăng kích thước dataset nghĩa là bạn có thể kỳ vọng cải thiện đáng kể khi gấp đôi dữ liệu. Độ dốc đi ngang nghĩa là gấp đôi dữ liệu chỉ cải thiện chút ít. Hình 8-3 cho thấy ví dụ về đồ thị này.

![Hình 8-3. Đường cong mức tăng hiệu năng theo kích thước dataset.](images/08-dataset-engineering/fig-03.png)

*Hình 8-3. Đường cong mức tăng hiệu năng với các kích thước dataset khác nhau giúp bạn ước lượng tác động của các ví dụ training bổ sung lên hiệu năng model.*

Đường cong mức tăng hiệu năng trong Hình 8-3 khá điển hình. Trong đa số trường hợp, thêm ví dụ training cho lợi ích giảm dần: cùng một số lượng ví dụ thường mang lại mức tăng hiệu năng thấp hơn khi dataset lớn lên. Ví dụ, 1.000 ví dụ đầu tiên có thể cải thiện accuracy của model mười điểm phần trăm, nhưng 1.000 ví dụ tiếp theo có thể chỉ cải thiện năm điểm.

Dù số ví dụ finetuning lớn hơn nhìn chung cải thiện hiệu năng model, độ đa dạng của ví dụ cũng quan trọng. Bài báo “Scaling Instruction-Finetuned Language Models” ([Chung et al., 2022](https://arxiv.org/abs/2210.11416)) cho thấy hiệu năng model tăng đáng kể khi số task finetuning tăng từ 9 lên 282. Vượt quá 282 task, mức tăng bắt đầu đi ngang, dù vẫn có cải thiện dương nhưng nhỏ giọt cho đến 1.836 task, như trong Hình 8-4. Điều này gợi ý rằng model được lợi rất nhiều từ việc tiếp xúc với nhiều task đa dạng trong finetuning.

Độ đa dạng của dữ liệu có thể thể hiện ở loại task (như tóm tắt và hỏi đáp), đa dạng chủ đề (như thời trang, tài chính và công nghệ) và định dạng đầu ra mong đợi (như đầu ra JSON hoặc câu trả lời có/không).

![Hình 8-4. Độ đa dạng trong finetuning đo bằng số task ảnh hưởng đến hiệu năng model.](images/08-dataset-engineering/fig-04.png)

*Hình 8-4. Độ đa dạng trong finetuning, đo bằng số task, có thể ảnh hưởng đến hiệu năng model. Hình từ “Scaling Instruction-Finetuned Language Models” (Chung et al., 2022). Hình được cấp phép theo CC BY 4.0.*

Dùng bao nhiêu dữ liệu để finetuning không chỉ do bạn cần gì mà còn do bạn đủ khả năng chi trả gì. Nếu ngân sách data annotation là 10.000 USD và mỗi ví dụ tốn 2 USD để annotate, bạn có tối đa 5.000 ví dụ. Bạn cũng có thể cần cân đối ngân sách giữa dữ liệu và compute. Chi nhiều tiền hơn cho dữ liệu thì còn ít tiền hơn cho compute, và ngược lại.

### Thu thập và annotate dữ liệu

Mục tiêu của data acquisition (thu thập dữ liệu) là tạo ra dataset đủ lớn với chất lượng và độ đa dạng bạn cần, đồng thời bảo đảm cách làm dữ liệu của bạn tôn trọng quyền riêng tư của người dùng và tuân thủ quy định. Data acquisition gồm việc thu thập dữ liệu qua các phương thức như khai thác dữ liệu công khai, mua dữ liệu độc quyền, annotate dữ liệu và tổng hợp dữ liệu. Có một lĩnh vực nghiên cứu ngách nhưng đang phát triển về *data acquisition strategy*: làm sao thu được dataset đáp ứng các yêu cầu cụ thể tốt nhất trong một ngân sách cho trước.

Tuy nhiên, nguồn dữ liệu quan trọng nhất thường là dữ liệu từ chính ứng dụng của bạn. Nếu bạn tìm ra cách tạo một *data flywheel* (bánh đà dữ liệu) tận dụng dữ liệu người dùng sinh ra để liên tục cải thiện sản phẩm, bạn sẽ có lợi thế đáng kể.[7] Dữ liệu ứng dụng là lý tưởng vì nó liên quan hoàn hảo và khớp với task của bạn. Nói cách khác, nó khớp với phân phối của dữ liệu bạn quan tâm, điều cực kỳ khó đạt được với các nguồn khác. Dữ liệu do người dùng tạo có thể là nội dung người dùng, dữ liệu hệ thống sinh ra từ việc sử dụng, hoặc phản hồi của người dùng. Cách thiết kế hệ thống user feedback được bàn ở Chương 10.

Trước khi đầu tư tự tạo dữ liệu, hãy kiểm tra các dataset có sẵn trước. Các data marketplace rất rộng lớn và cung cấp cả dữ liệu mã nguồn mở lẫn độc quyền. Nếu may mắn, một số có thể đúng y cái bạn cần. Tuy nhiên, thường là phải phối hợp nhiều nguồn. Một dataset có thể được phát triển từ nhiều nguồn dữ liệu qua nhiều kênh thu thập. Ví dụ, quy trình tạo một dataset (instruction, response) có thể như sau:

1. Tìm các dataset có sẵn mang đặc tính mong muốn. Bạn có thể tìm được một dataset hứa hẹn với 10.000 ví dụ.
2. Loại bỏ các instruction chất lượng thấp. Giả sử còn lại 9.000 ví dụ.
3. Để riêng các instruction có response chất lượng thấp. Giả sử bạn tìm được 3.000 ví dụ như vậy. Còn lại 6.000 ví dụ có instruction và response đều chất lượng cao.
4. Viết tay response cho 3.000 instruction chất lượng cao kia. Giờ dataset của bạn có tổng cộng 9.000 ví dụ chất lượng cao.
5. Nhận ra không đủ dữ liệu cho chủ đề X, bạn tạo tay một bộ 100 instruction template về X. Dùng AI model tổng hợp 2.000 instruction từ 10 template này.
6. Annotate tay 2.000 instruction tổng hợp này. Giờ dataset của bạn có tổng cộng 11.000 ví dụ.

Tất nhiên đây là sự đơn giản hóa quá mức quy trình curation thật, với đại đa số bước bị giấu đi để tiết kiệm giấy và giúp người đọc khỏi nhàm chán. Ví dụ, có thể có vài bước bạn nhận ra nhiều annotation không hữu ích, nên phải cập nhật annotation guideline và annotate lại dữ liệu. Tệ hơn, bạn có thể thấy một số annotation sai sự thật, nên phải thuê một nhóm annotator khác để fact-check annotation ban đầu. Hoặc bạn thấy 100 instruction tổng hợp cho mỗi template làm giảm độ đa dạng dữ liệu, nên phải tạo thêm template và sinh ít instruction hơn trên mỗi template. Và cứ thế.

> **Tài nguyên cho các dataset công khai**
>
> Đây là vài nơi bạn có thể tìm dataset công khai. Dù nên tận dụng dữ liệu có sẵn, bạn đừng bao giờ tin nó hoàn toàn. Dữ liệu cần được kiểm tra và kiểm chứng kỹ lưỡng.
>
> Luôn kiểm tra license của dataset trước khi dùng. Cố gắng hết sức để hiểu dữ liệu đến từ đâu. Ngay cả khi dataset có license cho phép dùng thương mại, vẫn có thể một phần của nó đến từ nguồn không cho phép:
>
> 1. [Hugging Face](https://oreil.ly/tlt5h) và [Kaggle](https://oreil.ly/g8A4a) mỗi nơi lưu trữ hàng trăm nghìn dataset.
> 2. Google có [Dataset Search](https://oreil.ly/TgOaR) tuyệt vời mà ít được đánh giá đúng mức.
> 3. Chính phủ thường là nguồn cung cấp open data tuyệt vời. [Data.gov](https://data.gov/) lưu trữ hàng trăm nghìn dataset, còn [data.gov.in](https://data.gov.in/) lưu trữ hàng chục nghìn.
> 4. ICPSR của [Institute for Social Research](https://oreil.ly/VhVzp) thuộc University of Michigan có dữ liệu từ hàng chục nghìn nghiên cứu xã hội.
> 5. [UC Irvine’s Machine Learning Repository](https://oreil.ly/jAR9e) và [OpenML](https://oreil.ly/d-Yty) là hai kho dataset lâu đời, mỗi kho chứa vài nghìn dataset.
> 6. [Open Data Network](https://oreil.ly/_tW6P) cho phép tìm trong hàng chục nghìn dataset.
> 7. Các nhà cung cấp dịch vụ cloud thường lưu trữ một bộ sưu tập nhỏ dataset mở; đáng chú ý nhất là [AWS’s Open Data](https://oreil.ly/DZ5uV).
> 8. Các ML framework thường có sẵn các dataset nhỏ mà bạn có thể load khi dùng framework, như [TensorFlow datasets](https://oreil.ly/HMJX_).
> 9. Một số công cụ evaluation harness lưu trữ các dataset evaluation benchmark đủ lớn cho PEFT finetuning. Ví dụ, [lm-evaluation-harness của Eleuther AI](https://github.com/EleutherAI/lm-evaluation-harness) chứa hơn 400 dataset benchmark, trung bình hơn 2.000 ví dụ mỗi dataset.
> 10. [Stanford Large Network Dataset Collection](https://oreil.ly/eb_Bn) là kho tuyệt vời cho các dataset đồ thị.

Thường thì bạn có thể cần tự annotate dữ liệu để finetuning. Annotation khó không chỉ vì bản thân quá trình annotate mà còn vì độ phức tạp của việc tạo annotation guideline rõ ràng. Ví dụ, bạn cần nêu tường minh một phản hồi tốt trông thế nào, và điều gì làm nó tốt. Phản hồi có thể đúng mà không hữu ích không? Khác biệt giữa phản hồi đáng điểm 3 và điểm 4 là gì? Annotation guideline cần cho cả annotation thủ công lẫn annotation bằng AI.

Một số đội, gồm [LinkedIn](https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product?_l=en_US), đã cho biết annotation guideline là một trong những phần khó nhất của AI engineering pipeline. Đáng báo động là người ta thường bỏ dở việc annotate cẩn thận giữa chừng vì tốn thời gian và công sức, thay vào đó hy vọng model sẽ tự tìm ra phản hồi đúng. Nhiều model đủ mạnh để thỉnh thoảng làm được, nhưng trông cậy model tự tìm ra có thể quá rủi ro với nhiều ứng dụng.

Tin tốt là các guideline này giống với guideline cho dữ liệu evaluation, như đã bàn ở Chương 4. Đây là thêm một lý lẽ cho việc bạn nên đầu tư nhiều thời gian hơn để tuyển chọn evaluation guideline và dữ liệu. Nếu may mắn, các ví dụ evaluation của bạn có thể được augment hoặc dùng làm seed example để tổng hợp dữ liệu mới. Phần tiếp theo sẽ bàn cách làm điều đó.

## Data Augmentation và Synthesis

Cùng với compute và nhân tài, dữ liệu là thách thức khó nhất của AI. Sinh dữ liệu bằng lập trình từ lâu đã là mục tiêu dài hạn của cả ngành. Hai quy trình thường dùng là *data augmentation* và *data synthesis:*

- Data augmentation tạo dữ liệu mới từ dữ liệu hiện có (là dữ liệu thật). Ví dụ, với một bức ảnh thật của con mèo, bạn có thể lật nó để tạo ảnh mới của chính con mèo đó.[8]
- Data synthesis sinh dữ liệu mô phỏng các tính chất của dữ liệu thật. Ví dụ, bạn có thể mô phỏng cách chuột di chuyển trên một trang web để sinh dữ liệu cho thấy chuyển động của bot trông thế nào.

Nói cách khác, dữ liệu augment được suy ra từ dữ liệu thật, còn dữ liệu tổng hợp (synthetic) thì không thật. Tuy nhiên, vì mục tiêu của cả augmentation và synthesis đều là tự động hóa việc tạo dữ liệu, đôi khi hai thuật ngữ được dùng thay cho nhau. Trong chương này, tôi thường dùng data synthesis để chỉ cả hai.

Dữ liệu sinh nhân tạo có lịch sử lâu đời trong software engineering. Ban đầu nó được dùng để sinh dữ liệu giả cho mục đích kiểm thử. Ví dụ, các thư viện như [*Faker*](https://github.com/joke2k/faker) và [*Chance*](https://chancejs.com/) cho phép bạn sinh dữ liệu ở các định dạng đơn giản như tên, địa chỉ, số điện thoại và địa chỉ email để kiểm thử. Giả sử bạn đã xây một chương trình phân tích địa chỉ giao hàng. Bạn có thể dùng trình sinh dữ liệu giả để tạo địa chỉ ở các quốc gia và bang khác nhau với định dạng khác nhau, bảo đảm chương trình phân tích được tất cả.

Khi AI có khả năng sinh dữ liệu không phân biệt được với dữ liệu người sinh, có thể tổng hợp dữ liệu tinh vi hơn nhiều, như ghi chú của bác sĩ, hợp đồng, báo cáo tài chính, mô tả sản phẩm, hình ảnh, video quảng cáo, v.v. Điều này khiến việc sinh dữ liệu dễ hơn và mở ra thêm nhiều trường hợp dùng dữ liệu tổng hợp.

Dù dữ liệu tổng hợp hứa hẹn giảm đáng kể áp lực về dữ liệu do người sinh, nó không thay thế hoàn toàn dữ liệu của con người. Trong nhiều trường hợp, như được bàn ở phần “Hạn chế của dữ liệu do AI sinh”, trộn dữ liệu người và AI thường cho giá trị tốt nhất.

### Vì sao cần Data Synthesis

Dữ liệu tổng hợp hấp dẫn vì nhiều lý do. Bạn có thể tổng hợp dữ liệu để cải thiện bộ ba vàng của dữ liệu: số lượng, độ phủ và chất lượng. Bạn cũng có thể tổng hợp dữ liệu để giảm lo ngại về quyền riêng tư và để distill model:

- **Để tăng số lượng dữ liệu**: Lý do lớn nhất của data synthesis là nó cho phép bạn sản xuất dữ liệu ở quy mô lớn, hứa hẹn nguồn dữ liệu dồi dào để train và test AI model. Về lý thuyết, nhiều dữ liệu hơn giúp model khái quát hóa sang phạm vi task rộng hơn. Điều này đặc biệt hữu ích khi dữ liệu thật khan hiếm hoặc khó kiếm, như dữ liệu cho các điều kiện thời tiết hiếm, dữ liệu thám hiểm biển sâu, hay dữ liệu về tai nạn cho xe tự lái.
- **Để tăng độ phủ dữ liệu**: Bạn có thể sinh dữ liệu với đặc tính có chủ đích để cải thiện hiệu năng model hoặc để model thể hiện những hành vi cụ thể. Ví dụ, bạn có thể sinh văn bản rất ngắn hoặc rất dài. Bạn có thể tạo các hội thoại chứa cụm từ độc hại cho model phát hiện độc hại. Ngược lại, nếu dữ liệu thật độc hại, bạn có thể tổng hợp dữ liệu an toàn. Dùng AI để tổng hợp adversarial example đặc biệt phổ biến. Cũng có thể sinh dữ liệu cho lớp hiếm để giải quyết thách thức mất cân bằng lớp. Như mô tả trong “TrueTeacher”, [Gekhman et al. (2022)](https://arxiv.org/abs/2305.11171) dùng LLM để sinh các bản tóm tắt sai sự thật rồi dùng chúng train model phát hiện factual inconsistency.

  Trong bài báo “Discovering Language Model Behaviors with Model-Written Evaluations” ([Perez et al., 2022](https://arxiv.org/abs/2212.09251)), Anthropic bàn về nhiều kỹ thuật data synthesis để sinh các dataset cụ thể có thể test 154 hành vi AI khác nhau, gồm tính cách, quan điểm chính trị, lập trường đạo đức và bias xã hội. Họ nhận thấy khi so sánh đối đầu giữa dataset do LM (language model) sinh và do người tạo, “các dataset do LM viết tiệm cận chất lượng của dataset do người viết, đôi khi còn vượt qua.”

  Nói cách khác, bạn có thể dùng dữ liệu tổng hợp để tăng độ phủ dữ liệu: sinh dữ liệu có chủ đích để lấp những mảng mà dữ liệu hiện có chưa đủ.

- **Để tăng chất lượng dữ liệu**: Dù quan niệm phổ biến là dữ liệu tổng hợp thường chất lượng thấp hơn dữ liệu do người sinh, đôi khi điều ngược lại có thể đúng. *Đôi khi con người có thể có những hạn chế căn bản khiến dữ liệu do người sinh có chất lượng thấp hơn dữ liệu do AI sinh.* Một ví dụ là dữ liệu tool use đã bàn trước đó: con người và AI có cách vận hành và sở thích công cụ khác nhau căn bản. Một ví dụ khác là sinh các bài toán phức tạp: AI có thể sinh ra những câu hỏi phức tạp hơn nhiều so với những gì một chuyên gia bình thường có thể nghĩ ra.[9]

  Một số đội cũng thích dùng AI để sinh preference data. Dù mỗi cá nhân có thể khá nhất quán trong sở thích của mình, hiệu quả giữa những người khác nhau thường biến thiên đáng kể, chịu ảnh hưởng không chỉ của sở thích mỗi người mà cả tâm trạng và động cơ. Ngược lại, các đánh giá sở thích do AI sinh có thể nhất quán và đáng tin cậy hơn nhiều.

- **Để giảm lo ngại về quyền riêng tư**: Dữ liệu tổng hợp thường là lựa chọn duy nhất cho các trường hợp không thể dùng dữ liệu do người sinh vì lo ngại quyền riêng tư. Chẳng hạn trong y tế, nơi luật pháp khiến việc dùng hồ sơ bệnh nhân thật để train model rất khó, nếu không nói là không thể, bạn có thể sinh hồ sơ bệnh nhân tổng hợp không chứa thông tin nhạy cảm nào. Trong bảo hiểm, bạn có thể dùng hồ sơ yêu cầu bồi thường tổng hợp thay vì hồ sơ thật chứa thông tin cá nhân và tài chính nhạy cảm.
- **Để distill model**: Đôi khi bạn muốn train một model bắt chước hành vi của model khác. Mục tiêu thường là tạo ra model rẻ hơn và/hoặc nhanh hơn (model được distill) với hiệu năng tương đương model gốc. Việc này được thực hiện bằng cách train model được distill bằng dữ liệu do model gốc sinh ra.

Đây chỉ là năm trong nhiều lý do người ta tìm đến data synthesis. Vì sức hấp dẫn không thể phủ nhận của nó, ngày càng nhiều model được train bằng dữ liệu tổng hợp và ngày càng nhiều kỹ thuật được phát triển để tổng hợp dữ liệu.

### Các kỹ thuật Data Synthesis truyền thống

Data synthesis không phải chỉ riêng AI mới có. Nó có lịch sử lâu đời trong software testing, game và robotics. Dùng thuật toán để sinh dữ liệu còn gọi là *procedural generation* (sinh theo thủ tục), đối lập với *manual generation*. Procedural generation thường dùng trong game để sinh nội dung như màn chơi, bản đồ, vật phẩm và nhân vật ngay khi chơi.[10] Hầu hết kỹ thuật sinh dữ liệu dùng trong các ngành này có thể áp dụng cho AI.

Theo truyền thống, hai cách tiếp cận cho data synthesis và augmentation là rule-based và mô phỏng (simulation). Một phương pháp mới hơn, khả thi nhờ các AI model tiên tiến, là dùng chính AI để tổng hợp dữ liệu. Phần này tổng quan nhanh về hai kỹ thuật truyền thống trước khi chuyển sang data synthesis bằng AI ở phần sau.

#### Data synthesis theo luật

Cách đơn giản nhất để sinh dữ liệu là dùng các luật và template định sẵn. Ví dụ, để tạo một giao dịch thẻ tín dụng, hãy bắt đầu với một template giao dịch và dùng một trình sinh ngẫu nhiên như Faker để điền từng trường trong template:

```text
An example of a transaction template.
Transaction ID: [Unique Identifier]
Date: [MM/DD/YYYY]
Time: [HH:MM:SS]
Amount: [Transaction Amount]
Merchant Name: [Merchant/Store Name]
Merchant Category: [Category Code]
Location: [City, State, Country]
Payment Method: [Credit Card/Debit Card/Cash/Online Payment]
Transaction Status: [Completed/Pending/Failed]
Description: [Transaction Description]
```

Do dữ liệu giao dịch nhạy cảm, nhiều model phát hiện gian lận trước tiên được train trên dữ liệu giao dịch tổng hợp sinh từ các template như thế này để chứng minh tính khả thi, trước khi được cấp quyền truy cập dữ liệu thật.

Người ta thường dùng template để sinh các tài liệu theo cấu trúc cụ thể, như hóa đơn, CV, tờ khai thuế, sao kê ngân hàng, chương trình sự kiện, catalog sản phẩm, hợp đồng, file cấu hình, v.v. Template cũng có thể dùng để sinh dữ liệu theo một ngữ pháp và cú pháp nhất định, như regular expression và phương trình toán. Bạn có thể dùng template để sinh các phương trình toán cho AI model giải. DeepMind đã train một model hình học trình độ Olympiad, AlphaGeometry, bằng 100 triệu ví dụ tổng hợp ([Trinh et al., 2024](https://oreil.ly/skn8z)).

Bạn có thể sinh dữ liệu mới theo thủ tục từ dữ liệu hiện có bằng cách áp các phép biến đổi đơn giản. Với hình ảnh, bạn có thể xoay ngẫu nhiên, cắt, co giãn hoặc xóa một phần ảnh. Ảnh con mèo bị lật vẫn phải là con mèo. Ảnh một trận bóng đá bị cắt nhẹ vẫn phải là trận bóng đá. [Krizhevsky et al. (2012)](https://oreil.ly/ez6Iw) đã chứng minh trong bài báo AlexNet huyền thoại của họ tính hữu dụng của kỹ thuật này khi dùng nó để augment dataset ImageNet ([Deng et al., 2009](https://oreil.ly/i7hpS)).

Với văn bản, bạn có thể thay ngẫu nhiên một từ bằng một từ tương tự, giả định rằng phép thay không làm đổi nghĩa hay sentiment của câu. Ví dụ, câu gốc “She’s a *fantastic* nurse” có thể sinh ra ví dụ mới: “She’s a *great* nurse”.

Cách này có thể dùng để giảm bias tiềm ẩn trong dữ liệu. Nếu bạn lo dữ liệu có bias giới tính, trong đó chẳng hạn từ “nurse” gắn với phụ nữ còn từ “doctor” gắn với đàn ông, bạn có thể thay các từ thường mang giới tính bằng từ đối lập, như “she” bằng “he”, như trong Bảng 8-2.

**Bảng 8-2. Data augmentation có thể giúp giảm một số bias trong dữ liệu.**

| **Dữ liệu gốc** | **Dữ liệu augment** |
|---|---|
| She’s a fantastic nurse. | *He*’s a fantastic nurse. She’s a fantastic *doctor*. |
| The CEO of the firm, Mr. Alex Wang, … | The CEO of the firm, *Ms. Alexa Wang*, … |
| Today, my mom made a casserole for dinner. | Today, my *dad* made a casserole for dinner. |
| Emily has always loved the violin. | *Mohammed* has always loved the violin. |

Có thể tìm từ tương tự bằng từ điển từ đồng nghĩa hoặc bằng cách tìm các từ có embedding gần nhau trong một word embedding space. Bạn có thể đi xa hơn việc thay từ đơn giản bằng cách yêu cầu AI diễn đạt lại hoặc dịch một ví dụ, như sẽ bàn sau.

Một phép biến đổi thú vị là perturbation: thêm nhiễu vào dữ liệu hiện có để sinh dữ liệu mới. Ban đầu, các nhà nghiên cứu phát hiện rằng làm nhiễu nhẹ một mẫu dữ liệu có thể đánh lừa model phân loại sai nó. Ví dụ, thêm nhiễu trắng vào ảnh một con tàu có thể khiến model phân loại nhầm thành ô tô. Bài báo “One Pixel Attack for Fooling Deep Neural Networks” ([Su et al., 2017](https://arxiv.org/abs/1710.08864)) cho thấy 67,97% ảnh tự nhiên trong tập test Kaggle CIFAR-10 và 16,04% ảnh test của ImageNet có thể bị phân loại sai chỉ bằng cách đổi một pixel. Điều này gây rủi ro nghiêm trọng nếu bị khai thác. Kẻ tấn công có thể lừa AI model nhận nhầm mình là nhân viên được ủy quyền hoặc khiến xe tự lái nhầm dải phân cách thành làn đường, dẫn đến tai nạn.

Bạn có thể train model trên dữ liệu đã perturbation. Perturbation vừa có thể cải thiện hiệu năng model vừa làm nó vững hơn trước các cuộc tấn công; xem [Goodfellow et al., 2013](https://arxiv.org/abs/1302.4389) và [Moosavi-Dezfooli et al., 2015](https://arxiv.org/abs/1511.04599)). Năm 2019, Hendrycks và Dietterich tạo ra [ImageNet-C và ImageNet-P](https://arxiv.org/abs/1903.12261) bằng cách áp 15 kiểu làm hỏng hình ảnh thường gặp, như đổi độ sáng, thêm tuyết, đổi độ tương phản và thêm nhiễu vào ảnh ImageNet.

Perturbation cũng dùng được cho văn bản. Ví dụ, để train BERT, các tác giả thay 1,5% token bằng từ ngẫu nhiên ([Devlin et al., 2018](https://arxiv.org/abs/1810.04805)). Họ nhận thấy perturbation này mang lại mức tăng hiệu năng nhỏ.

Dữ liệu thị giác có thể augment bằng các thuật toán tinh vi hơn. [Snap (2022)](https://oreil.ly/1YFbA) có một case study rất hay về cách họ augment các asset để tạo ra những corner case chưa được đại diện và giảm bias ngầm trong dữ liệu. Với một nhân vật cho trước, họ tổng hợp các nhân vật tương tự nhưng khác màu da, vóc dáng, kiểu tóc, quần áo, thậm chí biểu cảm khuôn mặt. Các asset augment này sau đó được dùng để train AI model.

#### Mô phỏng (Simulation)

Thay vì chạy thí nghiệm để thu thập dữ liệu ngoài đời thực, nơi có thể tốn kém và nguy hiểm, bạn có thể mô phỏng các thí nghiệm này trong môi trường ảo. Ví dụ, để test xe tự lái phản ứng thế nào khi gặp một con ngựa trên đường cao tốc, thả một con ngựa thật lên cao tốc sẽ nguy hiểm. Thay vào đó, bạn mô phỏng tình huống này trong môi trường ảo. Ví dụ về các engine mô phỏng xe tự lái gồm CARLA ([Dosovitskiy et al., 2017](https://arxiv.org/abs/1711.03938)), [SimulationCity của Waymo](https://oreil.ly/xbyXd) và [mô phỏng San Francisco của Tesla](https://oreil.ly/YnbiK).

Tương tự, mô phỏng training data cho robotics trong môi trường ảo rất phổ biến. Giả sử bạn muốn train robot rót cà phê, nhưng không biết chính xác mỗi khớp nên chuyển động thế nào để thao tác thành công. Bạn có thể mô phỏng nhiều kịch bản với các chuyển động khớp khác nhau và chỉ dùng những kịch bản rót cà phê thành công để train robot.

Mô phỏng cho phép bạn chạy nhiều thí nghiệm với chi phí tối thiểu đồng thời tránh tai nạn và hư hỏng vật lý. Robot hoạt động được trong mô phỏng chưa chắc hoạt động được ngoài đời, nhưng nếu nó thất bại trong mô phỏng thì nhiều khả năng cũng sẽ thất bại ngoài đời. Tuy nhiên, dù mô phỏng tinh vi đến đâu, chúng vẫn là sự đơn giản hóa thế giới thực. Sim2Real là một phân ngành tập trung vào việc điều chỉnh các thuật toán đã được train trong mô phỏng cho thế giới thực.

Mô phỏng thường được dùng để sinh dữ liệu dạy model dùng công cụ. Như đã nói, hành động do người sinh không phải lúc nào cũng hiệu quả nhất với AI agent. Mô phỏng có thể giúp phát hiện những hành động mà con người bỏ qua. Với một truy vấn, bạn có thể mô phỏng các chuỗi hành động khác nhau, thực thi các chuỗi đó và kiểm chứng kết quả. Chuỗi hành động hiệu quả nhất sau đó được dùng làm response được annotate cho truy vấn.

Mô phỏng đặc biệt giá trị để sinh dữ liệu cho các sự kiện hiếm. Ví dụ, trong tài chính, nhà nghiên cứu có thể mô phỏng các kịch bản như một công ty IPO thành công hay một vụ phá sản lớn để hiểu tác động lên thị trường. Nhà sản xuất có thể mô phỏng lỗi trong vật liệu hay lắp ráp để sinh dữ liệu train model anomaly detection và kiểm soát chất lượng. Tương tự, bằng cách mô phỏng các hệ thống của Trái Đất, các nhà khoa học khí hậu có thể tạo ra biến thể về thay đổi nhiệt độ, kiểu mưa và các kịch bản thời tiết cực đoan. Dữ liệu tổng hợp này sau đó được đưa vào AI model, giúp chúng học từ một dải rộng hơn các tương lai khả dĩ.

Cả kỹ thuật rule-based lẫn mô phỏng đều hữu ích cho nhiều trường hợp, nhưng phải đến khi AI đủ khả năng sinh dữ liệu chân thực và chất lượng cao thì data synthesis mới thực sự cất cánh. Hãy xem các phương pháp đó tiếp theo.

### Data Synthesis bằng AI

Cũng như con người có vô số cách sinh dữ liệu, AI cũng có thể làm điều đó theo nhiều cách. Các kỹ thuật bàn ở đây không đầy đủ, nhưng sẽ cho bạn cái nhìn tổng quan tốt.

*Các AI model mạnh mở ra nhiều khả năng mới cho mô phỏng*. AI có thể mô phỏng kết quả của các chương trình bất kỳ. Ví dụ, “StableToolBench” ([Guo et al., 2024](https://arxiv.org/abs/2403.07714)) trình bày cách dùng AI mô phỏng API mà không cần gọi chúng. Hình dung bạn muốn train model tương tác với một bộ API. Thay vì gọi API thật, có thể tốn kém hoặc chậm, bạn có thể dùng AI model mô phỏng kết quả mong đợi của các lời gọi đó.

AI có thể mô phỏng con người. Ví dụ, hình dung bạn muốn train một bot chơi cờ vua. Một ván do người chơi có thể quá lâu. Các trận với người chơi AI sẽ nhanh hơn nhiều. Để train bot Dota 2, OpenAI dùng một simulator cho phép bot chơi khoảng 180 năm ván game mỗi ngày. Bot học bằng cách tự đấu với chính nó, cách gọi là *self-play*, giúp nó phát triển và tinh chỉnh chiến lược theo thời gian ([OpenAI, 2019](https://oreil.ly/rX6oc)). Tương tự, DeepMind dùng self-play để thu thập dữ liệu từ hàng triệu ván cờ vây để train AlphaGo ([Silver et al., 2016](https://oreil.ly/prIw9)).

Self-play hữu ích không chỉ cho game bot mà còn cho các agent đa dụng. Bạn có thể cho các AI đàm phán với nhau bằng các chiến lược khác nhau để xem cái nào hiệu quả hơn. Bạn có thể cho một phiên bản model đóng vai khách hàng gặp sự cố và một phiên bản khác đóng vai nhân viên customer support.

*Có thể dùng khả năng paraphrase và dịch của AI để augment các dataset hiện có.* Ví dụ, với truy vấn “How to reset my password?”, AI có thể paraphrase thành ba truy vấn mới:

1. “I forgot my password.”
2. “How can I change my password?”
3. “Steps to reset passwords.”

[Yu et al. (2023)](https://arxiv.org/abs/2309.12284) viết lại 15.000 ví dụ trong MATH và GSM-8K theo các cách khác nhau để tạo MetaMath, một dataset mới gần 400.000 ví dụ. Họ cho thấy các model của mình, train trên dataset mới này, vượt các model lớn hơn trên các benchmark toán liên quan.

Người ta thường dùng AI dịch dữ liệu ở các ngôn ngữ nhiều tài nguyên (có nhiều hơn trên mạng) sang các ngôn ngữ ít tài nguyên để giúp train model ở các ngôn ngữ ít tài nguyên. Điều này hữu ích để train một model nhỏ chuyên về một ngôn ngữ ít tài nguyên như Quechua hay tiếng Lào.

Bạn có thể kiểm chứng chất lượng bản dịch bằng *back-translation* (dịch ngược). Giả sử câu tiếng Anh gốc là *X* và câu tiếng Lào được dịch là *Y*. Bạn có thể dùng model khác dịch bản dịch ngược về ngôn ngữ gốc, *X*ʹ, rồi so *X*ʹ với câu gốc X. Nếu chúng khác xa nhau thì bản dịch *Y* có lẽ tệ.

AI có thể dịch không chỉ ngôn ngữ tự nhiên mà cả ngôn ngữ lập trình. Bạn có thể dùng AI dịch code viết bằng ngôn ngữ này sang ngôn ngữ khác. [Các tác giả Llama 3](https://arxiv.org/abs/2407.21783) đã dùng code translation cho SFT dataset của họ để mở rộng sang nhiều ngôn ngữ lập trình hơn. Thực tế, việc train Llama 3 phụ thuộc nhiều vào dữ liệu tổng hợp, và các tác giả dùng nhiều kỹ thuật sáng tạo để sinh dữ liệu hữu ích.

Ví dụ, họ dùng back-translation để sinh lời giải thích code và tài liệu. Bắt đầu từ các đoạn code, họ dùng AI sinh lời giải thích và tài liệu. Sau đó họ lại dùng AI sinh đoạn code từ lời giải thích và tài liệu đó. Chỉ khi code được sinh ra được coi là trung thành với bản gốc thì lời giải thích và tài liệu mới được dùng để finetune model.

AI có thể sinh dữ liệu cho cả pre-training lẫn post-training, dù dữ liệu tổng hợp được chủ ý đưa vào post-training thường xuyên hơn nhiều so với pre-training. Một lời giải thích khả dĩ là mục tiêu của pre-training là tăng kiến thức của model, và tuy AI có thể tổng hợp kiến thức hiện có theo các định dạng khác nhau, tổng hợp kiến thức mới thì khó hơn.

Tuy nhiên, khi internet tràn ngập nội dung do AI sinh, các model dựa vào dữ liệu internet nhiều khả năng đã được pre-train trên dữ liệu tổng hợp. Cũng có các dataset tổng hợp như [Cosmopedia](https://oreil.ly/0ymnI) (Allal et al., 2024), một bộ 25 tỷ token gồm sách giáo khoa, bài blog, truyện, bài đăng và bài WikiHow tổng hợp do [Mixtral-8x7B-Instruct-v0.1](https://oreil.ly/FyHwn) (Jiang et al., 2024) sinh ra.

Data synthesis cho post-training cũng phổ biến hơn vì dữ liệu post-training, gồm cả instruction data lẫn preference data, nhìn chung đòi hỏi nhiều công sức sản xuất nhất. Dùng AI để chọn phản hồi tốt hơn trong số vài phản hồi thì đơn giản hơn, phần lớn đã được trình bày ở Chương 3. Thách thức chính là tính đến các bias của model, như first-position bias, tức model có xu hướng thích lựa chọn đầu tiên. Để tránh điều này, các nhà nghiên cứu NVIDIA hỏi AI judge hai lần, một lần đảo thứ tự phản hồi. Họ chỉ chọn một bộ ba (prompt, winning, losing) hợp lệ khi AI judge chọn cùng một bên thắng ở cả hai lần ([NVIDIA, 2024](https://oreil.ly/f8LPj)).

Phần tiếp theo tập trung vào cách dùng AI để tổng hợp instruction data cho supervised finetuning.

#### Tổng hợp instruction data

Trong instruction finetuning, mỗi ví dụ gồm một instruction và một response. Có thể dùng AI để tổng hợp instruction, response hoặc cả hai. Ví dụ, bạn có thể dùng AI sinh instruction và người viết response. Bạn cũng có thể dùng người viết instruction và AI sinh response:

- Khi sinh instruction, để bảo đảm sinh đủ instruction phủ trường hợp sử dụng của bạn, bạn có thể bắt đầu với danh sách chủ đề, từ khóa và/hoặc loại instruction muốn có trong dataset. Sau đó, với mỗi mục trong danh sách, sinh một số instruction nhất định. Bạn cũng có thể bắt đầu với một bộ template và sinh một số ví dụ nhất định cho mỗi template. Lưu ý rằng cả danh sách chủ đề lẫn template đều có thể do AI sinh.
- Khi sinh response, bạn có thể sinh một hoặc nhiều response cho mỗi instruction.

Chẳng hạn, để tạo UltraChat ([Ding et al., 2023](https://arxiv.org/abs/2305.14233)), một dataset hội thoại multi-turn, các tác giả trước tiên yêu cầu ChatGPT sinh 30 chủ đề về các khía cạnh khác nhau của đời sống, như công nghệ, ẩm thực, thời trang, thiên nhiên, giáo dục, tài chính, du lịch, v.v. Với mỗi chủ đề, họ yêu cầu ChatGPT sinh 30 đến 50 chủ đề con. Sau đó các tác giả dùng cùng model đó để sinh instruction và response tương ứng cho các chủ đề con này.

Tương tự, để train Alpaca ([Taori et al., 2023](https://oreil.ly/u9ghd)), các nhà nghiên cứu Stanford bắt đầu với 175 ví dụ (instruction, response) từ seed dataset Self-Instruct ([Wang et al., 2022](https://arxiv.org/abs/2212.10560)). Các ví dụ này ban đầu được viết để phủ một dải trường hợp sử dụng đa dạng và thú vị. Sau đó các tác giả Alpaca dùng một model GPT-3, *text-davinci-003*, sinh 52.000 cặp (instruction, response) mô phỏng các seed example này, như trong Hình 8-5.

![Hình 8-5. Một seed task và một task được sinh dùng để train Alpaca.](images/08-dataset-engineering/fig-05.png)

*Hình 8-5. Một seed task và một task được sinh dùng để train Alpaca.*

Cũng có nhiều cách sáng tạo để tổng hợp instruction data với những đặc tính nhất định. Ví dụ, cũng như con người viết nội dung dài khó hơn nội dung ngắn, AI sinh response dài chất lượng cao khó hơn sinh instruction ngắn. Response càng dài thì AI càng dễ hallucinate. Sẽ thế nào nếu ta dùng response do người viết với instruction do AI sinh? Một số nhà nghiên cứu, như [Köksal et al. (2023)](https://arxiv.org/abs/2304.08460), [Li et al. (2023)](https://arxiv.org/abs/2308.06259) và [Chen et al. (2023)](https://arxiv.org/abs/2309.05447), đi theo cách *reverse instruction* (instruction ngược): lấy nội dung dài, chất lượng cao có sẵn như truyện, sách và bài Wikipedia rồi dùng AI sinh các prompt sẽ gợi ra nội dung đó. Cách này cho instruction data chất lượng cao hơn, tránh được hallucination do AI sinh trong response.

Có thể dùng reverse instruction để phát triển các model ngày càng mạnh mà không cần thêm dữ liệu annotate thủ công.[11] Li et al. (2023) cho thấy cách làm:

1. Bắt đầu với một số ít seed example để train một model yếu.
2. Dùng model yếu này sinh instruction cho nội dung chất lượng cao có sẵn để tạo instruction data chất lượng cao.
3. Finetune model yếu bằng instruction data chất lượng cao mới này.
4. Lặp lại cho đến khi đạt hiệu năng mong muốn.

Một cách sáng tạo là dùng dữ liệu tổng hợp để finetune model hiểu context dài hơn. Ví dụ, nếu model hiện tại xử lý tối đa 8K token nhưng bạn muốn nó xử lý 128K token, quy trình finetuning long context có thể như sau:

- Chia tài liệu dài thành các chunk ngắn hơn (ví dụ dưới 8K token).
- Với mỗi chunk ngắn, sinh vài cặp (câu hỏi, câu trả lời).
- Với mỗi cặp (câu hỏi, câu trả lời), dùng tài liệu dài gốc, có thể vượt 8K token nhưng ngắn hơn độ dài mục tiêu, làm context. Cách này train model dùng context mở rộng để trả lời câu hỏi.

Mức độ chi tiết trong bài báo Llama 3 ([Dubey et al., 2024](https://arxiv.org/abs/2407.21783)) biến nó thành case study xuất sắc về tổng hợp instruction data. Tôi đã nhắc đến hai cách Llama 3 tổng hợp dữ liệu: code translation và code back-translation. Cả hai phương pháp đều sinh thêm dữ liệu từ các đoạn code có sẵn. Tuy nhiên, các tác giả còn dùng AI tổng hợp instruction data lập trình từ đầu, theo workflow sau:

1. Dùng AI sinh một tập lớn mô tả bài toán lập trình trải trên nhiều chủ đề đa dạng.
2. Với một mô tả bài toán và một ngôn ngữ lập trình, sinh lời giải. Dubey et al. nhận thấy đưa vào các quy tắc chung về lập trình tốt và suy luận CoT giúp cải thiện chất lượng response.

Để bảo đảm chất lượng dữ liệu sinh ra, họ dùng một pipeline phân tích tính đúng và sửa lỗi nghiêm ngặt:

1. Chạy code sinh ra qua parser và linter để bắt lỗi cú pháp như thiếu import và biến chưa khởi tạo.
2. Dùng unit test để bắt lỗi thực thi lúc chạy. Thú vị là họ dùng AI sinh các unit test này.
3. Khi lời giải thất bại ở bất kỳ bước nào, prompt model sửa lại code. Prompt gồm mô tả bài toán gốc, lời giải lỗi và phản hồi từ parser, linter, unit test. Chỉ những ví dụ vượt qua mọi kiểm tra mới được đưa vào dataset supervised finetuning cuối cùng.[12]

Kết hợp cả ba phương pháp (code translation, code back-translation và code generation), workflow data synthesis của Llama 3 rất ấn tượng. Tóm lại, ba phương pháp này phối hợp như sau:

1. Dùng AI sinh mô tả bài toán.
2. Dùng AI sinh lời giải cho mỗi bài bằng các ngôn ngữ lập trình khác nhau.
3. Dùng AI sinh unit test để test code sinh ra.
4. Prompt AI sửa lỗi trong code tổng hợp.
5. Dùng AI dịch code sinh ra sang các ngôn ngữ lập trình khác. Lọc bỏ code dịch không qua test.
6. Dùng AI sinh hội thoại về code, gồm giải thích code và thêm tài liệu. Lọc bỏ lời giải thích và tài liệu không qua được kiểm chứng back-translation.

Với pipeline này, Dubey et al. đã sinh được hơn 2,7 triệu ví dụ tổng hợp liên quan đến lập trình cho supervised finetuning của Llama 3.1.

#### Kiểm chứng dữ liệu

Do chất lượng dữ liệu quan trọng với hiệu năng model, việc có cách kiểm chứng chất lượng dữ liệu là cốt yếu. Chất lượng dữ liệu do AI sinh có thể đo như cách bạn đánh giá các đầu ra AI khác: bằng functional correctness và AI judge.

Dù phần này tập trung vào dữ liệu tổng hợp, hầu hết kỹ thuật đều dùng được để đánh giá chất lượng training data nói chung.

Nhớ lại khái niệm evaluation-driven development ở Chương 4, theo đó các công ty có nhiều khả năng tạo ra những ứng dụng họ đánh giá được. Tương tự, người ta có xu hướng tổng hợp dữ liệu họ kiểm chứng được. Lập trình là một trong những trường hợp sử dụng foundation model phổ biến nhất vì nó có thể được đánh giá về chức năng, và cũng vì lý do đó, các ví dụ liên quan đến lập trình nằm trong số dữ liệu được tổng hợp nhiều nhất. Phần lớn dữ liệu tổng hợp dùng train Llama 3 liên quan đến lập trình. Cả ba phương pháp các tác giả dùng để tổng hợp đều cho ra dữ liệu có thể kiểm chứng bằng lập trình, chẳng hạn qua thực thi code và back-translation.

Với dữ liệu tổng hợp không kiểm chứng được bằng functional correctness, người ta thường dùng AI verifier. AI verifier có thể là AI judge đa dụng hoặc scorer chuyên biệt. Có nhiều cách đặt bài toán kiểm chứng. Ở dạng đơn giản nhất, AI verifier có thể chấm mỗi ví dụ được sinh từ 1 đến 5 hoặc phân loại mỗi ví dụ là tốt hay xấu. Bạn cũng có thể mô tả cho foundation model các yêu cầu chất lượng và chỉ dẫn model xác định xem một ví dụ dữ liệu có đáp ứng các yêu cầu đó không.

Nếu quan tâm đến factual consistency của dữ liệu, bạn có thể dùng các kỹ thuật phát hiện factual inconsistency đã bàn ở Chương 4 để lọc bỏ các ví dụ có khả năng chứa hallucination.

Tùy trường hợp sử dụng và dữ liệu sinh ra, bạn cũng có thể sáng tạo. Chẳng hạn, nếu muốn dữ liệu tổng hợp bắt chước dữ liệu thật, chất lượng của nó có thể đo bằng việc phân biệt hai loại khó đến đâu. Bạn có thể train một AI content detector để nhận diện dữ liệu do AI sinh: nếu dễ phân biệt dữ liệu thật và tổng hợp thì dữ liệu tổng hợp chưa tốt. Hoặc nếu muốn dữ liệu tổng hợp giống công trình học thuật chất lượng cao, bạn có thể train một classifier dự đoán một bài báo được sinh có được chấp nhận ở hội nghị uy tín như NeurIPS (Conference and Workshop on Neural Information Processing Systems) không và loại mọi bài được dự đoán là bị từ chối rõ ràng.

Bạn có thể dùng một model phát hiện chủ đề của mỗi ví dụ được sinh rồi loại các ví dụ có chủ đề không liên quan đến task. Nếu kỳ vọng mọi dữ liệu theo một pattern tương tự, bạn cũng có thể dùng anomaly detection để tìm outlier: các ví dụ outlier có thể chất lượng thấp.

Cũng như dữ liệu thật, dữ liệu tổng hợp cũng có thể được lọc bằng heuristic. Nhìn chung, bạn có thể muốn loại các ví dụ rỗng hoặc quá ngắn với ứng dụng. Nếu một ví dụ quá dài, có thể bạn muốn cắt bớt hoặc bỏ nó. Bạn có thể lọc dữ liệu theo từ khóa, theo người dùng/tác giả, theo ngày tạo, theo metadata hoặc theo nguồn. Ví dụ, các tác giả Self-Instruct ([Wang et al., 2022](https://arxiv.org/abs/2212.10560)) lọc bỏ ví dụ được sinh bằng các heuristic sau:

- Ví dụ lặp lại
- Instruction quá dài hoặc quá ngắn
- Ví dụ cùng instruction nhưng khác response
- Ví dụ mà output lặp lại input

Dù có nhiều kỹ thuật đánh giá dữ liệu tổng hợp, evaluation vẫn khó. Như với các ứng dụng AI khác, phép thử chất lượng tối hậu cho dữ liệu do AI sinh là hiệu năng ngoài thực tế của nó, tức nó có cải thiện được hiệu năng model không, và dữ liệu tổng hợp đã vượt qua phép thử này với nhiều model.

#### Hạn chế của dữ liệu do AI sinh

Với tính hữu dụng ngày càng tăng của dữ liệu tổng hợp, thật hào hứng khi hình dung khả năng không bao giờ phải bận tâm đến dữ liệu do người annotate nữa. Tuy nhiên, dù vai trò của dữ liệu tổng hợp chắc chắn sẽ tiếp tục quan trọng hơn theo thời gian, dữ liệu do AI sinh có thể không bao giờ thay thế hoàn toàn dữ liệu do người sinh. Có nhiều lý do, nhưng bốn lý do chính là khác biệt về chất lượng, hạn chế của việc bắt chước, nguy cơ model collapse và việc AI sinh dữ liệu làm mờ lineage của dữ liệu.

**Kiểm soát chất lượng**

Dữ liệu do AI sinh có thể chất lượng thấp, và như người ta không bao giờ chán nói, “rác vào, rác ra.” Như đã đề cập, người ta sẽ ngần ngại dùng dữ liệu tổng hợp nếu không kiểm chứng được chất lượng của nó. Khả năng phát triển các phương pháp và metric đáng tin cậy để đánh giá dữ liệu sẽ là thiết yếu để làm cho dữ liệu tổng hợp hữu ích hơn.

**Bắt chước hời hợt**

Như cảnh báo của “The False Promise of Imitating Proprietary LLMs” ([Gudibande et al., 2023](https://arxiv.org/abs/2305.15717)), hiệu năng cảm nhận được nhờ bắt chước có thể chỉ hời hợt. Nghiên cứu này cho thấy các model bắt chước giỏi mô phỏng phong cách của teacher model nhưng có thể gặp khó về độ chính xác sự thật và khái quát hóa sang các task ngoài training data.

Tệ hơn, việc bắt chước có thể buộc student model hallucinate. Hình dung teacher model trả lời được các câu hỏi toán phức tạp, nên response của nó cho những câu hỏi đó là lời giải. Train student model trên các lời giải này thực chất là dạy nó tạo ra câu trả lời trông giống lời giải, ngay cả khi student model không giải được các câu hỏi đó.[13] Gudibande et al. (2023) gợi ý rằng để cải thiện khả năng suy luận, ta cần tập trung nâng chất lượng base model.

**Nguy cơ model collapse**

Cũng chưa rõ model có thể train trên bao nhiêu dữ liệu do AI sinh. Một số nghiên cứu cho thấy việc dùng *đệ quy* dữ liệu do AI sinh để training gây ra các khiếm khuyết không đảo ngược được trong model thu được, làm hiệu năng suy giảm theo thời gian. Trong “The Curse of Recursion: Training on Generated Data Makes Models Forget”, [Shumailov et al. (2023)](https://arxiv.org/abs/2305.17493) đặt tên hiện tượng này là *model collapse* (model sụp đổ) và chứng minh nó xảy ra ở các model gồm Variational Autoencoder, Gaussian mixture model và LLM. Model collapse có thể xảy ra trong cả pre-training lẫn post-training.[14]

Một lời giải thích khả dĩ là AI model có xu hướng sinh các sự kiện xác suất cao (ví dụ không bị ung thư) nhiều hơn và các sự kiện xác suất thấp (ví dụ bị ung thư) ít hơn. Qua nhiều vòng lặp, các sự kiện xác suất cao bị đại diện quá mức, còn các sự kiện xác suất thấp bị đại diện thiếu trong dữ liệu sinh ra. Điều này khiến model theo thời gian xuất ra nhiều sự kiện phổ biến hơn trong khi quên các sự kiện hiếm.

Trong “Is Model Collapse Inevitable?” [Gerstgrasser et al. (2024)](https://arxiv.org/abs/2404.01413) lập luận rằng dù model collapse là không tránh khỏi nếu toàn bộ training dataset là tổng hợp, có thể tránh được bằng cách trộn dữ liệu tổng hợp với dữ liệu thật. [Bertrand et al. (2023)](https://arxiv.org/abs/2310.00429) và [Dohmatob et al. (2024)](https://arxiv.org/abs/2402.07043) cho kết quả tương tự. Tuy nhiên, không bài nào đưa ra khuyến nghị dứt khoát về tỉ lệ dữ liệu tổng hợp so với dữ liệu thật.

Một số người đã cải thiện được hiệu năng model bằng lượng lớn dữ liệu tổng hợp. Ví dụ, “Common 7B Language Models Already Possess Strong Math Capabilities” ([Li et al., 2024](https://arxiv.org/abs/2403.04706)) chứng minh dữ liệu tổng hợp gần như hiệu quả bằng dữ liệu thật khi finetune model Llama 2-7B trên bài toán. Trong thí nghiệm của họ, dữ liệu tổng hợp không cho thấy bão hòa rõ rệt khi tăng quy mô đến khoảng một triệu mẫu. Tương tự, [Nemotron-4 340B-Instruct](https://oreil.ly/IUA3j) (NVIDIA, 2024) dùng 98% dữ liệu tổng hợp trong giai đoạn instruction finetuning và preference finetuning. Tuy nhiên, các thí nghiệm này chỉ thực hiện cho một vòng lặp model.

Dữ liệu do AI sinh cũng có thể làm bias kéo dài. “Data Feedback Loops: Model-driven Amplification of Dataset Biases” ([Taori and Hashimoto, 2023](https://oreil.ly/OZxiz)) chứng minh khi model được train trên dataset gồm đầu ra của model trước đó, mọi bias sẵn có trong model có thể bị khuếch đại. Các tác giả nhận thấy đầu ra của model càng trung thành với đặc tính của phân phối training gốc thì feedback loop càng ổn định, nhờ đó giảm thiểu nguy cơ khuếch đại bias.

**Lineage dữ liệu mờ mịt**

Hạn chế này của dữ liệu do AI sinh tinh vi hơn. Việc AI sinh dữ liệu làm mờ data lineage (nguồn gốc dữ liệu). AI model chịu ảnh hưởng của training data và đôi khi có thể lặp lại nguyên văn mà người dùng không biết. Điều này tạo ra rủi ro. Giả sử bạn dùng model X sinh dữ liệu để train model của mình. Nếu model X được train trên dữ liệu vi phạm bản quyền, model của bạn cũng có thể vi phạm bản quyền.

Hoặc hình dung sau đó bạn dùng benchmark B để đánh giá model của mình và nó cho hiệu năng mạnh. Tuy nhiên, nếu model X cũng được train trên benchmark B thì kết quả của bạn trên B đã bị contaminated. Không có data lineage rõ ràng, khó đánh giá khả năng thương mại của model hay tin vào hiệu năng của nó.

Chúng ta đã bàn cách dùng AI sinh dữ liệu và cách đánh giá dữ liệu sinh ra, cũng như các hạn chế của nó. Ở phần sau, hãy chuyển sang một trường hợp sử dụng đặc biệt của data synthesis, nơi dữ liệu do AI sinh không chỉ bổ sung mà là bắt buộc: model distillation.

### Model Distillation

*Model distillation* (còn gọi là *knowledge distillation*, chưng cất kiến thức) là phương pháp trong đó một model nhỏ (student) được train để bắt chước một model lớn hơn (teacher) ([Hinton et al., 2015](https://arxiv.org/abs/1503.02531)). Kiến thức của model lớn được chưng cất vào model nhỏ, vì thế có tên distillation.

Theo truyền thống, mục tiêu của model distillation là tạo ra model nhỏ hơn để deployment. Deploy một model lớn có thể tốn nhiều tài nguyên. Distillation có thể tạo ra một student model nhỏ hơn, nhanh hơn mà vẫn giữ hiệu năng tương đương teacher. Ví dụ, DistilBERT, một model distill từ BERT, giảm kích thước model BERT 40% trong khi giữ 97% khả năng hiểu ngôn ngữ và nhanh hơn 60% ([Sanh et al., 2019](https://arxiv.org/abs/1910.01108)).

Student model có thể được train từ đầu như DistilBERT hoặc finetune từ một pre-trained model như [Alpaca](https://github.com/tatsu-lab/stanford_alpaca). Năm 2023, Taori et al. finetune Llama-7B, phiên bản Llama 7 tỷ parameter, trên các ví dụ do *text-davinci-003*, một model 175 tỷ parameter, sinh ra. Model thu được, Alpaca, hành xử tương tự *text-davinci-003*, trong khi kích thước chỉ bằng 4% teacher model.

> **Lưu ý**
>
> Không phải model nào cũng distill được. Nhiều license của model cấm dùng đầu ra của chúng để train model khác, đặc biệt để train model cạnh tranh.

Instruction data tổng hợp thường được dùng cùng các kỹ thuật dựa trên adapter, như LoRA. Ví dụ, [BuzzFeed](https://oreil.ly/U7gfm) finetune một model Flan-T5 bằng LoRA và các ví dụ do *text-davinci-003* của OpenAI sinh. Model thu được giảm chi phí inference của họ 80%, dù chưa rõ model hoạt động tốt đến đâu (2023).

Lưu ý rằng không phải mọi việc training bằng dữ liệu tổng hợp đều là model distillation. Model distillation hàm ý hiệu năng của teacher model là chuẩn vàng của student. Tuy nhiên, có thể dùng dữ liệu tổng hợp để train một student model lớn hơn và mạnh hơn teacher.

Model bootstrapping bằng reverse instruction ([Li et al., 2023](https://arxiv.org/abs/2308.06259)), đã bàn ở phần trước, là một ví dụ. Một ví dụ khác là Nemotron-4 của NVIDIA. Một nhóm nhà nghiên cứu NVIDIA trước tiên pre-train một base model 340B parameter. Base model này sau đó được finetune bằng instruction data và preference data do [Mixtral-8x7B-Instruct-v0.1](https://oreil.ly/-Vd_q) (Jiang et al., 2024), một model mixture-of-experts 56 tỷ parameter, sinh ra.[15] Student model thu được, Nemotron-4-340B-Instruct, vượt teacher model trên nhiều task ([NVIDIA, 2024](https://oreil.ly/iGToR)).

Bài báo Llama 3 lưu ý rằng tuy training trên dữ liệu do model giỏi hơn sinh ra có thể cải thiện đáng kể hiệu năng model, training một cách bừa bãi trên dữ liệu tự sinh không cải thiện hiệu năng và thậm chí có thể làm suy giảm. Tuy nhiên, bằng cách đưa vào các cơ chế kiểm chứng chất lượng dữ liệu tổng hợp và chỉ dùng dữ liệu tổng hợp đã kiểm chứng, họ có thể liên tục cải thiện model bằng dữ liệu nó sinh ra.

## Xử lý dữ liệu

Dữ liệu cần được xử lý theo yêu cầu của từng trường hợp sử dụng. Phần này bàn về một số bước xử lý dữ liệu để tham khảo.

Tôi thấy hữu ích khi đọc các bài báo về model có công bố chi tiết dataset, vì chúng thường chứa những mẹo hay về cách các nhà nghiên cứu curation, sinh và xử lý dữ liệu.

> **Mẹo**
>
> Với lượng dữ liệu lớn, mỗi bước xử lý này có thể mất hàng giờ, nếu không nói là hàng ngày. Các mẹo giúp tối ưu hiệu quả trong quá trình gồm:
>
> - Bạn có thể thực hiện các bước xử lý dữ liệu theo bất kỳ thứ tự nào giúp tiết kiệm thời gian và compute. Ví dụ, nếu làm sạch mỗi ví dụ tốn thời gian hơn deduplicate dữ liệu, bạn có thể muốn loại ví dụ trùng trước rồi mới làm sạch. Nhưng nếu deduplication tốn hơn lọc dữ liệu chất lượng thấp, hãy lọc dữ liệu chất lượng thấp trước.
> - Luôn chạy thử để xác nhận script xử lý hoạt động như mong đợi trước khi áp dụng cho toàn bộ dữ liệu.
> - Tránh sửa dữ liệu tại chỗ. Cân nhắc giữ bản sao dữ liệu gốc vì hai lý do:
>   - Bạn hoặc đội khác có thể cần xử lý dữ liệu theo cách khác cho ứng dụng khác.
>   - Bug trong script có thể làm hỏng dữ liệu của bạn.

### Kiểm tra dữ liệu

Giả sử sau khi lùng sục dữ liệu công khai và nội bộ, bạn đã gom được một dataset thô. Việc đầu tiên là kiểm tra dữ liệu để cảm nhận chất lượng. Lấy thông tin và thống kê của dữ liệu. Dữ liệu đến từ đâu? Nó đã được xử lý thế nào? Nó còn được dùng vào việc gì khác?

Vẽ phân phối token (để xem token nào phổ biến), độ dài input, độ dài response, v.v. Dữ liệu có dùng token đặc biệt nào không? Bạn có lấy được phân phối chủ đề và ngôn ngữ trong dữ liệu không? Các chủ đề và ngôn ngữ này liên quan đến task của bạn đến đâu?

Bạn có thể sáng tạo trong việc chọn thống kê để hiểu dữ liệu. Ví dụ, [một nhóm nhà nghiên cứu Microsoft (2023)](https://arxiv.org/abs/2304.03277) dùng phân phối các cặp (động từ, danh từ tân ngữ trực tiếp) và độ dài response để so sánh khác biệt giữa đầu ra của GPT-3 và GPT-4 cho cùng một bộ instruction, như trong Hình 8-6 và Hình 8-7. Loại phân tích này hữu ích không chỉ để đánh giá dữ liệu mà cả để đánh giá model.

![Hình 8-6. Phân phối cặp động từ và danh từ tân ngữ trong dữ liệu.](images/08-dataset-engineering/fig-06.png)

*Hình 8-6. Một thống kê bạn có thể dùng là phân phối (động từ, danh từ tân ngữ trực tiếp) trong dữ liệu. Hình từ “Instruction Tuning with GPT-4” (Peng et al., 2023).*

![Hình 8-7. Phân phối độ dài response của GPT-4 và GPT-3.](images/08-dataset-engineering/fig-07.png)

*Hình 8-7. Phân phối độ dài response của GPT-4 và GPT-3. Hình từ “Instruction Tuning with GPT-4” (Peng et al., 2023).*

GPT-4 có vẻ có dải kết hợp động từ–danh từ rộng và đa dạng hơn, và có xu hướng sinh response dài hơn.

Vẽ các phân phối này theo nguồn dữ liệu, thời gian, annotator, v.v. Bạn có nhận thấy pattern câu hỏi nào thường nhận response dài/ngắn hơn hay điểm cao/thấp hơn không? Có outlier nào không? Nguyên nhân của các outlier này có thể là gì? Làm gì với chúng?

Nếu điểm số đáng lẽ theo phân phối chuẩn, điểm của mọi annotator có theo phân phối chuẩn không? Bạn có thể nhận thấy một số annotator có xu hướng đưa response ngắn hơn nhiều hoặc thiên về điểm cao, và quyết định làm gì với annotation của họ là tùy bạn.

Nếu mỗi ví dụ có nhiều hơn một annotation, hãy tính mức bất đồng giữa các annotator. Kiểm tra các ví dụ có annotation mâu thuẫn và giải quyết mâu thuẫn.

Có nhiều công cụ khám phá dữ liệu bạn nên dùng, nhưng chúng không thay thế được việc kiểm tra dữ liệu bằng tay. Trong mọi dự án tôi từng làm, *chỉ cần nhìn chằm chằm vào dữ liệu 15 phút thường cho tôi vài nhận định có thể giúp tránh hàng giờ đau đầu*. [Greg Brockman, đồng sáng lập OpenAI](https://x.com/gdb/status/1622683988736479232), tweet: “Kiểm tra dữ liệu thủ công có lẽ có tỉ lệ giá trị trên uy tín cao nhất trong mọi hoạt động của machine learning.”

Hãy nhìn vào dữ liệu để xem các ví dụ có hợp lý không. Nếu là dữ liệu đã annotate, hãy chọn vài truy vấn và tự annotate để xem annotation của bạn có khớp với annotation đã cho không. Việc này cho bạn cảm nhận annotation đáng tin đến đâu. Fact-check các response. Các ví dụ duy nhất đến đâu? Có ví dụ nào cùng truy vấn nhưng khác response không? Có ví dụ nào cùng response nhưng khác truy vấn không?

### Deduplicate dữ liệu

Dữ liệu trùng lặp có thể làm lệch phân phối dữ liệu và đưa bias vào model. Hình dung một dataset trông như Bảng 8-3. Các mục trùng lặp có thể dẫn model đến kết luận sai rằng mọi món đồ màu đỏ đều phải đắt. Trùng lặp có thể gây test set contamination (nhiễm tập test). Khi chia dữ liệu trùng lặp thành tập train và test, một ví dụ có thể nằm trong tập train còn bản trùng của nó nằm trong tập test.

**Bảng 8-3. Một dataset đồ chơi có các ví dụ trùng ở các ô màu xám.**

|  | **Input (mô tả sản phẩm)** | **Output (giá)** |
|---|---|---|
| 1 | `{item: pencil, color: red}` | `$20` |
| 2 | `{item: compass, color: green}` | `$2` |
| 3 | `{item: pencil, color: red}` | `$20` |
| 4 | `{item: pencil, color: red}` | `$20` |
| 5 | `{item: pencil, color: green}` | `$1` |

Nhiều nghiên cứu đã cho thấy tác động tiêu cực của trùng lặp training data lên hiệu năng model; xem [Lee et al. (2021)](https://arxiv.org/abs/2107.06499) và [Tirumala et al. (2023)](https://arxiv.org/abs/2308.12284). Một nghiên cứu của Anthropic chứng minh rằng lặp lại 0,1% dữ liệu 100 lần có thể làm hiệu năng của model 800M parameter tụt xuống bằng model 400M parameter dù 90% training token còn lại vẫn duy nhất ([Hernandez et al., 2022](https://arxiv.org/abs/2205.10487)). Ngay cả khi trùng lặp không làm hại hiệu năng model, chúng vẫn có thể lãng phí thời gian và compute.

Tùy dữ liệu, có nhiều dạng trùng lặp, một số khó phát hiện hơn. Ví dụ, đây là vài loại trùng lặp trong một dataset gồm các tài liệu:

- Trùng nguyên tài liệu: cùng một tài liệu xuất hiện nhiều hơn một lần.
- Trùng trong tài liệu: ví dụ cùng một đoạn xuất hiện hai lần trong một tài liệu.
- Trùng giữa các tài liệu: ví dụ cùng một câu trích phổ biến xuất hiện trong nhiều tài liệu.

Cái gì được coi là trùng lặp cũng tùy định nghĩa của bạn. Ví dụ, bạn muốn xử lý trùng lặp ở cấp tài liệu, đoạn, câu hay token? Hai văn bản phải khớp chính xác mới coi là trùng, hay trùng 80% là đủ? Hai danh sách có cùng các mục nhưng khác thứ tự có coi là trùng không?

Task deduplication có thể tận dụng chính các kỹ thuật dùng để đo độ tương đồng (bàn ở Chương 3). Data deduplication cũng được dùng cho identity resolution, tức xác định xem hai danh tính (ví dụ hai hồ sơ mạng xã hội) có phải là một. Đây là một số cách cụ thể để deduplicate dữ liệu:

- **So sánh từng cặp**: Tính điểm tương đồng của mỗi ví dụ với mọi ví dụ khác trong dataset, dùng exact match, n-gram match, fuzzy match hoặc điểm semantic similarity, như đã bàn ở Chương 3. Tuy nhiên, cách này có thể tốn kém với dataset lớn.
- **Hashing**: Hash các ví dụ vào các bucket khác nhau và chỉ kiểm tra giữa các ví dụ rơi vào cùng bucket. Các phương pháp deduplication liên quan đến hash gồm [MinHash](https://en.wikipedia.org/wiki/MinHash) và [Bloom filter](https://en.wikipedia.org/wiki/Bloom_filter).
- **Giảm chiều (dimensionality reduction)**: Trước tiên dùng một kỹ thuật giảm chiều để giảm số chiều của dữ liệu rồi mới so sánh từng cặp. Nhiều kỹ thuật dùng cho vector search, như đã bàn ở Chương 6, có thể dùng cho việc này.

Tìm nhanh sẽ ra nhiều thư viện hỗ trợ deduplication. Một số là [dupeGuru](https://github.com/arsenetar/dupeguru), [Dedupe](https://github.com/dedupeio/dedupe), [datasketch](https://github.com/ekzhu/datasketch), [TextDistance](https://github.com/life4/textdistance), [TheFuzz](https://github.com/seatgeek/thefuzz) và [deduplicate-text-datasets](https://github.com/google-research/deduplicate-text-datasets).[16]

### Làm sạch và lọc dữ liệu

Dữ liệu cần được làm sạch để model của bạn hiệu năng tốt và an toàn.

Trước tiên, bạn có thể muốn loại bỏ các formatting token thừa. Vì nhiều dataset công khai được scrape từ internet, thẻ HTML thừa khá phổ biến. Trừ khi bạn muốn train model trên thẻ HMTL, hãy xóa chúng. [Databricks](https://oreil.ly/Gbu2T) nhận thấy việc loại các token Markdown và HTML thừa cải thiện accuracy của model 20% đồng thời giảm độ dài input token 60%.

Bạn cần làm sạch khỏi dữ liệu mọi thứ không tuân thủ chính sách của bạn, như PII, dữ liệu nhạy cảm, dữ liệu có bản quyền hoặc dữ liệu bị coi là độc hại. Các kỹ thuật bàn ở Chương 4 có thể giúp. Hãy xóa mọi trường bạn không được phép dùng, như mã bưu chính, tên và giới tính.

Bạn cũng có thể muốn loại dữ liệu chất lượng thấp, dùng các kỹ thuật bàn ở phần “Kiểm chứng dữ liệu” để phát hiện.

Kiểm tra dữ liệu thủ công đặc biệt quan trọng ở bước này. Nhìn chằm chằm vào dữ liệu có thể giúp bạn nhận ra những pattern có thể dùng làm heuristic để phát hiện dữ liệu chất lượng thấp. Heuristic phát hiện dữ liệu chất lượng thấp có thể không hiển nhiên. Ví dụ, [Kern et al. (2024)](https://arxiv.org/html/2311.14212v2) nhận thấy các annotation thực hiện ở nửa sau của một phiên annotate có chất lượng thấp hơn, có lẽ do annotator chán hoặc mệt.

Nếu có nhiều dữ liệu hơn mức bạn cần hoặc đủ khả năng dùng (ví dụ do ngân sách compute), bạn có thể lọc dữ liệu thêm. Ví dụ, bạn có thể dùng kỹ thuật *active learning* để chọn các ví dụ giúp ích nhất cho model học. Bạn cũng có thể dùng [importance sampling](https://oreil.ly/Tb4-W) để tìm các ví dụ quan trọng nhất với task. Hiệu quả của chúng tùy thuộc vào việc bạn có cách tốt để đánh giá tầm quan trọng của mỗi ví dụ training hay không. Các nhà nghiên cứu Meta, trong bài báo về data pruning ([Sorscher et al., 2022](https://arxiv.org/abs/2206.14486)), kết luận rằng việc tìm ra các metric data-pruning tốt có thể giảm đáng kể chi phí tài nguyên của deep learning hiện đại.

### Định dạng dữ liệu

Sau khi đã deduplicate và làm sạch dữ liệu, bạn cần đưa nó về đúng định dạng mà model đang finetune mong đợi. Mỗi model dùng một tokenizer cụ thể và mong đợi dữ liệu theo một chat template cụ thể, như đã bàn ở Chương 5. Đưa dữ liệu vào sai chat template có thể gây ra những bug kỳ lạ trong model.

Nếu bạn làm supervised finetuning, dữ liệu nhiều khả năng ở định dạng (instruction, response). Instruction có thể phân rã tiếp thành (system prompt, user prompt). Nếu bạn đã chuyển từ prompt engineering sang finetuning, instruction dùng cho finetuning có thể khác instruction dùng trong prompt engineering. Trong finetuning, instruction thường không cần mô tả task hay ví dụ. Nếu có đủ ví dụ training, model có thể học hành vi mong đợi của task trực tiếp từ các ví dụ.

Ví dụ, hình dung bạn đã dùng instruction three-shot sau cho task phân loại thực phẩm với một base model:

```text
Label the following item as either edible or inedible.

Item: burger
Label: edible

Item: car
Label: inedible

Item: mushroom
Label: edible

Item: {INPUT}
Label:
```

Khi finetuning, tất cả ví dụ trong prompt 3-shot có thể chuyển thành ví dụ training. Training data cho finetuning sẽ trông như Bảng 8-4.

**Bảng 8-4. Ví dụ training data dùng cho task phân loại thực phẩm.**

| **Example ID** | **Input** | **Output** |
|---|---|---|
| 1 | `burger -->` | `edible` |
| 2 | `car -->` | `inedible` |
| 3 | `mushroom -->` | `edible` |
| … | … | … |

Sau khi model được finetune, bạn có thể dùng prompt đơn giản như sau:

```text
{INPUT} -->
```

Prompt này ngắn hơn nhiều so với prompt dùng cho base model. Vì vậy, nếu lo về input token của instruction, finetuning có thể là một cách giúp kiểm soát chi phí.

Các định dạng dữ liệu finetuning khác nhau có thể ảnh hưởng đến hiệu năng của model được finetune. Thí nghiệm để xác định định dạng tốt nhất cho mình có thể hữu ích.

Khi dùng model đã finetune, hãy bảo đảm prompt bạn dùng khớp với định dạng của dữ liệu finetuning. Ví dụ, nếu training data dùng prompt theo định dạng “burger -->”, bất kỳ prompt nào sau đây đều có thể gây vấn đề:

- “burger”: thiếu mũi tên cuối
- “Item: burger -->”: thừa tiền tố
- “burger --> ”: thừa dấu cách ở cuối

## Tóm tắt

Dù quy trình thực tế tạo training data cực kỳ phức tạp, các nguyên tắc tạo dataset lại đơn giản đến bất ngờ. Để xây một dataset train model, bạn bắt đầu bằng việc suy nghĩ kỹ về những hành vi muốn model học rồi thiết kế dataset thể hiện các hành vi đó. Vì tầm quan trọng của dữ liệu, các đội đang đưa vào các vai trò dữ liệu chuyên trách chịu trách nhiệm thu thập dataset phù hợp đồng thời bảo đảm quyền riêng tư và tuân thủ.

Bạn cần dữ liệu gì không chỉ tùy trường hợp sử dụng mà còn tùy giai đoạn training. Pre-training cần dữ liệu khác với instruction finetuning và preferred finetuning. Tuy nhiên, thiết kế dataset qua các giai đoạn training đều chung ba tiêu chí cốt lõi: chất lượng, độ phủ và số lượng.

Trong khi model được train trên bao nhiêu dữ liệu thu hút tiêu đề báo chí, việc có dữ liệu chất lượng cao với độ phủ đủ cũng quan trọng không kém. Một lượng nhỏ dữ liệu chất lượng cao có thể vượt một lượng lớn dữ liệu nhiễu. Tương tự, nhiều đội nhận thấy tăng độ đa dạng của dataset là chìa khóa cải thiện hiệu năng model.

Do thách thức thu thập dữ liệu chất lượng cao, nhiều đội đã chuyển sang dữ liệu tổng hợp. Dù sinh dữ liệu bằng lập trình từ lâu là mục tiêu, phải đến khi AI tạo được dữ liệu chân thực, phức tạp thì dữ liệu tổng hợp mới trở thành giải pháp thực tế cho nhiều trường hợp sử dụng hơn. Chương này đã bàn về các kỹ thuật data synthesis khác nhau và đi sâu vào việc tổng hợp instruction data cho finetuning.

Cũng như dữ liệu thật, dữ liệu tổng hợp phải được đánh giá để bảo đảm chất lượng trước khi dùng train model. Đánh giá dữ liệu do AI sinh cũng khó như đánh giá các đầu ra AI khác, và người ta có nhiều khả năng dùng dữ liệu được sinh mà họ đánh giá được một cách đáng tin cậy.

Dữ liệu là thách thức vì nhiều bước trong việc tạo dataset không dễ tự động hóa. Annotate dữ liệu đã khó, tạo annotation guideline còn khó hơn. Tự động hóa việc sinh dữ liệu đã khó, tự động hóa việc kiểm chứng nó còn khó hơn. Trong khi data synthesis giúp sinh thêm dữ liệu, bạn không thể tự động hóa việc suy nghĩ xem mình muốn dữ liệu gì. Bạn không dễ tự động hóa annotation guideline. Bạn không thể tự động hóa việc chú ý đến chi tiết.

Tuy nhiên, những bài toán khó dẫn đến các lời giải sáng tạo. Một điều khiến tôi ấn tượng khi nghiên cứu cho chương này là việc thiết kế dataset đòi hỏi nhiều sáng tạo đến thế nào. Người ta có rất nhiều cách xây dựng và đánh giá dữ liệu. Tôi hy vọng dải kỹ thuật data synthesis và kiểm chứng bàn trong chương này sẽ cho bạn cảm hứng để thiết kế dataset của mình.

Giả sử bạn đã tuyển chọn được một dataset tuyệt vời cho phép train một model đáng kinh ngạc. Bạn nên serve model này thế nào? Chương tiếp theo sẽ bàn cách tối ưu inference cho latency và chi phí.

**Chú thích**

[1] Tầm quan trọng ngày càng tăng của dữ liệu thể hiện ở việc công sức dữ liệu thay đổi từ GPT-3 sang GPT-4. Trong danh sách đóng góp của GPT-3 ([OpenAI, 2020](https://oreil.ly/R4-VI)), chỉ có hai người được ghi công thu thập, lọc, deduplicate dữ liệu và phân tích overlap trên training data. Điều này thay đổi ngoạn mục ba năm sau. Với GPT-4 ([OpenAI, 2023](https://oreil.ly/F9Fyc)), tám mươi người được ghi công tham gia các quy trình dữ liệu khác nhau. Danh sách này chưa tính các data annotator mà OpenAI thuê qua các nhà cung cấp dữ liệu. Với thứ nghe đơn giản như định dạng ChatML, đã có mười một người tham gia, và nhiều người trong đó là nhà nghiên cứu cấp cao. Hồi trong [thread AMA (ask me anything) năm 2016](https://oreil.ly/h-lAl), Wojciech Zaremba, một trong các đồng sáng lập OpenAI, nói rằng họ định thực hiện phần lớn nghiên cứu bằng các dataset công khai.

[2] Nếu bạn dùng nhiều dữ liệu, chỉ riêng việc bảo đảm tuân thủ dữ liệu đã có thể là công việc toàn thời gian.

[3] Dù tôi thích viết, một trong những việc tôi tuyệt đối không thích là cố cô đọng ý kiến của mọi người thành một định nghĩa duy nhất. [IBM](https://oreil.ly/3d_EG) định nghĩa chất lượng dữ liệu theo bảy chiều: completeness, uniqueness, validity, timeliness, accuracy, consistency và fitness for purpose. [Wikipedia](https://en.wikipedia.org/wiki/Data_quality) thêm accessibility, comparability, credibility, flexibility và plausibility. Nhiều định nghĩa trong số này tập trung vào chất lượng dữ liệu cho dải rộng các trường hợp sử dụng. Ở đây, tôi muốn tập trung vào chất lượng dữ liệu cho finetuning.

[4] Một bug đau đớn tôi còn nhớ là khi một cột float trong dữ liệu của tôi bị lưu nhầm thành số nguyên, làm tròn các giá trị và dẫn đến những hành vi khó hiểu.

[5] Dù điều này không nói đến tính duy nhất của dữ liệu, việc có dữ liệu mà không ai khác có có thể cực kỳ giá trị.

[6] Trong [*Designing Machine Learning Systems*](https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/), tôi cũng đề cập các kỹ thuật khác để giảm nhu cầu về dữ liệu annotate, gồm weak supervision, semi-supervision và active learning.

[7] Tôi nghe quá nhiều công ty nói về data flywheel trong bài pitch đến mức tin chắc rằng khởi nghiệp AI mà không nhắc đến data flywheel là phạm pháp.

[8] Cuốn *Designing Machine Learning Systems* của tôi bàn về data augmentation ở Chương 4.

[9] Một ví dụ hiển nhiên mà tôi không đưa vào phần chính là khi bạn muốn train model phát hiện nội dung do AI sinh. Bạn cần nội dung do AI sinh làm ví dụ training.

[10] Nhiều game tuyệt vời chỉ có được nhờ procedural generation. Các game như *Minecraft* và *No Man’s Sky* dùng noise function và thuật toán fractal để tạo những thế giới rộng lớn, nhập vai. Trong *Dungeons & Dragons*, procedural generation có thể dùng để tạo dungeon, nhiệm vụ và cuộc chạm trán ngẫu nhiên, làm game hấp dẫn hơn nhờ thêm yếu tố khó lường và khả năng vô tận.

[11] Hàm ý của điều này là về lý thuyết, có thể train một model liên tục tự cải thiện chính nó. Tuy nhiên, điều đó có khả thi trên thực tế hay không lại là chuyện khác.

[12] Họ “quan sát thấy khoảng 20% lời giải ban đầu sai nhưng đã tự sửa, cho thấy model học từ phản hồi thực thi và cải thiện hiệu năng.”

[13] Vấn đề tương tự có thể xảy ra với annotation của con người. Nếu người gán nhãn dùng kiến thức họ có nhưng model không có để trả lời một câu hỏi, họ thực chất đang dạy model hallucinate.

[14] Khái niệm này sau đó cũng được chính các tác giả giải thích trong [“AI Models Collapse When Trained on Recursively Generated Data”](https://oreil.ly/hJhTF) (*Nature*, tháng 7/2024).

[15] So số parameter của một model mixture-of-experts như Mixtral với một dense model như Nemotron-4 là không công bằng, nhưng luận điểm teacher model (Mixtral) nhỏ hơn student model (Nemotron-4) vẫn đúng.

[16] Một trong các thư viện mã nguồn mở của tôi, [lazyNLP](https://github.com/chiphuyen/lazynlp), cũng hỗ trợ ước lượng overlap và deduplication bằng Bloom filter.
