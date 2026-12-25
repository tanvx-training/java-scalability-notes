# Chương 4. Tích hợp các Bounded Context

Pattern bounded context không chỉ bảo vệ tính nhất quán của ubiquitous language mà còn cho phép việc mô hình hóa. Bạn không thể xây dựng một mô hình nếu không nêu rõ mục đích của nó, tức ranh giới của nó. Ranh giới phân chia trách nhiệm của các ngôn ngữ. Ngôn ngữ trong một bounded context có thể mô hình hóa business domain để giải một vấn đề cụ thể. Một bounded context khác có thể biểu diễn cùng các business entity đó nhưng mô hình hóa chúng để giải một vấn đề khác.

Hơn nữa, các mô hình trong các bounded context khác nhau có thể được phát triển và triển khai độc lập. Dù vậy, bản thân các bounded context không độc lập. Cũng như một hệ thống không thể được xây từ các thành phần độc lập (các thành phần phải tương tác với nhau để đạt mục tiêu tổng thể của hệ thống), các bản triển khai trong những bounded context cũng thế. Dù có thể tiến hóa độc lập, chúng phải tích hợp với nhau. Kết quả là luôn có những điểm tiếp xúc giữa các bounded context. Chúng được gọi là *contract* (hợp đồng).

Nhu cầu về contract xuất phát từ sự khác biệt trong mô hình và ngôn ngữ của các bounded context. Vì mỗi contract ảnh hưởng đến nhiều hơn một bên, chúng cần được định nghĩa và điều phối. Ngoài ra, theo định nghĩa, hai bounded context đang dùng hai ubiquitous language khác nhau. Ngôn ngữ nào sẽ được dùng cho mục đích tích hợp? Những mối quan tâm về tích hợp này nên được đánh giá và giải quyết trong thiết kế của giải pháp.

Trong chương này, bạn sẽ học về các pattern của domain-driven design để định nghĩa quan hệ và tích hợp giữa các bounded context. Các pattern này được quyết định bởi bản chất sự cộng tác giữa những đội làm trên các bounded context. Chúng ta sẽ chia các pattern thành ba nhóm, mỗi nhóm đại diện cho một kiểu cộng tác giữa các đội: cooperation, customer–supplier và separate ways.

## Cooperation

Các pattern cooperation (hợp tác) liên quan đến những bounded context được triển khai bởi các đội có giao tiếp tốt, đã thành nếp.

Trường hợp đơn giản nhất là các bounded context do cùng một đội triển khai. Điều này cũng áp dụng cho các đội có mục tiêu phụ thuộc nhau, khi thành công của đội này phụ thuộc vào thành công của đội kia và ngược lại. Một lần nữa, tiêu chí chính ở đây là chất lượng giao tiếp và cộng tác giữa các đội.

Hãy xem hai pattern DDD phù hợp cho các đội hợp tác: pattern partnership và shared kernel.

### Partnership

Trong mô hình partnership (đối tác), việc tích hợp giữa các bounded context được điều phối một cách ad hoc. Một đội có thể thông báo cho đội thứ hai về một thay đổi trong API, và đội thứ hai sẽ hợp tác và thích ứng: không kịch tính, không xung đột (xem Hình 4-1).

![Hình 4-1. Mô hình partnership](images/04-integrating-bounded-contexts/fig-01.png)

*Hình 4-1. Mô hình partnership*

Sự điều phối tích hợp ở đây là hai chiều. Không đội nào áp đặt ngôn ngữ dùng để định nghĩa contract. Các đội có thể tự giải quyết khác biệt và chọn giải pháp phù hợp nhất. Hơn nữa, cả hai bên cùng hợp tác giải quyết mọi vấn đề tích hợp có thể nảy sinh. Không đội nào muốn chặn đường đội kia.

Để tích hợp thành công theo cách này cần có các thực hành cộng tác đã thành nếp, mức độ cam kết cao và đồng bộ thường xuyên giữa các đội. Về kỹ thuật, cần continuous integration các thay đổi của cả hai đội để rút ngắn thêm vòng phản hồi tích hợp.

Pattern này có thể không phù hợp với các đội phân tán về địa lý vì có thể gặp khó khăn về đồng bộ và giao tiếp.

### Shared Kernel

Dù bounded context là ranh giới mô hình, vẫn có những trường hợp cùng một mô hình của một subdomain, hoặc một phần của nó, được hiện thực trong nhiều bounded context. Điều then chốt cần nhấn mạnh là mô hình dùng chung được thiết kế theo nhu cầu của tất cả các bounded context. Hơn nữa, mô hình dùng chung phải nhất quán giữa tất cả các bounded context đang dùng nó.

Ví dụ, hãy xét một hệ thống doanh nghiệp dùng một mô hình may đo riêng để quản lý quyền của người dùng. Mỗi người dùng có thể được cấp quyền trực tiếp hoặc thừa hưởng từ một trong các đơn vị tổ chức mà họ thuộc về. Hơn nữa, mỗi bounded context có thể sửa đổi mô hình phân quyền, và thay đổi mà mỗi bounded context áp dụng phải ảnh hưởng đến mọi bounded context khác đang dùng mô hình đó (xem Hình 4-2).

![Hình 4-2. Shared kernel](images/04-integrating-bounded-contexts/fig-02.png)

*Hình 4-2. Shared kernel*

#### Phạm vi dùng chung

Mô hình chồng lấn gắn chặt vòng đời của các bounded context tham gia. Một thay đổi với mô hình dùng chung có tác động tức thì lên tất cả các bounded context. Do đó, để giảm thiểu hiệu ứng dây chuyền của thay đổi, mô hình chồng lấn nên được giới hạn, chỉ để lộ phần mô hình mà cả hai bounded context buộc phải hiện thực. Lý tưởng nhất, shared kernel (hạt nhân dùng chung) chỉ gồm các contract tích hợp và các cấu trúc dữ liệu nhằm truyền qua ranh giới giữa các bounded context.

#### Triển khai

Shared kernel được hiện thực sao cho mọi sửa đổi với mã nguồn của nó được phản ánh ngay lập tức trong tất cả bounded context đang dùng nó.

Nếu tổ chức dùng cách tiếp cận mono-repository, đó có thể là cùng những file nguồn được nhiều bounded context tham chiếu. Nếu không thể dùng repository chung, shared kernel có thể được tách thành một dự án riêng và được các bounded context tham chiếu như một thư viện liên kết. Dù theo cách nào, mỗi thay đổi với shared kernel phải kích hoạt integration test cho tất cả bounded context bị ảnh hưởng.

Cần continuous integration các thay đổi vì shared kernel thuộc về nhiều bounded context. Không lan truyền thay đổi của shared kernel đến mọi bounded context liên quan sẽ dẫn đến sự không nhất quán trong mô hình: các bounded context có thể dựa vào bản hiện thực lỗi thời của shared kernel, dẫn đến hỏng dữ liệu và/hoặc lỗi lúc chạy.

#### Khi nào dùng shared kernel

Tiêu chí áp dụng bao trùm của pattern shared kernel là chi phí trùng lặp so với chi phí điều phối. Vì pattern này tạo ra phụ thuộc mạnh giữa các bounded context tham gia, chỉ nên áp dụng khi chi phí trùng lặp cao hơn chi phí điều phối; nói cách khác, chỉ khi việc tích hợp những thay đổi mà cả hai bounded context áp vào mô hình dùng chung sẽ tốn công hơn việc điều phối thay đổi trong codebase dùng chung.

Chênh lệch giữa chi phí tích hợp và chi phí trùng lặp phụ thuộc vào tính biến động của mô hình. Nó thay đổi càng thường xuyên thì chi phí tích hợp càng cao. Do đó, shared kernel sẽ tự nhiên được áp dụng cho các subdomain thay đổi nhiều nhất: core subdomain.

Theo một nghĩa nào đó, pattern shared kernel mâu thuẫn với các nguyên tắc của bounded context đã giới thiệu ở chương trước. Nếu các bounded context tham gia không do cùng một đội triển khai, việc đưa vào shared kernel mâu thuẫn với nguyên tắc một đội duy nhất nên sở hữu một bounded context. Mô hình chồng lấn, tức shared kernel, trên thực tế đang được nhiều đội cùng phát triển.

Đó là lý do việc dùng shared kernel phải được biện minh. Nó là một ngoại lệ thực dụng cần cân nhắc kỹ. Một trường hợp phổ biến để hiện thực shared kernel là khi vấn đề giao tiếp hoặc cộng tác ngăn cản việc áp dụng pattern partnership, ví dụ do ràng buộc địa lý hoặc chính trị tổ chức. Triển khai một chức năng liên quan chặt chẽ mà không điều phối đúng mức sẽ dẫn đến vấn đề tích hợp, mô hình lệch đồng bộ và tranh cãi xem mô hình nào được thiết kế tốt hơn. Giảm thiểu phạm vi của shared kernel giúp kiểm soát phạm vi của thay đổi dây chuyền, và kích hoạt integration test cho mỗi thay đổi là cách buộc phát hiện sớm các vấn đề tích hợp.

Một trường hợp phổ biến khác để áp dụng pattern shared kernel, dù chỉ tạm thời, là hiện đại hóa dần một hệ thống legacy. Trong kịch bản như vậy, codebase dùng chung có thể là một giải pháp trung gian thực dụng để phân rã dần hệ thống thành các bounded context.

Cuối cùng, shared kernel có thể phù hợp để tích hợp các bounded context do cùng một đội sở hữu và triển khai. Trong trường hợp đó, việc tích hợp ad hoc các bounded context (tức partnership) có thể “làm nhòe” ranh giới của các context theo thời gian. Có thể dùng shared kernel để định nghĩa tường minh các contract tích hợp của bounded context.

## Customer–Supplier

Nhóm pattern cộng tác thứ hai chúng ta xem xét là các pattern customer–supplier (khách hàng–nhà cung cấp). Như Hình 4-3, một trong các bounded context, supplier, cung cấp dịch vụ cho các customer của nó. Bên cung cấp dịch vụ là “upstream” (thượng nguồn), còn customer hay consumer là “downstream” (hạ nguồn).

![Hình 4-3. Quan hệ customer–supplier](images/04-integrating-bounded-contexts/fig-03.png)

*Hình 4-3. Quan hệ customer–supplier*

Khác với trường hợp cooperation, cả hai đội (upstream và downstream) có thể thành công một cách độc lập. Do đó, trong đa số trường hợp ta có sự mất cân bằng quyền lực: đội upstream hoặc đội downstream có thể áp đặt contract tích hợp.

Mục này sẽ bàn ba pattern giải quyết các chênh lệch quyền lực như vậy: pattern conformist, anticorruption layer và open-host service.

### Conformist

Trong một số trường hợp, cán cân quyền lực nghiêng về đội upstream, đội này không có động lực thực sự để hỗ trợ nhu cầu của các client. Thay vào đó, họ chỉ cung cấp contract tích hợp được định nghĩa theo mô hình của riêng họ: chấp nhận hoặc thôi. Sự mất cân bằng như vậy có thể do tích hợp với các nhà cung cấp dịch vụ bên ngoài tổ chức hoặc đơn giản do chính trị tổ chức.

Nếu đội downstream có thể chấp nhận mô hình của đội upstream, quan hệ giữa các bounded context được gọi là *conformist* (tuân theo). Downstream tuân theo mô hình của bounded context upstream, như Hình 4-4.

![Hình 4-4. Quan hệ conformist](images/04-integrating-bounded-contexts/fig-04.png)

*Hình 4-4. Quan hệ conformist*

Quyết định của đội downstream từ bỏ một phần quyền tự chủ có thể được biện minh theo nhiều cách. Ví dụ, contract mà đội upstream công bố có thể là một mô hình chuẩn ngành đã vững chắc, hoặc đơn giản là đủ tốt cho nhu cầu của đội downstream.

Pattern tiếp theo giải quyết trường hợp consumer không sẵn lòng chấp nhận mô hình của supplier.

### Anticorruption Layer

Như trong pattern conformist, cán cân quyền lực của quan hệ này vẫn nghiêng về service upstream. Tuy nhiên, ở đây bounded context downstream không sẵn lòng tuân theo. Thay vào đó, nó có thể dịch mô hình của bounded context upstream sang một mô hình may đo cho nhu cầu của mình thông qua một anticorruption layer (lớp chống nhiễm bẩn), như Hình 4-5.

![Hình 4-5. Tích hợp qua anticorruption layer](images/04-integrating-bounded-contexts/fig-05.png)

*Hình 4-5. Tích hợp qua anticorruption layer*

Pattern anticorruption layer giải quyết các kịch bản mà việc tuân theo mô hình của supplier là không mong muốn hoặc không đáng công, chẳng hạn:

- **Khi bounded context downstream chứa một core subdomain**: Mô hình của core subdomain cần được chú ý đặc biệt, và bám theo mô hình của supplier có thể cản trở việc mô hình hóa problem domain.
- **Khi mô hình upstream kém hiệu quả hoặc bất tiện cho nhu cầu của consumer**: Nếu một bounded context tuân theo một mớ hỗn độn, nó có nguy cơ tự trở thành mớ hỗn độn. Điều này thường xảy ra khi tích hợp với các hệ thống legacy.
- **Khi contract của supplier thay đổi thường xuyên**: Consumer muốn bảo vệ mô hình của mình khỏi những thay đổi liên tục. Với anticorruption layer, thay đổi trong mô hình của supplier chỉ ảnh hưởng đến cơ chế dịch.

Từ góc độ mô hình hóa, việc dịch mô hình của supplier cách ly consumer downstream khỏi những khái niệm ngoại lai không liên quan đến bounded context của nó. Nhờ đó, nó đơn giản hóa ubiquitous language và mô hình của consumer.

Ở Chương 9, chúng ta sẽ khám phá các cách khác nhau để hiện thực một anticorruption layer.

### Open-Host Service

Pattern này giải quyết các trường hợp quyền lực nghiêng về phía consumer. Supplier muốn bảo vệ consumer của mình và cung cấp dịch vụ tốt nhất có thể.

Để bảo vệ consumer khỏi thay đổi trong mô hình triển khai (implementation model), supplier upstream tách rời implementation model khỏi public interface. Sự tách rời này cho phép supplier phát triển mô hình triển khai và mô hình công khai với tốc độ khác nhau, như Hình 4-6.

![Hình 4-6. Tích hợp qua open-host service](images/04-integrating-bounded-contexts/fig-06.png)

*Hình 4-6. Tích hợp qua open-host service*

Public interface của supplier không nhằm tuân theo ubiquitous language của nó. Thay vào đó, nó nhằm công bố một giao thức tiện lợi cho consumer, được diễn đạt bằng ngôn ngữ hướng tích hợp. Vì vậy, giao thức công khai này được gọi là *published language* (ngôn ngữ công bố).

Theo một nghĩa nào đó, pattern open-host service là phiên bản đảo ngược của anticorruption layer: thay vì consumer, supplier hiện thực việc dịch mô hình nội bộ của mình.

Việc tách rời implementation model và integration model của bounded context cho bounded context upstream sự tự do phát triển phần triển khai mà không ảnh hưởng đến các context downstream. Dĩ nhiên, điều đó chỉ khả thi nếu implementation model đã sửa vẫn có thể được dịch sang published language mà consumer đang dùng.

Hơn nữa, việc tách rời integration model cho phép bounded context upstream đồng thời công bố nhiều phiên bản của published language, để consumer chuyển dần sang phiên bản mới (xem Hình 4-7).

![Hình 4-7. Open-host service công bố nhiều phiên bản của published language](images/04-integrating-bounded-contexts/fig-07.png)

*Hình 4-7. Open-host service công bố nhiều phiên bản của published language*

## Separate Ways

Lựa chọn cộng tác cuối cùng là không cộng tác gì cả. Pattern này có thể xuất hiện vì nhiều lý do, trong các trường hợp các đội không muốn hoặc không thể cộng tác. Chúng ta sẽ xem vài lý do ở đây.

### Vấn đề giao tiếp

Một lý do phổ biến để tránh cộng tác là khó khăn giao tiếp do quy mô tổ chức hoặc chính trị nội bộ. Khi các đội khó cộng tác và đồng thuận, để mỗi bên đi một đường (separate ways) và nhân đôi chức năng trong nhiều bounded context có thể tiết kiệm chi phí hơn.

### Generic Subdomain

Bản chất của subdomain bị nhân đôi cũng có thể là lý do để các đội đi đường riêng. Khi subdomain đang xét là generic, và nếu giải pháp generic dễ tích hợp, tích hợp nó cục bộ trong từng bounded context có thể tiết kiệm hơn. Một ví dụ là logging framework; để một bounded context công bố nó thành service thì chẳng mấy hợp lý. Độ phức tạp tăng thêm khi tích hợp giải pháp như vậy sẽ lớn hơn lợi ích của việc không nhân đôi chức năng ở nhiều context. Nhân đôi chức năng sẽ rẻ hơn cộng tác.

### Khác biệt về mô hình

Khác biệt giữa mô hình của các bounded context cũng có thể là lý do để chọn separate ways. Các mô hình có thể khác nhau đến mức quan hệ conformist là bất khả, và hiện thực anticorruption layer sẽ tốn kém hơn nhân đôi chức năng. Trong trường hợp đó, một lần nữa, để các đội đi đường riêng sẽ tiết kiệm hơn.

> **Lưu ý**
>
> Nên tránh pattern separate ways khi tích hợp core subdomain. Nhân đôi bản triển khai của những subdomain như vậy sẽ đi ngược lại chiến lược của công ty là hiện thực chúng theo cách hiệu quả và tối ưu nhất.

## Context Map

Sau khi phân tích các pattern tích hợp giữa các bounded context của hệ thống, chúng ta có thể vẽ chúng lên một context map (bản đồ ngữ cảnh), như Hình 4-8.

![Hình 4-8. Context map](images/04-integrating-bounded-contexts/fig-08.png)

*Hình 4-8. Context map*

Context map là biểu diễn trực quan các bounded context của hệ thống và các tích hợp giữa chúng. Ký pháp trực quan này mang lại cái nhìn chiến lược giá trị ở nhiều cấp độ:

- **Thiết kế mức cao**: Context map cho cái nhìn tổng quan về các thành phần của hệ thống và các mô hình chúng hiện thực.
- **Pattern giao tiếp**: Context map mô tả các pattern giao tiếp giữa các đội, ví dụ đội nào đang cộng tác và đội nào chuộng các pattern tích hợp “bớt thân mật” hơn, như anticorruption layer và separate ways.
- **Vấn đề tổ chức**: Context map có thể cho thấy các vấn đề tổ chức. Ví dụ, điều đó nghĩa là gì nếu mọi consumer downstream của một đội upstream nào đó đều phải dùng đến anticorruption layer, hoặc nếu tất cả các trường hợp separate ways tập trung quanh cùng một đội?

### Bảo trì

Lý tưởng nhất, context map nên được đưa vào dự án ngay từ đầu, và được cập nhật để phản ánh việc thêm bounded context mới và sửa đổi các bounded context hiện có.

Vì context map có thể chứa thông tin bắt nguồn từ công việc của nhiều đội, tốt nhất nên xem việc bảo trì context map là nỗ lực chung: mỗi đội chịu trách nhiệm cập nhật các tích hợp của mình với những bounded context khác.

Context map có thể được quản lý và bảo trì dưới dạng code, bằng công cụ như [Context Mapper](https://contextmapper.org/).

### Hạn chế

Điều quan trọng cần lưu ý là việc vẽ context map có thể là nhiệm vụ đầy thách thức. Khi các bounded context của hệ thống bao gồm nhiều subdomain, có thể có nhiều pattern tích hợp cùng hoạt động. Ví dụ, trong Hình 4-9, bạn thấy hai bounded context với hai pattern tích hợp: partnership và anticorruption layer.

![Hình 4-9. Context map phức tạp](images/04-integrating-bounded-contexts/fig-09.png)

*Hình 4-9. Context map phức tạp*

Hơn nữa, ngay cả khi các bounded context chỉ giới hạn trong một subdomain, vẫn có thể có nhiều pattern tích hợp cùng hoạt động, ví dụ khi các module của subdomain đòi hỏi những chiến lược tích hợp khác nhau.

## Kết luận

Các bounded context không độc lập. Chúng phải tương tác với nhau. Các pattern sau định nghĩa những cách khác nhau để tích hợp bounded context:

- **Partnership**: Các bounded context được tích hợp một cách ad hoc.
- **Shared kernel**: Hai hay nhiều bounded context được tích hợp bằng cách chia sẻ một mô hình chồng lấn có giới hạn, thuộc về tất cả bounded context tham gia.
- **Conformist**: Consumer tuân theo mô hình của bên cung cấp dịch vụ.
- **Anticorruption layer**: Consumer dịch mô hình của bên cung cấp dịch vụ sang mô hình phù hợp với nhu cầu của mình.
- **Open-host service**: Bên cung cấp dịch vụ hiện thực một published language, là mô hình được tối ưu cho nhu cầu của các consumer.
- **Separate ways**: Nhân đôi một chức năng nào đó ít tốn kém hơn cộng tác và tích hợp nó.

Các tích hợp giữa bounded context có thể được vẽ lên context map. Công cụ này cho cái nhìn về thiết kế mức cao của hệ thống, các pattern giao tiếp và các vấn đề tổ chức.

Giờ bạn đã học về các công cụ và kỹ thuật của domain-driven design để phân tích và mô hình hóa business domain, chúng ta sẽ chuyển góc nhìn từ chiến lược sang chiến thuật. Trong Phần II, bạn sẽ học các cách khác nhau để hiện thực domain logic, tổ chức kiến trúc mức cao và điều phối giao tiếp giữa các thành phần của hệ thống.

## Bài tập

1. Pattern tích hợp nào không bao giờ nên dùng cho core subdomain?
  - a. Shared kernel
  - b. Open-host service
  - c. Anticorruption layer
  - d. Separate ways
2. Subdomain downstream nào có khả năng hiện thực anticorruption layer hơn?
  - a. Core subdomain
  - b. Supporting subdomain
  - c. Generic subdomain
3. Subdomain upstream nào có khả năng hiện thực open-host service hơn? Chọn tất cả đáp án đúng.
  - a. Core subdomain
  - b. Supporting subdomain
  - c. Generic subdomain
4. Pattern tích hợp nào, theo một nghĩa nào đó, vi phạm ranh giới sở hữu của bounded context?
  - a. Partnership.
  - b. Shared kernel.
  - c. Separate ways.
  - d. Không pattern tích hợp nào được phép phá vỡ ranh giới sở hữu của bounded context.
