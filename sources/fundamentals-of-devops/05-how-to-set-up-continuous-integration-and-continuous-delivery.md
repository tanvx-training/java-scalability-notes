# Chương 5. Cách thiết lập Continuous Integration và Continuous Delivery

Ở Chương 4, bạn đã học một số công cụ giúp developer làm việc cùng nhau, gồm version control, build system và automated test. Nhưng chỉ có một bộ công cụ thôi là chưa đủ. Bạn còn cần biết cách ghép chúng lại thành một *software delivery lifecycle* (SDLC, vòng đời phân phối phần mềm) hiệu quả. Mỗi công ty có SDLC riêng, có cái hoạt động tốt hơn cái khác.

Ví dụ, ở LinkedIn, trước Project Inversion (bạn đã đọc về nó trong Lời nói đầu), SDLC của chúng tôi dựa trên mô hình *release train*: cứ hai tuần, một “chuyến tàu” rời ga mang theo code mới đi tới production. Khi đó, các team làm việc trên các *feature branch* biệt lập, và muốn lên tàu, bạn phải đưa code của mình vào một *release branch*. Vài tuần trước ngày release theo lịch, chúng tôi làm *integration*, merge các feature branch vào release branch, rồi tới *deployment*, rollout release branch lên production.

Quá trình integration thường xuyên gặp vấn đề. Khi hàng chục feature branch đâm sầm vào nhau, developer mới phát hiện rằng mình đã code nhiều tháng trời trên những giả định sai. API bạn đang dùng ở cả chục chỗ đã bị xóa; module bạn đã cập nhật đã bị refactor theo cách không tương thích; tính năng mới bạn thêm không còn trông ổn nữa vì thiết kế đã thay đổi. Giải quyết các xung đột này có thể mất hàng tuần.

Quá trình deployment cũng có vấn đề. Với mỗi release, chúng tôi soạn một *deployment plan*, là một trang wiki liệt kê tất cả service cần deploy, thứ tự deploy và cấu hình chúng cần. Team release sẽ đi theo trang wiki và deploy hàng chục service cùng các thay đổi cấu hình, bằng tay hoặc bằng những script mong manh. Kết quả là deployment kéo dài tới tận đêm khuya và thường gây ra bug và sự cố.

Ngày nay, sau Project Inversion, bất kỳ team nào ở LinkedIn đều có thể deploy bất cứ lúc nào, thậm chí hàng nghìn lần mỗi ngày. Hai trong số các thực hành then chốt giúp điều này khả thi ở LinkedIn, cũng như ở các công ty khác bạn đã đọc trong “Tác động của software delivery đẳng cấp thế giới”, là:

- Continuous integration (CI)
- Continuous delivery (CD)

Hai thực hành này là trọng tâm của chương. Các mục sau đi sâu vào từng thực hành, và trên đường đi, bạn sẽ làm các ví dụ dùng GitHub Actions cho CI và CD, gồm chạy test Node.js và OpenTofu sau mỗi commit, dùng OpenID Connect để tự động xác thực với AWS, và chạy `tofu plan` cùng `tofu apply` trên các PR để tự động deploy thay đổi. Hãy bắt đầu bằng việc đi sâu vào CI.

## Continuous Integration

Hãy tưởng tượng bạn chịu trách nhiệm xây Trạm Vũ trụ Quốc tế (ISS), gồm hàng chục thành phần, như Hình 5-1.

![Hình 5-1. Trạm Vũ trụ Quốc tế (ảnh từ Wikipedia)](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-01.png)

*Hình 5-1. Trạm Vũ trụ Quốc tế (ảnh từ [Wikipedia](https://oreil.ly/v5os-))*

Mỗi thành phần sẽ được giao cho một team từ một quốc gia khác nhau, và bạn là người quyết định tổ chức các team này ra sao. Bạn có hai lựa chọn:

- **Lựa chọn 1**: Thiết kế trước toàn bộ các thành phần, rồi để mỗi team đi làm thành phần của mình trong sự cô lập hoàn toàn cho tới khi xong. Khi tất cả các team xong việc, phóng mọi thành phần lên vũ trụ và thử ghép chúng lại cùng một lúc.
- **Lựa chọn 2**: Đưa ra thiết kế ban đầu cho tất cả thành phần, rồi để mỗi team bắt đầu làm. Trong quá trình làm, các team thường xuyên test từng thành phần với mọi thành phần khác, và cập nhật thiết kế nếu có vấn đề. Khi thành phần nào hoàn thành, bạn phóng từng cái lên vũ trụ và lắp ráp dần.

Bạn nghĩ lựa chọn 1 sẽ diễn ra thế nào? Gần như chắc chắn, việc cố lắp ráp toàn bộ ISS vào phút chót sẽ phơi bày vô số vấn đề. Team A tưởng team B lo phần đi dây, còn team B tưởng team A sẽ làm; tất cả các team dùng hệ mét, trừ một team; không ai nhớ lắp nhà vệ sinh. Khi mọi thứ đã xây xong và đang trôi ngoài vũ trụ, quay lại sửa sẽ rất khó.

Lựa chọn 1 nghe có vẻ lố bịch, nhưng đó chính xác là cách nhiều công ty xây phần mềm. Như bạn đã thấy với ví dụ LinkedIn ở phần mở đầu chương, developer ở một số công ty làm việc trên các feature branch biệt lập hàng tuần hoặc hàng tháng liền, rồi khi tới đợt release, họ cố merge tất cả feature branch lại với nhau. Quá trình này, gọi là *late integration* (tích hợp muộn), thường dẫn tới một đợt integration đau đớn, nơi bạn mất hàng tuần vật lộn với merge conflict.

ISS được xây theo một quy trình gần với lựa chọn 2 hơn,[1] và trong phần lớn trường hợp, bạn cũng nên chọn cách này. Trong thế giới phần mềm, lựa chọn 2 được gọi là *continuous integration* (CI), với ý tưởng là bảo đảm mọi developer trong team merge công việc của họ với nhau đều đặn, thường là hằng ngày hoặc nhiều lần mỗi ngày. Lợi ích then chốt của CI là nó phơi bày các vấn đề trong công việc của bạn sớm hơn, trước khi bạn đi quá xa theo hướng sai, và cho phép bạn cải tiến từng bước.

> **Điểm cốt lõi 1**
>
> Bảo đảm mọi developer đều merge toàn bộ công việc của họ với nhau một cách đều đặn, thường là hằng ngày hoặc nhiều lần mỗi ngày.

Cách phổ biến nhất để thực hiện CI là dùng mô hình *trunk-based development*, trong đó developer làm mọi việc trên cùng một branch, thường là `main`, `master` hoặc `trunk` (tùy VCS của bạn). Trong sách này tôi sẽ gọi branch đó là `main`. Với trunk-based development, bạn không còn các feature branch sống lâu. Thay vào đó, bạn tạo các branch ngắn hạn, thường chỉ tồn tại từ vài giờ tới vài ngày, và mở PR để đều đặn đưa branch của mình merge trở lại `main`.

Thoạt nhìn, việc để tất cả developer làm trên một branch duy nhất dường như không thể scale được, nhưng thực tế đó có thể là cách duy nhất để scale. LinkedIn đã bỏ feature branch và chuyển sang trunk-based development như một phần của Project Inversion, điều thiết yếu để đưa công ty từ khoảng 100 developer lên hơn 1.000. [Meta dùng trunk-based development](https://oreil.ly/MPt50) cho hàng nghìn developer. Google dùng trunk-based development cho hàng chục nghìn developer, và đã chứng minh nó có thể scale tới [hơn 2 tỷ dòng code, 86 TB dữ liệu nguồn và khoảng 40.000 commit mỗi ngày](https://oreil.ly/0Rmsf).

Nếu chưa từng dùng trunk-based development, bạn có thể khó hình dung nó vận hành thế nào. Những câu hỏi giống nhau cứ lặp đi lặp lại:

- Chẳng phải bạn sẽ gặp merge conflict liên tục sao?
- Chẳng phải build sẽ luôn bị hỏng sao?
- Làm sao thực hiện các thay đổi lớn (ví dụ những thay đổi mất hàng tháng)?

Trong mục này, tôi sẽ trả lời từng câu hỏi, giới thiệu các công cụ và kỹ thuật mà các công ty dùng để xử lý chúng. Sau đó bạn sẽ làm các ví dụ để tự thử một số công cụ và kỹ thuật CI này.

### Xử lý merge conflict

Câu hỏi đầu tiên mà người mới làm quen với trunk-based development thường đặt ra là: chẳng phải bạn sẽ phải xử lý merge conflict liên tục sao? Dẫu sao thì với feature branch, mỗi lần merge bạn có hàng tuần conflict phải giải quyết, nhưng ít ra chỉ phải làm vậy vài tháng một lần. Với trunk-based development, chẳng phải bạn sẽ phải vật lộn với merge conflict nhiều lần mỗi ngày?

Hóa ra, lý do feature branch dẫn tới những merge conflict đau đớn chính là vì các feature branch đó sống lâu. Nếu branch của bạn ngắn hạn, khả năng bị merge conflict thấp hơn nhiều. Ví dụ, hãy hình dung bạn có một repo 10.000 file, và hai developer làm các thay đổi trên hai branch khác nhau. Sau một ngày, mỗi developer có lẽ đã đổi 10 file, nên nếu họ merge hai branch lại, khả năng một vài trong 20 file đó trùng nhau, trong số 10.000 file, là khá thấp. Nhưng nếu các developer đó làm trên hai branch suốt ba tháng, và mỗi người đổi 500 file trong thời gian đó, khả năng một số trong 1.000 file đó trùng nhau và conflict sẽ cao hơn nhiều.

Hơn nữa, ngay cả khi merge conflict xảy ra, sẽ dễ xử lý hơn nếu bạn merge đều đặn. Nếu merge hai branch mới một ngày tuổi, các conflict sẽ tương đối nhỏ, vì bạn không thể đổi quá nhiều code chỉ trong một ngày, và tương đối dễ hiểu, vì code vẫn còn mới trong đầu bạn. Ngược lại, nếu bạn merge code đã vài tháng tuổi, các conflict sẽ lớn hơn, vì trong khoảng thời gian đó bạn có thể đổi rất nhiều, và khó hiểu hơn, vì chúng có thể liên quan tới những thay đổi bạn làm từ nhiều tháng trước.

Điều quan trọng nhất cần hiểu là: khi nhiều developer cùng làm trên một codebase tại một thời điểm, merge conflict là không thể tránh khỏi, nên câu hỏi không phải là làm sao tránh merge conflict, mà là làm sao để việc xử lý chúng bớt đau đớn nhất có thể. Và đó là một trong nhiều chỗ trong software delivery mà câu trích của Martin Fowler sau đây áp dụng được:

> *Nếu việc gì làm bạn đau, hãy làm nó thường xuyên hơn.*
>
> —Martin Fowler, [“Frequency Reduces Difficulty”](https://oreil.ly/O8Fqa)

Merge conflict làm bạn đau. Cách để bớt đau là merge thường xuyên hơn.

### Ngăn breakage bằng self-testing build

Câu hỏi thứ hai mà người mới làm quen với trunk-based development thường đặt ra là: chẳng phải bạn sẽ phải xử lý breakage liên tục sao? Dẫu sao thì với feature branch, mỗi lần merge, việc sửa mọi vấn đề phát sinh và ổn định release branch có thể mất hàng tuần, nhưng ít ra chỉ phải làm vậy vài tháng một lần. Với trunk-based development, chẳng phải bạn sẽ phải vật lộn với breakage nhiều lần mỗi ngày?

Đây chính là lúc các thực hành automated testing bạn học ở Chương 4 ra tay cứu giúp. Các công ty thực hành CI và trunk-based development cấu hình một *self-testing build* chạy automated test sau mỗi commit. Mỗi khi developer mở PR để merge một branch vào `main`, bạn tự động chạy test trên branch của họ và hiển thị kết quả ngay trong giao diện pull request (bạn sẽ thấy ví dụ cách thiết lập ở phần sau của chương). Nhờ vậy, code không qua được bộ test của bạn ngay từ đầu đã không được merge vào `main`. Và nếu bằng cách nào đó có code lọt qua làm hỏng `main`, giải pháp điển hình là tự động revert commit đó ngay khi phát hiện. Bạn nhanh chóng đưa `main` trở lại trạng thái hoạt động, còn developer đã merge code hỏng có thể làm lại commit sau, khi đã sửa xong nguyên nhân gây hỏng.

Cách phổ biến nhất để thiết lập self-testing build là chạy một *CI server*, phần mềm tích hợp với hệ thống version control của bạn để chạy nhiều loại tự động hóa, chẳng hạn automated test, để phản ứng với commit mới, branch mới, v.v. Ngày nay bạn có rất nhiều lựa chọn CI server ([danh sách đầy đủ](https://oreil.ly/LXs-E)): một số được thiết kế để bạn chạy trên server của mình, như Jenkins và TeamCity; một số được thiết kế để chạy trong cluster Kubernetes của bạn, như Jenkins X và Tekton; và một số là managed service, như CircleCI, GitLab và GitHub Actions (lưu ý một số managed service này cũng có bản bạn tự host được, như GitHub Enterprise Server). Jenkins, một trong những giải pháp CI lâu đời nhất (ra mắt dưới tên Hudson năm 2005), từng là lựa chọn phổ biến nhất, nhưng ngày nay phần lớn các team chọn GitLab hoặc GitHub Actions.

CI server là một phần không thể tách rời của continuous integration tới mức với nhiều developer, hai thuật ngữ này gần như đồng nghĩa. Đó là vì một CI server cùng một bộ automated test tốt thay đổi hoàn toàn cách bạn phân phối phần mềm:

> *Không có continuous integration, phần mềm của bạn bị coi là hỏng cho tới khi ai đó chứng minh nó chạy được, thường là trong giai đoạn testing hoặc integration. Có continuous integration, phần mềm của bạn được chứng minh là chạy được (giả sử có bộ automated test đủ toàn diện) sau mỗi thay đổi mới—và bạn biết ngay khoảnh khắc nó hỏng và có thể sửa lập tức.*
>
> —Jez Humble và David Farley, *Continuous Delivery: Reliable Software Releases through Build, Test, and Deployment Automation* (Addison-Wesley Professional)

Chuyển từ mặc định là hỏng sang mặc định là chạy được là một sự chuyển đổi sâu sắc. Thay vì một quá trình merge kéo dài nhiều ngày để chuẩn bị code cho release, code của bạn *luôn luôn* ở trạng thái có thể release—nghĩa là bạn có thể deploy bất cứ khi nào muốn. Ở chừng mực nào đó, vai trò của CI server là làm người gác cổng, bảo vệ code của bạn khỏi mọi thay đổi có thể phá hỏng khả năng deploy bất cứ lúc nào.

> **Điểm cốt lõi 2**
>
> Dùng self-testing build sau mỗi commit để bảo đảm code của bạn luôn ở trạng thái chạy được và deploy được.

Trong “Tác động của software delivery đẳng cấp thế giới”, bạn đã thấy các công ty có quy trình software delivery đẳng cấp thế giới có thể deploy hàng nghìn lần mỗi ngày. Continuous integration—gồm một CI server và bộ automated test kỹ lưỡng—là một trong những thành phần then chốt giúp điều này khả thi; bạn sẽ thấy một số thành phần khác xuyên suốt chương này.

### Thực hiện các thay đổi lớn

Câu hỏi thứ ba mà người mới làm quen với trunk-based development thường đặt ra là: làm sao xử lý những thay đổi mất nhiều thời gian để hiện thực? CI nghe rất tuyệt cho thay đổi nhỏ, nhưng nếu bạn đang làm việc gì đó mất hàng tuần hoặc hàng tháng (ví dụ tính năng mới lớn hay refactor), làm sao merge phần việc chưa hoàn chỉnh hằng ngày mà không làm hỏng build hay phát hành tính năng dở dang tới người dùng?

Bạn có thể chọn trong hai cách tiếp cận để giải quyết: branch by abstraction và feature toggle. Hãy khám phá cả hai.

> **Điểm cốt lõi 3**
>
> Dùng branch by abstraction và feature toggle để thực hiện các thay đổi quy mô lớn mà vẫn merge công việc đều đặn.

#### Branch by abstraction

*Branch by abstraction* là kỹ thuật cho phép bạn thực hiện các thay đổi quy mô lớn trong code theo từng bước, qua nhiều commit, với rủi ro tối thiểu làm hỏng build hay phát hành phần việc dở dang tới người dùng. Ví dụ, giả sử codebase của bạn có hàng trăm module dùng Library X, như Hình 5-2.

![Hình 5-2. Library X được dùng ở nhiều module trong codebase của bạn](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-02.png)

*Hình 5-2. Library X được dùng ở nhiều module trong codebase của bạn*

Bạn muốn thay Library X bằng Library Y, nhưng việc này đòi hỏi cập nhật hàng trăm module, có thể mất hàng tháng. Nếu làm trên một feature branch, tới lúc merge lại, rất có thể bạn sẽ bị merge conflict ở nhiều module đã cập nhật, và có thể trong thời gian đó đã xuất hiện thêm những chỗ dùng mới, khiến bạn còn nhiều việc hơn nữa.

Thay vì feature branch, ý tưởng của branch by abstraction là tiếp tục làm trên `main`, nhưng đưa một *abstraction* mới vào codebase. Loại abstraction bạn dùng tùy ngôn ngữ lập trình: có thể là interface, protocol, class, v.v. Điểm quan trọng là (a) ban đầu abstraction bên trong dùng Library X, nên hành vi không thay đổi, và (b) nó tạo một lớp gián tiếp giữa các module của bạn và Library X, như Hình 5-3.

![Hình 5-3. Đưa một abstraction vào giữa các module của bạn và Library X](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-03.png)

*Hình 5-3. Đưa một abstraction vào giữa các module của bạn và Library X*

Bạn có thể cập nhật các module để dùng abstraction từng bước, qua nhiều commit vào `main`. Không cần vội và không sợ hỏng, vì bên dưới abstraction vẫn đang dùng Library X. Cuối cùng, mọi module đều dùng abstraction; bạn thậm chí có thể thêm một test sẽ fail nếu ai đó cố dùng Library X trực tiếp.

Đến đây, bạn có thể bắt đầu cập nhật abstraction để dùng Library Y thay cho Library X ở một số use case, như Hình 5-4.

![Hình 5-4. Bắt đầu cập nhật dần các module để dùng Library Y](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-04.png)

*Hình 5-4. Bắt đầu cập nhật dần các module để dùng Library Y*

Bạn có thể rollout thay đổi này từng bước, qua nhiều commit vào `main`, tích hợp công việc đều đặn để giảm thiểu merge conflict. Bạn cũng có thể cập nhật code của abstraction để bảo đảm mọi chỗ dùng mới của abstraction mặc định nhận Library Y ở bên trong. Cuối cùng, khi đã cập nhật xong mọi chỗ dùng ở các module, bạn có thể loại bỏ hẳn Library X, như Hình 5-5.

![Hình 5-5. Sau khi đã cập nhật mọi chỗ dùng ở các module, bạn có thể loại bỏ Library X](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-05.png)

*Hình 5-5. Sau khi đã cập nhật mọi chỗ dùng ở các module, bạn có thể loại bỏ Library X*

Branch by abstraction là kỹ thuật rất hay để refactor quy mô lớn. Nhưng nếu bạn cần đưa vào chức năng hoàn toàn mới thì sao? Nếu chức năng đó mất hàng tuần hoặc hàng tháng để hiện thực, làm sao merge đều đặn vào `main` mà không vô tình phát hành tính năng dở dang tới người dùng? Lúc này bạn chuyển sang cách tiếp cận thứ hai, feature toggle.

#### Feature toggle

Ý tưởng của *feature toggle* (còn gọi là *feature flag*) là bọc chức năng mới trong các câu điều kiện cho phép bạn bật/tắt (toggle) các tính năng đó một cách động. Ví dụ, giả sử bạn muốn lấy ứng dụng Node.js mẫu đã dùng xuyên suốt sách này và cập nhật để nó trả về một trang chủ đàng hoàng, thú vị hơn dòng chữ “Hello, World!”. Tuy nhiên, bạn sẽ mất vài tháng để hiện thực trang chủ mới này. Vì vậy, bạn thêm một câu điều kiện vào code như Ví dụ 5-1.

**Ví dụ 5-1. Dùng feature toggle (**[***ch5/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/sample-app-feature-toggle/app.js)**)**

```javascript
app.get('/', (req, res) => {
  if (lookupFeatureToggle(req, "HOME_PAGE_FLAVOR") === "v2") {  ❶
    res.send(newFancyHomepage());  ❷
  } else {
    res.send('Hello, World!');  ❸
  }
});
```

Đoạn code này làm như sau:

❶ Dùng hàm `lookupFeatureToggle` để tra giá trị của feature toggle `HOME_PAGE_FLAVOR`.

❷ Nếu giá trị feature toggle là `v2`, trả về trang chủ mới.

❸ Nếu giá trị feature toggle là bất cứ gì khác, trả về trang chủ cũ.

Vậy hàm `lookupFeatureToggle` làm gì? Thông thường, hàm này kiểm tra xem feature toggle có được bật không bằng cách truy vấn một *feature toggle service* chuyên dụng, service này lưu giá trị các feature toggle (ví dụ `HOME_PAGE_FLAVOR` được đặt là `v2`) và cung cấp web UI hoặc API cho phép bạn đổi giá trị nhanh chóng mà không cần deploy code mới. Bạn có thể tự xây feature toggle service, deploy một feature toggle service mã nguồn mở như GrowthBook hay Flagsmith, hoặc dùng managed feature toggle service như Split hay LaunchDarkly ([danh sách đầy đủ](https://oreil.ly/pSJh6)).

Có thể không hiển nhiên, nhưng câu lệnh `if` khiêm tốn, kết hợp với việc kiểm tra feature toggle, mở khóa một siêu năng lực: giờ bạn có thể commit và merge code đều đặn, ngay cả trước khi nó hoàn thành. Đó là nhờ tính chất then chốt sau của feature toggle:

> *Giá trị mặc định của mọi feature toggle là tắt.*

Nếu bạn bọc tính năng mới trong câu kiểm tra feature toggle, thì miễn là code hợp lệ về cú pháp (bạn có thể kiểm chứng bằng automated test đơn giản), bạn có thể merge tính năng mới vào `main` rất lâu trước khi nó hoàn thành, vì mặc định tính năng mới đang tắt, nên không ảnh hưởng gì tới developer khác hay người dùng. Đây là điều cho phép bạn phát triển tính năng mới lớn mà vẫn thực hành CI. Đáng ngạc nhiên hơn nữa, đây mới chỉ là một trong các siêu năng lực mà feature toggle mang lại; bạn sẽ thấy các cái khác ở phần sau của chương.

Giờ bạn đã hiểu những điều cơ bản về CI, hãy thực hành một chút thiết lập công nghệ giúp nó khả thi—cụ thể là self-testing build.

### Ví dụ: Chạy automated test cho ứng dụng trong GitHub Actions

> **Mã ví dụ**
>
> Nhắc lại, bạn có thể tìm mọi ví dụ code trong [repo GitHub](https://github.com/brikis98/devops-book) của sách.

Ở Chương 4, bạn đã thêm automated test vào ứng dụng Node.js mẫu. Trong mục này, bạn sẽ thiết lập một CI server để tự động chạy các test này sau mỗi commit và hiển thị kết quả trong PR. Vì bạn đã push code lên GitHub ở Chương 4, hãy dùng GitHub Actions làm CI server để khỏi phải đưa thêm công cụ mới.

Vào thư mục bạn đang làm việc với các ví dụ code của sách và bảo đảm bạn đang ở branch `main`, với code mới nhất:

```bash
$ cd fundamentals-of-devops
$ git switch main
$ git pull origin main
```

Tiếp theo, tạo thư mục *ch5* mới cho code ví dụ của chương này, và copy vào *ch5* thư mục *sample-app* từ Chương 4, nơi bạn có ứng dụng Node.js kèm automated test:

```bash
$ mkdir -p ch5
$ cp -r ch4/sample-app ch5/sample-app
```

Tạo thư mục mới tên *.github/workflows* ở thư mục gốc của repo:

```bash
$ mkdir -p .github/workflows
```

Trong thư mục đó, tạo *app-tests.yml* với nội dung như Ví dụ 5-2.

**Ví dụ 5-2. Workflow chạy automated test cho ứng dụng mẫu (**[***.github/workflows/app-tests.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/github-actions/app-tests.yml)**)**

```yaml
name: Sample App Tests

on: push  ❶

jobs:  ❷
  sample_app_tests:  ❸
    name: "Run Tests Using Jest"
    runs-on: ubuntu-latest  ❹
    steps:
      - uses: actions/checkout@v2  ❺
      - name: Install dependencies  ❻
        working-directory: ch5/sample-app
        run: npm install

      - name: Run tests  ❼
        working-directory: ch5/sample-app
        run: npm test
```

Với GitHub Actions, bạn dùng YAML để định nghĩa *workflow*, là các quy trình tự động cấu hình được, chạy một hoặc nhiều job để phản ứng với các *trigger* nhất định. Workflow trên làm như sau:

❶ Khối `on` là nơi bạn định nghĩa các trigger khiến workflow này chạy. Code này cấu hình để workflow chạy mỗi khi bạn `git push` vào repo này.

❷ Khối `jobs` định nghĩa một hoặc nhiều job—các tự động hóa—chạy trong workflow này. Mặc định, các job chạy tuần tự, nhưng bạn cũng có thể cấu hình các job chạy đồng thời, cũng như tạo phụ thuộc và truyền dữ liệu giữa các job.

❸ Workflow này chỉ định nghĩa một job, chạy test cho ứng dụng mẫu.

❹ Mỗi job chạy trên một loại *runner* nhất định, là cách bạn cấu hình phần cứng (CPU, bộ nhớ) và phần mềm (hệ điều hành và dependency) dùng cho build. Code này dùng [runner](https://oreil.ly/bt0dw) [`ubuntu-latest`](https://oreil.ly/bt0dw), cho bạn một server do GitHub host với cấu hình phần cứng mặc định (2 CPU và 7 GB RAM, tính đến năm 2025) và cấu hình phần mềm đã cài sẵn Ubuntu cùng các công cụ phát triển phần mềm thông dụng (gồm Node.js).

❺ Mỗi job gồm một chuỗi step thực thi tuần tự. Step đầu tiên trong job này chạy một workflow khác qua keyword `uses`. Đây là một trong những tính năng hay nhất của GitHub Actions: bạn có thể chia sẻ và tái sử dụng workflow, gồm cả workflow công khai, mã nguồn mở (bạn có thể tìm trong [GitHub Actions Marketplace](https://oreil.ly/BQRSW)) và workflow riêng, nội bộ trong tổ chức của bạn. Code này dùng workflow công khai `actions/checkout` để check out code của repo.

❻ Step thứ hai trong job này dùng keyword `run`, cho phép chạy một lệnh shell bất kỳ, để thực thi `npm install` trong thư mục *ch5/sample-app* nhằm cài các dependency của ứng dụng.

❼ Step thứ ba trong job này dùng keyword `run` để thực thi `npm test`, chạy automated test của ứng dụng.

Nếu mọi step thành công, job được đánh dấu là thành công (xanh). Nếu bất kỳ step nào fail (ví dụ `npm test` thoát với exit code khác 0 vì một test fail) thì job được đánh dấu là thất bại (đỏ).

Để thử, trước tiên commit và push ứng dụng mẫu cùng code workflow vào repo:

```bash
$ git add ch5/sample-app .github/workflows/app-tests.yml
$ git commit -m "Add sample-app and workflow"
$ git push origin main
```

Tiếp theo, tạo branch mới tên `test-workflow`:

```bash
$ git switch -c test-workflow
```

Sửa ứng dụng mẫu để cố ý trả về một đoạn text khác `Hello, World!`, như Ví dụ 5-3.

**Ví dụ 5-3. Cập nhật text phản hồi của ứng dụng (**[***ch5/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/sample-app/app.js)**)**

```javascript
res.send('Fundamentals of DevOps!');
```

Commit và push các thay đổi này vào branch `test-workflow`:

```bash
$ git add ch5/sample-app/app.js
$ git commit -m "Change response text"
$ git push origin test-workflow
```

Sau khi chạy `git push`, log output sẽ hiển thị URL GitHub để mở PR. Mở URL đó trên trình duyệt, điền tiêu đề và mô tả, rồi click “Create pull request”. Bạn sẽ thấy trang trông giống Hình 5-6.

![Hình 5-6. Automated test đang chạy trong một pull request](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-06.png)

*Hình 5-6. Automated test đang chạy trong một pull request*

Ở cuối PR, bạn sẽ thấy workflow “Sample App Tests” đã chạy, và, ôi thôi, có vẻ có lỗi. Click link Details bên phải workflow để xem chuyện gì đã sai. Bạn sẽ thấy trang trông giống Hình 5-7.

![Hình 5-7. Xem nguyên nhân test thất bại](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-07.png)

*Hình 5-7. Xem nguyên nhân test thất bại*

À! Automated test vẫn đang mong text phản hồi là `Hello, World!` Để sửa, cập nhật *app.test.js* để mong `Fundamentals of DevOps!` làm phản hồi, như Ví dụ 5-4.

**Ví dụ 5-4. Cập nhật test để mong phản hồi mới (**[***ch5/sample-app/app.test.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/sample-app/app.test.js)**)**

```javascript
expect(response.text).toBe('Fundamentals of DevOps!');
```

Commit và push các thay đổi này vào branch `test-workflow`:

```bash
$ git add ch5/sample-app/app.test.js
$ git commit -m "Update response text in test"
$ git push origin test-workflow
```

Việc này cập nhật PR đang mở và tự động chạy lại các test. Sau vài giây, nếu quay lại trình duyệt và xem PR, bạn sẽ thấy test đã pass, như Hình 5-8.

![Hình 5-8. Giờ automated test sẽ pass](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-08.png)

*Hình 5-8. Giờ automated test sẽ pass*

Chúc mừng, giờ bạn đã có một self-testing build tự động chạy test của ứng dụng sau mỗi commit và hiển thị kết quả trong mọi PR.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Để giúp bắt bug, cập nhật workflow GitHub Actions để chạy một JavaScript linter, chẳng hạn ESLint.
> - Để giữ code được format nhất quán, cập nhật workflow để chạy một code formatter, chẳng hạn Prettier.

Merge PR có automated test cho code ứng dụng, rồi chuyển sang thêm automated test cho code hạ tầng.

### Machine user credential và credential được provision tự động

Giờ bạn đã thấy cách cấu hình CI server để chạy automated test của ứng dụng mẫu, có lẽ bạn muốn cập nhật CI server để chạy cả automated test hạ tầng mà bạn đã thêm cho code OpenTofu ở Chương 4. Vì các test này deploy resource thật vào tài khoản AWS thật, bạn sẽ cần cho CI server một cách xác thực với AWS.

Đây là vấn đề hơi hóc búa. Khi con người cần xác thực với một máy, bạn có thể dựa vào việc người đó ghi nhớ một loại secret nào đó, chẳng hạn password. Nhưng làm gì khi một máy, như CI server, cần xác thực với một máy khác? Làm sao máy đó “ghi nhớ” secret mà không để lộ secret đó cho mọi người?

Điều đầu tiên cần biết là bạn *không bao giờ* nên dùng credential của người dùng thật để giải quyết vấn đề này. *Đừng* dùng credential AWS user của chính bạn, hay GitHub personal access token của bạn, hay bất kỳ loại credential nào của con người trong CI server hay các loại tự động hóa khác. Lý do:

- **Người rời công ty**: Thông thường, khi ai đó rời công ty, bạn thu hồi mọi quyền truy cập của họ. Nếu bạn đang dùng credential của họ cho tự động hóa, tự động hóa đó sẽ hỏng.
- **Quyền hạn**: Quyền mà một người cần thường khác với quyền mà một máy cần.
- **Audit log**: Phần lớn hệ thống duy trì *audit log* ghi lại ai đã thực hiện hành động nào, hữu ích cho việc debug và điều tra sự cố bảo mật. Tuy nhiên, nếu một tài khoản người dùng được cả con người lẫn tự động hóa dùng chung, việc tìm ra ai đã làm gì trong audit log sẽ rất khó.
- **Quản lý**: Bạn thường muốn nhiều developer ở công ty có thể quản lý các tự động hóa bạn thiết lập. Nếu dùng tài khoản của một developer cho các tự động hóa đó, các developer khác sẽ không truy cập được tài khoản đó để cập nhật credential hay quyền hạn.

Vậy nếu không thể dùng credential của người dùng thật, bạn làm gì? Bạn có hai lựa chọn chính: machine user credential và credential được provision tự động.

> **Điểm cốt lõi 4**
>
> Dùng machine user credential hoặc credential được provision tự động để xác thực từ CI server hay các tự động hóa khác.

#### Machine user credential

Một cách cho phép công cụ tự động xác thực là tạo một *machine user* chuyên dụng, là tài khoản người dùng *chỉ* dùng cho tự động hóa (không con người nào dùng). Bạn tạo user, sinh credential cho nó (ví dụ access key), rồi copy credential đó vào công cụ bạn đang dùng (ví dụ vào GitHub).

Machine user có một số ưu điểm: chúng không bao giờ rời công ty; bạn có thể gán đúng những quyền chúng cần; không con người nào đăng nhập bằng machine user, nên chúng chỉ xuất hiện trong audit log khi được dùng trong tự động hóa của bạn; và bạn có thể chia sẻ quyền truy cập một tài khoản machine user cho cả team bằng công cụ quản lý secret (chủ đề bạn sẽ tìm hiểu thêm ở Chương 8).

Tuy nhiên, machine user cũng có hai nhược điểm lớn. Thứ nhất, bạn phải copy credential của chúng thủ công, vừa tẻ nhạt vừa dễ sai. Thứ hai, credential bạn copy thường là *long-lived credential*, nên nếu chúng bị lộ, sẽ có một khoảng thời gian dài để kẻ xấu khai thác.

Với một số công cụ, machine user là điều tốt nhất bạn làm được, nhưng một số hệ thống hỗ trợ lựa chọn tốt hơn: credential được provision tự động.

#### Credential được provision tự động

Cách thứ hai để công cụ tự động xác thực là dùng *credential được provision tự động*, hệ thống có thể tự sinh ra mà bạn không cần tạo machine user hay copy/paste credential thủ công. Điều này đòi hỏi hệ thống bạn xác thực từ đó (ví dụ CI server) và hệ thống bạn xác thực tới (ví dụ AWS) có tích hợp với nhau, hỗ trợ credential được provision tự động.

Bạn đã thấy một dạng credential được provision tự động ở phần trước của sách: IAM role. Một số resource bạn deploy trên AWS, như cluster EKS ở Chương 3, đã dùng IAM role để xác thực và gọi API trong tài khoản AWS của bạn (ví dụ để deploy EC2 instance làm EKS worker node). Bạn không phải quản lý credential thủ công để việc này chạy được. Thay vào đó, AWS tự động provision credential mà cluster EKS dùng được.

Với IAM role, cả nơi bạn xác thực từ đó và nơi bạn xác thực tới đều là AWS, nhưng một số hệ thống hỗ trợ credential được provision tự động giữa các công ty và service khác nhau. Một trong những cách phổ biến nhất là *OpenID Connect* (OIDC), một giao thức mở cho authentication. Không phải service nào cũng hỗ trợ OIDC, nhưng khi được hỗ trợ, nó thường là lựa chọn an toàn hơn machine user credential, vì OIDC không chỉ cho bạn credential được provision tự động (nên không phải copy/paste thủ công), mà còn cả *short-lived credential* hết hạn sau một khoảng thời gian cấu hình được (ví dụ một giờ).

Thật tiện cho chúng ta, AWS hỗ trợ xác thực OIDC với GitHub. Để thiết lập, bạn cấu hình tài khoản AWS tin cậy một *identity provider* (IdP), như GitHub, mà AWS có thể kiểm chứng danh tính bằng mật mã. Sau đó bạn cấp cho provider đó quyền assume các IAM role cụ thể, kèm một số điều kiện, chẳng hạn giới hạn repo và branch nào được assume IAM role đó (tìm hiểu thêm về [GitHub OIDC tại đây](https://oreil.ly/7bICa)). Vì OIDC là lựa chọn an toàn hơn machine user credential, hãy thử nó.

### Ví dụ: Cấu hình OIDC với AWS và GitHub Actions

Hãy thiết lập một OIDC provider và các IAM role để automated test bạn viết cho module OpenTofu `lambda-sample` ở Chương 4 có thể xác thực với AWS từ GitHub Actions. Bước đầu tiên là cấu hình GitHub làm OIDC provider, bạn có thể làm bằng một module OpenTofu tên `github-aws-oidc` nằm trong repo code mẫu của sách, ở thư mục *ch5/tofu/modules/github-aws-oidc*.

Trong repo *fundamentals-of-devops* của bạn, chuyển lại branch `main`, kéo các thay đổi mới nhất (PR bạn vừa merge), và tạo branch mới tên `opentofu-tests`:

```bash
$ cd fundamentals-of-devops
$ git switch main
$ git pull origin main
$ git switch -c opentofu-tests
```

Tiếp theo, tạo thư mục mới cho một root module tên *ci-cd-permissions*:

```bash
$ mkdir -p ch5/tofu/live/ci-cd-permissions
$ cd ch5/tofu/live/ci-cd-permissions
```

Trong thư mục đó, tạo *main.tf* với nội dung như Ví dụ 5-5.

**Ví dụ 5-5. OIDC provider (**[***ch5/tofu/live/ci-cd-permissions/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/ci-cd-permissions/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "oidc_provider" {
  source  = "brikis98/devops/book//modules/github-aws-oidc"
  version = "1.0.0"

  provider_url = "https://token.actions.githubusercontent.com"  ❶
}
```

Code này chỉ đặt một tham số:

❶ `provider_url`: URL của IdP, được code trên đặt là URL mà GitHub dùng cho OIDC.

Ngoài OIDC provider, bạn còn cần tạo một IAM role có thể assume từ GitHub Actions (bằng OIDC) để test. Repo code mẫu của sách cũng có module cho việc đó: tên là `gh-actions-iam-roles`, nằm trong thư mục *ch5/tofu/modules/gh-actions-iam-roles*, và biết cách tạo nhiều IAM role cho CI/CD với GitHub Actions. Ví dụ 5-6 cho thấy cách cập nhật module `ci-cd-permissions` để dùng module `gh-actions-iam-roles`.

**Ví dụ 5-6. IAM role (**[***ch5/tofu/live/ci-cd-permissions/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/ci-cd-permissions/main.tf)**)**

```hcl
module "oidc_provider" {
  # ... (other params omitted) ...
}

module "iam_roles" {
  source  = "brikis98/devops/book//modules/gh-actions-iam-roles"
  version = "1.0.0"

  name              = "lambda-sample"  ❶
  oidc_provider_arn = module.oidc_provider.oidc_provider_arn  ❷

  enable_iam_role_for_testing = true  ❸

  # TODO: fill in your own repo name here!
  github_repo      = "brikis98/fundamentals-of-devops-examples"  ❹
  lambda_base_name = "lambda-sample"  ❺
}
```

Code này cấu hình các tham số sau:

❶ `name`: Tên cơ sở cho các IAM role và mọi resource khác mà module này tạo. Code đặt là `lambda-sample`, nên IAM role để test sẽ có tên `lambda-sample-tests`.

❷ `oidc_provider_arn`: Chỉ định OIDC provider mà các IAM role do module này tạo sẽ thêm vào *trust policy* của mình, cho phép provider đó assume các IAM role này. Code đặt là OIDC provider bạn vừa tạo bằng module `github-aws-oidc`.

❸ `enable_iam_role_for_testing`: Nếu đặt là `true`, tạo IAM role cho automated testing. Bạn sẽ thấy các IAM role khác mà module này có thể tạo ở phần sau.

❹ `github_repo`: Repo GitHub được phép assume các IAM role bằng OIDC. Bạn cần điền tên repo GitHub của mình vào đây, theo định dạng `<USERNAME>/<REPONAME>` (ví dụ `brikis98/fundamentals-of-devops`). Bên dưới, module `gh-actions-iam-roles` đặt các điều kiện trong trust policy của từng IAM role để chỉ định repo và branch nào trên GitHub được phép assume IAM role đó. Với IAM role để test, mọi branch trong repo được chỉ định đều được phép assume.

❺ `lambda_base_name`: Tên cơ sở bạn dùng cho module `lambda-sample` và mọi resource nó tạo. Giá trị này phải trùng với giá trị bạn dùng cho tham số `name` trong module đó. Việc này cần thiết để module `gh-actions-iam-roles` tạo được các IAM role chỉ có quyền quản lý resource của `lambda-sample`, không quản lý resource nào khác.

Bạn cũng nên tạo file *outputs.tf* xuất Amazon Resource Name (ARN) của IAM role để test, như Ví dụ 5-7.

**Ví dụ 5-7. Các output variable của module** `ci-cd-permissions` **(**[***ch5/tofu/live/ci-cd-permissions/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/ci-cd-permissions/outputs.tf)**)**

```hcl
output "lambda_test_role_arn" {
  description = "The ARN of the IAM role for testing"
  value       = module.iam_roles.lambda_test_role_arn
}
```

Deploy module này như thường lệ, xác thực với AWS rồi chạy `init` và `apply`:

```bash
$ tofu init
$ tofu apply
```

Sau khi `apply` hoàn tất, bạn sẽ thấy một output variable:

```text
Outputs:

lambda_test_role_arn = "arn:aws:iam::111111111111:role/lambda-tests"
```

Ghi lại giá trị output `lambda_test_role_arn`, vì bạn sẽ sớm cần đến. Khi đã có OIDC provider và IAM role, giờ bạn có thể chạy automated test cho code hạ tầng.

### Ví dụ: Chạy automated test cho hạ tầng trong GitHub Actions

Để chạy automated test cho code hạ tầng trong GitHub Actions, trước tiên bạn cần chính code hạ tầng đó. Copy module `lambda-sample` có automated test từ Chương 4:

```bash
$ cd fundamentals-of-devops
$ cp -r ch4/tofu/live/lambda-sample ch5/tofu/live
```

Giờ bạn đã có code để test, nhưng nên sửa vài chỗ trước khi chạy các test đó trong môi trường CI. Trong môi trường CI, bạn có thể có nhiều test chạy đồng thời, đó là điều tốt vì giúp giảm thời gian test. Tuy nhiên, module `lambda-sample` hiện đang hardcode tên của mọi resource (ví dụ hardcode tên Lambda function và IAM role), nên nếu nhiều developer chạy test đó đồng thời trong CI, bạn sẽ gặp lỗi do trùng tên.

Để sửa, bước đầu tiên là thêm file *variables.tf* vào module `lambda-sample` với nội dung như Ví dụ 5-8.

**Ví dụ 5-8. Định nghĩa input variable cho module** `lambda-sample` **(**[***ch5/tofu/live/lambda-sample/variables.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/lambda-sample/variables.tf)**)**

```hcl
variable "name" {
  description = "The base name for the function and all other resources"
  type        = string
  default     = "lambda-sample"
}
```

Đoạn này định nghĩa biến `name` mà bạn có thể dùng để namespace mọi resource do module này tạo. Giá trị `default` là `lambda-sample`, đúng bằng giá trị module dùng trước đó, nên hành vi mặc định không đổi, nhưng nhờ expose input variable này, bạn có thể ghi đè giá trị lúc test.

Tiếp theo, cập nhật *main.tf* để dùng `var.name` thay cho mọi tên hardcode, như Ví dụ 5-9.

**Ví dụ 5-9. Cập nhật module** `lambda-sample` **để dùng input variable** `name` **thay cho tên hardcode (**[***ch5/tofu/live/lambda-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/lambda-sample/main.tf)**)**

```hcl
module "function" {

  # ... (other params omitted) ...

  name = var.name
}
```

Giờ bạn có thể tạo workflow mới tên *infra-tests.yml* trong *.github/workflows*, với nội dung như Ví dụ 5-10.

**Ví dụ 5-10. Workflow chạy automated test cho hạ tầng (**[***.github/workflows/infra-tests.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/github-actions/infra-tests.yml)**)**

```yaml
name: Infrastructure Tests

on: push

jobs:
  opentofu_test:
    name: "Run OpenTofu tests"
    runs-on: ubuntu-latest
    permissions:  # ❶
      id-token: write
      contents: read
    steps:
      - uses: actions/checkout@v2
      - uses: aws-actions/configure-aws-credentials@v3  # ❷
        with:
          # TODO: fill in your IAM role ARN!
          role-to-assume: arn:aws:iam::111111111111:role/lambda-sample-tests  # ❸
          # ❹
          role-session-name: tests-${{ github.run_number }}-${{ github.actor }}
          aws-region: us-east-2

      - uses: opentofu/setup-opentofu@v1  # ❺
      - name: Tofu Test
        env:
          TF_VAR_name: lambda-sample-${{ github.run_id }}  # ❻
        working-directory: ch5/tofu/live/lambda-sample
        run: |  # ❼
          tofu init -backend=false -input=false
          tofu test -verbose
```

Workflow này chạy khi có `push`, định nghĩa một job chạy các test OpenTofu:

❶ Mặc định, mỗi job GitHub Actions nhận quyền `contents: read` trên repo của bạn, cho phép job check out code trong repo. Để dùng OIDC, bạn cần thêm quyền `id-token: write`. Quyền này cho phép workflow phát hành một *OIDC token* để xác thực với AWS ở ❷.

❷ Xác thực với AWS bằng OIDC. Bước này gọi API `AssumeRoleWithWebIdentity` để đổi OIDC token lấy AWS credential tạm thời.

❸ IAM role cần assume. Nhớ điền ARN của IAM role từ output `lambda_test_role_arn` ở mục trước.

❹ Tên dùng cho session khi assume IAM role. Tên này xuất hiện trong audit log, nên code trên đưa thông tin hữu ích vào tên session, chẳng hạn run number (khác nhau mỗi lần bạn chạy test) và người dùng GitHub nào đã kích hoạt workflow.

❺ Cài OpenTofu.

❻ Đặt input variable `name` thành giá trị duy nhất cho mỗi lần chạy test, cho phép chạy các test đồng thời.

❼ Khởi chạy test bằng `tofu init` và `tofu test`. Lưu ý lệnh `init` đặt `backend=false` để bỏ qua việc khởi tạo backend. Ở phần sau của chương, bạn sẽ bắt đầu dùng backend với module `lambda-sample`, hữu ích cho deployment, nhưng không cần bật lúc test.

Add, commit và push mọi thay đổi vào branch `opentofu-tests`, rồi mở PR. Bạn sẽ thấy thứ gì đó tương tự Hình 5-9.

![Hình 5-9. PR hiển thị test của ứng dụng mẫu và OpenTofu đang chạy](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-09.png)

*Hình 5-9. PR hiển thị test của ứng dụng mẫu và OpenTofu đang chạy*

Chúc mừng, giờ bạn đã có automated test chạy cho cả code ứng dụng và code hạ tầng, như bạn thấy ở cuối PR! Sau một hai phút, nếu mọi thứ được cấu hình đúng và test pass, hãy merge PR.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Cập nhật workflow GitHub Actions để chạy `tofu validate` kiểm tra code OpenTofu hợp lệ về cú pháp, và `tofu fmt` để bảo đảm code được format nhất quán.
> - Chạy cả `tofu validate` và `tofu fmt` dưới dạng *precommit hook*, để các kiểm tra này chạy trên máy của bạn *trước khi* bạn commit được. Cân nhắc dùng [pre-commit framework](https://pre-commit.com/).

Giờ bạn đã có self-testing build chạy test ứng dụng và hạ tầng sau mỗi commit. Nếu tiếp tục mở rộng bộ test, và mọi developer tích hợp công việc đều đặn, code của bạn sẽ luôn ở trạng thái deploy được. Nhưng thực sự deploy nó thế nào? Đó là chủ đề của mục tiếp theo.

## Continuous Delivery

*Continuous delivery* (CD) là thực hành phát triển phần mềm trong đó bạn bảo đảm có thể deploy lên production bất cứ lúc nào theo cách nhanh, đáng tin cậy và bền vững. Bạn có thể chọn deploy hằng ngày, vài lần mỗi ngày, hàng nghìn lần mỗi ngày, hay thậm chí sau từng commit qua được automated test; cách cuối này gọi là *continuous deployment*. Điều then chốt với CD không phải bạn deploy thường xuyên tới mức nào, mà là bảo đảm tần suất deployment hoàn toàn là quyết định kinh doanh và không bị giới hạn bởi công nghệ.

> **Điểm cốt lõi 5**
>
> Bảo đảm bạn có thể deploy lên production bất cứ lúc nào theo cách nhanh, đáng tin cậy và bền vững.

Nếu bạn đã quen với quy trình deployment đau đớn chỉ diễn ra vài tuần hoặc vài tháng một lần, deploy nhiều lần mỗi ngày nghe có vẻ như ác mộng, và deploy hàng nghìn lần mỗi ngày nghe có vẻ bất khả thi. Nhưng đây lại là một chỗ nữa mà nếu việc gì làm bạn đau, bạn cần làm nó thường xuyên hơn.

Để có thể deploy thường xuyên hơn—và quan trọng hơn, để có thể deploy bất cứ lúc nào bạn muốn—bạn thường cần đáp ứng hai yêu cầu:

- **Code luôn ở trạng thái deploy được**: Bạn đã thấy ở mục trước rằng đây là lợi ích then chốt của việc thực hành CI. Nếu mọi người tích hợp công việc đều đặn, và bạn có self-testing build với bộ test đầy đủ, thì code của bạn sẽ luôn sẵn sàng để deploy.
- **Quy trình deployment đủ tự động**: Để thực hành CD, deployment của bạn phải nhanh, đáng tin cậy và bền vững. Bạn không thể đáp ứng các yêu cầu đó với quy trình deployment có nhiều bước thủ công, nên CD đòi hỏi tự động hóa quy trình deployment.

Mục này tập trung vào yêu cầu thứ hai, tự động hóa quy trình deployment. Quản lý hạ tầng bằng code, dùng các công cụ ở Chương 2, đưa bạn đi được một phần đường. Để đi nốt phần còn lại, bạn cần tự động hóa quy trình *xung quanh* việc dùng IaC. Việc này gồm hiện thực deployment strategy và deployment pipeline.

### Deployment strategy

Bạn có thể chọn từ nhiều *deployment strategy* để rollout thay đổi: có cái gây downtime, có cái không; có cái dễ hiện thực, có cái phức tạp hơn; có cái chỉ dùng được với *stateless app*, là ứng dụng không cần lưu giữ dữ liệu mà nó ghi vào ổ cứng cục bộ (ví dụ phần lớn ứng dụng web frontend là stateless), còn những cái khác dùng được cả với *stateful app*, là ứng dụng lưu dữ liệu vào ổ đĩa cục bộ cần được giữ qua các lần deployment (ví dụ bất kỳ loại database hay hệ thống dữ liệu phân tán nào).

Mục này nói về hai loại deployment strategy, mà tôi gọi là core deployment strategy và add-on deployment strategy. *Core deployment strategy* là các chiến lược chính bạn dùng để deploy code. *Add-on deployment strategy* chỉ dùng được kết hợp với một core deployment strategy.

#### Các core deployment strategy

Sau đây là danh sách các chiến lược phổ biến nhất để deploy ứng dụng:

- **Downtime deployment**: Trong deployment strategy cơ bản nhất này, bạn chấp nhận downtime để rollout thay đổi, như Hình 5-10.

![Hình 5-10. Downtime deployment](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-10.png)

*Hình 5-10. Downtime deployment*

1. Bạn bắt đầu với vài replica của phiên bản 1 (v1) của ứng dụng.
2. Bạn tắt mọi node v1 để cập nhật lên v2. Trong lúc cập nhật, người dùng bị gián đoạn dịch vụ.
3. Khi deployment hoàn tất, v2 chạy ở mọi nơi và người dùng lại dùng được ứng dụng.

- **Rolling deployment không thay thế**: Đây là deployment strategy bạn đã thấy ở Chương 3, trong đó bạn rollout phiên bản mới của ứng dụng lên server mới, và khi các phiên bản mới bắt đầu qua được health check, bạn gỡ các phiên bản cũ, như Hình 5-11.

![Hình 5-11. Rolling deployment không thay thế](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-11.png)

*Hình 5-11. Rolling deployment không thay thế*

1. Bạn bắt đầu với vài replica v1 của ứng dụng.
2. Bạn bắt đầu deploy v2 của ứng dụng lên các server *mới*. Khi các ứng dụng v2 khởi động và bắt đầu qua health check, load balancer sẽ gửi traffic tới chúng. Do đó, trong một khoảng thời gian, người dùng có thể thấy cả v1 và v2 của ứng dụng.
3. Khi các ứng dụng v2 bắt đầu qua health check, bạn dần undeploy các ứng dụng v1, cho tới khi chỉ còn v2 chạy.

- **Rolling deployment có thay thế**: Giống hệt chiến lược trước, chỉ khác là bạn gỡ phiên bản cũ của ứng dụng *trước khi* khởi động phiên bản mới. Cách này đặc biệt hữu ích cho stateful app, nên Hình 5-12 cho thấy deployment ảnh hưởng không chỉ tới server mà cả ổ cứng của chúng.

![Hình 5-12. Rolling deployment có thay thế](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-12.png)

*Hình 5-12. Rolling deployment có thay thế*

1. Bạn bắt đầu với vài replica v1 của ứng dụng, mỗi cái gắn một ổ cứng.
2. Bạn tắt một replica v1, rồi khởi động một replica v2 với ổ cứng của replica v1. Bạn có thể làm việc này với mutable infrastructure, tức là sửa tại chỗ server đang chạy v1 để chạy v2, hoặc với immutable infrastructure, tức là khởi động một server mới để chạy v2 và chuyển ổ cứng (thường là ổ cứng gắn qua mạng, như bạn sẽ học ở Chương 9) từ server v1 sang.
3. Bạn lặp lại quá trình ở bước 2 cho tới khi mọi replica v1 được thay bằng v2.

- **Blue-green deployment**: Trong chiến lược này, bạn dựng phiên bản mới (green) của ứng dụng, chờ nó sẵn sàng hoàn toàn, rồi chuyển tức thời toàn bộ traffic từ phiên bản cũ (blue) sang phiên bản mới (green), như Hình 5-13.

![Hình 5-13. Blue-green deployment](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-13.png)

*Hình 5-13. Blue-green deployment*

1. Bạn bắt đầu với vài replica v1 của ứng dụng (blue).
2. Bạn bắt đầu deploy v2 của ứng dụng (green) lên server mới. Các ứng dụng v2 bắt đầu trải qua health check của load balancer, nhưng load balancer *chưa* gửi traffic nào tới chúng.
3. Khi *tất cả* replica v2 đều qua health check, bạn chuyển đổi tức thời, dời toàn bộ traffic từ v1 (blue) sang v2 (green). Lúc đó, bạn undeploy mọi server v1, chỉ còn lại v2 (hoặc bạn có thể giữ các server v1 thêm một thời gian phòng khi cần rollback).

Giờ bạn đã thấy các core deployment strategy, chúng so với nhau thế nào?

#### So sánh các core deployment strategy

Bạn có thể so sánh các core deployment strategy theo các khía cạnh sau:

- **Trải nghiệm người dùng**: Trong lúc deployment, người dùng có bị gián đoạn không? Người dùng có lúc thấy phiên bản cũ, lúc thấy phiên bản mới (một trải nghiệm khó chịu có thể gây bug), hay được chuyển tức thời từ phiên bản cũ sang mới?

- **Dùng được với stateless app**: Bạn có dùng được chiến lược này để deploy stateless app không?
- **Dùng được với stateful app**: Bạn có dùng được chiến lược này để deploy stateful app không?
- **Chi phí resource tăng thêm**: Chiến lược này có làm tăng mức dùng resource (ví dụ thêm server) không?
- **Hỗ trợ từ orchestration**: Chiến lược này có được các công cụ orchestration hỗ trợ rộng rãi không?

Bảng 5-1 so sánh các deployment strategy theo những khía cạnh này.

**Bảng 5-1. So sánh các core deployment strategy**

|  | **Downtime deployment** | **Rolling không thay thế** | **Rolling có thay thế** | **Blue-green** |
|---|---|---|---|---|
| Trải nghiệm người dùng | **Kém** | **Tốt** | **Tốt** | **Xuất sắc** |
| Stateless app | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** |
| Stateful app | **Xuất sắc** | **Kém** | **Xuất sắc** | **Kém** |
| Chi phí resource tăng thêm | **Xuất sắc** | **Trung bình** | **Xuất sắc** (a) | **Kém** |
| Hỗ trợ từ orchestration | **Xuất sắc** | **Xuất sắc** | **Tốt** (b) | **Trung bình** |

**(a)** Cách tiếp cận mutable không cần thêm resource. Cách tiếp cận immutable cần thêm ít nhất một server.

**(b)** Hỗ trợ tự động di chuyển ổ cứng cho các hệ thống stateful còn hạn chế.

Để deploy stateless app, blue-green deployment thường cho trải nghiệm người dùng tốt nhất. Tuy nhiên, không phải công cụ orchestration nào cũng hỗ trợ chiến lược này, và không phải công ty nào cũng đủ khả năng tăng gấp đôi resource cho mỗi lần deployment (nhất là khi bạn chạy on prem). Trong những trường hợp đó, rolling deployment không thay thế là lựa chọn tốt nhất. Để deploy stateful app, nơi mỗi replica có một tập dữ liệu riêng trên ổ cứng cục bộ cần được giữ qua deployment (ví dụ các kho dữ liệu phân tán như Consul, Elasticsearch và ZooKeeper), rolling deployment có thay thế thường là cách nên dùng. Còn downtime deployment, lần duy nhất tôi dùng là khi bạn cần làm data migration, vì chấp nhận downtime ngắn trong lúc deployment đôi khi khiến data migration rẻ hơn 10 lần và ít sai hơn (so với việc cố làm mà không downtime, đòi hỏi các quy trình phức tạp như double write).

Mọi deployment strategy bạn đã thấy tới giờ đều dùng độc lập được. Giờ hãy chuyển sang các chiến lược dùng để kết hợp với chiến lược khác.

#### Các add-on deployment strategy

Sau đây là danh sách các chiến lược phổ biến nhất mà bạn có thể kết hợp với core deployment strategy để deployment an toàn và hiệu quả hơn (chúng không loại trừ nhau; bạn có thể, và thường xuyên, dùng nhiều add-on cùng lúc):

- **Canary deployment**: Cái tên “canary” bắt nguồn từ thành ngữ “canary in the coal mine” (chim hoàng yến trong mỏ than); thợ mỏ từng mang loài chim này xuống hầm để cảnh báo sớm khí độc. Vì hoàng yến nhạy với khí độc hơn con người, một con chim bắt đầu phản ứng bất thường là tín hiệu cảnh báo sớm để thợ mỏ ra ngoài ngay. Ý tưởng của canary deployment tương tự: ban đầu bạn chỉ deploy một replica code mới, và nếu replica đó có vấn đề, bạn rollback deployment trước khi nó gây thêm thiệt hại, như Hình 5-14.

![Hình 5-14. Canary deployment](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-14.png)

*Hình 5-14. Canary deployment*

1. Bạn bắt đầu với vài replica v1 của ứng dụng đang chạy.
2. Bạn deploy một replica v2 duy nhất, gọi là *canary server*, và gửi traffic tới nó. Sau đó bạn so sánh canary server với các replica v1 (*control*, nhóm đối chứng). Nếu thấy khác biệt nào (ví dụ canary có tỉ lệ lỗi hay mức dùng bộ nhớ cao hơn control), đó là cảnh báo sớm rằng deployment có vấn đề, và bạn có thể rollback trước khi nó gây quá nhiều thiệt hại.
3. Nếu không tìm thấy khác biệt không mong muốn nào giữa canary và control, bạn có thể rollout v2 hoàn toàn, bằng một trong các chiến lược khác, chẳng hạn rolling deployment.

- **Feature toggle deployment**: Bạn đã thấy feature toggle ở phần trước của chương như một kỹ thuật để merge code vào `main` đều đặn, ngay cả khi đang thực hiện thay đổi quy mô lớn. Feature toggle cũng có thể tác động sâu sắc tới cách bạn deploy phần mềm, như bạn sẽ thấy ngay. Hình 5-15 cho thấy feature toggle deployment hoạt động ra sao.

![Hình 5-15. Feature toggle deployment](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-15.png)

*Hình 5-15. Feature toggle deployment*

1. Bạn bắt đầu với vài replica v1 của ứng dụng đang chạy.
2. Bạn deploy v2 của ứng dụng bằng một trong các chiến lược khác, chẳng hạn rolling deployment, nhưng với một khác biệt then chốt: mọi tính năng mới trong phiên bản mới được bọc trong feature toggle và mặc định tắt. Do đó, dù v2 đã được deploy, người dùng không thấy khác biệt nào.
3. Sau khi deployment xong, bạn có thể release các tính năng mới của v2 bằng feature toggle service, và chỉ lúc đó người dùng mới thấy chức năng mới.

- **Promotion deployment**: Trong *promotion deployment* (còn gọi là *promotion workflow*), bạn deploy code qua nhiều environment (chủ đề bạn sẽ tìm hiểu ở Chương 6), bắt đầu từ các environment trước production (ví dụ dev, stage) và kết thúc ở production. Bạn hy vọng bắt được vấn đề ở các environment trước production trước khi chúng ảnh hưởng tới production, như Hình 5-16.

![Hình 5-16. Promotion deployment](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-16.png)

*Hình 5-16. Promotion deployment*

1. Giả sử bạn có ba environment: dev, stage và prod. Ban đầu, v1 của ứng dụng đang chạy ở cả ba environment đó.
2. Bạn dùng một trong các deployment strategy khác (ví dụ rolling deployment) để deploy v2 lên dev, và làm một đợt test.
3. Nếu mọi thứ ổn ở dev, bạn deploy *đúng y* code v2 đó—còn gọi là *promote* v2—lên stage, và làm thêm một đợt test.
4. Nếu mọi thứ ổn ở stage, cuối cùng bạn promote v2 lên prod.

Giờ bạn đã thấy tất cả add-on deployment strategy, chúng so với nhau thế nào?

#### So sánh các add-on deployment strategy

Canary deployment là một cách giảm *blast radius* (phạm vi ảnh hưởng) nếu deployment gặp trục trặc. Một trong những lý do các công ty bạn đọc trong “Tác động của software delivery đẳng cấp thế giới” có change failure rate thấp hơn là họ dùng canary deployment để bắt vấn đề sớm, trước khi chúng leo thang thành sự cố lớn.

Feature toggle còn giảm blast radius hơn nữa. Thực tế, feature toggle là công cụ mạnh tới mức tôi thường gọi nó là “siêu năng lực” của DevOps. Sau đây chỉ là một vài siêu năng lực bạn có được khi dùng feature toggle:

- **Tách deployment khỏi release**: Không có feature toggle, mỗi lần bạn *deploy* code mới (ví dụ rollout một Docker image mới vào cluster Kubernetes), bạn cũng tự động *release* mọi tính năng mới trong code đó, tất cả cùng một lúc. Với feature toggle, bước deployment và bước release giờ tách rời, khiến deployment bớt rủi ro đáng kể. Đây là một thành phần then chốt nữa giúp các công ty đẳng cấp thế giới có thể deploy hàng nghìn lần mỗi ngày.
- **Giải quyết vấn đề mà không cần deploy code mới**: Feature toggle không chỉ cho phép release tính năng tách biệt với deploy code mới, mà còn cho phép *gỡ release* tính năng mà không cần đổi code. Nếu bạn bật một feature toggle và phát hiện bug nghiêm trọng, bạn có thể tắt feature toggle đó để tắt tính năng. Hoặc nếu tính năng chạy đúng nhưng bạn không chịu nổi tải, bạn có thể tắt feature toggle cho một phần người dùng, tới khi tải dễ kiểm soát hơn. Nói cách khác, feature toggle cho phép bạn cung cấp mức dịch vụ giảm bớt (một dạng *graceful degradation*), thường vẫn tốt hơn ngừng hoàn toàn, và cho bạn cách giải quyết vấn đề nhanh hơn nhiều so với việc phải viết và deploy code mới. Đó là một trong những lý do lớn khiến các công ty đẳng cấp thế giới phục hồi sau downtime nhanh hơn 2.293 lần.
- **Ramp tính năng mới**: Một lợi ích đáng kể của việc tách deployment khỏi release là nó cho phép bạn *ramp* (tăng dần) tính năng thay vì bật cho mọi người dùng cùng lúc. Ví dụ, ở LinkedIn, một trong những thay đổi từ Project Inversion là yêu cầu mọi tính năng mới phải được bọc trong feature toggle và ramp dần; Meta, Google và nhiều công ty khác dùng quy trình tương tự. Mỗi tính năng mới ban đầu mặc định tắt, và khi sẵn sàng để test, chúng tôi trước hết chỉ bật cho nhân viên, để có thể test nội bộ; nếu bạn làm ở những công ty như LinkedIn, Meta hay Google, trải nghiệm của bạn với các sản phẩm đó có thể rất khác với công chúng. Khi mọi thứ ổn trong test nội bộ, chúng tôi có thể ramp tính năng, bật cho chẳng hạn 1% người dùng ngẫu nhiên. Sau đó chúng tôi quan sát những người dùng đó, xem tỉ lệ lỗi để bảo đảm không có vấn đề. Nếu mọi thứ ổn, chúng tôi ramp tính năng lên 10% người dùng, rồi 50%, và cuối cùng là 100%. Nếu gặp vấn đề ở bất kỳ điểm nào, chúng tôi có thể tạm dừng ramp, hoặc ramp ngược xuống.
- **A/B test tính năng**: Feature toggle cũng cho bạn khả năng làm *A/B testing*, so sánh hiệu quả của các phiên bản khác nhau của sản phẩm. Điều này cho phép bạn dùng dữ liệu để định hướng quyết định sản phẩm, một khái niệm gọi là *data-driven product development*, bạn sẽ tìm hiểu thêm ở Chương 10.

Khả năng tách deployment khỏi release, ramp tính năng mới một cách thận trọng, và nhanh chóng tắt các tính năng đang gây vấn đề là lợi thế cực lớn về sự linh hoạt, tới mức khi công ty đã vượt qua một quy mô nhất định, bạn nên cân nhắc bọc mọi tính năng mới trong feature toggle. Công bằng mà nói, feature toggle cũng có nhược điểm. Để dùng feature toggle, bạn phải chạy và bảo trì thêm một feature toggle service, hoặc trả tiền cho bên thứ ba. Hơn nữa, khi thêm nhiều câu lệnh `if` tra feature toggle, code của bạn có thêm nhiều nhánh rẽ, khiến code khó bảo trì và test hơn. Nếu định dùng feature toggle, bạn cần tạo kỷ luật (và tự động hóa) để bảo đảm gỡ bỏ một cách có hệ thống các câu lệnh `if` của những feature toggle ít có khả năng thay đổi nữa (ví dụ feature toggle đã hơn một năm tuổi). Nhưng đó là cái giá nhỏ cho những siêu năng lực bạn nhận được. Lần đầu tiên bị page lúc 3 giờ sáng, bạn giải quyết được vấn đề trong vài phút bằng cách tắt một feature toggle rồi đi ngủ tiếp, bạn sẽ hiểu ý tôi.

Promotion workflow cũng đáng áp dụng ở phần lớn công ty, vì chúng cho bạn nhiều cơ hội bắt lỗi trước khi lỗi tới prod. Hơn nữa, trong khi gần như mọi deployment strategy bạn đã thấy tới giờ chỉ dùng để deploy *code ứng dụng* (ứng dụng viết bằng Java, Ruby, Python, JavaScript, v.v.), promotion workflow còn dùng được để deploy *code hạ tầng* (OpenTofu, Pulumi, CloudFormation). Với code hạ tầng, deployment khá là nhị phân: hoặc bạn thực hiện thay đổi hạ tầng, hoặc không; hoặc bạn tạo (hoặc xóa!) database đó, hoặc không. Không có rollout dần, không feature toggle, không canary. Điều đó khiến deployment hạ tầng khó hơn và rủi ro hơn. Để giảm các rủi ro này, bạn thường dựa vào promotion workflow, để có thể thử deployment ở các environment trước production, và bạn cũng review execution plan (ví dụ output của `tofu plan`) trước khi deploy. Bạn sẽ thấy ví dụ ở mục “Deployment pipeline” ngay sau đây.

### Deployment pipeline

*Deployment pipeline* là quy trình bạn dùng để đi từ một ý tưởng tới code chạy thật tác động đến người dùng. Nó gồm mọi bước bạn phải đi qua trên đường tới release. Deployment pipeline ở mỗi công ty mỗi khác, vì thực chất chúng ghi lại quy trình, chính sách và yêu cầu của công ty bạn dưới dạng code, nhưng phần lớn pipeline gồm các bước sau:

- **Commit**: Bạn đưa code vào version control thế nào? PR? Trunk-based development?
- **Build**: Bạn cần những bước compile và build nào? Đóng gói code thế nào?
- **Test**: Bạn chạy những automated test nào trên code? Manual test nào?
- **Review**: Bạn dùng quy trình review nào? Ai duyệt merge và deployment?
- **Deploy**: Bạn đưa code vào production thế nào? Release chức năng mới ra sao?

Thông thường, bạn chạy deployment pipeline trên một *deployment server*, không phải máy của developer (phần sau của chương sẽ cho thấy lý do). Một lựa chọn là dùng chính server bạn dùng cho CI, như những cái đã thấy ở đầu chương (ví dụ GitHub Actions, CircleCI, GitLab). Lựa chọn khác là dùng deployment server được thiết kế cho công nghệ cụ thể; ví dụ, với OpenTofu và Terraform, bạn có thể dùng HashiCorp Cloud Platform, Gruntwork Pipelines hoặc env0 ([danh sách đầy đủ](https://oreil.ly/HID-9)), còn với Kubernetes, bạn có thể dùng Argo CD hoặc Flux ([danh sách đầy đủ](https://oreil.ly/Crl5e)).

Bạn cũng cần chọn ngôn ngữ để định nghĩa pipeline as code. Lựa chọn phổ biến nhất là dùng ngôn ngữ định nghĩa workflow đi kèm CI server (ví dụ workflow của GitHub Actions được định nghĩa bằng YAML). Các lựa chọn khác gồm định nghĩa workflow bằng ngôn ngữ script (ví dụ Ruby, Python, Bash) hoặc ngôn ngữ của build system (ví dụ npm, Maven, Make). Một lựa chọn tương đối mới là dùng công cụ được thiết kế để định nghĩa workflow chạy được trên nhiều nền tảng, kể cả máy của bạn (để test dễ hơn), như Dagger hoặc Common Workflow Language ([danh sách đầy đủ](https://oreil.ly/WS6lT)). Trong nhiều trường hợp, một deployment pipeline sẽ dùng nhiều ngôn ngữ và công cụ cùng nhau.

Ngay cả khi đã chọn được deployment server và ngôn ngữ, bạn vẫn còn nhiều cách định nghĩa pipeline. Có lẽ cách tiếp cận phổ biến nhất là *GitOps*, một tập công cụ và quy trình xây quanh Git, hiện thực các nguyên tắc sau:[2]

- **Declarative (khai báo)**: Hệ thống GitOps định nghĩa state của mình theo kiểu khai báo. Bạn tách *cấu hình*, định nghĩa trạng thái đích mong muốn, khỏi *phần hiện thực*, gồm mọi script, lời gọi API, v.v. dùng để đạt trạng thái đích. Trên thực tế, điều này thường có nghĩa bạn quản lý toàn bộ hạ tầng dưới dạng code bằng công cụ khai báo như OpenTofu (như bạn thấy ở Chương 2), và quản lý ứng dụng dưới dạng code bằng công cụ khai báo như Kubernetes (như bạn thấy ở Chương 3).
- **Versioned và immutable**: Trạng thái mong muốn được lưu theo cách bắt buộc tính immutable và versioning, đồng thời giữ lại toàn bộ lịch sử phiên bản. Trên thực tế, điều này thường có nghĩa là lưu toàn bộ code trong Git.
- **Được pull tự động**: Các software agent tự động pull các khai báo trạng thái mong muốn từ nguồn. Trên thực tế, điều này có nghĩa mọi việc pipeline làm đều dựa trên code pull từ Git; không cho phép script dùng một lần hay thao tác thủ công. Nhờ vậy trạng thái mong muốn và toàn bộ lịch sử thay đổi luôn được theo dõi trong Git. Nó cũng bảo đảm pipeline có thể chạy bất cứ lúc nào, điều thiết yếu cho nguyên tắc tiếp theo.
- **Được reconcile liên tục**: Các software agent liên tục quan sát trạng thái thực tế của hệ thống và cố áp dụng trạng thái mong muốn. Bất cứ khi nào có sai lệch so với trạng thái mong muốn (gọi là *drift*), do trạng thái mong muốn thay đổi (ví dụ bạn push code mới) hoặc do trạng thái của hệ thống thực đã đổi (ví dụ một server bị crash), pipeline sẽ hành động để *reconcile* (hòa giải) các khác biệt. Nhiều pipeline tự mô tả là GitOps chưa đạt trọn nguyên tắc này, vì chúng chỉ xử lý loại thay đổi thứ nhất (tức là chỉ chạy để phản ứng với thay đổi trong Git, như một commit). Các pipeline xử lý cả hai loại thay đổi thường được xây trên hệ thống có *reconciliation loop*, như Kubernetes và các công cụ continuous delivery xây trên Kubernetes (ví dụ Argo CD và Flux), cùng một số công cụ continuous delivery cho IaC hỗ trợ *drift detection* (ví dụ Terraform Cloud, env0 và Gruntwork Pipelines).

Cách tốt nhất để hiểu pipeline GitOps là xem một ví dụ, là trọng tâm của vài mục tiếp theo. Sau đó, bạn sẽ tìm hiểu các mẫu deployment pipeline mà tôi khuyến nghị cho phần lớn công ty.

#### Ví dụ: Cấu hình pipeline GitOps tự động trong GitHub Actions

Để tránh đưa quá nhiều công cụ mới, hãy tiếp tục dùng GitHub Actions làm deployment server và workflow YAML của GitHub Actions làm ngôn ngữ chính để định nghĩa một pipeline GitOps cơ bản. Mục tiêu là hiện thực pipeline sau cho module `lambda-sample`:

1. **Commit code vào một branch:** Bước đầu tiên là thực hiện vài thay đổi code trên một branch.
2. **Mở pull request:** Khi các thay đổi đã sẵn sàng để review, bạn mở PR.
3. **Chạy automated test cho pull request:** Deployment server chạy automated test trên PR đang mở, gồm compile code, static analysis, unit test và integration test.
4. **Sinh execution plan cho pull request:** Deployment server chạy `tofu plan` để sinh execution plan cho PR.
5. **Review và merge pull request:** Các thành viên trong team review PR, kết quả test và execution plan, và nếu mọi thứ ổn thì merge PR.
6. **Chạy deployment tự động cho request:** Cuối cùng, deployment server chạy các bước deployment tự động, có thể gồm một đợt automated test nữa, rồi chạy `tofu apply` để deploy các thay đổi.

> **Coi chừng rắn: đây là pipeline đơn giản hóa**
>
> Pipeline mô tả ở đây còn thiếu các khía cạnh quan trọng của một pipeline GitOps thực tế, gồm:[3]
>
> - **Build ứng dụng**: Module `lambda-sample` chỉ chứa một ứng dụng “Hello, World” tối giản, còn pipeline cho ứng dụng thực tế thường cần build ứng dụng, đóng gói, v.v.
> - **Nhiều environment**: Trong chương này, bạn sẽ deploy module `lambda-sample` vào một tài khoản test duy nhất. Trong thực tế, deployment pipeline thường cần hỗ trợ nhiều environment (chủ đề bạn sẽ tìm hiểu ở Chương 6).
> - **Bảo mật**: Ví dụ đơn giản hóa trong chương này không làm nhiều về việc khóa chặt deployment pipeline. Trong thực tế, bạn sẽ muốn cấu hình access control (nhất là ai được sửa workflow, và branch nào được chạy workflow nào), security scanning, v.v.
> - **Thứ tự và phê duyệt**: Pipeline này hiển thị output `plan` trong PR, nhưng nếu các PR khác được merge và deploy trước khi bạn merge PR của mình, output `plan` của bạn có thể đã cũ. Trong thực tế, bạn cần xử lý thứ tự deployment và workflow phê duyệt.
> - **Reconciliation**: Pipeline đơn giản hóa này không làm continuous reconciliation. Nó chỉ chạy để phản ứng với các sự kiện Git.

Bạn đã hiện thực phần lớn pipeline này khi thiết lập automated test và CI ở nửa đầu chương. Chỉ còn lại các mục sau:

- Khi mở PR, chạy `plan` trên module `lambda-sample`.
- Khi merge PR, chạy `apply` trên module `lambda-sample`.

Để thêm các mục này, bạn cần làm như sau:

- Dùng backend cho OpenTofu state.
- Thêm IAM role cho deployment hạ tầng trong GitHub Actions.
- Định nghĩa pipeline cho deployment hạ tầng.

Hãy làm từng bước.

#### Ví dụ: Dùng backend cho OpenTofu state

Ở Chương 2, bạn đã biết rằng mặc định OpenTofu dùng local backend để lưu OpenTofu state trong các file *.tfstate* trên ổ cứng cục bộ. Với dự án cá nhân, thế là ổn, nhưng với dự án chuyên nghiệp có team, bạn cần cách quản lý state hỗ trợ cộng tác, locking, mã hóa và nhiều environment. Đây là lúc [các backend khác được OpenTofu hỗ trợ](https://oreil.ly/F48M0) phát huy tác dụng, như Amazon Simple Storage Service (S3), Azure Storage và Google Cloud Storage (GCS). Trong khuôn khổ sách này, chúng ta sẽ dùng S3 làm backend.

> **Cần hiểu về S3 làm OpenTofu backend để tiếp tục!**
>
> Vài mục tiếp theo đòi hỏi hiểu biết cơ bản về OpenTofu backend, đặc biệt là S3 backend. Nếu những thứ này còn mới với bạn, hãy xem tutorial [“How to Manage State and Environments with OpenTofu”](https://oreil.ly/DYdTD) trên website của sách để biết cách tạo S3 bucket và bảng Amazon DynamoDB để lưu state, và cách cấu hình OpenTofu dùng chúng làm backend.

Để cấu hình module `lambda-sample` dùng S3 làm backend, tạo một S3 bucket và bảng DynamoDB, rồi thêm file *backend.tf* vào module `lambda-sample` với nội dung như Ví dụ 5-11.

**Ví dụ 5-11. Dùng S3 làm backend (**[***ch5/tofu/live/lambda-sample/backend.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/lambda-sample/backend.tf)**)**

```hcl
terraform {
  backend "s3" {
    # TODO: fill in your own bucket name here!
    bucket         = "fundamentals-of-devops-tofu-state"  ❶
    key            = "ch5/tofu/live/lambda-sample/terraform.tfstate"  ❷
    region         = "us-east-2"  ❸
    encrypt        = true  ❹
    # TODO: fill in your own DynamoDB table name here!
    dynamodb_table = "fundamentals-of-devops-tofu-state"  ❺
  }
}
```

Chi tiết đoạn code này:

❶ S3 bucket dùng làm backend. Điền tên S3 bucket của bạn vào đây.

❷ Đường dẫn file trong S3 bucket nơi state file sẽ được ghi.

❸ AWS region nơi bạn tạo S3 bucket.

❹ Bật server-side encryption cho S3 bucket.

❺ Bảng DynamoDB dùng để locking. Điền tên bảng của bạn vào đây.

Chạy `tofu init` trong module `lambda-sample` để cấu hình nó dùng backend mới:

```text
$ tofu init

Initializing the backend...
Do you want to copy existing state to the new backend?
  Pre-existing state was found while migrating the previous "local" backend
  to the newly configured "s3" backend. No existing state was found in the
  newly configured "s3" backend. Do you want to copy this state to the new
  "s3" backend? Enter "yes" to copy and "no" to start with an empty state.

  Enter a value:
```

OpenTofu sẽ tự phát hiện rằng bạn đã có state file ở máy và hỏi bạn có copy nó sang S3 backend mới không. Nếu gõ `yes` rồi Enter, bạn sẽ thấy:

```text
Successfully configured the backend "s3"! OpenTofu will automatically
use this backend unless the backend configuration changes.
```

Khi backend này được bật, OpenTofu sẽ tự động pull state mới nhất từ S3 bucket trước khi chạy một lệnh và tự động push state mới nhất lên S3 bucket sau khi chạy lệnh, đồng thời dùng DynamoDB để locking. Commit các thay đổi của module `lambda-sample` và push lên `main`.

Giờ đã thiết lập xong backend, bạn có thể sang bước tiếp theo, là thiết lập các IAM role cho phép bạn deploy từ GitHub Actions.

#### Ví dụ: Thêm IAM role cho deployment hạ tầng trong GitHub Actions

Ở phần trước của chương, bạn đã cấu hình OIDC provider để cho GitHub Actions truy cập tài khoản AWS nhằm chạy automated test. Giờ bạn cần cách cho GitHub Actions truy cập tài khoản AWS để deploy. Thông thường, bạn sẽ deploy vào một environment riêng (tài khoản AWS riêng) tách khỏi nơi chạy automated test, nên bạn cần cấu hình một OIDC provider mới trong environment đó. Tuy nhiên, để giữ quy trình đơn giản trong chương này, hãy dùng chung tài khoản AWS, và do đó chung OIDC provider, cho cả deployment và testing (bạn sẽ học cách thiết lập thêm environment ở Chương 6). Lưu ý bạn vẫn cần tạo IAM role mới vì các lý do sau:

- Quyền bạn cần cho test khác với quyền cho deployment.
- Quyền cho deployment nên được quản lý qua hai IAM role riêng: một cho `plan` và một cho `apply`. Đó là vì bạn muốn `plan` chạy trên bất kỳ branch nào *trước khi* PR được merge, và do đó có thể trước khi có ai kịp review các thay đổi, nên IAM role của `plan` chỉ nên có quyền read-only—đủ để xem output `plan`, nhưng không đủ để thay đổi gì. Ngược lại, IAM role của `apply` chỉ được dùng sau khi PR đã được review và merge vào `main`, nên cấp quyền ghi cho nó là an toàn.

Mở *main.tf* trong module `ci-cd-permissions` và thêm code như Ví dụ 5-12 để bật việc tạo IAM role cho cả `plan` và `apply`.

**Ví dụ 5-12. Cập nhật module** `ci-cd-permissions` **để bật IAM role cho** `plan` **và** `apply` **(**[***ch5/tofu/live/ci-cd-permissions/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/ci-cd-permissions/main.tf)**)**

```hcl
module "iam_roles" {

  # ... (other params omitted) ...

  enable_iam_role_for_plan  = true  ❶
  enable_iam_role_for_apply = true  ❷

  # TODO: fill in your own bucket and table name here!
  tofu_state_bucket         = "fundamentals-of-devops-tofu-state"  ❸
  tofu_state_dynamodb_table = "fundamentals-of-devops-tofu-state"  ❹
}
```

Code này làm như sau:

❶ Bật IAM role cho `plan`. IAM role này nhận quyền read-only. OIDC provider được phép assume role này từ bất kỳ branch nào.

❷ Bật IAM role cho `apply`. IAM role này nhận cả quyền đọc và ghi. OIDC provider chỉ được phép assume role này từ branch `main`. Điều này bảo đảm chỉ các PR đã merge mới được deploy.

❸ Cấu hình S3 bucket dùng cho OpenTofu state. Nhớ điền tên S3 bucket của bạn vào đây. Role `plan` nhận quyền chỉ đọc đối với bucket này; role `apply` nhận quyền đọc và ghi.

❹ Cấu hình bảng DynamoDB dùng cho OpenTofu state. Nhớ điền tên bảng DynamoDB của bạn vào đây. Role `plan` nhận quyền chỉ đọc đối với bảng này; role `apply` nhận quyền đọc và ghi.

Tiếp theo, cập nhật *outputs.tf* với các output variable mới, như Ví dụ 5-13.

**Ví dụ 5-13. Thêm output variable (**[***ch5/tofu/live/ci-cd-permissions/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/ci-cd-permissions/outputs.tf)**)**

```hcl
output "lambda_deploy_plan_role_arn" {
  description = "The ARN of the IAM role for plan"
  value       = module.iam_roles.lambda_deploy_plan_role_arn
}

output "lambda_deploy_apply_role_arn" {
  description = "The ARN of the IAM role for apply"
  value       = module.iam_roles.lambda_deploy_apply_role_arn
}
```

Chạy `apply` để tạo các IAM role mới, và ghi lại các output `lambda_deploy_plan_role_arn` và `lambda_deploy_apply_role_arn`, chứa ARN của các IAM role đó. Bạn sẽ sớm cần các ARN này.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Mở code của module `gh-actions-iam-roles` và đọc qua. Chính xác module đang cấp những quyền gì cho các IAM role đó? Vì sao?
> - Tạo phiên bản module `gh-actions-iam-roles` của riêng bạn dùng để deploy các loại hạ tầng khác, không chỉ Lambda function; ví dụ, thử tạo IAM role để deploy cluster EKS.

Commit các thay đổi của module `ci-cd-permissions` và push lên `main`. Cuối cùng, giờ bạn đã sẵn sàng định nghĩa chính deployment pipeline.

#### Ví dụ: Định nghĩa pipeline cho deployment hạ tầng

Khi mọi điều kiện tiên quyết đã xong, cuối cùng bạn có thể hiện thực deployment pipeline cho module `lambda-sample` làm những việc sau:

- Khi mở PR, chạy `plan` trên module `lambda-sample`.
- Khi merge PR, chạy `apply` trên module `lambda-sample`.

Trước hết hãy tạo workflow cho phần `plan`. Tạo file mới tên *.github/workflows/tofu-plan.yml* với nội dung như Ví dụ 5-14.

**Ví dụ 5-14. Workflow Tofu plan (**[***.github/workflows/tofu-plan.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/github-actions/tofu-plan.yml)**)**

```yaml
name: Tofu Plan

on:
  pull_request:  # ❶
    branches: ["main"]
    paths: ["ch5/tofu/live/lambda-sample/**"]

jobs:
  plan:
    name: "Tofu Plan"
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write  # ❷
      id-token: write
      contents: read
    steps:
      - uses: actions/checkout@v2

      - uses: aws-actions/configure-aws-credentials@v3
        with:
          # TODO: fill in your IAM role ARN!
          role-to-assume: arn:aws:iam::111111111111:role/lambda-sample-plan  # ❸
          role-session-name: plan-${{ github.run_number }}-${{ github.actor }}
          aws-region: us-east-2

      - uses: opentofu/setup-opentofu@v1

      - name: tofu plan  # ❹
        id: plan
        working-directory: ch5/tofu/live/lambda-sample
        run: |
          tofu init -no-color -input=false
          tofu plan -no-color -input=false -lock=false

      - uses: peter-evans/create-or-update-comment@v4  # ❺
        if: always()
        env:
          RESULT_EMOJI: ${{ steps.plan.outcome == 'success' && '✅' || '⚠️' }}
        with:
          issue-number: ${{ github.event.pull_request.number }}
          body: |
            ## ${{ env.RESULT_EMOJI }} `tofu plan` output
            ```${{ steps.plan.outputs.stdout }}```
```

Workflow này có vài chi tiết bạn chưa thấy trước đây:

❶ Thay vì chạy khi push, workflow này chạy trên pull request—cụ thể hơn, chỉ trên các PR nhắm vào branch `main` có sửa đổi trong thư mục *ch5/tofu/live/lambda-sample*.

❷ Thêm quyền `pull-request: write`, được dùng ở ❺.

❸ Assume IAM role `plan`. Nhớ điền ARN IAM role của bạn vào đây từ output variable `lambda_deploy_plan_role_arn`.

❹ Chạy `tofu init` và `tofu plan`, truyền vài flag để bảo đảm các lệnh chạy tốt trong môi trường CI (tức là tắt màu terminal và lời nhắc tương tác). Cũng có một flag tắt locking, vì `plan` không cần đến.

❺ Đăng một comment lên PR chứa output `plan`. Comment được định dạng bằng Markdown, gồm cả output `plan` và một emoji giúp bạn nhìn lướt là biết lệnh `plan` có chạy thành công không.

Tiếp theo, tạo workflow cho phần `apply` trong file mới tên *.github/workflows/tofu-apply.yml*, với nội dung như Ví dụ 5-15.

**Ví dụ 5-15. Workflow Tofu** `apply` **(**[***.github/workflows/tofu-apply.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/github-actions/tofu-apply.yml)**)**

```yaml
name: Tofu Apply
on:
  push:  # ❶
    branches: ["main"]
    paths: ["ch5/tofu/live/lambda-sample/**"]
jobs:
  apply:
    name: "Tofu Apply"
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
      id-token: write
      contents: read
    steps:
      - uses: actions/checkout@v2

      - uses: aws-actions/configure-aws-credentials@v3
        with:
          # TODO: fill in your IAM role ARN!
          role-to-assume: arn:aws:iam::111111111111:role/lambda-sample-apply  # ❷
          role-session-name: apply-${{ github.run_number }}-${{ github.actor }}
          aws-region: us-east-2

      - uses: opentofu/setup-opentofu@v1

      - name: tofu apply  # ❸
        id: apply
        working-directory: ch5/tofu/live/lambda-sample
        run: |
          tofu init -no-color -input=false
          tofu apply -no-color -input=false -lock-timeout=60m -auto-approve

      - uses: jwalton/gh-find-current-pr@master  # ❹
        id: find_pr
        with:
          state: all

      - uses: peter-evans/create-or-update-comment@v4  # ❺
        if: steps.find_pr.outputs.number
        env:
          RESULT_EMOJI: ${{ steps.apply.outcome == 'success' && '✅' || '⚠️' }}
        with:
          issue-number: ${{ steps.find_pr.outputs.number }}
          body: |
            ## ${{ env.RESULT_EMOJI }} `tofu apply` output
            ```${{ steps.apply.outputs.stdout }}```
```

Workflow này tương tự workflow của `plan` nhưng có vài khác biệt then chốt:

❶ Chỉ chạy khi push vào branch `main`.

❷ Assume IAM role `apply`. Nhớ điền ARN IAM role của bạn vào đây từ output variable `lambda_deploy_apply_role_arn`.

❸ Chạy `tofu init` và `tofu apply`, lại truyền vài flag để bảo đảm lệnh chạy tốt trong môi trường CI. Cũng lưu ý việc dùng `-lock-timeout=60m` để bảo đảm lệnh này sẽ chờ tối đa 60 phút nếu người khác đang giữ lock (chẳng hạn một `apply` đang chạy đồng thời do lần merge trước đó).

❹ Nếu lần push này đến từ một PR, dùng một GitHub Action mã nguồn mở để tìm ID của PR đó, để bạn có thể thêm output của `apply` thành comment ở ❺.

❺ Nếu ❹ tìm thấy PR, đăng comment chứa output `apply` lên PR đó.

Commit trực tiếp các file workflow mới này vào branch `main` rồi push lên GitHub:

```bash
$ git add .github/workflows
$ git commit -m "Add plan and apply workflows"
$ git push origin main
```

Giờ hãy chạy thử deployment pipeline này. Trước tiên, tạo branch mới tên `deployment-pipeline-test`:

```bash
$ git switch -c deployment-pipeline-test
```

Sửa module `lambda-sample`, chẳng hạn đổi text nó trả về, như Ví dụ 5-16.

**Ví dụ 5-16. Cập nhật text phản hồi của ứng dụng (**[***ch5/tofu/live/lambda-sample/src/index.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/lambda-sample/src/index.js)**)**

```javascript
callback(null, {statusCode: 200, body: "Fundamentals of DevOps!"});
```

Nhớ cũng cập nhật tương ứng assertion trong automated test ở *deploy.tftest.hcl*, như Ví dụ 5-17.

**Ví dụ 5-17. Cập nhật text phản hồi trong test (**[***ch5/tofu/live/lambda-sample/deploy.tftest.hcl***](https://github.com/brikis98/devops-book/blob/1.0.0/ch5/tofu/live/lambda-sample/deploy.tftest.hcl)**)**

```hcl
assert {
  condition     = data.http.test_endpoint.response_body == "Fundamentals of DevOps!"
  error_message = "Unexpected body: ${data.http.test_endpoint.response_body}"
}
```

Commit cả hai thay đổi này, push lên branch `deployment-pipeline-test`, mở pull request, và bạn sẽ thấy trang trông giống Hình 5-17.

Bạn sẽ thấy ba thứ đang chạy trong pipeline:

- Automated test cho ứng dụng mẫu
- `tofu test` cho code hạ tầng
- `tofu plan` trên module `lambda-sample`

Khi mọi thứ hoàn tất, PR sẽ tự động được cập nhật một comment hiển thị output `plan`, như Hình 5-18.

![Hình 5-17. Deployment pipeline đang chạy trong một PR GitHub](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-17.png)

*Hình 5-17. Deployment pipeline đang chạy trong một PR GitHub*

![Hình 5-18. Pipeline thêm comment chứa output plan vào các PR đang mở](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-18.png)

*Hình 5-18. Pipeline thêm comment chứa output `plan` vào các PR đang mở*

Giờ bạn có thể review thay đổi code, kết quả test và output `plan`, và nếu mọi thứ ổn thì merge PR. Việc này sẽ khởi chạy workflow `apply`, và sau một hai phút, nó sẽ đăng một comment chứa output `apply`, như Hình 5-19.

![Hình 5-19. Pipeline thêm comment chứa output apply vào các PR đã merge](images/05-how-to-set-up-continuous-integration-and-continuous-delivery/fig-19.png)

*Hình 5-19. Pipeline thêm comment chứa output `apply` vào các PR đã merge*

Chúc mừng, giờ bạn đã có một deployment pipeline cơ bản cho module `lambda-sample`! Nó chạy test, chạy `plan` và chạy `apply`. Khi test xong, để dọn dẹp mọi thứ, chạy `tofu destroy` trong các thư mục *lambda-sample* và *ci-cd-permissions*, rồi hoặc xóa các file YAML workflow trong thư mục *.github/workflows*, hoặc [tắt các workflow đó trong GitHub UI](https://oreil.ly/aihcr).

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Cập nhật pipeline để tự động phát hiện thay đổi trong *bất kỳ* thư mục nào có code OpenTofu (thay vì chỉ thư mục *lambda-sample*), và tự động chạy `plan` cùng `apply` trong từng thư mục (xem [changed-files action](https://oreil.ly/X2vxL)).
> - Nếu một PR cập nhật nhiều thư mục, dùng [matrix strategy](https://oreil.ly/f_XpB) để chạy `plan` và `apply` trên nhiều thư mục đồng thời.

Giờ bạn đã thấy những điều cơ bản về deployment pipeline và một ví dụ hiện thực, hãy đi qua vài khuyến nghị giúp pipeline của bạn hiệu quả hơn.

### Khuyến nghị cho deployment pipeline

Deployment pipeline có thể là tài sản giúp cả công ty đi nhanh hơn, hoặc là một đống spaghetti code mong manh, khó hiểu và làm mọi người chậm lại. Tôi khuyến nghị ba mẫu để tạo ra pipeline thuộc loại đầu:

- Tự động hóa mọi bước tự động hóa được.
- Chỉ deploy từ deployment server.
- Bảo vệ deployment server.

Hãy xem qua từng cái.

#### Tự động hóa mọi bước tự động hóa được

Chỉ được coi là CD khi nó nhanh, đáng tin cậy và bền vững. Khó mà đạt được ba tính chất này nếu quy trình deployment dựa vào một mớ bước thủ công. Con người hèn mọn chúng ta thường không nhanh đến vậy, mắc lỗi suốt, và mệt mỏi, bực bội khi cứ làm đi làm lại cùng một quy trình tẻ nhạt. Ngược lại, ba tính chất này chính là chỗ máy tính tỏa sáng: chúng làm việc nhanh, không sai, và không than phiền. Vì vậy, hãy để máy tính làm việc máy tính giỏi nhất, và tự động hóa mọi bước tự động hóa được (gần như mọi thứ trừ việc viết và review code).

Lưu ý rằng tôi thực sự muốn nói *mọi* bước. Mục tiêu là tiến càng gần deployment kiểu “bấm một nút” càng tốt. Có một khoảng cách lớn đáng ngạc nhiên giữa một pipeline *phần lớn* tự động nhưng vẫn cần vài bước thủ công đây đó, và một pipeline tự động *hoàn toàn*. Một pipeline dựa vào dù chỉ vài bước thủ công cũng có thể giảm *đáng kể* hiệu quả khả năng phân phối phần mềm của bạn. Có điều kỳ diệu xảy ra khi bạn đạt tự động hóa hoàn toàn. Chỉ khi toàn bộ pipeline chạy từ một lần bấm nút, bạn mới có pipeline CD nhanh, đáng tin cậy và bền vững; các environment thực sự tái lập được; và kết quả như các công ty nêu trong “Tác động của software delivery đẳng cấp thế giới”, có thể deploy hàng nghìn lần mỗi ngày.

#### Chỉ deploy từ deployment server

Không chỉ phần lớn deployment pipeline nên được tự động hóa, mà trong phần lớn trường hợp, toàn bộ tự động hóa đó chỉ nên chạy trên một deployment server chuyên dụng và *không phải* máy của bất kỳ developer nào. Có ba lý do:

- **Tự động hóa hoàn toàn**: Như đã bàn ở mục trước, không phải CD nếu nó không nhanh, đáng tin cậy và bền vững, và nó sẽ không nhanh, đáng tin cậy, bền vững nếu dựa vào việc developer làm gì đó thủ công trên máy mình. Buộc pipeline chạy trên deployment server chuyên dụng bảo đảm bạn thực sự tự động hóa mọi bước tự động hóa được.
- **Khả năng lặp lại**: Nếu developer chạy deployment từ máy của họ, bạn sẽ gặp vấn đề do khác biệt trong cách cấu hình máy: hệ điều hành khác nhau, phiên bản dependency khác nhau (ví dụ phiên bản OpenTofu hay Node.js cài cục bộ khác nhau), cấu hình khác nhau, và khác biệt về thứ thực sự được deploy (ví dụ developer vô tình deploy một thay đổi chưa commit vào version control). Bạn có thể loại bỏ mọi vấn đề này bằng cách deploy mọi thứ từ một deployment server chuyên dụng cung cấp môi trường nhất quán, lặp lại được.
- **Quản lý quyền**: Thay vì cấp quyền deploy cho developer, bạn chỉ cấp các quyền đó cho deployment server (nhất là cho environment production). Thực thi các thực hành bảo mật tốt cho một server duy nhất dễ hơn cho vô số developer có quyền truy cập production.

#### Bảo vệ deployment server

Để thực hiện deployment tự động từ một server, bạn phải cho server đó quyền nhạy cảm, chẳng hạn AWS credential. Thực tế, để deploy các thay đổi hạ tầng tùy ý (ví dụ để chạy được `tofu apply` trên module OpenTofu bất kỳ), bạn cần quyền tùy ý, tức là một cách nói vui của “quyền admin”. Điều đó nghĩa là deployment server (a) cung cấp quyền mạnh, nhạy cảm, (b) mọi developer trong công ty đều truy cập được, và (c) được thiết kế để thực thi code tùy ý. Dưới góc độ bảo mật, đó là tổ hợp đáng sợ, và là lý do deployment server là [mục tiêu hấp dẫn đối với hacker](https://oreil.ly/Adqq-).

Dưới đây là vài việc bạn có thể làm để bảo vệ deployment server:

- **Khóa chặt deployment server**: Chỉ cho truy cập qua HTTPS, yêu cầu mọi người dùng xác thực, bảo đảm mọi hành động được log, v.v. Nếu được, chỉ cho phép truy cập deployment server từ văn phòng công ty hoặc qua kết nối VPN (bạn sẽ tìm hiểu thêm về networking ở Chương 7).
- **Khóa chặt hệ thống version control**: Vì deployment server thường thực thi workflow và code trong hệ thống version control, kẻ tấn công lén đưa được code độc vào một repo của bạn có thể vượt qua phần lớn các biện pháp bảo vệ khác. Do đó, bảo vệ VCS là tối quan trọng, như mô tả trong “Bảo vệ code của bạn”.
- **Bắt buộc workflow phê duyệt**: Cấu hình deployment pipeline để yêu cầu mỗi deployment phải được ít nhất một người khác với người yêu cầu deployment phê duyệt. Điều này bảo đảm nếu một tài khoản developer bị xâm nhập, bạn luôn có cặp mắt thứ hai để bắt code độc.
- **Giới hạn quyền trước khi phê duyệt/merge**: Một workflow phổ biến là chạy `plan` khi mở PR và `apply` sau khi PR được merge. Trong workflow này, bạn cần bảo đảm bước `plan` chỉ có quyền đọc, còn bước `apply` có cả quyền đọc và ghi. Nếu dùng chung một bộ quyền cho cả hai, kẻ xấu có thể mở PR lập tức dùng quyền ghi để thực hiện bất kỳ thay đổi nào chúng muốn, vượt qua mọi workflow review và phê duyệt.
- **Đừng cấp long-lived credential cho deployment server**: Bất cứ khi nào có thể, dùng credential ngắn hạn được quản lý tự động (ví dụ OIDC) thay vì long-lived credential quản lý thủ công (ví dụ access key của machine user). Như vậy, nếu kẻ xấu lấy được credential đó, bạn đang giới hạn khoảng thời gian chúng có thể dùng.
- **Giới hạn quyền của từng pipeline**: Thay vì một deployment pipeline duy nhất deploy code tùy ý, và do đó cần quyền tùy ý (admin), hãy tạo nhiều pipeline, mỗi cái được thiết kế cho tác vụ cụ thể. Bạn có thể chia pipeline theo loại tác vụ (ví dụ deploy ứng dụng, database, networking) hoặc theo team (ví dụ team search, team analytics, team networking), và ý tưởng là cấp cho mỗi pipeline bộ quyền tối thiểu cần cho nhóm tác vụ đó. Điều này giới hạn thiệt hại kẻ tấn công gây ra khi xâm nhập một pipeline bất kỳ.
- **Giới hạn những gì pipeline làm được với quyền của nó**: Ngoài việc giới hạn quyền cấp cho từng pipeline, bạn cũng có thể giới hạn những gì developer làm được với các quyền đó. Ví dụ, bạn có thể không muốn developer thực thi code tùy ý trong các pipeline có quyền mạnh, nên bạn có thể thêm các kiểm tra (ví dụ dùng công cụ như OPA) để developer chỉ chạy các lệnh cụ thể (ví dụ `tofu apply`) trên code từ repo, branch và thư mục cụ thể. Bạn cũng nên khóa chặt chính các định nghĩa workflow, để chỉ một nhóm admin tin cậy được cập nhật, và chỉ khi có ít nhất một admin khác duyệt PR (xem [push ruleset của GitHub](https://oreil.ly/zCKvd) để biết cách khóa ai được sửa các đường dẫn file cụ thể).

Tạo deployment pipeline đáng tin cậy là rất nhiều công việc. Điều này không quá ngạc nhiên, vì thực chất bạn đang cố ghi lại quy trình, quy tắc và văn hóa công ty dưới dạng Bash script và file workflow YAML. Việc đó không dễ. Nhưng đáng giá. Hãy nghĩ thế này: code hạ tầng và CI/CD pipeline về cơ bản là API riêng của công ty bạn để đưa phần mềm ra. Làm đúng API này, và như bạn đã thấy trong “Tác động của software delivery đẳng cấp thế giới”, bạn có thể tăng tốc công ty lên gấp 10 lần, 100 lần hoặc hơn.

## Kết luận

Trong chương này, bạn đã tiến những bước dài trong việc tự động hóa toàn bộ SDLC nhờ CI/CD, cho phép team làm việc và cộng tác theo năm điểm cốt lõi của chương:

- Bảo đảm mọi developer đều merge toàn bộ công việc của họ với nhau một cách đều đặn, thường là hằng ngày hoặc nhiều lần mỗi ngày.
- Dùng self-testing build sau mỗi commit để bảo đảm code của bạn luôn ở trạng thái chạy được và deploy được.
- Dùng branch by abstraction và feature toggle để thực hiện các thay đổi quy mô lớn mà vẫn merge công việc đều đặn.
- Dùng machine user credential hoặc credential được provision tự động để xác thực từ CI server hay các tự động hóa khác.
- Bảo đảm bạn có thể deploy lên production bất cứ lúc nào theo cách nhanh, đáng tin cậy và bền vững.

Một trong những nhận thức đáng ngạc nhiên về các hệ thống thực tế là *sự linh hoạt đòi hỏi an toàn*. Với ô tô, giới hạn tốc độ không được quyết định bởi giới hạn của động cơ—nhiều xe chạy được hơn 100 mph—mà bởi các cơ chế an toàn chúng ta có (ví dụ phanh, cản va, dây an toàn). Với software delivery cũng vậy. Giới hạn tốc độ xây phần mềm thường không phụ thuộc vào việc developer xây tính năng mới nhanh cỡ nào, mà vào việc bạn đưa các tính năng đó tới người dùng nhanh cỡ nào mà không gây bug, sự cố, vấn đề bảo mật và các rắc rối khác.

Đó là lý do CI/CD xoay quanh việc đặt các cơ chế an toàn vào chỗ, như automated test, code review và feature toggle, để bạn release phần mềm nhanh hơn *mà không* đặt sản phẩm và người dùng vào rủi ro. Bạn càng hạn chế được rủi ro—càng khiến việc release tính năng an toàn cho developer—bạn càng đi nhanh được. Đó là lý do gần như mọi công ty bạn nghe tới trong “Tác động của software delivery đẳng cấp thế giới” đều dùng CI/CD.

Khi công ty lớn lên, bạn sẽ bắt đầu gặp những nút thắt mới giới hạn khả năng đi nhanh. Một số nút thắt đến từ các lực bên ngoài công ty: nhiều người dùng hơn, tải nhiều hơn, nhiều yêu cầu hơn. Một số đến từ các lực bên trong công ty: nhiều sản phẩm hơn, nhiều team hơn, nhiều developer hơn. Để xử lý được những đòi hỏi mới này, bạn cần học cách làm việc với nhiều environment và nhiều team, là trọng tâm của Chương 6.

**Chú thích**

[1] Việc lắp ráp ISS cần hơn 40 chuyến bay vũ trụ riêng biệt, và trước cũng như sau mỗi chuyến, các cá nhân từ 16 quốc gia liên tục cộng tác, chạy test, cập nhật thiết kế và tích hợp thay đổi.

[2] Các nguyên tắc này dựa trên định nghĩa ở [OpenGitOps.](https://opengitops.dev/)

[3] Để xem ví dụ một pipeline GitOps hiện thực phần lớn chức năng này, xem [Gruntwork Pipelines.](https://gruntwork.io/products/pipelines)
