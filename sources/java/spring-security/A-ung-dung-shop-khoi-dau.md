# Phụ lục A. Ứng dụng shop khởi đầu: tự dựng project thực hành

> **Về tài liệu này.** Đây **không** phải một phần của sách *Spring Security in Action*. Đây là tài liệu tự biên của DevPrep: toàn bộ mã nguồn của ứng dụng "shop" mà chương trình **Thực hành Spring Security in Action** dùng làm nền. Chương trình thực hành chỉ có nội dung, không kèm kho mã hay công cụ chấm: bạn tự dựng project theo tài liệu này trên máy mình, rồi qua từng buổi thêm Spring Security vào nó.

Shop gồm ba service Spring Boot nhỏ (`gateway`, `catalog`, `order`) và một module chung `common`. Bản ở đây là **bản gốc chưa có bảo mật**. Các buổi của chương 2–12 làm việc trên `order`; các chương sau mới đụng tới `catalog` và `gateway`.

**Trong tài liệu này:**

- Yêu cầu máy và các phiên bản đã đo
- Cấu trúc thư mục và nội dung từng tệp (24 tệp)
- Lệnh build, test, chạy và kết quả mong đợi
- Quy ước làm việc qua các buổi: commit, mốc, quay lui, sổ tay trả lời
- Biến thể đóng container của cùng ứng dụng (chương trình thực hành CKA dùng)

---

## A.1 Yêu cầu máy

| Cần | Ghi chú |
|---|---|
| `git` | Mỗi buổi kết thúc bằng một commit và một tag; quay lui cũng bằng git (mục A.6) |
| JDK 21 hoặc 25 | `pom.xml` đặt `java.version=21`. Cả hai JDK đã chạy hết bộ test của bản gốc |
| Maven | Đã đo với Maven 3.9.14 |
| Cổng 8080, 8081, 8082 trống | `gateway`, `catalog`, `order` khi bạn tự chạy service. Test tự bật app trên cổng ngẫu nhiên nên không cần các cổng này |
| RAM | Một JVM `order` (H2, JDK 21, không đặt `-Xmx`) có RSS khoảng 254 MB. `POST /orders` cần thêm `catalog`, tức hai JVM |

Không cần Docker, không cần máy ảo: thiếu biến `DB_URL` thì `order` và `catalog` dùng H2 trong bộ nhớ.

### `JAVA_HOME` và `java` có thể là hai JDK khác nhau

Maven chạy bằng JDK của `JAVA_HOME`, còn lệnh `java` (dùng cho `java -jar …`) lấy theo `PATH`. Trên máy đo, hai thứ này là hai JDK khác nhau:

```bash
mvn -v          # Java version: 25.0.4, vendor: Microsoft …   (theo JAVA_HOME)
java -version   # openjdk version "21.0.11" … Corretto         (theo PATH)
```

Muốn Maven dùng JDK 21 trên macOS (đã thử: `mvn -v` báo `Java version: 21.0.11`):

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
```

## A.2 Phiên bản đã đo

Mọi số dưới đây lấy từ `mvn dependency:tree`, từ `spring-boot-dependencies-4.1.2.pom` và từ siêu dữ liệu Maven Central, đo ngày 2026-11-14. Nội dung các buổi thực hành (tên lớp, thứ tự filter, thông báo lỗi, đoạn log) được đo trên đúng các phiên bản này; dùng phiên bản khác thì bạn có thể thấy khác.

| Thành phần | Phiên bản | Nguồn |
|---|---|---|
| Spring Boot (parent) | 4.1.2 | `pom.xml`, `dependency:tree` |
| Spring Framework | 7.0.10 | `spring-framework.version` trong BOM Boot 4.1.2 |
| Spring Security | **7.1.2** | `spring-security.version` trong BOM. Bản gốc chưa có Spring Security nên `dependency:tree` chưa liệt kê; đây là bản Boot 4.1.2 kéo vào khi bạn thêm `spring-boot-starter-security` ở buổi s01 |
| Tomcat nhúng | 11.0.27 (`tomcat-embed-core`) | `dependency:tree` |
| H2 | 2.4.240 (runtime) | `dependency:tree` |
| JUnit Jupiter | 6.0.3 | `junit-jupiter.version` trong BOM |
| maven-surefire-plugin | 3.5.6 | log `mvn test` |
| JDK dùng để đo | Amazon Corretto 21.0.11 và Microsoft OpenJDK 25.0.4 | `mvn -v` |

**Ghi chú cho các chương 13–16 (authorization server).** Đã xác minh trên Maven Central (POM của Boot 4.1.2 và siêu dữ liệu), nhưng **chưa** thêm vào ứng dụng nên chưa quan sát chúng chạy:

- Starter `org.springframework.boot:spring-boot-starter-security-oauth2-authorization-server`, do BOM Boot 4.1.2 quản lý (không cần ghi phiên bản). Nó kéo `spring-boot-starter`, `spring-boot-starter-security`, `spring-boot-starter-webmvc` và `spring-boot-security-oauth2-authorization-server`.
- Trong BOM còn một starter thứ hai, `org.springframework.boot:spring-boot-starter-oauth2-authorization-server` (4.1.2), POM cùng danh sách phụ thuộc. Chưa xác minh quan hệ giữa hai starter.
- Thư viện lõi `org.springframework.security:spring-security-oauth2-authorization-server`: dòng 1.x (đến 1.5.8) là dòng độc lập cũ; từ 7.0.0 nó cùng số phiên bản với Spring Security. Với Boot 4.1.2 là 7.1.2.

## A.3 Cấu trúc thư mục

Tạo một thư mục cho project (tài liệu và các buổi gọi nó là `shop/`), rồi tạo các tệp theo cây dưới đây. Tên package, tên lớp và tên tệp phải giữ đúng: các buổi thực hành nhắc tới chúng.

```text
shop/
├── .gitignore
├── pom.xml                                    # POM cha: 4 module, Spring Boot 4.1.2, Java 21
├── common/
│   ├── pom.xml
│   └── src/main/java/shop/common/InternalController.java
├── catalog/
│   ├── pom.xml
│   └── src/
│       ├── main/java/shop/catalog/{CatalogApplication,ProductController}.java
│       ├── main/resources/{application.yml,schema.sql,data.sql}
│       └── test/java/shop/catalog/{CatalogTest,CatalogV2Test}.java
├── order/
│   ├── pom.xml
│   └── src/
│       ├── main/java/shop/order/{OrderApplication,OrderController}.java
│       ├── main/resources/{application.yml,schema.sql}
│       └── test/java/shop/order/{OrderTest,OrderCatalogDownTest}.java
└── gateway/
    ├── pom.xml
    └── src/
        ├── main/java/shop/gateway/{GatewayApplication,GatewayController}.java
        ├── main/resources/application.yml
        └── test/java/shop/gateway/GatewayTest.java
```

## A.4 Nội dung từng tệp

Đường dẫn in đậm phía trên mỗi khối là đường dẫn của tệp tính từ gốc project `shop/`.

### Gốc project

**`.gitignore`**

```text
/target/
/*/target/
*.tar
```

**`pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.1.2</version>
    <relativePath/>
  </parent>

  <groupId>ssia</groupId>
  <artifactId>ssia-parent</artifactId>
  <version>1.0</version>
  <packaging>pom</packaging>

  <modules>
    <module>common</module>
    <module>gateway</module>
    <module>catalog</module>
    <module>order</module>
  </modules>

  <properties>
    <java.version>21</java.version>
  </properties>
</project>
```

### Module `common`

**`common/pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>ssia</groupId>
    <artifactId>ssia-parent</artifactId>
    <version>1.0</version>
  </parent>
  <artifactId>common</artifactId>

  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc</artifactId>
    </dependency>
  </dependencies>
</project>
```

**`common/src/main/java/shop/common/InternalController.java`**

```java
package shop.common;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Endpoint cố ý gây tải để luyện HPA, requests/limits và troubleshooting. */
@RestController
public class InternalController {

  private static final long MAX_MS = 120_000;
  private static final int MAX_MB = 4096;

  private final List<byte[]> held = new ArrayList<>();

  /** Đốt CPU trong {@code ms} mili giây (vòng lặp bận). */
  @GetMapping("/internal/burn")
  public Map<String, Object> burn(@RequestParam(defaultValue = "1000") long ms) {
    long end = System.nanoTime() + Math.min(Math.max(ms, 0), MAX_MS) * 1_000_000L;
    double x = 0;
    while (System.nanoTime() < end) {
      x += Math.sqrt(x + 1);
    }
    return Map.of("burnedMs", ms, "x", x > 0);
  }

  /** Giữ thêm {@code mb} MB bộ nhớ heap cho tới khi process khởi động lại. */
  @GetMapping("/internal/alloc")
  public Map<String, Object> alloc(@RequestParam(defaultValue = "64") int mb) {
    int want = Math.min(Math.max(mb, 0), MAX_MB);
    synchronized (held) {
      for (int i = 0; i < want; i++) {
        byte[] chunk = new byte[1024 * 1024];
        java.util.Arrays.fill(chunk, (byte) 1); // chạm vào trang nhớ để RSS tăng thật
        held.add(chunk);
      }
      return Map.of("allocatedMb", held.size());
    }
  }

  /** Trả lời chậm sau {@code ms} mili giây. */
  @GetMapping("/internal/slow")
  public Map<String, Object> slow(@RequestParam(defaultValue = "1000") long ms)
      throws InterruptedException {
    Thread.sleep(Math.min(Math.max(ms, 0), MAX_MS));
    return Map.of("sleptMs", ms);
  }
}
```

### Module `catalog`

**`catalog/pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>ssia</groupId>
    <artifactId>ssia-parent</artifactId>
    <version>1.0</version>
  </parent>
  <artifactId>catalog</artifactId>

  <dependencies>
    <dependency>
      <groupId>ssia</groupId>
      <artifactId>common</artifactId>
      <version>${project.version}</version>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-jdbc</artifactId>
    </dependency>
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>com.h2database</groupId>
      <artifactId>h2</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc-test</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <finalName>catalog</finalName>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

**`catalog/src/main/java/shop/catalog/CatalogApplication.java`**

```java
package shop.catalog;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"shop.catalog", "shop.common"})
public class CatalogApplication {
  public static void main(String[] args) {
    SpringApplication.run(CatalogApplication.class, args);
  }
}
```

**`catalog/src/main/java/shop/catalog/ProductController.java`**

```java
package shop.catalog;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProductController {

  /** Từ v2 sản phẩm có thêm trường discount (phần trăm). */
  public record Product(long id, String name, BigDecimal price, Integer discount) {}

  private final JdbcClient jdbc;
  private final boolean v2;

  public ProductController(JdbcClient jdbc, @Value("${app.version}") String version) {
    this.jdbc = jdbc;
    this.v2 = version.startsWith("2");
  }

  @GetMapping("/products")
  public List<Product> list() {
    return jdbc.sql("SELECT id, name, price FROM products ORDER BY id")
        .query((rs, i) -> toProduct(rs.getLong("id"), rs.getString("name"), rs.getBigDecimal("price")))
        .list();
  }

  @GetMapping("/products/{id}")
  public ResponseEntity<Product> get(@PathVariable long id) {
    return jdbc.sql("SELECT id, name, price FROM products WHERE id = ?")
        .param(id)
        .query((rs, i) -> toProduct(rs.getLong("id"), rs.getString("name"), rs.getBigDecimal("price")))
        .optional()
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.notFound().build());
  }

  private Product toProduct(long id, String name, BigDecimal price) {
    return new Product(id, name, price, v2 ? 10 : null);
  }
}
```

**`catalog/src/main/resources/application.yml`**

```yaml
spring:
  application:
    name: catalog
  jackson:
    default-property-inclusion: non_null
  lifecycle:
    timeout-per-shutdown-phase: 20s
  datasource:
    url: ${DB_URL:jdbc:h2:mem:shop;DB_CLOSE_DELAY=-1}
    username: ${DB_USER:sa}
    password: ${DB_PASSWORD:}
  sql:
    init:
      mode: always
      continue-on-error: true
server:
  port: ${SERVER_PORT:8081}
  shutdown: graceful
management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      probes:
        enabled: true
app:
  version: ${APP_VERSION:1.0}
```

**`catalog/src/main/resources/schema.sql`**

```sql
CREATE TABLE IF NOT EXISTS products (
  id    BIGINT PRIMARY KEY,
  name  VARCHAR(100) NOT NULL,
  price NUMERIC(10, 2) NOT NULL
);
```

**`catalog/src/main/resources/data.sql`**

```sql
INSERT INTO products (id, name, price)
SELECT 1, 'Bàn phím cơ', 49.90 WHERE NOT EXISTS (SELECT 1 FROM products WHERE id = 1);
INSERT INTO products (id, name, price)
SELECT 2, 'Chuột không dây', 19.90 WHERE NOT EXISTS (SELECT 1 FROM products WHERE id = 2);
INSERT INTO products (id, name, price)
SELECT 3, 'Màn hình 27 inch', 229.00 WHERE NOT EXISTS (SELECT 1 FROM products WHERE id = 3);
```

**`catalog/src/test/java/shop/catalog/CatalogTest.java`**

```java
package shop.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class CatalogTest {

  @LocalServerPort int port;

  HttpResponse<String> get(String path) throws Exception {
    return HttpClient.newHttpClient().send(
        HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).build(),
        HttpResponse.BodyHandlers.ofString());
  }

  @Test
  void listsThreeSeedProductsWithoutDbUrl() throws Exception {
    HttpResponse<String> r = get("/products");
    assertThat(r.statusCode()).isEqualTo(200);
    assertThat(r.body().split("\"name\"", -1)).hasSize(4);
    assertThat(r.body()).doesNotContain("discount");
  }

  @Test
  void unknownProductIs404() throws Exception {
    assertThat(get("/products/999").statusCode()).isEqualTo(404);
  }

  @Test
  void knownProductIs200() throws Exception {
    assertThat(get("/products/1").statusCode()).isEqualTo(200);
  }

  @Test
  void readinessIsUp() throws Exception {
    HttpResponse<String> r = get("/actuator/health/readiness");
    assertThat(r.statusCode()).isEqualTo(200);
    assertThat(r.body()).contains("\"UP\"");
  }
}
```

**`catalog/src/test/java/shop/catalog/CatalogV2Test.java`**

```java
package shop.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "APP_VERSION=2.0")
class CatalogV2Test {

  @LocalServerPort int port;

  @Test
  void v2ProductsHaveDiscount() throws Exception {
    HttpResponse<String> r = HttpClient.newHttpClient().send(
        HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/products/1")).build(),
        HttpResponse.BodyHandlers.ofString());
    assertThat(r.body()).contains("\"discount\":10");
  }
}
```

### Module `order`

**`order/pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>ssia</groupId>
    <artifactId>ssia-parent</artifactId>
    <version>1.0</version>
  </parent>
  <artifactId>order</artifactId>

  <dependencies>
    <dependency>
      <groupId>ssia</groupId>
      <artifactId>common</artifactId>
      <version>${project.version}</version>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-jdbc</artifactId>
    </dependency>
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>com.h2database</groupId>
      <artifactId>h2</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc-test</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <finalName>order</finalName>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

**`order/src/main/java/shop/order/OrderApplication.java`**

```java
package shop.order;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"shop.order", "shop.common"})
public class OrderApplication {
  public static void main(String[] args) {
    SpringApplication.run(OrderApplication.class, args);
  }
}
```

**`order/src/main/java/shop/order/OrderController.java`**

```java
package shop.order;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@RestController
public class OrderController {

  public record NewOrder(long productId, int qty) {}

  public record Order(long id, long productId, int qty, Instant createdAt) {}

  private final JdbcClient jdbc;
  private final RestClient catalog;

  public OrderController(JdbcClient jdbc, @Value("${app.catalog-url}") String catalogUrl) {
    this.jdbc = jdbc;
    this.catalog = RestClient.builder().baseUrl(catalogUrl).build();
  }

  @PostMapping("/orders")
  public ResponseEntity<?> create(@RequestBody NewOrder req) {
    if (req.qty() < 1) {
      return error(HttpStatus.BAD_REQUEST, "qty phải >= 1");
    }
    try {
      catalog.get().uri("/products/{id}", req.productId()).retrieve().toBodilessEntity();
    } catch (HttpClientErrorException.NotFound e) {
      return error(HttpStatus.UNPROCESSABLE_ENTITY, "sản phẩm không tồn tại: " + req.productId());
    } catch (ResourceAccessException e) {
      return error(HttpStatus.SERVICE_UNAVAILABLE, "không kết nối được catalog");
    } catch (RestClientResponseException e) {
      return error(HttpStatus.BAD_GATEWAY, "catalog trả lỗi " + e.getStatusCode().value());
    }
    KeyHolder keys = new GeneratedKeyHolder();
    jdbc.sql("INSERT INTO orders (product_id, qty) VALUES (?, ?)")
        .param(req.productId())
        .param(req.qty())
        .update(keys, "id");
    long id = keys.getKey().longValue();
    Order created = jdbc.sql("SELECT id, product_id, qty, created_at FROM orders WHERE id = ?")
        .param(id)
        .query(OrderController::map)
        .single();
    return ResponseEntity.status(HttpStatus.CREATED).body(created);
  }

  @GetMapping("/orders")
  public List<Order> list() {
    return jdbc.sql("SELECT id, product_id, qty, created_at FROM orders ORDER BY id")
        .query(OrderController::map)
        .list();
  }

  private static Order map(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
    return new Order(rs.getLong("id"), rs.getLong("product_id"), rs.getInt("qty"),
        rs.getTimestamp("created_at").toInstant());
  }

  private static ResponseEntity<Map<String, String>> error(HttpStatus status, String message) {
    return ResponseEntity.status(status).body(Map.of("error", message));
  }
}
```

**`order/src/main/resources/application.yml`**

```yaml
spring:
  application:
    name: order
  jackson:
    default-property-inclusion: non_null
  lifecycle:
    timeout-per-shutdown-phase: 20s
  datasource:
    url: ${DB_URL:jdbc:h2:mem:shop;DB_CLOSE_DELAY=-1}
    username: ${DB_USER:sa}
    password: ${DB_PASSWORD:}
  sql:
    init:
      mode: always
      continue-on-error: true
server:
  port: ${SERVER_PORT:8082}
  shutdown: graceful
management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      probes:
        enabled: true
app:
  version: ${APP_VERSION:1.0}
  catalog-url: ${CATALOG_URL:http://localhost:8081}
```

**`order/src/main/resources/schema.sql`**

```sql
CREATE TABLE IF NOT EXISTS orders (
  id         BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL,
  qty        INTEGER NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

**`order/src/test/java/shop/order/OrderTest.java`**

```java
package shop.order;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class OrderTest {

  static HttpServer fake;

  static {
    try {
      fake = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
      fake.createContext("/products/1", x -> reply(x, 200, "{\"id\":1}"));
      fake.createContext("/products/999", x -> reply(x, 404, "{}"));
      fake.createContext("/products", x -> reply(x, 200, "[{\"id\":1,\"name\":\"a\"}]"));
      fake.start();
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  static void reply(HttpExchange x, int code, String body) throws java.io.IOException {
    byte[] b = body.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    x.getResponseHeaders().add("Content-Type", "application/json");
    x.sendResponseHeaders(code, b.length);
    x.getResponseBody().write(b);
    x.close();
  }

  @DynamicPropertySource
  static void props(DynamicPropertyRegistry r) {
    r.add("CATALOG_URL", () -> "http://localhost:" + fake.getAddress().getPort());
  }

  @LocalServerPort int port;

  HttpResponse<String> send(String method, String path, String body) throws Exception {
    HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
        .header("Content-Type", "application/json");
    b.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
    return HttpClient.newHttpClient().send(b.build(), HttpResponse.BodyHandlers.ofString());
  }

  @Test
  void createsOrderAndListsIt() throws Exception {
    HttpResponse<String> r = send("POST", "/orders", "{\"productId\":1,\"qty\":2}");
    assertThat(r.statusCode()).isEqualTo(201);
    assertThat(r.body()).contains("\"productId\":1").contains("\"qty\":2");
    HttpResponse<String> list = send("GET", "/orders", null);
    assertThat(list.statusCode()).isEqualTo(200);
    assertThat(list.body()).contains("\"productId\":1");
  }

  @Test
  void unknownProductIs422() throws Exception {
    assertThat(send("POST", "/orders", "{\"productId\":999,\"qty\":1}").statusCode()).isEqualTo(422);
  }

  @Test
  void readinessIsUp() throws Exception {
    HttpResponse<String> r = send("GET", "/actuator/health/readiness", null);
    assertThat(r.statusCode()).isEqualTo(200);
    assertThat(r.body()).contains("\"UP\"");
  }
}
```

**`order/src/test/java/shop/order/OrderCatalogDownTest.java`**

```java
package shop.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

// Cổng 1 không có ai nghe: catalog "không kết nối được".
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "CATALOG_URL=http://localhost:1")
class OrderCatalogDownTest {

  @LocalServerPort int port;

  @Test
  void unreachableCatalogIs503() throws Exception {
    HttpResponse<String> r = HttpClient.newHttpClient().send(
        HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/orders"))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString("{\"productId\":1,\"qty\":1}")).build(),
        HttpResponse.BodyHandlers.ofString());
    assertThat(r.statusCode()).isEqualTo(503);
  }
}
```

### Module `gateway`

**`gateway/pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>ssia</groupId>
    <artifactId>ssia-parent</artifactId>
    <version>1.0</version>
  </parent>
  <artifactId>gateway</artifactId>

  <dependencies>
    <dependency>
      <groupId>ssia</groupId>
      <artifactId>common</artifactId>
      <version>${project.version}</version>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc-test</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <finalName>gateway</finalName>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

**`gateway/src/main/java/shop/gateway/GatewayApplication.java`**

```java
package shop.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"shop.gateway", "shop.common"})
public class GatewayApplication {
  public static void main(String[] args) {
    SpringApplication.run(GatewayApplication.class, args);
  }
}
```

**`gateway/src/main/java/shop/gateway/GatewayController.java`**

```java
package shop.gateway;

import java.net.InetAddress;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

@RestController
public class GatewayController {

  public record Info(String service, String version, String hostname, String greeting) {}

  private final RestClient catalog;
  private final RestClient order;
  private final String version;
  private final String greeting;

  public GatewayController(
      @Value("${app.catalog-url}") String catalogUrl,
      @Value("${app.order-url}") String orderUrl,
      @Value("${app.version}") String version,
      @Value("${app.greeting}") String greeting) {
    this.catalog = RestClient.builder().baseUrl(catalogUrl).build();
    this.order = RestClient.builder().baseUrl(orderUrl).build();
    this.version = version;
    this.greeting = greeting;
  }

  @GetMapping("/api/info")
  public Info info() {
    return new Info("gateway", version, hostname(), greeting);
  }

  @GetMapping("/api/products")
  public ResponseEntity<String> products() {
    return forward(() -> catalog.get().uri("/products"), "catalog");
  }

  @GetMapping("/api/orders")
  public ResponseEntity<String> orders() {
    return forward(() -> order.get().uri("/orders"), "order");
  }

  @PostMapping("/api/orders")
  public ResponseEntity<String> createOrder(@RequestBody String body) {
    return forward(
        () -> order.post().uri("/orders").contentType(MediaType.APPLICATION_JSON).body(body),
        "order");
  }

  /** Chuyển tiếp nguyên trạng mã trạng thái và thân JSON; không kết nối được thì 503. */
  private ResponseEntity<String> forward(
      java.util.function.Supplier<RestClient.RequestHeadersSpec<?>> request, String target) {
    try {
      return request.get().exchange((req, res) -> {
        String payload = new String(res.getBody().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
        return ResponseEntity.status(res.getStatusCode()).contentType(MediaType.APPLICATION_JSON).body(payload);
      });
    } catch (ResourceAccessException e) {
      return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
          .contentType(MediaType.APPLICATION_JSON)
          .body("{\"error\":\"không kết nối được " + target + "\"}");
    }
  }

  private static String hostname() {
    String h = System.getenv("HOSTNAME");
    if (h != null && !h.isBlank()) {
      return h;
    }
    try {
      return InetAddress.getLocalHost().getHostName();
    } catch (Exception e) {
      return "unknown";
    }
  }
}
```

**`gateway/src/main/resources/application.yml`**

```yaml
spring:
  application:
    name: gateway
  lifecycle:
    timeout-per-shutdown-phase: 20s
server:
  port: ${SERVER_PORT:8080}
  shutdown: graceful
management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      probes:
        enabled: true
app:
  version: ${APP_VERSION:1.0}
  greeting: ${APP_GREETING:Xin chào từ shop}
  catalog-url: ${CATALOG_URL:http://localhost:8081}
  order-url: ${ORDER_URL:http://localhost:8082}
```

**`gateway/src/test/java/shop/gateway/GatewayTest.java`**

```java
package shop.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {"APP_GREETING=xin chao test", "ORDER_URL=http://localhost:1"})
class GatewayTest {

  static HttpServer fake;

  static {
    try {
      fake = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
      fake.createContext("/products/1", x -> reply(x, 200, "{\"id\":1}"));
      fake.createContext("/products/999", x -> reply(x, 404, "{}"));
      fake.createContext("/products", x -> reply(x, 200, "[{\"id\":1,\"name\":\"a\"}]"));
      fake.start();
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  static void reply(HttpExchange x, int code, String body) throws java.io.IOException {
    byte[] b = body.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    x.getResponseHeaders().add("Content-Type", "application/json");
    x.sendResponseHeaders(code, b.length);
    x.getResponseBody().write(b);
    x.close();
  }

  @DynamicPropertySource
  static void props(DynamicPropertyRegistry r) {
    r.add("CATALOG_URL", () -> "http://localhost:" + fake.getAddress().getPort());
  }

  @LocalServerPort int port;

  HttpResponse<String> get(String path) throws Exception {
    return HttpClient.newHttpClient().send(
        HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).build(),
        HttpResponse.BodyHandlers.ofString());
  }

  @Test
  void infoHasFourFieldsAndGreetingFromEnv() throws Exception {
    String body = get("/api/info").body();
    assertThat(body).contains("\"service\":\"gateway\"").contains("\"version\":\"1.0\"")
        .contains("\"hostname\":").contains("\"greeting\":\"xin chao test\"");
  }

  @Test
  void productsAreForwardedFromCatalog() throws Exception {
    HttpResponse<String> r = get("/api/products");
    assertThat(r.statusCode()).isEqualTo(200);
    assertThat(r.body()).contains("\"name\":\"a\"");
  }

  @Test
  void orderServiceDownIs503() throws Exception {
    assertThat(get("/api/orders").statusCode()).isEqualTo(503);
  }

  @Test
  void readinessIsUp() throws Exception {
    HttpResponse<String> r = get("/actuator/health/readiness");
    assertThat(r.statusCode()).isEqualTo(200);
    assertThat(r.body()).contains("\"UP\"");
  }
}
```


## A.5 Build, test và chạy

Mọi lệnh chạy ở gốc project `shop/`.

```bash
mvn -q test                                                                    # 13 test, xanh
mvn -q -pl order -am package -DskipTests && java -jar order/target/order.jar   # order ở cổng 8082
```

Kết quả đã đo trên bản gốc (Corretto 21.0.11 và Microsoft OpenJDK 25.0.4 cho cùng kết quả):

```bash
curl -i localhost:8082/orders            # 200, thân []
curl -s localhost:8082/actuator/health   # status UP
```

`POST /orders` gọi sang `catalog`, nên cần `catalog` đang chạy ở cổng 8081:

```bash
mvn -q -pl catalog -am package -DskipTests && java -jar catalog/target/catalog.jar
```

Đã thử trên bản gốc: `catalog` tắt thì `POST /orders` trả `503` với `{"error":"không kết nối được catalog"}`; `catalog` bật thì trả `201`. `GET /orders` và `/actuator/health` chạy được khi chỉ có `order`.

Ba điều dễ vấp:

- **`mvn -pl order spring-boot:run` không dùng được** ở cấu trúc này: `common` không nằm trong reactor nên không phân giải được; thêm `-am` thì lỗi vì `common` không có lớp main. Dùng `package` rồi `java -jar` như trên.
- **Sửa `pom.xml` hay mã rồi phải `package` lại**, nếu không `java -jar` vẫn chạy jar cũ.
- **`mvn -q test` in cảnh báo mà vẫn xanh.** Trên cả JDK 21 lẫn 25, mỗi JVM test in một lần cùng một bộ dòng (đã đo, hai bộ giống hệt nhau); đó là Mockito tự gắn agent ByteBuddy lúc chạy, đổi JDK không làm sạch được:

  ```text
  Mockito is currently self-attaching to enable the inline-mock-maker. This will no longer work in future releases of the JDK. …
  OpenJDK 64-Bit Server VM warning: Sharing is only supported for boot loader classes because bootstrap classpath has been appended
  WARNING: A Java agent has been loaded dynamically (…/byte-buddy-agent-1.18.15.jar)
  WARNING: Dynamic loading of agents will be disallowed by default in a future release
  ```

  Muốn màn hình sạch, thêm hai cờ (đã đo trên JDK 21: không còn dòng nào). Output của test khi đó nằm trong `<module>/target/surefire-reports/<lớp>-output.txt`:

  ```bash
  mvn -q test -Dmaven.test.redirectTestOutputToFile=true -DargLine=-Xshare:off
  ```

### Cổng và endpoint

| Service | Cổng mặc định | HTTP |
|---|---|---|
| gateway | 8080 | `GET /api/info`, `GET /api/products`, `POST /api/orders {productId, qty}`, `GET /api/orders` |
| catalog | 8081 | `GET /products`, `GET /products/{id}` |
| order | 8082 | `POST /orders`, `GET /orders` |

Mỗi service có `/actuator/health`, `/actuator/health/liveness`, `/actuator/health/readiness` và ba endpoint cố ý gây tải `/internal/burn?ms=`, `/internal/alloc?mb=`, `/internal/slow?ms=`.

### Biến môi trường

| Biến | Dùng ở | Mặc định |
|---|---|---|
| `SERVER_PORT` | cả ba | 8080 / 8081 / 8082 như bảng trên |
| `CATALOG_URL` | gateway, order | `http://localhost:8081` |
| `ORDER_URL` | gateway | `http://localhost:8082` |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | catalog, order | vắng `DB_URL`: H2 trong bộ nhớ (catalog có sẵn 3 sản phẩm) |
| `APP_GREETING` | gateway | `Xin chào từ shop` |
| `APP_VERSION` | cả ba | `1.0` |

`APP_VERSION` bắt đầu bằng `2` thì `/api/info.version` của gateway là giá trị đó và sản phẩm của catalog có thêm trường `discount` (10): cùng một jar, hai "phiên bản".

## A.6 Quy ước làm việc qua các buổi

Chương trình thực hành không có công cụ dựng, chấm hay khôi phục. Bốn việc đó bạn tự làm, theo các quy ước dưới đây; các buổi nhắc lại chúng bằng tên.

### Kho git của riêng bạn

Ngay sau khi `mvn -q test` của bản gốc xanh:

```bash
cd shop
git init
git add -A && git commit -m "bản gốc"
git tag goc
```

**Cuối mỗi buổi**, khi danh sách tự kiểm của buổi đã đạt, commit và đặt một tag mang id buổi:

```bash
git add -A && git commit -m "xong buổi s01"
git tag s01
```

Các buổi nối tiếp nhau trên cùng project: buổi sau bắt đầu từ trạng thái cuối buổi trước (tag của buổi trước).

### Thử một hướng rồi bỏ

Một số nhiệm vụ bảo bạn thử một cách làm rồi quay lại. Commit trước khi thử, thử xong thì cất mọi thay đổi (cả tệp mới tạo) vào stash:

```bash
git add -A && git commit -m "trước khi thử"
# … thử …
git stash -u        # cây làm việc về đúng commit vừa rồi; git stash drop nếu không cần giữ
```

### Quay lui khi lệch trạng thái

Không lệnh nào ở đây xoá code của bạn mà không giữ lại một bản: luôn đặt một nhánh sao lưu trước.

```bash
git add -A && git commit -m "sao lưu trước khi quay lui"    # kể cả tệp chưa theo dõi
git branch backup/$(date +%Y%m%d-%H%M%S)                    # giữ lại hiện trạng
git reset --hard s03                                        # về cuối buổi s03 (tag của bạn)
```

Lấy lại một tệp từ bản sao lưu, các tệp khác giữ nguyên:

```bash
git branch --list 'backup/*'
git diff --stat HEAD backup/20261114-122534
git restore --source=backup/20261114-122534 -- order/src/main/java/shop/order/OrderApplication.java
```

Bí hẳn ở một buổi: mở mục **Cách xử lý** của buổi đó. Cuối mục có bản đầy đủ của mọi tệp mà lời giải tạo hoặc sửa; chép chúng vào project (xoá các tệp lời giải bảo xoá), chạy lại danh sách tự kiểm của buổi, rồi commit và đặt tag như thường.

### Sổ tay trả lời cho nhiệm vụ "mổ xẻ"

Nhiệm vụ mổ xẻ bắt bạn đo một điều trên app đang chạy (tên lớp, thứ tự filter, ngoại lệ) và ghi lại dưới dạng `KHOÁ=giá trị`. Ghi vào sổ tay của bạn (giấy, tệp ghi chú, hoặc ô **Ghi chú** ở cuối trang buổi) **trước khi** mở lời giải, rồi đối chiếu từng khoá. Danh sách cách nhau dấu phẩy; tên lớp là simple name. Nếu bạn dùng phiên bản khác bảng A.2 và giá trị đo được khác lời giải, giá trị bạn đo trên app của bạn mới là giá trị đúng cho bạn: ghi lại cả hai và tìm lý do.

### Tự gây sự cố

Buổi chẩn đoán mô tả một thay đổi "của đồng nghiệp" để bạn tự áp vào project (tạo tệp nào, sửa dòng nào). Commit trước khi áp, áp đúng như mô tả, rồi làm bài chẩn đoán như thể bạn không biết nguyên nhân: đi từ triệu chứng tới log tới mã.

### Test nháp

Vài nhiệm vụ bảo bạn viết một lớp test nháp trong `order/src/test/java/scratch/` để đo thư viện. Chạy riêng một lớp:

```bash
mvn -q -pl order -am test -Dtest='scratch.TênLớp' -Dsurefire.failIfNoSpecifiedTests=false
```

Đo xong thì xoá lớp nháp hoặc gắn `@Disabled`, để `mvn -q test` của cả project luôn xanh ở cuối buổi.

## A.7 Biến thể đóng container (chương trình thực hành CKA)

Chương trình thực hành CKA triển khai cùng ứng dụng shop này lên cluster, nên cần image. Bản dùng cho CKA khác bản ở mục A.4 đúng những chỗ sau; mọi tệp Java, `schema.sql`, `data.sql` và test giống hệt.

| Tệp | Bản ở A.4 | Bản đóng container |
|---|---|---|
| `pom.xml` (cha) | `groupId` `ssia`, `artifactId` `ssia-parent`, `java.version` 21 | `groupId` `shop`, `artifactId` `shop-parent`, `java.version` **25** |
| `common/pom.xml`, `catalog/pom.xml`, `order/pom.xml`, `gateway/pom.xml` | parent `ssia:ssia-parent`; dependency `ssia:common` | parent `shop:shop-parent`; dependency `shop:common` |
| `catalog/…/application.yml` | `server.port: ${SERVER_PORT:8081}` | `server.port: 8080` |
| `order/…/application.yml` | `server.port: ${SERVER_PORT:8082}`, `app.catalog-url: ${CATALOG_URL:http://localhost:8081}` | `server.port: 8080`, `app.catalog-url: ${CATALOG_URL:http://catalog:8080}` |
| `gateway/…/application.yml` | `server.port: ${SERVER_PORT:8080}`, `app.catalog-url: ${CATALOG_URL:http://localhost:8081}`, `app.order-url: ${ORDER_URL:http://localhost:8082}` | `server.port: 8080`, `app.catalog-url: ${CATALOG_URL:http://catalog:8080}`, `app.order-url: ${ORDER_URL:http://order:8080}` |
| `.gitignore` | `/target/`, `/*/target/`, `*.tar` | `target/` |

Trong container cả ba service nghe cổng 8080 và gọi nhau bằng tên Service (`catalog`, `order`). `server.shutdown=graceful` với `spring.lifecycle.timeout-per-shutdown-phase: 20s` có sẵn trong cả ba `application.yml` (xem A.4): đó là 20 giây shutdown mà các buổi về dừng Pod tử tế nhắc tới.

Thêm hai tệp ở gốc project:

**`Dockerfile`**

```dockerfile
# syntax=docker/dockerfile:1
# Build: docker build --build-arg SERVICE=catalog --build-arg APP_VERSION=2.0 -t shop/catalog:2.0 .
# Test:  docker build --target test --progress=plain .
FROM maven:3-eclipse-temurin-25 AS src
WORKDIR /src
COPY pom.xml .
COPY common/pom.xml common/
COPY gateway/pom.xml gateway/
COPY catalog/pom.xml catalog/
COPY order/pom.xml order/
COPY common/src common/src
COPY gateway/src gateway/src
COPY catalog/src catalog/src
COPY order/src order/src

FROM src AS test
RUN --mount=type=cache,target=/root/.m2 mvn -B test

FROM src AS build
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -DskipTests package

FROM eclipse-temurin:25-jre AS runtime
ARG SERVICE
ARG APP_VERSION=1.0
ENV APP_VERSION=${APP_VERSION}
RUN useradd --system --uid 10001 --no-create-home app
COPY --from=build /src/${SERVICE}/target/${SERVICE}.jar /app/app.jar
USER 10001
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java -XX:MaxRAMPercentage=75 $JAVA_OPTS -jar /app/app.jar"]
```

**`.dockerignore`**

```text
**/target/
.git
*.tar
README.md
```

Build bằng Maven trong Docker, máy không cần JDK. Image chạy **Java 25** (`eclipse-temurin:25-jre`, có `arm64`) với Spring Boot 4.1.2, user `10001`, `-XX:MaxRAMPercentage=75` (thêm tuỳ chọn JVM qua `JAVA_OPTS`).

```bash
docker build --target test --progress=plain .                                                    # chạy test, không sinh image
docker build --build-arg SERVICE=catalog --build-arg APP_VERSION=2.0 -t shop/catalog:2.0 .       # một image
```

**Phiên bản 1.0 và 2.0.** Cùng một jar, khác `APP_VERSION` cố định trong image lúc build. Bản 2.0: `/api/info.version` là `"2.0"` và sản phẩm có thêm trường `discount` (10).

**PostgreSQL.** Với `DB_URL` là `jdbc:postgresql://…`, `catalog` và `order` dùng PostgreSQL; bảng và dữ liệu mẫu tạo lúc khởi động (`schema.sql`, `data.sql`, chạy lại nhiều lần không lỗi). Đã thử với `postgres:17-alpine`.
