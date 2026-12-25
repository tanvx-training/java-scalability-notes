# Chương 6. RAG và Agents

Để giải một task, model cần cả chỉ dẫn về cách làm lẫn thông tin cần thiết để làm việc đó. Giống như con người dễ trả lời sai hơn khi thiếu thông tin, các AI model cũng dễ mắc lỗi và hallucinate hơn khi thiếu context. Với một ứng dụng nhất định, chỉ dẫn cho model là chung cho mọi truy vấn, còn context thì riêng cho từng truy vấn. Chương trước đã bàn về cách viết chỉ dẫn tốt cho model. Chương này tập trung vào cách xây dựng context phù hợp cho từng truy vấn.

Hai pattern chủ đạo để xây dựng context là RAG, tức retrieval-augmented generation, và agent. Pattern RAG cho phép model truy xuất thông tin liên quan từ các nguồn dữ liệu bên ngoài. Pattern agentic cho phép model dùng các công cụ như tìm kiếm web và news API để thu thập thông tin.

Trong khi pattern RAG chủ yếu dùng để xây dựng context, pattern agentic có thể làm được nhiều hơn thế. Các công cụ bên ngoài có thể giúp model khắc phục thiếu sót và mở rộng khả năng. Quan trọng nhất, chúng cho model khả năng tương tác trực tiếp với thế giới, nhờ đó có thể tự động hóa nhiều khía cạnh trong đời sống của chúng ta.

Cả hai pattern RAG và agentic đều hấp dẫn vì những khả năng mà chúng đem lại cho các model vốn đã mạnh. Trong thời gian ngắn, chúng đã chiếm được trí tưởng tượng của cộng đồng, dẫn đến những demo và sản phẩm đáng kinh ngạc, khiến nhiều người tin rằng đây là tương lai. Chương này sẽ đi vào chi tiết từng pattern, cách chúng hoạt động và điều gì khiến chúng hứa hẹn đến vậy.

## RAG

RAG là kỹ thuật tăng cường khả năng sinh của model bằng cách truy xuất thông tin liên quan từ các nguồn bộ nhớ bên ngoài. Nguồn bộ nhớ bên ngoài có thể là cơ sở dữ liệu nội bộ, các phiên chat trước đó của người dùng, hoặc internet.

Pattern *retrieve-then-generate* (truy xuất rồi sinh) được giới thiệu lần đầu trong “Reading Wikipedia to Answer Open-Domain Questions” ([Chen et al., 2017](https://arxiv.org/abs/1704.00051)). Trong công trình này, trước tiên hệ thống truy xuất năm trang Wikipedia liên quan nhất đến một câu hỏi, sau đó một model[1] dùng, hay đọc, thông tin trong các trang đó để sinh câu trả lời, như minh họa trong Hình 6-1.

![Hình 6-1. Pattern retrieve-then-generate. Model được gọi là document reader.](images/06-rag-and-agents/fig-01.png)

*Hình 6-1. Pattern retrieve-then-generate. Model được gọi là document reader.*

Thuật ngữ retrieval-augmented generation được đặt ra trong “Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks” ([Lewis et al., 2020](https://arxiv.org/abs/2005.11401)). Bài báo đề xuất RAG như một giải pháp cho các task đòi hỏi nhiều kiến thức, khi không thể đưa trực tiếp toàn bộ kiến thức sẵn có vào model. Với RAG, chỉ những thông tin liên quan nhất đến truy vấn, do retriever xác định, mới được truy xuất và đưa vào model. Lewis et al. nhận thấy việc được tiếp cận thông tin liên quan có thể giúp model sinh câu trả lời chi tiết hơn đồng thời giảm hallucination.[2]

Ví dụ, với truy vấn “Máy fancy-printer-A300 của Acme có in được 100pps không?”, model sẽ trả lời tốt hơn nếu được cung cấp thông số kỹ thuật của fancy-printer-A300.[3]

Bạn có thể xem RAG là kỹ thuật xây dựng context riêng cho từng truy vấn, thay vì dùng cùng một context cho mọi truy vấn. Điều này giúp quản lý dữ liệu người dùng, vì nó cho phép bạn chỉ đưa dữ liệu riêng của một người dùng vào những truy vấn liên quan đến người dùng đó.

Xây dựng context cho foundation model tương đương với feature engineering cho các model ML cổ điển. Chúng phục vụ cùng một mục đích: cung cấp cho model thông tin cần thiết để xử lý đầu vào.

Trong những ngày đầu của foundation model, RAG nổi lên như một trong những pattern phổ biến nhất. Mục đích chính của nó là vượt qua giới hạn context của model. Nhiều người cho rằng một context đủ dài sẽ là dấu chấm hết cho RAG. Tôi không nghĩ vậy. Thứ nhất, dù context length của model dài đến đâu, vẫn sẽ có những ứng dụng cần context dài hơn thế. Xét cho cùng, lượng dữ liệu sẵn có chỉ tăng theo thời gian. Người ta tạo và thêm dữ liệu mới nhưng hiếm khi xóa dữ liệu. Context length đang tăng nhanh, nhưng không đủ nhanh để đáp ứng nhu cầu dữ liệu của những ứng dụng bất kỳ.[4]

Thứ hai, một model xử lý được context dài chưa chắc đã dùng context đó tốt, như đã bàn trong phần “Context Length và Context Efficiency”. Context càng dài, model càng dễ tập trung vào sai chỗ trong context. Mỗi context token thêm vào đều tốn thêm chi phí và có thể làm tăng latency. RAG cho phép model chỉ dùng những thông tin liên quan nhất cho từng truy vấn, giảm số input token trong khi có thể nâng cao hiệu năng của model.

Những nỗ lực mở rộng context length đang diễn ra song song với những nỗ lực giúp model dùng context hiệu quả hơn. Tôi sẽ không ngạc nhiên nếu một nhà cung cấp model tích hợp một cơ chế kiểu retrieval hoặc kiểu attention để giúp model chọn ra những phần nổi bật nhất của context để sử dụng.

> **Lưu ý**
>
> Anthropic gợi ý rằng với các model Claude, nếu “knowledge base của bạn nhỏ hơn 200.000 token (khoảng 500 trang tài liệu), bạn có thể đưa toàn bộ knowledge base vào prompt gửi cho model, không cần đến RAG hay các phương pháp tương tự” ([Anthropic, 2024](https://oreil.ly/v-T_4)). Sẽ thật tuyệt nếu các nhà phát triển model khác cũng đưa ra hướng dẫn tương tự về RAG so với long context cho model của họ.

### Kiến trúc RAG

Một hệ thống RAG có hai thành phần: retriever truy xuất thông tin từ các nguồn bộ nhớ bên ngoài và generator sinh phản hồi dựa trên thông tin được truy xuất. Hình 6-2 cho thấy kiến trúc tổng quan của một hệ thống RAG.

![Hình 6-2. Một kiến trúc RAG cơ bản.](images/06-rag-and-agents/fig-02.png)

*Hình 6-2. Một kiến trúc RAG cơ bản.*

Trong bài báo RAG gốc, [Lewis et al.](https://arxiv.org/abs/2005.11401) đã huấn luyện retriever và generative model cùng nhau. Trong các hệ thống RAG ngày nay, hai thành phần này thường được huấn luyện riêng, và nhiều đội xây dựng hệ thống RAG bằng các retriever và model có sẵn. Tuy nhiên, finetuning toàn bộ hệ thống RAG theo kiểu end-to-end có thể cải thiện đáng kể hiệu năng của nó.

Thành công của một hệ thống RAG phụ thuộc vào chất lượng của retriever. Một retriever có hai chức năng chính: indexing và querying. Indexing là xử lý dữ liệu sao cho về sau có thể truy xuất nhanh. Gửi một truy vấn để lấy dữ liệu liên quan đến nó gọi là querying. Cách index dữ liệu phụ thuộc vào cách bạn muốn truy xuất nó về sau.

Giờ ta đã nói về các thành phần chính, hãy xét một ví dụ về cách hệ thống RAG hoạt động. Để đơn giản, giả sử bộ nhớ bên ngoài là một cơ sở dữ liệu gồm các document, chẳng hạn memo, hợp đồng và biên bản họp của công ty. Một document có thể dài 10 token hoặc 1 triệu token. Nếu cứ truy xuất nguyên cả document một cách naive thì có thể khiến context dài tùy ý. Để tránh điều này, bạn có thể chia mỗi document thành các chunk dễ quản lý hơn. Các chiến lược chunking sẽ được bàn ở phần sau của chương. Lúc này, hãy giả sử mọi document đã được chia thành các chunk dùng được. Với mỗi truy vấn, mục tiêu của ta là truy xuất những data chunk liên quan nhất đến truy vấn đó. Thường cần một chút hậu xử lý để ghép các data chunk được truy xuất với user prompt nhằm tạo ra prompt cuối cùng. Prompt cuối cùng này sau đó được đưa vào generative model.

> **Lưu ý**
>
> Trong chương này, tôi dùng thuật ngữ “document” để chỉ cả “document” lẫn “chunk”, vì về mặt kỹ thuật, một chunk của document cũng là một document. Tôi làm vậy để giữ thuật ngữ của cuốn sách nhất quán với thuật ngữ của NLP cổ điển và information retrieval (IR).

### Retrieval Algorithms

Retrieval không phải là thứ riêng của RAG. Information retrieval là một ý tưởng đã có cả trăm năm.[5] Nó là xương sống của search engine, recommender system, log analytics, v.v. Nhiều retrieval algorithm phát triển cho các hệ thống truy xuất truyền thống cũng có thể dùng cho RAG. Chẳng hạn, information retrieval là một lĩnh vực nghiên cứu màu mỡ với cả một ngành công nghiệp lớn hỗ trợ, khó có thể trình bày đủ trong vài trang. Vì vậy, phần này chỉ phác những nét chính. Xem [GitHub repository](https://oreil.ly/aie-book) của cuốn sách để có thêm tài liệu chuyên sâu về information retrieval.

> **Lưu ý**
>
> Retrieval thường giới hạn trong một cơ sở dữ liệu hoặc hệ thống, còn search bao hàm truy xuất trên nhiều hệ thống. Chương này dùng retrieval và search thay thế cho nhau.

Về cốt lõi, retrieval hoạt động bằng cách xếp hạng các document theo mức độ liên quan của chúng với một truy vấn cho trước. Các retrieval algorithm khác nhau ở cách tính điểm relevance. Tôi sẽ bắt đầu với hai cơ chế truy xuất phổ biến: term-based retrieval và embedding-based retrieval.

> **Sparse retrieval và dense retrieval**
>
> Trong tài liệu chuyên ngành, bạn có thể gặp cách phân chia retrieval algorithm thành hai loại: sparse và dense. Tuy nhiên, cuốn sách này chọn cách phân loại term-based và embedding-based.
>
> Sparse retriever biểu diễn dữ liệu bằng *sparse vector*. Sparse vector là vector mà phần lớn giá trị bằng 0. Term-based retrieval được xem là sparse, vì mỗi term có thể được biểu diễn bằng một *one-hot vector* thưa, tức vector bằng 0 ở mọi vị trí trừ một giá trị bằng 1. Kích thước vector bằng độ dài của bộ từ vựng. Giá trị 1 nằm ở chỉ số tương ứng với chỉ số của term trong bộ từ vựng.
>
> Nếu ta có một từ điển đơn giản, `{“food”: 0, “banana”: 1, “slug”: 2}`, thì one-hot vector của “food”, “banana” và “slug” lần lượt là `[1, 0, 0]`, `[0, 1, 0]` và `[0, 0, 1]`.
>
> Dense retriever biểu diễn dữ liệu bằng *dense vector*. Dense vector là vector mà phần lớn giá trị khác 0. Embedding-based retrieval thường được xem là dense, vì embedding nói chung là dense vector. Tuy nhiên, cũng có sparse embedding. Ví dụ, SPLADE (Sparse Lexical and Expansion) là một retrieval algorithm hoạt động bằng sparse embedding ([Formal et al., 2021](https://arxiv.org/abs/2107.05720)). Nó tận dụng embedding do BERT sinh ra nhưng dùng regularization để đẩy phần lớn giá trị embedding về 0. Tính thưa giúp các phép toán trên embedding hiệu quả hơn.
>
> Cách chia sparse và dense khiến SPLADE bị gộp chung với các thuật toán term-based, dù cách vận hành, điểm mạnh và điểm yếu của SPLADE giống dense embedding retrieval hơn nhiều so với term-based retrieval. Cách chia term-based và embedding-based tránh được sự phân loại nhầm này.

#### Term-based retrieval

Cho một truy vấn, cách đơn giản nhất để tìm các document liên quan là dùng từ khóa. Một số người gọi cách tiếp cận này là *lexical retrieval*. Ví dụ, với truy vấn “AI engineering”, model sẽ truy xuất mọi document chứa “AI engineering”. Tuy nhiên, cách này có hai vấn đề:

- Có thể nhiều document chứa term đã cho, và model của bạn có thể không đủ không gian context để đưa tất cả vào làm context. Một heuristic là đưa vào những document chứa term đó nhiều lần nhất. Giả định ở đây là term xuất hiện càng nhiều trong một document thì document đó càng liên quan đến term. Số lần một term xuất hiện trong một document gọi là *term frequency* (TF).
- Một prompt có thể dài và chứa nhiều term. Một số term quan trọng hơn những term khác. Ví dụ, prompt “Easy-to-follow recipes for Vietnamese food to cook at home” (công thức nấu món Việt dễ làm tại nhà) chứa chín term: *easy-to-follow, recipes, for, vietnamese, food, to, cook, at, home*. Bạn muốn tập trung vào những term giàu thông tin hơn như *vietnamese* và *recipes*, chứ không phải *for* và *at*. Bạn cần một cách để nhận ra các term quan trọng. Một trực giác là term xuất hiện trong càng nhiều document thì càng ít thông tin. “For” và “at” có khả năng xuất hiện trong hầu hết document, do đó chúng ít thông tin hơn. Vì vậy, độ quan trọng của một term tỉ lệ nghịch với số document mà nó xuất hiện. Chỉ số này gọi là *inverse document frequency* (IDF). Để tính IDF của một term, hãy đếm tất cả document chứa term đó, rồi lấy tổng số document chia cho con số này. Nếu có 10 document và 5 trong số đó chứa một term cho trước thì IDF của term này là 10 / 5 = 2. IDF của một term càng cao thì term càng quan trọng.

TF-IDF là thuật toán kết hợp hai chỉ số này: term frequency (TF) và inverse document frequency (IDF). Về mặt toán học, điểm TF-IDF của document *D* đối với truy vấn *Q* được tính như sau:

- Gọi t₁, t₂, …, t_q là các term trong truy vấn *Q*.
- Cho một term *t*, term frequency của term này trong document *D* là *f(t, D)*.
- Gọi *N* là tổng số document, và *C(t)* là số document chứa *t*. Giá trị IDF của term *t* có thể viết là IDF(t) = log (N / C(t)).
- Theo cách đơn giản nhất, điểm TF-IDF của document *D* đối với *Q* được định nghĩa là Score(D, Q) = Σᵢ₌₁^q IDF(tᵢ) × f(tᵢ, D).

Hai giải pháp term-based retrieval phổ biến là Elasticsearch và BM25. [Elasticsearch](https://github.com/elastic/elasticsearch) (Shay Banon, 2010), xây trên [Lucene](https://github.com/apache/lucene), dùng một cấu trúc dữ liệu gọi là inverted index. Đó là một từ điển ánh xạ từ term đến các document chứa chúng. Từ điển này cho phép truy xuất nhanh document khi biết một term. Index cũng có thể lưu thêm thông tin như term frequency và document count (bao nhiêu document chứa term này), hữu ích cho việc tính điểm TF-IDF. Bảng 6-1 minh họa một inverted index.

**Bảng 6-1. Một ví dụ đơn giản hóa về inverted index.**

| **Term** | **Document count** | **(Chỉ số document, term frequency) của mọi document chứa term** |
|---|---|---|
| banana | 2 | (10, 3), (5, 2) |
| machine | 4 | (1, 5), (10, 1), (38, 9), (42, 5) |
| learning | 3 | (1, 5), (38, 7), (42, 5) |
| … | … | … |

[Okapi BM25](https://en.wikipedia.org/wiki/Okapi_BM25), thế hệ thứ 25 của thuật toán Best Matching, được Robertson et al. phát triển trong thập niên 1980. Bộ chấm điểm của nó là một biến thể của TF-IDF. So với TF-IDF đơn giản, BM25 chuẩn hóa điểm term frequency theo độ dài document. Document dài hơn thì dễ chứa một term cho trước hơn và có giá trị term frequency cao hơn.[6]

BM25 và các biến thể của nó (BM25+, BM25F) vẫn được dùng rộng rãi trong ngành và là những baseline đáng gờm để so sánh với các retrieval algorithm hiện đại, tinh vi hơn, như embedding-based retrieval sẽ bàn tiếp theo.[7]

Một quá trình tôi đã lướt qua là tokenization, tức tách truy vấn thành các term riêng lẻ. Phương pháp đơn giản nhất là tách truy vấn thành các từ, coi mỗi từ là một term riêng. Tuy nhiên, cách này có thể khiến term gồm nhiều từ bị tách thành từng từ đơn, làm mất nghĩa gốc. Ví dụ, “hot dog” sẽ bị tách thành “hot” và “dog”. Khi đó, không từ nào giữ được nghĩa của term gốc. Một cách giảm thiểu vấn đề này là coi các n-gram phổ biến nhất là term. Nếu bigram “hot dog” phổ biến, nó sẽ được coi là một term.

Ngoài ra, bạn có thể muốn chuyển mọi ký tự thành chữ thường, bỏ dấu câu và loại bỏ stop word (như “the”, “and”, “is”, v.v.). Các giải pháp term-based retrieval thường tự động xử lý những việc này. Các thư viện NLP cổ điển như [NLTK](https://www.nltk.org/) (Natural Language Toolkit), [spaCy](https://github.com/explosion/spaCy) và [CoreNLP của Stanford](https://github.com/stanfordnlp/CoreNLP) cũng cung cấp chức năng tokenization.

Chương 4 bàn về việc đo độ tương đồng lexical giữa hai văn bản dựa trên mức trùng lặp n-gram. Liệu ta có thể truy xuất document dựa trên mức độ trùng lặp n-gram của chúng với truy vấn không? Có. Cách này hoạt động tốt nhất khi truy vấn và document có độ dài tương đương. Nếu document dài hơn truy vấn nhiều, khả năng chúng chứa các n-gram của truy vấn tăng lên, dẫn đến nhiều document có điểm trùng lặp cao như nhau. Điều này khiến khó phân biệt document thực sự liên quan với document ít liên quan hơn.

#### Embedding-based retrieval

Term-based retrieval tính mức độ liên quan ở cấp độ lexical chứ không phải cấp độ ngữ nghĩa. Như đã đề cập ở Chương 3, hình thức bề ngoài của một văn bản không nhất thiết thể hiện được ý nghĩa của nó. Điều này có thể khiến kết quả trả về là những document không liên quan đến ý định của bạn. Ví dụ, truy vấn “transformer architecture” có thể trả về document về thiết bị điện hoặc bộ phim *Transformers*. Ngược lại, *embedding-based retriever* nhắm đến việc xếp hạng document theo mức độ gần gũi về nghĩa của chúng với truy vấn. Cách tiếp cận này còn gọi là *semantic retrieval*.

Với embedding-based retrieval, indexing có thêm một chức năng: chuyển các data chunk gốc thành embedding. Cơ sở dữ liệu lưu các embedding sinh ra được gọi là *vector database*. Khi đó querying gồm hai bước, như trong Hình 6-3:

1. Embedding model: chuyển truy vấn thành embedding bằng chính embedding model đã dùng lúc indexing.
2. Retriever: lấy *k* data chunk có embedding gần với query embedding nhất, theo xác định của retriever. Số data chunk cần lấy, *k*, phụ thuộc vào use case, generative model và truy vấn.

![Hình 6-3. Góc nhìn tổng quan về cách một embedding-based retriever, hay semantic retriever, hoạt động.](images/06-rag-and-agents/fig-03.png)

*Hình 6-3. Góc nhìn tổng quan về cách một embedding-based retriever, hay semantic retriever, hoạt động.*

Quy trình embedding-based retrieval trình bày ở đây đã được đơn giản hóa. Các hệ thống semantic retrieval thực tế có thể chứa thêm thành phần khác, chẳng hạn reranker để xếp hạng lại toàn bộ ứng viên được truy xuất, và cache để giảm latency.[8] Với embedding-based retrieval, ta lại gặp embedding, đã được bàn ở Chương 3. Xin nhắc lại, embedding thường là một vector nhằm bảo toàn các thuộc tính quan trọng của dữ liệu gốc. Embedding-based retriever sẽ không hoạt động nếu embedding model kém.

Embedding-based retrieval cũng đưa vào một thành phần mới: vector database. Vector database lưu trữ vector. Tuy nhiên, lưu trữ là phần dễ của vector database. Phần khó là vector search. Cho một query embedding, vector database có nhiệm vụ tìm trong cơ sở dữ liệu các vector gần với truy vấn và trả về chúng. Vector phải được index và lưu trữ theo cách giúp vector search nhanh và hiệu quả.

Giống nhiều cơ chế khác mà các ứng dụng generative AI phụ thuộc vào, vector search không phải là thứ riêng của generative AI. Vector search phổ biến trong mọi ứng dụng dùng embedding: tìm kiếm, gợi ý, tổ chức dữ liệu, information retrieval, clustering, phát hiện gian lận và nhiều thứ khác.

Vector search thường được đặt thành bài toán tìm láng giềng gần nhất (nearest-neighbor search). Ví dụ, cho một truy vấn, tìm *k* vector gần nhất. Cách đơn giản nhất là k-nearest neighbors (k-NN), hoạt động như sau:

1. Tính điểm tương đồng giữa query embedding và mọi vector trong cơ sở dữ liệu, bằng các metric như cosine similarity.
2. Xếp hạng mọi vector theo điểm tương đồng.
3. Trả về *k* vector có điểm tương đồng cao nhất.

Giải pháp naive này đảm bảo kết quả chính xác, nhưng tốn tính toán và chậm. Chỉ nên dùng nó cho tập dữ liệu nhỏ.

Với tập dữ liệu lớn, vector search thường được thực hiện bằng thuật toán approximate nearest neighbor (ANN). Do tầm quan trọng của vector search, nhiều thuật toán và thư viện đã được phát triển cho nó. Một số thư viện vector search phổ biến là *FAISS* (Facebook AI Similarity Search) ([Johnson et al., 2017](https://arxiv.org/abs/1702.08734)), *ScaNN* (Scalable Nearest Neighbors) của Google ([Sun et al., 2020](https://oreil.ly/faJqj)), [*Annoy*](https://github.com/spotify/annoy) của [Spotify](https://github.com/spotify/annoy) (Bernhardsson, 2013), và [*Hnswlib*](https://oreil.ly/4ATBC) ([Hierarchical Navigable Small World](https://github.com/nmslib/hnswlib)) (Malkov and Yashunin, 2016).

Đa số lập trình viên ứng dụng sẽ không tự cài đặt vector search, nên tôi chỉ giới thiệu lướt qua các cách tiếp cận khác nhau. Phần tổng quan này có thể hữu ích khi bạn đánh giá các giải pháp.

Nói chung, vector database tổ chức vector thành các bucket, tree hoặc graph. Các thuật toán vector search khác nhau ở heuristic mà chúng dùng để tăng khả năng các vector tương tự nằm gần nhau. Vector cũng có thể được quantize (giảm độ chính xác) hoặc làm thưa. Ý tưởng là xử lý vector đã quantize và sparse vector tốn ít tính toán hơn. Nếu muốn tìm hiểu thêm về vector search, Zilliz có một [loạt bài](https://oreil.ly/MVsgB) rất hay về chủ đề này. Dưới đây là một số thuật toán vector search đáng chú ý:

- **LSH (locality-sensitive hashing) ([Indyk and Motwani, 1999](https://oreil.ly/slO9x))**: Đây là một thuật toán mạnh và linh hoạt, không chỉ áp dụng cho vector. Nó hash các vector tương tự vào cùng bucket để tăng tốc tìm kiếm tương đồng, đánh đổi một phần độ chính xác lấy hiệu quả. Nó được cài đặt trong FAISS và Annoy.
- **HNSW (Hierarchical Navigable Small World) ([Malkov and Yashunin, 2016](https://github.com/nmslib/hnswlib))**: HNSW dựng một graph nhiều tầng trong đó node biểu diễn vector và cạnh nối các vector tương tự, cho phép tìm láng giềng gần nhất bằng cách duyệt các cạnh của graph. Bản cài đặt của các tác giả là mã nguồn mở, và thuật toán cũng được cài đặt trong FAISS và Milvus.
- **Product Quantization ([Jégou et al., 2011](https://oreil.ly/VaLf4))**: Kỹ thuật này rút gọn mỗi vector thành một biểu diễn đơn giản hơn nhiều, số chiều thấp hơn, bằng cách phân rã mỗi vector thành nhiều subvector. Sau đó khoảng cách được tính bằng các biểu diễn số chiều thấp, xử lý nhanh hơn nhiều. Product quantization là thành phần then chốt của FAISS và được hầu hết các thư viện vector search phổ biến hỗ trợ.
- **IVF (inverted file index) ([Sivic and Zisserman, 2003](https://oreil.ly/9BcYN))**: IVF dùng K-means clustering để gom các vector tương tự vào cùng một cluster. Tùy số vector trong cơ sở dữ liệu, thường người ta đặt số cluster sao cho trung bình mỗi cluster có từ 100 đến 10.000 vector. Khi querying, IVF tìm các cluster centroid gần query embedding nhất, và các vector trong những cluster này trở thành láng giềng ứng viên. Cùng với product quantization, IVF tạo nên xương sống của FAISS.
- **Annoy (Approximate Nearest Neighbors Oh Yeah) ([Bernhardsson, 2013](https://github.com/spotify/annoy))**: Annoy là cách tiếp cận dựa trên tree. Nó dựng nhiều binary tree, trong đó mỗi tree chia vector thành các cluster bằng tiêu chí ngẫu nhiên, chẳng hạn vẽ ngẫu nhiên một đường thẳng rồi dùng đường đó chia vector thành hai nhánh. Khi tìm kiếm, nó duyệt các tree này để thu thập láng giềng ứng viên. Spotify đã công bố mã nguồn bản cài đặt của mình.

Còn có các thuật toán khác, như [SPTAG của Microsoft](https://github.com/microsoft/SPTAG) (Space Partition Tree And Graph), và [FLANN](https://github.com/flann-lib/flann) (Fast Library for Approximate Nearest Neighbors).

Dù vector database nổi lên thành một loại riêng cùng với sự trỗi dậy của RAG, bất kỳ cơ sở dữ liệu nào lưu được vector đều có thể gọi là vector database. Nhiều cơ sở dữ liệu truyền thống đã hoặc sẽ mở rộng để hỗ trợ lưu trữ vector và vector search.

#### So sánh các retrieval algorithm

Do retrieval có lịch sử lâu đời, có nhiều giải pháp đã chín muồi khiến cả term-based retrieval và embedding-based retrieval đều tương đối dễ bắt đầu. Mỗi cách tiếp cận đều có ưu và nhược điểm.

Term-based retrieval nhìn chung nhanh hơn nhiều so với embedding-based retrieval cả khi indexing lẫn khi query. Trích xuất term nhanh hơn sinh embedding, và ánh xạ từ một term đến các document chứa nó có thể ít tốn tính toán hơn so với nearest-neighbor search.

Term-based retrieval cũng hoạt động tốt ngay khi dùng. Các giải pháp như Elasticsearch và BM25 đã vận hành thành công nhiều ứng dụng tìm kiếm và truy xuất. Tuy nhiên, sự đơn giản cũng đồng nghĩa nó có ít thành phần để bạn tinh chỉnh nhằm cải thiện hiệu năng.

Ngược lại, embedding-based retrieval có thể được cải thiện đáng kể theo thời gian để vượt term-based retrieval. Bạn có thể finetune embedding model và retriever, riêng rẽ, cùng nhau, hoặc kết hợp với generative model. Tuy nhiên, việc chuyển dữ liệu thành embedding có thể làm mờ các từ khóa, chẳng hạn mã lỗi cụ thể, ví dụ EADDRNOTAVAIL (99), hay tên sản phẩm, khiến về sau khó tìm chúng hơn. Hạn chế này có thể được khắc phục bằng cách kết hợp embedding-based retrieval với term-based retrieval, như sẽ bàn ở phần sau của chương.

Chất lượng của retriever có thể được đánh giá dựa trên chất lượng dữ liệu mà nó truy xuất. Hai metric thường được các framework đánh giá RAG sử dụng là *context precision* và *context recall*, gọi tắt là precision và recall (context precision còn gọi là *context relevance*):

- **Context precision**: Trong tất cả document được truy xuất, bao nhiêu phần trăm liên quan đến truy vấn?
- **Context recall**: Trong tất cả document liên quan đến truy vấn, bao nhiêu phần trăm được truy xuất?

Để tính các metric này, bạn soạn một evaluation set gồm danh sách test query và một tập document. Với mỗi test query, bạn gán nhãn cho từng test document là liên quan hoặc không liên quan. Việc gán nhãn có thể do con người hoặc AI judge thực hiện. Sau đó bạn tính điểm precision và recall của retriever trên evaluation set này.

Trong production, một số framework RAG chỉ hỗ trợ context precision, không hỗ trợ context recall. Để tính context recall cho một truy vấn, bạn cần gán nhãn mức liên quan của mọi document trong cơ sở dữ liệu đối với truy vấn đó. Context precision tính đơn giản hơn. Bạn chỉ cần so các document được truy xuất với truy vấn, việc này có thể do AI judge làm.

Nếu bạn quan tâm đến thứ hạng của các document được truy xuất, chẳng hạn document liên quan hơn phải đứng trước, bạn có thể dùng các metric như [NDCG](https://en.wikipedia.org/wiki/Discounted_cumulative_gain) (normalized discounted cumulative gain), [MAP](https://en.wikipedia.org/wiki/Evaluation_measures_(information_retrieval)#Mean_average_precision) (Mean Average Precision) và [MRR](https://en.wikipedia.org/wiki/Mean_reciprocal_rank) (Mean Reciprocal Rank).

Với semantic retrieval, bạn còn cần đánh giá chất lượng embedding. Như đã bàn ở Chương 3, embedding có thể được đánh giá độc lập: chúng được coi là tốt nếu các document càng giống nhau thì embedding càng gần nhau. Embedding cũng có thể được đánh giá qua mức độ hiệu quả trên các task cụ thể. Benchmark [MTEB](https://arxiv.org/abs/2210.07316) (Muennighoff et al., 2023) đánh giá embedding trên nhiều loại task, gồm retrieval, classification và clustering.

Chất lượng của retriever cũng nên được đánh giá trong bối cảnh toàn bộ hệ thống RAG. Suy cho cùng, một retriever tốt nếu nó giúp hệ thống sinh ra câu trả lời chất lượng cao. Việc đánh giá đầu ra của generative model được bàn ở Chương 3 và 4.

Lời hứa về hiệu năng của một hệ thống semantic retrieval có đáng theo đuổi hay không phụ thuộc vào việc bạn ưu tiên chi phí và latency đến đâu, đặc biệt ở giai đoạn querying. Vì phần lớn latency của RAG đến từ việc sinh đầu ra, nhất là với đầu ra dài, *latency tăng thêm do sinh query embedding và vector search có thể rất nhỏ so với tổng latency của RAG.* Dù vậy, latency tăng thêm vẫn có thể ảnh hưởng đến trải nghiệm người dùng.

Một mối lo khác là chi phí. Sinh embedding tốn tiền. Điều này đặc biệt là vấn đề nếu dữ liệu của bạn thay đổi thường xuyên và đòi hỏi sinh lại embedding liên tục. Hãy tưởng tượng phải sinh embedding cho 100 triệu document mỗi ngày! Tùy vector database bạn dùng, việc lưu trữ vector và các truy vấn vector search cũng có thể đắt đỏ. Không hiếm công ty chi cho vector database bằng một phần năm, thậm chí một nửa khoản chi cho model API.

Bảng 6-2 so sánh song song term-based retrieval và embedding-based retrieval.

**Bảng 6-2. So sánh term-based retrieval và semantic retrieval theo tốc độ, hiệu năng và chi phí.**

|  | **Term-based retrieval** | **Embedding-based retrieval** |
|---|---|---|
| Tốc độ querying | Nhanh hơn nhiều so với embedding-based retrieval | Sinh query embedding và vector search có thể chậm |
| Hiệu năng | Thường cho hiệu năng tốt ngay khi dùng, nhưng khó cải thiện<br>Có thể truy xuất sai document do term mơ hồ về nghĩa | Có thể vượt term-based retrieval nhờ finetuning<br>Cho phép dùng truy vấn tự nhiên hơn, vì tập trung vào ngữ nghĩa thay vì term |
| Chi phí | Rẻ hơn nhiều so với embedding-based retrieval | Các giải pháp embedding, lưu trữ vector và vector search có thể đắt |

Với các hệ thống retrieval, bạn có thể đánh đổi giữa indexing và querying. Index càng chi tiết thì quá trình truy xuất càng chính xác, nhưng quá trình indexing sẽ chậm hơn và tốn bộ nhớ hơn. Hãy hình dung việc xây index khách hàng tiềm năng. Thêm nhiều chi tiết hơn (ví dụ tên, công ty, email, điện thoại, sở thích) giúp tìm người phù hợp dễ hơn nhưng xây lâu hơn và cần nhiều dung lượng hơn.

Nhìn chung, một index chi tiết như HNSW cho độ chính xác cao và thời gian truy vấn nhanh nhưng cần nhiều thời gian và bộ nhớ để xây. Ngược lại, một index đơn giản hơn như LSH tạo nhanh hơn và tốn ít bộ nhớ hơn, nhưng truy vấn chậm hơn và kém chính xác hơn.

Website [ANN-Benchmarks](https://oreil.ly/pbh3y) so sánh các thuật toán ANN khác nhau trên nhiều dataset bằng bốn metric chính, có tính đến các trade-off giữa indexing và querying. Đó là:

- **Recall**: Tỉ lệ láng giềng gần nhất mà thuật toán tìm được.
- **Query per second (QPS)**: Số truy vấn thuật toán xử lý được mỗi giây. Điều này cốt yếu với các ứng dụng lưu lượng cao.
- **Build time**: Thời gian cần để xây index. Metric này đặc biệt quan trọng nếu bạn phải cập nhật index thường xuyên (ví dụ do dữ liệu thay đổi).
- **Index size**: Kích thước index mà thuật toán tạo ra, cốt yếu để đánh giá khả năng mở rộng và yêu cầu lưu trữ của nó.

Ngoài ra, BEIR (Benchmarking IR) ([Thakur et al., 2021](https://arxiv.org/abs/2104.08663)) là một evaluation harness cho retrieval. Nó hỗ trợ đánh giá các hệ thống retrieval trên 14 benchmark retrieval phổ biến.

Tóm lại, chất lượng của một hệ thống RAG nên được đánh giá cả theo từng thành phần lẫn end to end. Để làm vậy, bạn nên thực hiện những việc sau:

1. Đánh giá chất lượng retrieval.
2. Đánh giá đầu ra cuối cùng của RAG.
3. Đánh giá embedding (với embedding-based retrieval).

#### Kết hợp các retrieval algorithm

Vì các retrieval algorithm khác nhau có những ưu thế riêng, một hệ thống retrieval trong production thường kết hợp nhiều cách tiếp cận. Kết hợp term-based retrieval và embedding-based retrieval được gọi là *hybrid search*.

Các thuật toán khác nhau có thể được dùng tuần tự. Trước tiên, một retriever rẻ, kém chính xác hơn, chẳng hạn hệ thống term-based, lấy các ứng viên. Sau đó, một cơ chế chính xác hơn nhưng đắt hơn, như k-nearest neighbors, tìm ra những ứng viên tốt nhất trong số đó. Bước thứ hai này còn gọi là *reranking*.

Ví dụ, cho term “transformer”, bạn có thể lấy mọi document chứa từ transformer, bất kể chúng nói về thiết bị điện, kiến trúc neural hay bộ phim. Sau đó bạn dùng vector search để tìm trong số này những document thực sự liên quan đến truy vấn transformer của bạn. Một ví dụ khác, xét truy vấn “Ai chịu trách nhiệm cho nhiều doanh số nhất với X?” Trước tiên, bạn có thể dùng từ khóa X để lấy mọi document gắn với X. Sau đó, bạn dùng vector search để truy xuất context gắn với “Ai chịu trách nhiệm cho nhiều doanh số nhất?”

Các thuật toán khác nhau cũng có thể được dùng song song như một ensemble. Hãy nhớ rằng retriever hoạt động bằng cách xếp hạng document theo điểm liên quan với truy vấn. Bạn có thể dùng nhiều retriever để lấy ứng viên cùng lúc, rồi kết hợp các bảng xếp hạng khác nhau này để tạo ra bảng xếp hạng cuối cùng.

Một thuật toán kết hợp các bảng xếp hạng khác nhau có tên là [reciprocal rank fusion (RRF)](https://oreil.ly/3xtwh) (Cormack et al., 2009). Nó gán cho mỗi document một điểm dựa trên thứ hạng của document ở một retriever. Theo trực giác, nếu đứng thứ nhất, điểm của nó là 1/1 = 1. Nếu đứng thứ hai, điểm là ½ = 0,5. Thứ hạng càng cao, điểm càng cao.

Điểm cuối cùng của một document là tổng điểm của nó trên tất cả retriever. Nếu một document được một retriever xếp thứ nhất và retriever khác xếp thứ hai, điểm của nó là 1 + 0,5 = 1,5. Ví dụ này đơn giản hóa RRF quá mức, nhưng cho thấy những điều cơ bản. Công thức thực tế cho document *D* phức tạp hơn, như sau:

Score(D) = Σᵢ₌₁ⁿ 1 / (k + rᵢ(D))

- *n* là số danh sách xếp hạng; mỗi danh sách do một retriever tạo ra.
- rᵢ(D) là thứ hạng của document theo retriever *i*.
- *k* là một hằng số để tránh chia cho 0 và để kiểm soát ảnh hưởng của các document xếp hạng thấp. Giá trị điển hình của *k* là 60.

### Tối ưu retrieval

Tùy task, một số chiến thuật có thể làm tăng khả năng các document liên quan được lấy ra. Bốn chiến thuật được bàn ở đây là chiến lược chunking, reranking, query rewriting và contextual retrieval.

#### Chiến lược chunking

Dữ liệu của bạn nên được index thế nào phụ thuộc vào cách bạn định truy xuất nó về sau. Phần trước đã nói về các retrieval algorithm khác nhau và chiến lược indexing tương ứng. Ở đó, phần thảo luận dựa trên giả định rằng document đã được chia thành các chunk dễ quản lý. Trong phần này, tôi sẽ trình bày các chiến lược chunking khác nhau. Đây là một cân nhắc quan trọng vì chiến lược chunking bạn dùng có thể ảnh hưởng đáng kể đến hiệu năng của hệ thống retrieval.

Chiến lược đơn giản nhất là chia document thành các chunk có độ dài bằng nhau theo một đơn vị nhất định. Các đơn vị phổ biến là ký tự, từ, câu và đoạn văn. Ví dụ, bạn có thể chia mỗi document thành các chunk 2.048 ký tự hoặc 512 từ. Bạn cũng có thể chia sao cho mỗi chunk chứa một số câu cố định (chẳng hạn 20 câu) hoặc đoạn văn cố định (chẳng hạn mỗi đoạn văn là một chunk).

Bạn cũng có thể chia document theo kiểu đệ quy, dùng những đơn vị ngày càng nhỏ cho đến khi mỗi chunk vừa với kích thước chunk tối đa. Ví dụ, bạn có thể bắt đầu bằng việc chia document thành các section. Nếu một section quá dài, chia nó thành các đoạn văn. Nếu một đoạn văn vẫn quá dài, chia nó thành các câu. Cách này giảm khả năng các đoạn văn bản liên quan bị cắt rời tùy tiện.

Một số loại document còn có thể áp dụng những chiến lược chunking sáng tạo. Ví dụ, có những [splitter](https://github.com/grantjenks/py-tree-sitter-languages#license) được phát triển riêng cho các ngôn ngữ lập trình khác nhau. Document hỏi đáp có thể được chia theo cặp câu hỏi và câu trả lời, mỗi cặp tạo thành một chunk. Văn bản tiếng Trung có thể cần được chia khác với văn bản tiếng Anh.

Khi một document được chia thành các chunk không chồng lấn, các chunk có thể bị cắt ngay giữa phần context quan trọng, dẫn đến mất thông tin thiết yếu. Xét câu “I left my wife a note” (tôi để lại cho vợ một mẩu giấy nhắn). Nếu nó bị chia thành “I left my wife” (tôi bỏ vợ) và “a note” (một mẩu giấy), không chunk nào trong hai chunk này truyền đạt được thông tin chính của văn bản gốc. Chồng lấn (overlapping) đảm bảo thông tin quan trọng ở ranh giới nằm trọn trong ít nhất một chunk. Nếu đặt kích thước chunk là 2.048 ký tự, bạn có thể đặt kích thước overlap chẳng hạn 20 ký tự.

Kích thước chunk không nên vượt quá context length tối đa của generative model. Với cách tiếp cận dựa trên embedding, kích thước chunk cũng không nên vượt quá giới hạn context của embedding model.

Bạn cũng có thể chunk document theo đơn vị token, được xác định bởi tokenizer của generative model. Giả sử bạn muốn dùng Llama 3 làm generative model. Khi đó trước tiên bạn tokenize document bằng tokenizer của Llama 3. Sau đó bạn có thể chia document thành các chunk lấy token làm ranh giới. Chunking theo token giúp làm việc với các model phía sau dễ hơn. Tuy nhiên, nhược điểm của cách này là nếu bạn chuyển sang một generative model khác có tokenizer khác, bạn sẽ phải index lại dữ liệu.

Dù chọn chiến lược nào, kích thước chunk đều quan trọng. Chunk nhỏ hơn cho phép có thông tin đa dạng hơn. Chunk nhỏ nghĩa là bạn nhét được nhiều chunk hơn vào context của model. Nếu giảm một nửa kích thước chunk, bạn chứa được gấp đôi số chunk. Nhiều chunk hơn có thể cung cấp cho model phạm vi thông tin rộng hơn, nhờ đó model có thể sinh câu trả lời tốt hơn.

Tuy nhiên, kích thước chunk nhỏ có thể làm mất thông tin quan trọng. Hãy hình dung một document chứa thông tin quan trọng về chủ đề X trải khắp document, nhưng X chỉ được nhắc tên ở nửa đầu. Nếu bạn chia document này thành hai chunk, nửa sau của document có thể không được truy xuất, và model sẽ không dùng được thông tin trong đó.

Kích thước chunk nhỏ cũng có thể làm tăng overhead tính toán. Điều này đặc biệt là vấn đề với embedding-based retrieval. Giảm một nửa kích thước chunk nghĩa là bạn phải index gấp đôi số chunk, sinh và lưu gấp đôi số embedding vector. Không gian vector search sẽ lớn gấp đôi, có thể làm giảm tốc độ truy vấn.

Không có kích thước chunk hay kích thước overlap nào tốt nhất cho mọi trường hợp. Bạn phải thử nghiệm để tìm ra cái phù hợp nhất với mình.

#### Reranking

Bảng xếp hạng document ban đầu do retriever tạo ra có thể được rerank thêm để chính xác hơn. Reranking đặc biệt hữu ích khi bạn cần giảm số document được truy xuất, để chúng vừa với context của model hoặc để giảm số input token.

Một pattern reranking phổ biến đã được bàn trong phần “Kết hợp các retrieval algorithm”. Một retriever rẻ nhưng kém chính xác lấy các ứng viên, sau đó một cơ chế chính xác hơn nhưng đắt hơn rerank các ứng viên này.

Document cũng có thể được rerank theo thời gian, cho dữ liệu mới hơn trọng số cao hơn. Cách này hữu ích cho các ứng dụng nhạy cảm về thời gian như tổng hợp tin tức, chat với email của bạn (ví dụ một chatbot trả lời câu hỏi về email của bạn), hoặc phân tích thị trường chứng khoán.

Context reranking khác reranking trong search truyền thống ở chỗ vị trí chính xác của các mục ít quan trọng hơn. Trong search, thứ hạng (ví dụ thứ nhất hay thứ năm) là cốt yếu. Trong context reranking, thứ tự document vẫn có ý nghĩa vì nó ảnh hưởng đến việc model xử lý chúng tốt đến đâu. Model có thể hiểu tốt hơn các document nằm ở đầu và cuối context, như đã bàn trong “Context Length và Context Efficiency”. Tuy nhiên, miễn là một document được đưa vào, ảnh hưởng của thứ tự ít đáng kể hơn so với xếp hạng trong search.

#### Query rewriting

*Query rewriting* còn được gọi là query reformulation, query normalization, và đôi khi là query expansion. Xét cuộc hội thoại sau:

```text
User: When was the last time John Doe bought something from us?
AI: John last bought a Fruity Fedora hat from us two weeks ago, on January 3,
2030.
User: How about Emily Doe?
```

Câu hỏi cuối, “How about Emily Doe?” (Còn Emily Doe thì sao?), mơ hồ nếu thiếu context. Nếu dùng nguyên văn truy vấn này để truy xuất document, bạn có thể sẽ nhận về kết quả không liên quan. Bạn cần viết lại truy vấn này để phản ánh điều người dùng thực sự đang hỏi. Truy vấn mới phải tự nó có nghĩa. Trong trường hợp này, truy vấn nên được viết lại thành “When was the last time Emily Doe bought something from us?” (Lần gần nhất Emily Doe mua hàng của chúng ta là khi nào?)

Dù tôi đặt query rewriting trong phần “RAG”, query rewriting không phải là thứ riêng của RAG. Trong các search engine truyền thống, query rewriting thường được thực hiện bằng heuristic. Trong các ứng dụng AI, query rewriting cũng có thể được thực hiện bằng AI model khác, với một prompt kiểu như “Cho cuộc hội thoại sau, hãy viết lại input cuối cùng của người dùng để phản ánh điều người dùng thực sự đang hỏi”. Hình 6-4 cho thấy ChatGPT đã viết lại truy vấn bằng prompt này như thế nào.

![Hình 6-4. Bạn có thể dùng các generative model khác để viết lại truy vấn.](images/06-rag-and-agents/fig-04.png)

*Hình 6-4. Bạn có thể dùng các generative model khác để viết lại truy vấn.*

Query rewriting có thể trở nên phức tạp, nhất là khi bạn cần thực hiện identity resolution hoặc kết hợp kiến thức khác. Ví dụ, nếu người dùng hỏi “Còn vợ anh ấy thì sao?” thì trước tiên bạn cần truy vấn cơ sở dữ liệu để biết vợ anh ấy là ai. Nếu bạn không có thông tin này, rewriting model nên thừa nhận rằng truy vấn này không giải được, thay vì hallucinate ra một cái tên và dẫn đến câu trả lời sai.

#### Contextual retrieval

Ý tưởng đằng sau contextual retrieval là bổ sung cho mỗi chunk context liên quan để việc truy xuất đúng chunk dễ dàng hơn. Một kỹ thuật đơn giản là bổ sung cho chunk metadata như tag và từ khóa. Với ecommerce, một sản phẩm có thể được bổ sung bằng mô tả và đánh giá của nó. Hình ảnh và video có thể được truy vấn theo tiêu đề hoặc chú thích.

Metadata cũng có thể bao gồm các entity được tự động trích xuất từ chunk. Nếu document của bạn chứa các thuật ngữ cụ thể như mã lỗi EADDRNOTAVAIL (99), thêm chúng vào metadata của document cho phép hệ thống truy xuất nó theo từ khóa đó, ngay cả sau khi document đã được chuyển thành embedding.

Bạn cũng có thể bổ sung cho mỗi chunk những câu hỏi mà nó trả lời được. Với chăm sóc khách hàng, bạn có thể bổ sung cho mỗi bài viết các câu hỏi liên quan. Ví dụ, bài viết về cách đặt lại mật khẩu có thể được bổ sung các truy vấn như “Làm sao đặt lại mật khẩu?”, “Tôi quên mật khẩu”, “Tôi không đăng nhập được”, hay thậm chí “Cứu với, tôi không tìm thấy tài khoản của mình”.[9]

Nếu một document bị chia thành nhiều chunk, một số chunk có thể thiếu context cần thiết để retriever hiểu chunk đó nói về cái gì. Để tránh điều này, bạn có thể bổ sung cho mỗi chunk context từ document gốc, chẳng hạn tiêu đề và bản tóm tắt của document gốc. Anthropic đã dùng AI model để sinh một đoạn context ngắn, thường 50–100 token, giải thích chunk đó và mối quan hệ của nó với document gốc. Đây là prompt Anthropic dùng cho mục đích này ([Anthropic, 2024](https://oreil.ly/-Sny7)):

```text
<document>
{{WHOLE_DOCUMENT}}
</document>

Here is the chunk we want to situate within the whole document:

<chunk>
{{CHUNK_CONTENT}}
</chunk>

Please give a short succinct context to situate this chunk within the overall
document for the purposes of improving search retrieval of the chunk. Answer
only with the succinct context and nothing else.
```

Context sinh ra cho mỗi chunk được ghép vào đầu chunk đó, rồi chunk đã bổ sung được retrieval algorithm index. Hình 6-5 minh họa quy trình mà Anthropic thực hiện.

![Hình 6-5. Anthropic bổ sung cho mỗi chunk một đoạn context ngắn đặt chunk đó vào trong document gốc.](images/06-rag-and-agents/fig-05.png)

*Hình 6-5. Anthropic bổ sung cho mỗi chunk một đoạn context ngắn đặt chunk đó vào trong document gốc, giúp retriever tìm các chunk liên quan đến một truy vấn dễ dàng hơn. Hình ảnh từ “Introducing Contextual Retrieval” (Anthropic, 2024).*

> **Đánh giá các giải pháp retrieval**
>
> Dưới đây là một số yếu tố chính cần lưu ý khi đánh giá một giải pháp retrieval:
>
> - Nó hỗ trợ những cơ chế retrieval nào? Có hỗ trợ hybrid search không?
> - Nếu là vector database, nó hỗ trợ những embedding model và thuật toán vector search nào?
> - Nó mở rộng được đến đâu, cả về lưu trữ dữ liệu lẫn lưu lượng truy vấn? Có đáp ứng được các mẫu lưu lượng của bạn không?
> - Mất bao lâu để index dữ liệu của bạn? Bạn có thể xử lý hàng loạt (như thêm/xóa) bao nhiêu dữ liệu một lúc?
> - Latency truy vấn của nó với các retrieval algorithm khác nhau là bao nhiêu?
> - Nếu là giải pháp managed, cấu trúc giá ra sao? Tính theo khối lượng document/vector hay theo lượng truy vấn?
>
> Danh sách này không bao gồm các chức năng thường gắn với giải pháp enterprise như kiểm soát truy cập, compliance, tách data plane và control plane, v.v.

### RAG không chỉ cho văn bản

Phần trước đã bàn về các hệ thống RAG dựa trên văn bản, trong đó nguồn dữ liệu bên ngoài là document văn bản. Tuy nhiên, nguồn dữ liệu bên ngoài cũng có thể là dữ liệu multimodal và dữ liệu dạng bảng.

#### Multimodal RAG

Nếu generator của bạn là multimodal, context của nó có thể được bổ sung không chỉ bằng document văn bản mà còn bằng hình ảnh, video, âm thanh, v.v. từ các nguồn bên ngoài. Tôi sẽ dùng hình ảnh trong ví dụ cho gọn, nhưng bạn có thể thay hình ảnh bằng bất kỳ modality nào khác. Cho một truy vấn, retriever lấy cả văn bản lẫn hình ảnh liên quan. Ví dụ, với câu “Ngôi nhà trong phim Up của Pixar màu gì?”, retriever có thể lấy một bức ảnh ngôi nhà trong *Up* để giúp model trả lời, như trong Hình 6-6.

![Hình 6-6. Multimodal RAG có thể bổ sung cho truy vấn cả văn bản lẫn hình ảnh.](images/06-rag-and-agents/fig-06.png)

*Hình 6-6. Multimodal RAG có thể bổ sung cho truy vấn cả văn bản lẫn hình ảnh. (Vì lý do bản quyền, hình ảnh thật từ Up không được sử dụng.)*

Nếu hình ảnh có metadata, chẳng hạn tiêu đề, tag và chú thích, chúng có thể được truy xuất bằng metadata đó. Ví dụ, một hình ảnh được truy xuất nếu chú thích của nó được coi là liên quan đến truy vấn.

Nếu muốn truy xuất hình ảnh dựa trên nội dung, bạn cần có cách so sánh hình ảnh với truy vấn. Nếu truy vấn là văn bản, bạn cần một multimodal embedding model sinh được embedding cho cả hình ảnh lẫn văn bản. Giả sử bạn dùng CLIP ([Radford et al., 2021](https://arxiv.org/abs/2103.00020)) làm multimodal embedding model. Retriever hoạt động như sau:

1. Sinh CLIP embedding cho toàn bộ dữ liệu của bạn, cả văn bản lẫn hình ảnh, và lưu chúng vào vector database.
2. Cho một truy vấn, sinh CLIP embedding của nó.
3. Truy vấn vector database để lấy mọi hình ảnh và văn bản có embedding gần với query embedding.

#### RAG với dữ liệu dạng bảng

Hầu hết ứng dụng không chỉ làm việc với dữ liệu phi cấu trúc như văn bản và hình ảnh mà còn với dữ liệu dạng bảng. Nhiều truy vấn có thể cần thông tin từ các bảng dữ liệu để trả lời. Quy trình bổ sung context bằng dữ liệu dạng bảng khác đáng kể so với quy trình RAG cổ điển.

Hãy hình dung bạn làm cho một trang ecommerce tên Kitty Vogue chuyên về thời trang cho mèo. Cửa hàng này có một bảng đơn hàng tên Sales, như trong Bảng 6-3.

**Bảng 6-3. Ví dụ về bảng đơn hàng Sales của trang ecommerce tưởng tượng Kitty Vogue.**

| **Order ID** | **Timestamp** | **Product ID** | **Product** | **Unit price ($)** | **Units** | **Total** |
|---|---|---|---|---|---|---|
| 1 | … | 2044 | Meow Mix Seasoning | 10.99 | 1 | 10.99 |
| 2 | … | 3492 | Purr & Shake | 25 | 2 | 50 |
| 3 | … | 2045 | Fruity Fedora | 18 | 1 | 18 |
| … | … | … | … | … | … | … |

Để sinh câu trả lời cho câu hỏi “Trong 7 ngày qua đã bán được bao nhiêu chiếc Fruity Fedora?”, hệ thống của bạn cần truy vấn bảng này để lấy mọi đơn hàng có Fruity Fedora rồi cộng số lượng trên tất cả đơn. Giả sử bảng này truy vấn được bằng SQL. Câu truy vấn SQL có thể như sau:

```sql
SELECT SUM(units) AS total_units_sold
FROM Sales
WHERE product_name = 'Fruity Fedora'
AND timestamp >= DATE_SUB(CURDATE(), INTERVAL 7 DAY);
```

Quy trình như sau, minh họa trong Hình 6-7. Để chạy quy trình này, hệ thống của bạn phải có khả năng sinh và thực thi câu truy vấn SQL:

1. Text-to-SQL: dựa trên truy vấn của người dùng và schema của các bảng được cung cấp, xác định cần câu truy vấn SQL nào. Text-to-SQL là một ví dụ của semantic parsing, như đã bàn ở Chương 2.
2. Thực thi SQL: chạy câu truy vấn SQL.
3. Sinh: sinh phản hồi dựa trên kết quả SQL và truy vấn gốc của người dùng.

![Hình 6-7. Một hệ thống RAG bổ sung context bằng dữ liệu dạng bảng.](images/06-rag-and-agents/fig-07.png)

*Hình 6-7. Một hệ thống RAG bổ sung context bằng dữ liệu dạng bảng.*

Ở bước text-to-SQL, nếu có nhiều bảng mà schema của chúng không thể nhét hết vào context của model, bạn có thể cần một bước trung gian để dự đoán nên dùng những bảng nào cho mỗi truy vấn. Text-to-SQL có thể do chính generator sinh phản hồi cuối cùng thực hiện, hoặc do một model text-to-SQL chuyên biệt.

Trong phần này, ta đã bàn về việc các công cụ như retriever và SQL executor giúp model xử lý được nhiều truy vấn hơn và sinh phản hồi chất lượng cao hơn. Liệu cho model tiếp cận nhiều công cụ hơn có nâng khả năng của nó lên nữa không? Sử dụng công cụ (tool use) là đặc trưng cốt lõi của pattern agentic, sẽ được bàn ở phần tiếp theo.

## Agents

Nhiều người coi intelligent agent là mục tiêu tối hậu của AI. Cuốn sách kinh điển của Stuart Russell và Peter Norvig, *Artificial Intelligence: A Modern Approach* (Prentice Hall, 1995) định nghĩa lĩnh vực *nghiên cứu trí tuệ nhân tạo* là “việc nghiên cứu và thiết kế các rational agent.”

Những khả năng chưa từng có của foundation model đã mở cánh cửa đến các ứng dụng agentic mà trước đây không thể hình dung. Những khả năng mới này cuối cùng đã cho phép phát triển các agent tự chủ, thông minh, làm trợ lý, đồng nghiệp và huấn luyện viên cho chúng ta. Chúng có thể giúp ta tạo website, thu thập dữ liệu, lên kế hoạch cho chuyến đi, nghiên cứu thị trường, quản lý tài khoản khách hàng, tự động hóa nhập liệu, chuẩn bị cho ta đi phỏng vấn, phỏng vấn ứng viên, đàm phán thỏa thuận, v.v. Khả năng dường như vô tận, và giá trị kinh tế tiềm năng của các agent này là rất lớn.

> **Cảnh báo**
>
> Agent chạy bằng AI là một lĩnh vực mới nổi, chưa có khung lý thuyết được xác lập để định nghĩa, phát triển và đánh giá chúng. Phần này là nỗ lực tốt nhất nhằm xây dựng một khung từ tài liệu hiện có, nhưng nó sẽ thay đổi cùng với lĩnh vực. So với phần còn lại của cuốn sách, phần này mang tính thử nghiệm hơn.

Phần này sẽ bắt đầu bằng tổng quan về agent, sau đó tiếp tục với hai khía cạnh quyết định khả năng của agent: công cụ (tool) và lập kế hoạch (planning). Agent, với cách vận hành mới, có những kiểu lỗi mới. Phần này sẽ kết thúc bằng việc bàn cách đánh giá agent để bắt được các lỗi đó.

Dù agent là thứ mới mẻ, chúng được xây trên những khái niệm đã xuất hiện trong cuốn sách này, gồm self-critique, chain-of-thought và structured output.

### Tổng quan về agent

Thuật ngữ *agent* đã được dùng trong nhiều ngữ cảnh kỹ thuật khác nhau, gồm nhưng không giới hạn ở software agent, intelligent agent, user agent, conversational agent và reinforcement learning agent. Vậy chính xác thì agent là gì?

Agent là bất cứ thứ gì có thể nhận thức môi trường của nó và tác động lên môi trường đó.[10] Điều này nghĩa là một agent được đặc trưng bởi *môi trường (environment)* mà nó hoạt động và *tập hành động* mà nó có thể thực hiện.

*Môi trường* mà một agent có thể hoạt động được xác định bởi use case của nó. Nếu một agent được phát triển để chơi game (ví dụ *Minecraft,* cờ vây, *Dota*), thì game đó là môi trường của nó. Nếu bạn muốn một agent thu thập document từ internet, môi trường là internet. Nếu agent của bạn là robot nấu ăn, nhà bếp là môi trường của nó. Môi trường của một agent xe tự lái là hệ thống đường sá và các khu vực lân cận.

*Tập hành động* mà một AI agent có thể thực hiện được mở rộng bởi các *công cụ* mà nó được tiếp cận. Nhiều ứng dụng chạy bằng generative AI mà bạn tương tác hằng ngày là agent có quyền dùng công cụ, dù là công cụ đơn giản. ChatGPT là một agent. Nó có thể tìm kiếm web, thực thi code Python và sinh hình ảnh. Hệ thống RAG là agent, còn text retriever, image retriever và SQL executor là công cụ của chúng.

Môi trường của agent và tập công cụ của nó phụ thuộc chặt chẽ vào nhau. Môi trường quyết định những công cụ nào agent có thể dùng được. Ví dụ, nếu môi trường là ván cờ vua, các hành động khả dĩ duy nhất của agent là những nước cờ hợp lệ. Tuy nhiên, kho công cụ (tool inventory) của agent lại giới hạn môi trường mà nó hoạt động được. Ví dụ, nếu hành động duy nhất của một robot là bơi, nó sẽ bị giới hạn trong môi trường nước.

Hình 6-8 minh họa SWE-agent ([Yang et al., 2024](https://arxiv.org/abs/2405.15793)), một agent được xây trên GPT-4. Môi trường của nó là máy tính với terminal và file system. Tập hành động của nó gồm duyệt repo, tìm file, xem file và sửa dòng.

![Hình 6-8. SWE-agent (Yang et al., 2024) là một coding agent có môi trường là máy tính.](images/06-rag-and-agents/fig-08.png)

*Hình 6-8. SWE-agent (Yang et al., 2024) là một coding agent có môi trường là máy tính và các hành động gồm điều hướng, tìm kiếm và chỉnh sửa. Phỏng theo hình gốc được cấp phép theo CC BY 4.0.*

Một AI agent được tạo ra để hoàn thành các task mà người dùng thường đưa ra trong input. Trong một AI agent, AI là bộ não xử lý thông tin nhận được, gồm task và phản hồi từ môi trường, lập kế hoạch một chuỗi hành động để đạt được task đó, và xác định xem task đã hoàn thành chưa.

Hãy quay lại hệ thống RAG với dữ liệu dạng bảng trong ví dụ Kitty Vogue. Đây là một agent đơn giản có ba hành động: sinh phản hồi, sinh câu truy vấn SQL và thực thi câu truy vấn SQL. Với truy vấn “Dự báo doanh thu bán Fruity Fedora trong ba tháng tới”, agent có thể thực hiện chuỗi hành động sau:

1. Suy luận về cách hoàn thành task này. Nó có thể quyết định rằng để dự đoán doanh số tương lai, trước tiên nó cần số liệu bán hàng của năm năm gần nhất. Lưu ý rằng suy luận của agent được thể hiện thành phản hồi trung gian.
2. Gọi chức năng sinh truy vấn SQL để tạo câu truy vấn lấy số liệu bán hàng năm năm gần nhất.
3. Gọi chức năng thực thi truy vấn SQL để chạy câu truy vấn này.
4. Suy luận về đầu ra của công cụ và cách chúng giúp dự đoán doanh số. Nó có thể quyết định rằng các số liệu này chưa đủ để đưa ra dự báo đáng tin cậy, có lẽ do thiếu giá trị. Khi đó nó quyết định rằng cũng cần thông tin về các chiến dịch marketing trước đây.
5. Gọi chức năng sinh truy vấn SQL để tạo các câu truy vấn về những chiến dịch marketing trước đây.
6. Gọi chức năng thực thi truy vấn SQL.
7. Suy luận rằng thông tin mới này đủ để giúp dự đoán doanh số tương lai. Sau đó nó sinh ra một dự báo.
8. Suy luận rằng task đã được hoàn thành thành công.

So với các use case không dùng agent, agent thường cần model mạnh hơn vì hai lý do:

- Lỗi cộng dồn: agent thường cần thực hiện nhiều bước để hoàn thành một task, và độ chính xác tổng thể giảm khi số bước tăng. Nếu độ chính xác của model là 95% mỗi bước, qua 10 bước độ chính xác sẽ tụt xuống 60%, và qua 100 bước chỉ còn 0,6%.
- Rủi ro cao hơn: khi có quyền dùng công cụ, agent có thể thực hiện những task có tác động lớn hơn, nhưng bất kỳ thất bại nào cũng có thể gây hậu quả nghiêm trọng hơn.

Một task cần nhiều bước có thể tốn thời gian và tiền bạc để chạy.[11] Tuy nhiên, nếu agent có thể tự chủ, chúng có thể tiết kiệm rất nhiều thời gian của con người, khiến chi phí bỏ ra trở nên xứng đáng.

Với một môi trường cho trước, thành công của agent trong môi trường đó phụ thuộc vào kho công cụ mà nó được tiếp cận và sức mạnh của AI planner. Hãy bắt đầu bằng việc xem xét các loại công cụ khác nhau mà model có thể dùng.

### Công cụ

Một hệ thống không cần tiếp cận công cụ bên ngoài mới là agent. Tuy nhiên, nếu không có công cụ bên ngoài, khả năng của agent sẽ bị hạn chế. Tự thân, một model thường chỉ thực hiện được một hành động: ví dụ, LLM sinh văn bản và image generator sinh hình ảnh. Công cụ bên ngoài khiến agent mạnh hơn rất nhiều.

Công cụ giúp agent vừa nhận thức môi trường vừa tác động lên môi trường. Hành động cho phép agent nhận thức môi trường là *read-only action* (hành động chỉ đọc), còn hành động cho phép agent tác động lên môi trường là *write action* (hành động ghi).

Phần này giới thiệu tổng quan về các công cụ bên ngoài. Cách sử dụng công cụ sẽ được bàn trong phần “Lập kế hoạch”.

Tập công cụ mà agent được tiếp cận là kho công cụ (tool inventory) của nó. Vì kho công cụ quyết định agent làm được gì, điều quan trọng là phải suy nghĩ kỹ xem nên cho agent những công cụ nào và bao nhiêu công cụ. Càng nhiều công cụ, agent càng có nhiều khả năng. Tuy nhiên, công cụ càng nhiều thì càng khó hiểu và tận dụng tốt chúng. Cần thử nghiệm để tìm ra bộ công cụ phù hợp, như sẽ bàn trong phần “Lựa chọn công cụ”.

Tùy môi trường của agent, có rất nhiều công cụ khả dĩ. Dưới đây là ba nhóm công cụ bạn có thể muốn cân nhắc: bổ sung kiến thức (tức xây dựng context), mở rộng khả năng, và công cụ cho phép agent tác động lên môi trường.

#### Bổ sung kiến thức

Tôi hy vọng rằng đến giờ cuốn sách này đã thuyết phục được bạn về tầm quan trọng của context liên quan đối với chất lượng phản hồi của model. Một nhóm công cụ quan trọng gồm những công cụ giúp bổ sung kiến thức cho agent. Một số đã được bàn: text retriever, image retriever và SQL executor. Các công cụ tiềm năng khác gồm tìm kiếm người trong nội bộ, inventory API trả về trạng thái các sản phẩm, truy xuất Slack, trình đọc email, v.v.

Nhiều công cụ như vậy bổ sung cho model các quy trình và thông tin riêng của tổ chức bạn. Tuy nhiên, công cụ cũng có thể cho model tiếp cận thông tin công khai, đặc biệt từ internet.

Duyệt web là một trong những khả năng được tích hợp sớm nhất và được mong đợi nhất vào các chatbot như ChatGPT. Duyệt web giúp model không bị lỗi thời. Model bị lỗi thời khi dữ liệu dùng để huấn luyện nó đã cũ. Nếu dữ liệu huấn luyện của model dừng ở tuần trước, nó sẽ không trả lời được các câu hỏi cần thông tin của tuần này trừ khi thông tin đó được cung cấp trong context. Không có duyệt web, model sẽ không thể cho bạn biết thời tiết, tin tức, sự kiện sắp tới, giá cổ phiếu, tình trạng chuyến bay, v.v.

Tôi dùng duyệt web như một thuật ngữ chung bao trùm mọi công cụ truy cập internet, gồm trình duyệt web và các API cụ thể như search API, news API, GitHub API, hoặc API mạng xã hội như của X, LinkedIn và Reddit.

Dù duyệt web cho phép agent tham chiếu thông tin cập nhật để sinh phản hồi tốt hơn và giảm hallucination, nó cũng có thể mở cửa cho agent đến những hố rác của internet. Hãy chọn Internet API cẩn thận.

#### Mở rộng khả năng

Nhóm công cụ thứ hai cần cân nhắc là những công cụ giải quyết các hạn chế cố hữu của AI model. Chúng là cách dễ dàng để tăng hiệu năng cho model. Ví dụ, AI model nổi tiếng là kém toán. Nếu bạn hỏi model 199.999 chia 292 bằng bao nhiêu, nhiều khả năng model sẽ trả lời sai. Tuy nhiên, phép tính này là chuyện vặt nếu model được dùng máy tính bỏ túi. Thay vì cố huấn luyện model giỏi số học, chỉ cần cho model dùng một công cụ thì tiết kiệm tài nguyên hơn nhiều.

Các công cụ đơn giản khác có thể tăng đáng kể khả năng của model gồm lịch, bộ chuyển đổi múi giờ, bộ chuyển đổi đơn vị (ví dụ từ lbs sang kg), và trình dịch có thể dịch qua lại những ngôn ngữ mà model không giỏi.

Công cụ phức tạp hơn nhưng mạnh mẽ là code interpreter. Thay vì huấn luyện model hiểu code, bạn có thể cho nó dùng code interpreter để thực thi một đoạn code, trả về kết quả hoặc phân tích lỗi của code. Khả năng này cho phép agent đóng vai trợ lý lập trình, nhà phân tích dữ liệu, và thậm chí trợ lý nghiên cứu biết viết code để chạy thí nghiệm và báo cáo kết quả. Tuy nhiên, việc tự động thực thi code đi kèm rủi ro bị tấn công code injection, như đã bàn trong “Defensive Prompt Engineering”. Các biện pháp bảo mật đúng đắn là cốt yếu để giữ an toàn cho bạn và người dùng.

Công cụ bên ngoài có thể biến một model chỉ xử lý văn bản hoặc chỉ xử lý hình ảnh thành multimodal. Ví dụ, một model chỉ sinh được văn bản có thể dùng một text-to-image model làm công cụ, nhờ đó sinh được cả văn bản lẫn hình ảnh. Với một yêu cầu bằng văn bản, AI planner của agent quyết định gọi sinh văn bản, sinh hình ảnh, hay cả hai. Đó là cách ChatGPT sinh được cả văn bản lẫn hình ảnh: nó dùng DALL-E làm image generator. Agent cũng có thể dùng code interpreter để sinh biểu đồ và đồ thị, trình biên dịch LaTeX để render công thức toán, hoặc trình duyệt để render trang web từ code HTML.

Tương tự, một model chỉ xử lý được input văn bản có thể dùng công cụ image captioning để xử lý hình ảnh và công cụ transcription để xử lý âm thanh. Nó có thể dùng công cụ OCR (optical character recognition) để đọc file PDF.

*Sử dụng công cụ có thể tăng hiệu năng của model đáng kể so với chỉ prompting hay thậm chí finetuning*. Chameleon ([Lu et al., 2023](https://arxiv.org/abs/2304.09842)) cho thấy một agent chạy bằng GPT-4, được bổ sung một bộ 13 công cụ, có thể vượt GPT-4 đơn lẻ trên nhiều benchmark. Ví dụ về các công cụ agent này dùng là truy xuất kiến thức, query generator, image captioner, text detector và tìm kiếm Bing.

Trên ScienceQA, một benchmark hỏi đáp khoa học, Chameleon cải thiện kết quả few-shot tốt nhất đã công bố thêm 11,37%. Trên TabMWP (Tabular Math Word Problems) (Lu et al., 2022), một benchmark gồm các câu hỏi toán trên bảng, Chameleon cải thiện độ chính xác thêm 17%.

#### Write action

Đến giờ, ta đã bàn về các read-only action cho phép model đọc từ nguồn dữ liệu của nó. Nhưng công cụ cũng có thể thực hiện write action, tạo thay đổi trên nguồn dữ liệu. SQL executor có thể lấy một bảng dữ liệu (đọc) nhưng cũng có thể thay đổi hoặc xóa bảng đó (ghi). Email API có thể đọc email nhưng cũng có thể trả lời nó. Banking API có thể lấy số dư hiện tại của bạn nhưng cũng có thể khởi tạo lệnh chuyển khoản.

Write action cho phép hệ thống làm được nhiều hơn. Chúng có thể giúp bạn tự động hóa toàn bộ quy trình tiếp cận khách hàng: nghiên cứu khách hàng tiềm năng, tìm thông tin liên hệ, soạn email, gửi email đầu tiên, đọc phản hồi, theo dõi tiếp, trích xuất đơn hàng, cập nhật cơ sở dữ liệu với đơn hàng mới, v.v.

Tuy nhiên, viễn cảnh trao cho AI khả năng tự động thay đổi cuộc sống của chúng ta thật đáng sợ. Cũng như bạn không nên trao cho thực tập sinh quyền xóa cơ sở dữ liệu production, bạn không nên cho phép một AI không đáng tin cậy khởi tạo lệnh chuyển khoản. Sự tin tưởng vào khả năng và các biện pháp bảo mật của hệ thống là cốt yếu. Bạn cần đảm bảo hệ thống được bảo vệ khỏi những kẻ xấu có thể tìm cách thao túng nó thực hiện các hành động gây hại.

Khi tôi nói chuyện với một nhóm người về AI agent tự chủ, thường sẽ có người nhắc đến xe tự lái. “Nếu ai đó hack vào xe để bắt cóc bạn thì sao?” Dù ví dụ xe tự lái có vẻ gây ám ảnh vì tính vật lý của nó, một hệ thống AI có thể gây hại mà không cần hiện diện trong thế giới vật lý. Nó có thể thao túng thị trường chứng khoán, đánh cắp bản quyền, xâm phạm quyền riêng tư, củng cố định kiến, phát tán thông tin sai lệch và tuyên truyền, và nhiều hơn nữa, như đã bàn trong “Defensive Prompt Engineering”.

Tất cả đều là những lo ngại chính đáng, và bất kỳ tổ chức nào muốn tận dụng AI đều cần nghiêm túc với an toàn (safety) và bảo mật (security). Tuy nhiên, điều này không có nghĩa là không bao giờ nên trao cho hệ thống AI khả năng hành động trong thế giới thực. Nếu ta có thể khiến mọi người tin tưởng một cỗ máy đưa mình vào vũ trụ, tôi hy vọng một ngày nào đó các biện pháp bảo mật sẽ đủ để ta tin tưởng các hệ thống AI tự chủ. Vả lại, con người cũng có thể mắc lỗi. Cá nhân tôi sẽ tin một chiếc xe tự lái chở mình hơn một người lạ bình thường.

Cũng như công cụ đúng đắn giúp con người năng suất hơn rất nhiều (bạn có hình dung nổi việc kinh doanh không có Excel hay xây nhà chọc trời không có cần cẩu không?), công cụ giúp model hoàn thành được nhiều task hơn. Nhiều nhà cung cấp model đã hỗ trợ tool use cho model của họ, tính năng thường gọi là function calling. Trong tương lai, tôi kỳ vọng function calling với bộ công cụ phong phú sẽ phổ biến ở hầu hết model.

### Lập kế hoạch

Cốt lõi của một foundation model agent là model chịu trách nhiệm giải quyết task. Một task được xác định bởi mục tiêu và các ràng buộc của nó. Ví dụ, một task là lên lịch chuyến đi hai tuần từ San Francisco đến Ấn Độ với ngân sách 5.000 USD. Mục tiêu là chuyến đi hai tuần. Ràng buộc là ngân sách.

Các task phức tạp đòi hỏi lập kế hoạch. Đầu ra của quá trình lập kế hoạch là một plan, tức lộ trình vạch ra các bước cần để hoàn thành task. Lập kế hoạch hiệu quả thường đòi hỏi model phải hiểu task, cân nhắc các phương án khác nhau để đạt được task đó, và chọn phương án hứa hẹn nhất.

Nếu bạn từng dự một cuộc họp lập kế hoạch nào, bạn biết lập kế hoạch là việc khó. Là một bài toán tính toán quan trọng, planning đã được nghiên cứu kỹ và phải cần nhiều tập sách mới trình bày hết. Ở đây tôi chỉ có thể lướt qua bề mặt.

#### Tổng quan về lập kế hoạch

Cho một task, có nhiều cách khả dĩ để phân rã nó, nhưng không phải cách nào cũng dẫn đến kết quả thành công. Trong số các lời giải đúng, một số hiệu quả hơn số khác. Xét truy vấn “Có bao nhiêu công ty chưa có doanh thu đã gọi được ít nhất 1 tỷ USD?” Có nhiều cách giải, nhưng để minh họa, hãy xét hai phương án:

1. Tìm tất cả công ty chưa có doanh thu, rồi lọc theo số vốn đã gọi.
2. Tìm tất cả công ty đã gọi được ít nhất 1 tỷ USD, rồi lọc theo doanh thu.

Phương án thứ hai hiệu quả hơn. Số công ty chưa có doanh thu nhiều hơn rất nhiều so với số công ty đã gọi được 1 tỷ USD. Nếu chỉ có hai phương án này, một intelligent agent nên chọn phương án 2.

Bạn có thể ghép planning với thực thi trong cùng một prompt. Ví dụ, bạn đưa cho model một prompt, yêu cầu nó suy nghĩ từng bước (chẳng hạn bằng chain-of-thought prompt), rồi thực thi các bước đó, tất cả trong một prompt. Nhưng nếu model đưa ra một plan 1.000 bước mà thậm chí không đạt được mục tiêu thì sao? Không có giám sát, agent có thể chạy các bước đó hàng giờ liền, lãng phí thời gian và tiền gọi API, trước khi bạn nhận ra nó chẳng đi đến đâu.

Để tránh thực thi vô ích, *planning* nên được tách rời khỏi *execution*. Bạn yêu cầu agent sinh plan trước, và chỉ sau khi plan này được *kiểm tra hợp lệ (validate)* thì mới thực thi. Plan có thể được validate bằng heuristic. Ví dụ, một heuristic đơn giản là loại các plan có hành động không hợp lệ. Nếu plan sinh ra cần tìm kiếm Google mà agent không được dùng Google Search, plan đó không hợp lệ. Một heuristic đơn giản khác có thể là loại mọi plan có hơn X bước. Plan cũng có thể được validate bằng AI judge. Bạn có thể yêu cầu một model đánh giá xem plan có hợp lý không hoặc làm sao cải thiện nó.

Nếu plan sinh ra bị đánh giá là kém, bạn có thể yêu cầu planner sinh plan khác. Nếu plan tốt, hãy thực thi. Nếu plan gồm các công cụ bên ngoài, function calling sẽ được gọi. Đầu ra từ việc thực thi plan sau đó lại cần được đánh giá. Lưu ý rằng plan sinh ra không nhất thiết phải là plan end-to-end cho toàn bộ task. Nó có thể là một plan nhỏ cho một subtask. Toàn bộ quá trình trông như Hình 6-9.

![Hình 6-9. Tách rời planning và execution để chỉ những plan đã được validate mới được thực thi.](images/06-rag-and-agents/fig-09.png)

*Hình 6-9. Tách rời planning và execution để chỉ những plan đã được validate mới được thực thi.*

Hệ thống của bạn giờ có ba thành phần: một thành phần sinh plan, một thành phần validate plan và một thành phần thực thi plan. Nếu coi mỗi thành phần là một agent thì đây là một multi-agent system.[12]

Để tăng tốc quá trình, thay vì sinh plan tuần tự, bạn có thể sinh nhiều plan song song và yêu cầu evaluator chọn plan hứa hẹn nhất. Đây lại là một trade-off latency/chi phí, vì sinh nhiều plan đồng thời sẽ tốn thêm chi phí.

Lập kế hoạch đòi hỏi hiểu được ý định đằng sau một task: người dùng đang cố làm gì với truy vấn này? Một intent classifier thường được dùng để giúp agent lập kế hoạch. Như đã trình bày trong phần “Chia task phức tạp thành các subtask đơn giản hơn”, intent classification có thể được thực hiện bằng một prompt khác hoặc một classification model được huấn luyện cho task này. Cơ chế intent classification có thể được coi là một agent khác trong multi-agent system của bạn.

Biết được intent có thể giúp agent chọn đúng công cụ. Ví dụ, với chăm sóc khách hàng, nếu truy vấn liên quan đến thanh toán, agent có thể cần công cụ lấy các khoản thanh toán gần đây của người dùng. Nhưng nếu truy vấn là về cách đặt lại mật khẩu, agent có thể cần truy cập chức năng truy xuất tài liệu.

> **Mẹo**
>
> Một số truy vấn có thể nằm ngoài phạm vi của agent. Intent classifier nên có khả năng phân loại yêu cầu là IRRELEVANT để agent có thể lịch sự từ chối, thay vì lãng phí FLOP nghĩ ra những lời giải bất khả thi.

Đến giờ, ta đã giả định rằng agent tự động hóa cả ba giai đoạn: sinh plan, validate plan và thực thi plan. Trên thực tế, con người có thể tham gia ở bất kỳ giai đoạn nào để hỗ trợ quá trình và giảm thiểu rủi ro. Một chuyên gia có thể đưa ra plan, validate plan, hoặc thực thi một phần plan. Ví dụ, với những task phức tạp mà agent gặp khó khăn khi sinh toàn bộ plan, chuyên gia có thể đưa ra một plan cấp cao để agent mở rộng thêm. Nếu plan có các thao tác rủi ro, như cập nhật cơ sở dữ liệu hay merge một thay đổi code, hệ thống có thể yêu cầu con người phê duyệt rõ ràng trước khi thực thi hoặc để con người tự thực hiện các thao tác đó. Để làm được vậy, bạn cần xác định rõ mức độ tự động hóa mà agent được phép có cho từng hành động.

Tóm lại, giải một task thường gồm các quá trình sau. Lưu ý rằng reflection không bắt buộc với agent, nhưng nó sẽ tăng đáng kể hiệu năng của agent:

1. *Sinh plan*: đưa ra plan để hoàn thành task này. Plan là một chuỗi các hành động dễ quản lý, nên quá trình này còn gọi là task decomposition (phân rã task).
2. *Reflection và sửa lỗi*: đánh giá plan vừa sinh. Nếu là plan tồi, sinh plan mới.
3. *Thực thi*: thực hiện các hành động đã vạch ra trong plan. Việc này thường gồm gọi các hàm cụ thể.
4. *Reflection và sửa lỗi*: khi nhận được kết quả của hành động, đánh giá các kết quả này và xác định xem mục tiêu đã đạt chưa. Nhận diện và sửa lỗi. Nếu mục tiêu chưa hoàn thành, sinh plan mới.

Bạn đã thấy một số kỹ thuật sinh plan và reflection trong cuốn sách này. Khi bạn yêu cầu model “suy nghĩ từng bước”, bạn đang yêu cầu nó phân rã task. Khi bạn yêu cầu model “kiểm tra xem câu trả lời của bạn có đúng không”, bạn đang yêu cầu nó reflect.

#### Foundation model làm planner

Một câu hỏi còn bỏ ngỏ là foundation model lập kế hoạch giỏi đến đâu. Nhiều nhà nghiên cứu cho rằng foundation model, ít nhất là những model xây trên autoregressive language model, không thể lập kế hoạch. Chief AI Scientist của Meta, Yann LeCun, khẳng định dứt khoát rằng [autoregressive LLM không thể lập kế hoạch](https://x.com/ylecun/status/1702027572077326505) (2023). Trong bài “Can LLMs Really Reason and Plan?”, [Kambhampati (2023)](https://oreil.ly/8_j7E) lập luận rằng LLM rất giỏi trích xuất kiến thức nhưng không giỏi lập kế hoạch. Kambhampati cho rằng các bài báo tuyên bố LLM có khả năng lập kế hoạch đã nhầm lẫn giữa kiến thức lập kế hoạch chung trích xuất từ LLM với các plan thực thi được. “Những plan mà LLM đưa ra có thể trông hợp lý với người dùng thông thường, nhưng vẫn dẫn đến các tương tác và lỗi khi thực thi.”

Tuy nhiên, dù có nhiều bằng chứng giai thoại rằng LLM lập kế hoạch kém, vẫn chưa rõ đó là do ta chưa biết dùng LLM đúng cách hay do về bản chất LLM không thể lập kế hoạch.

*Về cốt lõi, planning là một bài toán tìm kiếm (search problem)*. Bạn tìm kiếm trong số các con đường khác nhau dẫn đến mục tiêu, dự đoán kết quả (reward) của mỗi con đường, và chọn con đường có kết quả hứa hẹn nhất. Thường thì bạn có thể xác định rằng không tồn tại con đường nào đưa bạn đến mục tiêu.

Tìm kiếm thường đòi hỏi *backtracking* (quay lui). Ví dụ, hãy hình dung bạn đang ở một bước có hai hành động khả dĩ: A và B. Sau khi thực hiện hành động A, bạn rơi vào một trạng thái không hứa hẹn, nên bạn cần quay lui về trạng thái trước đó để thực hiện hành động B.

Một số người lập luận rằng autoregressive model chỉ sinh được hành động đi tới. Nó không thể quay lui để sinh hành động thay thế. Vì vậy, họ kết luận rằng autoregressive model không thể lập kế hoạch. Tuy nhiên, điều này không hẳn đúng. Sau khi thực thi một con đường với hành động A, nếu model xác định con đường này không hợp lý, nó có thể sửa lại con đường bằng hành động B, tức là thực chất đã backtrack. Model cũng luôn có thể bắt đầu lại và chọn con đường khác.

Cũng có thể LLM lập kế hoạch kém vì chúng không được cung cấp bộ công cụ cần thiết để lập kế hoạch. Để lập kế hoạch, cần biết không chỉ các hành động khả dĩ mà còn cả *kết quả tiềm năng của từng hành động*. Một ví dụ đơn giản: giả sử bạn muốn đi bộ lên núi. Các hành động khả dĩ của bạn là rẽ phải, rẽ trái, quay lại hoặc đi thẳng. Tuy nhiên, nếu rẽ phải sẽ khiến bạn rơi xuống vực thì có lẽ bạn không muốn cân nhắc hành động này. Nói theo kỹ thuật, một hành động đưa bạn từ trạng thái này sang trạng thái khác, và cần biết trạng thái kết quả để quyết định có thực hiện hành động hay không.

Điều này nghĩa là chỉ prompt model sinh ra một chuỗi hành động, như cách làm của kỹ thuật chain-of-thought prompting phổ biến, là không đủ. Bài báo “Reasoning with Language Model is Planning with World Model” ([Hao et al., 2023](https://arxiv.org/abs/2305.14992)) lập luận rằng một LLM, nhờ chứa rất nhiều thông tin về thế giới, có khả năng dự đoán kết quả của mỗi hành động. LLM này có thể kết hợp việc dự đoán kết quả đó để sinh ra các plan mạch lạc.

Ngay cả khi AI không thể lập kế hoạch, nó vẫn có thể là một phần của planner. Có thể bổ sung cho LLM một công cụ tìm kiếm và hệ thống theo dõi trạng thái để giúp nó lập kế hoạch.

> **Planner dùng foundation model (FM) so với planner dùng reinforcement learning (RL)**
>
> Agent là khái niệm cốt lõi trong RL, lĩnh vực được [Wikipedia](https://en.wikipedia.org/wiki/Reinforcement_learning) định nghĩa là “quan tâm đến cách một intelligent agent nên thực hiện hành động trong môi trường động nhằm tối đa hóa phần thưởng tích lũy.”
>
> RL agent và FM agent giống nhau ở nhiều điểm. Cả hai đều được đặc trưng bởi môi trường và các hành động khả dĩ. Khác biệt chính là cách planner của chúng hoạt động. Trong RL agent, planner được huấn luyện bằng một thuật toán RL. Huấn luyện RL planner này có thể tốn nhiều thời gian và tài nguyên. Trong FM agent, model chính là planner. Model này có thể được prompt hoặc finetune để cải thiện khả năng lập kế hoạch, và thường tốn ít thời gian, ít tài nguyên hơn.
>
> Tuy nhiên, không có gì ngăn một FM agent tích hợp các thuật toán RL để cải thiện hiệu năng. Tôi cho rằng về lâu dài, FM agent và RL agent sẽ hợp nhất.

#### Sinh plan

Cách đơn giản nhất để biến một model thành plan generator là prompt engineering. Hãy hình dung bạn muốn tạo một agent giúp khách hàng tìm hiểu về sản phẩm ở Kitty Vogue. Bạn cho agent này quyền dùng ba công cụ bên ngoài: truy xuất sản phẩm theo giá, truy xuất sản phẩm bán chạy nhất và truy xuất thông tin sản phẩm. Dưới đây là ví dụ về một prompt sinh plan. Prompt này chỉ để minh họa. Prompt trong production nhiều khả năng phức tạp hơn:

```text
SYSTEM PROMPT
Propose a plan to solve the task. You have access to 5 actions:
get_today_date()
fetch_top_products(start_date, end_date, num_products)
fetch_product_info(product_name)
generate_query(task_history, tool_output)
generate_response(query)

The plan must be a sequence of valid actions.

Examples
Task: "Tell me about Fruity Fedora"
Plan: [fetch_product_info, generate_query, generate_response]

Task: "What was the best selling product last week?"
Plan: [fetch_top_products, generate_query, generate_response]

Task: {USER INPUT}
Plan:
```

Có hai điều cần lưu ý về ví dụ này:

- Định dạng plan dùng ở đây (một danh sách hàm có tham số do agent suy ra) chỉ là một trong nhiều cách tổ chức control flow của agent.
- Hàm `generate_query` nhận lịch sử hiện tại của task và đầu ra công cụ mới nhất để sinh một truy vấn đưa vào response generator. Đầu ra công cụ ở mỗi bước được thêm vào lịch sử của task.

Với input của người dùng “Giá của sản phẩm bán chạy nhất tuần trước là bao nhiêu”, plan sinh ra có thể như sau:

```text
1. get_time()
2. fetch_top_products()
3. fetch_product_info()
4. generate_query()
5. generate_response()
```

Bạn có thể thắc mắc, “Thế còn tham số cần cho mỗi hàm thì sao?” Khó đoán trước chính xác các tham số, vì chúng thường được trích từ đầu ra của công cụ trước đó. Nếu bước đầu tiên, `get_time()`, trả ra “2030-09-13” thì agent có thể suy luận rằng bước tiếp theo nên được gọi với các tham số sau:

```python
retrieve_top_products(
      start_date=“2030-09-07”,
      end_date=“2030-09-13”,
      num_products=1
)
```

Thường thì không đủ thông tin để xác định giá trị tham số chính xác cho một hàm. Ví dụ, nếu người dùng hỏi “Giá trung bình của các sản phẩm bán chạy nhất là bao nhiêu?”, câu trả lời cho các câu hỏi sau là không rõ:

- Người dùng muốn xem bao nhiêu sản phẩm bán chạy nhất?
- Người dùng muốn sản phẩm bán chạy nhất của tuần trước, tháng trước, hay mọi thời điểm?

Điều này nghĩa là model thường xuyên phải đoán, và đoán có thể sai.

Vì cả chuỗi hành động lẫn các tham số kèm theo đều do AI model sinh ra, chúng có thể bị hallucinate. Hallucination có thể khiến model gọi một hàm không hợp lệ, hoặc gọi một hàm hợp lệ nhưng với tham số sai. Các kỹ thuật cải thiện hiệu năng của model nói chung có thể dùng để cải thiện khả năng lập kế hoạch của model.

Dưới đây là một vài cách giúp agent lập kế hoạch tốt hơn:

- Viết system prompt tốt hơn với nhiều ví dụ hơn.
- Mô tả công cụ và tham số của chúng tốt hơn để model hiểu chúng rõ hơn.
- Viết lại chính các hàm cho đơn giản hơn, chẳng hạn refactor một hàm phức tạp thành hai hàm đơn giản.
- Dùng model mạnh hơn. Nói chung, model mạnh hơn lập kế hoạch tốt hơn.
- Finetune một model cho việc sinh plan.

**Function calling**

Nhiều nhà cung cấp model hỗ trợ tool use cho model của họ, thực chất biến model thành agent. Công cụ là một hàm. Vì vậy, gọi một công cụ thường được gọi là *function calling*. Các model API khác nhau hoạt động khác nhau, nhưng nói chung function calling hoạt động như sau:

1. *Tạo kho công cụ.* Khai báo tất cả công cụ mà bạn có thể muốn model sử dụng. Mỗi công cụ được mô tả bằng điểm vào thực thi (ví dụ tên hàm), tham số và tài liệu của nó (ví dụ hàm làm gì và cần những tham số nào).
2. *Chỉ định những công cụ agent được dùng.* Vì các truy vấn khác nhau có thể cần công cụ khác nhau, nhiều API cho phép bạn chỉ định danh sách công cụ đã khai báo sẽ được dùng cho từng truy vấn. Một số còn cho phép kiểm soát tool use thêm bằng các thiết lập sau:

```text
required
```

Model phải dùng ít nhất một công cụ.

```text
none
```

Model không được dùng công cụ nào.

```text
auto
```

Model tự quyết định dùng công cụ nào.

Function calling được minh họa trong Hình 6-10. Hình được viết bằng pseudocode để đại diện được cho nhiều API. Để dùng một API cụ thể, hãy tham khảo tài liệu của nó.

![Hình 6-10. Ví dụ về một model dùng hai công cụ đơn giản.](images/06-rag-and-agents/fig-10.png)

*Hình 6-10. Ví dụ về một model dùng hai công cụ đơn giản.*

Với một truy vấn, một agent được định nghĩa như trong Hình 6-10 sẽ tự động sinh ra công cụ cần dùng và tham số của chúng. Một số function calling API đảm bảo chỉ sinh ra các hàm hợp lệ, dù không thể đảm bảo giá trị tham số đúng.

Ví dụ, với truy vấn “40 pound là bao nhiêu kilogram?”, agent có thể quyết định rằng nó cần công cụ `lbs_to_kg_tool` với một giá trị tham số là 40. Phản hồi của agent có thể như sau:

```python
response = ModelResponse(
   finish_reason='tool_calls',
   message=chat.Message(
       content=None,
       role='assistant',
       tool_calls=[
           ToolCall(
               function=Function(
                   arguments='{"lbs":40}',
                   name='lbs_to_kg'),
               type='function')
       ])
)
```

Từ phản hồi này, bạn có thể gọi hàm `lbs_to_kg(lbs=40)` và dùng đầu ra của nó để sinh câu trả lời cho người dùng.

> **Mẹo**
>
> Khi làm việc với agent, luôn yêu cầu hệ thống báo cáo giá trị tham số mà nó dùng cho mỗi lần gọi hàm. Kiểm tra các giá trị này để chắc rằng chúng đúng.

**Độ chi tiết của plan**

Plan là lộ trình vạch ra các bước cần để hoàn thành một task. Lộ trình có thể có các mức độ chi tiết khác nhau. Khi lập kế hoạch cho một năm, plan theo từng quý ở cấp cao hơn plan theo từng tháng, và plan theo tháng lại cấp cao hơn plan theo từng tuần.

Có một trade-off giữa planning và execution. Plan chi tiết thì khó sinh hơn nhưng dễ thực thi hơn. Plan cấp cao thì dễ sinh hơn nhưng khó thực thi hơn. Một cách lách trade-off này là lập kế hoạch theo phân cấp. Trước tiên, dùng một planner sinh plan cấp cao, chẳng hạn plan theo quý. Sau đó, với mỗi quý, dùng chính planner đó hoặc một planner khác để sinh plan theo tháng.

Đến giờ, mọi ví dụ plan sinh ra đều dùng đúng tên hàm, tức rất chi tiết. Vấn đề của cách này là kho công cụ của agent có thể thay đổi theo thời gian. Ví dụ, hàm lấy ngày hiện tại `get_time()` có thể được đổi tên thành `get_current_time()`. Khi một công cụ thay đổi, bạn sẽ phải cập nhật prompt và toàn bộ ví dụ. Dùng đúng tên hàm cũng khiến khó tái sử dụng planner giữa các use case có tool API khác nhau.

Nếu trước đó bạn đã finetune một model để sinh plan dựa trên kho công cụ cũ, bạn sẽ phải finetune lại model trên kho công cụ mới.

Để tránh vấn đề này, plan cũng có thể được sinh bằng ngôn ngữ tự nhiên hơn, ở cấp cao hơn so với tên hàm đặc thù theo domain. Ví dụ, với truy vấn “Giá của sản phẩm bán chạy nhất tuần trước là bao nhiêu”, agent có thể được chỉ dẫn xuất ra plan như sau:

```text
1. get current date
2. retrieve the best-selling product last week
3. retrieve product information
4. generate query
5. generate response
```

Dùng ngôn ngữ tự nhiên hơn giúp plan generator của bạn vững vàng hơn trước thay đổi của tool API. Nếu model của bạn được huấn luyện chủ yếu trên ngôn ngữ tự nhiên, nhiều khả năng nó hiểu và sinh plan bằng ngôn ngữ tự nhiên tốt hơn và ít hallucinate hơn.

Nhược điểm của cách này là bạn cần một translator để dịch mỗi hành động bằng ngôn ngữ tự nhiên thành lệnh thực thi được.[13] Tuy nhiên, dịch là task đơn giản hơn nhiều so với lập kế hoạch và có thể do các model yếu hơn đảm nhận với rủi ro hallucination thấp hơn.

**Plan phức tạp**

Các ví dụ plan đến giờ đều tuần tự: hành động tiếp theo trong plan *luôn* được thực thi sau khi hành động trước hoàn tất. Thứ tự mà các hành động có thể được thực thi gọi là *control flow*. Dạng tuần tự chỉ là một loại control flow. Các loại control flow khác gồm song song (parallel), câu lệnh if và vòng lặp for. Danh sách sau tổng quan về từng control flow, gồm cả tuần tự để so sánh:

- **Sequential (tuần tự)**: Thực thi task B sau khi task A hoàn tất, có thể vì task B phụ thuộc vào task A. Ví dụ, câu truy vấn SQL chỉ thực thi được sau khi đã được dịch từ input ngôn ngữ tự nhiên.
- **Parallel (song song)**: Thực thi task A và B cùng lúc. Ví dụ, với truy vấn “Tìm cho tôi các sản phẩm bán chạy nhất dưới 100 USD”, agent có thể trước tiên lấy 100 sản phẩm bán chạy nhất rồi, với mỗi sản phẩm, lấy giá của nó.
- **If statement (câu lệnh if)**: Thực thi task B hoặc task C tùy đầu ra của bước trước. Ví dụ, agent trước tiên xem báo cáo thu nhập của NVIDIA. Dựa trên báo cáo này, nó có thể quyết định bán hoặc mua cổ phiếu NVIDIA.
- **For loop (vòng lặp for)**: Lặp lại việc thực thi task A cho đến khi thỏa một điều kiện cụ thể. Ví dụ, liên tục sinh số ngẫu nhiên cho đến khi được một số nguyên tố.

Các control flow khác nhau này được minh họa trong Hình 6-11.

![Hình 6-11. Ví dụ về các thứ tự khác nhau mà một plan có thể được thực thi.](images/06-rag-and-agents/fig-11.png)

*Hình 6-11. Ví dụ về các thứ tự khác nhau mà một plan có thể được thực thi.*

Trong kỹ thuật phần mềm truyền thống, điều kiện cho control flow là chính xác. Với agent chạy bằng AI, AI model quyết định control flow. Các plan có control flow không tuần tự khó sinh hơn và cũng khó dịch thành lệnh thực thi hơn.

Khi đánh giá một agent framework, hãy kiểm tra nó hỗ trợ những control flow nào. Ví dụ, nếu hệ thống cần duyệt mười website, nó có làm đồng thời được không? Thực thi song song có thể giảm đáng kể latency mà người dùng cảm nhận.

#### Reflection và sửa lỗi

Ngay cả plan tốt nhất cũng cần được liên tục đánh giá và điều chỉnh để tối đa hóa khả năng thành công. Dù reflection không hoàn toàn cần thiết để agent hoạt động, nó cần thiết để agent thành công.

Reflection có thể hữu ích ở nhiều chỗ trong quá trình xử lý task:

- Sau khi nhận truy vấn của người dùng, để đánh giá yêu cầu có khả thi không.
- Sau khi sinh plan ban đầu, để đánh giá plan có hợp lý không.
- Sau mỗi bước thực thi, để đánh giá nó có đi đúng hướng không.
- Sau khi toàn bộ plan đã được thực thi, để xác định task đã hoàn thành chưa.

Reflection và sửa lỗi là hai cơ chế khác nhau đi đôi với nhau. Reflection sinh ra những nhận định giúp phát hiện lỗi cần sửa.

Reflection có thể do chính agent đó thực hiện bằng self-critique prompt. Nó cũng có thể do một thành phần riêng đảm nhận, chẳng hạn một scorer chuyên biệt: một model xuất ra điểm số cụ thể cho mỗi kết quả.

Được đề xuất lần đầu bởi ReAct ([Yao et al., 2022](https://arxiv.org/abs/2210.03629)), việc đan xen suy luận và hành động đã trở thành pattern phổ biến cho agent. Yao et al. dùng thuật ngữ “reasoning” để bao hàm cả planning lẫn reflection. Ở mỗi bước, agent được yêu cầu giải thích suy nghĩ của mình (planning), thực hiện hành động, rồi phân tích quan sát (reflection), cho đến khi agent cho rằng task đã xong. Agent thường được prompt, kèm ví dụ, để sinh đầu ra theo định dạng sau:

```text
Thought 1: …
Act 1: …
Observation 1: …

… [continue until reflection determines that the task is finished] …

Thought N: …
Act N: Finish [Response to query]
```

Hình 6-12 cho thấy ví dụ một agent theo khung ReAct trả lời một câu hỏi từ HotpotQA ([Yang et al., 2018](https://arxiv.org/abs/1809.09600)), một benchmark cho multi-hop question answering (trả lời câu hỏi nhiều bước).

Bạn có thể cài đặt reflection trong thiết lập multi-agent: một agent lập kế hoạch và thực hiện hành động, một agent khác đánh giá kết quả sau mỗi bước hoặc sau một số bước.[14]

Nếu phản hồi của agent không hoàn thành được task, bạn có thể prompt agent reflect xem vì sao nó thất bại và làm sao cải thiện. Dựa trên gợi ý này, agent sinh plan mới. Điều này cho phép agent học từ sai lầm của mình. Ví dụ, với một task sinh code, evaluator có thể đánh giá rằng code sinh ra trượt ⅓ số test case. Agent khi đó reflect rằng lý do thất bại là nó đã không tính đến các mảng mà mọi số đều âm. Actor sau đó sinh code mới, có tính đến các mảng toàn số âm.

![Hình 6-12. Một ReAct agent đang hoạt động.](images/06-rag-and-agents/fig-12.png)

*Hình 6-12. Một ReAct agent đang hoạt động. Hình ảnh từ bài báo ReAct (Yao et al., 2022). Hình được cấp phép theo CC BY 4.0.*

Đây là cách tiếp cận mà Reflexion ([Shinn et al., 2023](https://arxiv.org/abs/2303.11366)) áp dụng. Trong khung này, reflection được tách thành hai module: evaluator đánh giá kết quả và self-reflection module phân tích điều gì đã sai. Hình 6-13 cho thấy ví dụ các Reflexion agent đang hoạt động. Các tác giả dùng thuật ngữ “trajectory” để chỉ plan. Ở mỗi bước, sau khi đánh giá và self-reflection, agent đề xuất một trajectory mới.

So với sinh plan, reflection tương đối dễ cài đặt và có thể mang lại cải thiện hiệu năng tốt đến bất ngờ. Nhược điểm của cách tiếp cận này là latency và chi phí. Thought, observation và đôi khi cả action có thể tốn rất nhiều token để sinh, làm tăng chi phí và latency mà người dùng cảm nhận, đặc biệt với các task có nhiều bước trung gian. Để dẫn agent tuân theo định dạng, tác giả của cả ReAct và Reflexion đều dùng rất nhiều ví dụ trong prompt. Điều này làm tăng chi phí tính toán input token và giảm không gian context dành cho thông tin khác.

![Hình 6-13. Ví dụ về cách các Reflexion agent hoạt động.](images/06-rag-and-agents/fig-13.png)

*Hình 6-13. Ví dụ về cách các Reflexion agent hoạt động. Hình ảnh từ [Reflexion GitHub repo.](https://github.com/noahshinn/reflexion)*

#### Lựa chọn công cụ

Vì công cụ thường đóng vai trò cốt yếu trong sự thành công của task, việc lựa chọn công cụ cần được cân nhắc cẩn thận. Công cụ nên trao cho agent phụ thuộc vào môi trường và task, nhưng cũng phụ thuộc vào AI model vận hành agent.

Không có cẩm nang chắc chắn đúng nào về cách chọn bộ công cụ tốt nhất. Các tài liệu về agent dùng nhiều kho công cụ rất khác nhau. Ví dụ, Toolformer ([Schick et al., 2023](https://arxiv.org/abs/2302.04761)) đã finetune GPT-J để học năm công cụ. Chameleon ([Lu et al., 2023](https://arxiv.org/abs/2304.09842)) dùng 13 công cụ. Trong khi đó, Gorilla ([Patil et al., 2023](https://arxiv.org/abs/2305.15334)) thử prompt agent chọn đúng API call trong số 1.645 API.

Càng nhiều công cụ, agent càng nhiều khả năng. Tuy nhiên, công cụ càng nhiều thì càng khó dùng hiệu quả. Điều này tương tự việc con người khó thành thạo một bộ công cụ lớn. Thêm công cụ cũng đồng nghĩa thêm mô tả công cụ, có thể không vừa với context của model.

Giống nhiều quyết định khác khi xây ứng dụng AI, lựa chọn công cụ đòi hỏi thử nghiệm và phân tích. Dưới đây là một vài việc bạn có thể làm để hỗ trợ quyết định:

- So sánh hiệu năng của agent với các bộ công cụ khác nhau.
- Thực hiện ablation study để xem hiệu năng của agent giảm bao nhiêu nếu bỏ một công cụ khỏi kho. Nếu bỏ được một công cụ mà hiệu năng không giảm, hãy bỏ nó.
- Tìm những công cụ mà agent thường xuyên dùng sai. Nếu một công cụ tỏ ra quá khó đối với agent (ví dụ prompting công phu, thậm chí finetuning, vẫn không làm model học được cách dùng), hãy thay công cụ đó.
- Vẽ phân bố các lần gọi công cụ để xem công cụ nào được dùng nhiều nhất và ít nhất. Hình 6-14 cho thấy sự khác biệt về mẫu sử dụng công cụ của GPT-4 và ChatGPT trong Chameleon (Lu et al., 2023).

![Hình 6-14. Các model và task khác nhau thể hiện các mẫu sử dụng công cụ khác nhau.](images/06-rag-and-agents/fig-14.png)

*Hình 6-14. Các model và task khác nhau thể hiện các mẫu sử dụng công cụ khác nhau. Hình ảnh từ Lu et al. (2023). Phỏng theo hình gốc được cấp phép theo CC BY 4.0.*

Các thí nghiệm của Lu et al. (2023) còn cho thấy hai điểm:

1. Task khác nhau cần công cụ khác nhau. ScienceQA, task trả lời câu hỏi khoa học, phụ thuộc vào công cụ truy xuất kiến thức nhiều hơn hẳn so với TabMWP, task giải toán trên bảng.
2. Model khác nhau có sở thích công cụ khác nhau. Ví dụ, GPT-4 dường như chọn bộ công cụ rộng hơn ChatGPT. ChatGPT dường như ưa image captioning, còn GPT-4 dường như ưa truy xuất kiến thức.

> **Mẹo**
>
> Khi đánh giá một agent framework, hãy đánh giá nó hỗ trợ những planner và công cụ nào. Các framework khác nhau có thể tập trung vào những loại công cụ khác nhau. Ví dụ, AutoGPT tập trung vào API mạng xã hội (Reddit, X và Wikipedia), còn Composio tập trung vào API doanh nghiệp (Google Apps, GitHub và Slack).
>
> Vì nhu cầu của bạn nhiều khả năng sẽ thay đổi theo thời gian, hãy đánh giá xem việc mở rộng agent để tích hợp công cụ mới dễ đến đâu.

Con người chúng ta năng suất hơn không chỉ nhờ dùng các công cụ được trao, mà còn nhờ tạo ra những công cụ ngày càng mạnh từ những công cụ đơn giản hơn. Liệu AI có thể tạo công cụ mới từ các công cụ ban đầu của nó không?

Chameleon (Lu et al., 2023) đề xuất nghiên cứu tool transition (chuyển tiếp công cụ): sau công cụ *X*, agent có khả năng gọi công cụ *Y* đến đâu? Hình 6-15 cho thấy ví dụ về tool transition. Nếu hai công cụ thường được dùng cùng nhau, chúng có thể được gộp thành một công cụ lớn hơn. Nếu agent biết thông tin này, bản thân agent có thể kết hợp các công cụ ban đầu để liên tục xây dựng những công cụ phức tạp hơn.

![Hình 6-15. Một cây tool transition của Lu et al. (2023).](images/06-rag-and-agents/fig-15.png)

*Hình 6-15. Một cây tool transition của Lu et al. (2023). Phỏng theo hình gốc được cấp phép theo CC BY 4.0.*

Vogager ([Wang et al., 2023](https://arxiv.org/abs/2305.16291)) đề xuất một skill manager để theo dõi các skill (công cụ) mới mà agent thu nhận được nhằm tái sử dụng về sau. Mỗi skill là một chương trình code. Khi skill manager xác định một skill mới tạo là hữu ích (ví dụ vì nó đã giúp agent hoàn thành một task), nó thêm skill này vào skill library (về khái niệm tương tự kho công cụ). Skill này có thể được lấy ra sau đó để dùng cho các task khác.

Ở phần trước của mục này, ta đã nói rằng thành công của agent trong một môi trường phụ thuộc vào kho công cụ và khả năng lập kế hoạch của nó. Thất bại ở một trong hai khía cạnh có thể khiến agent thất bại. Phần tiếp theo sẽ bàn về các failure mode khác nhau của agent và cách đánh giá chúng.

### Failure mode của agent và cách đánh giá

Đánh giá là việc phát hiện thất bại. Agent thực hiện task càng phức tạp thì càng có nhiều điểm có thể thất bại. Ngoài các failure mode chung của mọi ứng dụng AI đã bàn ở Chương 3 và 4, agent còn có những lỗi riêng do planning, thực thi công cụ và hiệu quả gây ra. Một số lỗi dễ bắt hơn những lỗi khác.

Để đánh giá một agent, hãy xác định các failure mode của nó và đo tần suất xảy ra của từng failure mode.

Tôi đã tạo một benchmark đơn giản để minh họa các failure mode khác nhau này, bạn có thể xem trên [GitHub repository](https://github.com/aie-book) của cuốn sách. Cũng có các benchmark và leaderboard cho agent như [Berkeley Function Calling Leaderboard](https://oreil.ly/lKB61), [AgentOps evaluation harness](https://github.com/AgentOps-AI/agentops) và [TravelPlanner benchmark](https://github.com/OSU-NLP-Group/TravelPlanner).

#### Lỗi planning

Planning khó và có thể thất bại theo nhiều cách. Kiểu lỗi planning phổ biến nhất là lỗi sử dụng công cụ. Agent có thể sinh một plan có một hoặc nhiều lỗi sau:

- **Công cụ không hợp lệ**: Ví dụ, nó sinh plan chứa `bing_search`, nhưng `bing_search` không có trong kho công cụ của agent.
- **Công cụ hợp lệ, tham số không hợp lệ**: Ví dụ, nó gọi `lbs_to_kg` với hai tham số. `lbs_to_kg` có trong kho công cụ nhưng chỉ cần một tham số, `lbs`.
- **Công cụ hợp lệ, giá trị tham số sai**: Ví dụ, nó gọi `lbs_to_kg` với một tham số `lbs`, nhưng dùng giá trị 100 cho lbs trong khi đúng ra phải là 120.

Một kiểu lỗi planning khác là lỗi mục tiêu: agent không đạt được mục tiêu. Nguyên nhân có thể là plan không giải quyết được task, hoặc giải quyết được task nhưng không tuân thủ các ràng buộc. Để minh họa, hãy hình dung bạn yêu cầu model lên kế hoạch chuyến đi hai tuần từ San Francisco đến Hà Nội với ngân sách 5.000 USD. Agent có thể lên kế hoạch một chuyến đi từ San Francisco đến Thành phố Hồ Chí Minh, hoặc lên kế hoạch chuyến đi hai tuần từ San Francisco đến Hà Nội vượt xa ngân sách.

Một ràng buộc phổ biến thường bị bỏ qua khi đánh giá agent là thời gian. Trong nhiều trường hợp, thời gian agent cần không quan trọng lắm, vì bạn có thể giao task cho agent và chỉ cần xem lại khi nó xong. Tuy nhiên, trong nhiều trường hợp, agent càng tốn thời gian thì càng kém hữu ích. Ví dụ, nếu bạn yêu cầu agent soạn hồ sơ xin tài trợ mà agent hoàn thành sau hạn nộp thì agent chẳng giúp được bao nhiêu.

Một kiểu lỗi planning thú vị là do lỗi trong reflection. Agent tin chắc rằng nó đã hoàn thành task trong khi chưa. Ví dụ, bạn yêu cầu agent xếp 50 người vào 30 phòng khách sạn. Agent có thể chỉ xếp 40 người và khăng khăng rằng task đã hoàn thành.

Để đánh giá agent về lỗi planning, một cách là tạo một planning dataset trong đó mỗi ví dụ là một tuple `(task, tool inventory)`. Với mỗi task, dùng agent sinh K plan. Tính các metric sau:

1. Trong tất cả plan sinh ra, có bao nhiêu plan hợp lệ?
2. Với một task cho trước, trung bình agent phải sinh bao nhiêu plan để có một plan hợp lệ?
3. Trong tất cả lần gọi công cụ, bao nhiêu lần hợp lệ?
4. Công cụ không hợp lệ bị gọi thường xuyên đến đâu?
5. Công cụ hợp lệ bị gọi với tham số không hợp lệ thường xuyên đến đâu?
6. Công cụ hợp lệ bị gọi với giá trị tham số sai thường xuyên đến đâu?

Phân tích đầu ra của agent để tìm các mẫu. Agent thất bại nhiều hơn ở loại task nào? Bạn có giả thuyết vì sao không? Model thường mắc lỗi với những công cụ nào? Một số công cụ có thể khó dùng hơn với agent. Bạn có thể cải thiện khả năng dùng một công cụ khó của agent bằng prompting tốt hơn, nhiều ví dụ hơn hoặc finetuning. Nếu tất cả đều không được, bạn có thể cân nhắc thay công cụ này bằng thứ dễ dùng hơn.

#### Lỗi công cụ

Lỗi công cụ xảy ra khi đúng công cụ được dùng nhưng đầu ra của công cụ sai. Một failure mode là công cụ đơn giản cho ra đầu ra sai. Ví dụ, image captioner trả về mô tả sai, hoặc SQL query generator trả về câu truy vấn SQL sai.

Nếu agent chỉ sinh plan cấp cao và có một translation module tham gia dịch từng hành động trong plan thành lệnh thực thi, lỗi có thể xảy ra do dịch sai.

Lỗi công cụ cũng có thể xảy ra vì agent không được tiếp cận đúng công cụ cho task. Một ví dụ hiển nhiên là khi task cần lấy giá cổ phiếu hiện tại từ internet mà agent không có quyền truy cập internet.

Lỗi công cụ phụ thuộc vào từng công cụ. Mỗi công cụ cần được kiểm thử độc lập. Luôn in ra mỗi lần gọi công cụ và đầu ra của nó để bạn có thể kiểm tra và đánh giá. Nếu bạn có translator, hãy tạo benchmark để đánh giá nó.

Phát hiện lỗi do thiếu công cụ đòi hỏi hiểu được những công cụ nào nên được dùng. Nếu agent thường xuyên thất bại ở một domain cụ thể, có thể do nó thiếu công cụ cho domain này. Hãy làm việc với các chuyên gia domain và quan sát họ sẽ dùng công cụ gì.

#### Hiệu quả

Agent có thể sinh một plan hợp lệ dùng đúng công cụ để hoàn thành task, nhưng plan đó có thể kém hiệu quả. Dưới đây là một vài thứ bạn có thể muốn theo dõi để đánh giá hiệu quả của agent:

- Trung bình agent cần bao nhiêu bước để hoàn thành một task?
- Trung bình agent tốn bao nhiêu chi phí để hoàn thành một task?
- Mỗi hành động thường mất bao lâu? Có hành động nào đặc biệt tốn thời gian hoặc đắt đỏ không?

Bạn có thể so các metric này với baseline, có thể là một agent khác hoặc một người vận hành. Khi so AI agent với người, hãy nhớ rằng con người và AI có cách vận hành rất khác nhau, nên điều được coi là hiệu quả với con người có thể kém hiệu quả với AI và ngược lại. Ví dụ, ghé 100 trang web có thể kém hiệu quả với một người chỉ xem được mỗi lần một trang, nhưng là chuyện vặt với một AI agent có thể ghé tất cả trang web cùng lúc.

Trong chương này, ta đã bàn chi tiết cách hệ thống RAG và agent vận hành. Cả hai pattern thường phải xử lý lượng thông tin vượt quá giới hạn context của model. Một memory system bổ sung cho context của model trong việc xử lý thông tin có thể nâng cao đáng kể khả năng của nó. Giờ hãy tìm hiểu memory system hoạt động ra sao.

## Memory

Memory (bộ nhớ) là các cơ chế cho phép model lưu giữ và sử dụng thông tin. Memory system đặc biệt hữu ích cho các ứng dụng giàu kiến thức như RAG và các ứng dụng nhiều bước như agent. Hệ thống RAG dựa vào memory cho context được bổ sung của nó, thứ có thể lớn dần qua nhiều lượt khi nó truy xuất thêm thông tin. Hệ thống agentic cần memory để lưu chỉ dẫn, ví dụ, context, kho công cụ, plan, đầu ra công cụ, reflection và nhiều thứ khác. Dù RAG và agent đặt ra yêu cầu cao hơn với memory, memory có lợi cho mọi ứng dụng AI cần lưu giữ thông tin.

Một AI model thường có ba cơ chế memory chính:

- **Internal knowledge (kiến thức nội tại)**: Bản thân model là một cơ chế memory, vì nó giữ lại kiến thức từ dữ liệu được huấn luyện. Kiến thức này là *internal knowledge* của nó. Internal knowledge của model không đổi trừ khi chính model được cập nhật. Model có thể truy cập kiến thức này trong mọi truy vấn.
- **Short-term memory (bộ nhớ ngắn hạn)**: Context của model là một cơ chế memory. Các tin nhắn trước đó trong cuộc hội thoại có thể được thêm vào context của model, cho phép model tận dụng chúng để sinh các phản hồi sau. Context của model có thể được coi là *short-term memory* của nó vì nó không tồn tại qua các task (truy vấn). Nó truy cập nhanh, nhưng dung lượng có hạn. Do đó, nó thường dùng để lưu thông tin quan trọng nhất cho task hiện tại.
- **Long-term memory (bộ nhớ dài hạn)**: Các nguồn dữ liệu bên ngoài mà model truy cập được qua retrieval, như trong hệ thống RAG, là một cơ chế memory. Đây có thể coi là *long-term memory* của model, vì nó được duy trì qua các task. Khác với internal knowledge của model, thông tin trong long-term memory có thể bị xóa mà không cần cập nhật model.

Con người cũng có những cơ chế memory tương tự. Cách thở là internal knowledge của bạn. Bạn thường không quên cách thở trừ khi gặp rắc rối nghiêm trọng. Short-term memory của bạn chứa thông tin liên quan trực tiếp đến việc bạn đang làm, chẳng hạn tên của người bạn vừa gặp. Long-term memory của bạn được mở rộng bằng sách, máy tính, ghi chép, v.v.

Dùng cơ chế memory nào cho dữ liệu của bạn phụ thuộc vào tần suất sử dụng. Thông tin thiết yếu cho mọi task nên được đưa vào internal knowledge của model qua training hoặc finetuning. Thông tin hiếm khi cần nên nằm trong long-term memory. Short-term memory dành cho thông tin tức thời, gắn với context cụ thể. Ba cơ chế memory này được minh họa trong Hình 6-16.

![Hình 6-16. Thứ bậc thông tin của một agent.](images/06-rag-and-agents/fig-16.png)

*Hình 6-16. Thứ bậc thông tin của một agent.*

Memory là thiết yếu để con người hoạt động. Khi các ứng dụng AI phát triển, lập trình viên nhanh chóng nhận ra memory cũng quan trọng với AI model. Nhiều công cụ quản lý memory cho AI model đã được phát triển, và nhiều nhà cung cấp model đã tích hợp memory bên ngoài. Bổ sung memory system cho AI model mang lại nhiều lợi ích. Dưới đây chỉ là một vài trong số đó:

- **Quản lý tràn thông tin trong một phiên**: Trong quá trình thực thi task, agent thu được rất nhiều thông tin mới, có thể vượt quá context length tối đa của agent. Thông tin dư thừa có thể được lưu trong memory system có long-term memory.
- **Duy trì thông tin giữa các phiên**: Một AI coach gần như vô dụng nếu mỗi lần muốn xin lời khuyên, bạn lại phải kể toàn bộ câu chuyện đời mình. Một AI assistant sẽ gây khó chịu nếu cứ quên sở thích của bạn. Được tiếp cận lịch sử hội thoại có thể cho phép agent cá nhân hóa hành động cho bạn. Ví dụ, khi bạn xin gợi ý sách, nếu model nhớ rằng trước đây bạn từng rất thích *The Three-Body Problem* (Tam Thể), nó có thể gợi ý những cuốn tương tự.
- **Tăng tính nhất quán của model**: Nếu bạn hỏi tôi một câu hỏi chủ quan hai lần, như chấm điểm một câu đùa từ 1 đến 5, tôi có nhiều khả năng trả lời nhất quán hơn hẳn nếu nhớ câu trả lời trước. Tương tự, nếu AI model có thể tham chiếu các câu trả lời trước của mình, nó có thể điều chỉnh các câu trả lời sau cho nhất quán.
- **Giữ toàn vẹn cấu trúc dữ liệu**: Vì văn bản vốn phi cấu trúc, dữ liệu lưu trong context của một model dựa trên văn bản là phi cấu trúc. Bạn có thể đưa dữ liệu có cấu trúc vào context. Ví dụ, bạn có thể đưa một bảng vào context theo từng dòng, nhưng không có gì đảm bảo model sẽ hiểu đây là một bảng. Một memory system có khả năng lưu dữ liệu có cấu trúc có thể giúp giữ toàn vẹn cấu trúc của dữ liệu. Ví dụ, nếu bạn yêu cầu agent tìm khách hàng tiềm năng, agent có thể tận dụng một bảng tính Excel để lưu các khách hàng đó. Agent cũng có thể dùng queue để lưu chuỗi hành động cần thực hiện.

Một memory system cho AI model thường gồm hai chức năng:

- Memory management: quản lý thông tin nào nên được lưu trong short-term memory và long-term memory.
- Memory retrieval: truy xuất thông tin liên quan đến task từ long-term memory.

Memory retrieval tương tự RAG retrieval, vì long-term memory là một nguồn dữ liệu bên ngoài. Trong phần này, tôi sẽ tập trung vào memory management. Memory management thường gồm hai thao tác: *thêm (add)* và *xóa (delete)* memory. Nếu dung lượng lưu trữ memory không bị giới hạn, việc xóa có thể không cần thiết. Điều này có thể đúng với long-term memory vì bộ lưu trữ bên ngoài tương đối rẻ và dễ mở rộng. Tuy nhiên, short-term memory bị giới hạn bởi context length tối đa của model, do đó cần có chiến lược về việc thêm gì và xóa gì.

Long-term memory có thể dùng để chứa phần tràn ra từ short-term memory. Thao tác này phụ thuộc vào việc bạn muốn dành bao nhiêu không gian cho short-term memory. Với một truy vấn cho trước, context đưa vào model gồm cả short-term memory và thông tin được truy xuất từ long-term memory. Vì vậy, dung lượng short-term của model được quyết định bởi phần context dành cho thông tin truy xuất từ long-term memory. Ví dụ, nếu dành riêng 30% context thì model chỉ có thể dùng tối đa 70% giới hạn context cho short-term memory. Khi đạt ngưỡng này, phần tràn có thể được chuyển sang long-term memory.

Giống nhiều thành phần đã bàn trước đó trong chương này, memory management không phải là thứ riêng của ứng dụng AI. Quản lý bộ nhớ là nền tảng của mọi hệ thống dữ liệu, và nhiều chiến lược đã được phát triển để dùng bộ nhớ hiệu quả.

Chiến lược đơn giản nhất là FIFO, first in, first out (vào trước, ra trước). Thứ được thêm vào short-term memory đầu tiên sẽ là thứ đầu tiên bị chuyển ra bộ lưu trữ bên ngoài. Khi cuộc hội thoại dài ra, các nhà cung cấp API như OpenAI có thể bắt đầu bỏ phần đầu cuộc hội thoại. Các framework như LangChain có thể cho phép giữ lại N tin nhắn cuối hoặc N token cuối. Trong một cuộc hội thoại dài, chiến lược này giả định rằng các tin nhắn đầu ít liên quan đến cuộc thảo luận hiện tại. Tuy nhiên, giả định này có thể sai một cách tai hại. Trong một số cuộc hội thoại, các tin nhắn đầu tiên có thể mang nhiều thông tin nhất, đặc biệt khi chúng nêu mục đích của cuộc hội thoại.[15] Dù FIFO dễ cài đặt, nó có thể khiến model đánh mất thông tin quan trọng.[16]

Các chiến lược tinh vi hơn loại bỏ phần dư thừa. Ngôn ngữ con người chứa sự dư thừa để tăng độ rõ ràng và bù cho khả năng hiểu lầm. Nếu có cách tự động phát hiện sự dư thừa, dung lượng memory chiếm dụng sẽ giảm đáng kể.

Một cách loại bỏ dư thừa là dùng bản tóm tắt cuộc hội thoại. Bản tóm tắt này có thể do chính model đó hoặc model khác sinh ra. Tóm tắt, kết hợp với theo dõi named entity, có thể đưa bạn đi rất xa. [Bae et al. (2022)](https://arxiv.org/abs/2210.08750) còn đi thêm một bước. Sau khi có bản tóm tắt, các tác giả muốn dựng một memory mới bằng cách ghép memory với những thông tin then chốt mà bản tóm tắt bỏ sót. Họ phát triển một classifier, với mỗi câu trong memory và mỗi câu trong bản tóm tắt, xác định nên thêm chỉ một trong hai, cả hai, hay không câu nào vào memory mới.

Ngược lại, [Liu et al. (2023)](https://arxiv.org/abs/2311.08719v1) dùng cách tiếp cận reflection. Sau mỗi hành động, agent được yêu cầu làm hai việc:

1. Reflect về thông tin vừa được sinh ra.
2. Xác định xem thông tin mới này nên được chèn vào memory, nên hợp nhất với memory hiện có, hay nên thay thế một thông tin khác, đặc biệt khi thông tin kia đã lỗi thời và mâu thuẫn với thông tin mới.

Khi gặp các mẩu thông tin mâu thuẫn nhau, một số người chọn giữ cái mới hơn. Một số người nhờ AI model phán xét nên giữ cái nào. Xử lý mâu thuẫn thế nào tùy thuộc vào use case. Có mâu thuẫn có thể khiến agent bị rối nhưng cũng có thể giúp nó khai thác các góc nhìn khác nhau.

## Tổng kết

Với sự phổ biến của RAG và tiềm năng của agent, những độc giả đọc sớm đã nói rằng đây là chương họ hào hứng nhất.

Chương này bắt đầu với RAG, pattern xuất hiện trước trong hai pattern. Nhiều task đòi hỏi lượng kiến thức nền rộng, thường vượt quá context window của model. Ví dụ, code copilot có thể cần tiếp cận toàn bộ codebase, và trợ lý nghiên cứu có thể cần phân tích nhiều cuốn sách. Ban đầu được phát triển để vượt qua giới hạn context của model, RAG còn cho phép sử dụng thông tin hiệu quả hơn, nâng chất lượng phản hồi đồng thời giảm chi phí. Ngay từ những ngày đầu của foundation model, đã rõ ràng rằng pattern RAG sẽ vô cùng giá trị cho nhiều ứng dụng, và từ đó nó đã được áp dụng nhanh chóng trong cả các use case tiêu dùng lẫn doanh nghiệp.

RAG dùng quy trình hai bước. Trước tiên nó truy xuất thông tin liên quan từ bộ nhớ bên ngoài, rồi dùng thông tin này để sinh phản hồi chính xác hơn. Thành công của hệ thống RAG phụ thuộc vào chất lượng của retriever. Term-based retriever, như Elasticsearch và BM25, cài đặt nhẹ nhàng hơn nhiều và có thể cho baseline mạnh. Embedding-based retriever tốn tính toán hơn nhưng có tiềm năng vượt các thuật toán term-based.

Embedding-based retrieval chạy bằng vector search, thứ cũng là xương sống của nhiều ứng dụng internet cốt lõi như search và recommender system. Nhiều thuật toán vector search phát triển cho các ứng dụng này có thể dùng cho RAG.

Pattern RAG có thể được xem là trường hợp đặc biệt của agent, trong đó retriever là một công cụ mà model có thể dùng. Cả hai pattern đều cho phép model lách giới hạn context và cập nhật hơn, nhưng pattern agentic còn làm được nhiều hơn thế. Agent được xác định bởi môi trường của nó và các công cụ nó tiếp cận được. Trong một agent chạy bằng AI, AI là planner phân tích task được giao, cân nhắc các lời giải khác nhau và chọn lời giải hứa hẹn nhất. Một task phức tạp có thể cần nhiều bước để giải, đòi hỏi một model mạnh để lập kế hoạch. Khả năng lập kế hoạch của model có thể được tăng cường bằng reflection và một memory system giúp nó theo dõi tiến độ.

Bạn trao cho model càng nhiều công cụ, model càng nhiều khả năng, cho phép nó giải những task khó hơn. Tuy nhiên, agent càng tự động hóa cao thì thất bại của nó càng có thể thảm khốc. Tool use khiến agent phơi nhiễm trước nhiều rủi ro bảo mật đã bàn ở Chương 5. Để agent hoạt động trong thế giới thực, cần đặt ra các cơ chế phòng thủ nghiêm ngặt.

Cả RAG và agent đều làm việc với lượng thông tin lớn, thường vượt quá context length tối đa của model nền. Điều này đòi hỏi phải đưa vào một memory system để quản lý và sử dụng toàn bộ thông tin mà model có. Chương này kết thúc bằng một thảo luận ngắn về hình dạng của thành phần này.

RAG và agent đều là các phương pháp dựa trên prompt, vì chúng tác động đến chất lượng của model chỉ qua input mà không sửa đổi bản thân model. Dù chúng cho phép xây nhiều ứng dụng đáng kinh ngạc, việc sửa đổi model nền có thể mở ra còn nhiều khả năng hơn. Làm điều đó thế nào sẽ là chủ đề của chương tiếp theo.

**Chú thích**

[1] Model được dùng là một loại [recurrent neural network](https://en.wikipedia.org/wiki/Recurrent_neural_network) có tên [LSTM](https://en.wikipedia.org/wiki/Long_short-term_memory) (Long Short-Term Memory). LSTM là kiến trúc thống trị của deep learning cho natural language processing (NLP) trước khi kiến trúc transformer chiếm lĩnh vào năm 2018.

[2] Cùng thời gian đó, một bài báo khác cũng từ Facebook, “How Context Affects Language Models’ Factual Predictions” ([Petroni et al.,](https://arxiv.org/abs/2005.04611) [*arXiv*](https://arxiv.org/abs/2005.04611)[, May 2020](https://arxiv.org/abs/2005.04611)), cho thấy bổ sung một hệ thống retrieval cho pre-trained language model có thể cải thiện mạnh hiệu năng của model trên các câu hỏi về sự kiện.

[3] Cảm ơn Chetan Tekur đã đưa ra ví dụ này.

[4] Định luật Parkinson thường được phát biểu là “Công việc sẽ phình ra cho đầy khoảng thời gian có sẵn để hoàn thành nó.” Tôi có một lý thuyết tương tự: context của một ứng dụng sẽ phình ra cho đầy giới hạn context mà model nó dùng hỗ trợ.

[5] Information retrieval đã được mô tả từ những năm 1920 trong các bằng sáng chế của Emanuel Goldberg về một “cỗ máy thống kê” để tìm kiếm tài liệu lưu trên phim. Xem [“The History of Information Retrieval Research”](https://oreil.ly/-JJYn) (Sanderson and Croft, *Proceedings of the IEEE, 100: Special Centennial Issue,* April 2012).

[6] Ai muốn tìm hiểu thêm về BM25, tôi giới thiệu bài này của các tác giả BM25: [“The Probabilistic Relevance Framework: BM25 and Beyond”](https://oreil.ly/aDmhb) (Robertson and Zaragoza, *Foundations and Trends in Information Retrieval* 3 No. 4, 2009)

[7] [Aravind Srinivas, CEO của Perplexity](https://x.com/AravSrinivas/status/1737886080555446552), đã tweet rằng “Tạo ra một cải tiến thực sự so với BM25 hay full-text search là việc khó”.

[8] Quy trình retrieval của RAG có nhiều bước giống với hệ thống recommender truyền thống.

[9] Một số đội cho tôi biết hệ thống retrieval của họ hoạt động tốt nhất khi dữ liệu được tổ chức theo dạng hỏi và đáp.

[10] *Artificial Intelligence: A Modern Approach* (1995) định nghĩa agent là bất cứ thứ gì có thể được xem là nhận thức môi trường qua sensor và tác động lên môi trường đó qua actuator.

[11] Một lời phàn nàn thời kỳ đầu của agent là agent chỉ giỏi đốt API credit của bạn.

[12] Vì hầu hết workflow agentic đủ phức tạp để gồm nhiều thành phần, hầu hết agent là multi-agent.

[13] Chameleon ([Lu et al., 2023](https://arxiv.org/abs/2304.09842)) gọi translator này là program generator.

[14] Điều này làm tôi nhớ đến phương pháp agent actor-critic (AC) ([Konda and Tsitsiklis, 1999](https://oreil.ly/UziTE)) trong reinforcement learning.

[15] Với hội thoại giữa người với người, có thể điều ngược lại mới đúng nếu vài tin nhắn đầu chỉ là lời xã giao.

[16] Các chiến lược dựa trên mức độ sử dụng, như loại bỏ thông tin ít được dùng nhất, khó hơn, vì bạn cần có cách biết khi nào model dùng đến một thông tin nhất định.
