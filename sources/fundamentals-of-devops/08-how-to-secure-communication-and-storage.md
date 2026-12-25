# Chương 8. Cách bảo mật giao tiếp và lưu trữ

Ở Chương 7, bạn đã tìm hiểu vai trò của networking trong bảo mật, gồm tầm quan trọng của private network, bastion host, VPC và service mesh. Nhưng chuyện gì xảy ra nếu một kẻ xấu tìm được cách chặn bắt dữ liệu bạn truyền qua network? Hoặc nếu chúng truy cập được dữ liệu đó khi bạn ghi nó xuống ổ cứng? Networking cung cấp một lớp phòng thủ quan trọng, nhưng như bạn cũng đã thấy ở Chương 7, bạn cần nhiều lớp để không bao giờ chỉ cách thảm họa đúng một sai lầm (defense in depth). Trong chương này, bạn sẽ học thêm hai lớp phòng thủ:

- **Lưu trữ an toàn**: Bảo vệ dữ liệu khỏi việc dò xét hay can thiệp trái phép bằng encryption at rest, secrets management, lưu trữ password và key management.
- **Giao tiếp an toàn**: Bảo vệ giao tiếp qua network khỏi việc dò xét hay can thiệp trái phép bằng encryption in transit và các giao thức truyền tải bảo mật.

Khi đi qua các chủ đề này, chương sẽ dẫn bạn làm các ví dụ thực hành, gồm cách mã hóa dữ liệu bằng AES và RSA; kiểm tra tính toàn vẹn của file bằng SHA-256, HMAC và digital signature; lưu secret trong AWS Secrets Manager; và phục vụ traffic qua HTTPS bằng TLS certificate từ Let’s Encrypt. Nhưng trước hết, hãy điểm nhanh về thứ làm nên tất cả những điều này: cryptography (mật mã học).

## Nhập môn cryptography

*Cryptography* là ngành nghiên cứu cách bảo vệ dữ liệu trước đối thủ nhằm mang lại ba lợi ích then chốt, đôi khi được gọi bằng từ viết tắt *CIA*:[1]

- **Confidentiality (tính bí mật)**: Giữ kín dữ liệu, để chỉ những người bạn muốn cho xem mới xem được.
- **Integrity (tính toàn vẹn)**: Đảm bảo các bên không được phép không thể sửa dữ liệu của bạn theo bất kỳ cách nào.
- **Authenticity (tính xác thực)**: Đảm bảo bạn thực sự đang giao tiếp với đúng các bên mình định giao tiếp.

Để đạt những lợi ích này, cryptography hiện đại kết hợp nhiều ngành, gồm toán học, khoa học máy tính và an toàn thông tin. Đây là một chủ đề hấp dẫn nhưng cũng rất phức tạp, và nếu bạn chỉ rút ra một điều từ chương này thì nên là điều này: *đừng* tự sáng chế cryptography của riêng mình (trừ khi bạn được đào tạo bài bản và có nhiều kinh nghiệm trong lĩnh vực này).

> *Bất kỳ ai, từ tay nghiệp dư mù mờ nhất đến nhà mật mã học giỏi nhất, đều có thể tạo ra một thuật toán mà chính họ không phá được. Chuyện đó thậm chí không khó. Cái khó là tạo ra một thuật toán mà không ai khác phá được, kể cả sau nhiều năm phân tích.*
>
> —Bruce Schneier, [“Memo to the Amateur Cipher Designer”](https://oreil.ly/t5rDj)

Cryptography không giống các loại phần mềm khác. Với phần lớn phần mềm, bạn làm việc với những người dùng cùng lắm chỉ để tâm ở mức vừa phải, và hầu hết bug là chuyện nhỏ. Với cryptography, bạn đối đầu với những đối thủ quyết tâm, làm mọi thứ có thể để đánh bại bạn, và bất kỳ bug nào bị một trong số họ tìm ra đều có thể là thảm họa. Có thể đôi lúc bạn khôn hơn được một số trong số họ, nhưng gần như chắc chắn bạn không thể lúc nào cũng khôn hơn tất cả. Bất kỳ sơ đồ nào do dân nghiệp dư nghĩ ra từ con số không gần như chắc chắn sẽ dính một hay nhiều trong số các [đòn tấn công mật mã](https://oreil.ly/9mm87) tài tình và quỷ quyệt (ví dụ side-channel attack, timing attack, man-in-the-middle attack, replay attack, injection attack) mà những người thông minh đã nghĩ ra qua nhiều thế kỷ cryptography tồn tại.

Nếu muốn thấy phần nào làm bảo mật cho đúng khó đến đâu, hãy đăng ký các mailing list security advisory của những phần mềm bạn dùng. Tôi đã theo dõi các list này nhiều năm, và thật vừa đáng sợ vừa khiến người ta khiêm tốn khi nhận ra hiếm có ngày nào không phát hiện ít nhất một lỗ hổng nghiêm trọng trong Windows, Linux, OpenSSL, PHP, Jenkins, WordPress hay phần mềm khác mà tất cả chúng ta đều dựa vào. Ở một góc độ nào đó, đây là điều tốt: mọi phần mềm đều có lỗ hổng, nhưng chỉ sau nhiều năm sử dụng và bị tấn công thì các lỗ hổng đó mới được tìm ra và sửa. Cryptography cũng vậy: mọi cryptography đều có lỗ hổng, và chỉ sau khi trụ vững qua nhiều năm sử dụng và tấn công thì bạn mới có thể coi nó là an toàn.

> **Điểm cốt lõi 1**
>
> Đừng tự chế cryptography. Luôn dùng các thuật toán và hiện thực đã trưởng thành, được tôi luyện qua thực chiến và được kiểm chứng.

Vì độ phức tạp của nó, việc đi sâu vào cryptography hay nền tảng toán học của nó nằm ngoài phạm vi cuốn sách (xem [tài liệu đọc thêm Chương 8](https://oreil.ly/K3p6m) nếu bạn quan tâm). Mục tiêu của tôi trong mục này là giới thiệu ở mức tổng quan hai khái niệm then chốt của cryptography:

- Encryption (mã hóa)
- Hashing (băm)

Tôi tin nếu bạn nắm được hai thứ này là gì — và quan trọng không kém, gỡ bỏ nhiều hiểu lầm về chúng — thì thế là đủ để bạn dùng cryptography cho các use case được đề cập sau trong chương này (giao tiếp và lưu trữ an toàn). Hãy bắt đầu với encryption.

### Encryption

*Encryption* là quá trình biến đổi dữ liệu sao cho chỉ các bên được phép mới hiểu được. Bạn lấy dữ liệu ở dạng gốc, gọi là *plaintext*, và đưa nó cùng một *encryption key* bí mật qua một thuật toán gọi là *cipher* để *encrypt* dữ liệu thành dạng mới gọi là *ciphertext*. Ciphertext phải hoàn toàn không đọc được, về cơ bản không phân biệt được với một chuỗi ngẫu nhiên, để nó vô dụng với bất kỳ ai không có encryption key. Cách duy nhất để lấy lại plaintext gốc là dùng cipher cùng encryption key để *decrypt* ciphertext trở lại thành plaintext.

Phần lớn các hệ cryptography hiện đại được xây theo *nguyên lý Kerckhoffs*, phát biểu rằng hệ thống phải vẫn an toàn kể cả khi mọi thứ về nó, trừ encryption key, đều công khai. Điều này về cơ bản đối lập với *security through obscurity* (bảo mật nhờ che giấu), nơi hệ thống của bạn chỉ an toàn chừng nào đối thủ chưa biết bên trong nó hoạt động thế nào, một cách tiếp cận hiếm khi hiệu quả trong thực tế. Thay vào đó, bạn muốn dùng các hệ mật mã khiến đối thủ không khả thi để biến ciphertext trở lại plaintext (khi không có encryption key), ngay cả khi họ biết từng chi tiết về cách hệ thống đó vận hành.

Lưu ý rằng tôi dùng từ “không khả thi” chứ không phải “bất khả thi”. Bạn chỉ có thể nói “bất khả thi” về một số ít cipher đạt *perfect secrecy* (còn gọi là *information-theoretic security*), an toàn ngay cả trước đối thủ có tài nguyên và thời gian vô hạn. Chẳng hạn, vào thập niên 1940, Claude Shannon chứng minh rằng không thể phá [one-time pad cipher](https://oreil.ly/Kp85F), nhưng cipher này dựa trên một encryption key (a) dài ít nhất bằng plaintext, (b) thực sự ngẫu nhiên, và (c) không bao giờ được dùng lại toàn bộ hay một phần. Phân phối những encryption key như vậy mà vẫn giữ bí mật là một thách thức lớn, nên các cipher này chỉ được dùng trong tình huống đặc biệt (ví dụ thông tin liên lạc quân sự tối quan trọng).

Thay vì perfect secrecy, tuyệt đại đa số cipher nhắm tới *computational security*, trong đó tài nguyên và thời gian cần để phá cipher lớn đến mức không khả thi trong thực tế. Để dễ hình dung, một hệ mật mã được coi là *mạnh* nếu cách duy nhất phá nó là bằng thuật toán *brute-force* phải thử mọi encryption key có thể. Nếu key dài *n* bit, thì để thử hết mọi key, bạn phải thử 2ⁿ khả năng, con số tăng với tốc độ đáng kinh ngạc, nên khi lên tới key 128 bit, siêu máy tính nhanh nhất thế giới sẽ mất lâu hơn tuổi của vũ trụ rất nhiều để thử hết 2¹²⁸ khả năng.[2]

Lưu ý rằng bạn chỉ phải thử hết 2¹²⁸ khả năng nếu key thực sự ngẫu nhiên và do đó có 128 bit *information entropy*. Số bit entropy của một key dài L được sinh ngẫu nhiên từ một bảng chữ cái kích thước S là log₂(S^L). Vậy nếu bạn sinh key ngẫu nhiên nhưng giới hạn ký tự trong 26 chữ cái (thường) của bảng chữ cái tiếng Anh, thì dù key đó dài 128 bit (16 ký tự), bạn chỉ được log₂(26^16) = 75 bit entropy. Còn nếu key không được sinh ngẫu nhiên — ví dụ đó là password do một người nghĩ ra từ các từ thông dụng trong từ điển — thì số bit entropy còn thấp hơn nhiều. Đó là lý do bạn nên dùng key và password sinh ngẫu nhiên bất cứ khi nào có thể.

Nói chung, có ba loại encryption:

- Symmetric-key encryption
- Asymmetric-key encryption
- Hybrid encryption

Hãy xem kỹ hơn từng loại.

#### Symmetric-key encryption

*Symmetric-key encryption* (mã hóa khóa đối xứng) dùng một encryption key duy nhất cho cả mã hóa lẫn giải mã. Ví dụ, như Hình 8-1, Alice có thể dùng một encryption key để mã hóa plaintext “Hello, World” thành ciphertext trước khi gửi cho Bob, rồi Bob dùng chính key đó để giải mã ciphertext trở lại plaintext. Nếu một kẻ xấu tên Mallory bằng cách nào đó lấy được ciphertext, hắn không đọc được vì không có encryption key.

![Hình 8-1. Symmetric-key encryption](images/08-how-to-secure-communication-and-storage/fig-01.png)

*Hình 8-1. Symmetric-key encryption*

Các thuật toán symmetric-key encryption dùng encryption key để thực hiện các phép biến đổi trên plaintext, chủ yếu gồm thay thế và hoán vị. Trong phép *thay thế* (substitution), bạn đổi một ký hiệu lấy một ký hiệu khác. Rất có thể bạn từng gặp một cipher thay thế đơn giản tráo đồng loạt chữ cái này lấy chữ cái khác, chẳng hạn dịch mỗi chữ đi một vị trí, để A thành B, B thành C, v.v. Trong phép *hoán vị* (transposition), thứ tự các ký hiệu bị sắp xếp lại. Cũng vậy, rất có thể bạn từng gặp một cipher hoán vị đơn giản dưới dạng đảo chữ, xáo ngẫu nhiên các chữ cái trong một từ khiến “hello” thành “leohl”. Các thuật toán mã hóa hiện đại cũng dùng thay thế và hoán vị, nhưng theo những mẫu phức tạp hơn, không đồng đều, phụ thuộc vào encryption key.

Một số thuật toán symmetric-key encryption nổi tiếng gồm DES, 3DES, RC2, RC4, RC5, RC6, Blowfish, Twofish, AES, Salsa20 và ChaCha. Nhiều cái trong số này nay đã lỗi thời và bị coi là không an toàn, nên tính đến 2025, các thuật toán chính bạn nên dùng trong hầu hết ngữ cảnh là:

- **AES**: Advanced Encryption Standard (AES) là thuật toán thắng một cuộc thi do NIST tổ chức, được chính phủ Mỹ chính thức khuyến nghị, miễn phí cho mọi mục đích, được hỗ trợ rộng rãi trong nhiều ngôn ngữ lập trình và thư viện, cực nhanh (một số CPU thậm chí có sẵn tập lệnh AES), và sau hơn hai thập kỷ được dùng và phân tích ráo riết vẫn được coi là an toàn. Thông thường bạn nên dùng *AES-GCM*, một phiên bản AES có kèm message authentication code (MAC), bạn sẽ tìm hiểu ở mục “Hashing”.
- **ChaCha**: Cipher mới hơn này cũng có gốc từ việc thắng một cuộc thi (do eSTREAM tổ chức), miễn phí cho mọi mục đích và cực nhanh (nhanh hơn AES trên phần cứng thông thường, nhưng chậm hơn AES trên CPU có tập lệnh AES). So với AES, về lý thuyết ChaCha an toàn hơn trước một số loại tấn công, nhưng không được hỗ trợ rộng bằng. Thông thường bạn nên dùng *ChaCha20-Poly1305*, phiên bản có kèm MAC.

Ưu điểm chính của symmetric-key encryption là thường nhanh hơn asymmetric-key encryption. Nhược điểm chính là khó phân phối encryption key một cách an toàn. Nếu bạn cố gửi nó cho ai đó dưới dạng plaintext, bên thứ ba có thể chặn thông điệp, đánh cắp key và dùng nó để giải mã mọi thứ bạn mã hóa sau này. Bạn có thể thử mã hóa chính key đó, nhưng như vậy lại cần một encryption key khác, thành ra quay về vạch xuất phát. Cho đến thập niên 1970, giải pháp duy nhất là chia sẻ key qua một *out-of-band channel* (kênh ngoài luồng), chẳng hạn trao tận tay, cách này không scale tốt. Đến thập niên 1970, asymmetric-key encryption đem lại một giải pháp mới cho vấn đề này, được bàn ngay sau đây.

#### Asymmetric-key encryption

*Asymmetric-key encryption* (mã hóa khóa bất đối xứng), còn gọi là *public-key encryption*, dùng một cặp key có liên quan: một *public key* có thể chia sẻ với bất kỳ ai và dùng để mã hóa dữ liệu, và một *private key* phải giữ bí mật, dùng để giải mã dữ liệu. Ví dụ, như Hình 8-2, Alice có thể dùng public key của Bob để mã hóa plaintext “Hello, World” thành ciphertext trước khi gửi cho Bob, và Bob dùng private key của mình để giải mã ciphertext trở lại plaintext. Nếu một kẻ xấu tên Mallory bằng cách nào đó lấy được ciphertext, hắn không đọc được vì không có private key của Bob.

![Hình 8-2. Asymmetric-key encryption](images/08-how-to-secure-communication-and-storage/fig-02.png)

*Hình 8-2. Asymmetric-key encryption*

Public key, private key, việc mã hóa và giải mã đều dựa trên các hàm toán học. Toán đằng sau các hàm này rất đẹp và đáng học, nhưng nằm ngoài phạm vi cuốn sách (xem [tài liệu đọc thêm Chương 8](https://oreil.ly/5zsTx) nếu bạn quan tâm). Hiện giờ bạn chỉ cần biết rằng có thể dùng các hàm này để tạo một cặp public key và private key gắn với nhau, sao cho dữ liệu mã hóa bằng public key chỉ giải mã được bằng private key tương ứng, và chia sẻ public key là an toàn vì không có cách nào suy ra private key tương ứng từ nó (trừ brute force, vốn không khả thi với những con số lớn dùng trong asymmetric-key encryption). Hai thuật toán asymmetric-key encryption phổ biến nhất bạn nên dùng hiện nay là:

- **RSA**: Đặt tên theo họ của các tác giả (Rivest, Shamir, Adleman), đây là một trong những thuật toán asymmetric-key encryption đầu tiên. Toán nền tảng dựa trên phân tích thừa số nguyên tố, tương đối dễ hiểu, nên nó thường được dùng làm ví dụ kinh điển về asymmetric-key encryption. RSA có từ thập niên 1970 nên có mặt khắp nơi, nhưng cũng bắt đầu lộ tuổi tác, và đã tìm thấy lỗ hổng trong các phiên bản trước, cả ở thuật toán lẫn ở nhiều hiện thực khác nhau. Ngày nay, thông thường bạn nên dùng RSA-OAEP (Optimal Asymmetric Encryption Padding), vì nó khắc phục các lỗ hổng đã biết.
- **Elliptic curve cryptography**: Cách tiếp cận asymmetric-key mới hơn này dựa trên toán học của đường cong elliptic. Nó được coi là an toàn hơn, cả về thiết kế lẫn hiện thực. Thông thường bạn nên dùng *Elliptic Curve Integrated Encryption Scheme* (ECIES), một cách tiếp cận hybrid kết hợp asymmetric-key và symmetric-key encryption, được bàn ngay sau đây.

Ưu điểm của asymmetric-key encryption là bạn không cần chia sẻ trước encryption key. Thay vào đó, mỗi người dùng chia sẻ public key của mình, và mọi người khác có thể dùng nó để mã hóa dữ liệu. Nhờ vậy ta có được giao tiếp số an toàn qua internet, kể cả với người hoàn toàn xa lạ, nơi không có sẵn out-of-band channel nào để trao đổi encryption key. Dù vậy, asymmetric-key encryption có hai nhược điểm lớn. Thứ nhất, nó chậm hơn đáng kể so với symmetric-key encryption, và thứ hai, nó thường bị giới hạn về kích thước thông điệp mã hóa được. Vì thế, hiếm khi người ta dùng riêng asymmetric-key encryption. Thay vào đó, thông thường bạn dùng hybrid encryption.

#### Hybrid encryption

*Hybrid encryption* (mã hóa lai) kết hợp mã hóa bất đối xứng và đối xứng, ban đầu dùng asymmetric-key encryption để trao đổi một encryption key, rồi dùng symmetric-key encryption cho mọi thông điệp sau đó. Ví dụ, nếu Alice muốn gửi thông điệp cho Bob, trước tiên cô sinh một encryption key ngẫu nhiên để dùng cho phiên này, mã hóa nó bằng public key của Bob, rồi gửi thông điệp đã mã hóa này cho Bob. Sau đó, cô dùng symmetric-key encryption với encryption key sinh ngẫu nhiên kia để mã hóa mọi thông điệp tiếp theo gửi cho Bob. Cách này có nhiều lợi thế:

- **Không phụ thuộc out-of-band channel**: Bạn được dùng symmetric-key encryption mà *không* cần dựng trước một out-of-band channel an toàn để trao đổi encryption key.
- **Hiệu năng**: Phần lớn việc mã hóa được thực hiện bằng symmetric-key encryption, vốn nhanh, hiệu quả và không giới hạn kích thước thông điệp.
- **Forward secrecy**: Hybrid encryption có thể đạt *forward secrecy*: ngay cả trong kịch bản thảm họa là kẻ xấu chiếm được private key của Alice, chúng vẫn không đọc được dữ liệu của bất kỳ cuộc trò chuyện nào trước đó. Lý do là mỗi cuộc trò chuyện được mã hóa bằng một encryption key khác nhau, sinh ngẫu nhiên, mà Alice không bao giờ lưu lại, và khi Alice chia sẻ encryption key đó với người dùng khác, cô mã hóa các thông điệp ấy bằng public key của họ, nên việc chiếm được private key của Alice không cho phép bạn đọc được bất kỳ thông điệp nào trong quá khứ.

ECIES, mà tôi giới thiệu ở mục trước, là một cách tiếp cận hybrid encryption. Đó là một chuẩn đáng tin cậy để trao đổi key an toàn, dùng elliptic curve cryptography cho phần asymmetric-key encryption, tiếp theo là symmetric-key encryption bằng một trong nhiều thuật toán cấu hình được (ví dụ AES).

Giờ bạn đã thấy một phần lý thuyết cơ bản đằng sau encryption, hãy xem nó trông thế nào trong thực tế qua vài ví dụ.

#### Ví dụ: Mã hóa và giải mã bằng OpenSSL

> **Coi chừng rắn: Đừng dùng OpenSSL để mã hóa dữ liệu trên production**
>
> Binary OpenSSL có sẵn trên hầu hết hệ thống nên tiện cho học và thử nghiệm, nhưng tôi *không* khuyến nghị dùng nó để mã hóa dữ liệu cho production. Các thuật toán nó hỗ trợ đã cũ và không đầy đủ (ví dụ không hỗ trợ AES-GCM), còn các mặc định nó đưa ra thì không an toàn và dễ gây lỗi. Cho các use case production, hãy dùng các thư viện cryptography trưởng thành có sẵn trong ngôn ngữ lập trình (ví dụ thư viện crypto của Go) hoặc công cụ CLI như GPG hay age ([danh sách đầy đủ](https://oreil.ly/5DhTI)).

Hãy làm một ví dụ nhanh về mã hóa và giải mã dữ liệu trên command line bằng OpenSSL, được cài sẵn mặc định trên hầu hết hệ Unix, Linux và macOS. Ta bắt đầu với mã hóa đối xứng. Chạy lệnh sau để mã hóa đoạn text “Hello, World” bằng AES:

```bash
$ echo "Hello, World" | openssl aes-128-cbc -base64 -pbkdf2
U2FsdGVkX19V9Ax8Y/AOJT4nbRwr+3W7cyGgUIunkac=
```

`openssl` sẽ yêu cầu bạn nhập passphrase (hai lần). Nếu trao đổi dữ liệu giữa hai hệ thống tự động, bạn sẽ dùng một key 128 bit sinh ngẫu nhiên thay cho password. Tuy nhiên, với bài tập này, và khi bạn phải dựa vào trí nhớ con người, bạn dùng password do một người nghĩ ra. Vì password do con người tạo thường không dài đúng 128 bit, OpenSSL dùng một *key-derivation function* tên là PBKDF2 để dẫn xuất key 128 bit từ password đó. Quá trình dẫn xuất này *không* thêm entropy nào, nên nếu password không được sinh ngẫu nhiên, nó sẽ dễ bị phá (bằng brute force) hơn một key 128 bit sinh ngẫu nhiên, nhưng khi dựa vào việc ghi nhớ, đó là rủi ro bạn phải chấp nhận.

Sau khi nhập passphrase, bạn sẽ nhận lại một chuỗi mã hóa base64, chẳng hạn đoạn `U2Fsd...` trong output phía trên. Đó là ciphertext! Như bạn thấy, không cách nào đoán được mớ chữ và số lộn xộn này đến từ đoạn “Hello, World”. Bạn có thể yên tâm gửi nó cho ai đó, và kể cả khi thông điệp bị chặn, kẻ tấn công cũng không cách nào hiểu nội dung nếu không có encryption key. Cách duy nhất lấy lại plaintext là giải mã bằng cùng thuật toán và key:

```bash
$ echo "<CIPHERTEXT>" | openssl aes-128-cbc -d -base64 -pbkdf2
Hello, World
```

Bạn lại được yêu cầu nhập passphrase, nhớ nhập đúng cái cũ, và OpenSSL sẽ giải mã ciphertext trở lại plaintext gốc “Hello, World”. Chúc mừng, bạn đã mã hóa và giải mã dữ liệu thành công bằng AES!

Giờ thử asymmetric-key encryption. Trước hết, tạo một cặp key như sau:

```bash
$ openssl genrsa -out private-key.pem 2048
$ openssl rsa -in private-key.pem -pubout -out public-key.pem
```

Lệnh này tạo một RSA private key 2.048 bit trong file *private-key.pem* và public key tương ứng trong *public-key.pem*. Giờ bạn có thể dùng public key để mã hóa đoạn “Hello, World” như sau:

```bash
$ echo "Hello, World" | \
  openssl pkeyutl -encrypt -pubin -inkey public-key.pem | \
  openssl base64
YAYUStgMyv0OH7ZPSMcibbouNwLfTWKr...
```

Lệnh sẽ in ra một mớ text mã hóa base64, chính là ciphertext. Một lần nữa, ciphertext không phân biệt được với chuỗi ngẫu nhiên, nên bạn có thể yên tâm gửi đi, và không ai tìm ra được plaintext gốc nếu không có private key. Để giải mã đoạn text này, chạy lệnh sau:

```bash
$ echo "<CIPHERTEXT>" | \
  openssl base64 -d | \
  openssl pkeyutl -decrypt -inkey private-key.pem
Hello, World
```

Lệnh này trước hết giải mã base64 rồi dùng private key để giải mã ciphertext, trả lại cho bạn `Hello, World`. Chúc mừng, bạn đã mã hóa và giải mã dữ liệu thành công bằng RSA! Nghĩa là đã đến lúc cho một trong những câu đùa tôi thích nhất:

> *Perl — ngôn ngữ duy nhất trông y hệt nhau trước và sau khi mã hóa RSA.*
>
> —Keith Bostic

Giờ bạn đã được thử nghiệm với encryption, hãy sang chủ đề lớn tiếp theo của cryptography: hashing.

### Hashing

Một *hash function* có thể nhận một chuỗi làm input và chuyển nó thành một *hash value* (đôi khi còn gọi là *digest* hay đơn giản là *hash*) kích thước cố định, một cách tất định, nghĩa là cùng input thì luôn ra cùng output. Ví dụ, hash function SHA-256 luôn cho output 256 bit, dù bạn đưa vào file dài 1 bit hay 5 triệu bit, và cùng một file thì luôn được cùng output 256 bit.

Hash function là *phép biến đổi một chiều*: đưa input vào và lấy output thì dễ, nhưng chỉ có output thì không cách nào lấy lại input gốc. Đây là khác biệt rõ rệt so với hàm mã hóa, vốn là *phép biến đổi hai chiều*: có output (và encryption key), bạn luôn lấy lại được input gốc.

*Noncryptographic hash function* được dùng trong các ứng dụng không có yêu cầu bảo mật khắt khe. Chẳng hạn, có lẽ bạn đã gặp chúng trong hash table của gần như mọi ngôn ngữ lập trình; chúng cũng được dùng cho mã phát hiện lỗi, cyclic redundancy check, bloom filter và nhiều use case khác. *Cryptographic hash function*, trọng tâm chính của mục này, có những tính chất đặc biệt mà cryptography mong muốn, gồm:

- **Pre-image resistance**: Cho một hash value (output), không có cách nào tìm ra chuỗi gốc (input) đã đưa vào hash function để tạo ra output đó (bạn phải brute force thử mọi giá trị có thể, điều không khả thi).
- **Second pre-image resistance**: Cho một hash value (output), không có cách nào tìm ra *bất kỳ* chuỗi nào (chuỗi gốc hay input khác) mà đưa vào hash function sẽ cho ra output này.
- **Collision resistance**: Không có cách nào tìm ra hai chuỗi bất kỳ (hai input bất kỳ) cho ra cùng hash value (cùng output).

Các thuật toán cryptographic hashing phổ biến gồm MD5, SHA-0, SHA-1, SHA-2, SHA-3, SHAKE và cSHAKE. Nhiều cái trong số này không còn được coi là an toàn, nên ngày nay, những cái duy nhất bạn nên dùng trong hầu hết ngữ cảnh là:

- **SHA-2 và SHA-3**: Họ *Secure Hash Algorithm* (SHA) là một tập cryptographic hash function do Cơ quan An ninh Quốc gia Mỹ (NSA) tạo ra. Trong khi họ SHA-1 không còn được coi là an toàn, SHA-2 (gồm SHA-256 và SHA-512) và SHA-3 (gồm SHA3-256 và SHA3-512) được coi là an toàn để dùng và thuộc các chuẩn của NIST.
- **SHAKE và cSHAKE**: Trong khi phần lớn hash function cho output cùng độ dài (ví dụ SHA-256 luôn cho hash dài 256 bit), *SHAKE* (Secure Hash Algorithm and KECCAK) và *cSHAKE* (customizable SHAKE) là các cryptographic hash function dựa trên SHA-3, nhưng thêm khả năng cho output dài bao nhiêu tùy bạn chỉ định (đôi khi gọi là *extendable output function*), hữu ích trong một số ngữ cảnh.

Cryptographic hash function có nhiều công dụng:

- Kiểm tra tính toàn vẹn của thông điệp và file
- Message authentication code (MAC)
- Authenticated encryption
- Digital signature

Hãy xem lướt từng công dụng, bắt đầu với việc kiểm tra tính toàn vẹn của thông điệp và file.

#### Kiểm tra tính toàn vẹn của thông điệp và file

Khi cung cấp một file để tải về, người ta thường chia sẻ luôn hash của nội dung file. Ví dụ, nếu bạn phát hành một binary tên *my-app* qua nhiều nguồn (ví dụ APT cho Ubuntu, MacPorts cho macOS, Chocolatey cho Windows), bạn có thể tính hash SHA-256 của *my-app* và đăng giá trị đó lên website. Ai tải *my-app* về đều có thể tính SHA-256 của file mình tải và so với hash chính thức trên website của bạn. Nếu hai giá trị khớp, người đó có thể tin chắc mình đã tải đúng y file ấy và không có gì làm hỏng hay sửa nó trên đường đi. Đó là vì chỉ cần đổi một bit của file, hash thu được sẽ khác hoàn toàn.

#### Message authentication code

*Message authentication code* (MAC) kết hợp một hash với một secret key để tạo ra một *authentication tag* cho dữ liệu, cho phép bạn không chỉ kiểm tra tính toàn vẹn của dữ liệu (không ai sửa nó) mà cả tính xác thực (dữ liệu thực sự đến từ bên mong đợi). Ví dụ, bạn có thể dùng MAC để đảm bảo tính toàn vẹn và xác thực của cookie trên website. Khi người dùng đăng nhập, bạn có thể muốn lưu vào trình duyệt của họ một cookie chứa username, để họ khỏi phải đăng nhập lại. Nếu làm một cách ngây thơ và *chỉ* lưu username, kẻ xấu có thể dễ dàng tạo một cookie giả làm bất kỳ người dùng nào chúng muốn.

Giải pháp là lưu trong cookie không chỉ username mà cả một authentication tag, được bạn tính từ username và một secret key. Mỗi lần nhận cookie, bạn tính lại authentication tag trên username, và nếu nó khớp với thứ lưu trong cookie, bạn có thể tin chắc đây là cookie chỉ website của bạn mới viết được, và nó không thể đã bị sửa theo bất kỳ cách nào. Đó là vì chỉ cần sửa một bit của username, bạn sẽ được một authentication tag hoàn toàn khác, và không có secret key thì kẻ xấu không cách nào đoán được tag mới phải là gì.

Các thuật toán MAC chuẩn bạn nên dùng được liệt kê sau đây:

- **HMAC**: *Hash-based MAC* (HMAC) là một chuẩn NIST để tính MAC bằng nhiều hash function khác nhau (ví dụ HMAC-SHA256 dùng SHA-256 làm hash function).

- **KMAC**: Một MAC dựa trên cSHAKE.

Một trong những công dụng phổ biến nhất của MAC là làm cho symmetric-key encryption an toàn hơn, được bàn ngay sau đây.

#### Authenticated encryption

Symmetric-key encryption có thể ngăn các bên không được phép *nhìn thấy* dữ liệu của bạn, nhưng làm sao bạn biết được họ có *sửa* dữ liệu đó không (ví dụ chèn nhiễu vào ciphertext hay tráo cả ciphertext)? Câu trả lời là, thay vì dùng riêng symmetric-key encryption, bạn gần như luôn dùng *authenticated encryption*, kết hợp symmetric-key encryption với một MAC. Symmetric-key encryption ngăn các bên không được phép đọc dữ liệu (confidentiality), còn MAC ngăn họ sửa dữ liệu (integrity và authenticity).

Với mỗi thông điệp được mã hóa, bạn dùng MAC để tính một authentication tag, và đính *associated data* (AD) này kèm thông điệp dưới dạng plaintext. Khi nhận một thông điệp có AD, bạn dùng cùng MAC với cùng secret key để tự tính authentication tag, và nếu nó khớp với authentication tag trong AD, bạn có thể tin chắc dữ liệu mã hóa không thể đã bị can thiệp theo bất kỳ cách nào. Chỉ cần một bit của dữ liệu mã hóa bị đổi, authentication tag sẽ khác hoàn toàn, và không có secret key thì không ai đoán được tag mới.

Cả hai thuật toán mã hóa tôi khuyến nghị ở mục “Symmetric-key encryption”, AES-GCM và ChaCha20-Poly1305, thực chất đều là các giao thức *authenticated encryption with associated data* (AEAD) kết hợp MAC với mã hóa, vì trong hầu hết mọi trường hợp, dùng như vậy an toàn hơn chỉ dùng symmetric-key encryption.

#### Digital signature

Nếu kết hợp hash function với asymmetric-key encryption, bạn có *digital signature* (chữ ký số), cho phép kiểm chứng tính toàn vẹn và xác thực của một thông điệp. Ví dụ, Bob có thể lấy một thông điệp như “Hello, World”, rồi dùng private key của mình và một hash function để sinh ra một *signature* cho thông điệp đó, sau đó gửi signature cho Alice cùng thông điệp gốc, như Hình 8-3. Alice có thể dùng public key của Bob để kiểm tra signature. Nếu signature hợp lệ, Alice có thể tin thông điệp đến từ Bob, vì chỉ Bob có private key tương ứng. Nếu kẻ xấu như Mallory sửa dù chỉ một bit của thông điệp trên đường đi, việc kiểm tra signature sẽ thất bại, và không có private key của Bob thì Mallory không cách nào sinh ra signature mới hợp lệ.

![Hình 8-3. Digital signature](images/08-how-to-secure-communication-and-storage/fig-03.png)

*Hình 8-3. Digital signature*

Bạn đã thấy vài use case phổ biến của hash function. Để cảm nhận rõ hơn, hãy thử qua vài ví dụ thực tế.

#### Ví dụ: Toàn vẹn file, HMAC và signature bằng OpenSSL

Ta bắt đầu với ví dụ dùng hash function để kiểm tra tính toàn vẹn của file. Trước hết, tạo file *file.txt* chứa đoạn text `Hello, World`:

```bash
$ echo "Hello, World" > file.txt
```

Tiếp theo, dùng OpenSSL tính hash SHA-256 của file:

```bash
$ openssl sha256 file.txt
SHA2-256(file.txt)= 8663bab6d124806b...
```

Bạn sẽ nhận đúng cùng hash value đó (bắt đầu bằng `8663bab6d124806b...`), vì cùng input thì hash function luôn cho đúng cùng output. Giờ hãy xem chuyện gì xảy ra nếu bạn sửa chỉ một ký tự của file, chẳng hạn viết thường chữ `W` trong `World`:

```bash
$ echo "Hello, world" > file.txt
```

Tính lại hash SHA-256:

```bash
$ openssl sha256 file.txt
SHA2-256(file.txt)= 37980c33951de6b0...
```

Như bạn thấy, hash khác hoàn toàn!

Giờ thử một ví dụ dùng MAC để kiểm tra tính toàn vẹn và xác thực của file. Bạn có thể dùng đúng lệnh `openssl` như trên, nhưng lần này thêm tham số `-hmac <PASSWORD>`, với một password nào đó làm secret key, và bạn sẽ nhận lại một authentication tag:

```bash
$ openssl sha256 -hmac password file.txt
HMAC-SHA2-256(file.txt)= 3b86a735fa627cb6...
```

Nếu nội dung *file.txt* giống hệt và bạn dùng cùng password với tôi, bạn sẽ nhận đúng cùng authentication tag (bắt đầu bằng `3b86a735fa627cb6...`). Nhưng một lần nữa, hãy xem chuyện gì xảy ra nếu bạn sửa *file.txt*, lần này có thể viết thường chữ `H` trong `Hello`:

```bash
$ echo "hello, world" > file.txt
```

Sinh lại authentication tag:

```bash
$ openssl sha256 -hmac password file.txt
HMAC-SHA2-256(file.txt)= 1b0f9f561e783df6...
```

Một lần nữa, đổi dù chỉ một ký tự trong file cũng cho output hoàn toàn khác. Nhưng giờ, bạn *chỉ* lấy được output này nếu có secret key (password). Với secret key khác, chẳng hạn `password1`, output sẽ không giống:

```bash
$ openssl sha256 -hmac password1 file.txt
HMAC-SHA2-256(file.txt)= 7624161764169c4e...
```

Cuối cùng, hãy thử digital signature, tái sử dụng public key và private key từ phần ví dụ encryption ở trước trong chương. Trước hết, tính signature cho *file.txt* bằng private key và ghi output vào *file.txt.sig*:

```bash
$ openssl sha256 -sign private-key.pem -out file.txt.sig file.txt
```

Tiếp theo, bạn có thể kiểm tra signature bằng public key:

```bash
$ openssl sha256 -verify public-key.pem -signature file.txt.sig file.txt
Verified OK
```

Thử sửa *bất cứ thứ gì* — signature trong *file.txt.sig*, nội dung *file.txt*, private key hay public key — và việc kiểm tra signature sẽ thất bại. Ví dụ, bỏ dấu phẩy khỏi đoạn text trong *file.txt* rồi thử kiểm tra signature lại:

```bash
$ echo "hello world" > file.txt
$ openssl sha256 -verify public-key.pem -signature file.txt.sig file.txt
Verification failure
```

Giờ bạn đã thấy encryption và hashing hoạt động, bạn hẳn đã hiểu các primitive làm nên lưu trữ và giao tiếp an toàn, vậy hãy sang các use case, bắt đầu với lưu trữ an toàn.

## Lưu trữ an toàn

Use case đầu tiên của cryptography ta xem xét là lưu trữ dữ liệu một cách an toàn. Tức là làm sao ghi dữ liệu xuống ổ cứng theo cách đảm bảo confidentiality, integrity và authenticity? Câu trả lời, như bạn có thể đoán từ phần nhập môn cryptography, chủ yếu là dùng encryption. Thực tế, lưu trữ dữ liệu an toàn thường được gọi là *encryption at rest*, đối lập với *encryption in transit* (chủ đề của mục “Giao tiếp an toàn”).

Encryption luôn dựa vào một secret key, nên điều kiện tiên quyết để lưu trữ an toàn là quản lý được secret một cách an toàn, gồm encryption key, password, token và certificate. Vì vậy ta bắt đầu bằng việc tìm hiểu chủ đề chuyên biệt là secrets management, rồi quay lại chủ đề tổng quát hơn là encryption at rest.

### Secrets Management

Sớm muộn gì bạn và phần mềm của bạn cũng được giao giữ nhiều loại secret, như encryption key, password database và TLS certificate. Đây đều là dữ liệu nhạy cảm mà nếu lọt vào tay kẻ xấu có thể gây thiệt hại lớn cho công ty bạn và khách hàng. Nếu bạn xây phần mềm, giữ cho các secret đó an toàn là trách nhiệm của bạn. Để làm được, bạn cần tìm hiểu về *secrets management*.

Quy tắc đầu tiên của secrets management là:

> *Không lưu secret dưới dạng plaintext.*

Quy tắc thứ hai của secrets management là:

> *KHÔNG LƯU SECRET DƯỚI DẠNG PLAINTEXT.*

*Đừng* đặt thẳng secret dạng plaintext vào code rồi check vào version control. *Đừng* gửi secret plaintext cho đồng nghiệp qua email hay chat. *Đừng* lưu password plaintext trong file *.txt* trên desktop hay trong Google Docs.

Nếu bạn lưu secret dạng plaintext trên ổ cứng, rốt cuộc bản sao của chúng có thể nằm rải rác trên *hàng nghìn* máy tính. Chẳng hạn, nếu bạn phớt lờ lời khuyên của tôi và lưu secret plaintext trong version control, bản sao các secret này có thể nằm trên máy của mọi developer trong team, máy của chính hệ thống version control (ví dụ GitHub), máy dùng cho CI (ví dụ GitHub Actions), máy dùng để deploy (ví dụ HashiCorp Cloud Platform), máy chạy phần mềm của bạn (ví dụ AWS), máy dùng để backup dữ liệu (ví dụ iCloud), v.v. Một lỗ hổng trong bất kỳ phần mềm nào trên bất kỳ máy nào trong số đó đều có thể làm lộ secret của bạn ra cả thế giới.

> **Điểm cốt lõi 2**
>
> Không lưu secret dưới dạng plaintext.

Cách an toàn để lưu secret là dùng *secrets management tool*. Dùng tool nào tùy loại secret bạn cần lưu. Nói chung, secret rơi vào một trong ba nhóm sau:

- **Secret cá nhân**: Những secret này thuộc về một người hoặc được chia sẻ giữa vài người. Ví dụ: password website, SSH key, số thẻ tín dụng.
- **Secret hạ tầng**: Những secret này cần được cung cấp cho các server chạy phần mềm của bạn. Ví dụ: password database, API key, TLS certificate.
- **Secret của khách hàng**: Những secret này thuộc về khách hàng dùng phần mềm của bạn. Ví dụ: username và password khách hàng dùng để đăng nhập phần mềm, *personally identifiable information* (PII) và *protected health information* (PHI) của khách hàng.

Phần lớn các secrets management tool được thiết kế để lưu đúng một trong các loại secret này, và ép nó lưu loại khác thường là ý tồi. Ví dụ, cách an toàn để lưu password là secret hạ tầng hoàn toàn khác cách an toàn để lưu password là secret của khách hàng, và dùng sai cách có thể là thảm họa về bảo mật.

Cách tốt nhất để tránh những thảm họa kiểu này là ngay từ đầu tránh phải lưu secret. Sau đây là vài lựa chọn thay thế phổ biến:

- **Single sign-on**: Thay vì cố lưu password người dùng cho an toàn, bạn có thể dùng *single sign-on* (SSO), cho phép người dùng đăng nhập bằng một *identity provider* (IdP) sẵn có, dùng một chuẩn như Security Assertion Markup Language (SAML), Open Authorization (OAuth), OpenID, Lightweight Directory Access Protocol (LDAP) hay Kerberos. Ví dụ, bạn có thể cho người dùng đăng nhập bằng tài khoản công việc sẵn có, với IdP là thứ như Active Directory hay Google Workspaces, hoặc bằng tài khoản mạng xã hội sẵn có, với IdP là Facebook, X hay GitHub. Bạn cũng có thể cân nhắc dùng *magic link*: mỗi lần người dùng muốn đăng nhập, bạn gửi email cho họ một link đăng nhập tạm thời dùng một lần, tận dụng tài khoản email sẵn có của họ làm IdP.
- **Service bên thứ ba**: Thay vì tự lưu một số dữ liệu nhạy cảm, bạn có thể giao việc này cho các service bên thứ ba uy tín. Ví dụ, thay vì lưu thẻ tín dụng của người dùng và phải tuân các chuẩn compliance PCI, ngày nay phần lớn công ty tận dụng service thanh toán bên thứ ba như Stripe hay Chargebee ([danh sách đầy đủ](https://oreil.ly/LjJ4V)); thay vì quản lý password người dùng, bạn có thể dùng service authentication bên thứ ba như Auth0 hay Okta ([danh sách đầy đủ](https://oreil.ly/5vYq8)).
- **Không lưu dữ liệu đó**: Đôi khi bạn hoàn toàn không cần lưu dữ liệu. Thực ra nhiều người trong chúng ta mong các công ty lưu ít dữ liệu về mình hơn một chút — nhất là PII và PHI. Nếu việc lưu dữ liệu đó không thực sự cần thiết cho công việc kinh doanh, thì đừng lưu, và bạn lập tức tránh được vô số đau đầu về bảo mật và compliance.

Các cách tiếp cận này thường giúp công ty tiết kiệm thời gian, đem lại trải nghiệm tốt hơn cho người dùng và làm mọi người an toàn hơn. Hãy dùng chúng bất cứ khi nào có thể.

> **Điểm cốt lõi 3**
>
> Tránh lưu secret bất cứ khi nào có thể bằng cách dùng SSO, service bên thứ ba, hoặc đơn giản là không lưu dữ liệu.

Dĩ nhiên, đôi khi bạn không dùng được các cách trên và buộc phải lưu dữ liệu. Khi đó, bạn cần chắc mình dùng đúng công cụ. Hãy đi sâu vào các công cụ và kỹ thuật nên dùng cho từng loại secret, bắt đầu với secret cá nhân.

#### Secret cá nhân

Để lưu secret cá nhân, như password, cho an toàn, thông thường bạn cần dùng symmetric-key encryption, để secret được mã hóa khi nằm trên đĩa và chỉ giải mã được bằng encryption key. Như bạn có thể còn nhớ, tự chế cryptography là ý tồi, nên thay vào đó bạn nên dùng một *password manager* trưởng thành, có sẵn. Phần mềm này được thiết kế để lưu trữ an toàn secret cá nhân, không chỉ password mà còn số thẻ tín dụng, giấy tờ tùy thân (ví dụ hộ chiếu, thẻ Social Security), API token và nhiều thứ khác. Một số cái tên lớn trong lĩnh vực này gồm các password manager độc lập như 1Password và Bitwarden; password manager tích hợp trong OS, như password manager của macOS và Windows Credential Manager; và password manager tích hợp trong trình duyệt, như Google Password Manager và Firefox Password Manager ([danh sách đầy đủ](https://oreil.ly/WY2p2)).

> **Điểm cốt lõi 4**
>
> Bảo vệ secret cá nhân, như password và số thẻ tín dụng, bằng cách lưu chúng trong password manager.

Nói chung, dùng gần như bất kỳ password manager hợp lý nào cũng an toàn hơn không dùng gì. Dù vậy, vì bạn đang giao cho password manager một số dữ liệu quý giá nhất, hãy đảm bảo chọn một password manager minh bạch về thực hành bảo mật (ví dụ xem [thực hành bảo mật của 1Password](https://oreil.ly/87V5p) và [FAQ bảo mật của Bitwarden](https://oreil.ly/5dX5o)), được các bên thứ ba độc lập audit định kỳ (ví dụ xem [các security audit của 1Password](https://oreil.ly/TQBkN) và [Compliance, Audits và Certifications của Bitwarden](https://oreil.ly/bDc7Y)), hỗ trợ MFA và các cách đăng nhập tiện lợi như Touch ID, Face ID và passkey, có cách chia sẻ secret với người khác (ví dụ gói gia đình hay gói team), và chạy trên mọi nền tảng bạn dùng (desktop app, mobile app, tích hợp CLI, tích hợp trình duyệt).

Có lẽ quan trọng nhất, hãy chắc rằng password manager dùng *end-to-end encryption*. Bạn sẽ tìm hiểu thêm ở mục “End-to-End Encryption”, nhưng hiện giờ, điểm then chốt cần hiểu là nhà cung cấp password manager (hay bất kỳ ai khác) phải không thể đọc được dữ liệu của bạn, ngay cả khi dữ liệu nằm trên server của họ, hay thậm chí khi dữ liệu bị xâm phạm, vì dữ liệu phải được mã hóa *trước* khi rời thiết bị của bạn, bằng một password *không* được lưu ở đâu cả (ngoài trong đầu bạn).

Password bạn chọn để truy cập password manager nhiều khả năng là password quan trọng nhất đời bạn. Việc chọn một *password mạnh* ở đây là thiết yếu. Sau đây là các yếu tố chính làm nên một password mạnh:

- **Duy nhất**: Nếu bạn dùng cùng password cho nhiều tài khoản, thì chỉ cần một trong số đó (mắt xích yếu nhất) bị xâm phạm và password bị lộ, kẻ xấu có thể dùng password đó để vào mọi tài khoản còn lại. Rò rỉ dữ liệu xảy ra liên miên, và điều cuối cùng bạn muốn là một vụ rò rỉ ở website bạn dùng một lần cách đây mười năm lại cho phép hacker chiếm các tài khoản quan trọng nhất của bạn (ví dụ tài khoản ngân hàng) vì bạn dùng cùng password ở nhiều nơi. Do đó, mọi password bạn dùng phải hoàn toàn duy nhất.
- **Dài**: Password càng dài thì càng nhiều bit entropy và càng khó phá. Để dễ hình dung, phá một password 8 ký tự điển hình chỉ mất vài giờ, còn phá password 15 ký tự mất vài thế kỷ. Tôi khuyên dùng password dài nhất mà bạn nhớ được, với 15 ký tự là *tối thiểu*.
- **Khó đoán**: Password chứa các cụm từ và mẫu phổ biến thì dễ phá hơn. Lướt qua danh sách [các password phổ biến nhất](https://oreil.ly/O8sWh) để biết các mẫu cần tránh, như 123456, password, qwerty, 111111, v.v.

Vậy làm sao nghĩ ra một password duy nhất, dài, khó đoán mà vẫn nhớ được? Chiến lược hay nhất tôi từng thấy là dùng Diceware: bạn lấy một danh sách hàng nghìn từ tiếng Anh dễ nhớ, tung xúc xắc nhiều lần để chọn ngẫu nhiên bốn đến sáu từ, rồi ghép lại thành một password duy nhất, dài, khó đoán — nhưng dễ nhớ (ví dụ “correct-horse-battery-staple”, theo [XKCD #936](https://xkcd.com/936)). Bạn có thể làm theo hướng dẫn trên [website Diceware](https://oreil.ly/gyARE) để tự tạo password Diceware bằng tay, hoặc dùng [Diceware Password Generator](https://diceware.dmuth.org/) trên web, công cụ CLI [diceware](https://oreil.ly/LxNYV), hay các trình sinh password tương tự tích hợp trong password manager (nhiều cái dựa trên Diceware).

Tốn công cho một password như vậy có vẻ nhiều, nhưng một khi đã dùng password manager, đây sẽ là password *duy nhất* bạn cần nhớ. Mọi password khác được lưu trong password manager nên không cần nhớ. Thực ra, tốt hơn là bạn *không* nhớ nổi chúng. Nghĩa là bạn nên dùng trình sinh password tích hợp trong password manager để tạo cho mỗi website một password mạnh, ngẫu nhiên, khác nhau. Như vậy, nếu một trong các website đó bị xâm phạm và password của bạn bị lộ, chỉ website đó bị ảnh hưởng, không gì khác.

Giờ bạn đã biết cách lưu secret cá nhân, hãy sang secret hạ tầng.

#### Secret hạ tầng

Để lưu secret hạ tầng, như password database và TLS certificate, cho an toàn, bạn lại cần dùng symmetric-key encryption, và lại nên dựa vào phần mềm có sẵn đã được tôi luyện qua thực chiến. Tuy nhiên, password manager thường không phù hợp cho use case này, vì chúng thường được thiết kế để lưu secret lâu dài do con người truy cập (người có thể nhớ password), còn với hạ tầng, bạn cần hỗ trợ secret tạm thời (hết hạn sau một khoảng thời gian) và secret được phần mềm tự động truy cập (không có con người nào ở đó để gõ password). Cho use case này, bạn nên dùng một secret store được thiết kế để bảo vệ secret hạ tầng, tích hợp với hạ tầng của bạn, và hỗ trợ authentication cho cả người dùng là con người lẫn máy. Người dùng là con người authenticate với secret store bằng password hoặc SSO. Người dùng là máy authenticate với secret store bằng một trong các cơ chế bạn đã học ở mục “Machine user credential và credential được provision tự động”.

Có hai loại secret store chính cho secret hạ tầng:

- **Key management system (KMS)**: Đây là loại secret store được thiết kế để lưu encryption key một cách an toàn. Phần lớn là các service; bạn gửi dữ liệu cho nó, nó thực hiện các thao tác mã hóa trên KMS server và trả lại kết quả, encryption key nền tảng không bao giờ rời khỏi KMS server (nên ít khả năng bị xâm phạm hơn). Một lựa chọn cho KMS là dùng *hardware security module* (HSM), chẳng hạn của Thales hay Yubico. Các thiết bị vật lý này có tính năng cả phần mềm lẫn phần cứng để bảo vệ secret và chống can thiệp. Một lựa chọn khác là dùng managed service như AWS Key Management Service (KMS) hay Azure Key Vault ([danh sách đầy đủ](https://oreil.ly/NSIse)), nhiều trong số đó cũng dùng HSM bên dưới.

  Lưu ý rằng KMS thường được tối ưu cho bảo mật chứ không phải tốc độ, nên hiếm khi dùng KMS để mã hóa lượng dữ liệu lớn. Cách phổ biến hơn là *envelope encryption*: bạn sinh một hay nhiều encryption key gọi là *data key*, app giữ chúng trong bộ nhớ và dùng cho tuyệt đại đa số việc mã hóa và giải mã, còn bạn dùng KMS để quản lý một *root key*, dùng để mã hóa các data key khi lưu xuống đĩa và giải mã khi nạp vào bộ nhớ (ví dụ khi app khởi động).
- **Secret store đa dụng**: Đây là loại data store được thiết kế để lưu an toàn nhiều loại secret, như encryption key, password database và TLS certificate, và thực hiện nhiều chức năng mật mã như mã hóa, hashing và ký. Các tên tuổi lớn gồm secret store độc lập như HashiCorp Vault/OpenBao,[3] secret store của cloud provider như AWS Secrets Manager và Google Cloud Secret Manager (nhiều cái dùng KMS của cloud tương ứng để quản lý encryption key), và secret store tích hợp trong công cụ orchestration, như Kubernetes Secrets ([danh sách đầy đủ](https://oreil.ly/2YBJo)).

> **Điểm cốt lõi 5**
>
> Bảo vệ secret hạ tầng, như password database và TLS certificate, bằng KMS và/hoặc secret store đa dụng.

Secret store đa dụng đang ngày càng phổ biến, vì chúng tập trung mọi secret của bạn vào một chỗ thay vì để những mẩu ciphertext vương vãi khắp nơi. Việc tập trung mang lại các lợi thế sau:

- **Audit logging**: Mỗi lần một secret được truy cập, secret store tập trung có thể ghi lại vào audit log. KMS cũng log được việc truy cập encryption key, nhưng KMS không có cách nào biết các key đó đang được dùng để mã hóa hay giải mã secret nào, và nếu bạn dùng envelope encryption, KMS không theo dõi được bạn làm gì với data key.
- **Revoke và rotate secret**: Thỉnh thoảng bạn có thể cần revoke một secret (ví dụ khi biết nó đã bị lộ). Tự động *rotate* secret định kỳ, revoke phiên bản cũ và chuyển sang phiên bản mới, cũng là thực hành tốt. Nhờ vậy bạn rút ngắn đáng kể khoảng thời gian mà secret bị lộ có thể bị dùng để gây hại. Cả revoke lẫn rotate đều dễ hơn nếu mọi secret nằm trong một secret store tập trung, so với dùng KMS mã hóa secret rồi lưu ciphertext ở nhiều nơi.
- **Secret on-demand và ephemeral**: Còn tốt hơn rotate secret là hoàn toàn không có secret dài hạn. Thay vào đó, bạn sinh secret *theo yêu cầu* (on demand), khi có người thực sự cần dùng. Bạn cũng làm cho các secret đó *ephemeral* (phù du), tự hết hạn sau một thời gian ngắn và/hoặc sau một số lần dùng nhất định. Ví dụ, thay vì mỗi developer có một SSH key vĩnh viễn, các công cụ như Teleport hỗ trợ [Just-in-Time Access Requests](https://oreil.ly/sFYj3). Developer có thể dùng web UI hay CLI để xin quyền SSH khi cần, admin dùng web UI hay CLI để chấp thuận hoặc từ chối, và mọi quyền SSH được chấp thuận sẽ tự hết hạn sau một khoảng thời gian cấu hình được (ví dụ 24 giờ). Cả secret on-demand lẫn ephemeral đều dễ làm hơn với một secret store tập trung tích hợp với toàn bộ hạ tầng của bạn.

Giờ bạn đã biết cách quản lý secret thuộc về công ty, hãy xem cách quản lý secret thuộc về khách hàng.

#### Secret của khách hàng và lưu trữ password

Để lưu secret của khách hàng cho an toàn, trước hết bạn phải xét loại secret đang lưu. Có hai nhóm cần xét: nhóm thứ nhất là password người dùng, nhóm thứ hai là mọi thứ còn lại (ví dụ dữ liệu tài chính, dữ liệu y tế, v.v.). Nhóm thứ nhất, password người dùng, đòi hỏi kỹ thuật đặc biệt, nên đó là thứ ta xem ở đây.

Password người dùng phải được xử lý khác các loại secret khác của khách hàng vì hai lý do. Thứ nhất, kẻ tấn công *lúc nào cũng* tìm cách chiếm password. Forbes ước tính [46% người Mỹ bị đánh cắp password chỉ riêng trong năm 2023](https://oreil.ly/v-sK7), và năm 2024, một người dùng đăng [gần 10](https://oreil.ly/RYsdR) [*tỷ*](https://oreil.ly/RYsdR) [password bị lộ duy nhất](https://oreil.ly/RYsdR) lên một diễn đàn hacker (được gọi là vụ rò rỉ RockYou2024). Thứ hai, *bạn hoàn toàn không cần lưu password gốc của người dùng*, dù mã hóa hay không (nghĩa là mọi vụ lộ password này hoàn toàn tránh được)! Thay vào đó, cách quản lý password khách hàng là làm như sau:

- **Lưu hash của password**: Khi người dùng tạo password, đưa nó vào một cryptographic hash function, lưu hash value và vứt bản gốc đi. Khi người dùng thử đăng nhập, đưa password của họ vào đúng cryptographic hash function đó và so với hash value đã lưu: nếu giống nhau thì người dùng hẳn đã gõ đúng password. Dùng hash function cho phép bạn authenticate người dùng mà không lưu password của họ! Đây là một thắng lợi lớn, vì nếu bạn bị xâm nhập, kẻ tấn công chỉ lấy được các hash value, và vì hash function là một chiều, chúng không cách nào tìm ra password gốc ngoài việc thử brute-force. Dù vậy, hacker rất khôn, và thay vì brute-force ngây thơ thử mọi chuỗi có thể với mọi độ dài, chúng chỉ thử các từ trong một từ điển gồm những từ hay dùng và password từng bị lộ (gọi là *dictionary attack*), và chúng tính trước mọi hash cho từ điển này thành một bảng đặt mỗi password cạnh hash của nó (gọi là *rainbow table attack*), cho phép nhanh chóng dịch ngược các hash đánh cắp được thành password gốc. Để đánh bại các đòn này, bạn cần làm thêm hai bước nêu dưới đây.
- **Dùng password hash function chuyên dụng**: Thay vì cryptographic hash function chuẩn như SHA-2, bạn phải dùng *password hash function* chuyên dụng. Các hàm chính cần cân nhắc, theo thứ tự khuyến nghị giảm dần, là Argon2 (cụ thể là biến thể Argon2id), scrypt, bcrypt và PBKDF2. Các hàm này được cố ý thiết kế để chạy chậm và tốn nhiều tài nguyên, khiến brute-force khó hơn. Để dễ hình dung, với phần cứng hiện đại, chạy SHA-256 trên một password điển hình mất chưa đến 1 mili giây, còn Argon2 mất 1–2 giây (chậm hơn khoảng 1.000 lần) và dùng nhiều bộ nhớ hơn hẳn.
- **Dùng salt và pepper**: *Salt* là một chuỗi ngẫu nhiên, duy nhất mà bạn sinh cho mỗi người dùng và lưu dạng plaintext cạnh các dữ liệu khác của họ trong database người dùng. *Pepper* là một chuỗi dùng chung, giống nhau cho mọi người dùng, mà bạn lưu ở dạng mã hóa tách khỏi database người dùng (ví dụ trong secret store cùng các secret hạ tầng khác). Khi hash password của người dùng, thực ra bạn hash tổ hợp gồm password của người dùng, salt riêng của họ và pepper chung: `hash(password + salt + pepper)`. Cách này giúp đánh bại dictionary attack và rainbow table attack, vì để có bảng hữu dụng, kẻ tấn công giờ phải đột nhập vào hai hệ thống của bạn — database người dùng để lấy hash và salt, và secret store để lấy pepper. Chúng còn phải tạo không phải một bảng tính trước mà mỗi người dùng một bảng (mỗi salt một bảng), điều không khả thi với password hash function chậm. Thêm một điểm lợi, dùng salt đảm bảo ngay cả những người dùng có password giống hệt nhau cũng ra hash khác nhau.

Quản lý password rất phức tạp, nên đáng nhắc lại: đừng tự chế cryptography. Hãy dùng các thư viện trưởng thành, được tôi luyện qua thực chiến để lo cryptography cho bạn.

> **Điểm cốt lõi 6**
>
> Không bao giờ lưu password người dùng (dù mã hóa hay không). Thay vào đó, dùng password hash function để tính hash của mỗi password cùng salt và pepper, rồi lưu các hash value đó.

Giờ hãy chuyển sang nhóm còn lại, tức là cách lưu mọi loại secret khác của khách hàng, như dữ liệu tài chính (ví dụ thẻ tín dụng) và dữ liệu y tế (ví dụ PHI). Với các use case này, thông thường bạn cần lưu dữ liệu gốc (khác với password người dùng), nghĩa là bạn cần mã hóa dữ liệu đó. Điều này đưa ta tới lĩnh vực encryption at rest.

### Encryption at Rest

Khi bạn lưu dữ liệu trên ổ cứng, nó trở thành mục tiêu hấp dẫn cho kẻ tấn công. Có vài lý do:

- **Nhiều bản sao dữ liệu**: Trong một software architecture điển hình, dữ liệu không chỉ nằm ở database gốc mà còn ở database replica, cache, queue, streaming platform, data warehouse và backup (bạn sẽ tìm hiểu thêm về data system ở Chương 9). Do đó, dữ liệu lưu trữ có nhiều điểm có thể bị tấn công, và chỉ một lỗ hổng ở bất kỳ bản sao nào cũng có thể dẫn đến rò rỉ dữ liệu.

- **Thời gian dài, ít giám sát**: Dữ liệu bạn lưu, cùng mọi bản sao của nó, có thể nằm trên các ổ cứng đó nhiều năm (dữ liệu hiếm khi, nếu không muốn nói là không bao giờ, bị xóa), thường đến mức chẳng ai trong công ty còn nhớ dữ liệu nằm ở đó. Kết quả là kẻ tấn công có một khoảng thời gian dài để tìm lỗ hổng, với rủi ro bị phát hiện tương đối thấp.

Nhiều vụ rò rỉ dữ liệu không phải do những thủ thuật thuật toán xuất chúng nhắm vào database chính đang chạy, mà là kết quả của việc hacker vấp phải một bản sao cũ của dữ liệu trong một data system phụ, ít ai để ý, được bảo vệ kém — và những vụ này thường không bị phát hiện suốt nhiều năm. Đó là lý do bạn cần nhiều lớp phòng thủ cho dữ liệu lưu trữ.

Một lớp là chọn phương án hosting an toàn, ngăn người không được phép tiếp cận vật lý server (như bạn đã thấy ở Chương 1). Một lớp nữa là thiết lập cấu hình networking an toàn, ngăn người không được phép truy cập server qua network (như bạn đã thấy ở Chương 7). Nhưng nếu cả hai đều thất bại, lớp bảo vệ cuối cùng là mã hóa dữ liệu at rest, để ngay cả khi người không được phép truy cập được, họ vẫn không đọc được dữ liệu.

Bạn có thể mã hóa dữ liệu at rest ở nhiều cấp:

- Full-disk encryption
- Data store encryption
- Application-level encryption

Hãy xem từng cấp.

#### Full-disk encryption

Phần lớn OS hiện đại hỗ trợ full-disk encryption (ví dụ macOS FileVault, Windows BitLocker; [danh sách đầy đủ](https://oreil.ly/5YX43)), mã hóa mọi dữ liệu trên ổ cứng (ví dụ bằng AES), thường dùng một encryption key dẫn xuất từ password đăng nhập của bạn. Ngoài ra, *self-encrypting drive* (SED) hỗ trợ full-disk encryption ngay trong phần cứng. Cloud provider cũng thường hỗ trợ full-disk encryption, kèm lựa chọn dùng encryption key từ KMS của chính cloud provider đó (ví dụ [AWS EBS volume có thể được mã hóa bằng AWS KMS key](https://oreil.ly/h2mbA), và [Google Cloud Compute Volume có thể được mã hóa bằng Cloud KMS key](https://oreil.ly/nyMrb)).

Full-disk encryption là một dạng *transparent data encryption* (TDE): một khi bạn đã đăng nhập vào máy, mọi dữ liệu bạn đọc hay ghi đều được tự động giải mã và mã hóa mà bạn không hề hay biết. Vì vậy, full-disk encryption không giúp được gì nếu kẻ tấn công truy cập được một hệ thống đang chạy (đã authenticate), nhưng nó chống được kẻ tấn công đánh cắp được ổ cứng vật lý, vì không có encryption key thì chúng không đọc được dữ liệu.

#### Data store encryption

Một số data store cũng hỗ trợ TDE (ví dụ [MySQL Enterprise Transparent Data Encryption](https://oreil.ly/R13n4) và [pg_tde cho PostgreSQL](https://oreil.ly/AIzJT)), thường dùng một encryption key bạn cung cấp khi data store khởi động. Key này được dùng để mã hóa toàn bộ data store hoặc một phần (ví dụ một cột trong một bảng database). Phần lớn cloud provider cũng hỗ trợ mã hóa cho các managed data store, dùng encryption key từ KMS của cloud provider đó; chẳng hạn, [mã hóa AWS RDS dùng AWS KMS key](https://oreil.ly/g7nL3), và [mã hóa Azure SQL Database dùng Azure Key Vault key](https://oreil.ly/AylY6).

Data store encryption bảo vệ ở mức cao hơn full-disk encryption, vì chính phần mềm data store, chứ không phải OS, thực hiện việc mã hóa. Do đó, bạn được bảo vệ không chỉ trước kẻ xấu đánh cắp ổ cứng vật lý mà cả trước kẻ xấu truy cập được OS đang chạy (đã authenticate) có phần mềm data store, vì mọi file mà phần mềm data store ghi xuống đĩa đều không đọc được nếu không có encryption key. Tuy nhiên, data store encryption không bảo vệ bạn trước kẻ xấu authenticate được vào phần mềm data store (ví dụ kẻ xấu chiếm được một tài khoản người dùng database và chạy query).

#### Application-level encryption

Ngoài các lựa chọn TDE, bạn cũng có thể hiện thực mã hóa ngay trong code ứng dụng, để mã hóa dữ liệu *trước khi* lưu vào data store hay đĩa. Ví dụ, khi người dùng thêm dữ liệu mới trong ứng dụng, bạn lấy encryption key từ secret store, dùng AES với key đó để mã hóa dữ liệu, rồi lưu ciphertext thu được vào database.

Cách này có nhiều ưu điểm. Thứ nhất, nó bảo vệ ở mức còn cao hơn data store encryption, không chỉ chống việc ổ cứng bị đánh cắp và truy cập filesystem trên OS đang chạy (đã authenticate), mà cả kẻ xấu authenticate được vào phần mềm data store. Ngay cả khi kẻ tấn công chiếm được một người dùng database và chạy query, chúng vẫn không đọc được dữ liệu nhận về trừ khi chiếm được cả encryption key. Thứ hai, nó cho phép kiểm soát mã hóa chi tiết, vì bạn có thể dùng encryption key khác nhau cho các loại dữ liệu khác nhau (ví dụ cho các người dùng, khách hàng và bảng khác nhau). Thứ ba, nó cho phép lưu dữ liệu an toàn ngay cả trong hệ thống không đáng tin, hay hệ thống không an toàn đúng mức (ví dụ hệ thống không hỗ trợ TDE).

Cách này cũng có vài nhược điểm. Thứ nhất, nó buộc bạn sửa code ứng dụng không ít, trong khi TDE không đòi hỏi thay đổi gì ở app. Thứ hai, data store không còn đọc hiểu được dữ liệu bạn lưu, khiến việc query khó hơn. Ví dụ, bạn có thể không chạy được query tìm dữ liệu trong các cột cụ thể hay full-text search nếu dữ liệu đang lưu là ciphertext.

Nói chung, vì các lựa chọn TDE là trong suốt và ảnh hưởng hiệu năng nhỏ với phần lớn use case, thường nên mặc định bật full-disk encryption cho mọi máy tính và server của công ty, và bật data store encryption cho mọi data store. Còn application-level encryption thường chỉ dành cho khi cần mức bảo mật cao nhất hoặc khi không hỗ trợ loại mã hóa nào khác.

> **Điểm cốt lõi 7**
>
> Bạn có thể mã hóa dữ liệu at rest bằng full-disk encryption, data store encryption và application-level encryption.

Giờ bạn đã thấy các cách lưu trữ dữ liệu an toàn, hãy sang bàn cách truyền dữ liệu an toàn.

## Giao tiếp an toàn

Use case thứ hai của cryptography ta xem xét là truyền dữ liệu một cách an toàn. Tức là làm sao gửi dữ liệu qua network theo cách đảm bảo confidentiality, integrity và authenticity? Câu trả lời một lần nữa là dùng encryption, vì thế giao tiếp an toàn thường được gọi là *encryption in transit*.

Encryption in transit thường dựa vào hybrid encryption, dùng asymmetric-key encryption để bảo vệ phần giao tiếp ban đầu và trao đổi key, rồi dùng symmetric-key encryption cho mọi thông điệp sau đó. Một số giao thức encryption in transit phổ biến nhất gồm:

- **TLS**: Nổi tiếng nhất với việc bảo vệ duyệt web (HTTPS), nhưng cũng được dùng để bảo vệ giao tiếp server-to-server, nhắn tin tức thời, email, một số loại VPN và nhiều ứng dụng khác.
- **SSH**: Nổi tiếng nhất với việc bảo vệ kết nối tới terminal từ xa (xem Chương 7).
- **IPsec**: Nổi tiếng nhất với việc bảo vệ một số loại kết nối VPN (xem Chương 7).

Đi sâu vào từng giao thức này nằm ngoài phạm vi cuốn sách, nhưng đáng xem kỹ TLS hơn, vì nhiều khả năng bạn phải hiểu nó để làm được software delivery dù bạn làm ở đâu.

### Transport Layer Security

Mỗi lần bạn lướt web và vào một URL HTTPS, bạn đang dựa vào *Transport Layer Security* (TLS) để giữ giao tiếp của mình an toàn. TLS là sự thay thế cho *Secure Sockets Layer* (SSL), giao thức nguyên thủy dùng để bảo vệ HTTPS. Bạn vẫn sẽ thấy thuật ngữ “SSL” ở nhiều nơi, nhưng đến nay mọi phiên bản của nó đều có lỗ hổng bảo mật đã biết và đã bị deprecated, nên bạn chỉ nên dùng TLS. Cụ thể, bạn nên dùng TLS phiên bản 1.3 hoặc 1.2; mọi phiên bản cũ hơn đều có lỗ hổng đã biết và đã bị deprecated (dù đôi khi bạn có thể phải hỗ trợ phiên bản cũ để duy trì tương thích với client cũ).

TLS chịu trách nhiệm đảm bảo confidentiality, integrity và authenticity, đặc biệt trước *man-in-the-middle (MITM) attack*. Trong các đòn này, kẻ xấu có thể tìm cách chặn bắt thông điệp của bạn, đọc, sửa chúng và mạo danh một trong hai bên trao đổi. Để đảm bảo confidentiality, TLS mã hóa mọi thông điệp bằng hybrid encryption, ngăn kẻ xấu đọc được. Để đảm bảo integrity, TLS dùng authenticated encryption, nên mọi thông điệp đều kèm một MAC, ngăn kẻ xấu sửa thông điệp. Hơn nữa, mọi thông điệp đều kèm một *nonce*, là con số tăng dần theo từng thông điệp, ngăn kẻ xấu đảo thứ tự hay phát lại thông điệp (vì khi đó nonce trong thông điệp sẽ không khớp giá trị bạn đang chờ). Để đảm bảo authenticity, TLS dùng asymmetric-key encryption; sẽ nói thêm ngay sau đây.

TLS là giao thức client/server. Ví dụ, client có thể là trình duyệt của bạn và server là một trong các server chạy *google.com*, hoặc cả client lẫn server đều là ứng dụng trong kiến trúc microservices của bạn. Pha đầu của giao thức là *handshake*, trong đó client và server làm những việc sau:

- **Negotiation (thương lượng)**: Client và server thương lượng dùng phiên bản TLS nào (ví dụ 1.2, 1.3) và thuật toán mật mã nào (ví dụ RSA, AES). Thường thì client gửi danh sách phiên bản TLS và thuật toán nó hỗ trợ, và server chọn từ danh sách đó. Khi cấu hình TLS trên server, bạn sẽ cần tìm điểm cân bằng giữa việc chỉ cho phép các phiên bản và thuật toán mới nhất để tối đa hóa bảo mật, và việc cho phép phiên bản, thuật toán cũ hơn để hỗ trợ nhiều loại client hơn.
- **Authentication**: Để chống MITM attack, TLS hỗ trợ authentication. Khi dùng TLS để duyệt web, thông thường chỉ authenticate một chiều, trình duyệt kiểm chứng server (chứ không ngược lại). Khi dùng TLS cho ứng dụng trong kiến trúc microservices, lý tưởng là bạn dùng mutual authentication (mTLS), trong đó mỗi bên authenticate bên kia, như bạn đã thấy ở mục “Example: Istio Service Mesh with Kubernetes Microservices”. Bạn sẽ thấy ngay TLS authentication hoạt động ra sao.
- **Key exchange**: Client và server dùng asymmetric-key encryption để trao đổi an toàn các encryption key sinh ngẫu nhiên. Đến đây, pha thứ hai của giao thức bắt đầu, và mọi thứ được mã hóa bằng symmetric-key encryption với các key sinh ngẫu nhiên đó.

Một trong những phần hóc búa nhất của pha handshake là authentication. Ví dụ, làm sao trình duyệt của bạn chắc được nó đang thực sự nói chuyện với *google.com*? Có lẽ bạn nghĩ có thể dùng asymmetric-key encryption để giải quyết: Google ký một thông điệp bằng private key của họ, và trình duyệt kiểm tra thông điệp đúng là đến từ Google bằng cách kiểm chứng signature với public key của Google. Cách này được, nhưng ngay từ đầu bạn lấy public key của Google bằng cách nào? Có lẽ bạn nghĩ có thể lấy từ website của họ, nhưng điều gì ngăn kẻ xấu thực hiện MITM attack và tráo public key của hắn vào thay cho của Google? Giờ có lẽ bạn nghĩ có thể dùng encryption, nhưng rồi bạn authenticate chính việc mã hóa *đó* bằng cách nào? Như vậy chỉ khởi động lại vòng luẩn quẩn.

TLS thoát khỏi vòng này bằng cách thiết lập một *chain of trust* (chuỗi tin cậy). Chuỗi này bắt đầu bằng việc hardcode dữ liệu về một tập thực thể mà bạn biết là tin được. Các thực thể này gọi là *root certificate authority* (CA). Dữ liệu bạn hardcode gồm các *certificate* của họ, là tổ hợp của một public key, metadata (chẳng hạn domain name của website và thông tin nhận dạng chủ sở hữu) và một digital signature. Khi bạn lướt web, trình duyệt và OS đã có sẵn một bộ certificate của các root CA đáng tin, gồm các tổ chức trên khắp thế giới, như Verisign, DigitCert, Let’s Encrypt, Amazon và Google. Khi bạn chạy app trong kiến trúc microservices, thông thường bạn vận hành một root CA private của riêng mình và hardcode thông tin của nó vào app.

Nếu sở hữu một domain, bạn có thể lấy TLS certificate cho nó từ một CA qua quy trình như Hình 8-4.

![Hình 8-4. Quy trình lấy TLS certificate từ CA](images/08-how-to-secure-communication-and-storage/fig-04.png)

*Hình 8-4. Quy trình lấy TLS certificate từ CA*

Các bước trong quy trình này như sau:

1. Bạn gửi một *certificate-signing request* (CSR) tới CA, nêu domain name, thông tin nhận dạng tổ chức của bạn (ví dụ tên công ty và thông tin liên hệ), public key của bạn và một signature (làm bằng chứng bạn sở hữu private key tương ứng).
2. CA sẽ yêu cầu bạn chứng minh mình sở hữu domain. Các CA hiện đại dùng giao thức *Automatic Certificate Management Environment* (ACME) cho việc này. Ví dụ, CA có thể yêu cầu bạn đặt một file có nội dung cụ thể tại một URL cụ thể trong domain (ví dụ *your-domain.com/file.txt*), hoặc bạn phải thêm một DNS record cụ thể với nội dung cụ thể vào domain (ví dụ TXT record tại *your-domain.com*).
3. Bạn cập nhật domain với bằng chứng được yêu cầu.
4. CA kiểm tra bằng chứng của bạn.
5. Nếu CA chấp nhận, họ gửi lại cho bạn một certificate chứa dữ liệu từ CSR của bạn, cộng với signature của CA. Signature này là cách CA kéo dài chain of trust. Về thực chất nó nói: “Nếu bạn tin tôi là root CA, bạn có thể tin rằng public key trong certificate này là hợp lệ cho domain này.”

Phần lớn TLS certificate có ngày hết hạn, nên bạn phải lặp lại quy trình này định kỳ để gia hạn certificate. Khi đã có TLS certificate, Hình 8-5 cho thấy nó được dùng thế nào.

![Hình 8-5. Quy trình kiểm chứng TLS certificate của một website](images/08-how-to-secure-communication-and-storage/fig-05.png)

*Hình 8-5. Quy trình kiểm chứng TLS certificate của một website*

Các bước trong quy trình này như sau:

1. Bạn mở một website trong trình duyệt tại *https://<DOMAIN>*.
2. Trong TLS handshake, web server gửi TLS certificate của nó, gồm public key của web server và signature của CA. Web server cũng ký thông điệp bằng private key của nó.
3. Trình duyệt kiểm chứng TLS certificate đúng là cho domain *<DOMAIN>* và được ký bởi một trong các root CA bạn tin (dùng public key của CA đó). Trình duyệt cũng kiểm chứng web server thực sự sở hữu public key trong certificate bằng cách kiểm tra signature trên thông điệp. Nếu cả hai phép kiểm đều qua, bạn có thể tin chắc mình đang thực sự nói chuyện với *<DOMAIN>*, chứ không phải ai đó đang MITM, vì kẻ xấu không có cách nào khiến root CA ký certificate cho domain chúng không sở hữu, và chúng không thể sửa dù chỉ một bit trong certificate thật mà không làm mất hiệu lực signature.

Một số root CA không ký trực tiếp certificate của website. Thay vào đó, họ ký certificate cho một hay nhiều cấp *intermediate CA* (kéo dài chain of trust), và một trong các intermediate CA đó sau cùng ký certificate cho website. Khi đó, website trả về toàn bộ *certificate chain*, và chừng nào chuỗi đó sau cùng bắt đầu từ một root CA bạn tin, và mọi signature dọc đường đều hợp lệ, bạn có thể tin cả chuỗi.

> **Điểm cốt lõi 8**
>
> Bạn có thể mã hóa dữ liệu in transit bằng TLS. Bạn lấy TLS certificate từ một certificate authority.

Hệ thống các CA thường được gọi là *public-key infrastructure* (PKI). Bạn thường gặp hai loại PKI chính:

- **Web PKI**: Trình duyệt và phần lớn thư viện hỗ trợ HTTPS biết cách dùng *web PKI* để authenticate URL HTTPS cho internet công cộng. Để lấy TLS certificate cho web, bạn có vài lựa chọn ([danh sách đầy đủ](https://oreil.ly/u5DLJ)). Một là dùng CA miễn phí như Let’s Encrypt hay ZeroSSL, xuất hiện những năm gần đây trong nỗ lực làm web an toàn hơn. Hai là dùng service do cloud provider quản lý, như AWS Certificate Manager (ACM) hay Google-managed SSL certificate. Chúng có ưu điểm miễn phí, tự gia hạn và an toàn (bạn thậm chí không bao giờ chạm được private key nên không thể làm lộ nó), nhưng cũng có nhược điểm là chỉ dùng được với các managed service của cloud provider đó (ví dụ load balancer của họ). Lựa chọn cuối là mua TLS certificate từ một CA và nhà đăng ký domain truyền thống, như DigiCert hay GoDaddy. Trước đây đó là lựa chọn duy nhất, nhưng ngày nay chúng chủ yếu hữu ích cho các use case mà CA miễn phí không hỗ trợ (ví dụ nếu bạn cần một loại wildcard certificate cụ thể, hay có yêu cầu riêng về gia hạn và xác minh).
- **Private PKI**: Với app trong kiến trúc microservices, thông thường bạn vận hành private PKI của riêng mình. Một lợi ích của service mesh là nó lo PKI cho bạn, như bạn đã thấy ở Chương 7. Nếu không dùng service mesh, vẫn có các lựa chọn khác ([danh sách đầy đủ](https://oreil.ly/KMod9)). Một là dựng private PKI bằng các công cụ self-host như HashiCorp Vault/OpenBao, step-ca hay CFSSL. Hai là dùng managed private PKI của cloud provider, như AWS Private CA hay Google CA Service. Ba là dùng managed private PKI của một nhà cung cấp độc lập với cloud, như Keyfactor hay Entrust.

Giờ bạn đã hiểu TLS hoạt động thế nào, hãy thử một ví dụ.

### Ví dụ: HTTPS với Let’s Encrypt và AWS Secrets Manager

Trong mục này, bạn sẽ thực hành hai khái niệm đã gặp trong chương: provision TLS certificate và lưu secret hạ tầng. Bạn cũng sẽ thấy cách dùng TLS certificate với web server để phục vụ website qua HTTPS. Sau đây là các bước bạn sẽ làm:

1. Lấy TLS certificate từ Let’s Encrypt.
2. Lưu TLS certificate trong AWS Secrets Manager.
3. Deploy các EC2 instance dùng TLS certificate đó.

Hãy đi qua từng bước.

#### Lấy TLS certificate từ Let’s Encrypt

Let’s Encrypt là một trong những tổ chức đầu tiên cung cấp TLS certificate miễn phí và ngày nay là một trong những CA lớn nhất thế giới, được hơn 300 triệu website sử dụng. Bạn có thể lấy TLS certificate từ Let’s Encrypt bằng [Certbot](https://certbot.eff.org/). Cách dùng chuẩn của công cụ này là kết nối tới một web server đang chạy (ví dụ bằng SSH), chạy Certbot trực tiếp trên server đó, và Certbot sẽ tự yêu cầu TLS certificate, xác minh quyền sở hữu domain và cài TLS certificate cho bạn. Cách này rất hợp cho website quản lý thủ công với một server hướng người dùng duy nhất, nhưng không hợp lắm cho deployment tự động với nhiều server có thể bị thay bất cứ lúc nào. Vì vậy, trong ví dụ này, bạn sẽ dùng Certbot ở chế độ manual để lấy certificate về máy tính của mình, rồi sau đó lưu nó trong AWS Secrets Manager.

[Cài Certbot trên máy tính của bạn](https://oreil.ly/qFilx) (phiên bản tối thiểu 2.11). Chẳng hạn, cách dễ để cài Certbot trên macOS là chạy `brew install certbot`. Tiếp theo, tạo một thư mục tạm để chứa TLS certificate:

```bash
$ mkdir -p /tmp/certs
$ cd /tmp/certs
```

Ban đầu certificate sẽ nằm trên ổ cứng của bạn (một secret plaintext trên đĩa!), nhưng sau khi lưu nó vào AWS Secrets Manager, bạn sẽ xóa bản cục bộ (và nếu quên, trên nhiều hệ thống */tmp* tự được xóa khi reboot).

Ở Chương 7, bạn đã đăng ký một domain name bằng Route 53. Yêu cầu TLS certificate cho chính domain name đó như sau:

```bash
$ certbot certonly --manual \  ❶
    --config-dir . \  ❷
    --work-dir . \
    --logs-dir . \
    --domain www.<YOUR-DOMAIN> \  ❸
    --cert-name example \  ❹
    --preferred-challenges=dns  ❺
```

Lệnh này làm những việc sau:

❶ Chạy Certbot ở chế độ manual, trong đó nó chỉ yêu cầu certificate và lưu cục bộ, không cố cài lên web server cho bạn.

❷ Cấu hình Certbot dùng thư mục hiện tại, tức thư mục tạm bạn vừa tạo, để lưu certificate và các file khác nó sinh ra.

❸ Điền domain name của bạn vào đây.

❹ Cấu hình Certbot dùng `example` làm tên thư mục con chứa certificate (việc này không ảnh hưởng gì tới nội dung certificate).

❺ Cấu hình Certbot dùng DNS làm cách xác minh bạn sở hữu domain ở ❸. Bạn sẽ phải chứng minh mình sở hữu domain này, như giải thích sau đây.

Khi bạn chạy lệnh trên, Certbot sẽ hỏi vài thông tin, gồm địa chỉ email và việc bạn có chấp nhận điều khoản dịch vụ hay không. Sau đó, Certbot hiển thị hướng dẫn cách chứng minh bạn sở hữu domain name đã chỉ định, và tạm dừng để bạn có thời gian làm:

```text
Please deploy a DNS TXT record under the name: _acme-challenge.www.<YOUR-DOMAIN>
with the following value: <SOME-VALUE>
```

Để chứng minh mình sở hữu domain name, bạn cần tạo một DNS TXT record với giá trị sinh ngẫu nhiên `<SOME-VALUE>`. Vào [trang Route 53 hosted zones](https://oreil.ly/Gsnsu), click hosted zone của domain và bấm nút “Create record”. Ở trang tiếp theo, điền `_acme-challenge.www` làm tên record, chọn loại TXT, nhập giá trị sinh ngẫu nhiên `<SOME-VALUE>` làm value, rồi bấm “Create records”, như Hình 8-6.

![Hình 8-6. Tạo DNS TXT record để chứng minh bạn sở hữu domain name](images/08-how-to-secure-communication-and-storage/fig-06.png)

*Hình 8-6. Tạo DNS TXT record để chứng minh bạn sở hữu domain name*

Sau khi tạo record, chờ một hai phút cho thay đổi lan truyền, rồi quay lại terminal và nhấn Enter để báo cho Certbot biết DNS record đã sẵn sàng. Let’s Encrypt sẽ kiểm chứng DNS record của bạn, và nếu mọi thứ ổn, nó cấp TLS certificate, hiển thị thông báo tương tự như sau:

```text
Successfully received certificate.
Certificate is saved at: /tmp/certs/live/example/fullchain.pem
Key is saved at:         /tmp/certs/live/example/privkey.pem
```

Chúc mừng, bạn vừa nhận được một TLS certificate do CA ký! Bản thân certificate nằm ở *live/example/fullchain.pem*, còn private key ở *live/example/privkey.pem*. Cứ thoải mái xem nội dung hai file này. Một cách là dùng OpenSSL:

```bash
$ openssl x509 -noout -text -in /tmp/certs/live/example/fullchain.pem
Certificate:
    Data:
        Issuer: C=US, O=Let's Encrypt, CN=E6
        Validity
            Not After : Nov 18 14:24:35 2024 GMT
        Subject: CN=www.fundamentals-of-devops-example.com
    Signature Value:
        30:65:02:31:00:a3:25:e2:18:8e:06:80:5f:9c:05:df:f0:4e:
(... truncated ...)
```

Lệnh sẽ in ra một loạt thông tin về certificate, như bên cấp (Let’s Encrypt), domain name mà nó dành cho (dưới `Subject`), ngày hết hạn (dưới `Validity`) và signature. Khi xem xong, cứ xóa TXT record khỏi Route 53 hosted zone, vì record đó chỉ cần trong quá trình xác minh. Lưu ý rằng private key của TLS certificate là secret hạ tầng, nên bạn cần lưu nó ở dạng mã hóa, lý tưởng là trong secret store, như bàn sau đây.

#### Lưu TLS certificate trong AWS Secrets Manager

AWS Secrets Manager là một secret store đa dụng cho phép lưu secret ở dạng mã hóa; truy cập secret qua API, CLI hay web UI; và kiểm soát truy cập secret qua IAM. Bên dưới, secret được mã hóa bằng AES và envelope encryption, với root key lưu trong AWS KMS.

> **Coi chừng rắn: AWS Secrets Manager không nằm trong AWS free tier!**
>
> Trong khi phần lớn ví dụ trong sách này nằm trong AWS free tier, Amazon Secrets Manager thì không. Nó có [dùng thử miễn phí 30 ngày](https://oreil.ly/71bje), nên bạn có thể thử các ví dụ này mà không tốn phí, nhưng mỗi secret bạn lưu sau khi hết dùng thử sẽ tốn 0,40 USD mỗi tháng (tính theo tỉ lệ thời gian).

Cách thường dùng để lưu secret trong AWS Secrets Manager là định dạng chúng thành JSON. Ta định dạng TLS certificate thành JSON như Ví dụ 8-1.

**Ví dụ 8-1. Định dạng JSON cho TLS certificate**

```json
{"cert": "<CERTIFICATE>", "key": "<PRIVATE-KEY>"}
```

Một cách tạo định dạng JSON này là cài và dùng [jq](https://jqlang.github.io/jq), công cụ cũng tự lo chuyển đổi các ký tự đặc biệt cho bạn (ví dụ đổi xuống dòng thành `\n`):

```bash
$ CERTS_JSON=$(jq -n -c -r \
  --arg cert "$(cat live/example/fullchain.pem)" \
  --arg key "$(cat live/example/privkey.pem)" \
  '{cert:$cert,key:$key}')
```

Lệnh này tạo biến tên `CERTS_JSON` chứa certificate và private key ở định dạng JSON. Dùng AWS CLI để lưu JSON này vào AWS Secrets Manager:

```bash
$ aws secretsmanager create-secret \
  --region us-east-2 \
  --name certificate \
  --secret-string "$CERTS_JSON"
```

Lệnh này tạo một secret có ID `certificate` trong AWS Secrets Manager. Nếu bạn vào [AWS Secrets Manager console](https://oreil.ly/bAETN), bạn sẽ thấy secret tên `certificate` trong danh sách. Click vào nó, ở trang tiếp theo click “Retrieve secret value” và kiểm tra giá trị `cert` và `key` hiển thị đúng, như Hình 8-7.

![Hình 8-7. Kiểm tra TLS certificate đã được lưu đúng trong AWS Secrets Manager](images/08-how-to-secure-communication-and-storage/fig-07.png)

*Hình 8-7. Kiểm tra TLS certificate đã được lưu đúng trong AWS Secrets Manager*

Nếu mọi thứ ổn, hãy xóa TLS certificate khỏi ổ cứng:

```bash
$ certbot delete \
  --config-dir . \
  --work-dir . \
  --logs-dir .
```

Giờ hãy sang việc deploy các server dùng TLS certificate này.

#### Deploy các EC2 instance dùng TLS certificate

> **Code ví dụ**
>
> Xin nhắc lại, bạn có thể tìm mọi code ví dụ trong [repo GitHub](https://github.com/brikis98/devops-book) của sách.

Ở Chương 7, bạn đã deploy vài EC2 instance trả về `Hello, World!` cho HTTP request trên port 8080, và cấu hình domain name cho các instance đó trong Route 53. Hãy mở rộng ví dụ đó để lắng nghe HTTPS request trên port 443 (port mặc định của HTTPS), dùng TLS certificate trong AWS Secrets Manager. Vào thư mục bạn đã dùng cho các ví dụ của sách và tạo một thư mục con mới cho chương này:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch8/tofu/live
```

Tiếp theo, copy code từ Chương 7 sang một thư mục mới tên *ec2-dns-tls*:

```bash
$ cp -r ch7/tofu/live/ec2-dns ch8/tofu/live/ec2-dns-tls
```

Trong *ec2-dns-tls/main.tf*, thực hiện các thay đổi như Ví dụ 8-2.

**Ví dụ 8-2. Tên AMI mới và port 443 (**[***ch8/tofu/live/ec2-dns-tls/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch8/tofu/live/ec2-dns-tls/main.tf)**)**

```hcl
module "instances" {
  source  = "brikis98/devops/book//modules/ec2-instances"
  version = "1.0.0"

  name          = "ec2-dns-example"
  num_instances = 3
  instance_type = "t2.micro"
  ami_name      = "sample-app-tls-packer-*"  ❶
  http_port     = 443  ❷
  user_data     = file("${path.module}/user-data.sh")
}
```

Code này có hai thay đổi:

❶ Dùng tên `sample-app-tls-packer` cho AMI. Bạn sẽ sớm thấy vì sao cần cập nhật Packer template để dùng tên mới này.

❷ Đổi port từ 8080 sang 443.

Cũng trong *main.tf*, thêm code như Ví dụ 8-3 để cho phép các EC2 instance đọc dữ liệu TLS certificate từ AWS Secrets Manager.

**Ví dụ 8-3. Quyền AWS Secrets Manager (**[***ch8/tofu/live/ec2-dns-tls/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch8/tofu/live/ec2-dns-tls/main.tf)**)**

```hcl
resource "aws_iam_role_policy" "tls_cert_access" {   # ❶
  role   = module.instances.iam_role_name
  policy = data.aws_iam_policy_document.tls_cert_access.json
}

data "aws_secretsmanager_secret" "certificate" {     # ❷
  name = "certificate"
}

data "aws_iam_policy_document" "tls_cert_access" {   # ❸
  statement {
    effect    = "Allow"
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [data.aws_secretsmanager_secret.certificate.arn]
  }
}
```

Code này làm những việc sau:

❶ Gắn một IAM policy mới vào IAM role của các EC2 instance. Bản thân policy được định nghĩa ở ❸.

❷ Tra cứu secret tên `certificate` trong AWS Secrets Manager.

❸ Định nghĩa một IAM policy cho phép các EC2 instance đọc certificate ở ❷ từ AWS Secrets Manager.

Giờ là lúc cập nhật chính app để dùng TLS certificate. Copy Packer template bạn đã tạo ở Chương 3:

```bash
$ cp -r ch3/packer ch8/packer
```

Để lấy TLS certificate từ AWS Secrets Manager, app cần dùng AWS SDK for Node.js. Để cài SDK, trước hết thêm một file *package.json* tối giản vào *packer/sample-app*, như Ví dụ 8-4.

**Ví dụ 8-4.** ***package.json*** **tối giản (**[***ch8/packer/sample-app/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch8/packer/sample-app/package.json)**)**

```json
{
  "name": "sample-app-packer",
  "version": "0.0.1",
  "description": "Sample app for 'Fundamentals of DevOps and Software Delivery'",
  "author": "Yevgeniy Brikman"
}
```

Tiếp theo, chạy `npm install` để thêm thư viện AWS Secrets Manager từ AWS SDK:

```bash
$ cd ch8/packer/sample-app
$ npm install --save @aws-sdk/client-secrets-manager
```

Cập nhật code app mẫu trong *app.js* để dùng thư viện này như Ví dụ 8-5.

**Ví dụ 8-5. Cập nhật app mẫu để dùng TLS (**[***ch8/packer/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch8/packer/sample-app/app.js)**)**

```javascript
const https = require('https');                                        // ❶

const secretsMgr = require('@aws-sdk/client-secrets-manager');
const client = new secretsMgr.SecretsManagerClient({region: 'us-east-2'});

(async () => {                                                         // ❷
  // ❸
  const response = await client.send(new secretsMgr.GetSecretValueCommand({
    SecretId: 'certificate'
  }));

  const options = JSON.parse(response.SecretString);                   // ❹

  const server = https.createServer(options, (req, res) => {           // ❺
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Hello, World!\n');                                        // ❻
  });

  const port = process.env.PORT || 443;                                // ❼
  server.listen(port,() => {
    console.log(`Listening on port ${port}`);
  });
})();
```

Sau đây là các thay đổi cần thực hiện cho app mẫu:

❶ Thay vì dùng thư viện Node.js `http`, dùng thư viện `https`.

❷ Để lấy TLS certificate từ AWS Secrets Manager, bạn phải gọi API, trong Node.js nghĩa là bạn sẽ dùng asynchronous I/O. Tôi thích dùng `await` để xử lý loại I/O này, nhưng `await` chỉ dùng được bên trong hàm đánh dấu `async`, nên hãy bọc phần code còn lại trong một hàm `async` tự chạy ngay.

❸ Dùng thư viện AWS Secrets Manager để lấy TLS certificate.

❹ Parse dữ liệu từ ❸ thành JSON.

❺ Dùng thư viện `https` để chạy một HTTPS server, và truyền cho nó JSON từ ❹ làm cấu hình. Thư viện `https` của Node.js tìm TLS certificate dưới các trường `cert` và `key` trong cấu hình; không phải ngẫu nhiên mà đây đúng là tên trường bạn đã dùng khi lưu TLS certificate trong AWS Secrets Manager.

❻ Nếu ở Chương 3 bạn đã sửa app để trả về “Fundamentals of DevOps!”, hãy đổi response lại thành “Hello, World!”

❼ Lắng nghe trên port 443 thay vì 8080. Bạn sẽ thấy ngay sau đây cách cho phép app làm việc này.

Cập nhật *install-node.sh* như Ví dụ 8-6.

**Ví dụ 8-6. Cập nhật phần cài đặt (**[***ch8/packer/install-node.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch8/packer/install-node.sh)**)**

```bash
sudo setcap 'cap_net_bind_service=+ep' "$(readlink -f "$(which node)")"  # ❶

sudo adduser app-user
sudo mv /tmp/sample-app /home/app-user
sudo npm ci --only=production --prefix /home/app-user/sample-app  # ❷
sudo chown -R app-user /home/app-user/sample-app
sudo npm install pm2@latest -g
eval "$(sudo -u app-user pm2 startup -u app-user | tail -n1)"
```

Bạn cần thực hiện hai thay đổi cho script:

❶ Trước đây, app chỉ lắng nghe được trên port 443, hay bất kỳ port nào nhỏ hơn 1024, khi có quyền root. Ngày nay, bạn có thể dùng hệ thống capability của Linux để cấp cho app các quyền chi tiết, chẳng hạn bind vào port số thấp. Code trên dùng tiện ích `setcap` để cấp cho binary `node` quyền bind vào port số thấp. Thông thường, bạn chỉ dùng chức năng này cho các load balancer đã khóa chặt (ví dụ nginx), nhưng để học và thử nghiệm thì cấp thẳng các quyền này cho app cũng được.

❷ Vì sample-app giờ có dependency, bạn cần chạy `npm ci` để cài chúng.

Cuối cùng, cập nhật Packer template trong *sample-app.pkr.hcl* như Ví dụ 8-7.

**Ví dụ 8-7. Cập nhật tên AMI (**[***ch8/packer/sample-app.pkr.hcl***](https://github.com/brikis98/devops-book/blob/1.0.0/ch8/packer/sample-app.pkr.hcl)**)**

```hcl
source "amazon-ebs" "amazon-linux" {
  ami_name        = "sample-app-tls-packer-${uuidv4()}"  ❶
  ami_description = "Amazon Linux AMI with a TLS Node.js sample app."
  instance_type   = "t2.micro"
  region          = "us-east-2"
  source_ami      = data.amazon-ami.amazon-linux.id
  ssh_username    = "ec2-user"
}
```

Bạn chỉ có một thay đổi cần làm:

❶ App mẫu giờ chỉ chạy với TLS, trong khi mọi ví dụ ở các chương trước không được cấu hình cho TLS, nên code trên cập nhật Packer template với tên mới, đảm bảo các ví dụ không dùng TLS không vô tình lấy nhầm AMI TLS, và ngược lại.

Build một AMI mới bằng cách authenticate với AWS và chạy Packer:

```bash
$ cd ../
$ packer init sample-app.pkr.hcl
$ packer build sample-app.pkr.hcl
```

Khi AMI mới build xong, deploy như thường lệ:

```bash
$ cd ../tofu/live/ec2-dns-tls
$ tofu init
$ tofu apply
```

Khi `apply` hoàn tất, chờ một hai phút cho server khởi động, rồi test *https://www.<DOMAIN_NAME>*:

```bash
$ curl https://www.<DOMAIN_NAME>
Hello, World!
```

Nếu bạn thấy dòng chữ `Hello, World!` quen thuộc, chúc mừng, giờ bạn đang mã hóa dữ liệu in transit bằng TLS, và mã hóa dữ liệu at rest bằng AWS Secrets Manager!

> **Bắt tay vào làm**
>
> Sau đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Certificate của Let’s Encrypt hết hạn sau 90 ngày, nên hãy cấu hình Certbot chạy theo lịch để tự gia hạn certificate (có thể [scheduled Lambda function](https://oreil.ly/jPrHf) và [plugin certbot-dns-route53](https://oreil.ly/xqQ4K) sẽ giúp ích).
> - Thay vì các EC2 instance riêng lẻ, thử deploy một ASG với ALB, và dùng AWS ACM để provision một TLS certificate miễn phí, tự gia hạn cho ALB.

Khi thử nghiệm xong, commit thay đổi vào Git, và undeploy ví dụ này bằng cách chạy `tofu destroy`. Bạn cũng có thể muốn đánh dấu xóa secret `certificate` trong AWS Secrets Manager (để không bị tính phí sau thời gian dùng thử).

Giờ bạn đã biết cách truyền dữ liệu an toàn qua TLS, chủ đề cuối cần bàn là cách bắt buộc mã hóa ở mọi nơi.

### End-to-End Encryption

Các web server bạn deploy ở mục trước đại diện cho những server bạn phơi trực tiếp ra internet công cộng (trong DMZ), chẳng hạn load balancer. Thực tế, cách mà nhiều công ty dùng suốt nhiều năm là chỉ mã hóa các kết nối từ thế giới bên ngoài tới load balancer, đôi khi gọi là *terminate* kết nối TLS. Mọi kết nối khác bên trong data center, chẳng hạn kết nối giữa các microservice, để không mã hóa, như Hình 8-8.

![Hình 8-8. Terminate TLS tại load balancer](images/08-how-to-secure-communication-and-storage/fig-08.png)

*Hình 8-8. Terminate TLS tại load balancer*

Bạn có thể nhận ra đây là cách tiếp cận networking kiểu lâu đài và hào nước ở Chương 7, và nó có đúng mọi nhược điểm bảo mật đó. Khi các công ty chuyển dần sang kiến trúc zero trust, thay vào đó họ yêu cầu mọi kết nối network đều phải được mã hóa, như Hình 8-9.

![Hình 8-9. Yêu cầu mọi kết nối network phải được mã hóa](images/08-how-to-secure-communication-and-storage/fig-09.png)

*Hình 8-9. Yêu cầu mọi kết nối network phải được mã hóa*

Đến đây, bạn đang bắt buộc encryption in transit ở mọi nơi. Bước hợp lý tiếp theo là bắt buộc cả encryption at rest ở mọi nơi, như Hình 8-10.

![Hình 8-10. Mã hóa mọi dữ liệu in transit và at rest](images/08-how-to-secure-communication-and-storage/fig-10.png)

*Hình 8-10. Mã hóa mọi dữ liệu in transit và at rest*

Mã hóa mọi dữ liệu at rest và in transit từng được gọi là *end-to-end (E2E) encryption*. Giả sử bạn bảo vệ tốt các encryption key nền tảng, điều này đảm bảo mọi dữ liệu khách hàng luôn được bảo vệ, và kẻ xấu không có cách nào truy cập. Nhưng hóa ra còn một kẻ xấu nữa cần xét đến: chính bạn. Tức là công ty bạn và mọi nhân viên của nó. Định nghĩa hiện đại của E2E encryption áp dụng trong một số trường hợp là ngay cả công ty cung cấp phần mềm cũng không được phép truy cập dữ liệu khách hàng. Ví dụ, định nghĩa này quan trọng với ứng dụng nhắn tin, vì thường bạn không muốn công ty cung cấp phần mềm nhắn tin đọc được bất kỳ tin nhắn nào; nó cũng quan trọng với password manager, như bạn đã đọc ở trước trong chương, vì bạn không muốn công ty cung cấp password manager đọc được password nào của bạn.

Với định nghĩa E2E encryption này, những người *duy nhất* được truy cập dữ liệu là các khách hàng sở hữu nó. Nghĩa là dữ liệu cần được mã hóa phía client, trước khi rời thiết bị người dùng, như Hình 8-11.

![Hình 8-11. E2E encryption](images/08-how-to-secure-communication-and-storage/fig-11.png)

*Hình 8-11. E2E encryption*

> **Điểm cốt lõi 9**
>
> Dùng E2E encryption để bảo vệ dữ liệu sao cho không ai ngoài người nhận mong muốn xem được — kể cả nhà cung cấp phần mềm.

Xét về quyền riêng tư và bảo mật, E2E encryption rất tuyệt. Tuy nhiên, trước khi bạn tin theo lời quảng bá và đăng ký ứng dụng nhắn tin E2E encryption mới nhất, hay thử tự xây phần mềm mã hóa E2E, bạn nên đặt vài câu hỏi:

- Dùng encryption key nào cho E2E encryption?
- Dữ liệu nào cần mã hóa E2E, dữ liệu nào không?
- Làm sao thiết lập lòng tin với phần mềm mã hóa E2E?

Hãy xem lần lượt từng câu.

#### Dùng encryption key nào cho E2E encryption?

Đây có lẽ là câu dễ trả lời nhất trong ba câu: phần lớn phần mềm mã hóa E2E dùng envelope encryption. Root key thường được dẫn xuất từ phương thức authentication bạn dùng để truy cập phần mềm (ví dụ password bạn dùng để đăng nhập app). Root key này được dùng để giải mã một hay nhiều data key, vốn được lưu ở dạng mã hóa, hoặc trên thiết bị người dùng hoặc trên server của nhà cung cấp phần mềm. Khi data key đã được giải mã, phần mềm thường giữ nó trong bộ nhớ và dùng để mã hóa, giải mã dữ liệu phía client.

Với một số loại phần mềm, data key là encryption key dùng với symmetric-key encryption; ví dụ, một password manager mã hóa E2E có thể dùng AES để mã hóa và giải mã password của bạn. Với loại phần mềm khác, data key có thể là private key của asymmetric-key encryption; ví dụ, một ứng dụng nhắn tin mã hóa E2E có thể cấp cho mỗi người dùng một private key lưu trên thiết bị, dùng để giải mã tin nhắn, và một public key có thể chia sẻ với người dùng khác để mã hóa tin nhắn.

#### Dữ liệu nào cần mã hóa E2E, dữ liệu nào không?

Câu này hóc hơn một chút, vì không phải dữ liệu nào cũng mã hóa được phía client. Một tập dữ liệu tối thiểu luôn phải hiển thị với nhà cung cấp phần mềm, nếu không phần mềm hoàn toàn không hoạt động được. Ví dụ, trong một ứng dụng nhắn tin mã hóa E2E, tối thiểu nhà cung cấp phải thấy được người nhận của mọi tin nhắn để chuyển tin đến họ.

Ngoài tập dữ liệu tối thiểu này, mỗi nhà cung cấp phần mềm phải đi trên một ranh giới mong manh. Một mặt, càng mã hóa nhiều dữ liệu phía client thì càng bảo vệ quyền riêng tư người dùng. Mặt khác, mã hóa nhiều hơn phía client phải trả giá bằng việc hạn chế chức năng cung cấp được phía server. Những hạn chế này tốt hay xấu là câu hỏi về giá trị của bạn. Ví dụ, mã hóa phía client càng nhiều thì càng khó tìm kiếm phía server và nhắm quảng cáo. Việc một doanh nghiệp tìm kiếm sống bằng quảng cáo như Google không thể tồn tại trong một thế giới mã hóa E2E là tốt hay xấu?

#### Làm sao thiết lập lòng tin với phần mềm mã hóa E2E?

Đây là câu hóc búa nhất. Làm sao bạn biết có thể tin một phần mềm tự xưng là mã hóa E2E? Hãy xét mọi cách lòng tin này có thể bị phá vỡ:

- **Nhà cung cấp phần mềm có thể đang nói dối**: Một số công ty tuyên bố phần mềm của họ có E2E encryption về sau bị phát hiện là nói dối hoặc phóng đại. Ví dụ, [theo FTC](https://oreil.ly/3f2LO), Zoom tuyên bố cung cấp E2E encryption cho giao tiếp của người dùng, trong khi thực tế “Zoom giữ các khóa mật mã có thể cho phép Zoom truy cập nội dung các cuộc họp của khách hàng.”
- **Nhà cung cấp phần mềm có thể cài backdoor**: Đôi khi nhà cung cấp thật lòng cố cung cấp E2E encryption, nhưng một cơ quan chính phủ buộc họ cài *backdoor* (phương thức ẩn để truy cập dữ liệu). Ví dụ, tài liệu Edward Snowden tiết lộ cho [*The Guardian*](https://oreil.ly/3aBzE) cho thấy Microsoft đã cung cấp cho NSA backdoor vào Skype và Outlook, dù tuyên bố các hệ thống đó dùng E2E encryption.
- **Phần mềm có thể có bug**: Ngay cả khi nhà cung cấp không cố ý nói dối hay cài backdoor, phần mềm vẫn có thể lỗi và vô tình tạo ra cách vượt qua E2E encryption.
- **Phần mềm (hoặc phần cứng!) có thể bị xâm phạm**: Ngay cả khi phần mềm không có bug, làm sao bạn biết nó chưa bị kẻ tấn công xâm phạm? Ví dụ, nếu bạn tải phần mềm từ website, làm sao biết hacker không chặn lượt tải và tráo vào một phiên bản đã bị cài cắm? Nếu câu trả lời là website dùng TLS, thì làm sao biết tin được TLS certificate? Nếu câu trả lời là dựa vào signature của các root CA, thì làm sao biết tin được danh sách root CA hardcode trong OS hay trình duyệt? Lỡ chúng đã bị xâm phạm thì sao? Hay lỡ phần mềm khác trên máy bạn đã bị xâm phạm? Hay thậm chí phần cứng?

Vấn đề cuối này không có lời giải hoàn hảo. Thực ra, nó thậm chí không chỉ riêng của phần mềm mã hóa E2E, hay của phần mềm nói chung. Về căn bản, đây là câu hỏi làm sao thiết lập lòng tin, điều mà con người đã vật lộn suốt cả quá trình tồn tại của mình. Công nghệ có thể giúp, nhưng không phải lời giải trọn vẹn. Đến một lúc nào đó, bạn phải tự phán đoán để tin một thứ gì đó, hay ai đó, rồi xây tiếp từ đấy.

## Kết luận

Giờ bạn đã thấy cách bảo mật lưu trữ và giao tiếp, theo chín điểm cốt lõi của chương này:

- Đừng tự chế cryptography. Luôn dùng các thuật toán và hiện thực đã trưởng thành, được tôi luyện qua thực chiến và được kiểm chứng.
- Không lưu secret dưới dạng plaintext.
- Tránh lưu secret bất cứ khi nào có thể bằng cách dùng SSO, service bên thứ ba, hoặc đơn giản là không lưu dữ liệu.
- Bảo vệ secret cá nhân, như password và số thẻ tín dụng, bằng cách lưu chúng trong password manager.
- Bảo vệ secret hạ tầng, như password database và TLS certificate, bằng KMS và/hoặc secret store đa dụng.
- Không bao giờ lưu password người dùng (dù mã hóa hay không). Thay vào đó, dùng password hash function để tính hash của mỗi password cùng salt và pepper rồi lưu các hash value đó.
- Bạn có thể mã hóa dữ liệu at rest bằng full-disk encryption, data store encryption và application-level encryption.
- Bạn có thể mã hóa dữ liệu in transit bằng TLS. Bạn lấy TLS certificate từ một certificate authority.
- Dùng E2E encryption để bảo vệ dữ liệu sao cho không ai ngoài người nhận mong muốn xem được — kể cả nhà cung cấp phần mềm.

Khi đọc chương này, bạn đã gặp nhiều kỹ thuật và công cụ mật mã. Bảng 8-1 tóm tắt toàn bộ thông tin này thành một “cheat sheet” sắp theo use case. Lần tới khi cần tìm cách đúng để bảo mật lưu trữ hay giao tiếp, hãy lướt qua bảng này.

**Bảng 8-1. Cheat sheet xử lý các use case mật mã phổ biến**

| **Use case** | **Giải pháp** | **Công cụ ví dụ** |
|---|---|---|
| Lưu secret cá nhân | Dùng password manager | 1Password, Bitwarden |
| Lưu secret hạ tầng | Dùng secret store hoặc KMS | OpenBao, AWS Secrets Manager |
| Lưu password khách hàng | Lưu hash của (password + salt + pepper) | Argon2id, scrypt, bcrypt |
| Mã hóa dữ liệu at rest | Dùng authenticated encryption | AES-GCM, ChaCha20-Poly1305 |
| Mã hóa dữ liệu in transit trên internet | Dùng TLS với certificate từ CA công cộng | Let’s Encrypt, ACM |
| Mã hóa dữ liệu in transit trong private network | Dùng TLS với certificate từ CA private | Istio, step-ca |
| Kiểm chứng tính toàn vẹn dữ liệu | Dùng cryptographic hash function | SHA-2, SHA-3 |
| Kiểm chứng tính toàn vẹn và xác thực dữ liệu | Dùng MAC | HMAC, KMAC |

Phần lớn chương này tập trung vào lưu trữ dữ liệu an toàn. Giờ hãy sang Chương 9, nơi bạn sẽ tìm hiểu thêm về lưu trữ dữ liệu, gồm cách dùng SQL, NoSQL, queue, warehouse và file store.

**Chú thích**

[1] Đừng nhầm cryptography với *crypto*, từ ngày nay dùng để chỉ *cryptocurrency*, một loại tiền kỹ thuật số.

[2] Tính đến 2024, máy tính phân tán nhanh nhất thế giới là hệ thống Frontier tại Oak Ridge National Laboratory, đạt [1.2 exaFLOPS](https://oreil.ly/qSw1w), tức khoảng 1.2 × 10¹⁸ phép toán dấu phẩy động mỗi giây. Đó là một thành tựu đáng nể, nhưng ngay cả khi bạn rộng rãi giả định mỗi phép toán dấu phẩy động thử được một key, hệ thống này sẽ phải chạy khoảng 9 nghìn tỷ năm để thực hiện 2¹²⁸ phép toán dấu phẩy động, lâu gấp 650 lần tuổi của vũ trụ (13,8 tỷ năm).

[3] OpenBao là bản fork mã nguồn mở của Vault, được tạo ra sau khi Vault rời bỏ giấy phép mã nguồn mở.
