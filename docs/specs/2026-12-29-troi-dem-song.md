# SPEC: Trời đêm sống ở trang chủ

- Ngày: 29/12/2026. Nâng cảnh nền trang chủ theo bản yêu cầu bạn gửi.
- Không thêm thư viện nào. Dựng trên cảnh đang có, không vẽ lại. Chỗ ghi **(mình chọn)** thì bạn đổi được.

## 0. Giữ nguyên

Bố cục chữ, vị trí chữ, hình núi, cây lớn, cậu bé và khăn đỏ, cỏ, bảng màu xanh đêm, menu, nút. Không thêm hình lạ. Mọi hiệu ứng đang có (bay lên khi cuộn, gió, đom đóm, ánh sáng theo chuột) chạy y như cũ.

## 1. Chiều sâu và parallax theo chuột

Cảnh đã tách sẵn các lớp: trời sao, núi xa, đồi xa, đồi giữa, cỏ gần, cây và cậu bé. Lớp xa đã nhạt hơn lớp gần nhờ màu pha sương, nên chiều sâu đã có.

- **BR-56.** Thêm chuyển động nhẹ theo con trỏ. Mỗi lớp dịch một quãng khác nhau tùy độ xa: núi xa gần như đứng yên, đồi giữa nhích nhẹ, cỏ gần rõ hơn, cây và cậu bé cực kỳ nhẹ. Quãng dịch lớn nhất khoảng 16px ở lớp gần nhất.
- Phải êm và tinh tế, không nghiêng như thẻ 3D. Lớp gần chỉ trượt ngang, không trượt dọc, để không hở mép dưới.
- **BR-57.** Parallax theo chuột chạy trên thuộc tính CSS `translate`, tách khỏi parallax cuộn (đang chạy trên `transform`), nên hai thứ không đè nhau.
- **BR-58.** Chỉ chạy trên máy có chuột thật và màn rộng (`hover: hover`, `pointer: fine`, từ 60rem). Điện thoại, màn cảm ứng và máy bật "giảm chuyển động" thì không có, giữ nguyên như cũ.

## 2. Bầu trời sống

Bầu trời sao đã có sẵn (canvas `Starfield`): sao bay theo chiều sâu và đã lấp lánh lệch nhịp. Giữ nguyên phần đó.

- **BR-59.** Thêm **sao băng**: thi thoảng một vệt sáng ngắn kéo chéo qua trời, có đuôi sáng mờ dần. Thưa và khó đoán, mỗi lần cách nhau ít nhất 6 giây, nhiều nhất một vệt mỗi lúc. Không liên tục, không lặp đều.
- Sao băng chỉ hiện ở trang chủ (lúc `isImmersive`), và chỉ khi máy cho phép chuyển động. Rời trang chủ thì các vệt biến mất.

## 3. Sương trôi giữa núi

- **BR-60.** Thêm vài dải sương mỏng ở vùng chân núi, trôi ngang thật chậm, mỗi dải một tốc độ, bề rộng, độ mờ và chiều khác nhau, vài dải mờ dần rồi hiện lại. Màu xanh lạnh trong bảng màu sẵn có, không phải mây trắng hay khói.
- Dựng bằng gradient mềm, không dùng bộ lọc làm mờ (tốn máy). Gom quanh thung lũng và phần thấp của cảnh.
- Sương là một lớp cảnh, nên cũng nhận parallax chuột (độ sâu vừa) và trôi theo khi cuộn như lớp đồi xa. Máy bật giảm chuyển động thì sương đứng yên, vẫn hiện.

## 4. Hiệu năng

- CSS và SVG cho sương và parallax; `requestAnimationFrame` chỉ ở chỗ bắt buộc (sao băng dùng chung vòng vẽ của canvas sao, không mở vòng mới).
- Parallax chỉ ghi biến CSS, không gây dựng lại bố cục. Không thêm nhiều phần tử DOM, không dùng blur nặng. Nét vẽ cảnh cuối trang dùng lại nét của cảnh đầu để trang không nặng thêm.
- Chạy đúng với bố cục co giãn hiện có, ở máy tính và điện thoại.

## 5. Đạt khi

- **AC-74.** Rê chuột trên trang chủ: các lớp nhích theo, lớp xa ít, lớp gần nhiều, cây và cậu bé rất nhẹ. Không lớp nào hở mép.
- **AC-75.** Để yên một lúc: thi thoảng có một sao băng kéo qua rồi tắt. Không có hai vệt dồn dập.
- **AC-76.** Sương trôi ngang chậm ở vùng chân núi, màu xanh lạnh, không che chữ.
- **AC-77.** Máy bật "giảm chuyển động": không parallax chuột, không sao băng, sương đứng yên. Chữ, núi, cây, cậu bé, cỏ không đổi. Điện thoại không tràn ngang, không có parallax chuột.

## 6. Thứ tự viết code

1. Sao băng trong canvas sao.
2. Parallax theo chuột.
3. Sương.
4. Chrome thật (máy tính, điện thoại, giảm chuyển động), review độc lập, tài liệu.
