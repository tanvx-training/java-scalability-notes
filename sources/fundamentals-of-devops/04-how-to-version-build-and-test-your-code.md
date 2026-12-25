# Chương 4. Cách version, build và test code

Ở Chương 2, bạn đã học cách quản lý hạ tầng, và ở Chương 3, bạn đã học cách quản lý ứng dụng. Trong quá trình đó, bạn viết code bằng nhiều công cụ, gồm Node.js, Kubernetes và OpenTofu. Bạn đã làm gì với toàn bộ code đó? Nó chỉ nằm trên máy của bạn thôi sao? Nếu vậy thì ổn khi đang học, khi bạn là người duy nhất động vào code, nhưng phần lớn việc phát triển phần mềm là môn thể thao đồng team, nghĩa là bạn cần tìm cách giải quyết các vấn đề sau:

- **Truy cập code**: Mọi developer trong team cần cách truy cập cùng một code, và khi họ thay đổi nó, bạn cần cách merge các thay đổi lại.
- **Tự động hóa**: Để tiết kiệm thời gian và bảo đảm nhất quán trong team, bạn cần cách tự động hóa các thao tác phổ biến như tải dependency, build code và đóng gói code.
- **Tính đúng đắn**: Làm cho code của riêng mình chạy được đã khó, nhưng khi nhiều người cùng sửa, bạn cần tìm cách ngăn một dòng bug không dứt.

Để giải các vấn đề này, các công ty hiện đại dùng những công cụ sau:

- Version control
- Build system
- Automated testing

Chương này đi sâu vào từng công cụ. Bạn sẽ làm các ví dụ lưu code bằng Git và GitHub, dùng npm quản lý build và dependency, và viết automated test cho code Node.js và OpenTofu. Hãy bắt đầu với version control.

## Version Control

*Hệ thống version control* (VCS) là công cụ cho phép bạn lưu mã nguồn, chia sẻ với team, tích hợp công việc của mọi người và theo dõi thay đổi theo thời gian. Nó là phần trung tâm của mọi quy trình software delivery hiện đại. Và chẳng có gì mới mẻ: 25 năm trước, dùng version control là mục số 1 trong [Joel test](https://oreil.ly/2ne8A) (bài kiểm tra nhanh để đánh giá chất lượng một team phần mềm), và hệ thống version control đầu tiên được phát triển khoảng 50 năm trước.

Có nhiều lựa chọn cho version control, gồm Apache Subversion, Perforce, Mercurial, và cái phổ biến nhất hiện nay, Git ([danh sách đầy đủ](https://oreil.ly/5aj2c)). Cũng có vài lựa chọn để host Git, gồm GitHub, GitLab và Bitbucket ([danh sách đầy đủ](https://oreil.ly/8DVRZ)). Trong số này, GitHub phổ biến nhất. Trong mục này, bạn sẽ lấy code đã làm xuyên suốt cuốn sách, biến nó thành Git repo, push repo đó lên GitHub, rồi học các pattern để dùng version control hiệu quả.

> **Cần biết Git và GitHub để làm tiếp!**
>
> Nhiều ví dụ trong phần còn lại của sách cần Git và GitHub. Nếu chưa biết dùng các công cụ này, hãy làm tutorial ["Learn Git and GitHub in 15 Minutes"](https://oreil.ly/2aPOo) trên website của sách để học mọi thứ cần cho cuốn sách, gồm những điều cơ bản về commit, branch, merge, pull request, v.v.

Hãy bắt đầu bằng việc biến code của bạn thành Git repo.

### Ví dụ: Biến code thành Git repo

Vào thư mục bạn đã dùng để làm các code mẫu của sách, và biến nó thành Git repo bằng cách chạy `git init`:

```bash
$ cd fundamentals-of-devops
$ git init
Initialized empty Git repository in /fundamentals-of-devops/.git/
```

Tiếp theo, thêm file *.gitignore* với nội dung như Ví dụ 4-1.

**Ví dụ 4-1. File gitignore (**[***.gitignore***](https://github.com/brikis98/devops-book/blob/1.0.0/.gitignore)**)**

❶ `*.tfstate*`

❷ `.terraform`

❸ `*.key`

❹ `*.zip`

❺ `node_modules`

File *.gitignore* chỉ định các file bạn *không* muốn Git theo dõi:

❶ OpenTofu state *không* nên được check in vào version control. Bạn sẽ biết vì sao, và cách lưu file state đúng đắn, ở Chương 5.

❷ Thư mục *.terraform* được OpenTofu dùng làm thư mục nháp.

❸ Các ví dụ Ansible ở chương trước lưu SSH private key trong file *.key*. Đây là secret, nên không được lưu trong version control (bạn sẽ tìm hiểu ở Chương 8).

❹ Module `lambda` ở Chương 3 tự động tạo file ZIP. Build artifact không nên lưu trong version control.

❺ Thư mục *node_modules* là nơi Node.js tải dependency, như bạn sẽ thấy ở phần sau của chương.

Nên commit file *.gitignore* trước để bảo đảm bạn không vô tình commit các file khác không thuộc về version control:

```bash
$ git add .gitignore
$ git commit -m "Add .gitignore"
```

Xong rồi, giờ bạn có thể commit phần code còn lại:

```bash
$ git add .
$ git commit -m "Example code for first few chapters"
```

Code giờ nằm trong Git repo trên máy local. Bước tiếp theo là push nó lên GitHub để bạn cộng tác với đồng team.

### Ví dụ: Lưu code trên GitHub

Để lưu code trên GitHub, làm theo các bước sau:

1. Nếu chưa có tài khoản GitHub, [đăng ký ngay](https://github.com/signup) (miễn phí).
2. [Authenticate với GitHub trong terminal](https://oreil.ly/96UO0).
3. [Tạo repo private mới trên GitHub](https://oreil.ly/98SJr).
4. Thêm repo GitHub mới làm *remote* trong Git repo local:

```bash
$ git remote add origin https://github.com/<USERNAME>/<REPO>.git
```

5. Push branch `main` của Git repo local lên GitHub:

```bash
$ git push origin main
```

Ở các chương sau, bạn sẽ dùng GitHub như phần trung tâm của quy trình software delivery, gồm dùng nó để cộng tác với thành viên khác, chạy automated test, thực hiện automated deployment, v.v. Nhưng trước hết, hãy bàn về các pattern để dùng version control hiệu quả.

### Khuyến nghị về Version Control

Giờ code của bạn đã ở trong version control, hãy đi qua các mẹo sau về cách dùng version control hiệu quả:

- Luôn dùng version control.
- Viết commit message tốt.
- Commit sớm và thường xuyên.
- Dùng quy trình code review.
- Bảo vệ code của bạn.

#### Luôn dùng version control

Khuyến nghị quan trọng nhất về version control là hãy dùng nó.

> **Điểm cốt lõi 1**
>
> Luôn quản lý code bằng hệ thống version control.

Dùng version control rất dễ, rẻ hoặc miễn phí, và lợi ích cho software engineering cực kỳ lớn. Nếu bạn viết code, luôn lưu code đó trong version control. Không ngoại lệ.

#### Viết commit message tốt

Commit message rất quan trọng. Khi cố tìm nguyên nhân một bug hay sự cố, hoặc nhìn chằm chằm vào một đoạn code khó hiểu, `git log` và `git blame` có thể là bạn thân nhất — nhưng chỉ khi commit message được viết tốt. Commit message tốt gồm hai thành phần:

- **Tóm tắt**: Dòng đầu của message nên là tóm tắt ngắn về thay đổi (dưới 50 ký tự).
- **Bối cảnh**: Nếu thay đổi nhỏ nhặt, một dòng tóm tắt có thể đủ. Với bất cứ thứ gì lớn hơn, thêm một dòng mới rồi cung cấp thêm thông tin giúp người viết code sau này (kể cả chính bạn trong tương lai!) hiểu bối cảnh.[1] Đặc biệt, tập trung vào *cái gì* và *vì sao*, là bối cảnh không thể có được chỉ bằng đọc code, hơn là *làm thế nào*, vốn nên rõ ràng từ chính code.

Đây là ví dụ một commit message như vậy:

```text
Fix bug with search auto complete

A more detailed explanation of the fix, if necessary. Provide
additional context that isn't obvious from reading the code.
- Use bullet points
- If appropriate

Fixes #123. Jira #456.
```

Chỉ cần thêm hai thành phần đơn giản này, tóm tắt và bối cảnh, commit message của bạn sẽ tốt hơn đáng kể. Nếu tuân thủ được hai quy tắc này đều đặn, bạn có thể nâng tầm commit message hơn nữa bằng cách làm theo hướng dẫn trong ["How to Write a Good Commit Message"](https://cbea.ms/git-commit), và với các dự án và team đặc biệt lớn, bạn cũng có thể cân nhắc áp dụng [Conventional Commits.](https://conventionalcommits.org/)

#### Commit sớm và thường xuyên

Một trong những chìa khóa để trở thành lập trình viên hiệu quả hơn là học cách lấy một vấn đề lớn và chia thành các phần nhỏ, dễ quản lý. Hóa ra, một trong những chìa khóa để dùng version control hiệu quả hơn là học cách chia thay đổi lớn thành các commit nhỏ, thường xuyên. Hãy hướng tới hai lý tưởng:

- **Atomic commit**: Mỗi commit nên làm đúng một tác vụ nhỏ, tương đối tự chứa. Bạn phải mô tả được tác vụ đó trong một câu ngắn — thuận tiện là bạn có thể dùng luôn làm tóm tắt commit message. Nếu không gói được mọi thứ trong một câu, commit có lẽ đang làm quá nhiều việc cùng lúc và nên được chia thành nhiều commit.
- **Atomic pull request**: Mỗi pull request (PR) nên làm đúng một tác vụ nhỏ, tương đối tự chứa. Một PR có thể chứa nhiều commit, nên phạm vi tự nhiên lớn hơn một commit, nhưng nó vẫn nên là một tập thay đổi *cohesive*: tức các thay đổi đi với nhau một cách tự nhiên và logic. Nếu thấy PR chứa danh sách các thay đổi ít liên quan, đó thường là dấu hiệu nên chia thành nhiều PR. Ví dụ kinh điển là PR chứa một tính năng mới, một bug fix, và refactor cả mớ code. Để code sạch hơn lúc bạn tìm thấy (quy tắc Boy Scout) là rất hay, nhưng PR này thực ra nên là ba PR riêng: một cho bug fix, một cho refactor và một cho tính năng mới.

Atomic commit và PR là lý tưởng, và đôi khi bạn sẽ không đạt được, nhưng luôn nên cố hướng tới, vì chúng mang lại một số lợi ích:

- **Lịch sử Git hữu ích hơn**: Khi lướt lịch sử Git, commit và PR làm một tác vụ dễ hiểu hơn những cái làm nhiều việc.
- **Code review dễ hơn**: Review các thay đổi nhỏ, tự chứa thì dễ. Review PR khổng lồ với hàng nghìn dòng thay đổi không liên quan thì khó.
- **Mô hình tư duy sạch hơn**: Để làm việc theo đơn vị atomic, bạn thường phải chia nhỏ công việc từ trước. Điều này thường tạo ra mô hình tư duy sạch hơn và cuối cùng là kết quả tốt hơn.
- **Lưới an toàn vững hơn**: Ở mức cơ bản, commit thường xuyên hơn giảm rủi ro mất dữ liệu. Ví dụ, nếu commit (và push) mỗi giờ, bạn không bao giờ mất quá một giờ công việc (ví dụ do vô tình xóa thư mục hoặc ổ cứng chết). Ở mức cao hơn, commit thường xuyên giúp việc khám phá hướng mới trong code an toàn hơn. Ví dụ, bạn có thể bắt đầu một refactor lớn và giữa chừng nhận ra mình đi sai hướng. Nếu dọc đường đã tạo các commit nhỏ, revert về bất kỳ điểm trước đó rất dễ, còn nếu không, bạn phải làm việc khó hơn là tự tay hoàn tác nhiều bước.
- **Tích hợp thường xuyên hơn**: Như bạn sẽ thấy ở Chương 5, một trong những chìa khóa để làm việc hiệu quả theo team là tích hợp thay đổi với nhau đều đặn, và việc này dễ hơn nếu mọi người đều commit nhỏ, thường xuyên.

> **Tự tay thực hành**
>
> Commit và commit message ban đầu lộn xộn là bình thường. Thường bạn không biết cách chia một thứ thành các phần atomic nhỏ hơn cho tới khi đã làm xong toàn bộ. Không sao cả! Hãy học cách quay lại dọn dẹp bằng cách amend commit, squash commit và rebase (xem ["Rewriting History in Git"](https://oreil.ly/wpAAO)).

#### Dùng quy trình code review

> *Mỗi trang trong cuốn sách này đều được một biên tập viên kiểm tra. Vì sao? Vì dù bạn là người viết thông minh nhất, giỏi nhất, kinh nghiệm nhất, bạn vẫn không thể tự hiệu đính bài của mình. Bạn ở quá gần các khái niệm, và đã lăn lộn câu chữ trong đầu lâu đến mức không thể đặt mình vào vị trí người nghe chúng lần đầu. Viết code cũng không khác. Thực ra, nếu không thể viết văn mà không có sự xem xét độc lập, thì chắc chắn cũng không thể viết code trong cô lập; code phải đúng đến từng chi tiết nhỏ nhất, lại còn bao gồm văn xuôi cho con người đọc nữa!*
>
> —Jason Cohen trong *Making Software: What Really Works, and Why We Believe It*, Andy Oram và Greg Wilson biên tập (O'Reilly)

Cho người khác review code của bạn là cách rất hiệu quả để bắt bug, giảm tỷ lệ lỗi tới 50%–80%.[2] Code review cũng là cơ chế hiệu quả để lan tỏa kiến thức, văn hóa, đào tạo và ý thức sở hữu trong toàn team. Code review có thể thực hiện theo vài cách:

- **Bắt buộc quy trình PR**: Bạn có thể bắt buộc mọi thay đổi phải qua PR (bạn sẽ thấy cách làm ở "Bảo vệ code của bạn"), để maintainer của mỗi repo review bất đồng bộ từng thay đổi trước khi được merge.
- **Dùng pair programming**: Trong *pair programming*, hai lập trình viên làm việc trên một máy. Một người là driver, chịu trách nhiệm viết code, người kia là observer, chịu trách nhiệm review code và nghĩ về chương trình ở mức cao hơn. Kết quả hơi giống một quy trình code review liên tục. Một số công ty dùng pair programming cho mọi việc viết code, số khác dùng khi cần (ví dụ cho tác vụ phức tạp hoặc đào tạo người mới).
- **Dùng formal inspection**: *Formal inspection* là buổi họp code review trực tiếp, nơi tác giả trình bày code cho team, và mọi người cùng đi qua code từng dòng một. Bạn không thể soi kỹ đến mức này cho mọi dòng code, nhưng với các phần mission-critical, đây có thể là cách hiệu quả để bắt bug và đưa mọi người về cùng một hiểu biết.

Dù chọn quy trình code review nào, bạn nên định nghĩa trước hướng dẫn code review, để có một quy trình nhất quán và lặp lại được trong cả team. Mọi người sẽ biết cần tìm những gì (ví dụ automated test), những gì *không* cần tìm (ví dụ format code, vốn nên được tự động hóa), và cách truyền đạt phản hồi hiệu quả. Để tham khảo, xem [Code Review Guidelines của Google](https://oreil.ly/GE-MC).

#### Bảo vệ code của bạn

Với nhiều công ty ngày nay, code bạn viết là tài sản quan trọng nhất — công thức bí mật của bạn. Hơn nữa, nó cũng là tài sản rất nhạy cảm. Nếu ai đó lén đưa được code độc hại vào codebase, hậu quả có thể tàn khốc, vì nó sẽ vượt qua phần lớn các lớp bảo vệ bạn đã đặt ra. Vì vậy, bạn nên cân nhắc bật các biện pháp bảo mật sau để bảo vệ code:

- **Signed commit**: Git cho phép bạn dùng lệnh `git config` để đặt username và email thành bất kỳ giá trị nào, nên bạn có thể tạo commit giả mạo là người khác! May mắn là phần lớn VCS host cho phép bạn bắt buộc *signed commit*, dùng chữ ký mật mã (chủ đề bạn sẽ tìm hiểu ở Chương 8) để xác thực danh tính người dùng. Để dùng tính năng này, bạn tạo một khóa GNU Privacy Guard (GPG) hoặc SSH, gồm cặp public key và private key, rồi (a) cấu hình [Git client local dùng private key để ký commit](https://oreil.ly/F7XjO) và (b) upload public key lên VCS host, để nó dùng key đó xác thực chữ ký của bạn ([hướng dẫn mẫu cho GitHub](https://oreil.ly/szqKI)). Sau đó bạn bật xác minh chữ ký commit trong repo ([hướng dẫn mẫu cho GitHub](https://oreil.ly/OOvPW)), và VCS host sẽ từ chối commit không có chữ ký hợp lệ.
- **Branch protection**: Phần lớn VCS host cho phép bạn bật *branch protection*, áp đặt một số yêu cầu trước khi code được push lên một số branch. Ví dụ, bạn có thể dùng [protected branch của GitHub](https://oreil.ly/dyC81) để yêu cầu mọi thay đổi code lên branch `main` phải (a) được gửi qua PR, (b) các PR đó được ít nhất *n* developer khác review, và (c) một số kiểm tra nhất định, như security scan, phải qua trước khi PR được merge. Như vậy, dù kẻ tấn công chiếm được một tài khoản developer của bạn, họ vẫn không thể merge code vào `main` mà không qua một mức soi xét nào đó.

Giờ bạn đã biết cách dùng hệ thống version control để giúp mọi người trong team làm việc trên cùng code, bước tiếp theo là bảo đảm mọi người làm việc trên code đó theo cùng một cách. Bạn muốn biên dịch code theo cùng cách, chạy code theo cùng cách, và dùng cùng dependency. Đây là lúc build system có ích, và là trọng tâm của mục tiếp theo.

## Build System

Phần lớn dự án phần mềm dùng *build system* để tự động hóa các thao tác quan trọng, như biên dịch code, tải dependency, đóng gói ứng dụng và chạy automated test. Build system phục vụ hai đối tượng: các developer trong team, những người chạy các bước build khi phát triển local, và nhiều script, chạy các bước build như một phần của việc tự động hóa quy trình software delivery.

> **Điểm cốt lõi 2**
>
> Dùng build system để ghi lại, dưới dạng code, các thao tác và kiến thức quan trọng của dự án theo cách cả developer lẫn công cụ tự động đều dùng được.

Thực tế là với phần lớn dự án phần mềm, bạn không thể *không* có build system. Hoặc bạn dùng build system có sẵn, hoặc rốt cuộc bạn tự tạo ra cái của mình từ ad hoc script, băng keo và hồ dán. Tôi khuyên chọn cách đầu.

Có nhiều công cụ build có sẵn ([danh sách đầy đủ](https://oreil.ly/jjYeY)). Một số ban đầu được thiết kế cho một ngôn ngữ lập trình hoặc framework cụ thể — ví dụ Rake cho Ruby, Gradle cho Java, và npm cho JavaScript (Node.js). Một số công cụ build phần lớn không phụ thuộc ngôn ngữ, như Bazel, Just, và ông tổ của mọi build system, Make.

Thường thì công cụ chuyên cho ngôn ngữ sẽ cho trải nghiệm tốt nhất với ngôn ngữ đó; tôi chỉ chọn những cái không phụ thuộc ngôn ngữ như Bazel trong trường hợp cụ thể, như các team khổng lồ dùng hàng chục ngôn ngữ trong một repo. Trong cuốn sách này, vì ứng dụng mẫu bạn dùng ở các chương trước là JavaScript (Node.js), hãy thử npm, như mục tiếp theo.

### Ví dụ: Cấu hình build bằng npm

> **Code ví dụ**
>
> Nhắc lại, bạn có thể tìm mọi ví dụ code trong [repo trên GitHub](https://github.com/brikis98/devops-book) của sách.

Hãy thiết lập npm làm build system cho ứng dụng Node.js mẫu bạn đã dùng xuyên suốt sách. Vào thư mục bạn đã tạo để chạy các ví dụ trong sách, và tạo thư mục con mới cho chương này cùng ứng dụng mẫu:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch4/sample-app
$ cd ch4/sample-app
```

Copy file *app.js* bạn thấy lần đầu ở Chương 1 vào thư mục *sample-app*:

```bash
$ cp ../../ch1/sample-app/app.js .
```

Tiếp theo, bảo đảm bạn đã cài Node.js, thứ cũng cài npm cho bạn. Để dùng npm làm build system, trước tiên bạn phải cấu hình build trong file *package.json*. Bạn có thể tạo file này bằng tay, hoặc để npm sinh khung phiên bản đầu cho bạn bằng cách chạy `npm init`:

```bash
$ npm init
```

npm sẽ hỏi tên package, version, mô tả, v.v. Bạn có thể nhập dữ liệu tùy ý, hoặc nhấn Enter để nhận giá trị mặc định. Khi xong, bạn sẽ có file *package.json* trông tương tự Ví dụ 4-2.

**Ví dụ 4-2. File build npm được sinh ra (**[***ch4/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app/package.json)**)**

```json
{
  "name": "sample-app",
  "version": "0.0.1",
  "description": "Sample app for 'Fundamentals of DevOps and Software Delivery'",
  "scripts": {
    "test": "echo \"Error: no test specified\" && exit 1"
  }
}
```

Phần lớn file build này là metadata về dự án. Phần cần chú ý là object `scripts`. npm có các [lệnh tích hợp](https://oreil.ly/bWKV1), như `npm install`, `npm start` và `npm test`. Tất cả đều có hành vi mặc định, nhưng bạn có thể ghi đè các lệnh này, và thêm lệnh tùy chỉnh bằng cách cập nhật block `scripts`. Bạn sẽ thấy cách ghi đè lệnh `test` trong block `scripts` ở phần sau của chương, nhưng hiện tại, cập nhật block `scripts` với lệnh `start`, định nghĩa cách khởi động ứng dụng, như Ví dụ 4-3.

**Ví dụ 4-3. Thêm lệnh start vào block scripts (**[***ch4/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app/package.json)**)**

```json
"scripts": {
  "start": "node app.js"
}
```

Giờ bạn có thể dùng lệnh `npm start` để chạy ứng dụng:

```bash
$ npm start

> sample-app@0.0.1 start
> node app.js

Listening on port 8080
```

Dùng được `npm start` thay cho `node app.js` có vẻ chẳng được gì nhiều, nhưng khác biệt là `npm start` là một *quy ước được biết rộng rãi*. Phần lớn developer (con người) và công cụ (tự động hóa) quen với Node.js và npm đều biết thử `npm start`. Ngược lại, chạy `node app.js` chỉ mình bạn biết, và tuy có vẻ hiển nhiên khi cả ứng dụng chỉ gồm một file *app.js*, nó sẽ không hiển nhiên nếu ứng dụng phình lên hàng nghìn file nguồn. Bạn có thể ghi lệnh khởi động trong README, nhưng tài liệu dễ lỗi thời hơn code trong build system, thứ team bạn chạy đều đặn.

Dĩ nhiên, `start` không phải lệnh duy nhất bạn thêm. Ý tưởng là thêm mọi thao tác phổ biến của dự án vào build. Ví dụ, ở Chương 3, bạn đã tạo *Dockerfile* để đóng gói ứng dụng thành Docker image, và để build Docker image đó cho nhiều CPU architecture (ví dụ `arm64`, `amd64`), bạn phải dùng lệnh `docker buildx` khá phức tạp. Đây là thứ rất nên ghi lại trong build.

Trước tiên, tạo *Dockerfile* với nội dung như Ví dụ 4-4.

**Ví dụ 4-4. Dockerfile cho ứng dụng (**[***ch4/sample-app/Dockerfile***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app/Dockerfile)**)**

```dockerfile
FROM node:21.7

WORKDIR /home/node/app
COPY *.json .  ❶
COPY *.js .  ❷
EXPOSE 8080

USER node

CMD ["npm", "start"]  ❸
```

File này giống hệt *Dockerfile* bạn tạo ở Chương 3, trừ ba thay đổi:

❶ Copy mọi file *.json*, gồm *package.json*, vào Docker image.

❷ Copy mọi file *.js*, gồm *app.js*, vào Docker image.

❸ Dùng `npm start` để khởi động ứng dụng, thay vì hardcode `node app.js`. Như vậy, nếu sau này bạn đổi cách chạy ứng dụng — bạn sẽ làm thế ở phần sau của chương — thứ duy nhất cần cập nhật là *package.json*.

Thứ hai, tạo script tên *build-docker-image.sh* với nội dung như Ví dụ 4-5.

**Ví dụ 4-5. Script build Docker image (**[***ch4/sample-app/build-docker-image.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app/build-docker-image.sh)**)**

```bash
#!/usr/bin/env bash

set -e
```

❶

```bash
name=$(npm pkg get name | tr -d '"')
version=$(npm pkg get version | tr -d '"')
```

❷

```bash
docker buildx build \
  --platform=linux/amd64,linux/arm64 \
  --load \
  -t "$name:$version" \
  .
```

Script này làm như sau:

❶ Dùng `npm pkg get` để đọc giá trị `name` và `version` từ *package.json*. Điều này bảo đảm *package.json* là nơi duy nhất bạn quản lý tên và version của ứng dụng.

❷ Chạy cùng lệnh `docker buildx` như trước, đặt tên và version Docker image bằng các giá trị ở ❶.

Tiếp theo, cho script quyền thực thi:

```bash
$ chmod u+x build-docker-image.sh
```

Cuối cùng, thêm lệnh `dockerize` vào block `scripts` trong *package.json* để thực thi *build-docker-image.sh*, như Ví dụ 4-6.

**Ví dụ 4-6. Thêm lệnh `dockerize` (**[***ch4/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app/package.json)**)**

```json
"scripts": {
  "start": "node app.js",
  "dockerize": "./build-docker-image.sh"
}
```

Giờ, thay vì cố nhớ ra một lệnh `docker buildx` dài và bí hiểm, thành viên trong team có thể chạy `npm run dockerize` (lưu ý bạn cần `npm run dockerize` chứ không chỉ `npm dockerize`, vì `dockerize` là lệnh tùy chỉnh, không phải lệnh tích hợp sẵn trong npm):

```bash
$ npm run dockerize
```

Giờ bạn đã biết cách dùng build system để tự động hóa workflow, hãy nói về một trách nhiệm then chốt khác của phần lớn build system: quản lý dependency.

### Quản lý Dependency

Phần lớn dự án phần mềm dựa vào nhiều *dependency* — các gói phần mềm và thư viện khác mà code của bạn dùng. Có nhiều loại dependency:

- **Code trong cùng repo**: Bạn có thể chia code trong một repo thành nhiều module và cho các module này phụ thuộc lẫn nhau. Điều này cho phép phát triển từng phần codebase một cách cô lập, có thể với các team riêng cho từng phần.
- **Code ở repo khác**: Công ty của bạn có thể lưu code trên nhiều repo. Điều này cho độ cô lập cao hơn giữa các phần của phần mềm và giúp các team riêng dễ nhận sở hữu từng phần hơn. Thông thường, khi repo A phụ thuộc code ở repo B, bạn phụ thuộc vào một *version* cụ thể của B. Version này có thể ứng với một Git tag cụ thể, hoặc có thể phụ thuộc một *artifact* có version được publish từ repo đó (ví dụ file JAR cho Java hay Gem cho Ruby).
- **Code open source**: Có lẽ loại dependency phổ biến nhất hiện nay là code open source. [2024 Open Source Security and Risk Analysis Report](https://oreil.ly/xH9J5) cho thấy 96% codebase dựa vào open source và 70% toàn bộ code trong các codebase đó có nguồn gốc open source! Code open source hầu như luôn nằm ở repo riêng, nên một lần nữa, bạn thường phụ thuộc vào một version cụ thể của code đó.

Dù dependency loại nào, điểm chung là bạn dùng dependency để tận dụng công sức của người khác. Nếu muốn tận dụng tối đa, đừng bao giờ copy và paste dependency vào codebase. Nếu copy và paste một dependency, bạn gặp nhiều vấn đề:

- **Transitive dependency**: Copy và paste một dependency thì dễ, nhưng nếu dependency đó có dependency riêng, và các dependency đó lại có dependency, cứ thế (gọi chung là *transitive dependency*), thì copy và paste trở nên khó khăn.
- **Cập nhật**: Để có các bản cập nhật sau này, bạn phải copy và paste code mới, và transitive dependency mới, đồng thời bảo đảm không mất các thay đổi mà thành viên trong team đã làm.
- **Private API**: Bạn có thể rốt cuộc dùng private API (vì truy cập được các file đó ở local) thay vì các public API thực sự được thiết kế để dùng, dẫn tới hành vi không mong đợi và khiến việc cập nhật còn khó hơn.
- **Làm phình repo**: Mỗi dependency bạn copy vào VCS khiến nó lớn hơn và chậm hơn.

Cách tốt hơn để dùng dependency là dùng *công cụ dependency management*. Phần lớn build system tích hợp sẵn công cụ quản lý dependency. Thông thường, bạn định nghĩa dependency dưới dạng code trong cấu hình build, gồm version của dependency bạn dùng, và công cụ quản lý dependency chịu trách nhiệm tải dependency đó, cùng mọi transitive dependency, và làm cho code của bạn dùng được tất cả.

> **Điểm cốt lõi 3**
>
> Dùng công cụ dependency management để kéo dependency về — đừng copy và paste.

Hãy thử một ví dụ với ứng dụng Node.js mẫu và npm.

### Ví dụ: Thêm dependency trong npm

Cho tới giờ, ứng dụng Node.js mẫu bạn dùng chưa có dependency nào ngoài thư viện chuẩn `http` tích hợp sẵn trong Node.js. Dù có thể xây web app theo cách này, cách phổ biến hơn là dùng web framework. Ví dụ, [Express](https://expressjs.com/) là web framework phổ biến cho Node.js. Để dùng nó, bạn có thể chạy:

```bash
$ npm install express --save
```

Nếu nhìn vào *package.json*, giờ bạn sẽ thấy phần `dependencies` mới, như Ví dụ 4-7.

**Ví dụ 4-7. Dependency do npm quản lý (**[***ch4/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express/package.json)**)**

```json
"dependencies": {
  "express": "^4.19.2"
}
```

Bạn cũng sẽ thấy hai thay đổi khác trong thư mục chứa file *package.json*:

- ***node_modules***: Đây là thư mục nháp nơi npm tải dependency. Thư mục này nên nằm trong file *.gitignore* để bạn *không* check nó vào version control. Thay vào đó, mỗi khi ai đó checkout repo lần đầu, họ chạy `npm install`, và npm tự động cài mọi dependency họ cần.
- ***package-lock.json***: Đây là *dependency lock file*, ghi lại *chính xác* các dependency đã cài. Điều này hữu ích vì trong *package.json*, bạn có thể chỉ định một *version range* thay vì một version cụ thể để cài. Ví dụ, bạn có thể nhận thấy `npm install` đặt version của Express là `^4.19.2`. Lưu ý dấu mũ (`^`) ở đầu; đây gọi là *caret version range*, cho phép npm cài bất kỳ version Express nào từ 4.19.2 trở lên (nên 4.20.0 được, nhưng 5.0.0 thì không). Nếu không có dependency lock file, mỗi lần chạy `npm install`, bạn có thể nhận một version Express khác. Có lock file, bạn nhận đúng version Express định nghĩa trong đó, giúp bảo đảm build *reproducible* trên mọi environment.

Giờ Express đã được cài, bạn có thể viết lại code trong *app.js* để dùng framework Express, như Ví dụ 4-8.

**Ví dụ 4-8. Ứng dụng mẫu viết lại bằng Express (**[***ch4/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express/app.js)**)**

```javascript
const express = require('express');

const app = express();
const port = process.env.PORT || 8080;

app.get('/', (req, res) => {
  res.send('Hello, World!');
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
```

Ứng dụng này lắng nghe trên port 8080 và trả về `Hello, World!` như trước, nhưng vì bạn dùng framework, việc phát triển code này thành ứng dụng thật sẽ dễ hơn nhiều nhờ tận dụng mọi tính năng tích hợp trong Express (ví dụ routing, templating, xử lý lỗi, middleware và bảo mật). Bạn sẽ sớm thấy ví dụ.

Giờ ứng dụng đã có dependency, bạn cần thêm một bước: cập nhật *Dockerfile* để cài dependency, như Ví dụ 4-9.

**Ví dụ 4-9. Cài dependency (**[***ch4/sample-app/Dockerfile***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express/Dockerfile)**)**

```dockerfile
COPY *.json .
RUN npm ci --only=production  ❶
COPY *.js .
```

Bạn chỉ thay đổi một chỗ trong *Dockerfile*:

❶ Chạy `npm ci`, tương tự `npm install`, chỉ khác là nó được thiết kế để làm *clean install*, xóa mọi dependency đã cài trước đó rồi cài lại từ đầu dựa trên *package-lock.json*. Lệnh báo lỗi nếu có dependency nào định nghĩa trong *package.json* không khớp với *package-lock.json*. Lệnh này dành cho các môi trường tự động, nơi bạn muốn build reproducible. Cũng lưu ý cờ `--only=production` bảo npm chỉ cài dependency production. Bạn có thể có block `devDependencies` trong *package.json* để định nghĩa các dependency chỉ dùng ở môi trường dev (ví dụ công cụ cho automated testing, như bạn sẽ thấy ngay sau đây), và không cần làm phình Docker image bằng các dependency đó.

Kiểm tra mọi thứ hoạt động bằng cách build Docker image và chạy nó:

```bash
$ npm run dockerize
$ docker run -p 8080:8080 -it --init sample-app:0.0.1
Example app listening on port 8080
```

Nếu mở *http://localhost:8080*, bạn sẽ thấy "Hello, World!" Chúc mừng, giờ bạn đang quản lý dependency bằng npm!

> **Tự tay thực hành**
>
> Để tránh đưa vào quá nhiều công cụ mới, tôi dùng npm làm build system trong chương này, vì nó đi kèm Node.js. Tuy nhiên, với production, bạn có thể muốn thử một build system hiện đại và vững hơn, như Yarn, Turborepo hoặc Lerna ([danh sách đầy đủ](https://oreil.ly/R1Gv6)).

Giờ bạn đã thấy hệ thống version control cho phép các thành viên trong team làm việc trên cùng code, và build system cho phép họ làm việc theo cùng cách, hãy chuyển sang một trong những công cụ quan trọng nhất giúp team bạn hoàn thành công việc nhanh: automated test.

## Automated Testing

Lập trình có thể đáng sợ. Một trong những cái giá ít được nhận thức của technical debt là tác động tâm lý lên developer. Hàng nghìn lập trình viên ngoài kia sợ làm công việc của mình. Có lẽ bạn là một trong số đó.

Bạn nhận báo cáo bug lúc ba giờ sáng và sau khi mò mẫm, khoanh vùng được nó ở một mớ spaghetti code rối rắm. Không có tài liệu. Developer viết code ban đầu không còn làm ở công ty. Bạn không hiểu code đang làm gì. Bạn không biết hết những chỗ nó được dùng. Thứ bạn đang có đây là *legacy code*.

> *Legacy code. Cụm từ này gieo sự ghê tởm vào tim lập trình viên. Nó gợi hình ảnh lội bì bõm qua đầm lầy mù mịt cây cối chằng chịt, dưới chân là đỉa, trên đầu là ruồi chích. Nó gợi mùi của bùn, nhớt, tù đọng và rác rưởi. Dù niềm vui lập trình ban đầu của chúng ta có thể mãnh liệt, nỗi khổ khi đối phó với legacy code thường đủ để dập tắt ngọn lửa đó.*
>
> —Michael Feathers, *Working Effectively with Legacy Code* (Pearson)

Legacy code thật đáng sợ. Bạn sợ vì vẫn còn vết sẹo từ lần cố sửa một bug mà lòi ra thêm ba cái, từ thay đổi "nhỏ nhặt" mất hai tháng, và từ một chỉnh sửa hiệu năng tí hon làm sập cả hệ thống và khiến mọi đồng nghiệp nổi đóa. Nên giờ bạn sợ chính codebase của mình.

May mắn là có giải pháp: *automated testing*. Ý tưởng là viết *test code* để kiểm chứng rằng *production code* hoạt động đúng như bạn mong đợi. Lý do chính để viết automated test không phải là test chứng minh code đúng (chúng không làm được) hay bạn sẽ bắt hết bug bằng test (không đâu), mà là một bộ automated test tốt cho bạn sự tự tin để thay đổi nhanh.

Từ khóa là *tự tin*: test mang lại lợi ích tâm lý nhiều không kém lợi ích kỹ thuật. Nếu có bộ test tốt, bạn không phải giữ state của cả chương trình trong đầu. Bạn không phải lo làm hỏng code của người khác. Bạn không phải lặp đi lặp lại việc test thủ công nhàm chán, dễ sai. Bạn chỉ chạy một lệnh test và nhận phản hồi nhanh về việc code có hoạt động không.

> **Điểm cốt lõi 4**
>
> Dùng automated test để cho team sự tự tin thay đổi nhanh.

Năm 2008, tôi vừa bắt đầu làm software engineer ở TripAdvisor, và việc đầu tiên, quản lý bảo tôi thêm một tùy chọn sắp xếp mới vào trang web liệt kê mọi khách sạn trong một thành phố. Có vẻ là việc dễ, và tôi đã hoàn thành và đẩy lên production ngay tuần đầu. Đúng ngày code mới lên sóng, tôi ở văn phòng quản lý cho buổi one-on-one đầu tiên, và kể với ông ấy đã xong việc. Ông ấy hào hứng muốn xem, nên tôi nhìn ông vào trang danh sách khách sạn Paris, chọn tùy chọn sắp xếp mới, và chờ. Và chờ. Và chờ. Mất gần hai tiếng trang mới tải xong. Hoặc có lẽ là hai phút. Khó mà biết được khi bạn đang vã mồ hôi và tự hỏi có bị sa thải ngay tuần đầu đi làm không.

Tối đó muộn — rất muộn — tôi mới phát hiện ra code sắp xếp của mình gọi một function mà bên dưới thực hiện hai lời gọi database. Tôi gọi function này trong các phép so sánh khi sắp xếp, và vì sắp xếp `n` phần tử cần khoảng `n log n` phép so sánh, với `n = 2,000` cho thành phố như Paris, tính ra khoảng *40.000 lời gọi database cho một lần tải trang*.

Hôm đó tôi không bị sa thải. Công ty tốt nhận ra rằng những sự cố như vậy không do một người gây ra mà do lỗi hệ thống, và họ dùng các sự cố này để cải thiện công cụ và quy trình. Ví dụ, công cụ nào có thể bắt vấn đề này trước khi nó lên production? Hay quy trình nào ta có thể đặt ra để giảm thiệt hại từ những vấn đề như vậy nếu chúng lên được production? Ở Chương 5, bạn sẽ học cách continuous integration, canary deployment và feature toggle giúp trả lời các câu hỏi này.

Đây cũng là cơ hội để tôi tiến bộ với tư cách developer. Tôi đã test thủ công tính năng sắp xếp, nhưng không viết automated test nào. Kết quả là tôi suýt nung chảy database của chúng tôi. Từ trải nghiệm đó, tôi học về mọi loại automated test:

- **Compiler**: Nếu dùng ngôn ngữ static typing (ví dụ Java, Scala, Go, TypeScript), bạn có thể biên dịch code để phát hiện lỗi cú pháp và lỗi kiểu. Nếu dùng ngôn ngữ dynamic typing (ví dụ Ruby, Python, JavaScript), bạn có thể cho code đi qua interpreter để phát hiện lỗi cú pháp.
- **Static analysis/linting**: Đây là công cụ đọc và kiểm tra code *tĩnh* — tức không thực thi nó — để tự động phát hiện vấn đề tiềm ẩn. Ví dụ có ShellCheck cho Bash, ESLint cho JavaScript và Terrascan cho OpenTofu ([danh sách đầy đủ](https://oreil.ly/8aZU6)).
- **Policy test**: Vài năm gần đây, *công cụ policy-as-code* trở nên phổ biến hơn như một cách định nghĩa và áp đặt chính sách công ty cùng quy định pháp lý bằng code. Ví dụ: Open Policy Agent (OPA) và Sentinel ([danh sách đầy đủ](https://oreil.ly/2PZFz)). Nhiều công cụ trong số này dựa trên static analysis, ngoại trừ việc chúng cho bạn ngôn ngữ linh hoạt để định nghĩa loại quy tắc muốn kiểm tra. Một số dựa vào plan testing, như mô tả tiếp theo.
- **Plan test**: Trong khi static analysis là cách test code mà hoàn toàn không thực thi, *plan testing* là cách thực thi một phần code. Việc này thường chỉ áp dụng cho công cụ sinh được *execution plan*, như OpenTofu, có lệnh `plan` hiển thị những thay đổi code sẽ thực hiện lên hạ tầng mà không thực sự làm chúng, tức là chạy mọi thao tác đọc của code nhưng không chạy thao tác ghi nào. Bạn có thể viết automated test trên loại plan output này bằng các công cụ như OPA và Terratest ([danh sách đầy đủ](https://oreil.ly/7FizN)).
- **Unit test**: Đây là loại test đầu tiên thực thi code đầy đủ. Unit test chỉ thực thi một unit duy nhất của code. Định nghĩa "unit" tùy ngôn ngữ lập trình, nhưng thường là một phần nhỏ của code, như một function hay một class. Bạn thường *mock* mọi dependency bên ngoài unit đó (ví dụ database, service khác, filesystem), để test chỉ thực thi đúng unit cần xét. Nếu tôi đã viết unit test cho code sắp xếp ở TripAdvisor, tôi sẽ phải mock database, và có lẽ đã nhận ra code của mình gọi database bao nhiêu lần, bắt được bug trước khi nó lên production. Một số ngôn ngữ tích hợp sẵn công cụ unit test, như package `testing` của Go và framework `unittest` của Python, còn ngôn ngữ khác dựa vào công cụ bên thứ ba, như JUnit cho Java và Jest cho JavaScript ([danh sách đầy đủ](https://oreil.ly/DsLbj)).
- **Integration test**: Chỉ vì bạn đã test một unit cô lập và nó chạy được không có nghĩa nhiều unit sẽ chạy được khi ghép lại. Đó là lúc integration testing vào cuộc. Ở đây, bạn test nhiều unit của code (ví dụ nhiều function hoặc class), thường kết hợp dependency thật (ví dụ database) và dependency mock (ví dụ một remote service giả).
- **End-to-end (E2E) test**: Các test này kiểm chứng toàn bộ sản phẩm hoạt động như một thể thống nhất. Bạn chạy ứng dụng, mọi service khác bạn phụ thuộc, mọi database và cache, v.v., rồi test tất cả cùng nhau. Chúng thường trùng với ý tưởng *acceptance test*, kiểm chứng sản phẩm hoạt động từ góc nhìn người dùng hoặc khách hàng. Nếu tôi đã tạo E2E test cho code sắp xếp ở TripAdvisor, có lẽ tôi đã nhận thấy test chạy rất lâu trên các thành phố lớn và bắt được bug lúc đó.
- **Performance test**: Phần lớn unit test, integration test và E2E test kiểm chứng tính đúng đắn của hệ thống trong điều kiện lý tưởng: một người dùng, tải hệ thống thấp, không có lỗi. Performance test kiểm chứng độ ổn định và khả năng phản hồi của hệ thống khi đối mặt tải nặng và lỗi. Nếu tôi đã tạo performance test cho code sắp xếp ở TripAdvisor, sẽ thấy rõ thay đổi của tôi làm hiệu năng suy giảm nghiêm trọng.

Automated test là cách bạn chống lại nỗi sợ. Là cách bạn chống lại legacy code. Thực tế, trong chính cuốn sách tôi trích ở trên, Michael Feathers viết: "Với tôi, legacy code đơn giản là code không có test." Tôi không biết bạn thế nào, nhưng tôi không muốn đổ thêm legacy code vào thế giới này, vậy nghĩa là đã đến lúc viết vài test!

### Ví dụ: Thêm automated test cho ứng dụng Node.js

Nhìn lại code ứng dụng Node.js mẫu ở Ví dụ 4-8 và tự hỏi: làm sao bạn biết code này thực sự hoạt động? Cho tới giờ, cách bạn trả lời câu hỏi đó là qua *manual testing* (test thủ công), bằng cách tự chạy ứng dụng với `npm start` và kiểm tra URL trong trình duyệt. Cách này ổn với ứng dụng nhỏ, đơn giản, nhưng khi ứng dụng lớn lên (hàng trăm URL cần kiểm tra) và team lớn lên (hàng trăm developer thay đổi), test thủ công sẽ quá tốn thời gian và dễ sai.

Với automated testing, bạn viết code thực hiện các bước test thay bạn, tận dụng khả năng của máy tính để thực hiện các kiểm tra này nhanh và đáng tin cậy hơn con người. Hãy thêm một E2E test cho ứng dụng mẫu — một test gửi request HTTP tới ứng dụng và kiểm tra response. Để làm vậy, trước tiên bạn cần tách *app.js* thành hai phần: một phần cấu hình ứng dụng, và một phần cho ứng dụng lắng nghe trên port. Điều đó giúp bạn dễ viết automated test cho phần cấu hình ứng dụng hơn, và chạy các test đó đồng thời mà không phải lo gặp lỗi do cùng cố lắng nghe trên một port.

Ví dụ 4-10 cho thấy cách cập nhật *app.js* để chỉ cấu hình ứng dụng Express.

**Ví dụ 4-10. Cập nhật *app.js* để chỉ cấu hình ứng dụng (**[***ch4/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/app.js)**)**

```javascript
const express = require('express');

const app = express();

app.get('/', (req, res) => {
  res.send('Hello, World!');
});

module.exports = app;
```

Tiếp theo, tạo file mới tên *server.js* import code từ *app.js* và cho nó lắng nghe trên port, như Ví dụ 4-11.

**Ví dụ 4-11. Tạo *server.js* để lắng nghe trên port (**[***ch4/sample-app/server.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/server.js)**)**

```javascript
const app = require('./app');

const port = process.env.PORT || 8080;

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
```

Nhớ cập nhật lệnh `start` trong *package.json* để giờ dùng *server.js* thay vì *app.js*, như Ví dụ 4-12.

**Ví dụ 4-12. Cập nhật lệnh start (**[***ch4/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/package.json)**)**

```json
"start": "node server.js",
```

Tiếp theo, bạn cần cài một số thư viện testing, gồm [Jest](https://jestjs.io/) làm testing framework và [SuperTest](https://oreil.ly/Gppv9) làm thư viện test ứng dụng HTTP. Dùng `npm install` để thêm các dependency này, nhưng lần này dùng cờ `--save-dev` để lưu làm dev dependency. Như vậy, chúng sẽ có khi phát triển (nơi bạn chạy test), nhưng không bị đóng gói vào ứng dụng cho production (nơi bạn không chạy test).

```bash
$ npm install --save-dev jest supertest
```

Lệnh này cập nhật *package.json* với phần `devDependencies` mới, như Ví dụ 4-13.

**Ví dụ 4-13. Dev dependency (**[***ch4/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/package.json)**)**

```json
{
  "devDependencies": {
    "jest": "^29.7.0",
    "supertest": "^7.0.0"
  }
}
```

Tiếp theo, cập nhật lệnh `test` trong *package.json* để chạy Jest, như Ví dụ 4-14.

**Ví dụ 4-14. Cập nhật lệnh test để chạy Jest (**[***ch4/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/package.json)**)**

```json
"scripts": {
  "test": "jest --verbose"
}
```

Cuối cùng, bạn có thể thêm test trong file mới tên *app.test.js*, như Ví dụ 4-15.

**Ví dụ 4-15. Thêm automated test cho ứng dụng (**[***ch4/sample-app/app.test.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/app.test.js)**)**

```javascript
const request = require('supertest');
const app = require('./app');  ❶

describe('Test the app', () => {  ❷
  test('Get / should return Hello, World!', async () => {  ❸
    const response = await request(app).get('/');  ❹
    expect(response.statusCode).toBe(200);  ❺
    expect(response.text).toBe('Hello, World!');  ❻
  });
});
```

Test này hoạt động như sau:

❶ Import code ứng dụng từ *app.js*.

❷ Dùng function `describe` để nhóm nhiều test lại.

❸ Dùng function `test` để định nghĩa từng test.

❹ Dùng thư viện SuperTest (import dưới tên `request`) để khởi động ứng dụng và gửi request HTTP GET tới URL "/".

❺ Dùng *matcher* của `expect` để kiểm tra status code của response là 200 OK.

❻ Dùng `expect` để kiểm tra response body là đoạn text `Hello, World!`.

Dùng `npm test` để chạy test này:

```bash
$ npm test

 PASS  ./app.test.js
  Test the app
    ✓ Get / should return Hello, World! (12 ms)

Tests:       1 passed, 1 total
Time:        0.308 s, estimated 1 s
```

Test qua! Và chỉ mất 0,308 giây, nhanh hơn rất nhiều so với bất kỳ test thủ công nào bạn có thể làm. Mà đó mới chỉ là một test; chênh lệch tốc độ test còn tăng khi bạn thêm nhiều test. Ví dụ, thêm endpoint thứ hai vào *app.js* như Ví dụ 4-16.

**Ví dụ 4-16. Thêm endpoint thứ hai vào *app.js* (**[***ch4/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/app.js)**)**

```javascript
app.get('/name/:name', (req, res) => {
  res.send(`Hello, ${req.params.name}!`);
});
```

Khi bạn vào `/name/xxx`, endpoint này sẽ trả về text `Hello, xxx!` Bên dưới, điều này hoạt động được vì cú pháp `/name/:name` bảo Express tách phần `:name` của path và cung cấp nó qua `req.params.name`. Test bằng cách chạy `npm start`, mở http://localhost:8080/name/Bob, và bạn sẽ thấy:

```text
Hello, Bob!
```

Cập nhật *app.test.js* để thêm test cho endpoint mới này, như Ví dụ 4-17.

**Ví dụ 4-17. Thêm automated test cho endpoint mới (**[***ch4/sample-app/app.test.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/app.test.js)**)**

```javascript
test('Get /name/Bob should return Hello, Bob!', async () => {
  const response = await request(app).get('/name/Bob');
  expect(response.statusCode).toBe(200);
  expect(response.text).toBe('Hello, Bob!');
});
```

Test này tự động hóa việc kiểm tra `/name/Bob` bạn vừa làm thủ công. Chạy lại test:

```bash
$ npm test

 PASS  ./app.test.js
  Test the app
    ✓ Get / should return Hello, World! (13 ms)
    ✓ Get /name/Bob should return Hello, Bob! (5 ms)

Tests:       2 passed, 2 total
Time:        0.339 s, estimated 1 s
```

Tuyệt, giờ bạn đã có test cho cả hai endpoint, và các test này chạy chỉ trong 0,339 giây. Tuy nhiên, có một bug nghiêm trọng — một lỗ hổng bảo mật — ẩn trong endpoint thứ hai. Để thấy nó, chạy `npm start` thêm lần nữa và thử mở URL sau:

http://localhost:8080/name/%3Cscript%3Ealert(%22hi%22)%3C%2Fscript%3E

Bạn sẽ thấy thứ gì đó giống Hình 4-1.

![Hình 4-1. Một ví dụ về injection attack](images/04-how-to-version-build-and-test-your-code/fig-01.png)

*Hình 4-1. Một ví dụ về injection attack*

Đây là ví dụ về *injection attack* (một trong những kiểu tấn công phổ biến nhất theo [OWASP Top Ten](https://oreil.ly/mgOEU)), trong đó người dùng đưa code độc hại vào input, và ứng dụng của bạn rốt cuộc thực thi code đó. Cụ thể, đây là tấn công injection kiểu *cross-site scripting* (XSS), trong đó code độc hại được chèn là một thẻ `<script>` (được URL encode, nên bạn thấy các ký tự lạ như `%3C` và `%2F`) thực thi code JavaScript. Code nó thực thi là `alert("hi")`, vô hại, nhưng đã có thể tệ hơn nhiều, như [lỗ hổng XSS năm 2014 của eBay](https://oreil.ly/afUsl) cho phép hacker chiếm quyền truy cập tài khoản người bán và đánh cắp thông tin thanh toán.

Cách ngăn injection attack là *sanitize* mọi dữ liệu do người dùng cung cấp bằng cách loại bỏ các ký tự không an toàn. Ký tự nào "không an toàn" tùy vào cách bạn định dùng dữ liệu đó. Ví dụ, nếu dùng trong query tới database, bạn cần loại các ký tự đặc thù của *Structured Query Language* (SQL), chủ đề bạn sẽ tìm hiểu ở Chương 9. Nếu dùng dữ liệu đó trong HTML, như ở ứng dụng Node.js mẫu, bạn cần escape các ký tự đặc thù của HTML, như dấu ngoặc nhọn (`<` và `>`).

Một cách hay để sửa bug này là viết automated test cho nó trước, chỉ định output (đã escape) mong đợi, rồi làm trên code cài đặt cho tới khi test đó qua. Đây gọi là *test-driven development*, chủ đề bạn sẽ tìm hiểu thêm ở phần sau của chương. Cập nhật *app.test.js* với test mới, như Ví dụ 4-18.

**Ví dụ 4-18. Thêm test cho việc sanitize (**[***ch4/sample-app/app.test.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/app.test.js)**)**

```javascript
const maliciousUrl = '/name/%3Cscript%3Ealert("hi")%3C%2Fscript%3E';
const sanitizedHtml = 'Hello, &lt;script&gt;alert(&#34;hi&#34;)&lt;/script&gt;!'

test('Get /name should sanitize its input', async () => {
  const response = await request(app).get(maliciousUrl);
  expect(response.statusCode).toBe(200);
  expect(response.text).toBe(sanitizedHtml);
});
```

Bạn thấy test này chạy URL độc hại ở trên và mong đợi HTML kết quả được sanitize hoàn toàn. Chạy lại test:

```text
$ npm test

 FAIL  ./app.test.js
  Test the app
    ✓ Get / should return Hello, World! (13 ms)
    ✓ Get /name/Bob should return Hello, Bob! (3 ms)
    ✕ Get /name should sanitize its input (3 ms)

  ● Test the app › Get /name should sanitize its input

    expect(received).toBe(expected) // Object.is equality

    Expected: "Hello, &lt;script&gt;alert(&#34;hi&#34;)&lt;/script&gt;!"
    Received: "Hello, <script>alert(\"hi\")</script>!"

      32 |     const response = await request(app).get(maliciousUrl);
      33 |     expect(response.statusCode).toBe(200);
    > 34 |     expect(response.text).toBe(sanitizedHtml);
         |                           ^

      at Object.toBe (app.test.js:34:27)

Tests:       1 failed, 2 passed, 3 total
Time:        0.254 s, estimated 1 s
```

Như dự đoán, test thất bại, vì code hiện tại không sanitize input của người dùng. Giờ bạn có thể làm trên code cài đặt cho tới khi test qua. Cách tốt nhất để sanitize input là dùng các thư viện đã được tôi luyện qua thực chiến để làm thay bạn. Để sanitize HTML, phần lớn *thư viện HTML templating* sẽ tự động sanitize input. Express hoạt động với [một số thư viện HTML templating](https://oreil.ly/dyls4), gồm Pug, Mustache và Embedded JavaScript (EJS). Hãy thử EJS. Trước tiên, dùng `npm install` để cài EJS:

```bash
$ npm install --save ejs
```

Thứ hai, cập nhật *app.js* để dùng EJS làm template engine, như Ví dụ 4-19.

**Ví dụ 4-19. Cấu hình ứng dụng Express dùng EJS (**[***ch4/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/app.js)**)**

```javascript
const app = express();
app.set('view engine', 'ejs');
```

Thứ ba, cập nhật endpoint mới trong *app.js* như Ví dụ 4-20.

**Ví dụ 4-20. Render một EJS template (**[***ch4/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/app.js)**)**

```javascript
app.get('/name/:name', (req, res) => {
  res.render('hello', {name: req.params.name});
});
```

Code này render một EJS template tên `hello`, truyền cho nó tham số `:name`. Tạo EJS template này tại *views/hello.ejs*, với nội dung như Ví dụ 4-21.

**Ví dụ 4-21. EJS template `hello` (**[***ch4/sample-app/views/hello.ejs***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/views/hello.ejs)**)**

```text
Hello, <%= name %>!
```

Trong EJS, cú pháp `<%= xxx %>` render giá trị của `xxx` đồng thời tự động sanitize các ký tự HTML. Lưu ý bạn cũng cần cập nhật *Dockerfile* để copy thư mục *views* vào Docker image, như Ví dụ 4-22:

**Ví dụ 4-22. Copy thư mục *views* (**[***ch4/sample-app/Dockerfile***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/sample-app-express-with-tests/Dockerfile)**)**

```dockerfile
COPY *.js .
COPY views views
```

Để kiểm tra EJS template hoạt động, chạy test thêm lần nữa:

```bash
$ npm test

 PASS  ./app.test.js
  Test the app
    ✓ Get / should return Hello, World! (15 ms)
    ✓ Get /name/Bob should return Hello, Bob! (7 ms)
    ✓ Get /name should sanitize its input (2 ms)
Tests:       3 passed, 3 total
Time:        0.32 s, estimated 1 s
```

Chúc mừng, giờ mọi test đều qua! Và các test này chỉ mất 0,32 giây, nhanh hơn nhiều so với việc bạn test thủ công ba endpoint đó.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Thử tạo các loại automated test khác cho ứng dụng Node.js (ví dụ static analysis, unit test, performance test); [Tài liệu học Chương 4](https://oreil.ly/ZsCCM) có thể giúp ích.
> - Thêm cờ `--coverage` vào lệnh `jest` để bật *code coverage*, cho bạn thấy tỷ lệ code được automated test thực thi. Nếu chỉ, chẳng hạn, 20%, bạn có thể tin bộ test của mình đến đâu?

Quy trình bạn vừa đi qua là ví dụ hay về cách viết code điển hình khi có một bộ automated test tốt để dựa vào. Bạn thay đổi, chạy lại test, thay đổi tiếp, chạy lại test, cứ thế, thêm test mới khi cần. Qua mỗi vòng lặp, bộ test dần tốt hơn, bạn ngày càng tự tin vào code, và đi được nhanh hơn nữa.

> **Điểm cốt lõi 5**
>
> Automated testing giúp bạn làm việc năng suất hơn khi viết code nhờ cung cấp vòng phản hồi nhanh: thay đổi, chạy test, thay đổi tiếp, chạy lại test, cứ thế.

Vòng phản hồi nhanh là phần lớn của phương pháp DevOps, và là phần lớn của việc làm lập trình viên năng suất hơn. Điều này không chỉ giúp bạn năng suất hơn khi sửa bug sanitize HTML, mà còn cho phép bạn có sẵn một *regression test* ngăn bug đó quay lại. Đây là cú hích năng suất *cực lớn* thường bị bỏ qua.

> **Điểm cốt lõi 6**
>
> Automated testing cũng giúp bạn năng suất hơn trong tương lai. Bạn tiết kiệm được rất nhiều thời gian vì *không* phải sửa bug, do test đã ngăn các bug đó lọt qua ngay từ đầu.

Mọi lợi ích của automated testing áp dụng không chỉ cho application code mà cả infrastructure code. Hãy thử ở mục tiếp theo.

### Ví dụ: Thêm automated test cho code OpenTofu

Làm ví dụ về infrastructure testing, hãy thêm một E2E test bằng [lệnh](https://oreil.ly/BE9zL) [`test`](https://oreil.ly/BE9zL) [tích hợp sẵn của OpenTofu](https://oreil.ly/BE9zL) cho OpenTofu module `lambda-sample` bạn đã tạo ở Chương 3. Copy nguyên module đó vào thư mục mới cho chương này:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch4/tofu/live
$ cp -r ch3/tofu/live/lambda-sample ch4/tofu/live
$ cd ch4/tofu/live/lambda-sample
```

Repo code mẫu của sách có module tên `test-endpoint` trong thư mục *ch4/tofu/modules/test-endpoint* có thể gửi request HTTP tới endpoint bạn chỉ định. Bạn có thể dùng module này để test `lambda-sample`, gửi request HTTP tới function URL và kiểm tra có nhận được response mong đợi không.

Tạo file tên *deploy.tftest.hcl* với nội dung như Ví dụ 4-23.

**Ví dụ 4-23. OpenTofu test (**[***ch4/tofu/live/lambda-sample/deploy.tftest.hcl***](https://github.com/brikis98/devops-book/blob/1.0.0/ch4/tofu/live/lambda-sample/deploy.tftest.hcl)**)**

```hcl
run "deploy" {  ❶
  command = apply
}

run "validate" {  ❷
  command = apply

  module {  ❸
    source  = "brikis98/devops/book//modules/test-endpoint"
    version = "1.0.0"
  }

  variables {  ❹
    endpoint = run.deploy.function_url
  }

  assert {  ❺
    condition     = data.http.test_endpoint.status_code == 200
    error_message = "Unexpected status: ${data.http.test_endpoint.status_code}"
  }

  assert {  ❻
    condition     = data.http.test_endpoint.response_body == "Hello, World!"
    error_message = "Unexpected body: ${data.http.test_endpoint.response_body}"
  }
}
```

Các test này nằm trong file có đuôi *.tftest.hcl*, dùng cùng ngôn ngữ (HCL) như code OpenTofu, và gồm các block `run` được thực thi tuần tự:

❶ Block `run` đầu tiên chạy `apply` trên chính module `lambda-sample`.

❷ Block `run` thứ hai cũng chạy `apply`, nhưng lần này trên module `test-endpoint` ở ❸, rồi đến các assertion ở ❺ và ❻.

❸ Block `module` bảo block `run` chạy `apply` trên module `test-endpoint` từ repo code mẫu của sách.

❹ Đọc output function URL của Lambda từ module `lambda-sample` và truyền làm input variable `endpoint` cho module `test-endpoint`.

❺ Block `assert` dùng để kiểm tra code có hoạt động như mong đợi không. Block `assert` đầu kiểm tra request HTTP của module `test-endpoint` nhận status code 200 OK.

❻ Block `assert` thứ hai kiểm tra request HTTP của module `test-endpoint` nhận response body là text `Hello, World!`.

Để chạy test này, authenticate với AWS rồi chạy `tofu init` và `tofu test` (các test này chạy mất vài phút, hãy kiên nhẫn):

```text
$ tofu init
$ tofu test
deploy.tftest.hcl... fail
  run "deploy"... pass
  run "validate"... fail
╷
│ Error: Test assertion failed
│
│   on deploy.tftest.hcl line 23, in run "validate":
│   23: condition = data.http.test_endpoint.response_body == "Hello, World!"
│     ├────────────────
│     │ data.http.test_endpoint.response_body is "Fundamentals of DevOps!"
│
│ Unexpected body: Fundamentals of DevOps!
```

Ối, test thất bại. Đó là vì cuối Chương 3, bạn đã cập nhật Lambda function để trả về "Fundamentals of DevOps!" thay vì "Hello, World!" Tin tốt là test đã bắt được vấn đề này. Cập nhật *tofu/live/lambda-sample-app/src/index.js* để trả về "Hello, World!" rồi chạy lại test:

```bash
$ tofu init
$ tofu test
deploy.tftest.hcl... pass
  run "deploy"... pass
  run "validate"... pass

Success! 2 passed, 0 failed.
```

Chúc mừng, giờ bạn đã có automated test cho hạ tầng! Bên dưới, OpenTofu đã chạy `apply`, deploy các resource thật của bạn, kiểm chứng rằng chúng hoạt động như mong đợi, rồi ở cuối test, chạy `destroy` để dọn sạch mọi thứ. Với kiểu test này, bạn có thể tin tưởng ở mức hợp lý rằng module của mình tạo ra hạ tầng thật sự hoạt động.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Thêm các loại test khác cho code OpenTofu, như static analysis (Terrascan), policy enforcement (OPA) và integration test (Terratest).
> - Thêm một endpoint mới trong module `lambda` và thêm automated test mới để kiểm chứng endpoint hoạt động như mong đợi.

Giờ bạn đã thử vài ví dụ về automated test, hãy đi qua một số khuyến nghị để việc test hiệu quả hơn.

### Khuyến nghị về Testing

Gần như loại automated testing nào cũng hơn không có gì, nhưng một số pattern automated testing có xu hướng hiệu quả hơn những cái khác. Sau đây là khuyến nghị của tôi:

- Test pyramid
- Test cái gì
- Test-driven development (TDD)

Hãy đi qua từng cái.

#### Test pyramid

Một câu hỏi hay gặp là nên dùng cách test nào? Unit test? Integration test? E2E test? Câu trả lời là: kết hợp tất cả! Mỗi loại test bắt được những loại lỗi khác nhau, cùng điểm mạnh và điểm yếu khác nhau, tóm tắt ở Bảng 4-1.

**Bảng 4-1. So sánh các loại automated test**

|  | **Compiler** | **Static analysis** | **Policy test** | **Plan test** | **Unit test** | **Integration test** | **E2E test** |
|---|---|---|---|---|---|---|---|
| Lỗi cú pháp | **Xuất sắc** | **Xuất sắc** | **Tốt** | **Tốt** | **Tốt** | **Tốt** | **Tốt** |
| Lỗi kiểu | **Xuất sắc** | **Tốt** | **Tốt** | **Tốt** | **Tốt** | **Tốt** | **Tốt** |
| Lỗi compliance | **Trung bình** | **Tốt** | **Xuất sắc** | **Tốt** | **Tốt** | **Tốt** | **Tốt** |
| Chức năng của unit | **Kém** | **Kém** | **Kém** | **Trung bình** | **Xuất sắc** | **Tốt** | **Tốt** |
| Tương tác giữa các unit | **Kém** | **Kém** | **Kém** | **Kém** | **Kém** | **Xuất sắc** | **Tốt** |
| Chức năng hệ thống | **Kém** | **Kém** | **Kém** | **Kém** | **Kém** | **Kém** | **Xuất sắc** |
| Chức năng khi chịu tải | **Kém** | **Kém** | **Kém** | **Kém** | **Kém** | **Kém** | **Kém** |
| Tốc độ test | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Tốt** | **Tốt** (**a**) | **Trung bình** | **Kém** |
| Độ ổn định của test | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Tốt** | **Tốt** | **Trung bình** | **Kém** |
| Công viết test | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Tốt** | **Trung bình** | **Kém** |

**a** Unit test cho application code thường nhanh. Unit test cho infrastructure code thường chậm.

Cách duy nhất để tự tin code hoạt động như mong đợi là kết hợp nhiều loại test. Điều đó không có nghĩa bạn dùng mọi loại với tỷ lệ bằng nhau. Trong đa số trường hợp, bạn muốn tỷ lệ test tuân theo *test pyramid* (kim tự tháp test) ở Hình 4-2.

![Hình 4-2. Test pyramid](images/04-how-to-version-build-and-test-your-code/fig-02.png)

*Hình 4-2. Test pyramid*

Ý tưởng của test pyramid là khi đi lên cao trong kim tự tháp, chi phí và độ phức tạp của việc viết test, độ mong manh (brittleness) của test và thời gian chạy test đều tăng. Vì vậy, bạn thường muốn test nhiều nhất có thể bằng những loại test viết nhanh, chạy nhanh và ổn định, nghĩa là phần lớn việc test (đáy kim tự tháp) nên tận dụng compiler, static analysis, plan test, policy test và unit test. Sau đó bạn có số lượng integration test ít hơn (giữa kim tự tháp), và số lượng E2E test và performance test giá trị cao còn ít hơn nữa (đỉnh kim tự tháp).

Hơn nữa, bạn không phải thêm mọi loại test cùng lúc. Thay vào đó, chọn những cái đem lại hiệu quả cao nhất so với công bỏ ra và thêm chúng trước. Gần như test gì cũng hơn không. Nếu hiện giờ bạn chỉ thêm được static analysis hoặc unit test, thế vẫn hơn không có test. Hoặc có thể giá trị cao nhất trong trường hợp của bạn là một E2E test duy nhất kiểm chứng hệ thống thực sự hoạt động; đó cũng là điểm khởi đầu hoàn toàn ổn. Bắt đầu với thứ gì đó, bất cứ thứ gì đem lại giá trị, rồi dần dần thêm nhiều test hơn.

#### Test cái gì

Một câu hỏi hay gặp khác là nên test cái gì? Một số người theo chủ nghĩa thuần túy về testing tin rằng mọi dòng code đều phải được test và test phải đạt 100% code coverage. Tôi không nằm trong số đó.

Không nghi ngờ gì là test đem lại giá trị rất lớn. Nhưng chúng cũng có cái giá. Viết test, bảo trì chúng và bảo đảm chúng chạy nhanh, đáng tin cậy có thể tốn nhiều thời gian. Trong nhiều trường hợp, overhead này đáng. Trong một số trường hợp thì không. Trên thực tế, tôi thấy việc quyết định có nên đầu tư thêm automated test cho một phần code nào đó quy về việc liên tục đánh giá chiến lược testing và cân nhắc trade-off giữa các yếu tố sau:

- **Chi phí của bug**: Chi phí của bug càng cao, bạn càng nên đầu tư vào automated testing. Nếu bạn đang xây prototype nhiều khả năng sẽ vứt đi sau một tuần, chi phí bug thấp, và test không quan trọng lắm. Nếu bạn làm code xử lý thanh toán, quản lý dữ liệu người dùng hoặc liên quan bảo mật, chi phí bug cao, và automated test quan trọng hơn.
- **Khả năng xảy ra bug**: Khả năng xảy ra bug càng cao, bạn càng nên đầu tư vào automated testing. Nói chung, codebase càng lớn và càng nhiều người làm trên nó, khả năng có bug càng cao. Để scale, bạn sẽ phải đầu tư nhiều hơn vào testing.
- **Chi phí testing**: Chi phí testing càng thấp, bạn càng nên đầu tư vào automated testing. Với phần lớn ngôn ngữ và công cụ, thiết lập unit test rất dễ, test chạy rất nhanh, và cải thiện chất lượng cùng tính đúng đắn của code cao đến mức đầu tư vào unit test gần như luôn đáng. Ngược lại, integration test, E2E test và performance test lần lượt ngày càng tốn kém hơn để thiết lập, nên bạn cần cân nhắc kỹ hơn nên đầu tư bao nhiêu vào chúng.
- **Chi phí của việc không có test**: Có thể lạc trong phân tích cost/benefit và kết luận test không đáng. Nhiều công ty làm đúng như vậy. Nhưng bạn phải nhớ điều này cũng có cái giá: nỗi sợ. Khi làm việc trong codebase không có test, bạn rốt cuộc có một đám developer sợ thay đổi. Vậy nếu mỗi lần thêm tính năng mới hay deploy thứ gì lên production, bạn thấy team do dự và chùn chân, thì bạn đang trả giá cao cho việc không có test. Trong những trường hợp đó, chi phí của automated test có thể thấp hơn chi phí có một team Dev bị tê liệt.

Một yếu tố ảnh hưởng cả chi phí viết test lẫn lợi ích thu được là *khi nào* bạn viết chúng. Cố thêm test vài năm sau khi viết code thường tốn hơn và lợi ít hơn. Thêm test một ngày sau khi viết code thường rẻ hơn và lợi nhiều hơn. Và hóa ra, thêm test *trước* khi viết code có thể là lựa chọn chi phí thấp nhất và lợi nhất, như bàn tiếp theo.

#### Test-driven development

Chỉ riêng việc cố viết test cho code đã buộc bạn lùi lại và hỏi vài câu quan trọng: Cấu trúc code thế nào để test được? Tôi có những dependency nào? Các trường hợp sử dụng phổ biến là gì? Các corner case là gì?

Nếu code khó test, đó hầu như luôn là dấu hiệu nó cần refactor vì cả những lý do khác. Ví dụ, nếu code khó test vì dùng nhiều biến global, thì code đó cũng nhiều khả năng khó hiểu, khó bảo trì và khó tái sử dụng. Hoặc nếu code khó test vì có nhiều tương tác phức tạp với dependency, thì code nhiều khả năng bị tightly coupled quá mức và sẽ khó thay đổi.

Nói cách khác, test không chỉ giúp bạn viết code đúng mà còn đem lại phản hồi dẫn tới thiết kế tốt hơn. Bạn hưởng lợi nhiều nhất từ phản hồi này nếu viết test code *trước* khi viết code cài đặt. Đây gọi là *test-driven development* (TDD). Cách làm như sau:

1. Thêm placeholder cho chức năng mới (ví dụ function signature), vừa đủ để code biên dịch được, chưa phải cài đặt đầy đủ.
2. Thêm test cho chức năng mới.
3. Chạy mọi test. Test mới phải thất bại (luôn nên kiểm tra rằng test *có thể* thất bại, và khi thất bại, bạn nhận được thông báo lỗi rõ ràng), còn mọi test khác phải qua.
4. Cài đặt chức năng mới.
5. Chạy lại test. Giờ mọi thứ phải qua.
6. Refactor code cho tới khi có thiết kế sạch, chạy lại test đều đặn để kiểm tra mọi thứ vẫn hoạt động.

Một trong những hệ quả bất ngờ của TDD là thiết kế code *tự nổi lên* từ chu trình test-code-test lặp đi lặp lại. Không có TDD, bạn thường rốt cuộc ship thiết kế đầu tiên mình nghĩ ra. Có TDD, chính hành động tìm cách viết test buộc bạn lặp lại trên thiết kế, và thường ship được thứ hiệu quả hơn.

Thực tế, TDD không chỉ ảnh hưởng đến thiết kế các phần nhỏ của code mà cả thiết kế toàn hệ thống. Một số người thực hành TDD chỉ dùng TDD để viết unit test trước, nhưng bạn cũng có thể dùng TDD với integration test, E2E test và performance test. Nghĩ về integration test từ trước buộc bạn cân nhắc các phần của hệ thống giao tiếp với nhau ra sao. Nghĩ về E2E test từ trước buộc bạn tính kỹ cách deploy mọi thứ. Nghĩ về performance test từ trước buộc bạn nghĩ xem bottleneck nằm đâu và cần thu thập metric nào để nhận diện chúng.

Bị buộc phải nghĩ kỹ mọi thứ từ trước, chỉ vì bạn cố viết test trước, có thể tác động tích cực sâu sắc đến thiết kế cuối cùng. Nếu tôi dùng TDD để viết code sắp xếp ở TripAdvisor, tôi sẽ viết test trước, nhận ra code của mình phụ thuộc database, và điều đó sẽ dẫn tới một thiết kế khác ngăn được bug trước khi tôi viết một dòng code cài đặt nào. Nếu muốn xem thêm ví dụ về cách TDD dẫn tới code tốt hơn, xem [tài liệu đọc đề xuất cho Chương 4](https://oreil.ly/4kkCs).

Cũng đáng nhắc rằng viết test trước làm tăng khả năng bạn có test coverage kỹ lưỡng, vì nó buộc bạn viết code tăng dần. Viết test có thể tẻ nhạt, nên dễ hơn nếu mỗi lần chỉ viết vài cái: viết vài test rồi một ít cài đặt, rồi thêm vài test, rồi thêm ít cài đặt, cứ thế. Kém hiệu quả hơn là dành nhiều tuần viết hàng nghìn dòng code cài đặt rồi quay lại chạy marathon viết test case cho tất cả. Bạn sẽ chán và rốt cuộc có code coverage thấp hơn nhiều. Bạn cũng sẽ bỏ sót nhiều corner case vì quên các sắc thái của code cài đặt viết từ mấy tuần trước.

Lưu ý không phải kiểu viết code nào cũng hợp với TDD. Ví dụ, nếu bạn đang *exploratory coding*, khi chưa biết chính xác mình xây cái gì, mà chỉ đang khám phá không gian vấn đề bằng cách code và nghịch dữ liệu, TDD có thể không hợp. Nếu không biết kết quả mình tìm, bạn không thể viết test cho nó. Trong trường hợp đó, viết test ngay sau khi viết code vẫn có giá trị.

Ngoài ra, nếu bạn làm trên codebase sẵn có không có test nào (legacy codebase), bạn có thể cảm thấy TDD không áp dụng được vì việc phát triển đã xong. Tuy nhiên, bạn vẫn có thể dùng TDD cho mọi thay đổi trên codebase. Nó giống quy trình TDD tiêu chuẩn, nhưng thêm vài bước ở đầu:

1. Viết test cho chức năng bạn sắp sửa.
2. Chạy mọi test. Tất cả phải qua.
3. Dùng TDD tiêu chuẩn cho mọi chức năng mới hay thay đổi bạn sắp thực hiện.

Như vậy, bạn dần xây test coverage cho codebase, cụ thể ở những phần code bạn đang sửa. Mỗi test thêm cho chức năng sẵn có giúp bạn tự chứng minh mình thật sự hiểu code đó hoạt động thế nào, khiến việc bắt đầu thay đổi bớt đáng sợ; và mỗi test thêm cho chức năng mới đem lại mọi lợi ích tiêu chuẩn của TDD. Và khi xong, bạn để lại codebase ít nhất có vài test, khiến nó bớt đáng sợ — bớt giống legacy code — với developer kế tiếp.

TDD cũng hữu ích khi sửa bug. Nếu bạn tìm thấy bug trên production, nghĩa là không test nào bắt được vấn đề, nên cách hay để bắt đầu sửa là, bước đầu tiên, viết một test thất bại tái hiện bug (*test-driven bug fixing*), giống như bạn đã làm khi sửa bug sanitize HTML trong ứng dụng mẫu ở phần trước của chương. Test thất bại chứng tỏ bạn hiểu nguyên nhân bug, và sau khi sửa, để lại cho bạn một regression test ngăn bug quay lại.

> **Nhắc nhở: Commit code của bạn!**
>
> Trong khi làm chương này, có lẽ bạn đã thay đổi nhiều code trong thư mục *ch4*, gồm cập nhật *package.json* với các bước build và dependency, chuyển sang ứng dụng Express, và thêm automated test cho ứng dụng và code hạ tầng. Nếu chưa, hãy nhớ commit toàn bộ code này — đặc biệt các thay đổi trong thư mục *sample-app* và *tofu* — để không mất và có thể tiếp tục phát triển ở các chương sau.

## Kết luận

Giờ bạn đã tiến một bước lớn trong việc cho các thành viên trong team cộng tác trên code bằng cách làm theo sáu điểm cốt lõi của chương:

- Luôn quản lý code bằng hệ thống version control.
- Dùng build system để ghi lại, dưới dạng code, các thao tác và kiến thức quan trọng của dự án theo cách cả developer lẫn công cụ tự động đều dùng được.
- Dùng công cụ dependency management để kéo dependency về — đừng copy và paste.
- Dùng automated test để cho team sự tự tin thay đổi nhanh.
- Automated testing giúp bạn làm việc năng suất hơn khi viết code nhờ cung cấp vòng phản hồi nhanh: thay đổi, chạy test, thay đổi tiếp, chạy lại test, cứ thế.
- Automated testing cũng giúp bạn năng suất hơn trong tương lai. Bạn tiết kiệm được rất nhiều thời gian vì *không* phải sửa bug, do test đã ngăn các bug đó lọt qua ngay từ đầu.

Đây là tiến bộ tuyệt vời, nhưng chưa giải quyết trọn bài toán cộng tác. Bạn có hệ thống version control, nhưng nếu các team đi làm việc trên branch hàng tháng trời, việc merge công việc của họ lại trở nên khó. Bạn có automated test, nhưng developer không phải lúc nào cũng nhớ chạy, nên code hỏng vẫn lọt qua. Và bạn có build system tự động hóa một số thao tác, nhưng deployment phần lớn vẫn thủ công. Để cộng tác hiệu quả theo team, bạn không chỉ cần dùng version control, build system và automated test, mà còn cần kết hợp chúng theo một cách cụ thể, bằng hai thực hành software delivery. Đó là continuous integration và continuous delivery, và là trọng tâm của Chương 5.

**Chú thích**

[1] Một cách dễ để tạo commit message nhiều dòng là bỏ cờ `-m` khi chạy `git commit`, khiến Git mở một file trong text editor mặc định của bạn (xem [câu trả lời Stack Overflow này](https://oreil.ly/vCD7o) về cách cấu hình editor nào được dùng), và khi bạn sửa file đó rồi thoát, Git sẽ dùng nội dung file làm commit message.

[2] Xem "Software Defect-Removal Efficiency" của Capers Jones, *IEEE Computer*, tháng 4/1996; và *Handbook of Walkthroughs, Inspections, and Technical Reviews: Evaluating Programs, Projects, and Products* của Daniel P. Freedman và Gerald M. Weinberg, Dorset House.
