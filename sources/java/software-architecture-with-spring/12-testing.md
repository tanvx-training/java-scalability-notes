# Chương 12. Testing

Chương này khám phá automated testing (kiểm thử tự động) trong phát triển phần mềm hiện đại, làm nổi bật vai trò của nó trong việc bảo đảm chất lượng, cho phép phát hành nhanh hơn và hỗ trợ continuous delivery trong các môi trường Agile và DevOps. Chương cũng trình bày một khảo sát thực hành về testing pyramid, một mô hình nền tảng phân loại kiểm thử thành ba cấp: unit test, integration test và **end-to-end** (**E2E**) test, kèm ví dụ thực hành về unit test và integration test dùng các công cụ như **JUnit 5**, **Mockito**, **Testcontainers**, **MockMvc**, **RestAssured**, cùng hỗ trợ kiểm thử của Spring Boot để nạp toàn bộ application context.

Ngoài ra, chương còn đề cập performance testing với **JMeter**, các cách tiếp cận **Test-Driven Development** (**TDD**) và **Behavior-Driven Development** (**BDD**), cho thấy chúng cải thiện chất lượng code và gắn kiểm thử với yêu cầu kinh doanh ra sao.

Chương này đề cập các nội dung sau:

- Nâng cao chất lượng phần mềm bằng automated testing
- Tìm hiểu và hiện thực test pyramid
- Cải thiện ứng dụng bằng performance test
- Khám phá test-driven development
- Giới thiệu behavior-driven development

Đến cuối chương, bạn sẽ có kiến thức lý thuyết và thực hành về cách hiện thực các chiến lược automated testing giúp nâng cao chất lượng phần mềm, rút ngắn feedback loop và hỗ trợ những ứng dụng mở rộng được, đáng tin cậy.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch12**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Nâng cao chất lượng phần mềm bằng automated testing

Trong thế giới ngày nay, phần mềm chạm đến gần như mọi mặt của cuộc sống hằng ngày. Chúng ta dùng ứng dụng cho vô số công việc, nên khi phần mềm lỗi hoặc chậm, ta có thể nhanh chóng tìm lựa chọn khác. Khi tốc độ đổi mới tăng lên, việc duy trì chất lượng cao trong khi bàn giao phần mềm nhanh hơn trở nên cốt yếu. Hãy cùng khám phá thêm về automated testing. Nó giúp thu hẹp khoảng cách giữa chu kỳ phát triển nhịp độ cao và kỳ vọng của người dùng.

### Áp dụng automated testing hiệu quả

Automated testing là thiết yếu để hỗ trợ phát triển nhịp độ cao, các workflow **Continuous Integration** (**CI**) và **Continuous Delivery** (**CD**). Dù các lợi ích của nó, như phản hồi nhanh hơn, refactor an toàn và giảm công việc thủ công, đã được biết rõ, hiệu quả của nó phụ thuộc vào việc áp dụng có chiến lược và thực tế đến đâu. Khi được hiện thực với sự cân nhắc kỹ lưỡng, automated testing mang lại lợi ích đáng kể; tuy nhiên, thiếu một chiến lược rõ ràng, nó có thể nhanh chóng trở thành gánh nặng, dẫn đến các test bị bỏ bê hoặc không đáng tin.

Hoạch định chiến lược, chọn đúng công cụ và tích hợp kiểm thử vào workflow phát triển là điều cốt yếu để đạt được automated testing hiệu quả. Điều này bảo đảm các test vẫn còn phù hợp, bảo trì được và cung cấp được phản hồi có ý nghĩa.

Kỹ sư phải nhận thức rằng kiểm thử là thiết yếu cho chất lượng phần mềm. Cả team cần coi trọng test chứ không chỉ viết cho có. Không hiếm khi thấy test bị bỏ qua để tiết kiệm thời gian bằng cách giảm việc viết automated test. Hậu quả là code trên production thường xuyên hỏng vì những lỗi đơn giản, như `NullPointerException`. Do đó, kiểm thử cần trở thành một phần văn hóa công ty, và mọi người nên hiểu lợi ích của nó. Team nên yêu cầu có automated test cho mọi tính năng mới hoặc bản sửa lỗi được gửi qua pull request, đồng thời đặt ra tỷ lệ test coverage mục tiêu.

Để tối đa hóa lợi ích của automated testing, ta có thể làm theo các bước sau:

- **Xác định mục tiêu kiểm thử và coverage**: Bắt đầu bằng việc xác định những vùng trọng yếu của code base cần kiểm thử. Ưu tiên các chức năng cốt lõi, business logic và các tính năng liên quan đến tương tác phức tạp. Với API, viết unit test để xác minh status code, bảo đảm lỗi được xử lý đúng và xác nhận trả về đúng response. Ngoài ra, kiểm tra các trường bắt buộc trong request có được xử lý đúng hay không.
- **Chọn đúng công cụ kiểm thử**: Chọn công cụ khớp với technology stack của dự án và tương thích với các công cụ CI như Jenkins hoặc GitHub Actions, chẳng hạn:
  - JUnit, Mockito, AssertJ và Hamcrest cho unit test
  - Testcontainers để cô lập các component như database và message broker trong integration test
  - Selenium cho UI test và E2E test trong ứng dụng web
  - Postman hoặc RestAssured để kiểm thử API
  - JMeter cho performance testing
  - JaCoCo hoặc SonarQube cho coverage test
- **Tổ chức test theo test pyramid**: Test pyramid là mô hình nhấn mạnh việc có nhiều unit test hơn, ít integration test hơn và còn ít E2E test hơn nữa. Cấu trúc này bảo đảm phản hồi nhanh, đáng tin cậy mà không phải gánh quá nhiều test phức tạp.
- **Rà soát và bảo trì test thường xuyên**: Automated test cần được bảo trì để duy trì hiệu quả. Các team nên thường xuyên cập nhật và refactor test khi ứng dụng tiến hóa, loại bỏ test lỗi thời và điều chỉnh theo chức năng mới.
- **Tận dụng TDD**: TDD là phương pháp viết test trước khi hiện thực code. Quy trình bắt đầu bằng việc viết một test ban đầu sẽ fail. Sau đó, viết code để test thành công. Khi test đã pass, code được tinh chỉnh và tối ưu để tổ chức và rõ ràng hơn. Kỹ thuật này bảo đảm chức năng mới được test coverage đầy đủ và giúp định nghĩa yêu cầu rõ ràng hơn.
- **Tự động hóa với CI**: Tích hợp test vào CI pipeline để chúng tự chạy mỗi khi code thay đổi. Điều này bảo đảm test nhất quán và team nhận được phản hồi nhanh về tác động của thay đổi.

Làm theo các bước này và chọn cẩn thận các lựa chọn phù hợp với dự án, ta có thể áp dụng các thực hành automated testing giúp cải thiện chất lượng phần mềm và tinh gọn quy trình phát triển. Giờ đã nhận ra tầm quan trọng của automated test trong việc bàn giao phần mềm chất lượng, hãy đi sâu hơn vào test pyramid.

## Tìm hiểu và hiện thực test pyramid

Mike Cohn giới thiệu test pyramid trong cuốn sách *Succeeding with Agile* của ông. Nó là một chỉ dẫn trực quan về các tầng kiểm thử khác nhau và cung cấp cấu trúc cơ bản cho tỷ lệ test ở mỗi cấp. *Hình 12.1* minh họa test pyramid với các tầng của nó.

![Hình 12.1: Test pyramid](images/12-testing/fig-01.jpg)

*Hình 12.1: Test pyramid*

Test pyramid gồm ba tầng xếp từ dưới lên: **unit test**, **service test (hay integration test)** và **E2E test**. Các test ở đáy kim tự tháp cô lập hơn và nhanh hơn những test ở đỉnh, vốn tích hợp nhiều hơn và chậm hơn.

Ý tưởng cốt lõi của test pyramid hữu ích khi xây dựng một test suite hiệu quả. Hai nguyên tắc chính nên dẫn dắt cách tiếp cận của ta:

- Hiện thực các test khác nhau về phạm vi và trọng tâm
- Càng lên cao trong kim tự tháp, số test càng nên giảm

Để tạo một test suite cân bằng, hiệu quả và bảo trì được, hãy tập trung viết nhiều unit test nhanh, có trọng tâm và chỉ thêm một tầng vừa phải các service test hoặc integration test. Giới hạn E2E test ở số lượng nhỏ. Như vậy bạn sẽ tránh tạo ra cấu trúc test ice cream cone (cây kem test), như trong *Hình 12.2*.

![Hình 12.2: Anti-pattern test ice cream cone](images/12-testing/fig-02.jpg)

*Hình 12.2: Anti-pattern test ice cream cone*

Test ice cream là một anti-pattern trong kiểm thử phần mềm, ưu tiên các test ở đỉnh kim tự tháp. Điều này thường dẫn đến test suite chậm hơn và khó bảo trì hơn.

Test pyramid của Cohn là điểm khởi đầu hữu ích cho việc phân bổ test, nhưng thuật ngữ của nó có thể gò bó và mơ hồ trong thực hành phát triển hiện đại. Khi hệ thống phức tạp hơn, nhiều team được lợi từ việc điều chỉnh kim tự tháp cho phù hợp với bối cảnh cụ thể, thêm hoặc định nghĩa lại các tầng, và làm rõ mục tiêu kiểm thử ở unit test, integration test và E2E test. Giờ hãy khám phá từng tầng của test pyramid, bắt đầu với unit test.

### Khám phá unit testing

**Unit test** tập trung xác minh các component hoặc đơn vị code riêng lẻ một cách cô lập để xác nhận chúng hoạt động như dự định. Thường thì việc này là kiểm thử các method hoặc class để xác minh mỗi cái hành xử đúng trong các điều kiện cụ thể. Bằng cách cô lập từng đơn vị để kiểm thử, ta có thể nhanh chóng phát hiện bug, xác minh chức năng và bảo đảm những mảnh nhỏ của ứng dụng hoạt động đúng trước khi tích hợp chúng với các component khác.

Unit testing đóng vai trò then chốt trong việc phát hiện lỗi sớm trong chu trình phát triển, giúp giảm chi phí sửa bug về sau. Đặc điểm của unit testing như sau:

- **Nhanh**: Unit test nên chạy nhanh, cho lập trình viên phản hồi tức thì
- **Cô lập**: Unit test không phụ thuộc vào component bên ngoài như database, API và message broker
- **Lặp lại được**: Mỗi test phải cho cùng một kết quả một cách nhất quán, bất kể chạy trong môi trường nào

Unit test là loại rẻ nhất để viết và bảo trì, nhưng vô cùng giá trị vì cho phản hồi nhanh trong quá trình phát triển, giúp bắt lỗi sớm trong vòng đời.

Unit test thường thay các component bên ngoài như database và API bằng test double. **Test double**, thuật ngữ chung cho mock, chỉ mọi trường hợp một đối tượng production được thay thế cho mục đích kiểm thử.

#### Nên dùng solitary test hay sociable test?

Khi hiện thực unit test, ta có thể chọn giữa hai cách tiếp cận **solitary** và **sociable testing**. Solitary test cô lập hoàn toàn đơn vị bằng cách thay dependency bằng test double, chỉ tập trung vào chức năng của đơn vị để xác định vấn đề chính xác. Sociable test cho phép tương tác giữa một đơn vị và các component liên quan, xác minh chúng phối hợp đúng như mong đợi mà không dùng nhiều test double. Do đó, chúng phù hợp với integration testing hoặc component testing.

Việc chọn giữa hai cách tùy thuộc ngữ cảnh: sociable test hữu ích với các tương tác ổn định, còn solitary test lý tưởng để cô lập hành vi cụ thể của một đơn vị. Trộn cả hai cách không có vấn đề gì.

> **Lưu ý**
>
> Unit testing nên kiểm thử cái gì? Unit test nên tập trung vào public interface và hành vi quan sát được của class, chẳng hạn xác minh rằng đầu vào X cho kết quả Y, chứ không phải chi tiết bên trong. Cách này giúp test bền vững trước việc refactor, bảo đảm chúng kiểm tra kết quả thay vì đặc điểm hiện thực. Tránh kiểm thử private method hoặc code tầm thường như getter và setter. Ưu tiên các test có ý nghĩa, unit testing trở thành công cụ mạnh để nâng cao chất lượng code và hỗ trợ refactor mà không thêm gánh nặng không cần thiết.

#### Hiện thực unit test

Hãy dùng một ví dụ cụ thể từ ngữ cảnh đấu giá để viết unit test. Ta sẽ dùng class tên `AuctionBid`, mô hình hóa hành vi đặt giá của người dùng. Nó được trình bày trong đoạn code sau:

```java
public class AuctionBid {
  private final String bidder;
  private BigDecimal highestBid;
  public AuctionBid(String bidder) {
    this.bidder = bidder;
    this.highestBid = BigDecimal.ZERO;
  }
  public void placeBid(BigDecimal amount) {
    if (amount.compareTo(getHighestBid()) <= 0) {
      throw new IllegalArgumentException("Bid must be higher than current highest bid");
    }
    this.highestBid = amount;
  }
  public BigDecimal getHighestBid() {
    return highestBid;
  }
  public String getBidder() {
    return bidder;
  }
}
```

Class `AuctionBid` theo dõi mức giá cao nhất của người đặt và thực thi business rule rằng mọi giá mới phải cao hơn giá cao nhất hiện tại thông qua method `placeBid`. Nó lý tưởng cho unit testing vì không phụ thuộc vào hệ thống bên ngoài như database hay API, và ta chỉ tập trung xác minh tính đúng đắn của business logic.

Đoạn code sau là test class `AuctionBidTest`, gồm các unit test kiểm tra cả việc đặt giá hợp lệ lẫn không hợp lệ qua hai method `givenHigherBid_whenPlaceBid_thenUpdatesHighestBid` và `givenLowerOrEqualBid_whenPlaceBid_thenThrowsException`:

```java
Public class AuctionBidTest {
  @Test
  void givenHigherBid_whenPlaceBid_thenUpdatesHighestBid(){
    AuctionBid bid = new AuctionBid("Alice");
    bid.placeBid(new BigDecimal("100.00"));
    assertThat(bid.getHighestBid()).isEqualByComparingTo(
        new BigDecimal("100.00"));
  }
  @Test
  void givenLowerOrEqualBid_whenPlaceBid_thenThrowsException(){
    AuctionBid bid = new AuctionBid("Bob");
    bid.placeBid(new BigDecimal("150.00"));
    assertThatThrownBy(() -> bid.placeBid(new
        BigDecimal("100.00"))).isInstanceOf(
            IllegalArgumentException.class)
        .hasMessage("Bid must be higher than current highest bid");
  }
```

Hãy khám phá các yếu tố kỹ thuật của class `AuctionBidTest` để hiểu rõ hơn cách unit test được cấu trúc và thực thi trong Java với JUnit 5, testing framework được dùng nhiều nhất trong các ứng dụng Java hiện đại.

Annotation `@Test` do JUnit 5 cung cấp đánh dấu một method là test case. Khi test suite chạy, các method có `@Test` được testing framework tự động phát hiện và chạy. Mỗi method nên xác minh một hành vi hoặc kịch bản cụ thể.

Method `assertThat` và `assertThatThrownBy` thuộc **AssertJ**, thư viện assertion đi kèm dependency `spring-boot-starter-test`, vốn được đưa vào mặc định trong các project Spring Boot. AssertJ cung cấp API fluent và giàu biểu đạt để viết assertion, giúp test dễ đọc hơn và thông báo lỗi hữu ích hơn.

Method `assertThat` xác minh giá trị hoặc điều kiện mong đợi, cho code test dễ đọc và giàu biểu đạt. Nó có thể dùng để kiểm tra sự bằng nhau của đối tượng, nội dung collection hoặc so sánh số.

Method `assertThatThrownBy` được thiết kế để khẳng định một khối code cụ thể ném ra exception mong đợi. Nó cho phép nối thêm các kiểm tra khác, như kiểu của exception và message của nó.

Các method này giúp test rõ ràng hơn và cho thông báo lỗi mô tả đầy đủ hơn so với cách assertion truyền thống. Giờ hãy tìm hiểu mock và spy là gì và cách áp dụng chúng trong unit test.

**Tìm hiểu mock và spy trong unit test**

Khi viết unit test, người ta thường cô lập class đang được kiểm thử bằng cách thay dependency của nó bằng test double. Hai loại test double thường dùng là mock và spy, và tuy thoạt nhìn giống nhau, chúng hành xử khá khác.

Mock là một đối tượng được stub hoàn toàn và không thực thi logic thật nào trừ khi được chỉ định rõ. Nó hữu ích khi bạn muốn mô phỏng hành vi và xác minh tương tác mà không dựa vào bất kỳ hiện thực bên trong nào.

Ngược lại, spy bọc một đối tượng thật và cho phép mock một phần. Mặc định, spy gọi các method thật của đối tượng thật trừ khi method đó được stub cụ thể. Điều này có ích khi bạn muốn kiểm thử hành vi thật nhưng vẫn có thể ghi đè những phần cụ thể khi cần.

Đoạn code sau là một unit test method dùng `mock`:

```java
@Test
void mock_shouldReturnStubbedValueAndNotCallRealLogic(){
  AuctionBid mockBid = mock();
  when(mockBid.getHighestBid()).thenReturn(new
    BigDecimal("999.00"));
  BigDecimal result = mockBid.getHighestBid();
  assertThat(result).isEqualTo(new BigDecimal("999.00"));
}
```

Thay vì dùng đối tượng `AuctionBid` thật, test này tạo mock của class bằng Mockito với `mock()`, cho toàn quyền điều khiển hành vi của nó.

Method `when` định nghĩa mock phản hồi ra sao khi method được gọi. Ở đây, khi `mockBid.getHighestBid()` được gọi, nó trả về giá trị `BigDecimal` định sẵn là `999.00`. Cuối cùng, `assertThat(result).isEqualTo(new BigDecimal("999.00"))` xác minh giá trị trả về khớp với giá trị mong đợi.

Đoạn code sau trình bày một unit test dùng `spy` thay vì `mock`:

```java
@Test
void givenStubbedHighestBid_whenPlaceBidLower_thenException(){
  AuctionBid realBid = new AuctionBid("Charlie");
  AuctionBid spyBid = spy(realBid);
  doReturn(new BigDecimal("200.00"))
    .when(spyBid)
    .getHighestBid();
  assertThatThrownBy(() -> spyBid.placeBid(new
      BigDecimal("150.00")))
    .isInstanceOf(IllegalArgumentException.class)
    .hasMessage("Bid must be higher than current highest bid");
}
```

Trong test này, một instance `AuctionBid` thật được bọc bằng spy qua `spy(realBid)`. Method `getHighestBid()` được stub bằng `doReturn(...)` để mô phỏng kịch bản giá cao nhất đã được đặt là `200.00`. Khi `placeBid(150.00)` được gọi, method `placeBid` thật được thực thi vì nó không bị stub. Bên trong `placeBid`, phần kiểm tra gọi đúng method `getHighestBid()`, nghĩa là giá trị stub được dùng. Kết quả là phép so sánh trong `placeBid` đối chiếu với giá trị stub `200.00` chứ không phải giá trị field thật. Điều này dẫn đến hành vi mong đợi là kiểm tra thất bại, ném ra `IllegalArgumentException`. Ví dụ này cho thấy spy kết hợp hành vi thật với stub có kiểm soát ra sao, cho phép test mô phỏng các trạng thái nội bộ cụ thể mà không thay đổi hiện thực gốc của class.

Như đã thấy, mock lý tưởng khi bạn muốn kiểm soát hoàn toàn hành vi mà không dựa vào logic bên trong của đối tượng. Còn spy có ích khi bạn muốn xác minh tương tác hoặc ghi đè hành vi cụ thể trong khi vẫn giữ được quyền truy cập vào hiện thực thật. Chọn mock hay spy tùy vào ý đồ của test: dùng mock khi kiểm thử hành vi một cách cô lập và dùng spy khi bạn cần logic thật nhưng cũng muốn linh hoạt chặn hoặc xác minh các lời gọi cụ thể.

**Hiện thực unit test cho business logic**

Hãy xem một unit test kiểm tra logic của class `GetUserRolesUseCase` trong user services API. Ta sẽ viết unit test cho method `execute`, method trả về các role của người dùng đang tồn tại hoặc role `ANONYMOUS` nếu người dùng không tồn tại. Đoạn code sau trình bày code của class `GetUserRolesUseCase`:

```java
public class GetUserRolesUseCase {
  private final UserRepository userRepository;
  public GetUserRolesUseCase(UserRepository userRepository)
  { this.userRepository = userRepository;}
  public List<String> execute(String username) {
    List<String> roles = new ArrayList<>();
    Optional<User> user =
      userRepository.findByUsername(username);
    user.ifPresentOrElse(usr ->
      usr.getRoles().forEach(role ->
        roles.add(role.getName())), () ->
          roles.add("ANONYMOUS"));
    return roles;
  }
}
```

Đoạn code sau là class `GetUserRolesUseCaseTest`, unit test class được viết để kiểm thử method `execute` của class `GetUserRolesUseCase`:

```java
public class GetUserRolesUseCaseTest {
  @Test
  void givenUserExists_whenExecute_thenReturnsRoles(){
    UserRepository mockRepository = mock();
    GetUserRolesUseCase useCase = new
      GetUserRolesUseCase(mockRepository);
    Set<Role> roles = Set.of(new Role(1L, "ROLE_USER"), new
      Role(2L, "ROLE_ADMIN"));
    User user = new User(1L, "Alexander", …
    when(mockRepository.findByUsername(
      "alexander@example.com"))
      .thenReturn(Optional.of(user));
    List<String> result =
      useCase.execute("alexander@example.com");
    assertThat(result).containsExactlyInAnyOrder(
      "ROLE_USER", "ROLE_ADMIN");
  }
  @Test
  void givenNoUser_whenExecute_thenReturnsAnonymousRole(){
    UserRepository mockRepository = mock();
    GetUserRolesUseCase useCase = new
      GetUserRolesUseCase(mockRepository);
    when(mockRepository.findByUsername(
      "not_exist@example.com"))
      .thenReturn(Optional.empty());
    List<String> result =
      useCase.execute("not_exist@example.com");
    assertThat(result).containsExactly("ANONYMOUS");
  }
}
```

Class `GetUserRolesUseCaseTest` chứa hai test method: `givenUserExists_whenExecute_thenReturnsRoles` và `givenNoUser_whenExecute_thenReturnsAnonymousRole`.

Test `givenUserExists_whenExecute_thenReturnsRoles` xác minh use case lấy đúng các role của người dùng được tìm theo username. Thay vì dựa vào database thật, nó dùng mock Mockito của `UserRepository` để cô lập logic, cho toàn quyền điều khiển hành vi và bảo đảm test chạy độc lập với hệ thống bên ngoài. Mock được inject vào một instance mới của `GetUserRolesUseCase`, và hành vi của nó được định nghĩa bằng `when(...).thenReturn(...)` để trả về các role định sẵn. Assertion `assertThat(result).containsExactlyInAnyOrder(...)` xác nhận method trả về đúng các role mong đợi, không kể thứ tự.

Test `givenNoUser_whenExecute_thenReturnsAnonymousRole` theo cùng cách tiếp cận nhưng mô phỏng việc không có người dùng bằng cách trả về `Optional.empty()`. Nó xác minh use case trả đúng role mặc định `ANONYMOUS` khi không tìm thấy người dùng. Assertion kiểm tra kết quả chứa đúng role đó.

Hai test này cùng kiểm tra toàn bộ business logic một cách cô lập, bao phủ cả kịch bản thành công lẫn fallback, và bảo đảm tính đúng đắn mà không dựa vào hạ tầng bên ngoài như database. Giờ hãy hiện thực unit test cho RESTful controller.

**Hiện thực unit test cho RESTful controller**

Unit test cho RESTful controller là thiết yếu để bảo đảm các endpoint xử lý đúng đầu vào, ủy quyền công việc hợp lý và trả về đúng HTTP status code mong đợi. Để làm điều này, ta có thể dùng MockMvc, một tiện ích mạnh do Spring cung cấp. MockMvc cho phép mô phỏng HTTP request đến controller và xác minh kết quả mà không cần khởi động cả web server.

Đoạn code sau định nghĩa class `UserControllerTest`, chịu trách nhiệm xác minh hành vi của component `UserController`:

```java
@WebMvcTest(UserController.class)
@AutoConfigureMockMvc(addFilters = false)
class UserControllerTest {
  @Autowired
  private MockMvc mockMvc;
  @MockBean
  private GetUsersUseCase getUsersUseCase;
  @Test
  void getUsers_shouldReturnListOfUsers_whenUsersExist()
      throws Exception {
    List<User> users = List.of(new User(1L, …
    when(getUsersUseCase.execute()).thenReturn(users);
    mockMvc.perform(get("/v1/users")
        .accept(MediaType.APPLICATION_JSON))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$", hasSize(2)))
      .andExpect(jsonPath("$[0].name").value("Alice"))
      .andExpect(jsonPath("$[1].email")
        .value("bob@example.com"));
  }
```

Code dùng annotation `@WebMvcTest(UserController.class)` để chỉ nạp web layer của ứng dụng Spring Boot, gồm controller và các component liên quan, mà không khởi tạo toàn bộ application context. Để đơn giản hóa kiểm thử và tránh lỗi liên quan đến security, annotation `@AutoConfigureMockMvc(addFilters = false)` tắt các security filter, bảo đảm endpoint có thể được kiểm thử mà không cần authentication.

Đối tượng `MockMvc` được inject bằng `@Autowired`, cho phép test mô phỏng HTTP request đến các controller endpoint mà không khởi động server thật. Để cô lập logic của controller, `GetUsersUseCase` được mock bằng `@MockBean`, annotation này tạo mock Mockito bên trong rồi hoặc thay Spring bean hiện có bằng mock, hoặc nếu bean chưa tồn tại thì đăng ký một mock bean mới vào application context, cho phép dùng stubbing và verification chuẩn của Mockito.

Dòng `mockMvc.perform(get("/v1/users"))` mô phỏng một HTTP `GET` request đến endpoint `/v1/users`, cho phép test tương tác với controller như thể nó đang xử lý request thật. Lời gọi `.accept(MediaType.APPLICATION_JSON)` chỉ định test mong nhận response định dạng JSON. Sau đó, chuỗi method `.andExpect(...)` khẳng định status code là `200` (OK) và dùng biểu thức JSONPath để xác minh các phần tử cụ thể trong payload JSON trả về, bảo đảm cấu trúc và nội dung dữ liệu khớp với đầu ra mong đợi.

Với MockMvc, ta viết được unit test ngắn gọn và giàu biểu đạt cho controller endpoint, bảo đảm chúng hành xử đúng trong nhiều kịch bản đầu vào và đầu ra. Giờ hãy khám phá tầng tiếp theo của test pyramid: integration test.

### Khám phá integration testing

**Integration testing** là giai đoạn kiểm thử phần mềm trong đó các đơn vị hoặc component riêng lẻ được kết hợp và kiểm thử theo nhóm. Nó xác minh ứng dụng tương tác đúng với các component bên ngoài như database, API, hệ thống event, lưu trữ file, authentication, dịch vụ thông báo, caching và quản lý cấu hình. Các test này xác nhận ứng dụng xử lý dữ liệu, response, quyền, message và secret đúng như mong đợi, bảo đảm tích hợp trơn tru và dữ liệu nhất quán giữa mọi component trong điều kiện giống production.

Khác với unit test, vốn tập trung vào chức năng cô lập trong một component, integration test đánh giá hành vi của các phần liên kết với nhau trong ứng dụng.

Trong integration testing, ta cũng có thể dùng test double, tương tự unit testing. Ví dụ, giả sử ta muốn xác minh code lưu dữ liệu vào database, nhưng hàm lại gọi một API trước và ta không cần kiểm thử nó. Khi đó, ta có thể mock nó vì trọng tâm chính là bảo đảm code được lưu đúng vào database.

Nhưng có nên dùng các component thật như database và API trong integration test không?

#### Tránh dùng component thật trong integration test

Viết integration test với component thật như database và API có thể có lợi, nhưng dùng môi trường mô phỏng thường thực tế hơn. Thuật ngữ *real component* (component thật) chỉ database hoặc API thật trong các môi trường như development hay thậm chí production. Tuy component thật cho điều kiện giống production chính xác nhất, chúng có thể gây ra nhiều khó khăn.

Component thật có thể không sẵn sàng hoặc không ổn định, dẫn đến test không đáng tin và false negative, rốt cuộc làm gián đoạn CI/CD pipeline. Việc thiết lập, dọn dẹp và tương tác với component thật làm tăng đáng kể thời gian chạy test, làm chậm quy trình CI/CD. Quản lý tính nhất quán dữ liệu, dọn trạng thái và cô lập môi trường trong database thật rất khó và có thể dẫn đến flaky test hoặc xung đột môi trường. Ngoài ra, dùng component thật trong CI/CD có thể phát sinh thêm chi phí hạ tầng, nhất là khi dựa vào managed service hoặc database và API trên cloud.

Mục đích của integration test là kiểm thử và xác minh tương tác với các component. Nếu không nên dùng component thật, ta nên kiểm thử các component này thế nào để có test đáng tin cậy?

#### Mô phỏng component thật trong integration test

Để integration testing đáng tin cậy mà không dựa vào component thật, bạn có thể mô phỏng dependency bằng các công cụ cung cấp môi trường cô lập, sát thực cho database, API và các service khác:

- **Dùng mock server cho API bên ngoài**: Các công cụ như WireMock hoặc MockServer cho phép mô phỏng response của API, bắt chước hành vi của service bên thứ ba. Các mock server này cho phép định nghĩa response cho các endpoint và kịch bản khác nhau, bảo đảm hành vi nhất quán mà không phụ thuộc vào việc hệ thống bên ngoài có sẵn sàng hay không.
- **Dùng Testcontainers để kiểm thử hạ tầng**: Testcontainers là thư viện tuyệt vời cho phép dựng các instance cô lập, dùng một lần của bất kỳ component hạ tầng nào có sẵn dưới dạng Docker container. Tuy thường dùng cho database như PostgreSQL, MySQL hoặc MongoDB và message broker như Kafka và RabbitMQ, nó cũng chạy được các service như LocalStack và MinIO. LocalStack giả lập các dịch vụ AWS như S3, DynamoDB và SQS, rất lý tưởng để kiểm thử tương tác cloud ngay trên máy cục bộ mà không chạm đến endpoint AWS thật. MinIO cung cấp API tương thích S3 và có thể dùng để mô phỏng hành vi object storage trong môi trường có kiểm soát. Dùng Testcontainers để điều phối các component này bảo đảm môi trường test nhất quán, giống production, mà không dựa vào hạ tầng dùng chung hay khả năng sẵn sàng bên ngoài.

Dùng các kỹ thuật này, integration test có thể mô phỏng sát các tương tác thật, bảo đảm đáng tin cậy và nhất quán trong khi tránh phụ thuộc vào hệ thống production đang chạy. Cách này giảm rủi ro false negative và giữ CI/CD pipeline nhanh, ổn định. Giờ hãy hiện thực một integration test bằng Testcontainers.

#### Hiện thực integration test với Testcontainers

Giờ ta sẽ hiện thực integration test cho method `execute` của class `GetUserRolesUseCase`, cũng là method mà ta đã viết unit test. Trong unit test, ta dùng test double để mô phỏng hành vi repository. Giờ ta sẽ dùng Testcontainers để cung cấp database PostgreSQL vì đã biết nhược điểm của việc dùng database thật trong integration test.

Vì sao dùng Testcontainers thay vì H2 in-memory database? Testcontainers có thể cung cấp đúng loại database mà service dùng trong production, giúp test gần với tình huống thật hơn. Chẳng hạn, với Testcontainers ta có thể tạo và làm việc với procedure, function và một số tính năng mà database H2 không cung cấp.

Đoạn cấu hình sau trình bày các dependency cần thêm vào `user-services` API:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-testcontainers</artifactId>
  <scope>test</scope>
</dependency>
<dependency>
  <groupId>org.testcontainers</groupId>
  <artifactId>junit-jupiter</artifactId>
  <scope>test</scope>
</dependency>
<dependency>
  <groupId>org.testcontainers</groupId>
  <artifactId>postgresql</artifactId>
  <scope>test</scope>
</dependency>
```

Module `spring-boot-testcontainers` bổ sung tích hợp native của Spring Boot 3.1+ với Testcontainers, cho phép dùng các annotation như `@ServiceConnection` để Spring tự cấu hình các thuộc tính như data source URL, username và password dựa trên container đang chạy.

Module `junit-jupiter` tích hợp Testcontainers với JUnit 5, hỗ trợ các annotation như `@Testcontainers` và `@Container`, quản lý vòng đời container trong lúc chạy test.

Module `postgresql` của Testcontainers cung cấp class `PostgreSQLContainer` dùng để dựng các instance PostgreSQL cô lập trong Docker container cho integration test với database.

Về cấu hình, trong thực tế, integration test thường cần thiết lập khác môi trường production, ví dụ tắt security filter, bật các bean dành riêng cho test, hoặc kết nối đến test container.

Đoạn cấu hình sau là file `application-test.properties` trong thư mục `src/test/resources`:

```properties
eureka.client.enabled=false
management.otlp.metrics.export.enabled=false
management.tracing.enabled=false
```

Thuộc tính `eureka.client.enabled` tắt Eureka client, ngăn ứng dụng đăng ký với Eureka server hoặc cố thực hiện service discovery.

Thuộc tính `management.otlp.metrics.export.enabled` tắt việc export metric đến collector **OpenTelemetry** (**OTLP**).

Thuộc tính `management.tracing.enabled` tắt distributed tracing.

Ta sẽ dựng database bằng Testcontainers, nên phải nạp dữ liệu cho database để test. Vì vậy ta phải tạo file `init.sql` trong thư mục `src/test/resources`. Nó chứa các lệnh chèn dữ liệu vào bảng, như lệnh SQL trong đoạn code sau:

```sql
INSERT INTO users ( city, country, email, name, phone_number, state) VALUES ('New York', 'United States', 'user@wxauction.com', 'User X', '123456789', 'NY');
```

Giờ hãy xem integration test class `GetUserRolesUseCaseIntegrationTest`, trình bày trong đoạn code sau:

```java
@SpringBootTest
@Testcontainers
@ActiveProfiles("test")
@Sql({"/init.sql"})
public class GetUserRolesUseCaseIntegrationTest{
  @Container
  @ServiceConnection
  static PostgreSQLContainer<?> postgres =
    new PostgreSQLContainer<>("postgres:16-alpine");
  @Autowired
  private UserJpaDatasource userJpaDatasource;
  private GetUserRolesUseCase getUserRolesUseCase;
  …
  @Test
  void givenUserExists_whenExecute_thenReturnsRoles() {
    String username = "admin@wxauction.com";
    List<String> roles =
      getUserRolesUseCase.execute(username);
    assertThat(roles).contains("ROLE_ADMIN");
  }
…
```

Tuy `@SpringBootTest` thường nạp toàn bộ application context và hay được gắn với E2E testing, ở đây nó được dùng để tạo điều kiện tương tác với database thật qua `GetUserRolesUseCase`. Các phần khác nhau của ứng dụng có thể cần chiến lược kiểm thử khác nhau: repository class với `@DataJpaTest`, controller với `@WebMvcTest`, và workflow hoàn chỉnh với `@SpringBootTest` cho các kịch bản E2E đầy đủ.

Khi dùng `@ActiveProfiles("test")`, Spring trước hết nạp `application.properties` mặc định rồi ghi đè các giá trị của nó bằng giá trị từ `application-test.properties`. Cấu hình gốc không bị bỏ qua mà được mở rộng hoặc thay thế bởi thiết lập của profile test.

Annotation `@Testcontainers` bật tích hợp với thư viện Testcontainers, cho phép các container khai báo bằng `@Container` được tự động khởi động và dừng theo vòng đời test.

Annotation `@Sql({"/init.sql"})` chạy SQL script chỉ định, `init.sql`, trước khi test thực thi, khởi tạo database với schema và dữ liệu test cần thiết để bảo đảm điều kiện test nhất quán, lặp lại được. Annotation `@Container` đánh dấu `PostgreSQLContainer` là tài nguyên do Testcontainers quản lý, bảo đảm nó tự khởi động trước các test và dừng sau đó.

Annotation `@ServiceConnection`, có từ Spring Boot 3.1, bảo Spring tự cấu hình các thuộc tính ứng dụng như `spring.datasource.url`, `username` và `password` dựa trên container đang chạy, không cần thiết lập thuộc tính thủ công.

`PostgreSQLContainer` chỉ định Docker image `postgres:16-alpine` và, khi được gắn `@Container`, được framework Testcontainers tự khởi động trước test và dừng sau đó, không cần gọi thủ công `start()` và `stop()`.

Integration test method `givenUserExists_whenExecute_thenReturnsRoles` giống unit test trước về mục đích nhưng khác về cách thực thi. Thay vì dùng test double, nó tương tác với application context và database thật được dựng lên, xác minh hành vi thật của `GetUserRolesUseCase` trong môi trường tích hợp.

Để chạy integration test, vào thư mục project và chạy lệnh sau:

```bash
mvn clean test -Dtest=GetUserRolesUseCaseIntegrationTest
```

Hãy quan sát trên console: các bảng được tạo, dữ liệu được chèn, và lệnh `userRepository.findByUsername` trong method `execute` của `GetUserRolesUseCase` tương tác với database để thực hiện truy vấn chỉ định bằng Testcontainers.

Testcontainers là công cụ integration testing mạnh mẽ, cung cấp môi trường cô lập, sát thực bằng Docker container. Bằng cách dựng các instance thật của database, message broker và các component khác, Testcontainers bảo đảm test có độ chính xác cao và phản ánh sát điều kiện production. Giờ hãy hiện thực integration test cho persistence layer.

#### Hiện thực integration test cho persistence layer

Hiện thực integration test cho persistence layer là điều cốt yếu để xác nhận custom query, entity mapping và hành vi truy cập dữ liệu hoạt động đúng với database bên dưới. Dù Spring Data JPA trừu tượng hóa phần lớn logic truy cập dữ liệu, vẫn cần kiểm thử các custom query, bảo đảm chúng trả về kết quả chính xác, tôn trọng quan hệ giữa các entity và tuân thủ ràng buộc schema. Các test này giúp phát hiện những vấn đề tiềm ẩn như JPQL hay native SQL sai, sự lệch giữa thuộc tính entity và cột database, hoặc hành vi ngoài ý muốn do join và fetch strategy gây ra.

Đoạn code sau định nghĩa interface `UserJpaRepository`, một Spring Data JPA repository chịu trách nhiệm quản lý user entity:

```java
public interface UserJpaRepository extends
    JpaRepository<UserEntity, Long> {
  @Query("SELECT u FROM UserEntity u WHERE u.email = :username")
  Optional<UserEntity> findByUsername(String username);
}
```

Repository này kế thừa `JpaRepository` để có các thao tác CRUD chuẩn và khai báo một custom query method, `findByUsername`, lấy người dùng theo địa chỉ email. Đoạn code sau là `UserJpaRepositoryIntegrationTest`, test class kiểm thử interface `UserJpaRepository`:

```java
@DataJpaTest
@Testcontainers
@AutoConfigureTestDatabase(replace =
        AutoConfigureTestDatabase.Replace.NONE)
@Sql("/init.sql")
public class UserJpaRepositoryIntegrationTest{
  @Container
  @ServiceConnection
  static PostgreSQLContainer<?> postgres =
    new PostgreSQLContainer<>("postgres:16-alpine");
  @Autowired
  private UserJpaRepository userJpaRepository;
  @Test
  void findByUsername_shouldReturnUser_whenEmailExists() {
    String email = "admin@wxauction.com";
    Optional<UserEntity> result =
      userJpaRepository.findByUsername(email);
    assertThat(result).isPresent().get()
      .extracting(UserEntity::getEmail).isEqualTo(email);
  }
}
```

Class `UserJpaRepositoryIntegrationTest` rất giống class `UserJpaDatasourceIntegrationTest` đã bàn trước đó, khác biệt chính là nó dùng annotation `@DataJpaTest` thay vì `@SpringBootTest`. Do Spring Boot cung cấp, `@DataJpaTest` được thiết kế riêng để kiểm thử các component JPA một cách cô lập. Nó được coi là integration test nhẹ vì chỉ nạp những phần của application context liên quan đến persistence, như repository, entity mapping và `EntityManager`, mà không khởi tạo toàn bộ application context của Spring Boot. Nhờ đó, test gắn `@DataJpaTest` thường nhanh hơn và tập trung hơn so với test dùng `@SpringBootTest`, vốn dựng toàn bộ application context, gồm web, security và các component không liên quan đến persistence. Giờ hãy hiện thực một full stack integration test.

#### Hiện thực full stack integration test

Giờ ta sẽ hiện thực một full stack integration test dùng RestAssured và Testcontainers. Test này bao phủ nhiều layer của ứng dụng, từ RESTful API endpoint qua business logic đến persistence layer, bảo đảm tính đúng đắn E2E và sự tích hợp trên toàn hệ thống.

Test này bảo đảm ứng dụng hành xử đúng ở mọi layer, từ xử lý HTTP request ở API layer đến thực thi business logic và lưu dữ liệu vào database. RestAssured lý tưởng cho kịch bản này vì nó gửi HTTP request thật, cho phép kiểm tra đầy đủ routing, filter, serialization và cấu hình security. Khác với MockMvc, vốn hoạt động bên trong Spring context và mô phỏng tương tác HTTP, RestAssured tương tác với ứng dụng như một client thật.

Đoạn cấu hình sau gồm dependency `rest-assured`, cần để dùng thư viện RestAssured viết và chạy integration test qua HTTP:

```xml
<dependency>
  <groupId>io.rest-assured</groupId>
  <artifactId>rest-assured</artifactId>
  <version>5.5.1</version>
  <scope>test</scope>
</dependency>
```

Đoạn code sau định nghĩa class `UserControllerIntegrationTest`, dùng RestAssured gửi request đến endpoint `/v1/users/{username}/roles`. Nó xác minh ứng dụng trả đúng các role gắn với người dùng chỉ định:

```java
@SpringBootTest(
  classes = UserServicesApplication.class,
  webEnvironment= SpringBootTest.WebEnvironment.RANDOM_PORT
)
@Testcontainers
@Sql("/init.sql")
public class UserControllerIntegrationTest {
  @LocalServerPort
  private int port;
  @Container
  @ServiceConnection
  static PostgreSQLContainer<?> postgres =
    new PostgreSQLContainer<>("postgres:16-alpine");
  @Test
  void getUserRoles_shouldReturnRoles_whenUserExists() {
    RestAssured.baseURI = "http://localhost";
    RestAssured.port = port;
    given()
      .accept(ContentType.JSON)
      .header("traceparent", "00-abcdef1234567890abcdef1234567890-abcdef1234567890-01")
      .when()
      .get("/v1/users/admin@wxauction.com/roles")
      .then()
      .log().all()
      .statusCode(200)
      .body("roles", not(empty()))
      .body("roles", hasItem("ROLE_USER"));
  }
}
```

Annotation `@SpringBootTest` được cấu hình với `classes = UserServicesApplication.class` và `webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT`. Chúng bảo Spring khởi động toàn bộ application context trên một port ngẫu nhiên, phù hợp cho full stack integration test.

Annotation `@LocalServerPort` inject port được dùng lúc runtime, sau đó gán cho `RestAssured.port`. Ngoài ra, `RestAssured.baseURI` được đặt là http://localhost, bảo đảm RestAssured gửi HTTP request đến đúng địa chỉ gốc của test server Spring Boot chạy cục bộ.

Trong test method `getUserRoles_shouldReturnRoles_whenUserExists`, RestAssured được dùng để gửi `GET` request đến endpoint `/v1/users/admin@wxauction.com/roles`. Dòng `.accept(ContentType.JSON)` đặt header `Accept`. Header `traceparent` cũng được thêm để mô phỏng distributed tracing.

Sau khi gửi request bằng `.when().get(...)`, response được kiểm tra bằng `.then()` với các assertion nối tiếp, như `.statusCode(200)`, khẳng định HTTP response status phải là `200` (OK). Tiếp đó, `.body("roles", not(empty()))` kiểm tra trường `roles` trong response JSON không rỗng. Rồi `.body("roles", hasItem("ROLE_USER"))` xác nhận danh sách có `ROLE_USER`.

Lời gọi `.log().all()` hữu ích khi viết hoặc debug test, vì nó ghi toàn bộ dữ liệu request và response ra console.

Test này là một thiết lập hoàn chỉnh cho integration testing với RestAssured trong ứng dụng Spring Boot. Nó bao gồm việc khởi động ứng dụng, dùng database trong container, gửi HTTP request thật và xác minh response. Giờ hãy khám phá tầng cuối của test pyramid: E2E test.

### Khám phá E2E testing

E2E test đánh giá toàn bộ workflow của ứng dụng bằng cách kiểm tra cả hệ thống từ đầu đến cuối. Ở đỉnh test pyramid, E2E test xác nhận các tương tác người dùng trọng yếu bằng cách bảo đảm mọi component, như UI, backend và database, phối hợp đúng như mong đợi. Bằng cách bắt chước hành động thật của người dùng, E2E test giúp bắt lỗi tích hợp trên toàn ứng dụng và xác minh các workflow thiết yếu, như đăng ký người dùng, thanh toán hay xử lý dữ liệu, hoạt động đúng từ góc nhìn người dùng.

Do thời gian chạy chậm và nhu cầu bảo trì cao, E2E test chỉ nên tập trung vào các luồng tối quan trọng thay vì bao phủ mọi tương tác có thể. Các công cụ như Selenium, Cypress và Playwright thường được dùng để tự động hóa E2E test, có tùy chọn chạy song song để giảm thời gian test. Để các test này dễ quản lý, best practice gồm hạn chế phụ thuộc vào dữ liệu test cụ thể và chạy những test quan trọng nhất như một phần của CI/CD pipeline để bắt lỗi tích hợp sớm trong quá trình phát triển.

E2E cho hiểu biết giá trị về trải nghiệm người dùng cuối nhưng tốn nhiều tài nguyên. Để bảo đảm coverage vững chắc mà không hy sinh hiệu quả kiểm thử, cần cân bằng các test cấp thấp, nhanh hơn, như unit test và integration test, với E2E test.

Trong khi test pyramid nhấn mạnh việc xây nền móng vững chắc cho tính đúng đắn chức năng qua unit test, integration test và E2E test, performance test vượt ra ngoài khuôn khổ này để đánh giá các khía cạnh phi chức năng như tốc độ, độ phản hồi và độ ổn định của hệ thống dưới tải; hãy khám phá performance test và cách cải thiện ứng dụng.

## Cải thiện ứng dụng bằng performance testing

Hãy hình dung hôm nay là Black Friday, một trong những ngày mua sắm bận rộn nhất năm. Khách hàng đổ về cửa hàng trực tuyến của bạn, háo hức săn ưu đãi và chất đầy giỏ hàng bằng những món giảm giá họ chờ cả năm. Nhưng khi họ bấm qua các trang và thêm hàng vào giỏ, có chuyện bắt đầu xảy ra: trang chậm dần, một số người gặp lỗi tải trang, vài người thậm chí bị timeout hoàn toàn. Đáng lẽ là một ngày doanh số kỷ lục, giờ lại thành cuộc chạy đua hoảng loạn để khôi phục hiệu năng, khiến khách hàng bực bội và nhiều khả năng mang tiền đi nơi khác.

Kịch bản này cho thấy tầm quan trọng của performance testing. Trong khi functional test bảo đảm ứng dụng hoạt động, performance test bảo đảm nó hoạt động tốt khi chịu áp lực. Chúng xác minh hệ thống đáp ứng các chuẩn mong đợi về độ phản hồi, độ ổn định và scalability dưới các mức tải khác nhau. Performance testing cho phép phát hiện nút thắt, như thời gian phản hồi chậm, tiêu thụ tài nguyên quá mức và các sự cố hệ thống tiềm ẩn khi ứng dụng chịu tải nặng. Bắt được các vấn đề này sớm, ta có thể tối ưu tài nguyên và tinh chỉnh khả năng chống chịu cũng như độ phản hồi của ứng dụng đúng lúc quan trọng nhất, tự tin rằng hệ thống xử lý được các đợt lưu lượng tăng vọt và tải bất ngờ.

Các loại performance test chính gồm:

- **Load testing**: Mô phỏng tải người dùng từ bình thường đến cao để bảo đảm ứng dụng gánh được mức lưu lượng mong đợi
- **Stress testing**: Đẩy hệ thống đến điểm gãy để quan sát hành vi trong điều kiện khắc nghiệt
- **Scalability testing**: Đánh giá khả năng scale up hoặc down của ứng dụng khi khối lượng công việc tăng hoặc giảm
- **Endurance testing**: Chạy hệ thống trong thời gian dài dưới tải điển hình để kiểm tra memory leak hoặc vấn đề ổn định theo thời gian

Performance testing rất quan trọng với các ứng dụng dự kiến phục vụ lượng người dùng đáng kể hoặc tần suất giao dịch cao, như trang thương mại điện tử, mạng xã hội hay ứng dụng tài chính. Các team thường chạy performance test cho những ngày họ dự đoán lượng sử dụng ứng dụng tăng vọt, như Black Friday.

Performance testing tăng sự hài lòng của người dùng, giảm thiểu downtime và bảo đảm trải nghiệm mượt hơn lúc tải đỉnh bằng cách phát hiện và giải quyết vấn đề hiệu năng sớm. Hãy hiện thực load testing với JMeter.

### Hiện thực load testing với JMeter

Ta sẽ dùng **Apache JMeter** để thực hiện load testing và mô phỏng nhiều người dùng truy cập endpoint **http://localhost:8072/authentication/v1/api/auth** để lấy token. Hãy bắt đầu:

1. Tải Apache JMeter từ **https://jmeter.apache.org/download_jmeter.cgi** và giải nén vào một thư mục.
2. Khởi chạy JMeter bằng cách chạy file thực thi `jmeter` trong thư mục `bin`.
3. Tạo một test plan mới. Bấm chuột phải vào test plan, chọn **Add**, rồi chọn **Threads (Users)**, cuối cùng chọn **Thread Group**. Thread group này định nghĩa số người dùng và thời lượng test. Nhập cấu hình theo danh sách sau, như trong *Hình 12.3*:

![Hình 12.3: Cấu hình Thread Group](images/12-testing/fig-03.jpg)

*Hình 12.3: Cấu hình Thread Group*

- **Number of Threads (users)**: Đặt là `100` để mô phỏng 100 người dùng đồng thời
- **Ramp-Up period (seconds)**: Đặt là `10` giây để JMeter khởi tạo tất cả thread trong khoảng thời gian đó
- **Loop Count**: Đặt là `10`; mỗi người dùng sẽ gửi 10 request
4. Tạo một HTTP request mới. Bấm chuột phải vào **Thread Group**, chọn **Add**, rồi chọn **Sampler**, cuối cùng chọn **HTTP Request**. Nhập cấu hình theo danh sách sau, như trong *Hình 12.4*:

![Hình 12.4: Cấu hình HTTP Request](images/12-testing/fig-04.jpg)

*Hình 12.4: Cấu hình HTTP Request*

- **Protocol (http)**: Nhập `http`
- **Server Name or IP**: Nhập `localhost`
- **Port Number**: Chỉ định port `8072`
- **HTTP Request**: Đặt là **POST**
- **Path**: Nhập `/authentication/v1/api/auth`
5. Tạo một HTTP request manager mới. Bấm chuột phải vào **HTTP Request**, chọn **Add**, rồi chọn **Config Element**, cuối cùng chọn **HTTP Request Manager**. Nhập cấu hình sau, như trong *Hình 12.5*.

![Hình 12.5: Cấu hình HTTP Header Manager](images/12-testing/fig-05.jpg)

*Hình 12.5: Cấu hình HTTP Header Manager*

Sau đây là cặp giá trị của header:

- **Name**: `Content-Type`
- **Value**: `application/json`
6. Giờ hãy kiểm tra response; ta sẽ kiểm tra response code có phải là `200` không. Tạo một response assertion. Bấm chuột phải vào **HTTP Request**, chọn **Add**, rồi chọn **Assertions**, cuối cùng chọn **Response Assertion**. Nhập cấu hình sau, như trong *Hình 12.6*:

![Hình 12.6: Response Assertion](images/12-testing/fig-06.jpg)

*Hình 12.6: Response Assertion*

Dùng các giá trị **Response Assertion** sau:

- **Field to Test**: Chọn **Response Code**
- **Patterns to Test**: Nhập `200`
7. Giờ hãy thêm một listener để thu và xem kết quả. Bấm chuột phải vào **Thread Group**, chọn **Add**, rồi chọn **Listener**, cuối cùng chọn **Summary Report**. Nó cho thông tin về ứng dụng, như thời gian phản hồi, throughput và tỷ lệ thành công.
8. Xác nhận ứng dụng đấu giá trực tuyến đang chạy, rồi bấm nút **Start** trong JMeter để bắt đầu load test.

JMeter sẽ mô phỏng 100 người dùng gửi request đến authentication services để lấy token, cung cấp metric về thời gian phản hồi, throughput và tỷ lệ lỗi trong summary report và bảng kết quả.

#### Phân tích kết quả load testing

Sau khi hoàn tất load test, hãy đi sâu vào kết quả trong summary report minh họa ở *Hình 12.7*. Nó giúp ta khám phá những thông tin quan trọng. Báo cáo này cho tổng quan về các chỉ số hiệu năng, gồm thời gian phản hồi, tỷ lệ lỗi, throughput và mức dùng tài nguyên hệ thống dưới tải. Bằng cách xem xét kỹ các metric này, ta có thể chỉ ra nút thắt, đánh giá hiệu năng có đạt ngưỡng mong đợi hay không, và xác định các vùng có thể cần tối ưu để bảo đảm ổn định và phản hồi tốt khi nhu cầu người dùng cao.

![Hình 12.7: Summary report của load test](images/12-testing/fig-07.jpg)

*Hình 12.7: Summary report của load test*

Hãy phân tích từng cột trong summary report cùng kết quả của chúng:

- **# Samples**: Test đã gửi 1.000 HTTP request đến server, cỡ mẫu tốt để hiểu hiệu năng trung bình.
- **Average**: Thời gian phản hồi trung bình của HTTP request là 1.244 mili giây, cho biết thời gian điển hình để xử lý một request. Tùy kỳ vọng của hệ thống, con số này có thể bị coi là chậm nếu mục tiêu là phản hồi dưới một giây.
- **Min** (tối thiểu): Thời gian phản hồi nhanh nhất ghi nhận là 112 mili giây. Có thể đó là những lúc server chịu tải ít hơn hoặc phản hồi nhanh nhờ đường xử lý được tối ưu.
- **Max** (tối đa): Thời gian phản hồi chậm nhất là 4.571 mili giây, cho thấy thỉnh thoảng có latency tăng vọt. Nguyên nhân có thể là hạn chế tài nguyên tạm thời hoặc server chịu tải đỉnh.
- **Std. Dev.** (độ lệch chuẩn): Độ lệch chuẩn là 654,45 mili giây, cho thấy thời gian phản hồi biến động khá cao. Độ lệch cao này gợi ý thời gian phản hồi không ổn định, có thể do tải server dao động, sự cố mạng hoặc độ trễ xử lý ở backend.
- **Error %**: Không ghi nhận lỗi nào. Nghĩa là mọi request đều được xử lý thành công, một kết quả tích cực về độ tin cậy.
- **Throughput**: Throughput là 44,6 request mỗi giây. Metric này phản ánh năng lực xử lý request của server với cấu hình hiện tại. Với các kịch bản tải cao, throughput càng cao càng tốt.
- **Received KB/sec**: Tốc độ trung bình nhận dữ liệu từ server là 31,36 KB mỗi giây. Thông tin này giúp hiểu luồng dữ liệu từ phía server và có thể dùng khi cân nhắc băng thông.
- **Sent KB/sec**: Tốc độ gửi dữ liệu là 11,54 KB mỗi giây, phản ánh dữ liệu đi ra từ JMeter đến server. Metric này giúp đánh giá việc tạo tải có cần nhiều băng thông hay không.
- **Avg. Bytes**: Kích thước dữ liệu response trung bình là 720,1 byte mỗi request, cho ta hình dung về kích thước response payload.

Server xử lý request đáng tin cậy, không lỗi, cho thấy hiệu năng ổn định dưới tải trung bình. Tuy nhiên, thời gian phản hồi dao động, thỉnh thoảng chậm đến 4,5 giây. Độ lệch chuẩn cao gợi ý hiệu năng không nhất quán. Throughput ở mức vừa phải 44,6 request mỗi giây, đủ cho tải trung bình nhưng có thể cần kiểm thử thêm cho nhu cầu cao hơn. Tối ưu, caching và load balancing có thể giúp đạt thời gian phản hồi nhanh và ổn định hơn.

Performance testing như vậy giúp bảo đảm ứng dụng xử lý lưu lượng thực tế một cách đáng tin cậy, mang lại trải nghiệm người dùng mượt hơn. Giờ ta có thể chuyển trọng tâm sang các thực hành phát triển thúc đẩy chất lượng ngay từ đầu, như TDD và BDD. Các cách tiếp cận này nhấn mạnh việc viết test sớm và giúp định nghĩa chức năng qua các kịch bản test, tạo ra yêu cầu chính xác hơn và code vững chắc.

## Khám phá Test-Driven Development

TDD là cách tiếp cận trong đó test được chủ ý viết trước code, nhưng nó không chỉ là *viết test trước*: TDD là một phương pháp kỷ luật dẫn dắt toàn bộ quá trình phát triển. Trong TDD, việc phát triển theo một chu trình có cấu trúc: quy trình bắt đầu bằng việc viết test cho chức năng mong muốn. Sau đó viết code để test thành công. Khi test đã pass, code được tinh chỉnh để tổ chức tốt và rõ ràng hơn. *Hình 12.8* minh họa workflow TDD này.

![Hình 12.8: Quy trình TDD](images/12-testing/fig-08.jpg)

*Hình 12.8: Quy trình TDD*

Quy trình khi làm việc với TDD như sau:

1. *Red*: Bắt đầu bằng việc viết một test định nghĩa một mảnh chức năng nhỏ. Vì tính năng chưa tồn tại, test ban đầu sẽ fail, báo hiệu cần code để nó pass.
2. *Green*: Viết lượng code tối thiểu cần để pass test. Mục tiêu là giữ code đơn giản và tập trung đáp ứng yêu cầu của test.
3. *Refactor*: Khi test đã pass, cải thiện cấu trúc và hiệu quả của code mà không thay đổi hành vi. Refactoring rất quan trọng trong TDD vì nó tăng khả năng đọc, giữ code sạch và giảm thiểu trùng lặp.

TDD thúc đẩy một vòng phản hồi liên tục. Ta định nghĩa yêu cầu chính xác bằng cách viết test trước code, nhờ đó chất lượng code cao hơn và test coverage tốt hơn. Nó cũng khuyến khích phát triển tăng dần, bảo đảm mỗi tính năng được kiểm chứng đầy đủ trước khi đi tiếp. TDD thường được dùng trong Agile và các thực hành phát triển phần mềm hiện đại để bảo đảm phần mềm đáp ứng yêu cầu chức năng với ít lỗi hơn.

Sau khi khám phá TDD và trọng tâm thiết kế test trước của nó, giờ ta chuyển sang BDD, được xây trên các nguyên tắc của TDD nhưng nhấn mạnh hơn vào việc định nghĩa hành vi qua cộng tác và sự hiểu biết chung.

## Giới thiệu Behavior-Driven Development

BDD nhấn mạnh việc kiểm thử hành vi tổng thể của hệ thống thay vì xác minh từng hàm riêng lẻ. Thay vì chỉ tập trung vào các đơn vị code cô lập, BDD hướng đến việc bảo đảm phần mềm khớp với yêu cầu kinh doanh và đáp ứng kỳ vọng người dùng.

BDD xây trên TDD đồng thời đưa vào góc nhìn kinh doanh, khiến nó đặc biệt tương thích với *domain-driven design* (*DDD*). Cách tiếp cận này dùng phong cách tường thuật cho test, viết theo cách mọi người đều dễ hiểu: lập trình viên, tester lẫn stakeholder kinh doanh. Mục tiêu là thiết lập một ubiquitous language (ngôn ngữ chung). Vốn từ chung này phản ánh các khái niệm cốt lõi của domain, giúp test rõ ràng và phù hợp với cả thành viên kỹ thuật lẫn phi kỹ thuật.

Một cách phổ biến để cấu trúc các test tập trung vào hành vi là định dạng *given-when-then* (*GWT*). Hãy xem định dạng này:

- *Given*: Thiết lập bối cảnh ban đầu
- *When*: Mô tả hành động được thực hiện
- *Then*: Nêu kết quả mong đợi

Dùng GWT trong BDD cho phép các team viết test mô tả hành vi của từng tính năng theo cách dễ hiểu, con người đọc được. Điều này giúp bảo đảm ứng dụng đáp ứng cả yêu cầu kỹ thuật lẫn kỳ vọng kinh doanh, gắn chặt việc phát triển với nhu cầu thực tế.

Pattern GWT hoàn toàn có thể dùng trong các test như unit test. Dù GWT thường được gắn với BDD, định dạng có cấu trúc của nó khiến nó rất linh hoạt và thực dụng để tổ chức mọi loại test, từ đơn vị cô lập đến tích hợp phức tạp.

### Áp dụng pattern GWT vào test

Để minh họa pattern GWT, hãy lấy ví dụ unit test trước đó, method *findByUsername_shouldReturnUser_whenUserExists()*. Đoạn code sau là test method được refactor theo pattern GWT:

```java
@Test
void givenAnExistingUsername_whenFindByUsername_thenReturnsUser() {
  // Given
  String name = "testUser";
  UserEntity userEntity = new UserEntity();
  userEntity.setName(name);
  when(userJpaRepository.findByUsername(name)).thenReturn(
    Optional.of(userEntity));
  // When
  Optional<User> result =
    userJpaDatasource.findByUsername(name);
  // Then
  assertTrue(result.isPresent());
  assertEquals(name, result.get().getName());
}
```

Thay đổi đầu tiên là tên method; trong GWT, ta dùng cú pháp `given…_when… _then…`; ở đây, tên method đổi thành `givenAnExistingUsername_whenFindByUsername_thenReturnsUser()`. Nó phác rõ kịch bản: *Given an existing username* mô tả phần thiết lập, *when finding by username* chỉ hành động được kiểm thử, và *then returns user* cho biết kết quả mong đợi. Quy ước đặt tên này khiến method tự giải thích và dễ hiểu:

- Trong phần `Given`, bạn thiết lập các điều kiện hay bối cảnh ban đầu mà test cần. Việc này thường gồm chuẩn bị đối tượng, khởi tạo dữ liệu hoặc mock dependency để tạo trạng thái cho code chạy đúng. Ở đây, nó dựng và thiết lập đối tượng `UserEntity` và mock method `userJpaRepository.findByUsername`.
- Phần `When` thực thi hành vi hoặc hành động được kiểm thử. Bước này gọi trực tiếp method hoặc thực hiện hành động bạn muốn xác nhận, ở đây là `userJpaDatasource.findByUsername`. Nó thường là một lệnh duy nhất hoặc một chuỗi lời gọi tập trung vào chức năng đang được kiểm thử.
- Phần `Then` xác minh kết quả khớp với mong đợi. Ở đây, ta dùng assertion để kiểm tra trạng thái, giá trị hoặc hành vi là đúng. Phần này xác nhận hành động ở phần `When` đã dẫn đến kết quả mong muốn.

Pattern GWT làm test rõ ràng và có cấu trúc, dễ đọc và dễ hiểu. Bằng cách tách bạch thiết lập, thực thi và xác minh, GWT bảo đảm test bảo trì được và truyền đạt hiệu quả ý đồ đến mọi thành viên trong team, kể cả những người không chuyên sâu kỹ thuật. Cách tiếp cận này cải thiện cộng tác và cung cấp ngôn ngữ chung để mô tả hành vi hệ thống.

## Tóm tắt

Chương này đã khám phá automated testing trong phát triển phần mềm hiện đại, nhấn mạnh chất lượng trong các chu kỳ bàn giao nhịp độ cao. Bạn đã học về test pyramid và các tầng của nó, gồm unit test, integration test và E2E test, cùng vai trò của chúng trong việc bảo đảm độ tin cậy của phần mềm. Các ví dụ thực hành đã cho thấy cách hiện thực test hiệu quả bằng các công cụ như JUnit 5 và Mockito cho unit testing, tiện ích test của Spring Boot để nạp toàn bộ application context, Testcontainers cho integration test ổn định, cô lập, và MockMvc cùng RestAssured để kiểm tra hành vi API ở các layer khác nhau.

Chương cũng đề cập performance testing bằng JMeter để đánh giá độ ổn định và scalability của hệ thống, và giới thiệu TDD và BDD, hai cách thúc đẩy chất lượng code qua thiết kế test trước và yêu cầu gắn với kinh doanh bằng pattern GWT.

Các khái niệm lý thuyết và chiến lược hiện thực thực tế của chương đã tạo nền móng vững chắc để phát triển các chiến lược automated testing giúp nâng cao chất lượng phần mềm trong phát triển agile.

Trong ***Chương 13***, *Performance and Optimizations*, chúng ta sẽ khám phá những điểm phức tạp của *Java Virtual Machine* (*JVM*) và garbage collection. Ta cũng sẽ dùng công cụ để xác định nút thắt và thực hiện các phân tích hiệu năng sâu sắc. Ngoài ra, ta sẽ bàn cách áp dụng caching để cải thiện thời gian phản hồi và hiệu năng, và giới thiệu giao tiếp bất đồng bộ, non-blocking thông qua reactive programming.

## Câu hỏi

1. Lợi ích chính của automated testing trong phát triển phần mềm là gì?
2. Test pyramid là gì, và vì sao nó quan trọng?
3. Vì sao nên tránh dùng database hoặc API thật trong integration test?
4. Testcontainers cải thiện integration test ra sao so với in-memory database?
5. Test double là gì, và được dùng khi nào?
6. Load testing khác stress testing như thế nào?
