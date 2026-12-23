// Đáp án mẫu cho câu tự kiểm — roadmap Spring Security (springsec).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "springsec/shop": {
    a: "Shop gồm ba service Spring Boot nhỏ là `gateway` (cổng 8080), `catalog` (8081) và `order` (8082), cùng một module chung `common`, tất cả nằm trong một project Maven nhiều module; bản khởi đầu chưa có bảo mật, các buổi đầu làm trên `order`. Việc quay lui dựa vào kho git tự lập: sau khi bản gốc chạy `mvn -q test` xanh thì commit và đặt tag `goc`, cuối mỗi buổi commit rồi đặt tag theo id buổi như `s01`. Khi làm hỏng, trước hết commit toàn bộ hiện trạng và tạo một nhánh `backup/<thời điểm>` để không mất gì, rồi `git reset --hard` về tag của buổi trước, ví dụ `git reset --hard s03`. Cần lấy lại một tệp từ bản sao lưu thì dùng `git restore --source=<nhánh backup> -- <tệp>`; bí hẳn thì chép bản đầy đủ ở mục Cách xử lý của buổi đó.",
    k: [
      "Ba service `gateway`, `catalog`, `order` và module chung `common`; bản gốc chưa có bảo mật",
      "Cuối mỗi buổi commit và đặt tag theo id buổi (`goc` cho bản gốc, rồi `s01`, `s02`...)",
      "Khi hỏng: commit hiện trạng, tạo nhánh `backup/...`, rồi `git reset --hard` về tag buổi trước",
    ],
  },
  "springsec/threat": {
    a: "Threat model của FlashSale là bảng STRIDE theo từng phần tử và luồng, đặt trên 3 ranh giới tin cậy, mỗi dòng gắn với biện pháp và giai đoạn xử lý. Ở luồng Customer → API: gửi dồn request để vượt kho bị chặn bằng optimistic locking rồi Lua atomic trên Redis; replay bằng `Idempotency-Key` gắn user và token dùng một lần; sửa giá hay số lượng trong body bằng DTO riêng và giá đọc từ server; đọc đơn người khác bằng kiểm tra ownership; payload lớn, kết nối treo bằng giới hạn body, timeout, rate limit. JWT cấu hình sai bị chặn ở resource server, nơi kiểm `iss`, `aud`, `exp`, `alg`. Phía sau API là ACL cùng TLS cho Redis, Kafka và user DB tối thiểu quyền; webhook giả bị chặn bằng HMAC kèm timestamp và nonce; admin lạm quyền bằng audit log bất biến và MFA; chuỗi cung ứng bằng gitleaks, SBOM, Trivy, cosign, Kyverno.",
    k: [
      "STRIDE theo phần tử và luồng trên 3 ranh giới tin cậy, mỗi mối đe doạ gắn biện pháp và giai đoạn",
      "Tầng API: vượt kho (optimistic locking, Lua trên Redis), replay (Idempotency-Key), sửa body (DTO riêng), đơn người khác (ownership)",
      "Xác thực: resource server kiểm `iss`, `aud`, `exp`, `alg` của JWT; webhook kiểm HMAC, timestamp, nonce",
      "Hạ tầng: ACL và TLS cho Redis, Kafka, DB; audit log và MFA cho admin; quét và ký ở supply chain",
    ],
  },
  "springsec/keycloak": {
    a: "Trong FlashSale, role nằm ở claim `roles` cấp cao nhất của access token, dạng mảng: realm Keycloak có một mapper đưa realm roles (`customer`, `admin`) vào claim này thay vì để trong `realm_access` lồng nhau, nhờ đó `JwtAuthenticationConverter` của resource server chỉ cần đọc một claim rồi đổi thành authority cho `hasRole`. Chữ ký được kiểm bằng **public key** của realm: token ký RS256 bằng private key mà chỉ Keycloak giữ, còn dịch vụ lấy public key từ JWKS tại `/realms/flashsale/protocol/openid-connect/certs`, do `JwtDecoders.fromIssuerLocation(issuer)` tự tìm ra. Vì thuật toán lấy theo JWKS, token `alg: none` hay HS256 ký bằng public key bị từ chối. Ngoài chữ ký còn kiểm `iss`, `exp`, `nbf` và thêm tay điều kiện `aud` phải chứa `flashsale-api`.",
    k: [
      "Role đọc từ claim `roles` (mảng) do mapper của realm đưa vào, không dùng `realm_access` lồng nhau",
      "`JwtAuthenticationConverter` đổi claim đó thành authority để dùng `hasRole`",
      "Chữ ký RS256 kiểm bằng public key của realm lấy từ JWKS của Keycloak, không phải secret chia sẻ",
      "Kiểm thêm `iss`, `exp`, `nbf` và `aud` chứa `flashsale-api`",
    ],
  },
};
