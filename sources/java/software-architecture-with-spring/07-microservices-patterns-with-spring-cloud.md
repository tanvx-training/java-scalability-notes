# Chương 7. Microservices Patterns với Spring Cloud

Chương này khám phá các microservices pattern với Spring Cloud, bắt đầu từ service discovery và làm rõ vai trò của nó trong việc đạt được scalability, resilience và tính linh hoạt bằng Eureka, một service registry của Spring Cloud Netflix.

Sau đó chúng ta tìm hiểu load balancing, yếu tố cốt yếu để phân phối hiệu quả lưu lượng mạng giữa các server và nâng cao hiệu năng, độ tin cậy. Chúng ta tập trung hiện thực client-side load balancing bằng Spring Cloud LoadBalancer.

Tiếp theo, chúng ta giải thích và hiện thực gateway pattern bằng Spring Cloud Gateway để tập trung hóa các route, đồng thời đề cập việc quản lý cấu hình với Spring Cloud Config, nhấn mạnh quản lý cấu hình tập trung cho hệ thống phân tán.

Cuối cùng, chương này đề cập việc hiện thực các resilience pattern bằng Resilience4J cùng những resilience pattern chính như circuit breaker, retry, rate limiter, bulkhead và fallback.

Chương này sẽ đề cập các chủ đề sau:

- Discovery và đăng ký service với Eureka
- Cân bằng tải với Spring Cloud LoadBalancer
- Routing với Spring Cloud Gateway
- Quản lý cấu hình với Spring Cloud Config
- Áp dụng resilience với Resilience4J

Đến cuối chương, bạn sẽ biết cách hiện thực service discovery, load balancing, gateway, quản lý cấu hình và resilience pattern trong kiến trúc microservices. Các pattern này cốt yếu để phát triển những ứng dụng microservices vững chắc, có resilience và mở rộng được, và chương này sẽ giúp bạn áp dụng chúng.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch7**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ, và code đầy đủ có trên GitHub.

## Discovery và đăng ký service với Eureka

Cho đến nay, chúng ta đã dùng cách URI cố định điển hình để các service giao tiếp, trong đó địa chỉ của service đích được hardcode trong cấu hình của service client. Tuy đơn giản, cách này có thể dẫn đến thiếu linh hoạt và không hỗ trợ load balancing. Đây là lúc service discovery phát huy tác dụng; đó là một khái niệm trọng yếu trong kiến trúc microservices, giải quyết các hạn chế của việc gọi service bằng URI cố định. Nó cho phép các service tìm và giao tiếp với nhau một cách động mà không phụ thuộc vào cấu hình tĩnh. Cơ chế động này cốt yếu để xây dựng các microservice mở rộng được, có resilience và linh hoạt. *Hình 7.1* minh họa kiến trúc service discovery.

![Hình 7.1. Kiến trúc service discovery](images/07-microservices-patterns-with-spring-cloud/fig-01.jpg)

*Hình 7.1. Kiến trúc service discovery*

Khi các service khởi động, chúng mở đầu quy trình bằng cách tự đăng ký với service discovery. Chúng gửi thông tin của mình, chẳng hạn địa chỉ IP, port và trạng thái health, tới service discovery registry. Sau đó thành phần service discovery tiếp quản, duy trì một registry gồm mọi instance service đang khả dụng và trạng thái health của chúng. Nó dùng health check để bảo đảm chỉ những instance khỏe mạnh mới được liệt kê và có thể được discovery.

Khi ứng dụng client cần giao tiếp với service A hoặc B, chúng không gọi trực tiếp một địa chỉ IP hay URL cố định. Thay vào đó, chúng truy vấn service discovery để tìm các instance khỏe mạnh hiện tại của service cần dùng. Service discovery có thể trả về nhiều instance của một service.

Nếu service A cần giao tiếp với service B, nó cũng theo quy trình tương tự. Nếu một service ngừng hoạt động, service discovery sẽ xóa địa chỉ IP của instance không còn hoạt động khỏi registry của mình.

Giờ hãy xem các lợi ích và hạn chế của service discovery.

### Lợi ích

Hãy tìm hiểu các lợi ích chính của service discovery trong kiến trúc microservices:

- **Scalability động**: Service có thể scale up và scale down một cách động, và instance mới có thể tự đăng ký, sẵn sàng để được discovery ngay lập tức.
- **Fault tolerance**: Service discovery giúp xử lý lỗi một cách êm thấm. Nếu một instance service bị lỗi, nó bị xóa khỏi registry và request được định tuyến lại tới các instance khả dụng.
- **Load balancing**: Service discovery có thể tích hợp với load balancer để phân phối request đều giữa các instance service, nâng cao hiệu năng và độ tin cậy.
- **Resilience về mạng**: Service có thể được discovery qua tên logic, nhờ đó chúng thích ứng với thay đổi về mạng, chẳng hạn đổi địa chỉ IP hoặc di chuyển service, mà không cần can thiệp thủ công.

Bên cạnh lợi ích, service discovery cũng có một số hạn chế.

### Hạn chế

Các hạn chế chính của service discovery gồm:

- **Single point of failure**: Nếu service registry không được quản lý đúng cách và không được replicate, nó có thể trở thành single point of failure. Nếu registry trung tâm bị lỗi, toàn bộ cơ chế service discovery có thể bị gián đoạn, dẫn đến downtime hoặc lỗi giao tiếp giữa các service. Để giảm thiểu rủi ro service registry trở thành single point of failure, hãy deploy nhiều instance kèm load balancing, bật replication để đồng bộ dữ liệu, triển khai backup, cơ chế failover và monitoring có cảnh báo. Tích hợp với service mesh có thể mang lại thêm resilience và định tuyến lưu lượng thông minh.
- **Độ phức tạp và tính không nhất quán**: Thêm cơ chế service discovery làm tăng độ phức tạp của hệ thống vì cần thêm các component như service registry và discovery agent. Service registry có thể bị trễ hoặc không nhất quán, dẫn đến thông tin service lỗi thời hoặc không chính xác do những nguyên nhân như độ trễ mạng hay replication lag giữa các node registry. Trong khoảng thời gian này, service truy vấn registry có thể nhận thông tin cũ. Để xử lý vấn đề nhất quán, các cơ chế vững chắc như logic retry và health check là thiết yếu để đối phó với dữ liệu cũ (stale).

Trong kiến trúc microservices, service discovery mang lại các lợi ích như scalability động, fault tolerance, load balancing và resilience về mạng. Tuy nhiên, nó cũng đặt ra những thách thức như single point of failure, độ phức tạp và tính không nhất quán. Quản lý đúng cách, gồm deploy nhiều instance, load balancing, replication và monitoring vững chắc, là thiết yếu để khắc phục các hạn chế này và khai thác tối đa ưu điểm của service discovery.

### Hiện thực service discovery với Eureka

Trong ngành có một số công cụ service discovery được dùng rộng rãi, mỗi công cụ có tính năng và ưu điểm riêng, chẳng hạn Etcd, Consul, Zookeeper và Eureka.

Chúng ta sẽ hiện thực service discovery bằng Spring Cloud Netflix. Nó gồm Eureka, một service registry cho giao tiếp động giữa các service mà không cần cấu hình cố định. Được tích hợp với Spring Cloud, Eureka cho phép dễ dàng đăng ký và discovery microservice bằng các annotation và property đơn giản trong ứng dụng Spring Boot.

Chúng ta sẽ tạo một microservice chuyên biệt để quản lý service discovery, mang lại các ưu điểm như quản lý tập trung, scalability, fault tolerance, đơn giản hóa bảo trì, discovery nhất quán giữa các môi trường và tăng cường bảo mật.

Chúng ta có thể dùng công cụ Spring Initializr để tạo service mới, `service-discovery-services`, và thêm các thư viện Spring Web MVC, Spring Boot Actuator và Eureka Server.

Đoạn code sau cho thấy dependency Eureka Server, `spring-cloud-starter-netflix-eureka-server`, được thêm vào file `pom.xml`:

```xml
<dependency>
  <groupId>org.springframework.cloud</groupId>
  <artifactId>spring-cloud-starter-netflix-eureka-server</artifactId>
</dependency>
```

Nó cũng thêm **Spring Cloud BOM** (**Bill of Materials**) vào phần `dependencyManagement` của file `pom.xml`, bảo đảm các dependency Spring Cloud có phiên bản nhất quán và tương thích:

```xml
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.springframework.cloud</groupId>
      <artifactId>spring-cloud-dependencies</artifactId>
      <version>${spring-cloud.version}</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>
```

Đoạn cấu hình sau trình bày các property được thêm vào `application.properties`:

```properties
spring.application.name=service-discovery-services
server.port=8761
eureka.client.register-with-eureka=false
eureka.client.fetch-registry=false
```

Property `spring.application.name` đặt tên ứng dụng là `service-discovery-services`. Property `server.port` đặt port là `8761`, port mặc định của Eureka Server. Khi được đặt là `false`, `eureka.client.register-with-eureka` và `eureka.client.fetch-registry` cấu hình một Eureka server standalone. Nó sẽ không tự đăng ký và không lấy registry từ Eureka.

Để bật Eureka server, chúng ta chỉ cần thêm annotation `@EnableEurekaServer` vào class Spring Boot `main`, như đoạn code sau:

```java
@EnableEurekaServer
@SpringBootApplication
public class ServiceDiscoveryServicesApplication {
```

Annotation `@EnableEurekaServer` kích hoạt chức năng Eureka Server, bảo đảm có sẵn các cấu hình và bean cần thiết, đồng thời bật component scanning cho các component liên quan đến Eureka.

Sau khi chạy ứng dụng, Eureka server sẽ khả dụng tại http//:localhost:8761. *Hình 7.2* minh họa console của Eureka server:

![Hình 7.2. Console của Eureka server](images/07-microservices-patterns-with-spring-cloud/fig-02.jpg)

*Hình 7.2. Console của Eureka server*

Console của Eureka server cho cái nhìn tổng quan về trạng thái và cấu hình của server, gồm các phần system status, renewal metrics, replicas và instances. Khi service discovery đã chạy, đã đến lúc thiết lập các service để đăng ký vào Eureka server.

### Đăng ký các service

Đăng ký service vào Eureka server rất dễ. Chỉ cần thêm dependency `spring-cloud-starter-netflix-eureka-client` và Spring Cloud BOM đã nêu trong mục *Hiện thực service discovery với Eureka*:

```xml
<dependency>
  <groupId>org.springframework.cloud</groupId>
  <artifactId>spring-cloud-starter-netflix-eureka-client</artifactId>
</dependency>
```

Cũng cần đoạn cấu hình sau để cấu hình Eureka:

```properties
eureka.client.serviceUrl.defaultZone=http://localhost:8761/eureka
eureka.instance.preferIpAddress=true
```

Property `eureka.client.serviceUrl.defaultZone` chỉ định URL Eureka server mặc định, nơi client sẽ tự đăng ký và lấy registry. Property `eureka.instance.preferIpAddress` cho biết Eureka client nên đăng ký địa chỉ IP thay vì hostname. Điều này đặc biệt có lợi trong các môi trường động, chẳng hạn cloud và deployment dạng container, nơi địa chỉ IP trỏ đến instance service một cách nhất quán và trực tiếp.

Sau khi cấu hình và khởi chạy thành công mọi service, bạn có thể thấy các service đã đăng ký trong *Hình 7.3* qua console của Eureka server:

![Hình 7.3. Các service đã đăng ký trong Eureka server](images/07-microservices-patterns-with-spring-cloud/fig-03.jpg)

*Hình 7.3. Các service đã đăng ký trong Eureka server*

Nếu bạn tắt một service nào đó, trạng thái của nó sẽ chuyển thành down. Giờ service đã được đăng ký, vậy các service giao tiếp với nhau ra sao? Đoạn code sau trình bày phần refactor class `UserRestApi` của authentication services:

```java
public class UserRestApi implements UserRepository {
  private final RestClient restClient;
  private final DiscoveryClient discoveryClient;
  @Override
  public List<String> getRolesByUsername(String username) {
    ServiceInstance serviceInstance =
        discoveryClient.getInstances("USER-SERVICES").get(0);
    RoleResponse result = restClient.get()
        .uri(serviceInstance.getUri() +
            "/v1/users/{username}/roles", username)
        .retrieve()
        .body(RoleResponse.class);
```

Class `UserRestApi` được refactor để dùng `DiscoveryClient`, một interface của Spring Cloud, nhằm tương tác với service registry.

`discoveryClient.getInstances` lấy danh sách instance của user services, trong đó `USER-SERVICES` là tên của ứng dụng.

Sau đó nó dùng `serviceInstance.getUri()` trong lời gọi REST để dựng lời gọi REST một cách động bằng URI của instance service vừa discovery được. Cần lưu ý rằng chúng ta chỉ lấy instance đầu tiên qua lệnh `discoveryClient.getInstances("USER-SERVICES").get(0)`. Chuyện gì xảy ra nếu có nhiều hơn một instance của `USER-SERVICES`? Đây là trade-off của interface `discoveryClient`, vì mỗi service phải tự xử lý logic quản lý nhiều instance và các kịch bản failover. Tuy nhiên, không cần lo lắng. Spring Cloud cung cấp một công cụ khác, Spring Cloud LoadBalancer, mà chúng ta sẽ khám phá tiếp theo.

## Cân bằng tải với Spring Cloud LoadBalancer

Load balancing trải lưu lượng mạng ra nhiều server để không server nào bị quá tải, cải thiện khả năng phản hồi và availability. Load balancer nằm giữa thiết bị client và các backend server, định tuyến request của client tới các server khả dụng dựa trên những thuật toán định sẵn. Các thuật toán này có thể đơn giản như round-robin, phân phối request lần lượt, hoặc phức tạp như xét đến tải hiện tại của server và health check.

*Hình 7.4* minh họa cách load balancer hoạt động.

![Hình 7.4. Load balancer](images/07-microservices-patterns-with-spring-cloud/fig-04.jpg)

*Hình 7.4. Load balancer*

Khi client gửi request tới server, lưu lượng được tạo ra. Load balancer, phần cứng hoặc phần mềm, chặn các request này và định tuyến chúng tới node server phù hợp nhất, node đó xử lý và trả response về cho client. Load balancer lặp lại quy trình này cho từng request, dùng nhiều kỹ thuật khác nhau để quyết định server nào sẽ xử lý mỗi request.

### Client-side load balancing

Server-side load balancing truyền thống dùng một load balancer tập trung để định tuyến request của client tới server. Cách này có thể tạo bottleneck và thêm latency do thêm một hop. Ngược lại, client-side load balancing phân phối tải ngay ở phía client thay vì dùng load balancer trung tâm. Client duy trì danh sách các server khả dụng và tự quyết định gửi mỗi request tới server nào. Dự án của chúng ta sẽ dùng Spring Cloud LoadBalancer làm client-side load balancing. Nó cung cấp các chiến lược load balancing tùy chỉnh được và tích hợp liền mạch với service discovery, đơn giản hóa cấu hình load balancing, và quản lý động các instance service, giảm nhu cầu tự hiện thực. *Hình 7.5* trình bày authentication services và user services với Spring Cloud LoadBalancer.

![Hình 7.5. Spring Cloud LoadBalancer được thêm vào các service](images/07-microservices-patterns-with-spring-cloud/fig-05.jpg)

*Hình 7.5. Spring Cloud LoadBalancer được thêm vào các service*

Hãy xem xét kỹ cách nó hoạt động:

- **Đăng ký**: Cả authentication services và user services đều đăng ký instance và địa chỉ IP của mình với Eureka server khi khởi động. Nhờ đó Eureka duy trì được registry gồm các service khả dụng và vị trí của chúng.
- **Cập nhật cache định kỳ**: Spring Cloud LoadBalancer giữ cache luôn cập nhật bằng cách định kỳ làm mới các địa chỉ IP từ Eureka server. Điều này bảo đảm dữ liệu trong cache nhất quán với service registry.
- **Luồng request tới user services với Spring Cloud LoadBalancer**: Khi authentication services cần gửi request tới user services, luồng sau được thực hiện:
- **Kiểm tra**: Khi authentication services cần gọi user services, trước tiên chúng hỏi Spring Cloud LoadBalancer, thành phần này kiểm tra cache cục bộ để tìm địa chỉ IP của user services.
- **Địa chỉ IP của user services đã được cache**: Nếu cache có địa chỉ IP của user services, authentication services tiến hành gọi thẳng user services.
- **Truy vấn Eureka để lấy địa chỉ IP mới nhất**: Nếu địa chỉ IP chưa được cache, Spring Cloud LoadBalancer truy vấn Eureka server để lấy danh sách địa chỉ IP của user services. Khi đã có chúng, authentication services gọi user services.

Khi thêm Spring Cloud LoadBalancer vào các service, tải của Eureka server được giảm bớt vì các service cache địa chỉ IP của service tại chỗ và làm mới định kỳ. Giờ hãy hiện thực client-side load balancing.

### Hiện thực client-side load balancing

Để hiện thực load balancing trong các service bằng Spring Cloud LoadBalancer, chúng ta phải thêm dependency `spring-cloud-starter-loadbalancer`:

```xml
<dependency>
 <groupId>org.springframework.cloud</groupId>
 <artifactId>spring-cloud-starter-loadbalancer</artifactId>
</dependency>
```

Trong class `BeansConfiguration`, hãy thiết lập `RestClient` để dùng load balancer trong mọi lời gọi bằng annotation `@LoadBalanced`:

```java
@LoadBalanced
@Bean
public RestClient.Builder restClient() {
  return RestClient.builder();
}
```

Giờ chúng ta chỉ cần refactor đoạn code thực hiện các lời gọi. Lấy ví dụ đoạn code lấy role của người dùng bên trong class `UserRestApi` của authentication services:

```java
RoleResponse result = restClient.build()
  .get()
  .uri(URI.create("http://USER-SERVICES/v1/users/" + username + "/roles"))
  .retrieve()
  .body(RoleResponse.class);
```

Đoạn code này thay lệnh trước đó, `.uri(serviceInstance.getUri() + "/v1/users/{username}/roles", username)`, bằng `.uri(URI.create("http://USER-SERVICES/v1/users/" + username + "/roles"))`. Nó thay cho lời gọi trước vốn dùng DiscoveryClient và mặc định không có khả năng luân phiên các lời gọi.

Khi dùng load balancing, RestClient xử lý URL bằng virtual hostname `USER-SERVICES` để yêu cầu load balancer cấp một instance service thay vì dùng địa chỉ vật lý, che giấu vị trí và port thực của service khỏi service client.

Spring Cloud LoadBalancer phân phối đều request giữa các instance service khả dụng theo kiểu round-robin. Hãy kiểm thử load balancing và xác nhận nó hoạt động đúng như mong đợi.

### Kiểm tra load balancing

Để kiểm tra load balancing có hoạt động không, hãy thay đổi một chút trong authentication services để log đường dẫn của service mà load-balancing client gọi.

> **Chú ý**
>
> *Những thay đổi code sau đây chỉ nhằm kiểm tra load balancing có hoạt động.*

Đoạn code sau là một interceptor tùy chỉnh hiện thực thêm một `ClientHttpRequestInterceptor` và override method `intercept` để log đường dẫn và số port của user services mà nó gọi:

```java
@Component
public class CustomLoadBalancerInterceptor implements
    ClientHttpRequestInterceptor {
  private final LoadBalancerClient loadBalancerClient;
  @Override
  public ClientHttpResponse intercept(HttpRequest request,
      byte[] body, ClientHttpRequestExecution
      execution) throws IOException {
    ServiceInstance instance = loadBalancerClient.choose(
        "USER-SERVICES");
    if (instance != null){
      log.info("Calling service instance: host={}, port={}, path={}", instance.getHost(),
          instance.getPort(), request.getURI().getPath());
…
```

Nó sẽ chặn mọi request và log host, port và đường dẫn của user services. Lệnh `ServiceInstance instance = loadBalancerClient.choose("USER-SERVICES")` dùng `loadBalancerClient` để lấy instance của service mà request sẽ được định tuyến tới. Sau đó, trong class `BeansConfiguration`, chúng ta refactor method `restClient`:

```java
public RestClient.Builder restClient(
    CustomLoadBalancerInterceptor
    customLoadBalancerInterceptor) {
  return RestClient.builder()
      .requestInterceptor(customLoadBalancerInterceptor);
```

Chúng ta phải thêm class `CustomLoadBalancerInterceptor` làm tham số của method `restClient` để được inject, và thêm `.requestInterceptor(customLoadBalancerInterceptor)`, thành phần sẽ chặn mọi lời gọi.

Sau khi cấu hình xong, hãy kiểm thử. Trước tiên, khởi động `service-discovery-services`, tiếp đến `authentication-services` và `user-services`. Chạy lệnh sau năm lần cho `user-services` bên trong thư mục `root`, mỗi lần đổi số port:

```bash
mvn spring-boot:run -Dspring-boot.run.arguments="--server.port=8086"
```

Trong ví dụ, user services đã khởi động dùng các port 8081, 8084, 8085, 8086 và 8087, như minh họa trong *Hình 7.6*.

![Hình 7.6. Các instance của user services](images/07-microservices-patterns-with-spring-cloud/fig-06.jpg)

*Hình 7.6. Các instance của user services*

Chạy lệnh `curl` sau vài lần hoặc dùng Postman collection có trong repository:

```bash
curl --location 'http://localhost:8080/v1/api/auth' \
--header 'Content-Type: application/json' \
--data-raw '{
    "username": "user@wxauction.com",
    "password": "test123"}'
```

*Hình 7.7* cho thấy console của authentication services sau vài lời gọi bằng lệnh `curl` ở trên:

![Hình 7.7. Load balancing cho lời gọi tới user services](images/07-microservices-patterns-with-spring-cloud/fig-07.jpg)

*Hình 7.7. Load balancing cho lời gọi tới user services*

Hãy nhìn số port của user service; nó luân phiên giữa các instance user service khả dụng. Instance đầu tiên ở port 8081, và sau khi gọi hết các instance, nó lại bắt đầu gọi 8081. Giờ chúng ta đã xong phần load balancing, hãy chuyển sang Spring Cloud Gateway.

## Routing với Spring Cloud Gateway

Gateway đóng vai trò điểm vào cho các request của client, định tuyến chúng tới service phù hợp trong mạng. Trong kiến trúc microservices, gateway hoạt động như reverse proxy, định tuyến request của client tới microservice phù hợp dựa trên đường dẫn, header hoặc tiêu chí khác của request. Nó đơn giản hóa tương tác của client bằng cách cung cấp một điểm truy cập duy nhất. Nó có thể thực thi bảo mật, quản lý lưu lượng và thực hiện các tác vụ thiết yếu khác để bảo đảm giao tiếp hiệu quả, an toàn giữa client và các service.

### Lợi ích của việc dùng gateway

Khi hiện thực gateway trong kiến trúc microservices, chúng ta có các lợi ích sau:

- **Routing tập trung**: Đơn giản hóa tương tác của client bằng một endpoint duy nhất, chẳng hạn `http://localhost:8072`, để truy cập nhiều service.
- **Bảo mật**: Gateway có thể tăng cường bảo mật bằng cách quản lý tập trung authentication và authorization, bảo đảm chỉ người dùng đã xác minh và được phép mới truy cập được tài nguyên hệ thống. Nó cũng có thể monitor và log mọi request truy cập, cung cấp audit trail toàn diện giúp bạn nhận diện và phản ứng với hoạt động đáng ngờ theo thời gian thực. Hơn nữa, gateway có thể bảo vệ trước các mối đe dọa bảo mật phổ biến như tấn công **SQL injection**, **cross-site scripting** (**XSS**) và **distributed denial-of-service** (**DDoS**) bằng cách lọc và kiểm tra request đến trước khi chúng tới backend service.
- **Load balancing**: Gateway có thể áp dụng chức năng load balancing bằng cách phân phối request đến đều giữa nhiều instance của một service, từ đó cải thiện availability và hiệu năng.
- **Rate limiting**: Gateway có thể giới hạn số request trong một khoảng thời gian bằng cách kiểm soát tốc độ request đến để tránh làm quá tải service. Điều này giúp giảm rủi ro suy giảm chất lượng hoặc ngừng dịch vụ do lưu lượng tăng đột biến.
- **Monitoring và analytics**: Gateway tăng cường monitoring và analytics bằng cách thu thập đầy đủ metric và log từ mọi lưu lượng vào và ra, cung cấp một điểm tập trung để giám sát và phân tích. Cách tiếp cận tập trung này cho phép tổng hợp dữ liệu hiệu năng chi tiết trên mọi service, chẳng hạn thời gian request và response, tỉ lệ lỗi và throughput. Làm vậy giúp nhận diện bottleneck hiệu năng, tối ưu việc sử dụng tài nguyên và tinh chỉnh hệ thống để hiệu quả hơn.

Khi dùng gateway, điều thiết yếu là chú ý đến hai vấn đề chính có thể ảnh hưởng tiêu cực đến kiến trúc microservices. Mối lo thứ nhất là nếu gateway không được thiết kế cho high availability, nó có thể trở thành bottleneck hoặc single point of failure. Cần phân tích và triển khai các chiến lược như load balancing, horizontal scaling, dự phòng trên nhiều vùng địa lý, health monitoring, cơ chế self-healing, rate limiting và chống DDoS để bảo đảm high availability và ngăn mọi single point of failure.

Vấn đề còn lại là latency, vì mỗi request phải đi qua thêm một hop, có thể gây trễ. Đã biết gateway là gì cùng lợi ích và hạn chế của việc có gateway trong kiến trúc microservices, hãy đi sâu vào Spring Cloud Gateway.

### Hiện thực gateway với Spring Cloud Gateway

Spring Cloud Gateway là thư viện thuộc dự án Spring Cloud để xây dựng và deploy API gateway trong kiến trúc microservices bằng Spring WebFlux hoặc Spring Web MVC. Nó cung cấp một số tính năng chính như routing, predicate và filter.

Routing điều hướng request tới các service cụ thể và có thể là tĩnh hoặc động. Route tĩnh được định nghĩa sẵn trong file cấu hình của ứng dụng, còn route động được cấu hình lúc runtime bằng các cơ chế như Eureka. Mỗi route có thể được tùy chỉnh bằng predicate và filter để điều chỉnh logic routing. Predicate là các điều kiện quyết định một request có được định tuyến hay không, còn filter có thể sửa request và response đi vào, đi ra.

Hãy tiến tới phần hiện thực gateway và đi sâu vào các tính năng này. *Hình 7.8* minh họa kiến trúc microservices của hệ thống đấu giá trực tuyến với gateway services.

![Hình 7.8. Kiến trúc microservices đấu giá trực tuyến với gateway](images/07-microservices-patterns-with-spring-cloud/fig-08.jpg)

*Hình 7.8. Kiến trúc microservices đấu giá trực tuyến với gateway*

Gateway services là điểm vào của ứng dụng đấu giá trực tuyến. Mọi lời gọi của client tới bất kỳ service nào đều bắt buộc phải đi qua gateway services. Vì gateway lấy địa chỉ service từ service discovery, nó chuyển hướng lời gọi tới service phù hợp. Giao tiếp giữa các service phía sau gateway được giữ trực tiếp; tức là chúng giao tiếp thẳng với nhau mà không đi qua gateway.

Gateway sẽ là một service mới, `gateway-services`, có thể được tạo bằng Spring Initializr. *Hình 7.9* minh họa các dependency cần thêm vào dự án:

![Hình 7.9. Các dependency của gateway services](images/07-microservices-patterns-with-spring-cloud/fig-09.jpg)

*Hình 7.9. Các dependency của gateway services*

Dependency reactive gateway bổ sung chức năng gateway. Eureka Discovery Client kết nối gateway với service discovery để lấy địa chỉ service và kết nối chính nó. Spring Boot Actuator cung cấp các endpoint chức năng để monitor gateway. Vậy hãy cấu hình gateway để kết nối với discovery services.

### Kết nối gateway với discovery services

Sau khi dự án được tạo, cần cấu hình sau để kết nối gateway với service discovery:

```yaml
spring:
  cloud:
    gateway:
      discovery.locator:
        enabled: true
        lower-case-service-id: true
```

`spring.cloud.gateway.discovery.locator.enable` được cấu hình là `true` cho phép gateway tạo route dựa trên các service đã đăng ký với service discovery, còn `lower-case-service-id` cho phép chúng ta gọi service bằng chữ thường trong URL.

Cấu hình kết nối tới Eureka được lược bỏ vì giống với phần đã bàn trong mục service discovery. Giờ hãy gọi authentication services.

*Hình 7.10* minh họa lời gọi tới authentication services qua gateway.

![Hình 7.10. Gọi authentication services qua gateway](images/07-microservices-patterns-with-spring-cloud/fig-10.jpg)

*Hình 7.10. Gọi authentication services qua gateway*

Nó dùng địa chỉ gateway `http://localhost:8072` để truy cập endpoint của authentication services. Client cũng sẽ dùng cùng địa chỉ này để gọi user services và product services. Spring Boot Actuator cung cấp các endpoint để trực quan hóa các route và cấu hình do gateway quản lý, như trong *Hình 7.11.*

![Hình 7.11. Các route và cấu hình do gateway quản lý](images/07-microservices-patterns-with-spring-cloud/fig-11.jpg)

*Hình 7.11. Các route và cấu hình do gateway quản lý*

Nếu gọi `http://localhost:8072/actuator/gateway/routes`, chúng ta thấy được các route do Spring Cloud Gateway quản lý. Giờ hãy tìm hiểu về predicate và filter.

### Predicate và filter

Trong Spring Cloud Gateway, predicate và filter là các thành phần thiết yếu, quản lý và thao tác trên HTTP request đến và response đi. Chúng đóng vai trò riêng nhưng bổ sung cho nhau trong pipeline xử lý request, cho phép logic routing và xử lý tinh vi.

#### Predicate

Predicate định nghĩa các điều kiện phải thỏa mãn để một request đến được định tuyến tới một backend service cụ thể. Chúng là tiêu chí hay quy tắc quyết định một route nào đó có nên xử lý request hay không. Nó đánh giá nhiều thuộc tính của request đến, chẳng hạn đường dẫn URL, header, query parameter, HTTP method, v.v.

**Predicate dựng sẵn**

Spring Cloud Gateway cung cấp một số predicate dựng sẵn, gồm:

- **After / Before / Between**: Khớp request sau hoặc trước một ngày giờ cụ thể, hoặc giữa hai mốc ngày giờ.
- **Header**: Khớp request dựa trên sự hiện diện của header có tên và giá trị cụ thể.
- **Method**: Khớp request dựa trên HTTP method, chẳng hạn GET hoặc POST.
- **Path**: Khớp request dựa trên đường dẫn URL.
- **Query**: Khớp request dựa trên sự hiện diện của query parameter có tên và giá trị cụ thể.

Predicate dựng sẵn trong Spring Cloud Gateway là cách mạnh mẽ để định nghĩa quy tắc routing dựa trên nhiều thuộc tính của request đến.

#### Filter

Filter là tính năng mạnh mẽ cho phép bạn sửa HTTP request đến và HTTP response đi. Filter có thể áp dụng toàn cục hoặc cho từng route, và đóng vai trò then chốt trong pipeline xử lý nhờ hỗ trợ các cross-cutting concern như authentication, logging, metric và throttling.

**Filter dựng sẵn** Spring Cloud Gateway cung cấp bộ filter dựng sẵn phong phú, xử lý được ngay các tình huống phổ biến. Các filter chính gồm:

- **AddRequestHeader**: Thêm một header vào request
- **AddResponseHeader**: Thêm một header vào response
- **AddRequestParameter**: Thêm một query parameter vào request
- **RewritePath**: Viết lại đường dẫn request bằng regular expression
- **ModifyRequestBody**: Sửa body của request

Đã đến lúc đi sâu vào predicate và filter qua một ví dụ.

### Dùng predicate và filter để sửa URL

Hãy dùng một predicate và một filter để rút ngắn URL của authentication services. Các lời gọi sẽ dùng `authentication` thay cho `authentication-services`, như địa chỉ sau: `http://localhost:8072/authentication/v1/api/auth`. Đoạn cấu hình sau giúp làm được điều này:

```yaml
routes:
  - id: auth
    uri: lb://authentication-services
    predicates:
      - Path=/authentication/**
    filters:
      - RewritePath=/authentication/(?<path>.*), /$\{path}
```

Cấu hình này tạo một route của gateway điều hướng lưu lượng tới service `authentication-services` có load balancing, cụ thể qua URI `uri: lb://authentication-services`.

Predicate `Path` quy định mọi request đến có đường dẫn URL bắt đầu bằng `/authentication/` sẽ được chuyển tới `authentication-services`.

Filter `RewritePath` dùng regular expression để sửa đường dẫn URL của request trước khi nó được chuyển tiếp tới service đích.

Ngoài predicate và filter dựng sẵn, chúng ta còn có thể tạo những custom filter rất mạnh.

### Custom filter

Custom filter cho phép bạn sửa đổi và mở rộng việc xử lý request và response vượt ra ngoài khả năng dựng sẵn. Chúng hiện thực các cross-cutting concern như authentication, logging, rate limiting và biến đổi dữ liệu. Custom filter cho phép kiểm soát luồng lưu lượng tốt hơn, có thể áp dụng toàn cục hoặc cho từng route, và được chia thành pre-filter và post-filter theo giai đoạn thực thi:

- **Pre-filter**: Các filter này được thực thi trước khi request được chuyển tiếp tới downstream service.
- **Post-filter**: Các filter này được thực thi sau khi nhận response từ downstream service nhưng trước khi trả nó về client.

Đoạn code sau kiểm tra thuộc tính `x-correlation-id` trong header của request. Nếu chưa có, nó tạo một giá trị, gửi tới các downstream service, rồi trả lại cho client:

```java
@Component
public class CustomGlobalFilter implements GlobalFilter {
  @Override
  public Mono<Void> filter(ServerWebExchange exchange,
      GatewayFilterChain chain) {
    if (correlationId == null) {
      correlationId = UUID.randomUUID().toString();
      exchange.getRequest().mutate().header(
          "x-correlation-id", correlationId ).build();
    }
    String finalCorrelationId = correlationId;
    return chain.filter(exchange).then
        (Mono.fromRunnable(() -> {
          exchange.getResponse().getHeaders().add(
              "x-correlation-id", finalCorrelationId);
…
```

Để tạo custom filter, class `CustomGlobalFilter` hiện thực interface `GlobalFilter` của Spring Cloud Gateway. Interface `GlobalFilter` chứa một method filter duy nhất với tham số `ServerWebExchange`, biểu diễn HTTP request và response hiện tại, và `GatewayFilterChain`, biểu diễn chuỗi filter mà request sẽ đi qua. Sau chữ ký method, đoạn code tiếp theo là phần hiện thực logic pre-filter, lệnh `exchange.getRequest().mutate().header(CORRELATION_ID, correlationId).build()` thêm thuộc tính `header x-correlation-id` để gửi tới downstream service, còn post-filter được thực thi bên trong lệnh theo kiểu functional programming `chain.filter(exchange).then(Mono.fromRunnable(() -> {`. Lệnh `exchange.getResponse().getHeaders().add( CORRELATION_ID, finalCorrelationId)` thêm thuộc tính `header x-correlation-id` vào header của response.

*Hình 7.12* cho thấy nó được trả về cho client.

![Hình 7.12. Header x-correlation-id được trả về cho client](images/07-microservices-patterns-with-spring-cloud/fig-12.jpg)

*Hình 7.12. Header x-correlation-id được trả về cho client*

Gateway services đã trả header thuộc tính `x-correlation-id` về cho client.

Spring Cloud Gateway quản lý và định tuyến request hiệu quả, cung cấp predicate, filter và các tính năng tích hợp service registry. Những khả năng này tăng tính linh hoạt, bảo mật và hiệu năng. Tuy có thể thêm một chút latency, việc routing, bảo mật và monitoring tập trung khiến nó trở nên thiết yếu để phát triển và quản lý một kiến trúc microservice vững chắc, mở rộng được và hiệu quả.

## Quản lý cấu hình với Spring Cloud Config

Trong kiến trúc microservice, quản lý cấu hình là việc cốt yếu khi ứng dụng mở rộng và số lượng service tăng lên. Quản lý cấu hình cục bộ qua cấu hình của từng ứng dụng gây ra những vấn đề đáng kể, đặc biệt về bảo mật, chẳng hạn mật khẩu database, và việc phải redeploy khi giá trị của một property thay đổi. Tuy đơn giản và phù hợp với dự án nhỏ, quản lý cấu hình cục bộ có thể trở nên cồng kềnh và dễ sai sót khi ứng dụng lớn dần.

Service quản lý cấu hình cung cấp cách tiếp cận tập trung để quản lý cấu hình trên nhiều ứng dụng và môi trường. Service này đưa việc quản lý cấu hình ra bên ngoài (externalize), cho phép cập nhật động và kiểm soát tập trung. *Hình 7.13* minh họa kiến trúc microservices có thêm service quản lý cấu hình.

![Hình 7.13. Service quản lý cấu hình](images/07-microservices-patterns-with-spring-cloud/fig-13.jpg)

*Hình 7.13. Service quản lý cấu hình*

Khi các service khởi động, chúng gọi service quản lý cấu hình để lấy thông tin cấu hình. Dữ liệu cấu hình nằm trong một repository, có thể được đặt dưới source control, chẳng hạn GitHub, một key-value data store, hoặc một database. Đội ngũ có thể thêm hoặc đổi giá trị, và các service đang chạy phải được thông báo về những thay đổi này.

### Hiện thực quản lý cấu hình với Spring Cloud Config

Spring Cloud Config là giải pháp quản lý cấu hình, cho phép lưu trữ tập trung và quản lý các configuration property cho hệ thống phân tán. Nó hỗ trợ nhiều tùy chọn backend lưu trữ, gồm Git, SVN, HashiCorp Consul và Vault, cho phép thay đổi cấu hình có versioning và audit được. Bằng cách tách cấu hình khỏi code ứng dụng, Spring Cloud Config thúc đẩy separation of concerns rõ ràng và giúp quản lý, cập nhật cấu hình mà không cần redeploy ứng dụng. Nó gồm một server đóng vai trò configuration server và một thư viện client để lấy cấu hình, hỗ trợ cập nhật động và bảo đảm nhất quán giữa các môi trường trong kiến trúc microservices.

Dự án dùng một GitHub repository công khai để lưu các file cấu hình tại **https://github.com/wandersonxs/online-auction-configuration.git**. Hãy upload các file cấu hình properties và YAML của dự án lên repository. *Hình 7.14* cho thấy repository với các file đã upload.

![Hình 7.14. Các file cấu hình của dự án trong GitHub repository](images/07-microservices-patterns-with-spring-cloud/fig-14.jpg)

*Hình 7.14. Các file cấu hình của dự án trong GitHub repository*

Có thể bạn đã để ý rằng tên các file cấu hình không phải là `application.properties` hay `application.yaml`. Spring Cloud Config Server cần tên của dự án để xác định đúng cấu hình cho service. Mẫu tên file là *applicationname.properties* hoặc *applicationname-profile.properties*, chẳng hạn `authentication-services.properties`, `authentication-services-dev.properties` và `authentication-services-prod.properties`. Ở đây, chúng ta dùng mẫu mặc định, *applicationname.properties*, không chỉ định profile.

Sau khi repository được tạo và các file được upload, hãy tạo configuration server; service của chúng ta sẽ có tên `configuration-services`.

*Hình 7.15* minh họa các dependency của dự án.

![Hình 7.15. Các dependency của dự án](images/07-microservices-patterns-with-spring-cloud/fig-15.jpg)

*Hình 7.15. Các dependency của dự án*

Spring Cloud Config cho phép quản lý tập trung. Eureka Discovery Client kết nối configuration service với service discovery và client load balancing. Spring Boot Actuator cung cấp các endpoint hữu ích để quản lý configuration server.

Đoạn code sau trình bày class Spring Boot chính với annotation `@EnableConfigServer`:

```java
@EnableConfigServer
@SpringBootApplication
public class ConfigurationServicesApplication {
```

Annotation `@EnableConfigServer` bật Spring Cloud Config Server, và đoạn cấu hình sau tinh chỉnh cấu hình của nó:

```properties
spring.cloud.config.server.git.uri= https://github.com/wandersonxs/online-auction-configuration.git
spring.cloud.config.server.git.default-label=main
```

Property `spring.cloud.config.server.git.uri` đặt địa chỉ GitHub repository chứa các file cấu hình, còn `spring.cloud.config.server.git.default-label` đặt branch để lấy file, ở đây là branch main.

Khi configuration server đã chạy, chúng ta có thể truy cập dữ liệu các file cấu hình tại `http://localhost:8888/authentication-services.yml`, trong đó `authentication-services` là tên service. Ta có thể dùng `.yml` để nhận kết quả dạng `yml` hoặc `.properties` để nhận dạng `properties`, như minh họa trong *Hình 7.16*.

![Hình 7.16. Cấu hình của authentication-services](images/07-microservices-patterns-with-spring-cloud/fig-16.jpg)

*Hình 7.16. Cấu hình của authentication-services*

Dữ liệu cấu hình của `authentication-services` được trình bày dạng properties. Nếu đổi đường dẫn thành `user-services.yml`, dữ liệu cấu hình của user services sẽ được trả về dạng file YAML. Hãy điều chỉnh các service để kết nối tới configuration server và lấy dữ liệu.

### Điều chỉnh các service để kết nối tới configuration server

Hãy lấy authentication services và thiết lập để nó kết nối tới configuration services. Quy trình này giống nhau với mọi service khác.

Thêm các dependency sau vào service:

```xml
<dependency>
  <groupId>org.springframework.cloud</groupId>
  <artifactId>spring-cloud-starter-config</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.cloud</groupId>
    <artifactId>spring-cloud-starter-bootstrap</artifactId>
</dependency>
```

`spring-cloud-starter-config` là client cho phép kết nối tới configuration server. `spring-cloud-starter-bootstrap` bảo đảm các configuration property từ Spring Cloud Config Server được nạp trước khi main application context được khởi tạo. Nói cách khác, thiếu nó, ứng dụng sẽ cố inject một property trước khi lấy được từ configuration server, và ứng dụng sẽ crash.

Đoạn cấu hình sau trình bày các property mới:

```properties
spring.application.name=authentication-services
server.port=8080
spring.config.import=optional:configserver:${CONFIG_SERVER_URI:http://localhost:8888}
```

Tên ứng dụng và cấu hình port nên được khai báo cục bộ trong dự án vì các thiết lập này thiết yếu cho việc khởi động và bootstrapping ban đầu của ứng dụng Spring Boot. Property `spring.config.import=optional:configserver:${CONFIG_SERVER_URI:http://localhost:8888}` yêu cầu Spring Boot lấy cấu hình từ configuration services. Biến môi trường `CONFIG_SERVER_URI` chỉ định URL của service, mặc định là `http://localhost:8888` nếu không được đặt. Tiền tố `optional:` bảo đảm ứng dụng vẫn khởi động được dù configuration services không khả dụng.

Thế là xong! Khi authentication services khởi động, chúng sẽ tra cấu hình trong configuration server. Và nếu chúng ta cập nhật giá trị của một property trong lúc các service đang chạy, thay đổi sẽ được tự động nhận mà không cần restart.

### Chuyện gì xảy ra khi giá trị property thay đổi?

Nếu chúng ta cập nhật giá trị một property của ứng dụng trong GitHub repository, configuration server sẽ phục vụ phiên bản giá trị mới nhất của property đó. Tuy nhiên, nếu ứng dụng đang chạy, Spring Boot sẽ không cập nhật giá trị property cho ứng dụng đang chạy. Vì vậy, chúng ta có thể restart ứng dụng hoặc dùng một annotation do Spring Boot Actuator cung cấp, `@RefreshScope`. Đoạn code sau minh họa điều này:

```java
@RefreshScope
@SpringBootApplication
public class AuthenticationServicesApplication {
```

Annotation `@RefreshScope` đã được thêm vào class ứng dụng Spring Boot chính. Sau đó, Spring Boot Actuator cung cấp endpoint `/actuator/refresh` để lấy các giá trị mới nhất từ configuration server. Có thể chạy lệnh `curl` sau để thực hiện việc refresh này:

```bash
curl -X POST http://localhost:8080/actuator/refresh
```

Đưa cấu hình ra một configuration server bên ngoài và dùng Git repository giúp đơn giản hóa việc quản lý cấu hình, bảo đảm tính nhất quán và dễ cập nhật trên nhiều môi trường và service. Giờ hãy tìm hiểu cách áp dụng resilience cho các service bằng Resilience4J.

## Áp dụng resilience với Resilience4J

Resilience là yếu tố cốt yếu để duy trì sự ổn định và độ tin cậy của hệ thống trong kiến trúc microservices. Resilience là khả năng của hệ thống xử lý lỗi một cách êm thấm và phục hồi sau lỗi. Khác với kiến trúc monolithic, nơi lỗi ở một component có thể khiến toàn bộ hệ thống không khả dụng, microservices có thể được thiết kế để cô lập lỗi và tiếp tục hoạt động trơn tru. Đây là lúc các resilience pattern và công cụ như Resilience4J phát huy tác dụng. Chúng ta sẽ khám phá năm client-side resilience pattern chính: circuit breaker, retry, rate limiter, bulkhead và fallback.

Client-side resilience pattern là các chiến lược và kỹ thuật áp dụng ở phía client để xử lý lỗi và bảo đảm hệ thống phân tán vận hành trơn tru, chủ yếu khi giao tiếp với các microservice. Các pattern này giúp client đối phó với khả năng service không khả dụng, vấn đề latency và các lỗi khác, cải thiện độ tin cậy tổng thể và trải nghiệm người dùng. Hãy bắt đầu với circuit breaker pattern.

### Circuit breaker

Circuit breaker pattern ngăn client liên tục gọi một service đang lỗi. Nó theo dõi số lỗi gần đây, và nếu đạt ngưỡng, nó ngắt mạch và ngừng gửi request trong một khoảng thời gian định trước, cho service đang lỗi thời gian phục hồi. Circuit breaker có ba trạng thái: open, half-open và closed. *Hình 7.17* minh họa các trạng thái và luồng của circuit breaker.

![Hình 7.17. Các trạng thái và luồng của circuit breaker](images/07-microservices-patterns-with-spring-cloud/fig-17.jpg)

*Hình 7.17. Các trạng thái và luồng của circuit breaker*

Luồng của circuit breaker như sau:

1. Request thường đi qua khi ở trạng thái closed, nhưng nếu số lỗi vượt ngưỡng, circuit breaker chuyển sang trạng thái open.
2. Ở trạng thái open, request bị chặn để tránh phát sinh thêm lỗi. Sau một khoảng timeout, nó chuyển sang trạng thái half-open.
3. Ở trạng thái half-open, chỉ một số lượng giới hạn request thử được cho phép.
4. Nếu thành công, trạng thái quay lại closed; nếu không, nó trở về open.

Giờ chúng ta đã biết circuit breaker hoạt động ra sao, hãy hiện thực nó. Authentication service gọi user service để lấy role, vậy hãy lấy trường hợp này để hiện thực circuit breaker pattern bằng Resilience4J.

Cần thêm các dependency sau vào authentication services để bật circuit breaker resilience pattern:

```xml
<dependency>
  <groupId>io.github.resilience4j</groupId>
  <artifactId>resilience4j-spring-boot3</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-aop</artifactId>
</dependency>
```

`resilience4j-spring-boot3` giúp quản lý circuit breaker trong ứng dụng Spring Boot dễ hơn bằng cách tích hợp Resilience4J với Spring Cloud. Dependency `spring-boot-starter-aop` cần thiết để dùng các annotation của Resilience4J trong ứng dụng Spring Boot, vì các annotation này dựa vào Spring AOP để áp dụng logic circuit breaker và các cross-cutting concern khác.

Giờ trong authentication services, hãy bật circuit breaker khi gọi user services để lấy role của người dùng:

```java
public class UserRestApi implements UserRepository {
  @CircuitBreaker(name = "userServices")
  @Override
  public List<String> getRolesByUsername(String username){…
```

Annotation `@CircuitBreaker` kích hoạt circuit breaker cho method `getRolesByUserName`, method lấy role của người dùng. `userServices` được dùng làm instance trong cấu hình circuit breaker, như đoạn cấu hình sau:

```yaml
resilience4j.circuitbreaker:
  instances:
    userServices:
      register-health-indicator: true
      wait-duration-in-open-state: 10s
      failure-rate-threshold: 10
      slow-call-rate-threshold: 10
      slow-call-duration-threshold: 1s
      minimum-number-of-calls: 5
      automatic-transition-from-open-to-half-open-enabled: true
```

Bên dưới `instances`, chúng ta định nghĩa các circuit breaker riêng cho từng service, chẳng hạn `userServices` hoặc service khác khi cần.

Khi được đặt là `true`, `register-health-indicator` bật health indicator của circuit breaker. Điều này cho phép monitor circuit breaker qua các endpoint của Spring Boot Actuator, cung cấp thông tin trạng thái health của circuit breaker. Thông tin này giúp hiểu trạng thái hiện tại của breaker (closed, open, half-open) và health tổng thể.

`wait-duration-in-open-state` chỉ định circuit breaker ở trạng thái open bao lâu trước khi chuyển sang half-open. Ví dụ, nếu circuit breaker nhảy sang open do vượt ngưỡng tỉ lệ lỗi hoặc tỉ lệ lời gọi chậm, nó sẽ chờ 10 giây trước khi chuyển sang half-open để kiểm tra service bên ngoài đã phục hồi chưa. `failure-rate-threshold` đặt ngưỡng tỉ lệ lỗi theo phần trăm. Nếu phần trăm lời gọi thất bại vượt 10%, circuit breaker sẽ nhảy sang trạng thái open.

`slow-call-rate-threshold` đặt ngưỡng tỉ lệ lời gọi chậm theo phần trăm. Nếu phần trăm lời gọi chậm vượt 10%, circuit breaker sẽ xem đây là một yếu tố để nhảy sang trạng thái open.

`slow-call-duration-threshold` định nghĩa thời gian bao lâu thì một lời gọi bị coi là chậm. Bất kỳ lời gọi nào mất tối đa 1 giây được xem là lời gọi chậm. Ngưỡng này được dùng cùng `slow-call-rate-threshold` để quyết định circuit breaker có nên nhảy sang trạng thái open không.

Tham số `minimum-number-of-calls` chỉ định số lời gọi tối thiểu cần có trước khi tính tỉ lệ lỗi và tỉ lệ lời gọi chậm. Circuit breaker chỉ xét việc nhảy sang trạng thái open khi đã có ít nhất năm lời gọi.

`automatic-transition-from-open-to-half-open-enabled` đặt là `true` sẽ tự động chuyển từ open sang half-open.

Hãy kiểm thử phần hiện thực circuit breaker.

#### Kiểm thử circuit breaker

Sau khi thiết lập circuit breaker, chạy mọi service trừ user services. Đừng chạy user services.

Giờ hãy gọi endpoint của authentication services, `http://localhost:8080/v1/api/auth`, vài lần. *Hình 7.17* cho thấy kết quả.

![Hình 7.18. Circuit breaker ở trạng thái open](images/07-microservices-patterns-with-spring-cloud/fig-18.jpg)

*Hình 7.18. Circuit breaker ở trạng thái open*

Điều này cho thấy circuit breaker của user service đang open và không cho phép thêm lời gọi nào cho đến khi nó closed trở lại, và *Hình 7.19* trình bày các metric của nó.

![Hình 7.19. Metric của circuit breaker cho userServices](images/07-microservices-patterns-with-spring-cloud/fig-19.jpg)

*Hình 7.19. Metric của circuit breaker cho userServices*

Các metric được lấy qua endpoint của Spring Boot Actuator, `http://localhost:8080/actuator/circuitbreakers`, endpoint này trình bày tỉ lệ lỗi, tỉ lệ lời gọi chậm, số lời gọi không được phép, trạng thái circuit breaker, v.v.

Còn nhiều tham số khác để tinh chỉnh cấu hình, và tài liệu Spring Cloud Resilience4J rất đáng để tìm hiểu. Giờ hãy xem fallback pattern.

### Fallback

Fallback pattern cung cấp response hoặc hành vi thay thế khi request tới một service thất bại. Đó có thể là giá trị mặc định, response đã cache, hoặc lời gọi tới một service khác.

Chúng ta chỉ cần chỉ định `fallbackMethod` trong annotation `@CircuitBreaker` để hiện thực fallback trong code:

```java
@CircuitBreaker(name = "userServices",
    fallbackMethod = "getRolesFromCache")
public List<String> getRolesByUsername(String username){
```

Chúng ta cần tạo method `getRolesFromCache` bằng đoạn code sau:

```java
public List<String> getRolesFromCache(String username, Throwable t){
  return List.of("ROLE_GUEST");
}
```

`fallbackMethod` phải tuân theo cùng kiểu trả về và tham số như method gốc, cộng thêm tham số `Throwable`, là tham số cuối cùng.

Đừng chạy user services để kiểm thử fallback. Sau khi nhận token trả về, hãy kiểm tra nó tại [**https://jwt.io**](https://jwt.io/). Token chứa `ROLE_GUEST` do fallback trả về. Giờ hãy chuyển sang retry pattern.

### Retry

Retry pattern cho phép client tự động thử lại một request thất bại một số lần nhất định trước khi bỏ cuộc. Điều này hữu ích với các lỗi tạm thời (transient error) như network timeout, rate limiting và service không khả dụng, vốn có thể được giải quyết ở lần thử sau.

Hiện thực retry bằng Resilience4J rất đơn giản. Đoạn code sau được thêm phía trên hàm `getRolesByUsername`, hàm đã được dùng để bật circuit breaker:

```java
@Retry(name = "userServicesRetry",
    fallbackMethod = "getRolesFromCache")
```

Annotation `@Retry` bật retry pattern, và đoạn cấu hình sau thiết lập cơ chế retry:

```yaml
resilience4j.retry:
  instances:
    userServicesRetry:
      max-attempts: 3
      wait-duration: 1s
  metrics:
    enabled: true
```

Nó định nghĩa các thiết lập retry cho instance `userServicesRetry`. Tham số `max-attempts` chỉ định tối đa ba lần thử, với khoảng nghỉ một giây giữa các lần qua tham số `wait-duration`. Khối `metrics` bật việc thu thập metric để theo dõi hành vi retry. Thiết lập này giúp xử lý lỗi tạm thời bằng cách thử lại thao tác và cho khả năng quan sát quá trình retry qua metric.

Đừng chạy user services để kiểm thử retry. Nếu debug code, bạn sẽ thấy sau ba lần thử lại, nó gọi fallback `getRolesFromCache`, trả về role `ROLE_GUEST`. Pattern tiếp theo chúng ta khám phá là rate limiter.

### Rate limiter

Rate limiter pattern kiểm soát tốc độ request gửi tới một service để tránh làm nó quá tải. Nó giới hạn số request trong một khoảng thời gian nhất định.

Để hiện thực rate limit, cần thêm dependency sau:

```xml
<dependency>
  <groupId>io.github.resilience4j</groupId>
  <artifactId>resilience4j-ratelimiter</artifactId>
</dependency>
```

Thêm annotation `@RateLimiter` phía trên method để hiện thực rate limiter, như đoạn code sau:

```java
@RateLimiter(name = "userServicesRateLimiter")
public List<String> getRolesByUsername(String username) {
```

Sau đó, chúng ta cần khai báo cấu hình rate limiter, như đoạn cấu hình sau:

```yaml
resilience4j:
  ratelimiter:
    metrics:
      enabled: true
    instances:
      userServicesRateLimiter:
        register-health-indicator: true
        limit-for-period: 5
        limit-refresh-period: 60s
```

Phần instances định nghĩa các thiết lập rate limiter riêng cho `userServicesRateLimiter`. `register-health-indicator` bật health indicator cho rate limiter, cho phép monitor nó qua các endpoint của Spring Boot Actuator. `limit-for-period` chỉ định tối đa năm lời gọi được phép trong mỗi chu kỳ refresh, `limit-refresh-period`, ở đây là 60 giây.

Thiết lập này giúp kiểm soát tốc độ request tới một service, ngăn quá tải, bảo đảm sử dụng công bằng và cho khả năng quan sát hành vi của rate limiter qua metric và health indicator.

Để kiểm thử, khởi động mọi service và gọi endpoint authentication, `http://localhost:8080/v1/api/auth`, vài lần. *Hình 7.20* cho thấy kết quả khi chạm giới hạn rate limiter.

![Hình 7.20. Kết quả của rate limiter](images/07-microservices-patterns-with-spring-cloud/fig-20.jpg)

*Hình 7.20. Kết quả của rate limiter*

Khi đã chạm giới hạn rate limiter, các lời gọi tiếp theo chỉ được phép khi một khung thời gian mới bắt đầu. Hãy khám phá pattern cuối cùng, bulkhead pattern.

### Bulkhead

Bulkhead pattern cô lập các phần khác nhau của hệ thống để ngăn lỗi ở một component lan sang component khác, chẳng hạn lưu lượng lớn tới user services lan sang product services. Có thể đạt được điều này bằng cách cấp phát tài nguyên riêng, chẳng hạn thread pool, cho các service hoặc chức năng khác nhau. Resilience4j cung cấp hai loại bulkhead: **SEMAPHORE**, giới hạn số lời gọi đồng thời, lý tưởng cho các thao tác nhẹ, non-blocking trong một JVM, và **TREADPOOL**, dùng hàng đợi có giới hạn và thread pool để xử lý request, phù hợp với lời gọi blocking hoặc thao tác I/O nhờ quản lý các thread đồng thời và xếp hàng request vượt mức.

Đoạn code sau hiện thực bulkhead pattern:

```java
@Bulkhead(name = "userServicesBulkhead", type = Bulkhead.Type.SEMAPHORE)
public List<String> getRolesByUsername(String username) {
```

Với Resilience4J, chúng ta chỉ cần thêm annotation `@Bulkhead` phía trên method và khai báo `type` của nó, chẳng hạn `SEMAPHORE`.

Đoạn cấu hình sau cung cấp cấu hình cho bulkhead pattern:

```yaml
resilience4j:
  bulkhead:
    instances:
      userServicesBulkhead:
        max-concurrent-calls: 3
        max-wait-duration: 1s
    metrics:
      enabled: true
```

Trong phần `instances`, cấu hình chỉ định các thiết lập bulkhead riêng cho `userServicesBulkhead`. Thiết lập `max-concurrent-calls` cho phép tối đa ba lời gọi đồng thời. Thiết lập `max-wait-duration` đặt thời gian chờ tối đa là một giây, nghĩa là nếu bulkhead đã đầy, một thread sẽ chờ tối đa một giây để được cấp phép trước khi thất bại. Khối `metrics` bật việc thu thập và công bố các metric liên quan đến bulkhead. Thiết lập này giúp kiểm soát số lời gọi đồng thời tới một service.

Để kiểm thử, thêm đoạn code sau vào đầu method `getUserRoles` của class `UserController`:

```java
Thread.sleep(20000);
```

Khởi động mọi service và gọi endpoint authentication `http://localhost:8080/v1/api/auth` vài lần. *Hình 7.21* trình bày kết quả trả về của bulkhead.

![Hình 7.21. Kết quả của bulkhead](images/07-microservices-patterns-with-spring-cloud/fig-21.jpg)

*Hình 7.21. Kết quả của bulkhead*

Khi đạt giới hạn ba lời gọi đồng thời, lời gọi thứ tư không được phép vì bulkhead đã đầy.

Khác biệt giữa rate limiter và bulkhead là cái trước giới hạn tổng số lời gọi trong một khung thời gian, còn cái sau giới hạn số lời gọi đồng thời.

### Trình bày ứng dụng theo kiến trúc microservices

Giờ ứng dụng đấu giá trực tuyến đã được hiện thực hoàn chỉnh theo kiến trúc microservices, kiến trúc của nó được trình bày trong *Hình 7.22*.

![Hình 7.22. Ứng dụng đấu giá trực tuyến theo kiến trúc microservices](images/07-microservices-patterns-with-spring-cloud/fig-22.jpg)

*Hình 7.22. Ứng dụng đấu giá trực tuyến theo kiến trúc microservices*

Hình này minh họa ứng dụng đấu giá trực tuyến hoàn chỉnh, được xây dựng theo kiến trúc microservices. Trong thiết lập này, client gửi request tới gateway services, rồi gateway định tuyến các request đó tới domain service phù hợp như authentication, users và product services. Mọi service đều được đăng ký với một công cụ service discovery (Eureka), cho phép tra cứu và giao tiếp động.

Configuration services đảm nhiệm quản lý cấu hình tập trung. Chúng lấy thiết lập từ GitHub và áp dụng cho mọi service. Việc hiện thực client-side load balancing và các resilience pattern như circuit breaker, fallback, retry, rate limiter và bulkhead tiếp tục tăng cường kiến trúc bằng cách bảo đảm service ổn định và đáng tin cậy, ngay cả khi tải cao hoặc một phần hệ thống bị lỗi.

Kiến trúc này thể hiện một số đặc điểm chính: nó hỗ trợ scalability bằng cách cho phép các microservice scale độc lập, cho phép service discovery động qua Eureka, duy trì cấu hình tập trung nhất quán qua configuration services, và thúc đẩy loose coupling bằng cách giảm thiểu phụ thuộc nhờ tương tác qua gateway.

## Tóm tắt

Trong chương này, chúng ta đã khám phá các microservices pattern với Spring Cloud. Chúng ta tập trung vào service discovery, load balancing, gateway, quản lý cấu hình và các resilience pattern.

Chúng ta đã bàn chi tiết về service discovery, nhấn mạnh các cơ chế động cho phép các service giao tiếp liền mạch. Chúng ta dùng Eureka làm case study cho phần này.

Tiếp theo, chúng ta đề cập tầm quan trọng của load balancing trong việc phân phối lưu lượng mạng giữa nhiều server để nâng cao hiệu năng và độ tin cậy. Chúng ta đã đưa ra các bước thực hành để hiện thực client-side load balancing bằng Spring Cloud LoadBalancer và nêu bật vai trò của nó trong việc cải thiện độ vững chắc của hệ thống.

Ngoài ra, chúng ta đi sâu vào việc hiện thực gateway với Spring Cloud Gateway, giải thích cách gateway đóng vai trò reverse proxy để tập trung routing, tăng cường bảo mật và quản lý HTTP request hiệu quả. Chúng ta cũng bàn về cách dùng predicate và filter để tùy chỉnh logic routing.

Chương cũng khám phá quản lý cấu hình bằng Spring Cloud Config, minh họa lợi ích của quản lý cấu hình tập trung cho hệ thống phân tán. Chúng ta đã giải thích cách externalize các configuration property và điều chỉnh microservice để kết nối tới configuration server.

Cuối cùng, chúng ta giới thiệu các resilience pattern dùng Resilience4J như circuit breaker, retry, rate limiter, bulkhead và fallback. Các pattern này thiết yếu cho sự ổn định và độ tin cậy của hệ thống nhờ xử lý lỗi êm thấm và bảo đảm vận hành liền mạch.

Nhìn chung, chương này đã trang bị cho bạn kiến thức toàn diện về service discovery, load balancing, gateway, quản lý cấu hình và resilience pattern trong kiến trúc microservices. Những kiến thức này vô cùng giá trị để tạo ra các ứng dụng dựa trên microservices vững chắc, mở rộng được và bảo trì được.

Trong ***Chương 8****, Event-Driven Architecture*, chúng ta sẽ khám phá các nguyên tắc cốt lõi và ứng dụng thực tiễn của event-driven architecture dùng Spring Cloud Stream.

## Câu hỏi

1. Eureka hỗ trợ giao tiếp động giữa các microservice như thế nào?
2. Client-side load balancing cải thiện hiệu năng hệ thống trong microservices ra sao?
3. Spring Cloud Gateway cung cấp những tính năng chính nào để quản lý API request trong microservices?
4. Predicate và filter trong Spring Cloud Gateway dùng để làm gì, và chúng phối hợp với nhau thế nào?
5. Vì sao quản lý cấu hình tập trung quan trọng trong microservices, và Spring Cloud Config hỗ trợ việc này ra sao?
6. Circuit breaker pattern trong Resilience4J dùng để làm gì, và nó tăng resilience của hệ thống như thế nào?
