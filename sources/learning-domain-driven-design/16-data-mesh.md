# Chương 16. Data Mesh

Cho đến giờ trong cuốn sách, chúng ta đã bàn về các mô hình dùng để xây dựng hệ thống vận hành (operational system). Hệ thống vận hành thực hiện các transaction thời gian thực thao tác trên dữ liệu của hệ thống và điều phối các tương tác hằng ngày của nó với môi trường. Các mô hình này là dữ liệu online transactional processing (OLTP). Một loại dữ liệu khác đáng được chú ý và mô hình hóa đúng đắn là dữ liệu online analytical processing (OLAP).

Trong chương này, bạn sẽ học về kiến trúc quản lý dữ liệu phân tích có tên data mesh. Bạn sẽ thấy kiến trúc dựa trên data mesh hoạt động ra sao và khác các cách quản lý dữ liệu OLAP truyền thống thế nào. Cuối cùng, bạn sẽ thấy domain-driven design và data mesh bổ trợ nhau ra sao. Nhưng trước hết, hãy xem các mô hình dữ liệu phân tích này là gì và vì sao ta không thể cứ dùng lại mô hình vận hành cho các use case phân tích.

## Mô hình dữ liệu phân tích so với mô hình dữ liệu transaction

Người ta nói tri thức là sức mạnh. Dữ liệu phân tích là tri thức cho các công ty sức mạnh tận dụng dữ liệu tích lũy để thu được insight về cách tối ưu business, hiểu rõ hơn nhu cầu khách hàng, và thậm chí ra quyết định tự động bằng cách huấn luyện các mô hình machine learning (ML).

Mô hình phân tích (OLAP) và mô hình vận hành (OLTP) phục vụ các loại consumer khác nhau, cho phép hiện thực các loại use case khác nhau, và do đó được thiết kế theo các nguyên tắc thiết kế khác nhau. Mô hình vận hành được xây quanh các entity khác nhau trong business domain của hệ thống, hiện thực lifecycle của chúng và điều phối tương tác giữa chúng. Các mô hình này, như trong Hình 16-1, phục vụ hệ thống vận hành và do đó phải được tối ưu để hỗ trợ các business transaction thời gian thực.

![Hình 16-1. Schema của relational database mô tả quan hệ giữa các entity trong một mô hình vận hành](images/16-data-mesh/fig-01.png)

*Hình 16-1. Schema của relational database mô tả quan hệ giữa các entity trong một mô hình vận hành*

Mô hình phân tích được thiết kế để cung cấp các insight khác nhau về hệ thống vận hành. Thay vì hiện thực transaction thời gian thực, mô hình phân tích nhằm cung cấp insight về hiệu quả của các hoạt động kinh doanh và, quan trọng hơn, cách business có thể tối ưu hoạt động để đạt giá trị lớn hơn.

Từ góc độ cấu trúc dữ liệu, mô hình OLAP bỏ qua từng business entity riêng lẻ mà tập trung vào các hoạt động kinh doanh bằng cách mô hình hóa các fact table và dimension table. Ta sẽ xem kỹ từng loại bảng này.

### Fact table

Fact biểu diễn các hoạt động kinh doanh đã xảy ra. Fact giống khái niệm domain event ở chỗ cả hai đều mô tả những việc đã xảy ra trong quá khứ. Tuy nhiên, trái với domain event, không có yêu cầu về văn phong là phải đặt tên fact bằng động từ thì quá khứ. Dù vậy, fact vẫn biểu diễn các hoạt động của business process. Ví dụ, fact table `Fact_CustomerOnboardings` sẽ chứa một record cho mỗi khách hàng mới được onboard, và `Fact_Sales` một record cho mỗi giao dịch bán đã chốt. Hình 16-2 là ví dụ về fact table.

![Hình 16-2. Fact table chứa record về các case được help desk của công ty giải quyết](images/16-data-mesh/fig-02.png)

*Hình 16-2. Fact table chứa record về các case được help desk của công ty giải quyết*

Ngoài ra, giống domain event, fact record không bao giờ bị xóa hay sửa: dữ liệu phân tích là dữ liệu append-only; cách duy nhất để thể hiện rằng dữ liệu hiện tại đã lỗi thời là append một record mới với state hiện tại. Xét fact table `Fact_CaseStatus` trong Hình 16-3. Nó chứa các số đo về trạng thái của các yêu cầu hỗ trợ theo thời gian. Tên fact không có động từ tường minh, nhưng business process mà fact ghi lại là quá trình xử lý các support case.

![Hình 16-3. Fact table mô tả các thay đổi state trong lifecycle của một support case](images/16-data-mesh/fig-03.png)

*Hình 16-3. Fact table mô tả các thay đổi state trong lifecycle của một support case*

Một khác biệt đáng kể nữa giữa mô hình OLAP và OLTP là độ mịn (granularity) của dữ liệu. Hệ thống vận hành cần dữ liệu chính xác nhất để xử lý business transaction. Với mô hình phân tích, dữ liệu tổng hợp hiệu quả hơn trong nhiều use case. Ví dụ, trong bảng `Fact_CaseStatus` ở Hình 16-3, bạn thấy snapshot được lấy mỗi 30 phút. Các data analyst làm việc với mô hình quyết định mức độ mịn nào phù hợp nhất với nhu cầu của họ. Tạo một fact record cho mỗi thay đổi của số đo, ví dụ mỗi thay đổi dữ liệu của một case, sẽ lãng phí trong một số trường hợp và thậm chí bất khả thi về kỹ thuật trong trường hợp khác.

### Dimension table

Một khối xây dựng thiết yếu khác của mô hình phân tích là dimension. Nếu fact biểu diễn một business process hay hành động (động từ), dimension mô tả fact (tính từ).

Dimension được thiết kế để mô tả các thuộc tính của fact và được tham chiếu dưới dạng foreign key từ fact table đến dimension table. Các thuộc tính được mô hình hóa thành dimension là bất kỳ số đo hoặc dữ liệu nào lặp lại giữa các fact record và không vừa trong một cột. Ví dụ, schema trong Hình 16-4 bổ sung cho fact `SolvedCases` các dimension của nó.

![Hình 16-4. Fact SolvedCases được bao quanh bởi các dimension của nó](images/16-data-mesh/fig-04.png)

*Hình 16-4. Fact `SolvedCases` được bao quanh bởi các dimension của nó*

Lý do dimension được normalize cao là hệ thống phân tích cần hỗ trợ truy vấn linh hoạt. Đó là một khác biệt nữa giữa mô hình vận hành và mô hình phân tích. Có thể dự đoán mô hình vận hành sẽ được truy vấn thế nào để đáp ứng yêu cầu nghiệp vụ. Còn pattern truy vấn của mô hình phân tích thì không dự đoán được. Data analyst cần những cách linh hoạt để nhìn dữ liệu, và khó đoán được tương lai sẽ có những truy vấn nào. Vì vậy, việc normalize hỗ trợ truy vấn và lọc động, cũng như nhóm dữ liệu fact theo các dimension khác nhau.

### Mô hình phân tích

Cấu trúc bảng trong Hình 16-5 được gọi là *star schema*. Nó dựa trên quan hệ many-to-one giữa fact và dimension của chúng: mỗi dimension record được nhiều fact sử dụng; một foreign key của fact trỏ đến một dimension record duy nhất.

![Hình 16-5. Quan hệ many-to-one giữa fact và dimension](images/16-data-mesh/fig-05.png)

*Hình 16-5. Quan hệ many-to-one giữa fact và dimension*

Một mô hình phân tích phổ biến khác là snowflake schema. Snowflake schema dựa trên cùng các khối xây dựng: fact và dimension. Tuy nhiên, trong snowflake schema, dimension có nhiều cấp: mỗi dimension được normalize tiếp thành các dimension mịn hơn, như trong Hình 16-6.

Nhờ normalize thêm, snowflake schema dùng ít dung lượng hơn để lưu dữ liệu dimension và dễ bảo trì hơn. Tuy nhiên, truy vấn dữ liệu của fact sẽ phải join nhiều bảng hơn, và do đó cần nhiều tài nguyên tính toán hơn.

Cả star schema lẫn snowflake schema đều cho phép data analyst phân tích hiệu quả kinh doanh, thu được insight về những gì có thể tối ưu và đưa vào các báo cáo business intelligence (BI).

![Hình 16-6. Dimension nhiều cấp trong snowflake schema](images/16-data-mesh/fig-06.png)

*Hình 16-6. Dimension nhiều cấp trong snowflake schema*

## Nền tảng quản lý dữ liệu phân tích

Hãy chuyển thảo luận từ mô hình hóa phân tích sang các kiến trúc quản lý dữ liệu hỗ trợ việc tạo và phục vụ dữ liệu phân tích. Trong phần này, ta bàn về hai kiến trúc dữ liệu phân tích phổ biến: data warehouse và data lake. Bạn sẽ học nguyên lý hoạt động cơ bản của từng kiến trúc, chúng khác nhau ra sao, và thách thức của mỗi cách. Hiểu cách hai kiến trúc hoạt động sẽ là nền tảng để bàn chủ đề chính của chương: mô hình data mesh và sự tương tác của nó với domain-driven design.

### Data warehouse

Kiến trúc data warehouse (DWH) khá đơn giản. Trích xuất dữ liệu từ mọi hệ thống vận hành của doanh nghiệp, biến đổi dữ liệu nguồn thành mô hình phân tích, và nạp dữ liệu thu được vào một database hướng phân tích dữ liệu. Database đó là data warehouse.

Kiến trúc quản lý dữ liệu này chủ yếu dựa trên các script extract-transform-load (ETL). Dữ liệu có thể đến từ nhiều nguồn: database vận hành, event streaming, log, v.v. Ngoài việc chuyển dữ liệu nguồn thành mô hình dựa trên fact/dimension, bước transform có thể gồm thêm các thao tác như loại bỏ dữ liệu nhạy cảm, khử trùng lặp record, sắp xếp lại event, tổng hợp các event mịn, và nhiều việc khác. Trong một số trường hợp, việc transform có thể cần nơi lưu tạm cho dữ liệu đến. Đó gọi là staging area.

Data warehouse thu được, như trong Hình 16-7, chứa dữ liệu phân tích bao quát mọi business process của doanh nghiệp. Dữ liệu được cung cấp qua ngôn ngữ SQL (hoặc một trong các phương ngữ của nó) và được data analyst và kỹ sư BI sử dụng.

![Hình 16-7. Kiến trúc data warehouse doanh nghiệp điển hình](images/16-data-mesh/fig-07.png)

*Hình 16-7. Kiến trúc data warehouse doanh nghiệp điển hình*

Người đọc tinh ý sẽ nhận thấy kiến trúc data warehouse có chung một số thách thức đã bàn ở Chương 2 và 3.

Thứ nhất, trọng tâm của kiến trúc data warehouse là mục tiêu xây dựng một mô hình toàn doanh nghiệp. Mô hình phải mô tả dữ liệu do mọi hệ thống của doanh nghiệp tạo ra và đáp ứng mọi use case khác nhau đối với dữ liệu phân tích. Mô hình phân tích cho phép, ví dụ, tối ưu business, giảm chi phí vận hành, ra quyết định kinh doanh thông minh, làm báo cáo, và thậm chí huấn luyện mô hình ML. Như bạn đã học ở Chương 3, cách làm này không thực tế với bất kỳ tổ chức nào trừ những tổ chức nhỏ nhất. Thiết kế mô hình cho công việc trước mắt, chẳng hạn làm báo cáo hay huấn luyện mô hình ML, là cách hiệu quả và có khả năng scale hơn nhiều.

Thách thức của việc xây một mô hình bao trùm tất cả có thể được giải quyết phần nào bằng data mart. Data mart là database chứa dữ liệu liên quan đến các nhu cầu phân tích xác định rõ, chẳng hạn phân tích một phòng ban kinh doanh. Trong mô hình data mart ở Hình 16-8, một mart được nạp trực tiếp bằng quy trình ETL từ một hệ thống vận hành, còn mart khác trích dữ liệu từ data warehouse.

![Hình 16-8. Kiến trúc data warehouse doanh nghiệp được bổ sung data mart](images/16-data-mesh/fig-08.png)

*Hình 16-8. Kiến trúc data warehouse doanh nghiệp được bổ sung data mart*

Khi dữ liệu được đưa vào data mart từ data warehouse doanh nghiệp, mô hình toàn doanh nghiệp vẫn cần được định nghĩa trong data warehouse. Một cách khác là data mart hiện thực các quy trình ETL riêng để lấy dữ liệu trực tiếp từ hệ thống vận hành. Khi đó, mô hình thu được gây khó cho việc truy vấn dữ liệu giữa các mart, ví dụ giữa các phòng ban, vì đòi hỏi truy vấn xuyên database và ảnh hưởng đáng kể đến hiệu năng.

Một khía cạnh khó khăn khác của kiến trúc data warehouse là các quy trình ETL tạo ra coupling mạnh giữa hệ thống phân tích (OLAP) và hệ thống vận hành (OLTP). Dữ liệu mà script ETL tiêu thụ không nhất thiết được cung cấp qua public interface của hệ thống. Thường thì hệ thống DWH đơn giản lấy toàn bộ dữ liệu nằm trong database của hệ thống vận hành. Schema dùng trong database vận hành không phải public interface mà là chi tiết hiện thực nội bộ. Vì vậy, một thay đổi nhỏ trong schema chắc chắn làm hỏng các script ETL của data warehouse. Vì hệ thống vận hành và hệ thống phân tích do những đơn vị tổ chức khá xa nhau hiện thực và bảo trì, giao tiếp giữa hai bên khó khăn và dẫn đến nhiều ma sát giữa các đội. Pattern giao tiếp này được thể hiện trong Hình 16-9.

![Hình 16-9. Data warehouse được nạp bằng cách lấy dữ liệu trực tiếp từ database vận hành, bỏ qua các public interface hướng tích hợp](images/16-data-mesh/fig-09.png)

*Hình 16-9. Data warehouse được nạp bằng cách lấy dữ liệu trực tiếp từ database vận hành, bỏ qua các public interface hướng tích hợp*

Kiến trúc data lake giải quyết một số nhược điểm của kiến trúc data warehouse.

### Data lake

Giống data warehouse, kiến trúc data lake dựa trên cùng ý tưởng thu nạp dữ liệu của hệ thống vận hành và biến đổi thành mô hình phân tích. Tuy nhiên, có một khác biệt về khái niệm giữa hai cách.

Hệ thống dựa trên data lake thu nạp dữ liệu của hệ thống vận hành. Nhưng thay vì được biến đổi ngay thành mô hình phân tích, dữ liệu được lưu ở dạng thô, tức theo mô hình vận hành gốc.

Rốt cuộc, dữ liệu thô không đáp ứng được nhu cầu của data analyst. Do đó, việc của data engineer và kỹ sư BI là hiểu dữ liệu trong lake và hiện thực các script ETL để tạo mô hình phân tích và đưa chúng vào data warehouse. Hình 16-10 mô tả kiến trúc data lake.

![Hình 16-10. Kiến trúc data lake](images/16-data-mesh/fig-10.png)

*Hình 16-10. Kiến trúc data lake*

Vì dữ liệu của hệ thống vận hành được lưu ở dạng thô gốc và chỉ được biến đổi sau đó, data lake cho phép làm việc với nhiều mô hình phân tích hướng theo công việc. Một mô hình có thể dùng cho báo cáo, mô hình khác để huấn luyện ML, v.v. Hơn nữa, có thể thêm mô hình mới trong tương lai và khởi tạo chúng bằng dữ liệu thô sẵn có.

Dẫu vậy, việc tạo mô hình phân tích muộn làm tăng độ phức tạp của cả hệ thống. Không hiếm khi data engineer phải hiện thực và hỗ trợ nhiều phiên bản của cùng một script ETL để đáp ứng các phiên bản khác nhau của mô hình vận hành, như trong Hình 16-11.

![Hình 16-11. Nhiều phiên bản của cùng một script ETL đáp ứng các phiên bản khác nhau của mô hình vận hành](images/16-data-mesh/fig-11.png)

*Hình 16-11. Nhiều phiên bản của cùng một script ETL đáp ứng các phiên bản khác nhau của mô hình vận hành*

Hơn nữa, vì data lake là schema-less (không có schema nào được áp lên dữ liệu đến) và không kiểm soát chất lượng dữ liệu đến, dữ liệu của data lake trở nên hỗn loạn ở một quy mô nhất định. Data lake giúp thu nạp dữ liệu dễ dàng nhưng sử dụng nó khó hơn nhiều. Hay như người ta thường nói, data lake biến thành data swamp (đầm lầy dữ liệu). Công việc của data scientist trở nên phức tạp hơn gấp nhiều bậc để hiểu được mớ hỗn loạn và trích xuất dữ liệu phân tích hữu ích.

### Thách thức của kiến trúc data warehouse và data lake

Cả kiến trúc data warehouse lẫn data lake đều dựa trên giả định rằng càng thu nạp nhiều dữ liệu để phân tích, tổ chức càng thu được nhiều insight. Tuy nhiên, cả hai cách đều có xu hướng gãy dưới sức nặng của dữ liệu “lớn”. Ở quy mô lớn, việc biến đổi mô hình vận hành sang mô hình phân tích hội tụ về hàng nghìn script ETL ad hoc không thể bảo trì.

Xét về mô hình hóa, cả hai kiến trúc đều vượt qua ranh giới của hệ thống vận hành và tạo dependency vào chi tiết hiện thực của chúng. Coupling với mô hình hiện thực tạo ra ma sát giữa đội hệ thống vận hành và đội hệ thống phân tích, thường đến mức ngăn cản việc thay đổi mô hình vận hành để không làm hỏng các job ETL của hệ thống phân tích.

Tệ hơn nữa, vì data analyst và data engineer thuộc một đơn vị tổ chức riêng, họ thường thiếu hiểu biết sâu về business domain mà các đội phát triển hệ thống vận hành có. Thay vì kiến thức về business domain, họ chủ yếu chuyên về công cụ big data.

Cuối cùng nhưng không kém phần quan trọng, coupling với mô hình hiện thực đặc biệt nghiêm trọng trong các dự án dựa trên domain-driven design, nơi trọng tâm là liên tục phát triển và cải tiến mô hình của business domain. Do đó, một thay đổi trong mô hình vận hành có thể gây hậu quả không lường trước ở mô hình phân tích. Những thay đổi như vậy thường xuyên xảy ra trong dự án DDD và hay dẫn đến ma sát giữa R&D và đội dữ liệu.

Những hạn chế này của data warehouse và data lake đã truyền cảm hứng cho một kiến trúc quản lý dữ liệu phân tích mới: data mesh.

## Data Mesh

Theo một nghĩa nào đó, kiến trúc data mesh là domain-driven design cho dữ liệu phân tích. Cũng như các pattern khác nhau của DDD vạch ranh giới và bảo vệ nội dung bên trong, kiến trúc data mesh định nghĩa và bảo vệ ranh giới mô hình và quyền sở hữu cho dữ liệu phân tích.

Kiến trúc data mesh dựa trên bốn nguyên lý cốt lõi: phân rã dữ liệu theo domain, dữ liệu như một sản phẩm, trao quyền tự chủ, và xây dựng hệ sinh thái. Hãy bàn chi tiết từng nguyên lý.

### Phân rã dữ liệu theo domain

Cả cách tiếp cận data warehouse lẫn data lake đều nhằm hợp nhất toàn bộ dữ liệu doanh nghiệp vào một mô hình lớn. Mô hình phân tích thu được kém hiệu quả vì đúng những lý do khiến mô hình vận hành toàn doanh nghiệp kém hiệu quả. Hơn nữa, gom dữ liệu từ mọi hệ thống vào một chỗ làm mờ ranh giới sở hữu của các thành phần dữ liệu.

Thay vì xây một mô hình phân tích monolithic, kiến trúc data mesh đòi hỏi tận dụng cùng giải pháp đã bàn ở Chương 3 cho dữ liệu vận hành: dùng nhiều mô hình phân tích và khớp chúng với nguồn gốc của dữ liệu. Điều này tự nhiên khiến ranh giới sở hữu của các mô hình phân tích khớp với ranh giới của bounded context, như trong Hình 16-12. Khi mô hình phân tích được phân rã theo các bounded context của hệ thống, việc tạo dữ liệu phân tích trở thành trách nhiệm của các đội sản phẩm tương ứng.

![Hình 16-12. Khớp ranh giới sở hữu của các mô hình phân tích với ranh giới của bounded context](images/16-data-mesh/fig-12.png)

*Hình 16-12. Khớp ranh giới sở hữu của các mô hình phân tích với ranh giới của bounded context*

Giờ đây mỗi bounded context sở hữu cả mô hình vận hành (OLTP) lẫn mô hình phân tích (OLAP) của mình. Do đó, cùng một đội sở hữu mô hình vận hành và nay chịu trách nhiệm biến đổi nó thành mô hình phân tích.

### Dữ liệu như một sản phẩm

Các kiến trúc quản lý dữ liệu cổ điển làm cho việc tìm, hiểu và lấy dữ liệu phân tích có chất lượng trở nên khó khăn. Điều này đặc biệt nghiêm trọng với data lake.

Nguyên lý dữ liệu như một sản phẩm (data as a product) đòi hỏi coi dữ liệu phân tích là công dân hạng nhất. Thay vì hệ thống phân tích phải lấy dữ liệu vận hành từ các nguồn đáng ngờ (database nội bộ, logfile, v.v.), trong hệ thống dựa trên data mesh, các bounded context phục vụ dữ liệu phân tích qua các output port được định nghĩa rõ, như trong Hình 16-13.

![Hình 16-13. Các data endpoint polyglot cung cấp dữ liệu phân tích cho consumer](images/16-data-mesh/fig-13.png)

*Hình 16-13. Các data endpoint polyglot cung cấp dữ liệu phân tích cho consumer*

Dữ liệu phân tích nên được đối xử giống như bất kỳ public API nào:

- Nên dễ tìm ra các endpoint cần thiết: các data output port.
- Các analytical endpoint nên có schema được định nghĩa rõ, mô tả dữ liệu được phục vụ và định dạng của nó.
- Dữ liệu phân tích nên đáng tin cậy, và như mọi API, nên có service-level agreement (SLA) được định nghĩa và giám sát.
- Mô hình phân tích nên được đánh phiên bản như một API thông thường và quản lý tương ứng các thay đổi phá vỡ tích hợp trong mô hình.

Hơn nữa, vì dữ liệu phân tích được coi là sản phẩm, nó phải đáp ứng nhu cầu của consumer. Team của bounded context chịu trách nhiệm đảm bảo mô hình thu được đáp ứng nhu cầu của các consumer. Trái với kiến trúc data warehouse và data lake, với data mesh, trách nhiệm giải trình về chất lượng dữ liệu là mối quan tâm hàng đầu.

Mục tiêu của kiến trúc quản lý dữ liệu phân tán là cho phép kết hợp các mô hình phân tích mịn để đáp ứng nhu cầu phân tích dữ liệu của tổ chức. Ví dụ, nếu một báo cáo BI cần phản ánh dữ liệu từ nhiều bounded context, nó phải có thể dễ dàng lấy dữ liệu phân tích của chúng khi cần, áp dụng các phép biến đổi cục bộ, và tạo ra báo cáo.

Cuối cùng, các consumer khác nhau có thể cần dữ liệu phân tích ở các dạng khác nhau. Một số thích thực thi truy vấn SQL, số khác lấy dữ liệu phân tích từ dịch vụ object storage, v.v. Do đó, data product phải polyglot, phục vụ dữ liệu ở các định dạng phù hợp với nhu cầu của từng consumer.

Để hiện thực nguyên lý dữ liệu như một sản phẩm, đội sản phẩm cần bổ sung các chuyên gia về dữ liệu. Đó là mảnh ghép còn thiếu trong bức tranh đội cross-functional, vốn theo truyền thống chỉ gồm các chuyên gia liên quan đến hệ thống vận hành.

### Trao quyền tự chủ

Các đội sản phẩm phải có khả năng vừa tạo data product của mình, vừa tiêu thụ data product do các bounded context khác phục vụ. Cũng như với bounded context, data product phải tương tác được với nhau (interoperable).

Sẽ lãng phí, kém hiệu quả và khó tích hợp nếu mỗi đội tự xây giải pháp riêng để phục vụ dữ liệu phân tích. Để tránh điều này, cần một nền tảng trừu tượng hóa độ phức tạp của việc xây dựng, thực thi và bảo trì các data product tương tác được. Thiết kế và xây dựng nền tảng như vậy là công việc đáng kể và đòi hỏi một đội nền tảng hạ tầng dữ liệu chuyên trách.

Team nền tảng hạ tầng dữ liệu nên chịu trách nhiệm định nghĩa các bản thiết kế mẫu cho data product, pattern truy cập thống nhất, access control, và polyglot storage mà các đội sản phẩm có thể tận dụng, đồng thời giám sát nền tảng và đảm bảo đạt các SLA và mục tiêu.

### Xây dựng hệ sinh thái

Bước cuối để tạo hệ thống data mesh là chỉ định một nhóm quản trị theo mô hình federated governance để tạo điều kiện cho khả năng tương tác và tư duy hệ sinh thái trong lĩnh vực dữ liệu phân tích. Thông thường, đó là một nhóm gồm các data owner và product owner của các bounded context cùng đại diện của đội nền tảng hạ tầng dữ liệu, như trong Hình 16-14.

Nhóm quản trị chịu trách nhiệm định nghĩa các quy tắc đảm bảo một hệ sinh thái lành mạnh và tương tác được. Các quy tắc phải được áp dụng cho mọi data product và interface của chúng, và nhóm có trách nhiệm đảm bảo chúng được tuân thủ trong toàn doanh nghiệp.

![Hình 16-14. Nhóm quản trị, đảm bảo hệ sinh thái phân tích dữ liệu phân tán tương tác được, lành mạnh và phục vụ nhu cầu của tổ chức](images/16-data-mesh/fig-14.png)

*Hình 16-14. Nhóm quản trị, đảm bảo hệ sinh thái phân tích dữ liệu phân tán tương tác được, lành mạnh và phục vụ nhu cầu của tổ chức*

### Kết hợp Data Mesh và Domain-Driven Design

Đó là bốn nguyên lý làm nền cho kiến trúc data mesh. Việc nhấn mạnh định nghĩa ranh giới và đóng gói chi tiết hiện thực sau các output port được định nghĩa rõ cho thấy kiến trúc data mesh dựa trên cùng lý lẽ với domain-driven design. Hơn nữa, một số pattern domain-driven design có thể hỗ trợ đắc lực cho việc hiện thực kiến trúc data mesh.

Trước tiên và quan trọng nhất, ubiquitous language và domain knowledge thu được là thiết yếu để thiết kế mô hình phân tích. Như đã bàn ở phần data warehouse và data lake, domain knowledge bị thiếu trong các kiến trúc truyền thống.

Thứ hai, cung cấp dữ liệu của bounded context theo một mô hình khác với mô hình vận hành của nó chính là pattern open-host. Trong trường hợp này, mô hình phân tích là một published language bổ sung.

Pattern CQRS giúp dễ dàng tạo ra nhiều mô hình từ cùng dữ liệu. Có thể tận dụng nó để biến đổi mô hình vận hành thành mô hình phân tích. Khả năng tạo mô hình từ đầu của pattern CQRS giúp dễ tạo và phục vụ đồng thời nhiều phiên bản của mô hình phân tích, như trong Hình 16-15.

![Hình 16-15. Tận dụng pattern CQRS để đồng thời phục vụ dữ liệu phân tích ở hai phiên bản schema khác nhau](images/16-data-mesh/fig-15.png)

*Hình 16-15. Tận dụng pattern CQRS để đồng thời phục vụ dữ liệu phân tích ở hai phiên bản schema khác nhau*

Cuối cùng, vì kiến trúc data mesh kết hợp mô hình của các bounded context khác nhau để hiện thực các use case phân tích, các pattern tích hợp bounded context cho mô hình vận hành cũng áp dụng cho mô hình phân tích. Hai đội sản phẩm có thể phát triển mô hình phân tích của mình theo quan hệ partnership. Team khác có thể hiện thực anticorruption layer để tự bảo vệ khỏi một mô hình phân tích kém hiệu quả. Hoặc ngược lại, các đội có thể đi separate ways và tạo ra các bản hiện thực trùng lặp của mô hình phân tích.

## Kết luận

Trong chương này, bạn đã học các khía cạnh khác nhau của việc thiết kế hệ thống phần mềm, cụ thể là định nghĩa và quản lý dữ liệu phân tích. Ta đã bàn các mô hình chủ đạo cho dữ liệu phân tích, gồm star schema và snowflake schema, và cách dữ liệu được quản lý theo truyền thống trong data warehouse và data lake.

Kiến trúc data mesh nhằm giải quyết các thách thức của kiến trúc quản lý dữ liệu truyền thống. Về cốt lõi, nó áp dụng cùng các nguyên lý như domain-driven design nhưng cho dữ liệu phân tích: phân rã mô hình phân tích thành các đơn vị dễ quản lý và đảm bảo dữ liệu phân tích có thể được truy cập và sử dụng đáng tin cậy qua các public interface của nó. Sau cùng, CQRS và các pattern tích hợp bounded context có thể hỗ trợ việc hiện thực kiến trúc data mesh.

## Bài tập

1. Phát biểu nào sau đây đúng về sự khác biệt giữa mô hình transaction (OLTP) và mô hình phân tích (OLAP)? Chọn tất cả đáp án đúng.
  - a. Mô hình OLAP nên cung cấp các tùy chọn truy vấn linh hoạt hơn mô hình OLTP.
  - b. Mô hình OLAP được dự kiến trải qua nhiều cập nhật hơn mô hình OLTP, và do đó phải được tối ưu cho ghi.
  - c. Dữ liệu OLTP được tối ưu cho các thao tác thời gian thực, trong khi việc chờ vài giây hay thậm chí vài phút để có phản hồi của truy vấn OLAP là chấp nhận được.
2. Pattern tích hợp bounded context nào là thiết yếu để hiện thực kiến trúc data mesh?
  - a. Shared kernel
  - b. Open-host service
  - c. Anticorruption layer
  - d. Partnership
3. Pattern kiến trúc nào là thiết yếu để hiện thực kiến trúc data mesh?
  - a. Layered architecture
  - b. Ports and adapters
  - c. CQRS
  - d. Các pattern kiến trúc không thể hỗ trợ việc hiện thực mô hình OLAP.
4. Định nghĩa của kiến trúc data mesh đòi hỏi phân rã dữ liệu theo các “domain”. Thuật ngữ DDD nào chỉ domain của data mesh?
  - a. Bounded context
  - b. Business domain
  - c. Subdomain
  - d. Trong DDD không có từ đồng nghĩa với domain của data mesh.
