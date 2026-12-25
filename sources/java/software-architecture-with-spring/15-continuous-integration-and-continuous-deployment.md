# Chương 15. Continuous Integration và Continuous Deployment

Chương này giới thiệu **continuous integration và continuous deployment** (**CI/CD**) như những thực hành thiết yếu của phát triển phần mềm hiện đại, bởi ngay cả các kiến trúc phần mềm được thiết kế tốt nhất cũng cần cơ chế delivery hiệu quả để bảo đảm thay đổi được tích hợp trơn tru, test nhất quán và deploy đáng tin cậy. Chương mở đầu bằng việc nêu bật những thách thức của các mô hình phát triển truyền thống và giải thích cách CI/CD giải quyết chúng bằng việc tự động hóa các giai đoạn then chốt của quy trình release để cải thiện hiệu quả, sự cộng tác và chất lượng. Chương trình bày các nguyên tắc của CI/CD, như version control, build tự động và testing, đồng thời giải thích sự khác nhau giữa continuous delivery và continuous deployment.

Ngoài ra, chương hướng dẫn chi tiết cách hiện thực một CI/CD pipeline bằng Jenkins, gồm việc thiết lập cấu hình môi trường, tích hợp GitHub và container hóa bằng Docker. Bằng cách khám phá các component này, chương thiết lập một cách tiếp cận toàn diện để xây dựng các workflow CI/CD vững chắc, qua đó nâng cao độ tin cậy và tốc độ delivery phần mềm.

Chương này đề cập các nội dung sau:

- Tìm hiểu CI/CD
- Thiết lập môi trường và GitHub
- Xây dựng CI/CD pipeline với Jenkinsfile
- Thiết lập Jenkins và CI/CD pipeline

Đến cuối chương, bạn sẽ hiểu vững các thực hành CI/CD, cách xây dựng và tự động hóa pipeline delivery phần mềm bằng Jenkins, và cách quản lý hiệu quả các pipeline này để có deployment gọn gàng, đáng tin cậy trong môi trường phát triển hiện đại.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch15**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Tìm hiểu CI/CD

Trong phát triển phần mềm truyền thống, các team thường theo cách tiếp cận tuyến tính gọi là mô hình waterfall. Lập trình viên làm việc trên những khối code lớn trong thời gian dài trước khi tích hợp thay đổi của mình. Quy trình này thường dẫn đến integration hell (địa ngục tích hợp), khi việc merge thay đổi của các thành viên khác nhau gây ra conflict và trì hoãn. Ngoài ra, testing thường được thực hiện thủ công ở cuối chu trình phát triển, khiến khó phát hiện và xử lý vấn đề sớm.

Đầu những năm 2000, sự trỗi dậy của các phương pháp Agile và DevOps đã giải quyết những thách thức này bằng cách khuyến khích phát triển lặp và vòng phản hồi nhanh hơn. Sự chuyển dịch này dẫn đến sự ra đời của CI, giúp giảm thiểu vấn đề tích hợp nhờ cho phép merge và test code thường xuyên, tự động. Không lâu sau, CD và continuous deployment xuất hiện để tinh gọn các quy trình staging, release và production. Hãy khám phá các khái niệm và thực hành của CI/CD để hiểu rõ hơn ý nghĩa và tác động của chúng đối với workflow phát triển phần mềm.

### Khám phá CI/CD

CI/CD tập trung vào việc tự động hóa các giai đoạn then chốt của quy trình release phần mềm để tối ưu và tăng tốc phát triển. Trong một số ngữ cảnh, chữ *D* trong *CI/CD* cũng có thể hiểu là delivery. Khác biệt chính giữa *continuous delivery* và *continuous deployment* là cách thay đổi được release lên môi trường production. Với continuous delivery, thay đổi cần được phê duyệt thủ công trước khi được đưa lên production. Trái lại, continuous deployment cho phép thay đổi đi qua pipeline và vào production mà không cần bất kỳ can thiệp thủ công nào. *Hình 15.1* minh họa luồng của CI/CD pipeline.

![Hình 15.1. Luồng quy trình CI/CD](images/15-continuous-integration-and-continuous-deployment/fig-01.jpg)

*Hình 15.1. Luồng quy trình CI/CD*

Hãy làm rõ luồng CI/CD pipeline minh họa trong *Hình 15.1* bằng một use case về một công ty phát triển ứng dụng dựa trên microservices, dùng Jenkins cho CI/CD pipeline (Jenkins là công cụ tự động hóa mã nguồn mở được thiết kế để hỗ trợ các quy trình CI/CD bằng cách tự động hóa việc build, test và deploy các dự án phần mềm):

1. **Continuous integration**:
  1. Lập trình viên commit thay đổi lên một repository GitHub.
  2. GitHub kích hoạt Jenkins pipeline thông qua webhook đã thiết lập.
  3. Pipeline chạy unit test, kiểm tra chất lượng code bằng các công cụ như SonarQube và build Docker image cho service.
2. **Continuous delivery**:
  1. Sau khi build thành công, pipeline tự động deploy Docker image lên môi trường staging.
  2. Ở giai đoạn này, việc deploy lên production phải được kích hoạt thủ công sau khi phần mềm được xác nhận là hoạt động đúng như mong đợi.
3. **Continuous deployment**:
  1. Trong thiết lập continuous deployment, bước phê duyệt thủ công của continuous delivery được bỏ đi. Thay vào đó, khi các test ở staging đã pass, build được tự động deploy lên Kubernetes cho production. Nghĩa là các cập nhật lên môi trường production diễn ra mà không cần can thiệp thủ công nào.

Trong kịch bản này, Jenkins tối ưu toàn bộ CI/CD pipeline, hỗ trợ việc tích hợp, test và deploy code hiệu quả. Hãy xem xét các nguyên tắc cốt lõi của CI/CD để hiểu rõ hơn cách nó nâng cao vòng đời phát triển phần mềm.

#### Xem xét các nguyên tắc cốt lõi của CI/CD

Hiểu các nguyên tắc cốt lõi của CI/CD là điều thiết yếu để nâng cao hiệu quả vòng đời phát triển phần mềm. Những nguyên tắc căn bản này cải thiện workflow phát triển và deploy, giúp ta delivery phần mềm nhanh hơn và chất lượng cao hơn:

- **Source repository tập trung, có version**: Source repository tập trung giữ vai trò then chốt trong **source code management** (**SCM**). Nó chứa mọi file và script thiết yếu để tạo build, gồm mã nguồn ứng dụng, database schema, thư viện, file cấu hình và thông tin phiên bản. Ngoài ra, nó nên chứa cả test script và build automation script để tinh gọn quy trình phát triển.
- **Merge code và lặp thường xuyên, từng phần nhỏ**: Thực hiện các thay đổi nhỏ, đều đặn trên repository và merge chúng vào branch main giúp ngăn các conflict tiềm ẩn và đơn giản hóa việc debug. Tránh các commit lớn, thưa thớt, vốn có thể dẫn đến trễ hạn và rủi ro.
- **Build tự động và tự test**: Quy trình build nên được tự động hóa và chạy bằng một lệnh duy nhất, đóng gói ứng dụng và biên dịch các dependency của code. CI/CD pipeline phải có các test tự động khiến build fail nếu có bất kỳ test nào fail. Công cụ static analysis có thể giúp duy trì chất lượng code và tuân thủ bảo mật.
- **Môi trường test ổn định và nhất quán**: Code nên được test trong môi trường mô phỏng production. Không được test code mới trên môi trường live; thay vào đó, phải test trong các môi trường nhân bản để phát hiện vấn đề sớm và bảo đảm kết quả phản ánh điều kiện thực tế.
- **Cộng tác minh bạch và khả năng quan sát**: Mọi thành viên trong team nên được truy cập các build mới nhất, cập nhật của repository và log. Lịch sử phiên bản rõ ràng và trạng thái CI/CD theo thời gian thực giúp lập trình viên theo dõi tiến độ và nắm được các thay đổi.
- **Deployment đáng tin cậy, rủi ro thấp**: Deployment nên đáng tin cậy và trở thành việc thường lệ, giúp các team tự tin release bản cập nhật bất cứ lúc nào. Testing hiệu quả sẽ bắt được vấn đề trước khi lên production. Các deployment nhỏ, tăng dần làm giảm rủi ro sự cố quy mô lớn và đơn giản hóa rollback.

Tuân thủ các nguyên tắc CI/CD này có thể nâng cao chất lượng phần mềm, giảm thiểu lỗi và tối ưu quy trình delivery. Bây giờ, hãy xem lợi ích và thách thức của CI/CD.

#### Nhận biết lợi ích và thách thức của CI/CD

Bằng cách tự động hóa workflow từ tích hợp code đến deploy, CI/CD cho phép các team delivery bản cập nhật và tính năng mới thường xuyên và hiệu quả hơn. Cách tiếp cận này giúp phát hiện và xử lý vấn đề sớm, giảm thiểu downtime và cải thiện chất lượng phần mềm tổng thể. Dưới đây là một số lợi ích mà CI/CD mang lại:

1. **Chất lượng code cao hơn**: Các framework test tự động, như JUnit hay Selenium, bắt bug sớm, bảo đảm code base ổn định và đáng tin cậy hơn.
2. **Cộng tác tốt hơn**: CI/CD khuyến khích tích hợp code thường xuyên, thúc đẩy cộng tác và cải tiến liên tục giữa các lập trình viên.
3. **Giảm công sức thủ công**: Tự động hóa giảm các quy trình thủ công tốn thời gian, cho phép lập trình viên tập trung tạo tính năng mới thay vì làm các tác vụ lặp đi lặp lại.
4. **Rủi ro thấp hơn**: Các deployment nhỏ, tăng dần làm giảm khả năng xảy ra sự cố quy mô lớn, khiến rollback đơn giản và dễ quản lý hơn nếu có vấn đề.
5. **Minh bạch hơn**: CI/CD pipeline cung cấp khả năng quan sát theo thời gian thực về tình trạng phần mềm, giúp các team dễ theo dõi tiến độ và xác định bottleneck.
6. **Time-to-market nhanh hơn**: Tự động hóa tích hợp, test và deploy giúp tăng tốc chu trình release. Ví dụ, các team dùng công cụ như Jenkins hay GitHub Actions có thể tự động build và test code với mỗi commit, đẩy nhanh đáng kể vòng phản hồi.

Áp dụng CI/CD mang lại lợi ích đáng kể nhưng cũng đặt ra thách thức, như cấu hình pipeline phức tạp và các lần build lỗi tốn thời gian. Hạ tầng và công cụ giám sát vững mạnh là thiết yếu để tự động hóa hiệu quả. Bất chấp các thách thức này, CI/CD rất quan trọng với các team agile, giúp tăng cường vòng phản hồi và sự cộng tác, đồng thời bảo đảm đáp ứng đúng kỳ vọng người dùng.

#### Giới thiệu các công cụ tự động hóa CI/CD phổ biến

Trong phát triển phần mềm hiện đại, các công cụ CI/CD đóng vai trò then chốt trong việc tự động hóa build, test và deploy, cho phép các team delivery phần mềm đáng tin cậy một cách nhanh chóng và hiệu quả. Dưới đây là một số công cụ CI/CD phổ biến nhất, mỗi công cụ có những tính năng riêng đáp ứng các nhu cầu khác nhau:

- **Jenkins** là một automation server mã nguồn mở phổ biến, nổi tiếng với vai trò trong CI và continuous deployment. Hệ sinh thái plugin phong phú của nó hỗ trợ build, deploy và tự động hóa dự án trên nhiều ngôn ngữ lập trình. Jenkins đơn giản hóa các workflow phức tạp bằng pipeline as code qua các Jenkinsfile và tích hợp liền mạch với các version control system như GitHub, GitLab và Bitbucket, nâng cao việc quản lý mã nguồn và CI.
- **GitHub Actions** là công cụ CI/CD tích hợp sẵn cho các repository GitHub, tự động hóa các workflow được kích hoạt bởi sự kiện Git, như push và pull request. Nó cho phép lập trình viên tạo workflow tùy chỉnh bằng file YAML để tự động hóa theo nhu cầu. Công cụ này còn có marketplace gồm các action tái sử dụng được, giúp thiết lập dễ dàng hơn và tăng tốc việc tạo pipeline nhờ các component dựng sẵn cho những tác vụ phổ biến.
- **GitLab CI/CD** là tính năng tích hợp của nền tảng GitLab, cung cấp một giải pháp DevOps toàn diện, gồm version control, tự động hóa CI/CD, quản lý container registry và giám sát. Nó tích hợp liền mạch với các repository GitLab để cộng tác code và deploy hiệu quả. Pipeline được cấu hình bằng file YAML để tự động hóa linh hoạt, và nó hỗ trợ Docker container nên phù hợp với ứng dụng được container hóa. Công cụ này lý tưởng cho các team muốn một giải pháp tất cả trong một cho version control, CI/CD và quản lý dự án.
- **CircleCI** là công cụ CI/CD đa năng, có cả phiên bản cloud và on-premises. Nó được biết đến nhờ dễ dùng và hiệu năng cao. Nó hỗ trợ workflow trên nhiều môi trường, gồm Docker, Linux, Windows và macOS, cho phép thiết lập phát triển linh hoạt. CircleCI cho phép chạy test song song để phản hồi nhanh hơn và tích hợp tốt với Docker và Kubernetes, rất lý tưởng cho ứng dụng được container hóa. Cấu hình pipeline được quản lý qua các file YAML trực quan, đơn giản hóa việc tự động hóa quy trình.

Giờ ta đã nhận ra tầm quan trọng của CI/CD và biết một số công cụ CI/CD, hãy hiện thực một CI/CD pipeline bằng Jenkins, một trong những công cụ tự động hóa được dùng rộng rãi nhất. Chúng ta sẽ minh họa quy trình bằng cách tập trung vào authentication services của dự án đấu giá trực tuyến. Hãy bắt đầu bằng việc thiết lập môi trường và tạo dự án GitHub.

## Thiết lập môi trường và GitHub

Để bảo đảm pipeline có thể pull code từ repository GitHub của dự án khi chạy, ta phải thiết lập môi trường và dự án GitHub cần thiết. Quy trình này gồm cấu hình một URL công khai, tạo repository GitHub và thiết lập webhook để tự động kích hoạt các lượt chạy pipeline. Hãy bắt đầu bằng việc tạo URL công khai cho môi trường phát triển cục bộ.

### Tạo URL công khai cho phát triển cục bộ

Tạo một URL công khai cho môi trường phát triển cục bộ cho phép các dịch vụ bên ngoài tương tác với ứng dụng của ta. URL này bảo đảm code được push lên GitHub có thể kích hoạt CI/CD pipeline. Quá trình này diễn ra qua webhook, vốn gửi request tới một endpoint chỉ định.

Chúng ta sẽ dùng công cụ **ngrok** để tạo một URL công khai tạm thời, an toàn, chuyển tiếp request tới server cục bộ. Nó hỗ trợ HTTPS và có giao diện web để kiểm tra và debug các request đến.

*THIẾT LẬP NGROK*

*Tạo tài khoản tại https://dashboard.ngrok.com/signup và làm theo hướng dẫn tại* **https://dashboard.ngrok.com/get-started/setup** *để thiết lập ngrok và bắt đầu.*

Sau khi thiết lập và chạy ngrok, nó sẽ cung cấp thông tin phiên, như minh họa trong *Hình 15.2*.

![Hình 15.2. Thông tin phiên ngrok](images/15-continuous-integration-and-continuous-deployment/fig-02.jpg)

*Hình 15.2. Thông tin phiên ngrok*

Forwarding là thông tin quan trọng nhất đối với ta, vì nó công khai localhost:8080 bằng cách tạo một URL truy cập được từ bên ngoài. Hãy copy và lưu URL này. Ta sẽ dùng nó để cấu hình GitHub webhook trong mục *Thiết lập GitHub*. Vậy, hãy thiết lập GitHub.

### Thiết lập GitHub

Để tự động hóa quy trình deploy, ta cần tạo một repository GitHub mới tên `authentication-services` cho dự án. Ta sẽ push code lên repository này, code nằm trong thư mục `ch15/authentication-services`. *Hình 15.3* là ảnh chụp authentication services đã được push lên GitHub.

![Hình 15.3. Repository GitHub của authentication services](images/15-continuous-integration-and-continuous-deployment/fig-03.jpg)

*Hình 15.3. Repository GitHub của authentication services*

Hình trên minh họa dự án đã được push lên tài khoản GitHub `wandersonxs` trong repository `authentication-services`. Bây giờ, hãy tạo một webhook để kích hoạt CI/CD pipeline trong Jenkins mỗi khi có merge vào branch `main`.

#### Tạo webhook để kích hoạt pipeline

Webhook cho phép các dịch vụ bên ngoài nhận thông báo về những sự kiện cụ thể. Trong bối cảnh này, ta muốn kích hoạt CI/CD pipeline trong Jenkins mỗi khi có push hoặc merge vào branch `main` của dự án. Vậy, hãy làm theo các bước sau:

1. Vào **Settings**, chọn **Webhooks** ở menu bên trái và nhấn nút **Add Webhook**.
2. Ở màn hình tiếp theo, làm theo hướng dẫn để điền biểu mẫu trên màn hình và nhấn nút **Add webhook**. *Hình 15.4* hiển thị màn hình đã điền đầy đủ thông tin cần thiết, như mô tả trong danh sách dưới đây:

![Hình 15.4. Webhook kích hoạt Jenkins CI/CD pipeline](images/15-continuous-integration-and-continuous-deployment/fig-04.jpg)

*Hình 15.4. Webhook kích hoạt Jenkins CI/CD pipeline*

3. **Payload URL**: Nhập forwarding URL do ngrok cung cấp, thêm `/github-webhook` vào cuối.
4. **SSL verification**: Chọn tùy chọn **Enable SSL verification**.
5. **Which events would you like to trigger this webhook?**: Chọn tùy chọn **Just the push event**.
6. **Active**: Giữ nguyên đánh dấu.

Sau khi thiết lập repository GitHub và webhook, ta có thể soạn Jenkinsfile để xây dựng CI/CD pipeline.

## Xây dựng CI/CD pipeline với Jenkinsfile

Tạo CI/CD pipeline bao gồm việc thiết lập một quy trình có cấu trúc và tự động, đơn giản hóa các giai đoạn then chốt của software delivery, gồm build, test và deploy ứng dụng. Bằng cách dùng Jenkins, ta có thể tạo một Jenkinsfile làm bản thiết kế để quản lý workflow này. Cách tiếp cận này bảo đảm tính nhất quán, độ tin cậy và scalability trên nhiều môi trường phát triển. Chúng ta sẽ hiện thực một Jenkinsfile, component cốt lõi để xây CI/CD pipeline với Jenkins.

### Định nghĩa Jenkinsfile

File cấu hình của Jenkins định nghĩa toàn bộ workflow của một pipeline và hỗ trợ tự động hóa các quy trình CI/CD chính là **Jenkinsfile**. Nó đặc tả các stage và step liên quan đến việc build, test và deploy một ứng dụng, đóng vai trò bản thiết kế để Jenkins điều phối toàn bộ quy trình. Được viết bằng cú pháp dựa trên Groovy, nó thường theo định dạng declarative pipeline, vốn cung cấp cách tiếp cận rõ ràng, có cấu trúc để định nghĩa các workflow phức tạp.

Một ưu điểm chính của Jenkinsfile là nó có thể được commit vào cùng repository version control với code base của ứng dụng, bảo đảm pipeline tiến hóa cùng mã nguồn. Coi cấu hình pipeline là code giúp tăng khả năng bảo trì, truy vết và cộng tác, khiến workflow dễ review và quản lý hơn. Bây giờ, chúng ta sẽ đi sâu vào cấu trúc của một Jenkinsfile và khám phá cách các component của nó phối hợp để tạo nên một CI/CD pipeline hiệu quả.

### Hiểu về Jenkinsfile

Cấu trúc Jenkinsfile gồm nhiều block khác nhau, mỗi block phục vụ một mục đích riêng trong việc định nghĩa CI/CD pipeline. Các block này đặc tả những khía cạnh khác nhau của pipeline, như nó chạy ở đâu, các giai đoạn thực thi chính, các bước thực hiện trong mỗi giai đoạn, cùng các cấu hình bổ sung cho input của người dùng và thông báo. *Bảng 15.1* phác thảo các block chính của một Jenkinsfile, nêu vai trò của chúng và cho biết block nào bắt buộc hay tùy chọn.

**Bảng 15.1. Các block chính của một Jenkinsfile**

| **Block** | **Mục đích** | **Bắt buộc/Tùy chọn** |
|---|---|---|
| `pipeline` | Block gốc định nghĩa toàn bộ pipeline | Bắt buộc |
| `agent` | Định nghĩa môi trường nơi pipeline chạy, chỉ định các tùy chọn như node, Docker container hoặc nền tảng thực thi khác | Bắt buộc |
| `environment` | Khai báo các biến môi trường dùng trong pipeline | Tùy chọn |
| `stages` | Định nghĩa các giai đoạn chính của pipeline, như build, test và deploy, phác thảo các bước tuần tự của quy trình CI/CD | Bắt buộc |
| `stage` | Định nghĩa một giai đoạn đơn lẻ của pipeline, như stage build, đặc tả các tác vụ cần thực hiện trong giai đoạn đó | Bắt buộc |
| `steps` | Các lệnh được thực thi trong stage | Bắt buộc |
| `post` | Đặc tả các hành động được thực thi sau khi pipeline hoàn tất, như gửi thông báo hay thực hiện các tác vụ dọn dẹp | Tùy chọn |
| `input` | Thêm các bước phê duyệt thủ công vào pipeline | Tùy chọn |
| `parameters` | Cho phép người dùng nhập input khi pipeline đang chạy | Tùy chọn |
| `options` | Thêm cấu hình bổ sung cho pipeline, như đặt timeout, bật retry hoặc đặt giới hạn tài nguyên | Tùy chọn |

Bảng trên trình bày các block chính của một Jenkinsfile, giải thích ngắn gọn từng block và cho biết nó bắt buộc hay tùy chọn. Bây giờ, hãy tạo Jenkinsfile cho authentication services và đi sâu vào các block để làm rõ hơn.

### Soạn Jenkinsfile

Bây giờ, chúng ta sẽ tạo Jenkinsfile cho ứng dụng authentication services và khám phá các block của nó để hiểu rõ hơn.

Jenkinsfile đầy đủ nằm trong thư mục `ch15/authentication-services`. Ở đây, ta sẽ phân tích nó theo từng block để giải thích chi tiết từng component, giúp bạn hiểu các phần khác nhau phối hợp ra sao để định nghĩa một CI/CD pipeline hoạt động đầy đủ:

1. Block `pipeline` định nghĩa cấu trúc tổng thể của Jenkins pipeline và đóng vai trò block gốc bao bọc mọi block khác. Đây là component bắt buộc, phác thảo toàn bộ quy trình CI/CD:

```groovy
pipeline {
```

2. Block `agent` chỉ định pipeline hoặc từng stage sẽ chạy ở đâu, chẳng hạn trên một node cụ thể, Docker container hoặc môi trường khác. Đây là block bắt buộc, quyết định môi trường thực thi của pipeline. Có ba tùy chọn cho agent:
  1. `any`: Dùng bất kỳ agent nào đang sẵn có
  2. `none`: Không có agent, hữu ích nếu agent được chỉ định trong từng stage
  3. `Custom`: Chỉ định một node hoặc label cụ thể. Chúng ta sẽ dùng `agent any` cho đơn giản và linh hoạt. Cách này cho phép pipeline chạy trên bất kỳ node nào đáp ứng các yêu cầu cơ bản về Docker và Maven:

```groovy
pipeline {
  agent any
```

3. Block `environment` định nghĩa các biến môi trường toàn cục, truy cập được trong toàn bộ pipeline. Các biến này có thể được tùy chỉnh hoặc ghi đè trong từng stage khi cần. Block này là tùy chọn nhưng hữu ích để duy trì giá trị nhất quán qua nhiều bước. Block `environment` sau định nghĩa ba biến: `DOCKER_IMAGE` cho tên Docker image, `DOCKER_TAG` cho tag phiên bản image, được đặt là `latest`, và `GITHUB_REPOSITORY_URL` cho URL GitHub của dự án:

```groovy
environment {
  DOCKER_IMAGE = 'wxesquevixos/authentication-services'
  DOCKER_TAG = 'latest'
  GITHUB_REPOSITORY_URL = 'https://github.com/…
}
```

4. Block `stages` chứa nhiều block `stage`, mỗi block đại diện cho một giai đoạn riêng của pipeline, như build, test hoặc deploy. Block này là bắt buộc vì nó định nghĩa các giai đoạn chính của quy trình CI/CD, mỗi block `stage` hoạt động như một bước độc lập trong pipeline. Jenkinsfile của ta gồm stage `Checkout` để lấy code của dự án từ repository GitHub, tiếp theo là `Build` để biên dịch ứng dụng và `Test` để chạy unit test. Stage `Build Docker Image` tạo Docker image, còn `Push Docker Image` upload nó lên Docker Hub. Cuối cùng, stage `Deploy to Minikube` deploy ứng dụng lên Minikube:

```groovy
stages {
  stage('Checkout') {
    steps {
      echo 'Checking out code...'
      git branch: 'main',
      url: "${GITHUB_REPOSITORY_URL}"
    }
  }
  stage('Build') {
    steps {
      echo 'Building the application...'
      sh 'mvn clean package -DskipTests'
    }
  }
  stage('Test') {
    steps {
      echo 'Running tests...'
      sh 'mvn test'
    }
  }
  stage('Build Docker Image') {
    steps {
      echo 'Building Docker image...'
      sh """
        docker build -t ${DOCKER_IMAGE}:${DOCKER_TAG} .
      """
    }
  }
  stage('Push Docker Image') {
    steps {
      echo 'Pushing Docker image to Docker Hub...'
      withCredentials([usernamePassword(credentialsId:
      'dockerhub-credentials', usernameVariable:
      'DOCKER_USERNAME', passwordVariable:
      'DOCKER_PASSWORD')]) {
        sh '''
        echo $DOCKER_PASSWORD | docker login -u $DOCKER_USERNAME --password-stdin
        docker push ${DOCKER_IMAGE}:${DOCKER_TAG}
        '''
      }
    }
  }
  stage('Deploy to Minikube') {
    steps {
      echo 'Deploying to Minikube...'
      sh """
      kubectl apply -f kubernetes/authentication-services-deployment.yaml
      kubectl apply -f kubernetes/authentication-services-service.yaml
      kubectl apply -f kubernetes/authentication-services-ingress.yaml
      """
    }
```

5. Block `steps`, bắt buộc bên trong một stage, chứa các lệnh hoặc hành động cụ thể cần thực thi trong giai đoạn đó của pipeline. Stage `Deploy to Minikube` định nghĩa quy trình deploy ứng dụng lên Minikube. Block `steps` của nó in một thông báo bằng lệnh `echo` và chạy các lệnh `shell` dùng `kubectl` để apply các resource deployment, service và ingress:

```groovy
stage('Deploy to Minikube') {
    steps {
      echo 'Deploying to Minikube...'
      sh """
      kubectl apply -f kubernetes/authentication-services-deployment.yaml
      kubectl apply -f kubernetes/authentication-services-service.yaml
      kubectl apply -f kubernetes/authentication-services-ingress.yaml
      """
    }
  }
}
```

6. Block `post` là phần tùy chọn, định nghĩa các hành động được thực thi sau khi pipeline hoặc từng stage hoàn tất. Nó chứa các block con như `always`, chạy bất kể kết quả; `success`, chỉ chạy khi pipeline hoặc stage thành công; `failure`, chỉ chạy khi thất bại; và `unstable`, chạy nếu pipeline hoặc stage trở nên không ổn định, chẳng hạn khi test fail:

```groovy
post {
  success {
    echo 'Pipeline completed successfully!'
  }
  failure {
    echo 'Pipeline failed. Please check the logs.'
  }
}
```

Chúng ta đã tạo và khám phá cấu trúc cùng các component của một Jenkinsfile, nêu bật cách mỗi block giữ vai trò quan trọng trong việc định nghĩa một CI/CD pipeline hiệu quả. Với nền tảng này và Jenkinsfile đã tạo, chúng ta sẽ thiết lập và đi qua từng bước hiện thực CI/CD pipeline trong Jenkins.

## Thiết lập Jenkins và CI/CD pipeline

Trong ***Chương 15***, *Orchestration với Kubernetes*, ta đã thực hiện thủ công toàn bộ quy trình deploy authentication services. Quy trình này gồm pull code từ GitHub, tạo Docker image, push các image đó lên Docker Hub và deploy các service vào Minikube. Quy trình này tốn thời gian, dễ sai do con người và không scale được khi cập nhật thường xuyên hoặc đội ngũ lớn hơn. Để giải quyết các vấn đề này, ta sẽ hiện thực tự động hóa để tinh gọn workflow bằng CI/CD pipeline với Jenkins, đem lại các khả năng sau:

1. **Tự động hóa tích hợp code**: Tự động pull code mới nhất từ GitHub mỗi khi thay đổi được merge vào branch `main`
2. **Build và test**: Dùng Maven để biên dịch ứng dụng và chạy test để duy trì chất lượng code
3. **Container hóa và push**: Build Docker image cho các service đã cập nhật và push chúng lên Docker Hub
4. **Deploy**: Deploy trơn tru authentication services đã cập nhật vào Minikube

Đến cuối chương, ta sẽ có một CI/CD pipeline tự động hoàn toàn, bảo đảm authentication services được build, test và deploy hiệu quả, giảm công sức thủ công và cho phép lặp nhanh hơn.

*LƯU Ý*

*Trước khi bắt đầu, hãy bảo đảm môi trường đã được thiết lập đúng. Minikube phải đang chạy đúng và được cấu hình để truy cập MongoDB bên ngoài, như đã trình bày trong* ***Chương 15****, Orchestration với Kubernetes. Ngoài ra, hãy bảo đảm Docker, Maven và Java đã được cài đặt và cấu hình trên máy, vì các công cụ này rất quan trọng để build và test dự án khi pipeline chạy.*

Bây giờ, hãy bắt đầu thiết lập Jenkins.

### Thiết lập Jenkins

Đến giờ ta đã hoàn thành vài bước: tạo URL công khai bằng ngrok, thiết lập repository GitHub, cấu hình webhook để kích hoạt sự kiện và tạo Jenkinsfile. Giờ là lúc thiết lập Jenkins, công cụ tự động hóa mạnh mẽ sẽ đóng vai trò động cơ cho CI/CD pipeline.

*CÀI ĐẶT JENKINS*

*Truy cập https://www.jenkins.io/download/ để tải và cài Jenkins cho nền tảng của bạn.*

Khi Jenkins đã được cài và khởi tạo, hãy tiến hành cấu hình:

1. Để khởi động Jenkins, làm theo hướng dẫn được cung cấp khi cài đặt. Người dùng macOS, hãy làm theo hướng dẫn sau để chạy Jenkins cục bộ trên cổng `8080`:

```bash
/opt/homebrew/opt/jenkins/bin/jenkins --httpListenAddress\=127.0.0.1 --httpPort\=8080
```

2. Copy mật khẩu admin được sinh ra và in trên console, như trong *Hình 15.5*.

![Hình 15.5. Mật khẩu admin](images/15-continuous-integration-and-continuous-deployment/fig-05.jpg)

*Hình 15.5. Mật khẩu admin*

3. *Hình 15.6* là màn hình mở khóa Jenkins. Dán mật khẩu admin copy từ console vào và nhấn nút **Continue**. Bạn cũng có thể tìm mật khẩu admin trong file `initialAdminPassword` ở thư mục `/USER_HOME/.jenkins/secrets`.

![Hình 15.6. Màn hình Unlock Jenkins](images/15-continuous-integration-and-continuous-deployment/fig-06.jpg)

*Hình 15.6. Màn hình Unlock Jenkins*

4. Trên màn hình **Customize Jenkins**, như trong *Hình 15.7*, nhấn tùy chọn **Install suggested plugins**.

![Hình 15.7. Customize Jenkins](images/15-continuous-integration-and-continuous-deployment/fig-07.jpg)

*Hình 15.7. Customize Jenkins*

5. Sau khi cài plugin, bạn có thể tạo hoặc bỏ qua user admin ở màn hình **Create First Admin User**, như trong *Hình 15.8*. Tôi đặc biệt khuyên bạn nên tạo. Điền biểu mẫu và nhấn nút **Save and Continue**.

![Hình 15.8. Create First Admin User](images/15-continuous-integration-and-continuous-deployment/fig-08.jpg)

*Hình 15.8. Create First Admin User*

6. *Hình 15.9* là màn hình **Instance Configuration**. Nhập URL Jenkins vào ô nhập: `http://localhost:8080/`. Tiếp tục bằng cách nhấn nút **Save and Finish**.

![Hình 15.9. Instance Configuration](images/15-continuous-integration-and-continuous-deployment/fig-09.jpg)

*Hình 15.9. Instance Configuration*

7. Ở màn hình tiếp theo, nhấn nút **Start using Jenkins**. Bạn sẽ được chuyển đến màn hình **Dashboard** của Jenkins, như trong *Hình 15.10*.

![Hình 15.10. Thiết lập Jenkins đã hoàn tất](images/15-continuous-integration-and-continuous-deployment/fig-10.jpg)

*Hình 15.10. Thiết lập Jenkins đã hoàn tất*

Khi Jenkins đã được cài và cấu hình, bước tiếp theo là thiết lập một pipeline để tự động hóa quy trình build, test và deploy.

#### Thiết lập pipeline

Jenkins đã được cài và cấu hình, bước tiếp theo là thiết lập pipeline, workflow tự động hóa cốt lõi để build, test và deploy dự án. Một Jenkins pipeline phác thảo các bước mà dự án sẽ thực hiện mỗi khi có thay đổi mới được push vào branch `main` của repository GitHub đã liên kết. Hãy tiến hành các bước sau:

1. Khi Jenkins đã khởi tạo, nhập URL sau vào trình duyệt: `http://localhost:8080`.
2. Trên màn hình chính của Jenkins, nhấn tùy chọn **Create a job**.
3. Ở màn hình tiếp theo, nhập tên dự án `authentication-services`, chọn tùy chọn **Pipeline** và nhấn **OK**. *Hình 15.11* minh họa màn hình tạo job.

![Hình 15.11. Tạo pipeline](images/15-continuous-integration-and-continuous-deployment/fig-11.jpg)

*Hình 15.11. Tạo pipeline*

4. Ở màn hình tiếp theo, nhấn menu **Build Triggers** và chọn tùy chọn **GitHub hook trigger for the GITScm polling**, như minh họa trong *Hình 15.12*. Khi Jenkins nhận một push event từ GitHub, plugin GitHub kiểm tra xem repository có khớp với repository định nghĩa trong cấu hình SCM của job hay không. Nếu khớp, plugin kích hoạt một lần polling bằng plugin Git. Plugin Git sau đó phát hiện thay đổi và khởi động build.

![Hình 15.12. Phần Build Triggers](images/15-continuous-integration-and-continuous-deployment/fig-12.jpg)

*Hình 15.12. Phần Build Triggers*

5. Nhấn menu **Pipeline** và điền biểu mẫu theo hướng dẫn. *Hình 15.13* là phần **Pipeline** đã điền, như mô tả trong danh sách dưới đây:

![Hình 15.13. Phần Pipeline](images/15-continuous-integration-and-continuous-deployment/fig-13.jpg)

*Hình 15.13. Phần Pipeline*

6. **Definition**: Chọn tùy chọn **Pipeline script from SCM**. Khi đó, Jenkins sẽ dùng Jenkinsfile từ source code repository để định nghĩa các bước của pipeline.
7. **SCM**: Chọn tùy chọn **Git**. Plugin Git cho phép các thao tác Git thiết yếu trong các dự án Jenkins. Nó hỗ trợ polling, fetch, checkout và merge nội dung từ các repository Git.
8. **Repository URL**: Nhập URL hoặc đường dẫn của repository Git, theo định dạng tương tự dùng trong lệnh `clone` của Git. Với ví dụ của ta, đó là **https://github.com/wandersonxs/authentication-services.git**[.](https://github.com/wandersonxs/authentication-services.git)
9. **Credentials**: Vì repository là public, nên để là **- none -**.
10. Cuộn xuống trong phần **Pipeline**, như trong *Hình 15.14*, và điền biểu mẫu như mô tả trong danh sách dưới đây:

![Hình 15.14. Phần Pipeline](images/15-continuous-integration-and-continuous-deployment/fig-14.jpg)

*Hình 15.14. Phần Pipeline*

11. **Branch Specifier (blank for ‘any’)**: Ta phải chỉ định branch mà khi có push thì pipeline được khởi chạy. Điền `*/main`.
12. **Script Path**: Chỉ định vị trí của Jenkinsfile trong repository. Mặc định, nó lấy Jenkinsfile từ thư mục gốc của dự án nếu bạn đặt là **Jenkinsfile**. Giữ nguyên là **Jenkinsfile**.
13. Nhấn nút **Save**.
14. Nhấn menu **Dashboard** ở góc trên bên trái hoặc truy cập `http://localhost:8080`. *Hình 15.15* là màn hình **Dashboard** với job `authentication-services` vừa tạo.

![Hình 15.15. Màn hình Dashboard với job đã tạo](images/15-continuous-integration-and-continuous-deployment/fig-15.jpg)

*Hình 15.15. Màn hình Dashboard với job đã tạo*

Pipeline đã được tạo và cấu hình; tuy nhiên, vẫn còn cần một bước nữa. Như bạn còn nhớ, ta có stage tạo và push image lên Docker Hub, nên ta phải cung cấp credential cần thiết. Hãy thiết lập việc này trong Jenkins.

#### Thiết lập credential Docker Hub

Ta sẽ thiết lập credential trong Jenkins để pipeline có thể push image của dự án lên Docker Hub. Hãy làm theo các bước sau:

1. Trên màn hình **Dashboard**, nhấn menu **Manage Jenkins** rồi chọn **Credentials**, **System** và **Global credentials (unrestricted)**. Cuối cùng, nhấn nút **+ Add Credentials**.
2. Điền biểu mẫu theo hướng dẫn. *Hình 15.16* là biểu mẫu credential đã điền, như mô tả trong danh sách sau:

![Hình 15.16. Biểu mẫu Global credentials](images/15-continuous-integration-and-continuous-deployment/fig-16.jpg)

*Hình 15.16. Biểu mẫu Global credentials*

  1. **Scope**: Chọn tùy chọn **Global**. **Global** nghĩa là credential truy cập được bởi mọi job và người dùng trong Jenkins. Trái lại, **System** nghĩa là credential chỉ truy cập được bởi các process hệ thống của Jenkins, như pipeline script, và không thể truy cập qua UI cho các job.
  2. **Username**: Nhập username Docker Hub của bạn.
  3. **Password**: Nhập mật khẩu Docker Hub của bạn.
  4. **ID**: Điền `dockerhub-credentials`. Trường này là một ID nội bộ duy nhất, dùng để các job và cấu hình khác nhận diện credential này.
3. Nhấn nút **Save**. Credential Docker Hub đã được tạo như trong *Hình 15.17*.

![Hình 15.17. Credential cho Docker Hub](images/15-continuous-integration-and-continuous-deployment/fig-17.jpg)

*Hình 15.17. Credential cho Docker Hub*

Sau khi đã cấu hình đầy đủ Jenkins, đã đến lúc test pipeline để bảo đảm nó chạy đúng như mong đợi. Ta phải xác minh rằng mỗi stage (từ lấy code đến build, test và deploy) đều hoạt động trơn tru.

#### Khởi chạy pipeline thủ công

Jenkins đã thiết lập và pipeline đã cấu hình, giờ bạn sẵn sàng kích hoạt lần build đầu tiên. Chúng ta sẽ hướng dẫn bạn khởi chạy pipeline thủ công để bảo đảm mọi thứ hoạt động đúng ý. Việc này giúp xác minh Jenkins lấy được code mới nhất, thực thi các stage đã định nghĩa và hoàn tất quy trình pipeline thành công. Chạy pipeline thủ công cũng giúp bắt sớm mọi vấn đề trước khi dựa vào trigger tự động từ GitHub. Hãy bắt đầu chạy pipeline và quan sát quá trình thực thi!

1. Vào màn hình **Dashboard** của Jenkins, nhấn vào dự án `authentication-services`, rồi nhấn menu **Build Now**. *Hình 15.18* minh họa quy trình pipeline đã khởi chạy.

![Hình 15.18. Pipeline đã khởi chạy](images/15-continuous-integration-and-continuous-deployment/fig-18.jpg)

*Hình 15.18. Pipeline đã khởi chạy*

2. Nhấn menu **Stages** để theo dõi tiến trình của pipeline. *Hình 15.19* minh họa giao diện Jenkins hiển thị các stage biểu diễn tiến độ thực thi. Mỗi khối tương ứng với một stage trong pipeline, gồm các bước như **Checkout SCM**, **Checkout**, **Build**, **Test**, **Build Docker Image**, **Push Docker Image**, **Deploy to Minikube** và **Post Actions**. Dấu tích xanh cho biết các stage này đã hoàn tất thành công.

![Hình 15.19. Tổng quan các stage của Jenkins pipeline cho authentication services](images/15-continuous-integration-and-continuous-deployment/fig-19.jpg)

*Hình 15.19. Tổng quan các stage của Jenkins pipeline cho authentication services*

3. Ta cũng có thể kiểm tra Kubernetes dashboard. Bạn có thể mở nó bằng lệnh `minikube dashboard`.
4. *Hình 15.20* cho thấy authentication services đã được deploy và đang chạy trong Minikube.

![Hình 15.20. Authentication services đã deploy và đang chạy trong Minikube](images/15-continuous-integration-and-continuous-deployment/fig-20.jpg)

*Hình 15.20. Authentication services đã deploy và đang chạy trong Minikube*

Bằng việc khởi chạy pipeline thủ công, ta đã xác minh mỗi stage (từ checkout đến deployment) được thực thi thành công, xác nhận thiết lập hoạt động đúng như mong đợi. Lượt chạy thủ công đã xong, giờ là lúc chuyển sang quy trình tự động. Pipeline sẽ tự động khởi chạy mỗi khi có push vào branch `main` của dự án `authentication-services` trên GitHub.

#### Tự động khởi chạy pipeline sau khi push thay đổi lên GitHub

Tự động hóa giữ vai trò thiết yếu trong việc tạo một quy trình CI/CD hiệu quả, bằng cách liên tục test và deploy thay đổi code mà không cần can thiệp thủ công. Bây giờ, ta sẽ kiểm tra xem pipeline có tự động kích hoạt sau khi push vào branch `main` của dự án trên GitHub hay không.

*LƯU Ý*

*Hãy bảo đảm ngrok đang chạy và webhook của GitHub được cấu hình trỏ tới cùng URL đó.*

Hãy bắt đầu bằng việc xác minh rằng pipeline sẽ được kích hoạt tự động:

1. Vào dự án `authentication-services` mà ta đã push lên GitHub ở mục *Thiết lập môi trường và GitHub*, sửa đổi gì đó rồi push lên branch `main` trên GitHub. Tôi đã push dự án với comment `Update to test pipeline execution`.
2. Vào màn hình **Dashboard** của Jenkins để thấy **Build Executor Status** đang chạy, như trong *Hình 15.21*. Trong ví dụ này, build ID là 2.

![Hình 15.21. Build Executor Status của authentication services](images/15-continuous-integration-and-continuous-deployment/fig-21.jpg)

*Hình 15.21. Build Executor Status của authentication services*

3. Vào màn hình **Dashboard** và nhấn link **#2**. Con số có thể khác tùy số lần quy trình đã chạy. Hình 15.22 là màn hình **Dashboard** với link cần nhấn.

![Hình 15.22. Màn hình Dashboard](images/15-continuous-integration-and-continuous-deployment/fig-22.jpg)

*Hình 15.22. Màn hình Dashboard*

4. Màn hình tiếp theo, trong *Hình 15.23*, minh họa chi tiết của quá trình build Jenkins được kích hoạt bởi một push lên GitHub. Nó cung cấp thông tin về thời gian chạy của build, chi tiết repository và các thay đổi đã thực hiện. Lưu ý rằng phần thay đổi phản ánh commit comment mà ta đã push lên GitHub.

![Hình 15.23. Chi tiết quá trình build Jenkins](images/15-continuous-integration-and-continuous-deployment/fig-23.jpg)

*Hình 15.23. Chi tiết quá trình build Jenkins*

Chúng ta đã hiện thực một CI/CD pipeline hoàn chỉnh bằng Jenkins để tự động hóa việc build, test và deploy authentication services. Quy trình bắt đầu bằng việc thiết lập Jenkins và cấu hình một pipeline được kích hoạt bởi các push lên GitHub. Ta cũng tích hợp an toàn credential Docker Hub để publish image.

Để xác minh thiết lập, ta đã chạy pipeline thủ công và theo dõi các stage, xác nhận mỗi bước (từ checkout mã nguồn đến deploy trong Minikube) đều thực thi thành công. Cuối cùng, ta đã test workflow tự động để bảo đảm mọi push vào branch `main` đều kích hoạt pipeline một cách trơn tru.

Thiết lập CI/CD tự động này nâng cao hiệu quả phát triển, giảm công sức thủ công và cho phép deployment nhanh hơn, đáng tin cậy hơn. Nó đặt nền móng cho một workflow scale được và có khả năng chống chịu.

## Tóm tắt

Chương này đã khám phá sâu về CI/CD, nhấn mạnh vai trò của chúng trong việc tự động hóa workflow phát triển phần mềm và cải thiện chất lượng code, sự cộng tác và tần suất release. Bạn đã được giới thiệu các nguyên tắc chính của CI/CD, như build tự động, tự test, tích hợp code thường xuyên từng phần nhỏ và deployment đáng tin cậy. Chương cũng trình bày sự khác nhau giữa continuous delivery và continuous deployment, minh họa quy trình của chúng qua một ví dụ pipeline dùng Jenkins. Ngoài ra, chương đưa ra hướng dẫn từng bước để cấu hình Jenkins, tích hợp GitHub webhook, build Docker image và deploy authentication services vào Minikube.

Bằng cách kết hợp các khái niệm nền tảng với hướng dẫn thực hành xây một Jenkins CI/CD pipeline, chương này trang bị cho bạn kiến thức để hiện thực các pipeline tự động, hiệu quả nhằm delivery và deploy phần mềm một cách gọn gàng.

## Câu hỏi

1. CI/CD là gì?
2. Mục tiêu chính của CI là gì?
3. Mục tiêu chính của CD là gì?
4. Điều gì phân biệt continuous delivery với continuous deployment?
5. Một số lợi ích của việc hiện thực CI/CD là gì?
6. Jenkins và Jenkinsfile đóng vai trò gì trong CI/CD pipeline?
