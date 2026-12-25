# Chương 9. Inference Optimization

Model mới đến rồi đi, nhưng một điều sẽ luôn còn ý nghĩa: làm cho chúng tốt hơn, rẻ hơn và nhanh hơn. Cho đến giờ, cuốn sách đã bàn nhiều kỹ thuật làm model tốt hơn. Chương này tập trung vào việc làm chúng nhanh hơn và rẻ hơn.

Dù model của bạn tốt đến đâu, nếu nó quá chậm, người dùng có thể mất kiên nhẫn, hoặc tệ hơn, dự đoán của nó có thể trở nên vô dụng: hãy hình dung một model dự đoán giá cổ phiếu ngày hôm sau mà mất hai ngày để tính mỗi kết quả. Nếu model quá đắt, lợi tức đầu tư của nó sẽ không đáng.

Inference optimization có thể được thực hiện ở cấp model, phần cứng và dịch vụ. Ở cấp model, bạn có thể giảm kích thước của một model đã train hoặc phát triển các kiến trúc hiệu quả hơn, chẳng hạn kiến trúc không có các nút thắt tính toán trong attention mechanism thường dùng ở transformer model. Ở cấp phần cứng, bạn có thể thiết kế phần cứng mạnh hơn.

Inference service chạy model trên phần cứng sẵn có để đáp ứng yêu cầu của người dùng. Nó có thể tích hợp các kỹ thuật tối ưu model cho phần cứng cụ thể. Nó cũng cần xét đến pattern sử dụng và traffic để phân bổ tài nguyên hiệu quả nhằm giảm latency và chi phí.

Vì vậy, inference optimization là một lĩnh vực liên ngành, thường có sự cộng tác giữa các nhà nghiên cứu model, người phát triển ứng dụng, kỹ sư hệ thống, người thiết kế compiler, kiến trúc sư phần cứng, thậm chí cả người vận hành data center.

Chương này bàn về các nút thắt của AI inference và các kỹ thuật khắc phục. Nó sẽ tập trung chủ yếu vào tối ưu ở cấp model và dịch vụ, kèm phần tổng quan về AI accelerator.

Chương này cũng đề cập các performance metric và trade-off. Đôi khi một kỹ thuật tăng tốc model cũng giảm được chi phí. Ví dụ, giảm precision của model làm nó nhỏ hơn và nhanh hơn. Nhưng thường thì tối ưu đòi hỏi trade-off. Ví dụ, phần cứng tốt nhất có thể làm model chạy nhanh hơn nhưng với chi phí cao hơn.

Khi open source model ngày càng sẵn có, ngày càng nhiều đội tự xây inference service. Tuy nhiên, kể cả khi bạn không triển khai các kỹ thuật inference optimization này, hiểu chúng sẽ giúp bạn đánh giá các inference service và framework. Nếu latency và chi phí của ứng dụng đang làm bạn khổ sở, hãy đọc tiếp. Chương này có thể giúp bạn chẩn đoán nguyên nhân và giải pháp khả dĩ.

## Hiểu về Inference Optimization

Vòng đời của một AI model có hai giai đoạn riêng biệt: training và inference. Training là quá trình xây dựng model. Inference là quá trình dùng model để tính đầu ra cho một đầu vào cho trước.[1] Trừ khi bạn train hoặc finetune model, bạn chủ yếu chỉ cần quan tâm đến inference.[2]

Phần này bắt đầu bằng tổng quan về inference, giới thiệu một bộ từ vựng chung để bàn phần còn lại của chương. Nếu bạn đã quen với các khái niệm này, cứ thoải mái nhảy đến phần mình quan tâm.

### Tổng quan về Inference

Trong production, thành phần chạy model inference gọi là inference server. Nó host các model sẵn có và có quyền truy cập phần cứng cần thiết. Dựa trên request từ ứng dụng (ví dụ user prompt), nó phân bổ tài nguyên để thực thi các model phù hợp và trả phản hồi về cho người dùng. Inference server là một phần của một inference service rộng hơn, còn chịu trách nhiệm nhận, định tuyến và có thể tiền xử lý request trước khi chúng tới inference server. Hình 9-1 minh họa một inference service đơn giản.

![Hình 9-1. Một inference service đơn giản.](images/09-inference-optimization/fig-01.png)

*Hình 9-1. Một inference service đơn giản.*

Các model API như của OpenAI và Google cung cấp là inference service. Nếu dùng một trong các dịch vụ này, bạn sẽ không phải triển khai phần lớn kỹ thuật bàn trong chương này. Tuy nhiên, nếu tự host model, bạn sẽ chịu trách nhiệm xây dựng, tối ưu và bảo trì inference service của nó.

#### Nút thắt tính toán

Tối ưu là việc xác định các nút thắt (bottleneck) và giải quyết chúng. Ví dụ, để tối ưu giao thông, nhà quy hoạch đô thị có thể xác định các điểm ùn tắc và có biện pháp giảm ùn tắc. Tương tự, inference server nên được thiết kế để giải quyết các nút thắt tính toán của inference workload mà nó phục vụ. Có hai nút thắt tính toán chính, *compute-bound* và *memory bandwidth-bound*:

- **Compute-bound**: Chỉ những task mà thời gian hoàn thành được quyết định bởi lượng tính toán cần cho task. Ví dụ, giải mã mật khẩu thường compute-bound do cần các phép toán cường độ cao để phá thuật toán mã hóa.
- **Memory bandwidth-bound**: Những task này bị giới hạn bởi tốc độ truyền dữ liệu trong hệ thống, chẳng hạn tốc độ di chuyển dữ liệu giữa bộ nhớ và bộ xử lý. Ví dụ, nếu bạn lưu dữ liệu trong bộ nhớ CPU và train model trên GPU, bạn phải chuyển dữ liệu từ CPU sang GPU, có thể mất nhiều thời gian. Thuật ngữ này có thể gọi tắt là bandwidth-bound. Trong tài liệu, memory bandwidth-bound thường được gọi là memory-bound.

> **Sự mơ hồ về thuật ngữ: memory-bound và bandwidth-bound**
>
> *Memory-bound* cũng được một số người dùng để chỉ các task mà thời gian hoàn thành bị giới hạn bởi dung lượng bộ nhớ thay vì memory bandwidth. Điều này xảy ra khi phần cứng không đủ bộ nhớ để xử lý task, ví dụ máy bạn không đủ bộ nhớ để lưu cả internet. Chuyện này thường biểu hiện thành lỗi mà kỹ sư ở đâu cũng nhận ra: OOM, out-of-memory.[3]
>
> Tuy nhiên, tình huống này thường có thể giảm nhẹ bằng cách chia task thành các phần nhỏ hơn. Ví dụ, nếu bị giới hạn bởi bộ nhớ GPU và không nhét được cả model vào GPU, bạn có thể chia model ra giữa bộ nhớ GPU và bộ nhớ CPU. Việc chia này làm chậm tính toán vì thời gian truyền dữ liệu giữa CPU và GPU. Nhưng nếu truyền dữ liệu đủ nhanh, đó không còn là vấn đề lớn. Vì vậy, hạn chế về dung lượng bộ nhớ thực chất liên quan nhiều hơn đến memory bandwidth.

Khái niệm compute-bound và memory bandwidth-bound được giới thiệu trong bài báo “Roofline” ([Williams et al., 2009](https://oreil.ly/M_aGR)). Về toán học,[4] một thao tác có thể được phân loại là compute-bound hay memory bandwidth-bound dựa trên [*arithmetic intensity*](https://oreil.ly/K3j6t) của nó, tức số phép toán số học trên mỗi byte truy cập bộ nhớ. Các công cụ profiling như NVIDIA Nsight sẽ hiển thị roofline chart cho bạn biết workload của mình là compute-bound hay memory bandwidth-bound, như trong Hình 9-2. Biểu đồ này gọi là *roofline* vì trông giống mái nhà. Roofline chart rất phổ biến trong phân tích hiệu năng phần cứng.

Các kỹ thuật tối ưu khác nhau nhằm giảm nhẹ các nút thắt khác nhau. Ví dụ, một workload compute-bound có thể được tăng tốc bằng cách rải ra nhiều chip hơn hoặc tận dụng chip có sức tính toán lớn hơn (ví dụ FLOP/s cao hơn). Một workload memory bandwidth-bound có thể được tăng tốc bằng cách tận dụng chip có bandwidth cao hơn.

![Hình 9-2. Roofline chart giúp bạn hình dung một thao tác là compute-bound hay memory bandwidth-bound. Đồ thị này dùng thang log.](images/09-inference-optimization/fig-02.png)

*Hình 9-2. Roofline chart giúp bạn hình dung một thao tác là compute-bound hay memory bandwidth-bound. Đồ thị này dùng thang log.*

Kiến trúc model và workload khác nhau dẫn đến các nút thắt tính toán khác nhau. Ví dụ, inference cho các model sinh ảnh như Stable Diffusion thường compute-bound, trong khi inference cho autoregressive language model thường memory bandwidth-bound.

Để minh họa, hãy xem inference của language model. Nhớ lại từ Chương 2 rằng inference của một language model dựa trên transformer gồm hai bước, prefilling và decoding:

- **Prefill**: Model xử lý các input token song song.[5] Số token xử lý được cùng lúc bị giới hạn bởi số phép toán mà phần cứng thực thi được trong một khoảng thời gian. Do đó prefilling là *compute-bound*.
- **Decode**: Model sinh từng output token một. Ở mức tổng quát, bước này thường gồm việc nạp các ma trận lớn (ví dụ model weight) vào GPU, bị giới hạn bởi tốc độ phần cứng nạp dữ liệu vào bộ nhớ. Vì vậy decoding là *memory bandwidth-bound*.

Hình 9-3 minh họa prefilling và decoding.

![Hình 9-3. Autoregressive language model thực hiện inference theo hai bước: prefill và decode. eos biểu thị token kết thúc chuỗi.](images/09-inference-optimization/fig-03.png)

*Hình 9-3. Autoregressive language model thực hiện inference theo hai bước: prefill và decode. `<eos>` biểu thị token kết thúc chuỗi.*

Vì prefill và decode có đặc tính tính toán khác nhau, trong production chúng thường được tách ra chạy trên các máy riêng. Kỹ thuật này sẽ được bàn trong “Inference Service Optimization”.

Các yếu tố ảnh hưởng đến lượng tính toán prefilling và decoding trong một LLM inference server, và do đó đến các nút thắt của nó, gồm context length, output length và chiến lược batching request. Context dài thường dẫn đến workload memory bandwidth-bound, nhưng các kỹ thuật tối ưu khéo léo, như những kỹ thuật bàn ở phần sau của chương, có thể loại bỏ nút thắt này.

Tính đến thời điểm viết, do kiến trúc transformer phổ biến và do hạn chế của các công nghệ accelerator hiện có, nhiều workload AI và dữ liệu là memory bandwidth-bound. Tuy nhiên, các tiến bộ phần mềm và phần cứng trong tương lai sẽ có thể làm cho workload AI và dữ liệu trở thành compute-bound.

#### Online inference API và batch inference API

Nhiều nhà cung cấp đưa ra hai loại inference API, online và batch:

- Online API tối ưu cho latency. Request được xử lý ngay khi tới.
- Batch API tối ưu cho chi phí. Nếu ứng dụng không có yêu cầu latency nghiêm ngặt, bạn có thể gửi chúng đến batch API để xử lý hiệu quả hơn. Latency cao hơn cho phép áp dụng nhiều kỹ thuật tối ưu hơn, gồm gộp các request lại (batching) và dùng phần cứng rẻ hơn. Ví dụ, tính đến thời điểm viết, cả Google Gemini và OpenAI đều có batch API giảm 50% chi phí và thời gian hoàn thành (turnaround time) dài hơn đáng kể, tức cỡ hàng giờ thay vì vài giây hay vài phút.[6]

Online API vẫn có thể gộp request lại miễn là không ảnh hưởng đáng kể đến latency, như bàn trong “Batching”. Khác biệt thực sự duy nhất là online API tập trung vào latency thấp hơn, còn batch API tập trung vào throughput cao hơn.

Các use case hướng đến khách hàng, như chatbot và sinh code, thường cần latency thấp hơn nên hay dùng online API. Những use case có yêu cầu latency ít khắt khe hơn, lý tưởng cho batch API, gồm:

- Sinh synthetic data
- Báo cáo định kỳ, như tóm tắt tin nhắn Slack, sentiment analysis các lượt nhắc đến thương hiệu trên mạng xã hội, và phân tích ticket hỗ trợ khách hàng
- Onboard khách hàng mới cần xử lý toàn bộ tài liệu họ đã tải lên
- Chuyển sang model mới đòi hỏi xử lý lại toàn bộ dữ liệu
- Sinh gợi ý hoặc newsletter cá nhân hóa cho tập khách hàng lớn
- Cập nhật knowledge base bằng cách reindex dữ liệu của tổ chức

API thường mặc định trả về phản hồi hoàn chỉnh. Tuy nhiên, với autoregressive decoding, model có thể mất nhiều thời gian để hoàn thành một phản hồi, mà người dùng thì sốt ruột. Nhiều online API cung cấp *streaming mode*, trả về từng token ngay khi được sinh. Điều này giảm thời gian người dùng phải chờ đến token đầu tiên. Mặt trái của cách này là bạn không thể chấm điểm phản hồi trước khi hiển thị cho người dùng, làm tăng rủi ro người dùng thấy phản hồi tệ. Tuy nhiên, bạn vẫn có thể cập nhật hoặc gỡ phản hồi sau đó ngay khi phát hiện rủi ro.

> **Cảnh báo**
>
> Batch API cho foundation model khác với batch inference của ML truyền thống. Trong ML truyền thống:
>
> - Online inference nghĩa là dự đoán được tính *sau khi* request đến.
> - Batch inference nghĩa là dự đoán được tính sẵn *trước khi* request đến.
>
> Tính sẵn được áp dụng cho các use case có đầu vào hữu hạn và đoán trước được như recommendation system, nơi có thể sinh trước gợi ý cho mọi người dùng. Các dự đoán tính sẵn này được lấy ra khi request đến, ví dụ khi người dùng vào website. Tuy nhiên, với các use case của foundation model có đầu vào open-ended, khó đoán được mọi prompt của người dùng.[7]

### Inference Performance Metrics

Trước khi lao vào tối ưu, cần hiểu nên tối ưu cho metric nào. Từ góc nhìn người dùng, trục trung tâm là latency (chất lượng phản hồi là thuộc tính của bản thân model, không phải của inference service). Tuy nhiên, người phát triển ứng dụng còn phải xét throughput và utilization vì chúng quyết định chi phí ứng dụng.

#### Latency, TTFT và TPOT

Latency đo thời gian từ lúc người dùng gửi truy vấn đến khi nhận được phản hồi hoàn chỉnh. Với autoregressive generation, nhất là ở streaming mode, latency tổng thể có thể được tách thành vài metric:

- **Time to first token**: TTFT đo token đầu tiên được sinh nhanh đến đâu sau khi người dùng gửi truy vấn. Nó tương ứng với thời gian của bước prefill và phụ thuộc vào độ dài đầu vào. Người dùng có thể có kỳ vọng khác nhau về TTFT ở các ứng dụng khác nhau. Ví dụ, với chatbot hội thoại, TTFT phải gần như tức thì.[8] Tuy nhiên, người dùng có thể sẵn lòng chờ lâu hơn khi tóm tắt tài liệu dài.
- **Time per output token**: TPOT đo mỗi output token được sinh nhanh đến đâu sau token đầu tiên. Nếu mỗi token mất 100 ms, phản hồi 1.000 token sẽ mất 100 s.

  Ở streaming mode, nơi người dùng đọc từng token khi nó được sinh, TPOT nên nhanh hơn tốc độ đọc của con người nhưng không cần nhanh hơn nhiều. Người đọc rất nhanh có thể đọc 120 ms/token, nên TPOT khoảng 120 ms, tức 6–8 token/giây, là đủ cho phần lớn use case.

- **Time between tokens và inter-token latency**: Các biến thể của metric này gồm *time between tokens (TBT)* và *inter-token latency (ITL)*. Cả hai đo thời gian giữa các output token.[9]

Tổng latency sẽ bằng `TTFT + TPOT` × `(số output token).`

Hai ứng dụng có cùng tổng latency vẫn có thể mang lại trải nghiệm người dùng khác nhau nếu TTFT và TPOT khác nhau. Người dùng của bạn thích token đầu tiên hiện ngay và chờ lâu hơn giữa các token, hay họ thà chờ lâu hơn một chút cho token đầu rồi được sinh token nhanh hơn? Cần nghiên cứu người dùng (user study) để xác định trải nghiệm tối ưu. Có thể giảm TTFT và đổi lại TPOT cao hơn bằng cách chuyển thêm compute instance từ decoding sang prefilling, và ngược lại.[10]

Cần lưu ý rằng giá trị TTFT và TPOT mà người dùng quan sát có thể khác với giá trị mà model quan sát, nhất là trong các tình huống có CoT (chain-of-thought) hoặc truy vấn agentic, nơi model sinh các bước trung gian không hiển thị cho người dùng. Một số đội dùng metric *time to publish* để nói rõ rằng nó đo thời gian đến token đầu tiên mà người dùng nhìn thấy.

Xét tình huống sau khi người dùng gửi truy vấn, model thực hiện các bước sau:

1. Sinh một kế hoạch gồm một chuỗi hành động. Kế hoạch này không hiển thị cho người dùng.
2. Thực hiện các hành động và ghi log đầu ra. Các đầu ra này không hiển thị cho người dùng.
3. Dựa trên các đầu ra này, sinh phản hồi cuối cùng để hiển thị cho người dùng.

Từ góc nhìn của model, token đầu tiên được sinh ở bước 1. Đây là lúc model bắt đầu quá trình sinh token bên trong. Tuy nhiên, người dùng chỉ thấy token đầu tiên của đầu ra cuối cùng được sinh ở bước 3. Vì vậy, từ góc nhìn của họ, TTFT dài hơn nhiều.

Vì latency là một phân phối, giá trị trung bình có thể gây hiểu lầm. Hãy hình dung bạn có 10 request với TTFT là 100 ms, 102 ms, 100 ms, 100 ms, 99 ms, 104 ms, 110 ms, 90 ms, 3.000 ms, 95 ms. TTFT trung bình là 390 ms, khiến inference service của bạn trông chậm hơn thực tế. Có thể có một lỗi mạng làm chậm một request, hoặc một prompt đặc biệt dài khiến prefill lâu hơn nhiều. Dù sao bạn cũng nên điều tra. Với lượng request lớn, các outlier làm lệch latency trung bình gần như không tránh khỏi.

Nhìn latency theo percentile hữu ích hơn, vì chúng cho bạn biết điều gì đó về một tỉ lệ phần trăm request nhất định. Percentile phổ biến nhất là percentile thứ 50, viết tắt p50 (median). Nếu median là 100 ms, một nửa request mất hơn 100 ms để sinh token đầu tiên, nửa còn lại mất dưới 100 ms. Percentile cũng giúp phát hiện outlier, có thể là triệu chứng của điều gì đó bất ổn. Thông thường, các percentile bạn muốn xem là p90, p95 và p99. Vẽ giá trị TTFT theo độ dài đầu vào cũng hữu ích.

#### Throughput và goodput

Throughput đo số output token mỗi giây mà một inference service sinh được trên tất cả người dùng và request.

Một số đội tính cả input token và output token khi tính throughput. Tuy nhiên, vì xử lý input token (prefilling) và sinh output token (decoding) có nút thắt tính toán khác nhau và thường được tách riêng trong các inference server hiện đại, nên throughput đầu vào và đầu ra cần được tính riêng. Khi dùng từ throughput mà không kèm bổ ngữ, người ta thường nói về output token.

Throughput thường được đo bằng tokens/s (TPS). Nếu phục vụ nhiều người dùng, tokens/s/user cũng được dùng để đánh giá hệ thống scale ra sao khi có thêm người dùng.

Throughput cũng có thể đo bằng số request *hoàn thành* trong một khoảng thời gian. Nhiều ứng dụng dùng requests per second (RPS). Tuy nhiên, với ứng dụng xây trên foundation model, một request có thể mất nhiều giây mới xong, nên nhiều người dùng số request hoàn thành mỗi phút (RPM). Theo dõi metric này hữu ích để hiểu inference service xử lý các request đồng thời ra sao. Một số nhà cung cấp có thể throttle dịch vụ của bạn nếu bạn gửi quá nhiều request cùng lúc.

Throughput gắn trực tiếp với chi phí compute. Throughput cao hơn thường nghĩa là chi phí thấp hơn. Nếu hệ thống tốn $2/giờ compute và throughput là 100 token/s, chi phí vào khoảng $5.556 cho 1M output token. Nếu trung bình mỗi request sinh 200 output token, chi phí decoding cho 1K request sẽ là $1,11.

Chi phí prefill được tính tương tự. Nếu phần cứng tốn $2 mỗi giờ và prefill được 100 request mỗi phút, chi phí prefill 1K request sẽ là $0,33.

Tổng chi phí mỗi request là tổng chi phí prefilling và decoding. Trong ví dụ này, tổng chi phí cho 1K request là $1,11 + $0,33 = $1,44.

Throughput thế nào là tốt phụ thuộc vào model, phần cứng và workload. Model nhỏ hơn và chip cao cấp hơn thường cho throughput cao hơn. Workload có độ dài đầu vào và đầu ra ổn định dễ tối ưu hơn workload có độ dài biến động.

Ngay cả với model, phần cứng và workload có quy mô tương tự, việc so sánh trực tiếp throughput cũng chỉ mang tính xấp xỉ, vì số token phụ thuộc vào cách định nghĩa token, và các model khác nhau có tokenizer khác nhau. Tốt hơn là so sánh hiệu quả của các inference server bằng những metric như chi phí mỗi request.

Giống như hầu hết ứng dụng phần mềm khác, ứng dụng AI có trade-off giữa latency và throughput. Các kỹ thuật như batching có thể cải thiện throughput nhưng làm giảm latency. Theo đội AI của LinkedIn khi nhìn lại một năm deploy các sản phẩm generative AI ([LinkedIn, 2024](https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product?_l=en_US)), việc tăng gấp đôi hay gấp ba throughput không phải hiếm nếu bạn sẵn sàng hy sinh TTFT và TPOT.

Do trade-off này, nếu chỉ tập trung vào throughput và chi phí của một inference service thì có thể dẫn đến trải nghiệm người dùng tệ. Thay vào đó, một số đội tập trung vào [*goodput*](https://en.wikipedia.org/wiki/Goodput), một metric mượn từ lĩnh vực mạng cho ứng dụng LLM. Goodput đo số request mỗi giây thỏa SLO (software-level objective).

Hãy hình dung ứng dụng của bạn có các mục tiêu sau: TTFT tối đa 200 ms và TPOT tối đa 100 ms. Giả sử inference service hoàn thành được 100 request mỗi phút. Tuy nhiên, trong 100 request này chỉ 30 thỏa SLO. Vậy goodput của dịch vụ là 30 request mỗi phút. Hình 9-4 minh họa điều này.

![Hình 9-4. Nếu một inference service hoàn thành được 10 RPS nhưng chỉ 3 thỏa SLO thì goodput của nó là 3 RPS.](images/09-inference-optimization/fig-04.png)

*Hình 9-4. Nếu một inference service hoàn thành được 10 RPS nhưng chỉ 3 thỏa SLO thì goodput của nó là 3 RPS.*

#### Utilization, MFU và MBU

Các utilization metric đo một tài nguyên được dùng hiệu quả đến đâu. Chúng thường định lượng tỉ lệ tài nguyên đang được dùng tích cực so với tổng dung lượng sẵn có.

Một metric phổ biến nhưng thường bị hiểu sai là *GPU utilization*, và NVIDIA một phần có lỗi trong sự hiểu lầm này. Công cụ chính thức của NVIDIA để giám sát việc sử dụng GPU là [`nvidia-smi`](https://oreil.ly/ludJ2) (SMI là viết tắt của System Management Interface). Một metric công cụ này hiển thị là GPU utilization, biểu thị phần trăm thời gian GPU đang tích cực xử lý task. Ví dụ, nếu bạn chạy inference trên một GPU cluster trong 10 giờ, và GPU tích cực xử lý task trong 5 giờ đó, GPU utilization của bạn là 50%.

Tuy nhiên, tích cực xử lý task không có nghĩa là làm việc hiệu quả. Để đơn giản, xét một GPU tí hon làm được 100 phép toán mỗi giây. Theo định nghĩa utilization của `nvidia-smi`, GPU này có thể báo utilization 100% dù chỉ đang làm một phép toán mỗi giây.

Nếu bạn trả tiền cho một máy làm được 100 phép toán mà chỉ dùng nó cho 1 phép, bạn đang lãng phí tiền. Vì vậy metric tối ưu GPU của `nvidia-smi` không hữu ích lắm. Một utilization metric mà bạn có thể quan tâm là: trong tổng số phép toán máy có khả năng tính, nó đang làm được bao nhiêu trong một khoảng thời gian. Metric này gọi là *MFU (Model FLOP/s Utilization)*, phân biệt với metric GPU utilization của NVIDIA.

MFU là tỉ số giữa throughput quan sát được (token/s) và throughput tối đa lý thuyết của hệ thống khi chạy ở peak FLOP/s. Nếu ở peak FLOP/s mà hãng chip công bố, chip sinh được 100 token/s, nhưng khi dùng cho inference service của bạn nó chỉ sinh được 20 token/s, thì MFU của bạn là 20%.[11]

Tương tự, vì memory bandwidth đắt, bạn cũng có thể muốn biết bandwidth của phần cứng được tận dụng hiệu quả đến đâu. *MBU (Model Bandwidth Utilization)* đo phần trăm memory bandwidth khả dụng được dùng. Nếu peak bandwidth của chip là 1 TB/s mà inference chỉ dùng 500 GB/s, MBU của bạn là 50%.

Tính memory bandwidth đang được dùng cho LLM inference rất đơn giản:

```text
parameter count × bytes/param × tokens/s
```

MBU được tính như sau:

```text
(parameter count × bytes/param × tokens/s) / (theoretical bandwidth)
```

Ví dụ, nếu bạn dùng model 7B parameter ở FP16 (hai byte mỗi parameter) và đạt 100 token/s, bandwidth được dùng là:

```text
7B × 2 × 100 = 700 GB/s
```

Điều này nhấn mạnh tầm quan trọng của quantization (bàn trong Chương 7). Ít byte mỗi parameter hơn nghĩa là model tiêu thụ ít bandwidth quý giá hơn.

Nếu chạy trên GPU A100-80GB có memory bandwidth lý thuyết 2 TB/s, MBU là:

```text
(700 GB/s) / (2 TB/s) = 70%
```

Quan hệ giữa throughput (token/s) với MBU và giữa throughput với MFU là tuyến tính, nên một số người có thể dùng throughput để nói về MBU và MFU.

MFU và MBU thế nào là tốt phụ thuộc vào model, phần cứng và workload. Workload compute-bound thường có MFU cao hơn và MBU thấp hơn, còn workload bandwidth-bound thường có MFU thấp hơn và MBU cao hơn.

Vì training có thể hưởng lợi từ tối ưu hiệu quả hơn (ví dụ batching tốt hơn) nhờ workload dễ đoán hơn, MFU của training thường cao hơn MFU của inference. Với inference, vì prefill là compute-bound còn decode là memory bandwidth-bound, MFU khi prefilling thường cao hơn MFU khi decoding. Với model training, tính đến thời điểm viết, MFU trên 50% nhìn chung được coi là tốt, nhưng có thể khó đạt được trên một số phần cứng cụ thể.[12] Bảng 9-1 cho thấy MFU của một số model và accelerator.

**Bảng 9-1. Ví dụ MFU từ “PaLM: Scaling Language Modeling with Pathways” (Chowdhery et al., 2022).**

| **Model** | **Số parameter (tỷ)** | **Accelerator chip** | **Model FLOP/s utilization** |
|---|---|---|---|
| GPT-3 | 175B | V100 | 21.3% |
| Gopher | 280B | 4096 TPU v3 | 32.5% |
| Megatron-Turing NLG | 530B | 2240 A100 | 30.2% |
| PaLM | 540B | 6144 TPU v4 | 46.2% |

Hình 9-5 cho thấy MBU của quá trình inference dùng Llama 2-70B ở FP16 trên các phần cứng khác nhau. Sự suy giảm có thể do tải tính toán mỗi giây cao hơn khi có nhiều người dùng hơn, chuyển workload từ bandwidth-bound sang compute-bound.

![Hình 9-5. Bandwidth utilization của Llama 2-70B ở FP16 trên ba chip khác nhau cho thấy MBU giảm khi số người dùng đồng thời tăng. Hình từ “LLM Training and Inference with Intel Gaudi 2 AI Accelerators” (Databricks, 2024).](images/09-inference-optimization/fig-05.png)

*Hình 9-5. Bandwidth utilization của Llama 2-70B ở FP16 trên ba chip khác nhau cho thấy MBU giảm khi số người dùng đồng thời tăng. Hình từ “LLM Training and Inference with Intel Gaudi 2 AI Accelerators” ([Databricks, 2024](https://oreil.ly/tOOOD)).*

Utilization metric hữu ích để theo dõi hiệu quả của hệ thống. Tỉ lệ utilization cao hơn với workload tương tự trên cùng phần cứng nhìn chung nghĩa là dịch vụ của bạn đang hiệu quả hơn. Tuy nhiên, *mục tiêu không phải là có chip với utilization cao nhất*. Điều bạn thực sự quan tâm là làm sao cho công việc xong nhanh hơn và rẻ hơn. Utilization cao hơn chẳng nghĩa lý gì nếu cả chi phí lẫn latency đều tăng.

### AI Accelerators

Phần mềm chạy nhanh và rẻ đến đâu phụ thuộc vào phần cứng nó chạy. Tuy có những kỹ thuật tối ưu dùng được trên mọi phần cứng, hiểu phần cứng cho phép tối ưu sâu hơn. Phần này xem xét phần cứng từ góc nhìn inference, nhưng cũng áp dụng được cho training.

Sự phát triển của AI model và phần cứng luôn đan xen với nhau. Việc thiếu máy tính đủ mạnh là một trong những yếu tố góp phần gây ra mùa đông AI (AI winter) đầu tiên vào những năm 1970.[13]

Sự hồi sinh của mối quan tâm đến deep learning năm 2012 cũng gắn chặt với compute. Một lý do được thừa nhận rộng rãi cho sự nổi tiếng của AlexNet ([Krizhevsky et al., 2012](https://oreil.ly/Yv4V7)) là đó là bài báo đầu tiên dùng thành công [GPU](https://en.wikipedia.org/wiki/Graphics_processing_unit), graphics processing unit, để train neural network.[14] Trước GPU, nếu muốn train model ở quy mô của AlexNet, bạn phải dùng hàng nghìn CPU, như cái [Google công bố chỉ vài tháng trước AlexNet](https://oreil.ly/Xpwco). So với hàng nghìn CPU, vài chiếc GPU dễ tiếp cận hơn nhiều với nghiên cứu sinh và nhà nghiên cứu, châm ngòi cho sự bùng nổ nghiên cứu deep learning.

#### Accelerator là gì?

Accelerator là chip được thiết kế để tăng tốc một loại workload tính toán cụ thể. AI accelerator được thiết kế cho workload AI. Loại AI accelerator chủ đạo là GPU, và động lực kinh tế lớn nhất trong cơn bùng nổ AI đầu những năm 2020 chắc chắn là NVIDIA.

Khác biệt chính giữa CPU và GPU là CPU được thiết kế cho mục đích sử dụng chung, còn GPU được thiết kế để xử lý song song:

- CPU có ít core nhưng mạnh, thường tối đa 64 core với máy tiêu dùng cao cấp. Dù nhiều core CPU xử lý tốt workload đa luồng, chúng xuất sắc ở các task cần hiệu năng đơn luồng cao, như chạy hệ điều hành, quản lý thao tác I/O (input/output), hoặc xử lý các quy trình tuần tự phức tạp.
- GPU có hàng nghìn core nhỏ hơn, yếu hơn, được tối ưu cho các task có thể chia thành nhiều phép tính nhỏ, độc lập, như render đồ họa và machine learning. Phép toán cấu thành phần lớn workload ML là phép nhân ma trận, có khả năng song song hóa cao.[15]

Tuy việc theo đuổi xử lý song song hiệu quả làm tăng năng lực tính toán, nó đặt ra thách thức cho thiết kế bộ nhớ và mức tiêu thụ điện.

Thành công của GPU NVIDIA đã truyền cảm hứng cho nhiều accelerator được thiết kế để tăng tốc workload AI, gồm [các thế hệ GPU mới hơn của Advanced Micro Devices (AMD)](https://en.wikipedia.org/wiki/List_of_AMD_graphics_processing_units), TPU của Google ([Tensor Processing Unit](https://en.wikipedia.org/wiki/Tensor_Processing_Unit)), [Habana Gaudi của Intel](https://oreil.ly/oDQOk), [Intelligent Processing Unit của Graphcore](https://oreil.ly/6ySTY) (IPU), [Language Processing Unit của Groq](https://oreil.ly/R7gXn) (LPU), [Wafer-Scale của Cerebras](https://oreil.ly/ACIty), [Quant Processing Unit](https://en.wikipedia.org/wiki/List_of_quantum_processors) (QPU), và nhiều loại khác đang được giới thiệu.

Tuy nhiều chip xử lý được cả training lẫn inference, một chủ đề lớn đang nổi lên là chip chuyên cho inference. Một khảo sát của [Desislavov et al. (2023)](https://oreil.ly/qSpMK) cho biết inference có thể vượt chi phí training trong các hệ thống được dùng phổ biến, và inference chiếm tới 90% chi phí machine learning của các hệ thống AI đã deploy.

Như đã bàn trong Chương 7, training đòi hỏi nhiều bộ nhớ hơn hẳn do backpropagation và nhìn chung khó thực hiện ở precision thấp hơn. Hơn nữa, training thường nhấn mạnh throughput, còn inference nhằm giảm thiểu latency.

Do đó, chip thiết kế cho inference thường được tối ưu cho precision thấp hơn và truy cập bộ nhớ nhanh hơn, thay vì dung lượng bộ nhớ lớn. Ví dụ về các chip này gồm [Neural Engine](https://en.wikipedia.org/wiki/Neural_Engine) của Apple, [AWS Inferentia](https://oreil.ly/42LSB) và [MTIA](https://oreil.ly/XH2bh) (Meta Training and Inference Accelerator). Các chip thiết kế cho edge computing, như [Edge TPU của Google](https://oreil.ly/m8daG) và [NVIDIA Jetson Xavier](https://oreil.ly/PRZSQ), cũng thường hướng đến inference.

Cũng có các chip chuyên cho những kiến trúc model khác nhau, chẳng hạn chip chuyên cho transformer.[16] Nhiều chip được thiết kế cho data center, và ngày càng nhiều chip được thiết kế cho thiết bị tiêu dùng (như điện thoại và laptop).

Các kiến trúc phần cứng khác nhau có bố cục bộ nhớ và đơn vị tính toán chuyên biệt khác nhau, tiến hóa theo thời gian. Các đơn vị này được tối ưu cho các kiểu dữ liệu cụ thể, như scalar, vector hay tensor, như trong Hình 9-6.

![Hình 9-6. Các compute primitive khác nhau. Hình lấy cảm hứng từ Chen et al. (2018).](images/09-inference-optimization/fig-06.png)

*Hình 9-6. Các compute primitive khác nhau. Hình lấy cảm hứng từ [Chen et al. (2018)](https://arxiv.org/abs/1802.04799).*

Một chip có thể có hỗn hợp nhiều đơn vị tính toán tối ưu cho các kiểu dữ liệu khác nhau. Ví dụ, GPU truyền thống hỗ trợ phép toán vector, nhưng nhiều GPU hiện đại nay có tensor core tối ưu cho tính toán ma trận và tensor. Trong khi đó, TPU được thiết kế với phép toán tensor làm compute primitive chính. Để vận hành model hiệu quả trên một kiến trúc phần cứng, cần tính đến bố cục bộ nhớ và compute primitive của nó.

Thông số kỹ thuật của một chip chứa nhiều chi tiết có thể hữu ích khi đánh giá chip cho từng use case. Tuy nhiên, các đặc tính chính quan trọng ở mọi use case là năng lực tính toán, dung lượng và bandwidth của bộ nhớ, và mức tiêu thụ điện. Tôi sẽ dùng GPU làm ví dụ để minh họa các đặc tính này.

#### Năng lực tính toán

Năng lực tính toán thường được đo bằng số phép toán chip thực hiện được trong một khoảng thời gian. Metric phổ biến nhất là *FLOP/s*, thường viết là FLOPS, đo số phép toán dấu phẩy động *tối đa (peak)* mỗi giây. Tuy nhiên, trên thực tế rất khó có ứng dụng nào đạt được peak FLOP/s này. Tỉ số giữa FLOP/s thực tế và FLOP/s lý thuyết là một metric *utilization*.

Số phép toán chip thực hiện được mỗi giây phụ thuộc vào numerical precision: precision càng cao, chip thực thi được càng ít phép toán. Hãy nghĩ xem cộng hai số 32 bit thường cần gấp đôi lượng tính toán so với cộng hai số 16 bit. Số phép toán 32 bit chip thực hiện được trong một khoảng thời gian không đúng bằng một nửa số phép toán 16 bit do cách tối ưu khác nhau của các chip. Để xem tổng quan về numerical precision, hãy đọc lại “Numerical Representations”.

Bảng 9-2 cho thấy thông số FLOP/s của các định dạng precision khác nhau trên [chip NVIDIA H100 SXM](https://oreil.ly/bNAOG).

**Bảng 9-2. Thông số FLOP/s của chip NVIDIA H100 SXM.**

| **Numerical precision** | **teraFLOP/s (nghìn tỷ FLOP/s) với sparsity** |
|---|---|
| TF32 Tensor Core (a) | 989 |
| BFLOAT16 Tensor Core | 1.979 |
| FP16 Tensor Core | 1.979 |
| FP8 Tensor Core | 3.958 |

(a) Nhớ lại từ Chương 7 rằng TF32 là định dạng 19 bit, không phải 32 bit.

#### Dung lượng và bandwidth của bộ nhớ

Vì GPU có nhiều core làm việc song song, dữ liệu thường phải được chuyển từ bộ nhớ đến các core này, do đó tốc độ truyền dữ liệu rất quan trọng. Truyền dữ liệu là then chốt khi làm việc với các AI model có ma trận weight lớn và training data. Lượng dữ liệu lớn này cần được di chuyển nhanh để các core luôn bận rộn một cách hiệu quả. Vì vậy, bộ nhớ GPU cần bandwidth cao hơn và latency thấp hơn bộ nhớ CPU, nên bộ nhớ GPU đòi hỏi công nghệ bộ nhớ tiên tiến hơn. Đây là một trong những yếu tố khiến bộ nhớ GPU đắt hơn bộ nhớ CPU.

Cụ thể hơn, CPU thường dùng [DDR SDRAM](https://en.wikipedia.org/wiki/DDR_SDRAM) (Double Data Rate Synchronous Dynamic Random-Access Memory), có cấu trúc 2D. GPU, nhất là loại cao cấp, thường dùng [HBM](https://en.wikipedia.org/wiki/High_Bandwidth_Memory) (high-bandwidth memory), có cấu trúc xếp chồng 3D.[17]

Bộ nhớ của accelerator được đo bằng *dung lượng và bandwidth*. Các con số này cần được đánh giá trong hệ thống mà accelerator là một phần. Một accelerator, chẳng hạn GPU, thường tương tác với ba cấp bộ nhớ, như minh họa trong Hình 9-7:

- **Bộ nhớ CPU (DRAM)**: Accelerator thường được deploy cùng CPU, nhờ đó truy cập được bộ nhớ CPU (còn gọi là system memory, host memory, hay đơn giản là CPU DRAM).

  Bộ nhớ CPU thường có bandwidth thấp nhất trong các loại bộ nhớ này, tốc độ truyền dữ liệu từ 25 GB/s đến 50 GB/s. Dung lượng bộ nhớ CPU rất khác nhau. Laptop trung bình có thể có khoảng 16–64 GB, còn workstation cao cấp có thể có một TB trở lên.

- **High-bandwidth memory (HBM) của GPU**: Đây là bộ nhớ dành riêng cho GPU, đặt gần GPU để truy cập nhanh hơn bộ nhớ CPU.

  HBM cung cấp bandwidth cao hơn đáng kể, tốc độ truyền dữ liệu thường từ 256 GB/s đến hơn 1,5 TB/s. Tốc độ này thiết yếu để xử lý hiệu quả việc truyền dữ liệu lớn và các task throughput cao. GPU tiêu dùng có khoảng 24–80 GB HBM.

- **On-chip SRAM của GPU**: Được tích hợp thẳng vào chip, bộ nhớ này dùng để lưu dữ liệu và chỉ thị được truy cập thường xuyên để truy cập gần như tức thì. Nó gồm cache L1 và L2 làm bằng SRAM, và ở một số kiến trúc còn có cache L3. Các cache này là một phần của bộ nhớ on-chip rộng hơn, vốn còn gồm các thành phần khác như register file và shared memory.

  RAM có tốc độ truyền dữ liệu cực cao, thường vượt 10 TB/s. Dung lượng SRAM của GPU nhỏ, thường 40 MB trở xuống.

![Hình 9-7. Phân cấp bộ nhớ của một AI accelerator. Các con số chỉ để tham khảo. Con số thực tế khác nhau tùy chip.](images/09-inference-optimization/fig-07.png)

*Hình 9-7. Phân cấp bộ nhớ của một AI accelerator. Các con số chỉ để tham khảo. Con số thực tế khác nhau tùy chip.*

Phần lớn việc tối ưu GPU là làm sao tận dụng tối đa hệ phân cấp bộ nhớ này. Tuy nhiên, tính đến thời điểm viết, các framework phổ biến như PyTorch và TensorFlow chưa cho phép kiểm soát chi tiết việc truy cập bộ nhớ. Điều này khiến nhiều nhà nghiên cứu và kỹ sư AI quan tâm đến các ngôn ngữ lập trình GPU như [CUDA](https://en.wikipedia.org/wiki/CUDA) (ban đầu là Compute Unified Device Architecture), [Triton của OpenAI](https://github.com/triton-lang/triton) và [ROCm](https://github.com/ROCm/ROCm) (Radeon Open Compute). Cái sau cùng là giải pháp open source của AMD thay cho CUDA độc quyền của NVIDIA.

#### Mức tiêu thụ điện

Chip dựa vào transistor để tính toán. Mỗi phép tính được thực hiện bằng việc các transistor bật và tắt, cần năng lượng. Một GPU có thể có hàng tỷ transistor: NVIDIA A100 có [54 tỷ](https://oreil.ly/5vRsP) transistor, còn NVIDIA H100 có [80 tỷ](https://en.wikipedia.org/wiki/Hopper_(microarchitecture)). Khi accelerator được dùng hiệu quả, hàng tỷ transistor đổi trạng thái nhanh chóng, tiêu thụ lượng năng lượng lớn và sinh ra lượng nhiệt đáng kể. Lượng nhiệt này cần hệ thống làm mát, cũng tiêu thụ điện, góp thêm vào tổng tiêu thụ năng lượng của data center.

Mức tiêu thụ năng lượng của chip đe dọa gây tác động khủng khiếp đến [môi trường](https://oreil.ly/RqY-3), làm tăng áp lực buộc các công ty đầu tư vào công nghệ [data center xanh](https://en.wikipedia.org/wiki/Green_data_center). Một NVIDIA H100 chạy ở đỉnh trong một năm tiêu thụ khoảng 7.000 kWh. Để so sánh, mức tiêu thụ điện hằng năm trung bình của một hộ gia đình Mỹ là 10.000 kWh. Đó là lý do điện là nút thắt khi scale up compute.[18] Accelerator thường công bố mức tiêu thụ điện dưới dạng *maximum power draw* hoặc metric đại diện *TDP (thermal design power):*

- Maximum power draw cho biết công suất đỉnh chip có thể rút khi đầy tải.
- *TDP* biểu thị lượng nhiệt tối đa mà hệ thống làm mát cần tản khi chip chạy workload điển hình. Tuy không phải phép đo chính xác mức tiêu thụ điện, nó là chỉ dấu về công suất dự kiến. Với CPU và GPU, maximum power draw có thể xấp xỉ 1,1 đến 1,5 lần TDP, dù quan hệ chính xác thay đổi theo kiến trúc và workload.

Nếu chọn nhà cung cấp cloud, bạn không cần lo về làm mát hay điện. Tuy nhiên, các con số này vẫn có thể đáng quan tâm để hiểu tác động của accelerator lên môi trường và tổng nhu cầu điện.

> **Chọn accelerator**
>
> Dùng accelerator nào tùy vào workload của bạn. Nếu workload compute-bound, bạn có thể muốn tìm chip có nhiều FLOP/s hơn. Nếu workload memory-bound, bỏ tiền mua chip có bandwidth cao hơn và nhiều bộ nhớ hơn sẽ giúp bạn dễ thở hơn.
>
> Khi đánh giá nên mua chip nào, có ba câu hỏi chính:
>
> - Phần cứng có chạy được workload của bạn không?
> - Mất bao lâu để chạy?
> - Tốn bao nhiêu?
>
> FLOP/s, dung lượng bộ nhớ và memory bandwidth là ba con số lớn giúp trả lời hai câu đầu. Câu cuối thì đơn giản. Giá của nhà cung cấp cloud thường tính theo mức sử dụng và khá tương đồng giữa các nhà cung cấp. Nếu bạn mua phần cứng, chi phí có thể tính từ giá ban đầu và mức tiêu thụ điện liên tục.

## Inference Optimization

Inference optimization có thể thực hiện ở cấp model, phần cứng hoặc dịch vụ. Để minh họa khác biệt, hãy xét môn bắn cung. Tối ưu cấp model giống như chế tạo mũi tên tốt hơn. Tối ưu cấp phần cứng giống như rèn luyện một cung thủ khỏe và giỏi hơn. Tối ưu cấp dịch vụ giống như tinh chỉnh toàn bộ quá trình bắn, gồm cả cây cung và điều kiện ngắm.

Lý tưởng là tối ưu model về tốc độ và chi phí không làm thay đổi chất lượng model. Tuy nhiên, nhiều kỹ thuật có thể gây suy giảm model. Hình 9-8 cho thấy hiệu năng của cùng các model Llama trên các benchmark khác nhau, do các nhà cung cấp inference service khác nhau phục vụ.

![Hình 9-8. Nhà cung cấp inference service có thể dùng kỹ thuật tối ưu làm thay đổi hành vi model, khiến các nhà cung cấp khác nhau có chất lượng model chênh lệch nhẹ. Thí nghiệm do Cerebras (2024) thực hiện.](images/09-inference-optimization/fig-08.png)

*Hình 9-8. Nhà cung cấp inference service có thể dùng kỹ thuật tối ưu làm thay đổi hành vi model, khiến các nhà cung cấp khác nhau có chất lượng model chênh lệch nhẹ. Thí nghiệm do [Cerebras (2024)](https://oreil.ly/5hFSF) thực hiện.*

Vì thiết kế phần cứng nằm ngoài phạm vi cuốn sách, tôi sẽ bàn các kỹ thuật ở cấp model và dịch vụ. Tuy các kỹ thuật được bàn riêng, hãy nhớ rằng trong production, tối ưu thường bao gồm kỹ thuật ở nhiều hơn một cấp.

### Model Optimization

Tối ưu cấp model nhằm làm model hiệu quả hơn, thường bằng cách sửa chính model, điều này có thể thay đổi hành vi của nó. Tính đến thời điểm viết, nhiều foundation model theo kiến trúc transformer và có một thành phần autoregressive language model. Các model này có ba đặc tính khiến inference tốn tài nguyên: kích thước model, autoregressive decoding và attention mechanism. Hãy bàn các cách tiếp cận để giải quyết những thách thức này.

#### Model compression

Model compression gồm các kỹ thuật giảm kích thước model. Làm model nhỏ hơn cũng có thể làm nó nhanh hơn. Cuốn sách đã bàn hai kỹ thuật model compression: quantization và distillation. Quantization, giảm precision của model để giảm memory footprint và tăng throughput, được bàn trong Chương 7. Model distillation, train một model nhỏ để bắt chước hành vi của model lớn, được bàn trong Chương 8.

Model distillation gợi ý rằng có thể nắm bắt hành vi của model lớn bằng ít parameter hơn. Liệu có phải bên trong model lớn tồn tại một tập con parameter có khả năng nắm bắt hành vi của toàn bộ model? Đây là khái niệm cốt lõi đằng sau pruning.

Pruning, trong bối cảnh neural network, có hai nghĩa. Một là loại bỏ toàn bộ các node của neural network, nghĩa là thay đổi kiến trúc và giảm số parameter. Hai là tìm các parameter ít hữu ích nhất cho dự đoán và đặt chúng về 0. Trong trường hợp này, pruning không giảm tổng số parameter, chỉ giảm số parameter khác 0. Điều này làm model thưa (sparse) hơn, vừa giảm không gian lưu trữ model vừa tăng tốc tính toán.

Model đã prune có thể dùng nguyên trạng hoặc finetune thêm để điều chỉnh các parameter còn lại và khôi phục suy giảm hiệu năng do quá trình pruning. Pruning có thể giúp khám phá các kiến trúc model hứa hẹn ([Liu et al., 2018](https://arxiv.org/abs/1810.05270)). Những kiến trúc đã prune này, nhỏ hơn kiến trúc trước khi prune, cũng có thể được train từ đầu ([Zhu et al., 2017](https://arxiv.org/abs/1710.01878)).

Trong tài liệu, đã có nhiều kết quả pruning đáng khích lệ. Ví dụ, [Frankle and Carbin (2019)](https://oreil.ly/qwlHE) cho thấy các kỹ thuật pruning có thể giảm số parameter khác 0 của một số network đã train hơn 90%, giảm memory footprint và cải thiện tốc độ mà không ảnh hưởng accuracy. Tuy nhiên, trên thực tế, tính đến thời điểm viết, pruning ít phổ biến hơn. Nó khó làm hơn, vì cần hiểu kiến trúc của model gốc, và mức tăng hiệu năng nó đem lại thường ít hơn nhiều so với các cách khác. Pruning cũng tạo ra model thưa, và không phải kiến trúc phần cứng nào cũng được thiết kế để tận dụng độ thưa đó.

*Weight-only quantization cho đến nay là cách phổ biến nhất vì dễ dùng, chạy ngay được với nhiều model và cực kỳ hiệu quả.* Giảm precision của model từ 32 bit xuống 16 bit giảm một nửa memory footprint. Tuy nhiên, chúng ta đã gần giới hạn của quantization: không thể xuống thấp hơn 1 bit mỗi giá trị. Distillation cũng phổ biến vì nó có thể cho ra một model nhỏ hơn mà hành vi tương đương với model lớn hơn nhiều đối với nhu cầu của bạn.

#### Vượt qua nút thắt autoregressive decoding

Như đã bàn trong Chương 2, autoregressive language model sinh hết token này đến token khác. Nếu mất 100 ms để sinh một token, phản hồi 100 token sẽ mất 10 s.[19] Quá trình này không chỉ chậm mà còn đắt. Ở các nhà cung cấp model API, một output token tốn khoảng gấp hai đến bốn lần một input token. Trong một thí nghiệm, Anyscale phát hiện một output token có thể tác động đến latency bằng 100 input token ([Kadous et al., 2023](https://oreil.ly/QYdG8)). Cải thiện quá trình autoregressive generation chỉ một tỉ lệ nhỏ cũng có thể cải thiện đáng kể trải nghiệm người dùng.

Vì lĩnh vực này đang phát triển nhanh, các kỹ thuật mới đang được phát triển để vượt qua nút thắt tưởng chừng không thể vượt này. Có lẽ một ngày nào đó sẽ có các kiến trúc không có nút thắt này. Các kỹ thuật được đề cập ở đây là để minh họa giải pháp có thể trông ra sao, nhưng chúng vẫn đang tiến hóa.

**Speculative decoding**

Speculative decoding (còn gọi là speculative sampling) dùng một model nhanh hơn nhưng yếu hơn để sinh một chuỗi token, sau đó được target model xác minh. Target model là model bạn muốn dùng. Model nhanh hơn gọi là draft model hay proposal model vì nó đề xuất đầu ra nháp.

Hãy hình dung các input token là *x*₁, *x*₂, …, *x*ₜ:

1. Draft model sinh một chuỗi *K* token: *x*ₜ₊₁, *x*ₜ₊₂, …, *x*ₜ₊ₖ.
2. Target model xác minh *K* token này song song.
3. Target model *chấp nhận (accept)* chuỗi con dài nhất các draft token, từ trái sang phải, mà target model đồng ý dùng.
4. Giả sử target model chấp nhận *j* draft token, *x*ₜ₊₁, *x*ₜ₊₂, …, *x*ₜ₊ⱼ. Khi đó target model sinh thêm một token, *x*ₜ₊ⱼ₊₁.

Quá trình quay lại bước 1, với draft model sinh *K* token dựa trên *x*₁, *x*₂, …, *x*ₜ, *x*ₜ₊₁, *x*ₜ₊₂, …, *x*ₜ₊ⱼ. Quá trình này được minh họa trong Hình 9-9.

Nếu không draft token nào được chấp nhận, vòng lặp này chỉ tạo ra một token do target model sinh. Nếu mọi draft token được chấp nhận, vòng lặp tạo ra *K* + 1 token, trong đó *K* do draft model sinh và một do target model.

![Hình 9-9. Draft model sinh một chuỗi K token, và model chính chấp nhận chuỗi con dài nhất mà nó đồng ý. Hình từ bài “Blockwise Parallel Decoding for Deep Autoregressive Models” (Stern et al., 2018).](images/09-inference-optimization/fig-09.png)

*Hình 9-9. Draft model sinh một chuỗi K token, và model chính chấp nhận chuỗi con dài nhất mà nó đồng ý. Hình từ bài “Blockwise Parallel Decoding for Deep Autoregressive Models” ([Stern et al., 2018](https://arxiv.org/abs/1811.03115)).*

Nếu mọi chuỗi draft đều bị từ chối, target model phải sinh toàn bộ phản hồi ngoài việc xác minh nó, có thể làm tăng latency. Tuy nhiên, có thể tránh điều này nhờ ba nhận xét sau:

1. Thời gian target model xác minh một chuỗi token ít hơn thời gian sinh ra nó, vì xác minh song song hóa được còn sinh thì tuần tự. Speculative decoding thực chất biến đặc tính tính toán của decoding thành đặc tính của prefilling.
2. Trong một chuỗi output token, một số token dễ đoán hơn các token khác. Có thể tìm một draft model yếu hơn đủ sức đoán đúng các token dễ này, dẫn đến tỉ lệ chấp nhận draft token cao.
3. Decoding là memory bandwidth-bound, nghĩa là trong quá trình decoding thường có FLOP rảnh có thể dùng để xác minh miễn phí.[20]

Tỉ lệ chấp nhận (acceptance rate) phụ thuộc vào lĩnh vực. Với văn bản theo cấu trúc cụ thể như code, tỉ lệ chấp nhận thường cao hơn. *K* lớn hơn nghĩa là target model phải gọi xác minh ít lần hơn nhưng tỉ lệ chấp nhận draft token thấp. Draft model có thể có kiến trúc bất kỳ, dù lý tưởng là dùng chung vocabulary và tokenizer với target model. Bạn có thể train một draft model riêng hoặc dùng một model yếu hơn có sẵn.

Ví dụ, để tăng tốc decoding của Chinchilla-70B, DeepMind đã train một draft model 4B parameter cùng kiến trúc ([Chen et al., 2023](https://arxiv.org/abs/2302.01318)). Draft model sinh một token nhanh hơn target model tám lần (1,8 ms/token so với 14,1 ms/token). Điều này giảm latency tổng của phản hồi hơn một nửa mà không ảnh hưởng chất lượng phản hồi. Mức tăng tốc tương tự đạt được với T5-XXL ([Laviathan et al., 2022](https://arxiv.org/abs/2211.17192)).

Cách tiếp cận này đang được ưa chuộng vì khá dễ triển khai và không làm thay đổi chất lượng model. Ví dụ, có thể làm được với [50 dòng code PyTorch](https://oreil.ly/IaPOB). Nó đã được tích hợp vào các inference framework phổ biến như [vLLM](https://oreil.ly/uzg1s), [TensorRT-LLM](https://github.com/NVIDIA/TensorRT-LLM) và [llama.cpp](https://github.com/ggerganov/llama.cpp/pull/2926).

**Inference with reference**

Thường thì một phản hồi cần tham chiếu các token trong đầu vào. Ví dụ, nếu bạn hỏi model về một tài liệu đính kèm, model có thể lặp lại nguyên văn một đoạn từ tài liệu. Một ví dụ khác là khi bạn yêu cầu model sửa bug trong một đoạn code, model có thể tái sử dụng phần lớn code gốc với vài thay đổi nhỏ. Thay vì bắt model sinh các token lặp lại này, sao ta không sao chép chúng từ đầu vào để tăng tốc sinh? Đây là ý tưởng cốt lõi của inference with reference.

Inference with reference tương tự speculative decoding, nhưng thay vì dùng model để sinh draft token, nó chọn draft token từ đầu vào. Thách thức chính là phát triển thuật toán xác định đoạn văn bản liên quan nhất trong context ở mỗi bước decoding. Lựa chọn đơn giản nhất là tìm một đoạn văn bản khớp với các token hiện tại.

Khác với speculative decoding, inference with reference không cần thêm model. Tuy nhiên, nó chỉ hữu ích trong các tình huống sinh mà context và đầu ra trùng lặp đáng kể, như trong hệ thống retrieval, coding hoặc hội thoại nhiều turn. Trong bài “Inference with Reference: Lossless Acceleration of Large Language Models” ([Yang et al., 2023](https://arxiv.org/abs/2304.04487)), kỹ thuật này giúp tăng tốc sinh gấp hai lần trong các use case như vậy.

Các ví dụ về cách inference with reference hoạt động được thể hiện trong Hình 9-10.

![Ví dụ thứ nhất về inference with reference](images/09-inference-optimization/fig-10.png)

![Hình 9-10. Hai ví dụ về inference with reference. Các đoạn văn bản được sao chép thành công từ đầu vào có màu đỏ và xanh lá.](images/09-inference-optimization/fig-11.png)

*Hình 9-10. Hai ví dụ về inference with reference. Các đoạn văn bản được sao chép thành công từ đầu vào có màu đỏ và xanh lá. Hình từ Yang et al. (2023). Hình được cấp phép theo CC BY 4.0.*

**Parallel decoding**

Thay vì làm autoregressive generation nhanh hơn bằng draft token, một số kỹ thuật nhằm phá bỏ sự phụ thuộc tuần tự. Cho một chuỗi token có sẵn *x*₁, *x*₂, …, *x*ₜ, các kỹ thuật này cố sinh đồng thời *x*ₜ₊₁, *x*ₜ₊₂, …, *x*ₜ₊ₖ. Nghĩa là model sinh *x*ₜ₊₂ trước khi biết token đứng trước nó là *x*ₜ₊₁.

Cách này có thể hiệu quả vì hiểu biết về chuỗi đã có thường đủ để dự đoán vài token tiếp theo. Ví dụ, với “the cat sits”, không cần biết token tiếp theo là “on”, “under” hay “behind”, bạn vẫn có thể đoán từ sau đó là “the”.

Các token song song có thể do cùng một decoder sinh, như trong Lookahead decoding ([Fu et al., 2024](https://arxiv.org/abs/2402.02057)), hoặc do các decoding head khác nhau, như trong Medusa ([Cai et al., 2024](https://arxiv.org/abs/2401.10774)). Trong Medusa, model gốc được mở rộng thêm nhiều decoding head, mỗi head là một layer neural network nhỏ, sau đó được train để dự đoán một token tương lai ở một vị trí cụ thể. Nếu model gốc được train để dự đoán token tiếp theo *x*ₜ₊₁, head thứ *k* sẽ dự đoán token *x*ₜ₊ₖ₊₁. Các head này được train cùng model gốc, nhưng model gốc bị đóng băng. NVIDIA tuyên bố Medusa giúp tăng tốc sinh token của Llama 3.1 tới 1,9× trên GPU HGX H200 của họ ([Eassa et al., 2024](https://oreil.ly/FWYf5)).

Tuy nhiên, vì các token này không được sinh tuần tự, chúng cần được xác minh để chắc rằng chúng khớp với nhau. Một phần thiết yếu của parallel decoding là xác minh và tích hợp. Lookahead decoding dùng [phương pháp Jacobi](https://en.wikipedia.org/wiki/Jacobi_method)[21] để xác minh các token được sinh, hoạt động như sau:

1. K token tương lai được sinh song song.
2. *K* token này được xác minh về tính mạch lạc và nhất quán với context.
3. Nếu một hay nhiều token không qua xác minh, thay vì gộp cả *K* token tương lai, model chỉ sinh lại hoặc điều chỉnh các token thất bại này.

Model tiếp tục tinh chỉnh các token được sinh cho đến khi tất cả qua xác minh và được tích hợp vào đầu ra cuối cùng. Họ thuật toán parallel decoding này còn được gọi là Jacobi decoding.

Mặt khác, Medusa dùng attention mechanism dạng cây để xác minh và tích hợp token. Mỗi Medusa head tạo ra vài lựa chọn cho mỗi vị trí. Các lựa chọn này sau đó được tổ chức thành cấu trúc dạng cây để chọn tổ hợp hứa hẹn nhất. Quá trình này được minh họa trong Hình 9-11.

![Hình 9-11. Trong Medusa (Cai et al., 2024), mỗi head dự đoán vài lựa chọn cho một vị trí token. Chuỗi hứa hẹn nhất từ các lựa chọn này được chọn. Hình phỏng theo bài báo, được cấp phép theo CC BY 4.0.](images/09-inference-optimization/fig-12.png)

*Hình 9-11. Trong Medusa (Cai et al., 2024), mỗi head dự đoán vài lựa chọn cho một vị trí token. Chuỗi hứa hẹn nhất từ các lựa chọn này được chọn. Hình phỏng theo bài báo, được cấp phép theo CC BY 4.0.*

Tuy viễn cảnh vượt qua được sự phụ thuộc tuần tự rất hấp dẫn, parallel decoding không trực quan, và một số kỹ thuật, như Medusa, có thể khó triển khai.

#### Tối ưu attention mechanism

Nhớ lại từ Chương 2 rằng để sinh token tiếp theo cần key vector và value vector của tất cả token trước đó. Nghĩa là:

- Sinh token *x*ₜ cần key vector và value vector của các token *x*₁, *x*₂, …, *x*ₜ₋₁.
- Sinh token *x*ₜ₊₁ cần key vector và value vector của các token *x*₁, *x*₂, …, *x*ₜ₋₁, *x*ₜ.

Khi sinh token *x*ₜ₊₁, thay vì tính lại key vector và value vector cho các token *x*₁, *x*₂, …, *x*ₜ₋₁, bạn tái sử dụng các vector này từ bước trước. Nghĩa là bạn chỉ cần tính key vector và value vector cho token mới nhất, *x*ₜ. Cache lưu key vector và value vector để tái dùng gọi là KV cache. Các key vector và value vector mới tính sau đó được thêm vào KV cache, như minh họa trong Hình 9-12.

![Hình 9-12. Để tránh tính lại key vector và value vector ở mỗi bước decoding, dùng KV cache lưu các vector này để tái sử dụng.](images/09-inference-optimization/fig-13.png)

*Hình 9-12. Để tránh tính lại key vector và value vector ở mỗi bước decoding, dùng KV cache lưu các vector này để tái sử dụng.*

> **Lưu ý**
>
> KV cache chỉ được dùng khi inference, không dùng khi training. Khi training, vì mọi token trong chuỗi đã biết trước, việc sinh token tiếp theo có thể được tính một lần cho tất cả thay vì tuần tự như khi inference. Vì vậy không cần KV cache.

Vì sinh một token cần tính attention score với mọi token trước đó, số phép tính attention tăng theo hàm mũ với độ dài chuỗi.[22] Trong khi đó, kích thước KV cache tăng tuyến tính theo độ dài chuỗi.

Kích thước KV cache cũng tăng khi batch size lớn hơn. Một bài báo của Google tính rằng với một model 500B+ dùng multi-head attention, batch size 512 và context length 2048, KV cache tổng cộng là 3TB [(Pope et al., 2022)](https://arxiv.org/abs/2211.05102). Con số này gấp ba kích thước weight của model đó.

Kích thước KV cache rốt cuộc bị giới hạn bởi bộ nhớ phần cứng sẵn có, tạo ra nút thắt cho việc chạy các ứng dụng có context dài. Cache lớn cũng mất thời gian để nạp vào bộ nhớ, có thể là vấn đề với các ứng dụng có yêu cầu latency nghiêm ngặt.

Yêu cầu về tính toán và bộ nhớ của attention mechanism là một trong những lý do khiến việc có context dài hơn lại khó đến vậy.

Nhiều kỹ thuật đã được phát triển để làm attention mechanism hiệu quả hơn. Nhìn chung, chúng chia thành ba nhóm: thiết kế lại attention mechanism, tối ưu KV cache, và viết kernel cho tính toán attention.

> **Tính kích thước KV cache**
>
> Bộ nhớ cần cho KV cache, khi không tối ưu gì, được tính như sau:
>
> - 2 × *B* × *S* × *L* × *H* × *M*
> - *B*: batch size
> - *S*: độ dài chuỗi
> - *L*: số transformer layer
> - *H*: model dimension
> - *M*: bộ nhớ cần cho biểu diễn số của cache (ví dụ FP16 hoặc FP32).
>
> Giá trị này có thể trở nên rất lớn khi context length tăng. Ví dụ, LLama 2 13B có 40 layer và model dimension là 5.120. Với batch size 32, độ dài chuỗi 2.048 và 2 byte mỗi giá trị, bộ nhớ cần cho KV cache của nó, khi không tối ưu gì, là 2 × 32 × 2.048 × 40 × 5.120 × 2 = 54 GB.

**Thiết kế lại attention mechanism**

Các kỹ thuật này thay đổi cách attention mechanism hoạt động. Dù giúp tối ưu inference, vì chúng thay đổi trực tiếp kiến trúc model nên chỉ áp dụng được trong khi training hoặc finetuning.

Ví dụ, khi sinh một token mới, thay vì attend tới mọi token trước đó, *local windowed attention* chỉ attend tới một cửa sổ kích thước cố định gồm các token gần đó ([Beltagy et al., 2020](https://arxiv.org/abs/2004.05150v2)). Điều này giảm độ dài chuỗi hiệu dụng xuống bằng một cửa sổ kích thước cố định, giảm cả KV cache lẫn tính toán attention. Nếu độ dài chuỗi trung bình là 10.000 token, attend tới cửa sổ 1.000 token giảm kích thước KV cache 10 lần.

Local windowed attention có thể được đan xen với global attention, trong đó local attention nắm bắt context gần; global attention nắm bắt thông tin đặc thù của task trên toàn tài liệu.

Cả *cross-layer attention* ([Brandon et al., 2024](https://arxiv.org/abs/2405.12981?ref=research.character.ai)) và *multi-query attention* ([Shazeer, 2019](https://arxiv.org/abs/1911.02150?ref=research.character.ai)) đều giảm memory footprint của KV cache bằng cách giảm số cặp key-value. Cross-layer attention chia sẻ key vector và value vector giữa các layer kề nhau. Cho ba layer dùng chung bộ key-value vector nghĩa là giảm KV cache ba lần. Trong khi đó, multi-query attention chia sẻ key-value vector giữa các query head.

*Grouped-query attention* ([Ainslie et al., 2023](https://arxiv.org/abs/2305.13245)) là tổng quát hóa của multi-query attention. Thay vì chỉ dùng một bộ cặp key-value cho mọi query head, grouped-query attention chia các query head thành những nhóm nhỏ hơn và chỉ chia sẻ cặp key-value giữa các query head cùng nhóm. Điều này cho phép cân bằng linh hoạt hơn giữa số query head và số cặp key-value.

Character.AI, một ứng dụng AI chatbot, cho biết cuộc trò chuyện trung bình của họ có lịch sử hội thoại dài [180 message](https://oreil.ly/nLt6A) (2024). Với các chuỗi thường dài như vậy, nút thắt chính của throughput inference là kích thước KV cache. Ba thiết kế attention mechanism, gồm multi-query attention, đan xen local attention và global attention, và cross-layer attention, giúp họ *giảm KV cache hơn 20 lần*. Quan trọng hơn, việc giảm KV cache đáng kể này nghĩa là bộ nhớ không còn là nút thắt với họ khi phục vụ batch size lớn.

**Tối ưu kích thước KV cache**

Cách quản lý KV cache là then chốt để giảm nhẹ nút thắt bộ nhớ khi inference và cho phép batch size lớn hơn, nhất là với các ứng dụng có context dài. Nhiều kỹ thuật đang được tích cực phát triển để giảm và quản lý KV cache.

Một trong những inference framework tăng trưởng nhanh nhất, [vLLM](https://github.com/vllm-project/vllm), trở nên phổ biến nhờ giới thiệu PagedAttention, tối ưu quản lý bộ nhớ bằng cách chia KV cache thành các block không liền kề, giảm phân mảnh và cho phép chia sẻ bộ nhớ linh hoạt để cải thiện hiệu quả phục vụ LLM ([Kwon et al., 2023](https://arxiv.org/abs/2309.06180)).

Các kỹ thuật khác gồm KV cache quantization ([Hooper et al., 2024](https://arxiv.org/abs/2401.18079); [Kang et al., 2024](https://arxiv.org/abs/2403.05527)), adaptive KV cache compression ([Ge et al., 2023](https://arxiv.org/abs/2310.01801)) và selective KV cache ([Liu et al., 2024](https://oreil.ly/ixtBl)).

**Viết kernel cho tính toán attention**

Thay vì đổi thiết kế cơ chế hay tối ưu lưu trữ, cách này xem xét attention score được tính ra sao và tìm cách làm phép tính này hiệu quả hơn. Cách này hiệu quả nhất khi tính đến phần cứng thực thi phép tính. Code được tối ưu cho một chip cụ thể gọi là kernel. Việc viết kernel sẽ được bàn thêm ở phần sau.

Một trong những kernel nổi tiếng nhất được tối ưu cho tính toán attention là [FlashAttention](https://github.com/Dao-AILab/flash-attention) (Dao et al., 2022). Kernel này hợp nhất nhiều phép toán thường dùng trong model dựa trên transformer để chúng chạy nhanh hơn, như trong Hình 9-13.

![Hình 9-13. FlashAttention là kernel hợp nhất một số operator phổ biến. Phỏng theo hình gốc được cấp phép theo BSD 3-Clause.](images/09-inference-optimization/fig-14.png)

*Hình 9-13. FlashAttention là kernel hợp nhất một số operator phổ biến. Phỏng theo hình gốc được cấp phép theo BSD 3-Clause.*

#### Kernel và compiler

Kernel là các đoạn code chuyên biệt được tối ưu cho các hardware accelerator cụ thể, như GPU hay TPU. Chúng thường được viết để thực hiện các routine tính toán nặng cần chạy lặp đi lặp lại, thường song song, nhằm tối đa hóa hiệu năng của các accelerator này.

Các phép toán AI phổ biến, gồm nhân ma trận, tính attention và phép convolution, đều có kernel chuyên biệt để tính toán hiệu quả hơn trên các phần cứng khác nhau.[23]

Viết kernel đòi hỏi hiểu sâu kiến trúc phần cứng bên dưới. Điều này gồm kiến thức về cách hệ phân cấp bộ nhớ được tổ chức (như cache, global memory, shared memory và register) và cách dữ liệu được truy cập, di chuyển giữa các cấp này.

Hơn nữa, kernel thường được viết bằng các ngôn ngữ lập trình cấp thấp như CUDA (cho GPU NVIDIA), Triton (ngôn ngữ do OpenAI phát triển để viết custom kernel) và ROCm (cho GPU AMD). Các ngôn ngữ này cho phép kiểm soát chi tiết việc quản lý thread và truy cập bộ nhớ nhưng cũng khó học hơn các ngôn ngữ mà phần lớn AI engineer quen thuộc, như Python.

Do rào cản gia nhập này, viết kernel từng là thứ ma thuật hắc ám chỉ vài người làm được. Các hãng chip như NVIDIA và AMD thuê kỹ sư tối ưu viết kernel để phần cứng của họ hiệu quả với workload AI, còn các AI framework như PyTorch và TensorFlow thuê kernel engineer để tối ưu framework trên các accelerator khác nhau.

Tuy nhiên, khi nhu cầu inference optimization tăng và accelerator trở nên phổ biến, ngày càng nhiều AI engineer quan tâm đến việc viết kernel. Có nhiều tutorial trực tuyến rất hay về viết kernel. Ở đây tôi đề cập bốn kỹ thuật phổ biến thường dùng để tăng tốc tính toán:

- **Vectorization**: Với một vòng lặp hoặc vòng lặp lồng nhau, thay vì xử lý từng phần tử dữ liệu một, thực thi đồng thời nhiều phần tử dữ liệu liền kề trong bộ nhớ. Điều này giảm latency nhờ giảm thiểu thao tác I/O dữ liệu.
- **Parallelization**: Chia một mảng đầu vào (hoặc mảng n chiều) thành các chunk độc lập có thể xử lý đồng thời trên các core hoặc thread khác nhau, tăng tốc tính toán.
- **Loop tiling**: Tối ưu thứ tự truy cập dữ liệu trong vòng lặp theo bố cục bộ nhớ và cache của phần cứng. Tối ưu này phụ thuộc phần cứng. Một pattern tiling hiệu quả trên CPU có thể không tốt trên GPU.
- **Operator fusion**: Gộp nhiều operator vào một lượt để tránh truy cập bộ nhớ dư thừa. Ví dụ, nếu hai vòng lặp chạy trên cùng một mảng, có thể hợp nhất thành một, giảm số lần đọc ghi dữ liệu.

  Trong khi vectorization, parallelization và loop tiling áp dụng được rộng rãi trên các model khác nhau, operator fusion đòi hỏi hiểu sâu hơn về operator và kiến trúc cụ thể của model. Do đó, operator fusion cần kỹ sư tối ưu để tâm nhiều hơn.

Kernel được tối ưu cho một kiến trúc phần cứng. Nghĩa là mỗi khi có kiến trúc phần cứng mới, cần phát triển kernel mới. Ví dụ, [FlashAttention](https://github.com/Dao-AILab/flash-attention) (Dao et al., 2022) ban đầu được phát triển chủ yếu cho GPU NVIDIA A100. Sau đó, FlashAttention-3 được giới thiệu cho GPU H100 ([Shah et al., 2024](https://arxiv.org/abs/2407.08608)).

Một model script quy định một chuỗi phép toán cần thực hiện để thực thi model đó. Để chạy code này trên một phần cứng, chẳng hạn GPU, nó phải được chuyển sang ngôn ngữ tương thích với phần cứng đó. Quá trình này gọi là *lowering*. Công cụ *lower* code để chạy trên một phần cứng cụ thể gọi là compiler. Compiler là cầu nối giữa các ML model và phần cứng chúng chạy. Trong quá trình lowering, bất cứ khi nào có thể, các phép toán này được chuyển thành kernel chuyên biệt để chạy nhanh hơn trên phần cứng đích.

> **Case study về inference optimization từ PyTorch**
>
> Hình 9-14 cho thấy đội PyTorch cải thiện throughput cho Llama-7B được bao nhiêu qua các bước tối ưu sau ([PyTorch, 2023](https://oreil.ly/_5Nqa)):
>
> 1. Gọi torch.compile để compile model thành các kernel hiệu quả hơn.
> 2. Quantize model weight xuống INT8.
> 3. Quantize tiếp model weight xuống INT4.
> 4. Thêm speculative decoding.

![Hình 9-14. Mức cải thiện throughput nhờ các kỹ thuật tối ưu khác nhau trong PyTorch. Hình từ PyTorch (2023).](images/09-inference-optimization/fig-15.png)

*Hình 9-14. Mức cải thiện throughput nhờ các kỹ thuật tối ưu khác nhau trong PyTorch. Hình từ PyTorch (2023).*

> Thí nghiệm được chạy trên GPU A100 có 80 GB bộ nhớ. Không rõ các bước tối ưu này ảnh hưởng thế nào đến chất lượng đầu ra của model.

Compiler có thể là công cụ độc lập, như [Apache TVM](https://github.com/apache/tvm) và [MLIR](https://mlir.llvm.org/) (Multi-Level Intermediate Representation), hoặc được tích hợp vào các framework ML và inference, như [`torch.compile`](https://oreil.ly/6bjVM) (một tính năng của PyTorch), [XLA](https://en.wikipedia.org/wiki/Accelerated_Linear_Algebra) (Accelerated Linear Algebra, ban đầu do TensorFlow phát triển, có phiên bản open source là [OpenXLA](https://github.com/openxla/xla)), và compiler tích hợp trong [TensorRT](https://github.com/NVIDIA/TensorRT), được tối ưu cho GPU NVIDIA. Các công ty AI có thể có compiler riêng, với các kernel độc quyền được thiết kế để tăng tốc workload của họ.[24]

### Inference Service Optimization

Phần lớn kỹ thuật tối ưu ở cấp dịch vụ tập trung vào quản lý tài nguyên. Với một lượng tài nguyên cố định (compute và bộ nhớ) và workload động (inference request từ người dùng có thể liên quan đến các model khác nhau), mục tiêu là phân bổ tài nguyên hiệu quả cho các workload này để tối ưu latency và chi phí. Khác với nhiều kỹ thuật cấp model, kỹ thuật cấp dịch vụ không sửa model và không nên làm thay đổi chất lượng đầu ra.

#### Batching

Một trong những cách dễ nhất để giảm chi phí là batching. Trong production, inference service của bạn có thể nhận nhiều request cùng lúc. Thay vì xử lý từng request riêng, gộp các request đến gần cùng thời điểm vào một batch có thể làm giảm đáng kể throughput của dịch vụ. Nếu xử lý riêng từng request giống như mỗi người tự lái xe, thì batching giống như đưa họ lên chung một chiếc xe buýt. Xe buýt chở được nhiều người hơn, nhưng cũng có thể khiến hành trình của mỗi người lâu hơn. Tuy nhiên, nếu làm khéo, ảnh hưởng đến latency có thể rất nhỏ.

Ba kỹ thuật batching chính là: static batching, dynamic batching và continuous batching.

Kỹ thuật batching đơn giản nhất là *static batching*. Dịch vụ gom một số lượng đầu vào cố định thành một batch. Nó giống như chiếc xe buýt chờ đầy ghế mới khởi hành. Nhược điểm của static batching là mọi request phải chờ batch đầy mới được thực thi. Do đó request đầu tiên trong batch bị trì hoãn đến khi request cuối cùng của batch tới, bất kể request cuối đến muộn thế nào.

Còn *dynamic batching* đặt một cửa sổ thời gian tối đa cho mỗi batch. Nếu batch size là bốn và cửa sổ là 100 ms, server xử lý batch khi có đủ bốn request hoặc khi đã qua 100 ms, tùy điều nào đến trước. Nó giống như xe buýt chạy theo lịch cố định hoặc khi đã đầy. Cách này giữ latency trong tầm kiểm soát, nên các request đến trước không bị các request đến sau giữ chân. Mặt trái là batch không phải lúc nào cũng đầy khi được xử lý, có thể dẫn đến lãng phí compute. Static batching và dynamic batching được minh họa trong Hình 9-15.

![Hình 9-15. Dynamic batching giữ latency trong tầm kiểm soát nhưng có thể kém hiệu quả về compute.](images/09-inference-optimization/fig-16.png)

*Hình 9-15. Dynamic batching giữ latency trong tầm kiểm soát nhưng có thể kém hiệu quả về compute.*

Trong các cài đặt batching naive, mọi request trong batch phải hoàn thành thì phản hồi của chúng mới được trả về. Với LLM, một số request có thể mất lâu hơn nhiều so với request khác. Nếu một request trong batch chỉ sinh 10 response token còn request khác sinh 1.000 response token, phản hồi ngắn phải chờ phản hồi dài xong mới được trả cho người dùng. Điều này gây latency không cần thiết cho các request ngắn.

*Continuous batching* cho phép trả phản hồi trong batch về cho người dùng ngay khi chúng hoàn thành. Nó hoạt động bằng cách gộp có chọn lọc các phép toán sao cho việc sinh một phản hồi không giữ chân phản hồi khác, như được giới thiệu trong bài báo Orca ([Yu et al., 2022](https://oreil.ly/SJ7Mb)). Sau khi một request trong batch hoàn thành và phản hồi được trả về, dịch vụ có thể thêm request khác vào batch thế chỗ, làm cho việc batching liên tục. Nó giống như xe buýt sau khi trả một khách có thể đón ngay khách khác để tối đa hóa tỉ lệ lấp đầy. Continuous batching, còn gọi là [*in-flight batching*](https://oreil.ly/DlIPs), được minh họa trong Hình 9-16.

![Hình 9-16. Với continuous batching, các phản hồi đã hoàn thành có thể được trả ngay cho người dùng, và request mới được xử lý thế chỗ.](images/09-inference-optimization/fig-17.png)

*Hình 9-16. Với continuous batching, các phản hồi đã hoàn thành có thể được trả ngay cho người dùng, và request mới được xử lý thế chỗ.*

#### Tách prefill và decode

LLM inference gồm hai bước: prefill và decode. Vì prefill là compute-bound còn decode là memory bandwidth-bound, dùng cùng một máy cho cả hai có thể khiến chúng tranh giành tài nguyên kém hiệu quả và làm chậm đáng kể cả TTFT lẫn TPOT. Hãy hình dung một GPU đã đang xử lý prefilling và decoding gần mức năng lực tính toán tối đa. Nó có thể xử lý thêm một công việc ít tính toán như decoding. Tuy nhiên, thêm một truy vấn mới vào GPU này nghĩa là đưa vào một công việc prefilling cùng một công việc decoding. Riêng công việc prefilling này có thể rút cạn tài nguyên tính toán của các công việc decoding đang chạy, làm chậm TPOT của các request đó.

Một kỹ thuật tối ưu phổ biến cho inference server là tách rời (disaggregate) prefill và decode. “DistServe” ([Zhong et al., 2024](https://arxiv.org/html/2401.09670v1)) và “Inference Without Interference” ([Hu et al., 2024](https://arxiv.org/abs/2401.11181)) cho thấy với nhiều LLM và ứng dụng phổ biến, gán phép toán prefill và decode cho các instance khác nhau (ví dụ các GPU khác nhau) có thể tăng đáng kể lượng request được xử lý mà vẫn đáp ứng yêu cầu latency. Dù việc tách rời đòi hỏi chuyển trạng thái trung gian từ prefill instance sang decode instance, bài báo cho thấy chi phí truyền thông không đáng kể trong các GPU cluster hiện đại có kết nối bandwidth cao như [NVLink](https://en.wikipedia.org/wiki/NVLink) trong một node.

Tỉ lệ prefill instance trên decode instance phụ thuộc vào nhiều yếu tố, như đặc tính workload (ví dụ đầu vào dài hơn cần nhiều compute prefill hơn) và yêu cầu latency (ví dụ bạn muốn TTFT hay TPOT thấp hơn). Ví dụ, nếu chuỗi đầu vào thường dài và bạn muốn ưu tiên TTFT, tỉ lệ này có thể từ 2:1 đến 4:1. Nếu chuỗi đầu vào ngắn và bạn muốn ưu tiên TPOT, tỉ lệ có thể là 1:2 đến 1:1.[25]

#### Prompt caching

Nhiều prompt trong một ứng dụng có các đoạn văn bản trùng nhau. Prompt cache lưu các đoạn trùng này để tái dùng, nên bạn chỉ cần xử lý chúng một lần. Một đoạn văn bản trùng phổ biến giữa các prompt là system prompt. Không có prompt cache, model phải xử lý system prompt ở mỗi truy vấn. Có prompt cache, system prompt chỉ cần xử lý một lần cho truy vấn đầu tiên.

Prompt caching hữu ích cho các truy vấn liên quan đến tài liệu dài. Ví dụ, nếu nhiều truy vấn của người dùng cùng liên quan đến một tài liệu dài (như một cuốn sách hay một codebase), tài liệu dài này có thể được cache để tái dùng giữa các truy vấn. Nó cũng hữu ích với hội thoại dài khi việc xử lý các message trước có thể được cache và tái dùng khi dự đoán các message sau.

Hình 9-17 minh họa prompt cache. Nó còn được gọi là context cache hoặc prefix cache.

![Hình 9-17. Với prompt cache, các đoạn trùng nhau trong các prompt khác nhau có thể được cache và tái sử dụng.](images/09-inference-optimization/fig-18.png)

*Hình 9-17. Với prompt cache, các đoạn trùng nhau trong các prompt khác nhau có thể được cache và tái sử dụng.*

Với ứng dụng có system prompt dài, prompt caching có thể giảm đáng kể cả latency lẫn chi phí. Nếu system prompt dài 1.000 token và ứng dụng tạo một triệu lượt gọi model API mỗi ngày, prompt cache sẽ giúp bạn khỏi phải xử lý khoảng một tỷ input token lặp lại mỗi ngày! Tuy nhiên, điều này không hoàn toàn miễn phí. Giống KV cache, prompt cache có thể khá lớn và chiếm bộ nhớ. Trừ khi bạn dùng model API có sẵn chức năng này, việc triển khai prompt caching có thể đòi hỏi nhiều công sức kỹ thuật.

Kể từ khi được [Gim et al.](https://oreil.ly/Pd6Pk) giới thiệu tháng 11 năm 2023, prompt cache đã nhanh chóng được đưa vào các model API. Tính đến thời điểm viết, Google Gemini cung cấp [chức năng](https://oreil.ly/pIHkL) này, với input token đã cache được giảm 75% so với input token thường, nhưng bạn phải trả thêm phí lưu cache (tại thời điểm viết là $1,00 cho một triệu token mỗi giờ). Anthropic cung cấp [prompt caching](https://oreil.ly/8rtsF) hứa hẹn tiết kiệm tới 90% chi phí (context được cache càng dài thì tiết kiệm càng nhiều) và giảm tới 75% latency. Tác động của prompt caching lên chi phí và latency ở các tình huống khác nhau được trình bày trong Bảng 9-3.[26]

**Bảng 9-3. Chi phí và latency giảm được nhờ prompt caching. Thông tin từ Anthropic (2024).**

| **Use case** | **Latency không cache (time to first token)** | **Latency có cache (time to first token)** | **Giảm chi phí** |
|---|---|---|---|
| Chat với một cuốn sách (prompt 100.000 token được cache) | 11.5 s | 2.4 s (–79%) | –90% |
| Many-shot prompting (prompt 10.000 token) | 1.6 s | 1.1 s (–31%) | –86% |
| Hội thoại nhiều turn (cuộc trò chuyện 10 turn với system prompt dài) | ~10 s | ~2.5 s (–75%) | –53% |

#### Parallelism

Accelerator được thiết kế để xử lý song song, và các chiến lược parallelism là xương sống của high-performance computing. Nhiều chiến lược song song hóa mới đang được phát triển. Phần này chỉ đề cập một vài trong số đó để tham khảo. Hai họ chiến lược song song hóa áp dụng được cho mọi model là data parallelism và model parallelism. Một họ chiến lược áp dụng riêng cho LLM là context parallelism và sequence parallelism. Một kỹ thuật tối ưu có thể bao gồm nhiều chiến lược parallelism.

*Replica parallelism* là chiến lược dễ triển khai nhất. Nó chỉ đơn giản tạo nhiều replica của model bạn muốn phục vụ.[27] Nhiều replica hơn cho phép xử lý nhiều request hơn cùng lúc, có thể phải trả giá bằng việc dùng nhiều chip hơn. Việc xếp các model có kích thước khác nhau lên các chip khác nhau là bài toán bin-packing, có thể phức tạp dần khi có nhiều model hơn, nhiều replica hơn và nhiều chip hơn.

Giả sử bạn có một hỗn hợp các model kích thước khác nhau (ví dụ 8B, 13B, 34B và 70B parameter) và có các GPU dung lượng bộ nhớ khác nhau (ví dụ 24 GB, 40 GB, 48 GB và 80 GB). Để đơn giản, giả sử mọi model cùng precision, 8 bit:

- Nếu có số chip cố định, bạn cần quyết định tạo bao nhiêu replica cho mỗi model và dùng GPU nào cho mỗi replica để tối đa hóa các metric. Ví dụ, nên đặt ba model 13B lên một GPU 40 GB, hay dành GPU này cho một model 34B?
- Nếu có số model replica cố định, bạn cần quyết định mua chip nào để giảm thiểu chi phí. Tuy nhiên, tình huống này hiếm xảy ra.

Thường thì model lớn đến mức không vừa một máy. *Model parallelism* là việc chia cùng một model ra nhiều máy. Xếp model lên chip có thể trở thành bài toán còn phức tạp hơn khi có model parallelism.

Có vài cách chia model. Cách phổ biến nhất cho inference là *tensor parallelism*, còn gọi là *intra-operator parallelism*. Inference gồm một chuỗi operator trên tensor nhiều chiều, như phép nhân ma trận. Trong cách này, các tensor tham gia một operator được phân hoạch ra nhiều thiết bị, thực chất là chia operator thành các phần nhỏ hơn để chạy song song, nhờ đó tăng tốc tính toán. Ví dụ, khi nhân hai ma trận, bạn có thể chia một trong hai ma trận theo cột, như trong Hình 9-18.

Tensor parallelism đem lại hai lợi ích. Một là cho phép phục vụ các model lớn không vừa một máy. Hai là giảm latency. Tuy nhiên, lợi ích về latency có thể bị giảm do chi phí truyền thông tăng thêm.

![Hình 9-18. Tensor parallelism áp dụng cho phép nhân ma trận.](images/09-inference-optimization/fig-19.png)

*Hình 9-18. Tensor parallelism áp dụng cho phép nhân ma trận.*

Một cách khác để chia model là *pipeline parallelism*, chia tính toán của model thành các stage riêng và gán mỗi stage cho một thiết bị khác nhau. Khi dữ liệu chảy qua model, mỗi stage xử lý một phần trong khi các stage khác xử lý các phần tiếp theo, cho phép tính toán chồng lấp. Hình 9-19 cho thấy pipeline parallelism trên bốn máy.

![Hình 9-19. Pipeline parallelism cho phép các phần của model đã chia được thực thi song song.](images/09-inference-optimization/fig-20.png)

*Hình 9-19. Pipeline parallelism cho phép các phần của model đã chia được thực thi song song.*

Hình 9-19 cho thấy một batch có thể được chia thành các micro-batch nhỏ hơn. Sau khi một micro-batch được xử lý trên một máy, đầu ra của nó được chuyển sang phần tiếp theo của model trên máy kế tiếp.

Tuy pipeline parallelism cho phép phục vụ model lớn trên nhiều máy, nó làm tăng tổng latency của mỗi request do truyền thông thêm giữa các stage của pipeline. Vì vậy, với ứng dụng có yêu cầu latency nghiêm ngặt, người ta thường tránh pipeline parallelism và chọn replica parallelism. Tuy nhiên, pipeline parallelism được dùng phổ biến trong training vì có thể giúp tăng throughput.

Hai kỹ thuật ít phổ biến hơn nhưng đáng nhắc qua để minh họa sự đa dạng của các kỹ thuật là *context parallelism* và *sequence parallelism*. Cả hai được phát triển để xử lý chuỗi đầu vào dài hiệu quả hơn, gồm context parallelism và sequence parallelism.

Trong [*context parallelism*](https://oreil.ly/On2-B), bản thân chuỗi đầu vào được chia ra các thiết bị khác nhau để xử lý riêng. Ví dụ, nửa đầu của đầu vào được xử lý trên máy 1 và nửa sau trên máy 2.

Trong *sequence parallelism*, các operator cần cho toàn bộ đầu vào được chia ra các máy. Ví dụ, nếu đầu vào cần cả tính attention và feedforward, attention có thể được xử lý trên máy 1 còn feedforward trên máy 2.

## Tóm tắt

Khả năng sử dụng của một model phụ thuộc nhiều vào chi phí và latency inference của nó. Inference rẻ hơn khiến các quyết định dùng AI dễ chi trả hơn, còn inference nhanh hơn cho phép tích hợp AI vào nhiều ứng dụng hơn. Với tác động tiềm năng to lớn của inference optimization, nó đã thu hút nhiều người tài liên tục nghĩ ra các cách tiếp cận sáng tạo.

Trước khi làm mọi thứ hiệu quả hơn, ta cần hiểu hiệu quả được đo thế nào. Chương này bắt đầu bằng các metric hiệu quả phổ biến cho latency, throughput và utilization. Với inference dựa trên language model, latency có thể tách thành time to first token (TTFT), chịu ảnh hưởng của giai đoạn prefilling, và time per output token (TPOT), chịu ảnh hưởng của giai đoạn decoding. Metric throughput liên quan trực tiếp đến chi phí. Có trade-off giữa latency và throughput. Bạn có thể giảm chi phí nếu chấp nhận latency cao hơn, còn giảm latency thường kéo theo tăng chi phí.

Model chạy hiệu quả đến đâu phụ thuộc vào phần cứng nó chạy. Vì lý do đó, chương này cũng điểm qua phần cứng AI và những gì cần để tối ưu model trên các accelerator khác nhau.

Chương tiếp tục với các kỹ thuật inference optimization khác nhau. Vì đã có sẵn model API, phần lớn người phát triển ứng dụng sẽ dùng các API này với tối ưu tích hợp sẵn thay vì tự triển khai các kỹ thuật này. Tuy chúng có thể không liên quan đến mọi người phát triển ứng dụng, tôi tin rằng hiểu có những kỹ thuật nào khả thi sẽ giúp ích cho việc đánh giá hiệu quả của các model API.

Chương này cũng tập trung vào tối ưu ở cấp model và cấp inference service. Tối ưu cấp model thường đòi hỏi thay đổi chính model, có thể làm hành vi model thay đổi. Trong khi đó, tối ưu cấp inference service thường giữ nguyên model và chỉ thay đổi cách phục vụ nó.

Các kỹ thuật cấp model gồm các kỹ thuật không phụ thuộc model (model-agnostic) như quantization và distillation. Các kiến trúc model khác nhau cần tối ưu riêng. Ví dụ, vì một nút thắt then chốt của transformer model nằm ở attention mechanism, nhiều kỹ thuật tối ưu nhằm làm attention hiệu quả hơn, gồm quản lý KV cache và viết attention kernel. Một nút thắt lớn của autoregressive language model nằm ở quá trình autoregressive decoding, do đó cũng có nhiều kỹ thuật được phát triển để giải quyết nó.

Các kỹ thuật cấp inference service gồm nhiều chiến lược batching và parallelism. Cũng có các kỹ thuật phát triển riêng cho autoregressive language model, gồm tách prefilling/decoding và prompt caching.

Việc chọn kỹ thuật tối ưu tùy vào workload của bạn. Ví dụ, KV caching quan trọng hơn nhiều với workload có context dài so với context ngắn. Trong khi đó, prompt caching là then chốt với workload có các đoạn prompt dài trùng nhau hoặc hội thoại nhiều turn. Lựa chọn cũng tùy vào yêu cầu hiệu năng. Chẳng hạn, nếu latency thấp được ưu tiên hơn chi phí, bạn có thể muốn scale up replica parallelism. Tuy nhiều replica hơn đòi hỏi thêm máy, mỗi máy xử lý ít request hơn, cho phép phân bổ nhiều tài nguyên hơn cho mỗi request, nhờ đó cải thiện thời gian phản hồi.

Tuy nhiên, qua nhiều use case, các kỹ thuật có tác động lớn nhất thường là quantization (nhìn chung hiệu quả trên nhiều model), tensor parallelism (vừa giảm latency vừa cho phép phục vụ model lớn hơn), replica parallelism (tương đối đơn giản để triển khai) và tối ưu attention mechanism (có thể tăng tốc đáng kể transformer model).

Inference optimization khép lại danh sách các kỹ thuật adaptation model được đề cập trong cuốn sách này. Chương tiếp theo sẽ khám phá cách tích hợp các kỹ thuật này thành một hệ thống gắn kết.

**Chú thích**

[1] Như đã bàn trong Chương 7, inference gồm forward pass còn training gồm cả forward pass lẫn backward pass.

[2] Một người bạn, Mark Saroufim, chỉ cho tôi một quan hệ thú vị giữa chi phí training và chi phí inference của model. Hãy hình dung bạn là nhà cung cấp model. Gọi *T* là tổng chi phí training, *p* là giá bạn thu cho mỗi lượt inference, và *N* là số lượt gọi inference bạn bán được. Phát triển một model chỉ hợp lý nếu số tiền thu hồi được từ inference của model lớn hơn chi phí training, tức *T* <= *p* × *N*. Model được dùng trong production càng nhiều thì nhà cung cấp model càng giảm được chi phí inference. Tuy nhiên, điều này không áp dụng cho các nhà cung cấp API bên thứ ba bán lượt gọi inference trên open source model.

[3] Theo kinh nghiệm cá nhân, tôi thấy người đến từ nền tảng hệ thống (ví dụ kỹ sư tối ưu và kỹ sư GPU) dùng *memory-bound* để chỉ *bandwidth-bound*, còn người đến từ nền tảng AI (ví dụ ML engineer và AI engineer) dùng memory-bound để chỉ bị giới hạn bởi dung lượng bộ nhớ.

[4] Bài báo Roofline dùng thuật ngữ memory-bound để chỉ memory-bandwidth bound.

[5] Prefilling thực chất nạp KV cache ban đầu cho transformer model.

[6] Nếu bạn vận hành inference service, tách inference API thành online và batch có thể giúp bạn ưu tiên latency cho các request mà latency quan trọng nhất. Giả sử inference server chỉ phục vụ được tối đa X request/giây mà không suy giảm latency, bạn phải phục vụ Y request/giây, và Y lớn hơn X. Trong thế giới lý tưởng, người dùng có request ít khẩn cấp có thể gửi chúng tới batch API, để dịch vụ của bạn tập trung xử lý các request online API trước.

[7] Như đã bàn trong “Prompt caching”, việc biết trước system prompt của một ứng dụng là phổ biến. Chỉ các truy vấn cụ thể của người dùng mới khó đoán.

[8] Trong những ngày đầu của chatbot, một số người phàn nàn chatbot trả lời quá nhanh, có vẻ không tự nhiên. Xem [“Lufthansa Delays Chatbot’s Responses to Make It More ‘Human’”](https://oreil.ly/jD5Pj) (Ry Crozier, iTnews, tháng 5 năm 2017). Tuy nhiên, khi người ta quen hơn với chatbot, điều này không còn đúng.

[9] Time between tokens (TBT) được [LinkedIn](https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product?_l=en_US) dùng còn inter-token latency (ITL) được [NVIDIA](https://oreil.ly/zHsb8) dùng.

[10] Một thí nghiệm của Anyscale cho thấy 100 input token có tác động đến latency tổng xấp xỉ bằng một output token.

[11] Người ta đã quan tâm đến FLOP/s utilization từ lâu, nhưng thuật ngữ MFU được giới thiệu trong bài báo PaLM ([Chowdhery et al., 2022](https://arxiv.org/abs/2204.02311)).

[12] Các hãng chip cũng có thể đang làm điều tôi gọi là *peak FLOP/s hacking*. Tức là chạy thí nghiệm trong một số điều kiện nhất định, chẳng hạn dùng ma trận thưa với hình dạng cụ thể, để tăng peak FLOP/s của mình. Con số peak FLOP/s cao hơn làm chip hấp dẫn hơn, nhưng người dùng có thể khó đạt được MFU cao hơn.

[13] Vào những năm 1960, máy tính chỉ chạy được neural network một layer, có năng lực rất hạn chế. Trong cuốn sách nổi tiếng năm 1969 [*Perceptrons: An Introduction to Computational Geometry*](https://en.wikipedia.org/wiki/Perceptrons_(book)) (MIT Press), hai người tiên phong AI, Marvin Minsky và Seymour Papert, lập luận rằng neural network có hidden layer vẫn chẳng làm được mấy. Nguyên văn họ viết: “Virtually nothing is known about the computational capabilities of this latter kind of machine. We believe that it can do little more than can a low order perceptron.” Khi đó không có đủ sức tính toán để phản bác lập luận này, và nhiều người trích dẫn nó như lý do chính khiến nguồn tài trợ AI cạn kiệt trong những năm 1970.

[14] Đã có những thảo luận về việc [đổi tên GPU](https://oreil.ly/mRNCP) vì nó được dùng cho nhiều thứ hơn đồ họa (Jon Peddie, “Chasing Pixels,” tháng 7 năm 2018). Jensen Huang, CEO của NVIDIA, nói trong một [cuộc phỏng vấn](https://oreil.ly/iK0tN) (*Stratechery*, tháng 3 năm 2022) rằng khi GPU cất cánh và họ thêm nhiều năng lực cho nó, họ đã cân nhắc đổi sang tên tổng quát hơn như GPGPU (general-purpose GPU) hoặc XGU. Họ quyết định không đổi vì cho rằng người mua GPU sẽ đủ thông minh để biết GPU dùng được vào việc gì, vượt ra ngoài cái tên của nó.

[15] Phép nhân ma trận, được gọi thân mật là matmul, ước tính chiếm hơn 90% tổng số phép toán dấu phẩy động trong một neural network, theo [“Data Movement Is All You Need: A Case Study on Optimizing Transformers”](https://arxiv.org/abs/2007.00072) (Ivanov et al., *arXiv*, v3, November 2021) và [“Scalable MatMul-free Language Modeling”](https://arxiv.org/abs/1802.04799) (Zhu et al., *arXiv*, June 2024).

[16] Tuy chip có thể được phát triển để chạy một kiến trúc model, kiến trúc model cũng có thể được phát triển để tận dụng tối đa một chip. Ví dụ, transformer ban đầu được Google thiết kế để [chạy nhanh trên TPU](https://oreil.ly/y45q6) và mãi sau mới được tối ưu trên GPU.

[17] GPU cấp thấp đến trung cấp có thể dùng bộ nhớ [GDDR](https://en.wikipedia.org/wiki/GDDR_SDRAM) (Graphics Double Data Rate).

[18] Một thách thức lớn khi xây data center với hàng chục nghìn GPU là tìm được địa điểm bảo đảm đủ điện. Xây data center quy mô lớn đòi hỏi xoay xở với các ràng buộc về nguồn điện, tốc độ và địa chính trị. Ví dụ, vùng hẻo lánh có thể có điện rẻ hơn nhưng làm tăng latency mạng, khiến data center kém hấp dẫn với các use case có yêu cầu latency khắt khe như inference.

[19] Mỗi bước sinh token đòi hỏi chuyển toàn bộ parameter của model từ high-bandwidth memory của accelerator đến các đơn vị tính toán. Điều này khiến thao tác này tốn bandwidth. Vì model chỉ tạo được một token mỗi lần, quá trình chỉ tiêu thụ một lượng nhỏ FLOP/s, dẫn đến kém hiệu quả về tính toán.

[20] Điều này cũng nghĩa là nếu MFU của bạn đã tối đa, speculative decoding ít có ý nghĩa hơn.

[21] Phương pháp Jacobi là thuật toán lặp trong đó nhiều phần của lời giải có thể được cập nhật đồng thời và độc lập.

[22] Số phép tính attention của một autoregressive model là *O*(*n*²).

[23] Phép convolution thường dùng trong các model sinh ảnh như Stable Diffusion.

[24] Nhiều công ty coi kernel của mình là bí mật thương mại. Có các kernel cho phép chạy model nhanh hơn và rẻ hơn đối thủ là một lợi thế cạnh tranh.

[25] Các bài nói có nhắc đến tỉ lệ prefill/decode instance gồm [“Llama Inference at Meta”](https://oreil.ly/eMQ_P) (Meta, 2024).

[26] Tuy llama.cpp cũng có [prompt caching](https://github.com/ggerganov/llama.cpp/blob/master/examples/main/README.md#prompt-caching), tính đến thời điểm viết có vẻ nó chỉ cache toàn bộ prompt và chỉ hoạt động cho các truy vấn trong cùng phiên chat. Tài liệu của nó hạn chế, nhưng theo tôi đoán khi đọc code thì trong một cuộc hội thoại dài, nó cache các message trước và chỉ xử lý message mới nhất.

[27] Khi training, kỹ thuật tương tự được gọi là data parallelism.
