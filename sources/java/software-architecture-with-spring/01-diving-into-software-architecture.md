# Chương 1. Đi sâu vào Software Architecture

Software architecture (kiến trúc phần mềm) là nền tảng của việc phát triển phần mềm thành công, bắc cầu giữa các yêu cầu kỹ thuật phức tạp và các mục tiêu kinh doanh chiến lược. Nó không chỉ định hình bản thiết kế cho việc thiết kế và hiện thực hệ thống mà còn bảo đảm bàn giao được những giải pháp phần mềm chất lượng cao, vững chắc và hiệu quả. Ngoài việc dẫn dắt các quyết định chiến lược, software architecture còn giữ vai trò then chốt trong việc quản lý software development life cycle (vòng đời phát triển phần mềm), tối ưu chi phí và giảm thiểu rủi ro, đồng thời cải thiện giao tiếp với các stakeholder.

Chương này đi sâu vào bản chất của software architecture, làm rõ vai trò quan trọng của nó trong việc hoạch định chiến lược cho các dự án phần mềm và phân biệt những khác biệt tinh tế giữa software design và software architecture. Chúng ta sẽ khám phá các nguyên tắc kiến trúc chính, xem xét những architectural style (phong cách kiến trúc) phổ biến, và làm sáng tỏ tác động của định lý CAP cùng các phong cách kiến trúc đối với việc chọn database phù hợp nhất cho dự án của bạn.

Chương này sẽ đề cập các chủ đề sau:

- Định nghĩa và tầm quan trọng của software architecture
- Hành trình qua software design và software architecture
- Các nguyên tắc chính của software architecture
- Tổng quan về các phong cách kiến trúc phổ biến nhất
- Chọn database theo phong cách kiến trúc

Đến cuối chương, bạn sẽ nắm được những điều căn bản về software architecture và trân trọng tác động sâu sắc của nó, nhờ đó đưa ra được lựa chọn có cơ sở về database và phong cách kiến trúc phù hợp với dự án của mình. Hãy chuẩn bị cho một hành trình qua các khái niệm software architecture, được thiết kế để trang bị cho bạn kiến thức xây dựng những hệ thống phần mềm vững chắc, đáp ứng đúng nhu cầu của stakeholder.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch1**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

*QUYỀN LỢI MIỄN PHÍ KÈM THEO SÁCH*

*Khi mua sách, bạn được tặng một bản PDF miễn phí của cuốn sách cùng các quyền lợi độc quyền khác. Hãy xem mục Free Benefits with Your Book trong phần Preface để mở khóa ngay và khai thác tối đa trải nghiệm học tập.*

## Định nghĩa và tầm quan trọng của software architecture

Cũng giống như bản vẽ kiến trúc của một tòa nhà, software architecture là nền móng để phát triển các hệ thống phần mềm thành công. Có thể mô tả ngắn gọn nó là cấu trúc nền tảng của một hệ thống phần mềm, định nghĩa các component, sự tương tác giữa chúng và những nguyên tắc bao trùm dẫn dắt quá trình tiến hóa của hệ thống. Bản thiết kế này bảo đảm phần mềm đáp ứng các đặc tả kỹ thuật và mục tiêu kinh doanh, đồng thời vẫn linh hoạt, an toàn và hiệu quả theo thời gian.

*TẦM QUAN TRỌNG CỦA SOFTWARE ARCHITECTURE*

*Software architecture là một khía cạnh cốt yếu, không thể thiếu của phát triển phần mềm. Thiếu nó, dự án có thể nhanh chóng trở nên vô tổ chức và hỗn loạn, dẫn đến những sai lầm tốn kém và trễ hạn. Vì vậy, nếu muốn các dự án phát triển phần mềm thành công, hãy lưu ý vai trò then chốt của software architecture. Bạn có tò mò về những yếu tố cốt yếu khiến software architecture trở nên không thể thiếu trong phát triển phần mềm không?*

Hãy cùng đi sâu khám phá những khía cạnh thiết yếu của software architecture, những thứ có thể quyết định thành bại của bất kỳ dự án phần mềm nào!

- **Bản thiết kế cho quá trình phát triển**: Nó cung cấp một bản thiết kế dẫn đường cho quá trình phát triển từ khi hình thành ý tưởng đến deployment, bảo đảm mọi giai đoạn đều khớp với các yêu cầu đã đặc tả cho toàn bộ vòng đời phát triển phần mềm.
- **Ra quyết định chiến lược**: Các lựa chọn kiến trúc ảnh hưởng đáng kể đến hướng đi của dự án, chẳng hạn việc chọn đúng công nghệ, database và framework, vốn quyết định khả năng mở rộng (scalability) và hiệu quả bảo trì.
- **Nhận diện rủi ro sớm**: Bằng cách dự báo các vấn đề tiềm ẩn của hệ thống, software architecture cho phép đưa ra giải pháp phòng ngừa, che chắn trước những sự cố về sau có thể làm dự án thất bại.
- **Bảo đảm chất lượng**: Nó xử lý các non-functional requirement (yêu cầu phi chức năng) thiết yếu, bảo đảm hệ thống có hiệu năng tốt, an toàn và đáng tin cậy.
- **Hỗ trợ giao tiếp**: Nó cung cấp một ngôn ngữ chung, giúp tăng sự thấu hiểu và đồng thuận giữa mọi stakeholder, từ lập trình viên đến lãnh đạo kinh doanh.
- **Hỗ trợ scalability và khả năng tái sử dụng**: Nó khuyến khích các thực hành thiết kế như modularity, abstraction, loose coupling và design pattern, giúp hệ thống thích ứng với tăng trưởng và thay đổi, kéo dài tuổi thọ của hệ thống.
- **Tối ưu tài nguyên**: Nó tinh gọn việc phát triển và bảo trì, giảm chi phí và nâng cao hiệu quả.
- **Giúp tích hợp trơn tru**: Nó làm cho việc tích hợp các component đa dạng của hệ thống và các hệ thống bên ngoài trở nên dễ dàng, bảo đảm vận hành đồng bộ.

Không thể đánh giá thấp tầm quan trọng chiến lược của software architecture: nó là phần không thể tách rời để phát triển những hệ thống hoạt động đúng chức năng, thích ứng được, bảo trì được và gắn với mục tiêu kinh doanh. Ở phần tiếp theo, chúng ta sẽ đi sâu vào những khác biệt tinh tế giữa software architecture và software design, làm rõ thêm vai trò riêng của từng bên trong việc định hình các giải pháp phần mềm thành công.

## Hành trình qua software design và software architecture

Sau khi đã nắm vững software architecture và ý nghĩa của nó, giờ chúng ta chuyển sang giai đoạn tiếp theo của vòng đời phát triển phần mềm: những điểm phức tạp của software design.

### Phân định hai lĩnh vực software architecture và software design

Dùng một phép so sánh ngắn với việc xây nhà, ta có thể nói software architecture giống bản vẽ của ngôi nhà: phác thảo cấu trúc tổng thể, xác định các phòng và mối quan hệ giữa chúng, đồng thời bảo đảm ngôi nhà đáp ứng các mục tiêu và quy định rộng hơn. Trong khi đó, software design đi vào chi tiết, tương tự việc chọn vật liệu hoàn thiện nội thất, lên phương án điện nước và chọn vật liệu xây dựng. Kiến trúc đặt ra tầm nhìn nền tảng, còn thiết kế lo việc thực thi chi tiết để biến tầm nhìn đó thành hiện thực.

Software architecture và software design là hai giai đoạn then chốt trong phát triển phần mềm, tập trung vào việc cấu trúc và tổ chức các giải pháp phần mềm. Chúng phối hợp để bảo đảm một hệ thống phần mềm đáp ứng yêu cầu, đồng thời bảo trì được, mở rộng được và đáng tin cậy. Tuy nhiên, chúng khác nhau ở một số khía cạnh, và hiểu những khác biệt này là điều cốt yếu để phát triển phần mềm thành công.

- **Phạm vi và mức trừu tượng**: Software architecture thiên về cấu trúc mức cao của phần mềm; ngược lại, software design đi vào các khía cạnh “vi mô”, mô tả chi tiết cách hiện thực hệ thống. Nó quan tâm đến hành vi và cấu trúc của các component phần mềm như module, đối tượng, class và sự tương tác giữa chúng. Thiết kế nhận các quyết định kiến trúc và chuyển chúng thành chỉ dẫn chi tiết để giải quyết những bài toán cụ thể. Ví dụ, software architecture chọn kiến trúc và database phù hợp. Còn software design chịu trách nhiệm mô hình hóa dữ liệu, quyết định service có cần cache hay không, dùng loại mật mã nào để lưu trữ dữ liệu, và dùng kiểu authentication nào, chẳng hạn OAuth2 hay basic authentication.
- **Độ chi tiết**: Software architecture nhìn hệ thống như một tổng thể hoặc theo các component lớn, tập trung vào cách các phần tử này tương tác. Ngược lại, software design chia các component đó thành những phần nhỏ và chi tiết hơn. Nó mô tả chi tiết bên trong của component, gồm thuật toán, lựa chọn cấu trúc dữ liệu và các interface chi tiết giữa các component của hệ thống.
- **Thời điểm**: Các quyết định software architecture được đưa ra sớm trong vòng đời phát triển phần mềm, định hướng cho giai đoạn thiết kế và hiện thực. Ngược lại, software design là hoạt động liên tục, có thể thay đổi thường xuyên hơn trong suốt chu trình phát triển, tinh chỉnh tầm nhìn kiến trúc thành các giải pháp hiện thực được.
- **Phạm vi quyết định**: Software architecture gồm các quyết định chiến lược như chọn kiến trúc, database và kiểu giao tiếp phù hợp, có tác động lâu dài lên cấu trúc, hiệu năng, bảo mật và chất lượng của hệ thống. Software design gồm các quyết định chiến thuật, tập trung giải quyết những bài toán cụ thể trong khuôn khổ các quyết định kiến trúc, chẳng hạn framework, database và kiểu giao tiếp do kiến trúc đặt ra, thường đòi hỏi kiến thức và chuyên môn kỹ thuật sâu. Ví dụ, nếu software architecture quyết định các microservice sẽ dùng RESTful API để giao tiếp, thì software design phải xác định đó sẽ là các lời gọi đồng bộ hay bất đồng bộ dùng reactive programming.
- **Stakeholder**: Software architecture thường được các stakeholder cấp cao quan tâm, gồm system architect, quản lý kinh doanh và product owner. Nó gắn định hướng chiến lược của phần mềm với mục tiêu kinh doanh. Software design liên quan nhiều hơn đến team phát triển, gồm người thiết kế phần mềm và lập trình viên, những người cần hiểu cụ thể cách hiện thực các component của hệ thống.
- **Thay đổi**: Thay đổi về software architecture có tác động lớn hơn và tốn kém hơn đáng kể vì ảnh hưởng đến cấu trúc tổng thể của hệ thống. Chỉnh sửa software design ít tác động đến toàn hệ thống hơn, dù vẫn có thể đáng kể trong phạm vi một số component.
- **Tài liệu**: Tài liệu software architecture tập trung vào các sơ đồ và mô tả mức cao, chẳng hạn architectural blueprint, phác thảo cấu trúc hệ thống và các component của nó. Tài liệu software design chi tiết hơn, gồm các sơ đồ component, class, sequence và những tài liệu thiết kế chi tiết khác để hướng dẫn lập trình viên khi hiện thực.

Software architecture cung cấp lộ trình và định hướng mức cao cho hệ thống, còn software design tập trung vào việc tạo ra hệ thống một cách chi tiết trong khuôn khổ đó. Cả hai đều thiết yếu để phát triển những hệ thống phần mềm vững chắc, mở rộng được và bảo trì được. Dù vậy, chúng hoạt động ở các mức trừu tượng và chi tiết khác nhau, phục vụ mục đích khác nhau và đáp ứng nhu cầu của những stakeholder khác nhau. Hiểu sự khác biệt giữa chúng là điều quan trọng với mọi người tham gia phát triển phần mềm, từ architect, lập trình viên đến quản lý dự án và business analyst.

### Hiểu vai trò của software architect

Software architect giữ vai trò then chốt trong các dự án phần mềm phức tạp: thiết kế cấu trúc hệ thống, đưa ra các quyết định công nghệ quan trọng, thiết lập coding standard và hợp tác với stakeholder. Họ dẫn dắt team kỹ thuật, quản lý rủi ro, bảo đảm chất lượng và tuân thủ, đồng thời thúc đẩy cải tiến liên tục. Vai trò nhiều mặt này đòi hỏi chuyên môn kỹ thuật, kiến thức cập nhật về xu hướng và công nghệ mới, khả năng lãnh đạo và kỹ năng giao tiếp thực tế để bàn giao thành công các hệ thống phần mềm phức tạp.

### Tác động của software architecture trong thời gian gần đây

Trong kỷ nguyên số biến đổi nhanh ngày nay, software architecture vẫn rất quan trọng: các tổ chức lớn có architect chuyên trách, thậm chí cả một team software architecture, còn các team nhỏ hay start-up theo cách cộng tác, trong đó software engineer đảm nhận vai trò software architect. Tuy vai trò software architecture chuyên trách vẫn thiết yếu, cách tiếp cận và triển khai software architecture có thể khác nhau nhiều tùy bối cảnh và văn hóa tổ chức. Điều mấu chốt là bảo đảm các quyết định kiến trúc được cân nhắc kỹ, gắn với mục tiêu kinh doanh và liên tục được tinh chỉnh qua cộng tác và phản hồi.

Sau khi đã hiểu sự khác biệt giữa software architecture và software design, vai trò then chốt của software architect và ý nghĩa của software architecture trong bức tranh số hiện nay, hãy cùng khám phá các nguyên tắc căn bản của software architecture.

## Các nguyên tắc của software architecture

Trong bối cảnh phát triển phần mềm không ngừng tiến hóa, architect và lập trình viên liên tục phải đối mặt với thách thức thiết kế những hệ thống không chỉ đúng chức năng và hiệu năng tốt mà còn bảo trì được, mở rộng được và chịu được thay đổi. Chìa khóa để đạt sự cân bằng đó là tuân theo các nguyên tắc nền tảng được chắt lọc từ hàng chục năm kinh nghiệm và trí tuệ tập thể trong software engineering. Những nguyên tắc này là nền đá để xây dựng các hệ thống phần mềm đáng tin cậy và hiệu quả.

### Tìm hiểu coupling và cohesion

**Coupling** thường được đem so sánh với **cohesion**. Thông thường, low coupling đi cùng high cohesion, và ngược lại cũng đúng. Larry Constantine giới thiệu hai software quality metric coupling và cohesion vào cuối thập niên 1960 trong khuôn khổ structured design, nhấn mạnh các thực hành lập trình “tốt” nhằm giảm thiểu chi phí bảo trì và sửa đổi.

### Nắm vững coupling

**Coupling** biểu thị mức độ phụ thuộc lẫn nhau giữa các module, package và component. Khi coupling thấp, đó thường là dấu hiệu của một hệ thống máy tính có cấu trúc tốt và thiết kế hay. Điều này giúp hệ thống bảo trì và mở rộng tốt hơn. Ngược lại, khi coupling cao, các module phụ thuộc nhiều vào nhau. Nghĩa là nếu bạn thay đổi một module, bạn cũng phải thay đổi module kia.

### High coupling

Dưới đây là một đoạn code điển hình có coupling cao:

```java
public class ShoppingCart {
  private CreditCardPayment cc = new CreditCardPayment();
  private DebitCardPayment debit = new DebitCardPayment();
  public void checkout(String typePayment, double amount){
    if (typePayment.equals("CC")) {
      cc.processCreditCardPayment(amount);
    } else {
      debit.processDebitCardPayment(amount);
```

Class `ShoppingCart` tạo instance của các class `CreditCardPayment` và `DebitCardPayment` bằng cách dùng trực tiếp từ khóa `new`. Cách làm này gây vấn đề cho việc cập nhật và bảo trì về sau. Nếu thay đổi method signature của các class đó hoặc thêm phương thức thanh toán mới, ta sẽ phải sửa class `ShoppingCart` vì chúng bị tight coupling với nhau. Để thêm lựa chọn thanh toán mới, ta luôn phải khởi tạo một class mới và thêm một điều kiện `new payment`, chẳng hạn `if(typePayment.equals("new_payment"))`.

### Low coupling

Bây giờ, hãy làm lại ví dụ trên để đạt **low coupling**. Low coupling thường đạt được bằng cách dùng interface hoặc abstract class, đóng vai trò hợp đồng (contract) giữa các phần khác nhau của chương trình, rồi truyền chúng vào class cần dùng qua constructor.

Đầu tiên, ta tạo `interface Payment` chứa method trừu tượng `processPayment` nhận một tham số kiểu double:

```java
public interface Payment {
  void processPayment(double amount);
}
```

Sau đó, ta sửa các class `CreditCardPayment` và `DebitCardPayment` để hiện thực `interface Payment`, bằng đoạn code `implements Payment`:

```java
public class CreditCardPayment implements Payment {
  public void processPayment(double amount) {…}
}
public class DebitCardPayment implements Payment {
  public void processPayment(double amount) {…}
```

Trong class `ShoppingCart`, ta khai báo một biến `private final` kiểu `Payment` ở mức class và tạo constructor `ShoppingCart(Payment payment)` để nhận instance phù hợp. Class nào dùng `ShoppingCart` sẽ cung cấp instance này qua constructor. Cuối cùng, trong method `checkout`, ta bỏ tham số `typePayment`; ta không cần nó nữa vì mọi loại thanh toán đều hiện thực method `processPayment`:

```java
public class ShoppingCart {
  private final Payment payment;
  public ShoppingCart(Payment payment) {
    this.payment = payment;
  }
  public void checkout(double amount) {
    payment.processPayment(amount);
  }
}
```

Với cách này, ta có code low coupling vì không cần sửa class `ShoppingCart` khi có thay đổi bên trong method `processPayment` của class `CreditCardPayment` và `DebitCardPayment`. Nếu cần thêm một cách thanh toán mới, ta chỉ việc tạo class mới, cho nó hiện thực interface `Payment`, rồi class client chỉ cần truyền nó vào class `ShoppingCart` qua constructor.

#### Class diagram của giải pháp low coupling

*Hình 1.1* trình bày class diagram của giải pháp low coupling.

![Hình 1.1. Class diagram của giải pháp low coupling](images/01-diving-into-software-architecture/fig-01.jpg)

*Hình 1.1. Class diagram của giải pháp low coupling*

Sơ đồ low coupling cho thấy rõ: để thêm một hình thức thanh toán mới, ta chỉ cần tạo một class hiện thực interface `Payment`, ở đây là class `BankTransferPayment`, mà không phải sửa dòng code nào trong class `ShoppingCart`.

### Giữ cho các module có tính cohesive

**Cohesion** trong phát triển phần mềm nói đến mức độ liên quan chặt chẽ và tập trung của các trách nhiệm trong một module, class hay function. Khi các thành phần của một module liên quan chặt với nhau, nó dễ bảo trì, dễ hiểu và dễ tái sử dụng hơn. High cohesion là thước đo mức độ các phần tử bên trong module phối hợp tốt để đạt một mục đích duy nhất, được xác định rõ. Cohesion càng cao càng tốt, vì thường dẫn đến phần mềm vững chắc và đáng tin cậy hơn.

Ví dụ, hãy xét một ứng dụng giả định cần quản lý thông tin người dùng. Một class chuyên quản lý thông tin người dùng sẽ có cohesion cao nếu nó chỉ có các method liên quan đến quản lý người dùng, như thêm, cập nhật và xóa. Hãy xem class `UserManager`:

```java
public class UserManager {
  public void addUser(User user) {…}
  public void updateUser(User user) {…}
```

Class `UserManager` thể hiện high cohesion vì mọi method và property đều gắn chặt với một trách nhiệm duy nhất là quản lý thông tin người dùng.

Ngược lại, low cohesion sẽ là cùng class đó nhưng chứa thêm các method `validateEmail` và `sendEmail`. Chúng nên nằm ở một class khác, chẳng hạn class `Email`:

```java
public void addUser(User user) {…}
public void updateUser(User user) {…}
public void validateEmail(String email) {…}To
public void sendEmail() {…}
```

Duy trì high cohesion trong các module sẽ giúp việc bảo trì và hiểu dự án dễ dàng hơn.

### Separation of concerns

Ý tưởng cốt lõi của nguyên tắc **Separation of Concerns** (**SoC**, tách biệt mối quan tâm) là chia ứng dụng phần mềm thành các phần riêng biệt, mỗi phần tập trung vào một mối quan tâm cụ thể và chồng lấn tối thiểu với các phần khác. Nguyên tắc này được áp dụng ở nhiều mức của phát triển phần mềm, như mức kiến trúc và mức lập trình.

Ở mức kiến trúc, nó tách ứng dụng thành các layer, ví dụ bằng các design pattern như **Model-View-Controller** (**MVC**). Ở mức lập trình, nó chia component, service, function hay module thành các domain được xác định rõ, bảo đảm mỗi phần của chương trình tập trung vào một khía cạnh chức năng cụ thể của ứng dụng.

*Hình 1.2* minh họa SoC ở mức kiến trúc và mức lập trình.

![Hình 1.2. SoC ở mức kiến trúc và mức lập trình](images/01-diving-into-software-architecture/fig-02.jpg)

*Hình 1.2. SoC ở mức kiến trúc và mức lập trình*

Design pattern MVC được dùng ở mức kiến trúc, còn ở mức lập trình, các class `Payment` và `Order` mỗi class xử lý trách nhiệm riêng của mình. Nguyên tắc thiết kế này sẽ bị vi phạm nếu, chẳng hạn, class `Payment` chứa một method như `removeOrder()`.

### Hiện thực các nguyên tắc SOLID

Các nguyên tắc **SOLID** là một bộ năm chỉ dẫn thiết kế nhằm tăng tính dễ hiểu, linh hoạt và khả năng bảo trì của thiết kế phần mềm. Nằm trong khuôn khổ thiết kế hướng đối tượng, chúng được Robert C. Martin, thường gọi là Uncle Bob, công bố vào đầu những năm 2000. Cộng đồng software engineering đã chấp nhận rộng rãi chúng như những chiến lược thiết yếu để cấu trúc hệ thống phần mềm. **SOLID** là từ viết tắt của **Single Responsibility Principle, Open and Closed Principle, Liskov Substitution Principle, Interface Segregation Principle và Dependency Inversion Principle**.

#### Single Responsibility Principle

**Single Responsibility Principle** (**SRP**) khuyên rằng một class chỉ nên có một trách nhiệm và chỉ nên thay đổi vì một lý do. Tuân theo nguyên tắc này làm code module hóa hơn, cho phép thay đổi một phần của hệ thống mà không ảnh hưởng phần khác. Nó cũng bảo đảm high cohesion, khiến class dễ bảo trì, dễ hiểu và dễ test hơn.

**Hiện thực Single Responsibility Principle**

Hãy hiện thực một thư viện để minh họa SRP:

```java
public class Book {
  private String title;
  private String author;
  public Book(String title, String author) {…}
}
public class BookPersistence {
  public void save(Book book){…}
```

Class `Book` tập trung vào việc biểu diễn thuộc tính và hành vi của một cuốn sách. Class `BookPersistence` chịu trách nhiệm lưu sách. Cách này tách mối quan tâm về persistence khỏi class `Book`, tuân theo SRP.

#### Open and Closed Principle

**Open and Closed Principle** (**OCP**) phát biểu rằng module có thể mở để mở rộng nhưng đóng để sửa đổi, nghĩa là ta phải có khả năng thêm chức năng mới cho một đối tượng hay method mà không thay đổi code hiện có của nó.

**Hiện thực Open and Closed Principle**

Tiếp nối ví dụ thư viện với sách và persistence ở trên, hãy minh họa cách áp dụng OCP bằng việc lưu một cuốn sách vào các nguồn dữ liệu khác nhau mà không sửa class `BookPersistence` hiện có. Ta làm được điều này bằng cách đưa vào một abstraction cho việc lưu sách, rồi cung cấp các implementation cho các định dạng khác nhau, như file văn bản và database.

Đầu tiên, ta trừu tượng hóa khái niệm lưu sách thành một interface, `BookSaveFormat`:

```java
public interface BookSaveFormat {
  void save(Book book);
}
```

Sau đó, ta cung cấp implementation cụ thể cho từng định dạng muốn lưu sách, gồm class `TextFileSaveFormat` và `DbSaveFormat`:

Giờ ta có thể tạo các class implementation lưu sách ra file hoặc database, hay thậm chí gửi nó qua mạng. Đoạn code sau giới thiệu class `TextFileSaveFormat`, mở rộng từ `BookSaveFormat`:

```java
public class TextFileSaveFormat implements BookSaveFormat {
  public void save(Book book) {
    System.out.println("Saving book '" + book.getTitle() + "' to file.");
  }
}
public class DbSaveFormat implements BookSaveFormat {
  public void save(Book book) {
    System.out.println("Saving book '" + book.getTitle() + "' to DB");
  }
}
```

Cuối cùng, class `BookPersistence` được thiết kế để nhận một instance `BookSaveFormat` qua constructor, tuân theo nguyên tắc mở để mở rộng nhưng đóng để sửa đổi. Ví dụ, để lưu sách ở định dạng JSON, ta chỉ phải viết một class mới, như `JsonSaveFormat`, hiện thực interface `BookSaveFormat` và cung cấp nó cho `BookPersistence` qua constructor:

```java
public class BookPersistence {
  private BookSaveFormat saveFormat;
  public BookPersistence(BookSaveFormat saveFormat) {
    this.saveFormat = saveFormat;
  }
  public void saveBook(Book book) {
    this.saveFormat.save(book);
  }
```

Khi OCP đã được hiện thực trong ví dụ, ta để nó mở để mở rộng, tức thêm định dạng lưu mới, và đóng để sửa đổi vì muốn thêm định dạng lưu mới, ta không cần sửa class `BookPersistence`.

#### Liskov Substitution Principle

**Liskov Substitution Principle** (**LSP**) phát biểu rằng đối tượng của superclass phải thay thế được bằng đối tượng của subclass mà không ảnh hưởng tính đúng đắn của chương trình.

**Hiện thực Liskov Substitution Principle**

Dùng lại ví dụ thư viện, hãy tạo class `Ebook` kế thừa class `Book`:

```java
public class EBook extends Book {
  private String url;
  // Getters and Setters
}
```

Tiếp theo, method `displayBookDetails` trong class `Application` dưới đây được thiết kế để nhận đối tượng `Book` nhưng cũng xử lý được đối tượng `EBook`, thể hiện sự tuân thủ LSP. Phép kiểm tra bằng `instanceof` cho phép thực hiện hành vi riêng của `EBook` mà vẫn tương thích với class `Book`. Việc dùng `instanceof` ở đây là để minh họa LSP trong thực tế, dù trong một hệ thống được thiết kế tốt, nên tránh những phép kiểm tra kiểu như vậy hoặc xử lý chúng bằng thiết kế đa hình hơn:

```java
public class Application {
  public static void displayBookDetails(Book book) {
    System.out.println(book.getTitle());
    if (book instanceof EBook) {
      System.out.println(((EBook)book).getDownloadUrl());
```

#### Interface Segregation Principle

**Interface Segregation Principle** (**ISP**) trong thiết kế hướng đối tượng chủ trương rằng client không nên bị buộc phụ thuộc vào interface chứa những method mà nó không dùng. Nguyên tắc này đề xuất tách các interface lớn, cồng kềnh thành những interface nhỏ và chuyên biệt hơn để giảm tác dụng phụ.

**Hiện thực Interface Segregation Principle**

Giả sử có interface `Publication` được class `Book` và `Magazine` hiện thực, trong đó `Book` có ISBN còn `Magazine` có ISSN. Thật bất hợp lý nếu `Book` phải hiện thực method `validateIssn()`, và tương tự nếu `Magazine` phải hiện thực `validateIsbn()`:

```java
public interface Publication {
  void displayInfo();
  void validateIsbn(String isbn);
  void validateIssn(String issn);
}
```

Giải pháp tốt hơn là tách các method validate này vào những interface riêng cho từng loại ấn phẩm, bảo đảm class chỉ hiện thực các method liên quan đến thuộc tính của mình:

```java
public interface ValidateIsbn {
  void validate(String isbn);
}
public interface ValidateIssn {
  void validate(String issn);
}
public interface Publication {
  void displayInfo();
}
```

Lúc này, chẳng hạn, class `Book` chỉ cần hiện thực interface `Publication` và `ValidateIsbn`:

```java
public Book implements ValidateIsbn, Publication{
    void displayInfo(){ ... }
    void validateIsbn(String isbn){ ... }
}
```

Giờ class `Book` không cần hiện thực method `validateIssn`; như vậy nó tôn trọng ISP.

#### Dependency Inversion Principle

**Dependency Inversion Principle** (**DIP**) trong thiết kế hướng đối tượng khuyên rằng module cấp cao không nên dựa vào module cấp thấp; thay vào đó, cả hai nên dựa vào abstraction. Ngoài ra, abstraction không nên phụ thuộc vào chi tiết, mà chi tiết phải phụ thuộc vào abstraction. Nguyên tắc này nhằm giảm dependency giữa các module code, giúp hệ thống dễ mở rộng, refactor và bảo trì hơn. Tuân theo DIP, lập trình viên có thể tạo ra những hệ thống module hóa hơn, linh hoạt hơn và bền bỉ hơn.

**Hiện thực Dependency Inversion Principle**

Để minh họa DIP trong ví dụ thư viện, ta sẽ tạo các interface `BookPersistence` và `BookFormat`, trừu tượng hóa quy trình lưu sách, cho phép cả module cấp cao (logic ứng dụng) lẫn module cấp thấp (các định dạng lưu cụ thể) cùng dựa vào abstraction này để linh hoạt và module hóa:

```java
public interface BookPersistence{
  void save(Book book);
}
public interface BookSaveFormat {
  void save(Book book);
}
```

Class `BookPersistenceImpl` hiện thực `BookPersistence` mà không bị ràng buộc vào một định dạng lưu cụ thể nào, dùng abstraction `BookSaveFormat` để lưu sách:

```java
public class BookPersistenceImpl implements BookPersistence
{
  private BookSaveFormat saveFormat;
  public BookPersistenceImpl(BookSaveFormat saveFormat){
    this.saveFormat = saveFormat;
  }
  public void saveBook(Book book) {
    saveFormat.save(book);
  }
```

Giờ ta có thể tạo các class implementation lưu sách ra file hoặc database, hay thậm chí gửi nó qua mạng. Đoạn code sau giới thiệu class `TextFileSaveFormat`, mở rộng từ `BookSaveFormat`:

```java
public class TextFileSaveFormat implements BookSaveFormat {
  public void save(Book book) {
    System.out.println("Saving book '" + book.getTitle() + "' to file.");
  }
}
```

Trong class client, ta cần khởi tạo định dạng mong muốn để lưu sách và truyền nó qua constructor của `BookPersistenceImpl`. Đoạn code sau kiểm tra người dùng có nhấn *T* hay không, rồi tạo đối tượng `BookPersistenceImpl` dùng `TextFileSaveFormat` để lưu sách ra file văn bản, hoặc `DbSaveFormat` để lưu sách vào database. Cuối cùng, lệnh `bookPersistence.saveBook(book)` được gọi để thực hiện thao tác lưu theo kiểu persistence đã xác định:

```java
Book book = new Book(title, author);
BookPersistence bookPersistence = null;
if (saveType.equals("T")) {
    bookPersistence = new BookPersistenceImpl(
        new TextFileSaveFormat());
} else {
    bookPersistence = new BookPersistenceImpl(
        new DbSaveFormat());
}
bookPersistence.saveBook(book);
```

Thiết kế này bảo đảm cơ chế lưu của ứng dụng có thể được thay đổi hoặc mở rộng trơn tru bằng cách thêm định dạng mới với tác động tối thiểu, thúc đẩy một kiến trúc bảo trì được và linh hoạt nhờ tách rời chức năng cấp cao khỏi implementation cấp thấp.

Để hiểu sâu hơn các khái niệm SOLID, tôi gợi ý bạn đọc cuốn *Clean Architecture: A Craftsman’s Guide to Software Structure and Design* của Robert C. Martin. Bây giờ, hãy tìm hiểu thêm các nguyên tắc quan trọng khác, như KISS, DRY, YAGNI và Law of Demeter.

### Thấm nhuần KISS, DRY, YAGNI và Law of Demeter

Bên cạnh SOLID, còn có những nguyên tắc quan trọng khác bạn cần có trong hộp công cụ; hãy cùng tìm hiểu.

### Keep It Simple, Stupid (KISS)

Nguyên tắc **Keep It Simple, Stupid** (**KISS**) nêu bật tầm quan trọng của sự đơn giản khi thiết kế và hiện thực hệ thống trong phát triển phần mềm, kỹ thuật và các ngành thiết kế khác. Nó khuyến khích giảm độ phức tạp cả trong thiết kế lẫn thực thi, củng cố quan điểm rằng hệ thống càng đơn giản thì càng đáng tin cậy, dễ hiểu và dễ bảo trì. Ý niệm căn bản của KISS là tránh xa những rắc rối không cần thiết, hướng đến giải pháp đơn giản nhất có thể.

### Don’t Repeat Yourself (DRY)

Nguyên tắc **Don’t Repeat Yourself** (**DRY**) là một khái niệm trong phát triển phần mềm nhằm giảm sự lặp lại trong code. Bắt nguồn từ cuốn *The Pragmatic Programmer* của Andy Hunt và Dave Thomas, DRY nhấn mạnh việc tránh trùng lặp bằng cách trừu tượng hóa các chức năng chung vào một chỗ duy nhất. Cách tiếp cận này bảo đảm mỗi mẩu tri thức hay logic trong hệ thống chỉ có một biểu diễn duy nhất, rõ ràng.

### You Aren’t Gonna Need It (YAGNI)

**YAGNI** là viết tắt của **you aren’t gonna need it** (bạn sẽ không cần đến nó đâu). Đây là nguyên tắc phát triển phần mềm khuyên không thêm chức năng cho đến khi thực sự cần. Nó nhấn mạnh sự đơn giản và hiệu quả, thúc giục lập trình viên tập trung vào yêu cầu trước mắt thay vì những phỏng đoán về tương lai. Nguyên tắc này nhắc lập trình viên ưu tiên giá trị trước mắt và tránh thêm độ phức tạp không cần thiết cho đến khi nó được chứng minh là cần. Làm theo YAGNI có thể giúp quy trình phát triển hiệu quả hơn và code base dễ bảo trì, dễ tiến hóa hơn.

### Law of Demeter

**Law of Demeter** (**LoD**), còn gọi là principle of least knowledge (nguyên tắc hiểu biết tối thiểu), là một khuyến nghị thiết kế trong software engineering nhằm giảm coupling giữa các module hay class. Bắt nguồn từ Northeastern University vào cuối thập niên 1980, nó đề xuất rằng một method của một đối tượng chỉ nên gọi method của:

- Chính đối tượng đó
- Các đối tượng được truyền vào làm đối số
- Các đối tượng do nó tạo ra
- Các component trực tiếp của nó

Nguyên tắc này khuyến khích đối tượng chủ yếu tương tác với những cộng sự gần gũi để giảm dependency và tăng tính đóng gói (encapsulation). Tuy nó thúc đẩy modularity và giảm coupling, áp dụng quá mức có thể làm thiết kế phức tạp vì quá nhiều method bọc (wrapper method).

Giờ đã quen với các nguyên tắc software architecture, hãy xem tổng quan về các phong cách kiến trúc phổ biến nhất.

## Tổng quan về các phong cách kiến trúc phổ biến nhất

Trong phát triển phần mềm, phong cách kiến trúc đóng vai trò cốt yếu trong việc xác định hệ thống được cấu trúc và vận hành ra sao. Mỗi phong cách kiến trúc có bộ nguyên tắc và pattern riêng để giải quyết những bài toán và yêu cầu cụ thể. Chọn phong cách kiến trúc phần mềm là một quyết định trọng yếu trong quá trình phát triển, vì nó ảnh hưởng đến hiệu năng, khả năng bảo trì, scalability và thành công chung của ứng dụng. Chúng ta sẽ bàn về một số mối bận tâm phổ biến mà lập trình viên và architect có thể gặp khi chọn phong cách kiến trúc, rồi điểm qua một số phong cách phổ biến nhất.

### Những mối bận tâm phổ biến khi chọn phong cách kiến trúc phần mềm

Dưới đây là một số mối bận tâm phổ biến mà lập trình viên và architect phải ghi nhớ khi chọn phong cách kiến trúc phần mềm:

- **Chi phí**: Xem xét khía cạnh tài chính, gồm chi phí phát triển ban đầu, deployment, bảo trì và mở rộng.
- **Maintainability (khả năng bảo trì)**: Mức độ dễ dàng khi sửa đổi hệ thống để thêm tính năng, sửa bug hoặc cải thiện hiệu năng mà không gây ra lỗi mới.
- **Testability (khả năng kiểm thử)**: Mức độ hệ thống có thể được kiểm thử hiệu quả để bảo đảm nó chạy đúng và đáp ứng yêu cầu.
- **Scalability và hiệu năng**: Khả năng hệ thống xử lý khối lượng công việc tăng lên, như lượng dữ liệu hay số người dùng tăng, mà không làm giảm hiệu năng. Nó cũng liên quan đến độ phức tạp và hiệu quả của kiến trúc khi scale out hoặc scale up.
- **Bảo mật**: Kiến trúc phải hỗ trợ các biện pháp bảo mật cần thiết để bảo vệ dữ liệu và bảo đảm vận hành an toàn. Điều này bao gồm authentication, authorization, mã hóa, lưu trữ dữ liệu an toàn (at rest) và truyền dữ liệu an toàn (in traffic).
- **Tính linh hoạt và khả năng thích ứng**: Khả năng kiến trúc thích ứng với thay đổi tương lai về công nghệ, yêu cầu kinh doanh hay nhu cầu người dùng. Một kiến trúc cứng nhắc có thể cản trở sự tiến hóa của ứng dụng.
- **Độ tin cậy và tính sẵn sàng**: Khả năng hệ thống vận hành không lỗi và sẵn sàng khi cần. Kiến trúc nên hỗ trợ redundancy, cơ chế failover và kế hoạch disaster recovery.

Giờ đã biết các mối bận tâm phổ biến khi chọn phong cách kiến trúc, chúng ta sẽ bàn về một trong số đó, scalability, và tìm hiểu các cách để mở rộng một hệ thống.

### Scalability: vertical scaling so với horizontal scaling

Vertical scaling và horizontal scaling là hai chiến lược tăng năng lực của hệ thống để xử lý nhiều việc hơn hoặc cải thiện hiệu năng. Nắm được khác biệt giữa hai chiến lược này là điều quan trọng để đưa ra lựa chọn có cơ sở về hạ tầng và scalability của ứng dụng.

#### Vertical scaling (scaling up)

Vertical scaling tăng năng lực/hiệu năng của server bằng cách nâng cấp phần cứng như CPU, RAM và dung lượng đĩa. Nó dễ thực hiện hơn nhưng có giới hạn, như giới hạn vật lý và chi phí cao khi vượt một ngưỡng nhất định. Dựa vào một server duy nhất hoặc vài server cấu hình cao có thể tạo ra single point of failure và ảnh hưởng đến tính sẵn sàng của hệ thống.

#### Horizontal scaling (scaling out)

Horizontal scaling là thêm nhiều server hoặc node để phân tán khối lượng công việc. Nó linh hoạt, dễ điều chỉnh, tăng fault tolerance và giảm rủi ro single point of failure. Nó phù hợp hơn cho các hệ thống phân tán và ứng dụng được thiết kế để chạy song song trên nhiều server. Tuy nhiên, nó đòi hỏi quản lý phức tạp hơn, load balancing và thay đổi ứng dụng để phân tán công việc hiệu quả. Ban đầu, thêm nhiều server tiêu chuẩn có thể tiết kiệm chi phí hơn so với đầu tư nâng cấp cấu hình cao cho một server duy nhất.

*Hình 1.3* trình bày vertical scaling và horizontal scaling.

![Hình 1.3. Vertical scaling so với horizontal scaling](images/01-diving-into-software-architecture/fig-03.jpg)

*Hình 1.3. Vertical scaling so với horizontal scaling*

Có thể thấy trong hình: vertical scaling đạt được bằng cách thêm sức mạnh xử lý, còn horizontal scaling đạt được bằng cách thêm máy. Bây giờ, hãy tìm hiểu phong cách kiến trúc monolithic.

### Monolithic architecture

Monolithic architecture là mô hình truyền thống để thiết kế và phát triển ứng dụng phần mềm. Trong phong cách này, ứng dụng được xây dựng thành một khối thống nhất, mọi component và chức năng được tích hợp chặt chẽ và được deploy cùng nhau.

*Hình 1.4* cho thấy một ứng dụng monolithic truyền thống.

![Hình 1.4. Ứng dụng monolithic](images/01-diving-into-software-architecture/fig-04.jpg)

*Hình 1.4. Ứng dụng monolithic*

Ứng dụng monolithic được deploy lên một server duy nhất, mọi component và chức năng nằm trong một artifact. Trong Java, thường là một file WAR được deploy vào một application server như Tomcat.

#### Lợi ích của monolithic architecture

Monolithic architecture gom code của nhiều component, như database, application layer và giao diện người dùng, vào một code base duy nhất, giúp tăng hiệu quả phát triển, đơn giản hóa việc debug và test, và bảo đảm tính toàn vẹn transaction nhờ môi trường thống nhất. Cách tổ chức này có thể cho hiệu năng tốt hơn do không có độ trễ mạng như trong kiến trúc microservices, và cho phép mở rộng đơn giản bằng cách nhân bản ứng dụng trên nhiều server.

#### Nhược điểm của monolithic architecture

Khi ứng dụng ngày càng phức tạp, monolithic architecture có thể cản trở scalability và làm chậm việc phát triển, cập nhật và áp dụng công nghệ mới do bị tight coupling với technology stack ban đầu. Sự coupling vốn có của kiến trúc này cũng có thể cản trở các team phát triển độc lập, vì thay đổi ở một component có thể vô tình ảnh hưởng component khác, dẫn đến khó khăn phối hợp và có thể làm giảm năng suất.

### Client-server architecture

Client-server architecture là một khung nền tảng trong tính toán, tách hệ thống thành hai ứng dụng riêng biệt: *client* và *server*. Mô hình này tạo điều kiện tương tác giữa các ứng dụng hướng người dùng, như ứng dụng trên máy tính cá nhân, smartphone hay trình duyệt web (client), với các hệ thống mạnh quản lý database, dịch vụ file và ứng dụng (server). Kiến trúc này cho phép nhiều client đồng thời tương tác với một server qua mạng nội bộ hoặc internet, tập trung hóa việc truy cập tài nguyên.

*Hình 1.5* minh họa một ứng dụng client-server.

![Hình 1.5. Kiến trúc client-server](images/01-diving-into-software-architecture/fig-05.jpg)

*Hình 1.5. Kiến trúc client-server*

Trong hình, ta thấy nhiều loại ứng dụng client, như trình duyệt web, ứng dụng di động và terminal, truy cập ứng dụng server qua internet.

#### Lợi ích của client-server architecture

Client-server architecture tập trung việc quản lý dữ liệu, cập nhật và bảo mật trên server, tạo điều kiện cho tính nhất quán, dễ bảo trì và tối ưu tài nguyên. Nó mang lại scalability và khả năng tiếp cận tốt hơn, cho phép người dùng truy cập ứng dụng từ bất kỳ thiết bị nào có kết nối.

#### Nhược điểm của client-server architecture

Việc client-server architecture phụ thuộc vào kết nối mạng có thể ảnh hưởng đến hiệu năng và khả năng truy cập khi offline. Mở rộng, đặc biệt theo chiều dọc, có thể tốn kém, còn mở rộng theo chiều ngang làm tăng độ phức tạp kèm thách thức tiềm ẩn về nhất quán dữ liệu. Server tập trung cũng là mục tiêu hấp dẫn cho tấn công mạng, đòi hỏi các biện pháp bảo mật tinh vi và liên tục. Nếu không được thiết kế đúng, server có thể trở thành nút thắt hiệu năng hoặc single point of failure, dẫn đến nguy cơ mất dữ liệu hoặc downtime. Quản lý một hệ thống client-server, nhất là ở quy mô lớn, đòi hỏi nhiều công sức quản trị và chuyên môn để duy trì bảo mật, hiệu năng và độ tin cậy.

### Microservices architecture

Trái ngược với monolithic architecture, microservices architecture chủ trương chia ứng dụng thành các service nhỏ hơn, loose coupling, giao tiếp với nhau qua API hoặc event được định nghĩa rõ.

Mỗi microservice quản lý một business capability riêng và có thể được phát triển, deploy và scale độc lập với các microservice khác.

*Hình 1.6* cho cái nhìn đơn giản hóa về kiến trúc microservices của một doanh nghiệp e-commerce.

![Hình 1.6. Kiến trúc microservices](images/01-diving-into-software-architecture/fig-06.jpg)

*Hình 1.6. Kiến trúc microservices*

Kiến trúc microservices phân rã domain thành các service như user, order và payment. Mỗi microservice có database riêng, và giao tiếp qua REST API. Ứng dụng di động truy cập các microservice qua API gateway, điểm vào cho mọi request của client. Nó chuyển request đến microservice phù hợp và cũng có thể xử lý các cross-cutting concern như authentication, SSL termination và ghi log request. Ứng dụng web truy cập các service qua component **Backend for Frontend** (**BFF**). BFF là một service phục vụ riêng cho một ứng dụng frontend hay một trải nghiệm người dùng cụ thể; tức là nó hoạt động như một API gateway cho các request từ frontend. Bây giờ, hãy xem lợi ích và nhược điểm của microservices architecture.

#### Lợi ích của microservices architecture

Microservices architecture là phương pháp nhấn mạnh việc phát triển phần mềm linh hoạt, mở rộng được, mang lại lợi ích đáng kể cùng một số thách thức. Ưu điểm gồm khả năng scale các service độc lập, dùng technology stack phù hợp nhất, tăng khả năng chịu lỗi của hệ thống, triển khai cập nhật nhanh hơn, cải thiện sự nhanh nhẹn của đội ngũ và cô lập lỗi hiệu quả.

#### Nhược điểm của microservices architecture

Nó cũng đưa vào những phức tạp khi quản lý nhiều service, vấn đề nhất quán dữ liệu, latency mạng tiềm ẩn, lỗ hổng bảo mật, khó khăn khi test, tăng gánh nặng vận hành và thách thức khi deployment.

Dù có những thách thức này, scalability, tính linh hoạt và khả năng chịu lỗi khiến kiến trúc này vẫn hấp dẫn.

### Event-driven architecture

**Event-Driven Architecture** (**EDA**) là cách tiếp cận dựa vào event để khởi phát và hỗ trợ giao tiếp giữa các service loose coupling, rất phổ biến trong các ứng dụng hiện đại phát triển bằng microservices. Một event được định nghĩa là một thay đổi đáng kể về state hoặc một sự việc đòi hỏi các phần khác của hệ thống phải nhận biết và phản ứng.

#### Các component cốt lõi và vai trò của chúng

EDA có bốn component cốt lõi, được trình bày dưới đây:

- **Event**: Phần tử trung tâm của EDA, biểu thị một thay đổi đáng chú ý trong hệ thống hoặc một sự việc kích hoạt phản ứng.
- **Producer**: Các thực thể tạo hoặc phát ra event, có thể là hành động của người dùng, đầu ra của cảm biến hay bất kỳ nguồn nào có khả năng khởi phát event.
- **Consumer**: Các component lắng nghe và phản ứng với event, thực hiện hành động đáp lại những event mà chúng subscribe.
- **Event broker (hay event channel)**: Đây là middleware cho phép giao tiếp hướng sự kiện giữa các component hay service trong hệ thống. Nó đóng vai trò trung gian, lo việc truyền event từ bên tạo (publisher) đến bên tiêu thụ (subscriber). Event broker tách việc tạo event khỏi việc tiêu thụ, nghĩa là producer không cần biết danh tính, vị trí hay thậm chí số lượng consumer.

Hình 1.7 trình bày Event-driven architecture.

![Hình 1.7. Kiến trúc event-driven](images/01-diving-into-software-architecture/fig-07.jpg)

*Hình 1.7. Kiến trúc event-driven*

Ta thấy bốn component cốt lõi đang hoạt động: producer, consumer, event và event broker. Producer và consumer không biết đến sự tồn tại của nhau, chúng giao tiếp qua event broker bằng event.

### Các pattern của event-driven architecture

EDA bao gồm một số pattern. Được biết đến nhiều nhất là mô hình publisher/subscriber và event streaming, mỗi mô hình đáp ứng những yêu cầu hệ thống khác nhau:

- **Publisher/subscriber pattern**: Tăng scalability và tính linh hoạt bằng cách cho phép publisher phát event mà không cần biết những consumer nào subscribe các event quan tâm.
- **Event streaming architecture**: Tập trung xử lý thời gian thực các luồng dữ liệu liên tục, phù hợp với ứng dụng cần phân tích và hành động ngay trên dữ liệu.

Nó tập trung xử lý thời gian thực các luồng dữ liệu liên tục, phù hợp với ứng dụng cần phân tích và hành động ngay trên dữ liệu.

#### Lợi ích của event-driven architecture

EDA mang lại các ưu điểm như scalability nhờ scale từng component độc lập, tính linh hoạt và loose coupling thuận tiện cho sửa đổi và bảo trì; phản hồi thời gian thực nhờ xử lý bất đồng bộ; và khả năng chịu lỗi, cho phép component hỏng mà không gây sập toàn hệ thống, tức là lỗi ở một component sẽ không ảnh hưởng đến các component khác.

#### Nhược điểm của event-driven architecture

EDA đối mặt với các thách thức như quản lý luồng event phức tạp hơn, khó test và debug do bản chất bất đồng bộ và phân tán, khó duy trì nhất quán dữ liệu giữa các service, và hiệu năng cùng độ tin cậy của hệ thống phụ thuộc vào broker.

### Serverless architecture

Serverless architecture cho phép phát triển và vận hành ứng dụng, service mà không cần trông coi hạ tầng. Trong kiến trúc này, cloud provider chịu trách nhiệm tự động cấp phát, scale và duy trì hạ tầng cần để chạy code. Lập trình viên chỉ tập trung viết code ứng dụng, không phải lo về server, runtime environment hay bảo trì bên dưới.

#### Các loại serverless architecture

Kiến trúc serverless thường dùng microservices và **Function as a Service** (**FaaS**). FaaS là một loại serverless computing cho phép thực thi function để đáp lại event. AWS cung cấp nó dưới dạng AWS Lambda.

Nhiều loại kiến trúc serverless phổ biến khác hỗ trợ các khía cạnh khác nhau của việc phát triển và deploy ứng dụng mà không cần quản lý server, như **Backend as a Service** (**BaaS**), storage, **Database as a Service** (**DBaaS**), API gateway, xử lý streaming và event, cùng các service tích hợp và workflow.

*Hình 1.8* cho thấy một số component của cloud provider AWS để tạo kiến trúc serverless.

![Hình 1.8. Kiến trúc serverless trên AWS](images/01-diving-into-software-architecture/fig-08.jpg)

*Hình 1.8. Kiến trúc serverless trên AWS*

Serverless architecture cách mạng hóa việc phát triển ứng dụng bằng cách loại bỏ gánh nặng quản lý hạ tầng. Hãy xem lợi ích và nhược điểm của nó.

#### Lợi ích của serverless architecture

Serverless architecture mang lại lợi ích đáng kể cho doanh nghiệp, nhấn mạnh hiệu quả chi phí, scalability, năng suất, triển khai nhanh và phân phối toàn cầu. Nó tối ưu chi phí bằng cách chỉ tính tiền cho tài nguyên tính toán đã tiêu thụ và tự động scale ứng dụng theo nhu cầu. Kiến trúc này giảm gánh nặng vận hành, giải phóng lập trình viên để tập trung vào code và business logic. Quy trình deployment được tinh gọn, giúp cập nhật và phát hành tính năng nhanh chóng. Ngoài ra, kiến trúc serverless hỗ trợ phân phối toàn cầu, cải thiện hiệu năng ứng dụng nhờ giảm latency.

#### Nhược điểm của serverless architecture

Serverless architecture mang đến những thách thức riêng, như latency ban đầu do cold start, quyền kiểm soát môi trường hạn chế, rủi ro phụ thuộc vào một cloud provider duy nhất, lỗ hổng bảo mật gia tăng, quản lý state rắc rối và khó khăn khi test, debug.

### Pipe and filter architecture

Pipe and filter architecture gồm một chuỗi các đơn vị xử lý nối với nhau, trong đó đầu ra của đơn vị này là đầu vào của đơn vị kế tiếp. Pattern này đặc trưng bởi cấu trúc gồm một chuỗi phần tử xử lý, gọi là filter, được nối bằng các pipe. Dữ liệu chảy qua pipe giữa các filter, được biến đổi hoặc phân tích ở mỗi bước. Phong cách kiến trúc này phù hợp với các hệ thống xử lý dữ liệu theo từng giai đoạn, cho phép linh hoạt, tái sử dụng và mở rộng.

Hình 1.9 minh họa pipe and filter architecture.

![Hình 1.9. Kiến trúc pipe and server](images/01-diving-into-software-architecture/fig-09.jpg)

*Hình 1.9. Kiến trúc pipe and server*

Trong hình, ta thấy các component của pipe and filter architecture và cách nó hoạt động.

### Giải thích các component cốt lõi

Pipe and filter architecture có hai component cốt lõi là filter và pipe, hãy tìm hiểu thêm về chúng:

- **Filter**: Filter là đơn vị xử lý thực hiện các thao tác trên dữ liệu. Mỗi filter đọc dữ liệu từ đầu vào, xử lý như biến đổi, lọc hoặc tổng hợp, rồi ghi kết quả ra đầu ra. Các filter được thiết kế độc lập với nhau, mỗi filter tập trung vào một nhiệm vụ cụ thể.
- **Pipe**: Pipe đóng vai trò đầu nối, chuyển dữ liệu từ filter này sang filter tiếp theo. Chúng là con đường cho dữ liệu đã xử lý chảy qua. Pipe có thể buffer dữ liệu, cho phép các filter khác nhau xử lý bất đồng bộ.

Pipe and filter architecture cung cấp một khung vững chắc để thiết kế hệ thống xử lý dữ liệu theo giai đoạn. Nó linh hoạt, module hóa và dễ bảo trì. SoC rõ ràng và sự đơn giản khiến nó là lựa chọn phổ biến cho nhiều loại ứng dụng.

#### Lợi ích của pipe and filter architecture

Pipe and filter architecture cung cấp một khung linh hoạt, loose coupling, cho phép cập nhật từng filter độc lập mà không ảnh hưởng filter khác, hỗ trợ thực thi tác vụ song song và cho phép coi filter như các thực thể độc lập, đơn giản hóa tương tác của người dùng. Thiết kế này thúc đẩy khả năng tái sử dụng cao, giúp áp dụng từng filter trong nhiều ngữ cảnh khác nhau.

#### Nhược điểm của pipe and filter architecture

Tuy có lợi, pipe and filter architecture cũng có hạn chế như khả năng xuất hiện nút thắt hiệu năng do quản lý nhiều filter độc lập, không phù hợp với ứng dụng tương tác với người dùng, và kém hiệu quả khi xử lý tính toán lớn và liên tục.

## Chọn database theo phong cách kiến trúc

Chọn đúng database phù hợp với phong cách kiến trúc của ứng dụng là điều cốt yếu để tối ưu hiệu năng, scalability và độ tin cậy. Lựa chọn này chịu ảnh hưởng bởi yêu cầu riêng của từng phong cách kiến trúc và đòi hỏi hiểu sâu về các công nghệ database cùng đặc điểm của chúng.

#### Các loại database

Database có thể được phân thành nhiều loại dựa trên data model, kiến trúc và trường hợp sử dụng. Dưới đây là các loại database chính.

#### Relational database (RDBMS)

Các database này lưu dữ liệu trong bảng, các bảng liên kết với nhau qua quan hệ, thường dùng SQL để thao tác và truy vấn dữ liệu. Chúng nổi tiếng với các tính chất **Atomicity, Consistency, Isolation, and Durability** (**ACID**), bảo đảm transaction đáng tin cậy. Ví dụ gồm MySQL, PostgreSQL, Oracle và Microsoft SQL Server.

#### NoSQL database

NoSQL database được biết đến nhờ khả năng thích ứng, khả năng scale và hiệu quả khi quản lý lượng lớn dữ liệu phi cấu trúc hoặc bán cấu trúc. Chúng có thể không áp đặt nghiêm ngặt các tính chất ACID mà chọn eventual consistency hoặc mô hình khác để tăng scalability và hiệu năng. Chúng được thiết kế để xử lý nhiều loại dữ liệu, sẽ được khám phá trong phần dưới đây:

- **Document database**: Dữ liệu được lưu trong document dùng JSON, BSON và XML. Các database này là schemaless, nghĩa là cấu trúc dữ liệu có thể khác nhau giữa các document. Chúng phù hợp để lưu, truy xuất và quản lý thông tin dạng document.
- **In-Memory Database (IMDB)**: Lưu dữ liệu trong bộ nhớ chính (RAM) để truy cập nhanh hơn so với lưu trữ trên đĩa. Chúng lý tưởng cho ứng dụng đòi hỏi throughput cao và latency thấp, như caching, phân tích thời gian thực và game.
- **Key-value store**: Dạng database đơn giản nhất, mỗi phần tử gồm key và value.
- **Graph database**: Được thiết kế riêng để xử lý dữ liệu mà các mối quan hệ được biểu diễn tốt dưới dạng đồ thị, gồm node (thực thể) và edge (quan hệ). Chúng được tối ưu cho các truy vấn duyệt quan hệ, như mạng xã hội, recommendation engine và phát hiện gian lận. Ví dụ gồm Neo4j và Amazon Neptune.
- **Wide-column store**: Dữ liệu được lưu trong bảng, hàng và cột động. Chúng được tối ưu cho truy vấn trên tập dữ liệu lớn và mở rộng rất tốt. Wide-column store là loại NoSQL database cho phép lưu lượng dữ liệu khổng lồ trên nhiều server phổ thông.
- **Object-oriented database**: Lưu dữ liệu dưới dạng đối tượng, giống trong lập trình hướng đối tượng.
- **Time-series database**: Được tối ưu để lưu và truy vấn dữ liệu time-series, tức dữ liệu được đánh chỉ mục theo thời gian (timestamp). Chúng được dùng rộng rãi trong dịch vụ tài chính, monitoring và ứng dụng IoT, nơi việc ghi lại các sự kiện theo thứ tự thời gian là tối quan trọng.
- **NewSQL database**: Hướng đến kết hợp scalability của hệ thống NoSQL với bảo đảm ACID của relational database truyền thống.

Mỗi loại database có những đặc điểm riêng và được chọn theo yêu cầu cụ thể của ứng dụng, như bản chất dữ liệu, quy mô hệ thống, yêu cầu nhất quán và độ phức tạp vận hành.

### Khám phá định lý CAP

**Định lý CAP**, hay định lý Brewer, là nguyên lý nền tảng áp dụng cho hệ thống phân tán, đặc biệt trong bối cảnh hệ database và thiết kế của chúng. Eric Brewer phát biểu nó năm 2000 trong bài phát biểu chính tại Symposium on **Principles of Distributed Computing** (**PODC**). Định lý đặt ra sự lựa chọn giữa ba bảo đảm khi xảy ra network partition: consistency (tính nhất quán), availability (tính sẵn sàng) và partition tolerance (khả năng chịu phân mảnh).

Định lý khẳng định rằng tại bất kỳ thời điểm nào, một hệ thống phân tán chỉ có thể bảo đảm hai trong ba tính chất này. Hãy phân tích từng thành phần.

#### Consistency

Mọi node thấy cùng một dữ liệu tại cùng một thời điểm. Consistency bảo đảm mọi request đọc đến hệ thống sẽ trả về lần ghi mới nhất của một dữ liệu cụ thể trên mọi node trong hệ thống. Nếu một dữ liệu đã được ghi, các lần truy cập sau luôn trả về giá trị đã cập nhật.

#### Availability

Mọi request đều nhận được phản hồi (không phải lỗi), nhưng không bảo đảm phản hồi chứa lần ghi mới nhất. Availability nghĩa là hệ thống vẫn hoạt động và xử lý được request ngay cả khi một số phần đang hỏng hoặc không truy cập được. Hệ thống được thiết kế để tránh downtime.

#### Partition tolerance

Hệ thống vẫn duy trì hoạt động ngay cả khi bị phân mảnh ngẫu nhiên do sự cố mạng. Một hệ thống partition tolerant chịu được mọi lỗi mạng không dẫn đến sập toàn bộ hệ thống. Nói cách khác, hệ thống vẫn hoạt động và giữ được các bảo đảm của mình ngay cả khi liên lạc giữa các node bị đứt.

*Hình 1.10* trình bày định lý CAP.

![Hình 1.10. Định lý CAP](images/01-diving-into-software-architecture/fig-10.jpg)

*Hình 1.10. Định lý CAP*

Bản chất của định lý CAP là một trade-off mà hệ thống phân tán buộc phải thực hiện. Định lý phân các hệ thống phân tán thành ba loại.

#### Consistency và Partition Tolerance (CP)

Hệ thống ưu tiên consistency và partition tolerance hơn availability. Khi mạng gặp sự cố, hệ thống có thể chặn thao tác để duy trì nhất quán giữa các partition.

#### Availability và Partition Tolerance (AP)

Hệ thống ưu tiên availability và partition tolerance hơn consistency. Hệ thống vẫn sẵn sàng khi mạng gặp sự cố, nhưng dữ liệu có thể không nhất quán giữa mọi node. Khi partition được giải quyết, hệ thống có thể làm việc để đạt lại nhất quán.

#### Consistency và Availability (CA)

Hệ thống vẫn tin cậy và truy cập được khi không có sự cố mạng. Kết hợp này không thực tế trong bối cảnh định lý CAP vì nó bỏ qua khả năng xảy ra partition trong mạng phân tán. Hệ thống phân tán thực tế phải tính đến lỗi mạng, nên partition tolerance là điều bắt buộc phải cân nhắc.

Định lý CAP đã đặt nền móng cho việc thiết kế và hiểu hệ thống phân tán, ảnh hưởng đến sự phát triển của database, hệ thống lưu trữ và kiến trúc của nhiều service mở rộng được. Nó giúp người thiết kế và kỹ sư đưa ra quyết định có cơ sở về trade-off giữa consistency, availability và partition tolerance khi xây dựng hệ thống phân tán.

### Chọn database theo phong cách kiến trúc

Giờ chúng ta sẽ tập trung chọn database chỉ dựa trên phong cách kiến trúc, gác nhu cầu kinh doanh sang một bên để làm nổi bật database khớp nhất với từng cách tiếp cận kiến trúc. Chọn database tối ưu cho một phong cách kiến trúc cụ thể đòi hỏi hiểu đặc điểm và nhu cầu của cả kiến trúc lẫn các lựa chọn database. Dưới đây là tóm tắt các phong cách kiến trúc đã nêu và những database phù hợp với chúng, kèm giải thích cho từng lựa chọn.

#### Monolithic architecture

Kiến trúc monolithic thường hưởng lợi từ strong consistency, transaction ACID và khả năng mô hình hóa dữ liệu quan hệ của RDBMS. Các database này cung cấp nền tảng vững chắc và đáng tin cậy cho ứng dụng mà các component gắn chặt với nhau và chạy trong một process duy nhất.

#### Client-server architecture

Kiến trúc client-server, nơi client tương tác với một server trung tâm xử lý business logic và lưu trữ dữ liệu, có thể dùng RDBMS nhờ sự vững chắc và tính toàn vẹn transaction. Tuy nhiên, với ứng dụng cần mô hình hóa dữ liệu linh hoạt hơn hoặc đối mặt với yêu cầu scalability, một NoSQL database dạng document có thể phù hợp hơn nhờ tính schema-less và dễ scale.

#### Microservices architecture

Trong kiến trúc microservices, ứng dụng được chia thành các service nhỏ, tự chủ, tương tác qua giao tiếp mạng. NoSQL database có xu hướng được ưa chuộng trong các trường hợp này nhờ horizontal scalability và khả năng xử lý data model phân tán, khớp tốt với đặc tính phân tán và mở rộng được của microservices.

#### Event-driven architecture

EDA có thể dùng các event streaming platform như Apache Kafka làm xương sống quản lý luồng event, cung cấp lưu trữ bền vững và hỗ trợ xử lý thời gian thực. Kết hợp với NoSQL database để mô hình hóa dữ liệu linh hoạt, hoặc NewSQL database để có cả scalability lẫn consistency vững chắc, nó hỗ trợ bản chất động và bất đồng bộ của hệ thống hướng sự kiện.

#### Serverless architecture

Serverless architecture cho phép phát triển và vận hành ứng dụng, service mà không cần trông coi hạ tầng. Serverless database, tự động scale lên xuống theo nhu cầu ứng dụng, là lựa chọn tự nhiên. Chúng tiết kiệm chi phí cho workload khó đoán và đơn giản hóa quản lý vận hành, đúng với nguyên tắc serverless là tập trung vào code thay vì hạ tầng.

#### Pipe and filter architecture

Kiến trúc pipe and filter gồm các phần tử xử lý (filter) nối với nhau bằng các luồng dữ liệu (pipe). IMDB hoặc hệ thống stream processing có thể xử lý hiệu quả dữ liệu tạm thời và trung gian giữa các giai đoạn, mang lại latency thấp và throughput cao cần cho tác vụ xử lý dữ liệu thời gian thực.

Cần lưu ý rằng các gợi ý này chỉ là điểm xuất phát dựa trên trường hợp sử dụng và đặc điểm điển hình của các phong cách kiến trúc và database. Lựa chọn tối ưu cho một dự án cụ thể có thể khác đi tùy yêu cầu chi tiết, gồm pattern truy cập dữ liệu, nhu cầu scalability, yêu cầu transaction và độ phức tạp vận hành. Nên đánh giá kỹ lưỡng và làm proof of concept trước khi quyết định cuối cùng.

## Tóm tắt

Trong chương này, chúng ta đã tìm hiểu vai trò quan trọng của software architecture đối với việc phát triển phần mềm thành công. Ta thấy software architecture không chỉ là bản thiết kế cho việc thiết kế và hiện thực hệ thống; nó là lực then chốt bắc cầu giữa các yêu cầu kỹ thuật phức tạp và các mục tiêu kinh doanh chiến lược. Yếu tố nền tảng này bảo đảm bàn giao giải pháp phần mềm chất lượng cao, vững chắc và hiệu quả, dẫn dắt các quyết định chiến lược suốt vòng đời phát triển phần mềm, tối ưu chi phí và giảm thiểu rủi ro.

Tiếp đó, chúng ta chuyển sang giải thích ranh giới giữa software architecture và software design, khám phá các nguyên tắc chính của software architecture. Chúng ta cũng được giới thiệu các phong cách kiến trúc phổ biến, nêu bật lợi ích và thách thức của monolithic architecture, client-server architecture, microservices architecture, EDA, serverless architecture và pipe and filter architecture.

Cuối cùng, chúng ta trình bày các loại database và định lý CAP, đồng thời bàn về cách phong cách kiến trúc ảnh hưởng đến việc chọn database phù hợp nhất cho dự án.

Trong ***Chương 2***, *Decision-Making Processes in Software Architecture*, chúng ta sẽ có cái nhìn tổng quan về những khía cạnh quan trọng khi đưa ra quyết định kiến trúc trong phát triển phần mềm, nhấn mạnh tầm quan trọng của sự tham gia của stakeholder, việc hiểu các trade-off và gắn quyết định với mục tiêu kinh doanh.

## Câu hỏi

1. Vai trò căn bản của software architecture trong phát triển phần mềm là gì?
2. Software architecture khác software design như thế nào?
3. Các quyết định kiến trúc ảnh hưởng thế nào đến các thuộc tính chất lượng phần mềm như hiệu năng, bảo mật và khả năng bảo trì?
4. Vì sao các nguyên tắc như low coupling và high cohesion quan trọng trong software architecture?
5. Kiến trúc microservices mang lại những lợi ích và thách thức nào?
6. Định lý CAP có ý nghĩa gì trong bối cảnh chọn database?
