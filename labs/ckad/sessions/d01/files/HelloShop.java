// d01 — app mẫu "hello" của chương trình ckad: một tệp Java, chỉ dùng JDK (com.sun.net.httpserver), không cần Maven.
//   GET /         → "hello-shop <APP_VERSION> uid=<uid của tiến trình>"
//   GET /healthz  → "ok"
//   LOG_FILE=<tệp> (tuỳ chọn) → mỗi request ghi một dòng access log vào tệp đó (d02 dùng cho sidecar).
// Chạy thẳng từ nguồn: `java HelloShop.java` (cần JDK), hoặc biên dịch `javac HelloShop.java` rồi `java -cp . HelloShop` (JRE đủ).
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;

public class HelloShop {
    static final String VERSION = System.getenv().getOrDefault("APP_VERSION", "dev");
    static final String LOG_FILE = System.getenv("LOG_FILE");

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
        server.createContext("/healthz", ex -> reply(ex, "ok"));
        server.createContext("/", ex -> reply(ex, "hello-shop " + VERSION + " uid=" + uid()));
        server.start();
        System.out.println("hello-shop " + VERSION + " lắng nghe :8080, uid=" + uid());
    }

    // uid thật của tiến trình, đọc từ /proc (Linux): không phụ thuộc biến môi trường hay tên user.
    static String uid() {
        try {
            for (String line : Files.readAllLines(Path.of("/proc/self/status"))) {
                if (line.startsWith("Uid:")) return line.split("\\s+")[1];
            }
        } catch (IOException ignored) {
        }
        return "?";
    }

    static void reply(HttpExchange ex, String body) throws IOException {
        byte[] b = (body + "\n").getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "text/plain; charset=utf-8");
        ex.sendResponseHeaders(200, b.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(b);
        }
        if (LOG_FILE != null && !LOG_FILE.isEmpty()) {
            String line = Instant.now() + " " + ex.getRemoteAddress().getAddress().getHostAddress() + " "
                    + ex.getRequestMethod() + " " + ex.getRequestURI() + " 200\n";
            try {
                Files.writeString(Path.of(LOG_FILE), line, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            } catch (IOException e) {
                System.err.println("không ghi được " + LOG_FILE + ": " + e.getMessage());
            }
        }
    }
}
