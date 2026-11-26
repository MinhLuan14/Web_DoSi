# Cửu Thiên Shop

Bản demo giao diện website thời trang nam: áo sơ mi 2 hand, quần, áo và hàng hiệu đã xác thực.
Toàn bộ dữ liệu sản phẩm, thương hiệu, giá bán và giao dịch là dữ liệu mẫu phục vụ review giao diện,
không phải cửa hàng thật.

**Nhận diện:** Cửu Thiên Shop – “Đơn giản nhưng đẳng cấp”. Logo chữ script kèm vương miện được tái tạo
bằng HTML/CSS (file logo gốc: `assets/img/logo-cuu-thien.jpg`), bảng màu đen – kem – vàng đồng,
font Cormorant Garamond cho tiêu đề, Dancing Script cho logo/tagline và Inter cho nội dung.

## Cách mở demo

**Cách 1 – Khuyến nghị (đầy đủ đặt hàng, quản lý đơn, admin up ảnh + đồng bộ nhiều thiết bị):**

Mở Terminal tại thư mục này (hoặc thư mục gốc chứa nó) và chạy:

```bash
node server.js
```

Sau đó mở: <http://localhost:5500>

Server sẽ in thêm địa chỉ LAN dạng `http://192.168.x.x:5500`. Mở địa chỉ đó trên điện thoại **cùng WiFi**
để chụp ảnh, đăng món và đặt hàng ngay trên điện thoại. Nếu điện thoại không mở được, kiểm tra:

- Điện thoại và máy tính đang dùng cùng một mạng WiFi.
- Windows Firewall đang cho phép Node.js nhận kết nối (Private network).
- Không dùng mạng khách (Guest WiFi) có chặn thiết bị với nhau.

**Cách 2 – Mở trực tiếp:**

Nhấp đúp vào `index.html` để mở bằng trình duyệt. Cách này vẫn xem được toàn bộ giao diện, hình ảnh,
giỏ hàng, đặt hàng, hủy đơn và thanh toán mô phỏng, nhưng dữ liệu chỉ lưu trong `localStorage` của
trình duyệt và không đồng bộ sang thiết bị khác.

## Có gì trong demo

- **Trang chủ** (`index.html`): banner 4 slide, hàng sơ mi 2 hand, **sào đồ hiển thị các món admin vừa đăng**
  (kéo ngang / bấm mũi tên), top danh mục, hàng hiệu, sản phẩm mới, thương hiệu, gợi ý sản phẩm, FAQ, footer.
- **Admin up đồ** (`dang-ban.html`): chụp hoặc chọn ảnh → AI demo tự đo **ngang vai, ngang ngực, dài áo, dài tay**
  và gợi ý tên, danh mục, thương hiệu, size, màu, chất liệu, form dáng, giá, mô tả. Admin sửa lại rồi chọn
  **“Sào đồ + Sàn”** hoặc **“Chỉ Sàn”** trước khi đăng (tối đa 20 món, có nút gỡ).
  Món “Sào đồ + Sàn” hiện trên sào trang chủ; món “Chỉ Sàn” chỉ nằm trong danh mục, tìm kiếm và các khu sản phẩm,
  không bao giờ xuất hiện trên sào.
- **Quản lý đơn hàng** (cuối `dang-ban.html`): thống kê tổng đơn / chờ xác nhận / đang giao / doanh thu demo,
  lọc theo trạng thái, xem chi tiết, cập nhật trạng thái đơn và trạng thái thanh toán.
- **Danh mục** (`category.html`): 72 sản phẩm mẫu **cộng các món admin đăng lên sàn**, lọc theo danh mục /
  size / tình trạng / khoảng giá / thương hiệu, tìm kiếm cả tên, chất liệu, form, size và mô tả, sắp xếp,
  chip lọc đang chọn, xem thêm, trạng thái rỗng.
- **Chi tiết sản phẩm** (`product.html`): gallery ảnh + ảnh chi tiết, badge tình trạng và xác thực,
  giá / giảm giá, **bảng số đo vai – ngực – dài – tay**, chất liệu / vải, form dáng, chọn size, số lượng,
  thêm vào giỏ, mua ngay, mô tả, sản phẩm tương tự. **Chạm/kéo lên ảnh để món đồ nghiêng, lắc nhẹ**;
  hiệu ứng cũng áp dụng cho ảnh trên sào và card sản phẩm. Trang này mở được cả sản phẩm admin đăng.
  Tôn trọng cài đặt giảm chuyển động (`prefers-reduced-motion`).
- **Đặt hàng**: giỏ hàng → form nhận hàng (tên, SĐT, email, địa chỉ, ghi chú) → chọn COD, chuyển khoản
  hoặc thẻ demo → xác nhận. Đơn có mã dạng `DH-YYMMDD-XXXX`, lưu trên server demo (hoặc trình duyệt khi
  mở `file://`), có phí vận chuyển 30.000 ₫ và miễn phí từ 500.000 ₫.
- **Mã giảm giá**: nhập ở bước đặt hàng, server kiểm tra lại khi tạo đơn:
  - `WELCOME10`: giảm 10% tối đa 50.000 ₫ cho đơn từ 200.000 ₫.
  - `FREESHIP`: miễn phí vận chuyển cho đơn từ 300.000 ₫.
  Mã đã áp dụng hiển thị trong tổng tiền, chi tiết đơn và trang quản lý đơn của admin.
- **Thanh toán mô phỏng**:
  - COD: thanh toán khi nhận hàng, đơn ở trạng thái chưa thanh toán cho tới khi admin xác nhận.
  - Chuyển khoản: hiển thị thông tin tài khoản demo; khách bấm “Tôi đã chuyển khoản” để chuyển sang
    “Chờ xác nhận chuyển khoản”, admin kiểm tra rồi đánh dấu đã thanh toán.
  - Thẻ demo: nhập số thẻ mô phỏng, hết hạn, CVV; hệ thống chỉ lưu 4 số cuối. Không có giao dịch thật.
- **Tài khoản** (`data-account` trên header): thông tin khách, số món trong giỏ, món yêu thích, danh sách đơn
  hàng, mở chi tiết đơn, hủy đơn khi còn ở trạng thái chờ xác nhận / đã xác nhận, thanh toán lại đơn chưa trả.
- **Theo dõi đơn**: chi tiết đơn có badge trạng thái, badge thanh toán và lịch sử cập nhật theo thời gian.
- **Thông báo demo**: tổng hợp đơn hàng gần đây và món admin vừa đăng.
- **Thông tin & Style** (`thong-tin.html`): giới thiệu, 3 gợi ý phối đồ, cách mua hàng, xác thực hàng hiệu,
  chính sách đổi trả / vận chuyển / bảo mật / điều khoản và form liên hệ demo.
- **Yêu thích**: thả tim trên card sản phẩm, xem lại trong mục Tài khoản.
- **Tìm kiếm**: nhập từ khoá trên header → chuyển sang trang danh mục với kết quả tương ứng.
- **Responsive**: desktop, tablet và mobile, gồm cả form thanh toán và khu quản lý đơn.

## Trạng thái đơn hàng và thanh toán

Trạng thái đơn: `pending` (Chờ xác nhận) → `confirmed` (Đã xác nhận) → `shipping` (Đang giao) →
`completed` (Hoàn tất), hoặc `cancelled` (Đã hủy).

Trạng thái thanh toán: `unpaid` (Chưa thanh toán), `pending_verification` (Chờ xác nhận chuyển khoản),
`paid` (Đã thanh toán), `refunded` (Đã hoàn tiền).

- Khách được hủy đơn khi đơn chưa giao. Nếu đơn đã thanh toán hoặc đang chờ xác nhận chuyển khoản,
  hệ thống chuyển thanh toán sang “Đã hoàn tiền” (mô phỏng).
- Admin cập nhật trạng thái ở trang `dang-ban.html#admin-orders`; thay đổi hiển thị ngay trong Tài khoản
  của khách trên cùng server demo.
- Không có cổng thanh toán, vận chuyển hay hoàn tiền thật.

## Sào đồ và up ảnh

- **Sào đồ trang chủ** chỉ lấy các món admin chọn **“Sào đồ + Sàn”**, tối đa 20 món. Món **“Chỉ Sàn”**
  không xuất hiện trên sào nhưng vẫn có trong danh mục, tìm kiếm, lọc, khu sản phẩm mới và sản phẩm tương tự.
  Khi chưa có món nào, sào hiển thị trạng thái rỗng và nút “Chụp & đăng món đầu tiên”.
- **Chụp ảnh / up đồ** là khu vực admin (`dang-ban.html`). Ảnh được nén ngay trên máy, sau đó gửi lên
  server demo và lưu trong thư mục `uploads/`; thông tin món nằm trong `uploads/uploads.json`.
  Mỗi món lưu đủ: danh mục, tên, thương hiệu, size, màu, chất liệu/vải, form dáng, tình trạng, giá, mô tả,
  ngang vai, ngang ngực, dài áo/quần, dài tay và nơi đăng (`both` / `floor`).
- **Kiểm tra số đo:** ngang vai (bắt buộc với áo), ngang ngực và dài áo/quần phải trong khoảng 10–300 cm;
  dài tay nếu nhập cũng phải trong khoảng này. AI demo chỉ ước lượng từ ảnh – admin luôn chỉnh lại được.
- Khi chạy bằng `node server.js`, điện thoại và máy tính cùng WiFi sẽ thấy chung sào, sàn và đơn hàng.
- Khi mở bằng `file://` hoặc server tĩnh không có API, ảnh và đơn được lưu tạm trong `localStorage`.
- AI demo chạy hoàn toàn trên máy (Canvas + thuật toán màu/số đo giả lập + random có seed theo ảnh).
  Không gọi API AI, không phải dịch vụ nhận diện thật.
- **Tương tác món đồ:** rê chuột / chạm và kéo trên ảnh sản phẩm để món đồ nghiêng theo tay; bấm/chạm
  để món đồ lắc nhẹ. Hiệu ứng dùng CSS + JS thuần, không cần thư viện ngoài và tự tắt khi người dùng
  bật chế độ giảm chuyển động.

## Dữ liệu demo được lưu ở đâu

| Dữ liệu | Nơi lưu |
|---|---|
| Món admin đăng (khi chạy server) | `uploads/uploads.json` + ảnh trong `uploads/` |
| Món admin đăng (khi mở file trực tiếp) | `localStorage` – `demo_uploads_v1` |
| Đơn hàng (khi chạy server) | `store/orders.json` |
| Đơn hàng (khi mở file trực tiếp) | `localStorage` – `demo_orders_v1` |
| Giỏ hàng | `localStorage` – `demo_cart_v1` |
| Yêu thích | `localStorage` – `demo_wish_v1` |
| Hồ sơ khách demo | `localStorage` – `demo_customer_v1` |
| Email nhận tin | `localStorage` – `demo_newsletters_v1` |
| Liên hệ demo | `localStorage` – `demo_contacts_v1` |

## API demo trên server

| Method | Đường dẫn | Mục đích |
|---|---|---|
| `GET` | `/api/uploads` | Lấy danh sách món admin đã đăng (kèm `limit: 20`) |
| `POST` | `/api/uploads` | Đăng món mới (JSON, ảnh base64 đã nén, đủ số đo + `publishTarget`) |
| `DELETE` | `/api/uploads/:id` | Gỡ món khỏi cả sào và sàn |
| `GET` | `/api/orders?customerId=...` | Lấy đơn của một khách |
| `GET` | `/api/orders?admin=1` | Lấy toàn bộ đơn (admin demo) |
| `POST` | `/api/orders` | Tạo đơn hàng |
| `POST` | `/api/orders/:id/pay` | Thanh toán thẻ demo hoặc báo chuyển khoản |
| `PATCH` | `/api/orders/:id` | Hủy đơn (khách) hoặc cập nhật trạng thái (admin) |

`POST /api/uploads` nhận các trường: `name`, `category`, `publishTarget` (`both` hoặc `floor`), `condition`,
`brand`, `size`, `color`, `material`, `fit`, `price`, `shoulder`, `width`, `length`, `sleeve`, `desc`, `photo`.
Trong đó `width`, `length` bắt buộc; `shoulder` bắt buộc với áo; `brand`, `size`, `color`, `material` bắt buộc
để món đồ có đủ thông tin hiển thị. Món cũ không có `publishTarget` được xem là `both`.

API admin không có đăng nhập thật – đây là demo cục bộ, không dùng để triển khai công khai.

## Cấu trúc thư mục

```text
demo-web-thoi-trang/
├─ index.html          Trang chủ + sào đồ admin đăng
├─ category.html       Trang danh mục / tìm kiếm
├─ product.html        Trang chi tiết sản phẩm
├─ dang-ban.html       Khu admin up ảnh + quản lý đơn hàng
├─ thong-tin.html      Thông tin, Style, chính sách và liên hệ
├─ MO_DEMO.bat         Chạy server và mở demo trên Windows
├─ HUONG_DAN_NHANH.txt Hướng dẫn nhanh
├─ css/style.css       Giao diện nền (bố cục, thành phần)
├─ css/cuu-thien-theme.css  Theme Cửu Thiên: đen – kem – vàng đồng, logo, typography
├─ js/app.js           Render, lọc, giỏ hàng, đặt hàng, thanh toán, đơn hàng, upload/AI demo
├─ data/products.js    72 sản phẩm mẫu (sàn tự ghép thêm món admin đăng)
├─ assets/img/         Ảnh stock tải cục bộ (Pexels & Unsplash), logo và favicon
├─ uploads/            Ảnh + JSON món admin đăng (server demo)
├─ store/              Đơn hàng lưu trên server demo
├─ server.js           Server tĩnh + API upload + API đơn hàng
└─ README.md
```

(Ở thư mục gốc cũng có `server.js` để chạy `node server.js` mà không cần `cd` vào thư mục demo.)

## Chỉnh sửa nhanh

- **Thêm / sửa sản phẩm mẫu:** `data/products.js` (tên, thương hiệu, giá, size, tình trạng, ảnh...).
- **Đổi giao diện:** `css/cuu-thien-theme.css` cho màu sắc/nhận diện; `css/style.css` cho bố cục gốc.
- **Đổi hành vi:** `js/app.js`.
- **Đổi phí vận chuyển / ngưỡng miễn phí:** `server.js` và các hằng `SHIPPING_FEE`,
  `FREE_SHIPPING_FROM` trong `js/app.js`.
- **Thay ảnh:** thêm ảnh vào `assets/img/` rồi cập nhật đường dẫn trong `data/products.js`.
  Ảnh chi tiết dạng `<tên>-d1.jpg` và `<tên>-d2.jpg` được dùng cho gallery.
- **Xoá món admin đã đăng:** bấm nút × trong khu admin, hoặc xoá file trong `uploads/` và
  `uploads/uploads.json`.
- **Xoá đơn demo trên server:** đặt `store/orders.json` về `[]` rồi tải lại trang.

## Làm việc nhóm & nâng cấp database

Repo GitHub: <https://github.com/MinhLuan14/Web_DoSi>

Demo được đặt trong thư mục `demo-web-thoi-trang/` của repo; các phần `backend/`, `frontend/` và
`Database/` giữ nguyên, không bị thay đổi.

Code hiện tại chạy không cần build, dữ liệu demo lưu bằng JSON + `localStorage`. Khi nâng cấp lên database thật,
có thể thay các điểm sau mà không phải sửa giao diện:

- `server.js`: `handleUploadsApi()` đọc/ghi `uploads/uploads.json`; thay bằng bảng `products` / `uploads`.
- `server.js`: các hàm đơn hàng đọc/ghi `store/orders.json`; thay bằng bảng `orders`, `order_items`.
- `js/app.js`: `loadUploads()`, `createUpload()`, `deleteUpload()` là nơi gọi API upload;
  `fetchOrders()` / `createOrder()` là nơi gọi API đơn hàng.
- Nên thêm đăng nhập admin, upload ảnh qua object storage và validate server-side trước khi mở công khai.
- File `uploads/uploads.json` và `store/orders.json` chỉ nên giữ dữ liệu mẫu/rỗng khi đẩy lên repo.

## Lưu ý

- Không có đăng nhập, cổng thanh toán, API AI hay kết nối affiliate thật.
- Đơn hàng, thanh toán, hoàn tiền và vận chuyển đều là mô phỏng; không giao dịch thật.
- Không nhập thông tin thẻ thật – form thẻ demo chỉ lưu 4 số cuối và không gửi tới đâu ngoài server demo.
- Tên thương hiệu, giá bán, tình trạng và badge “Đã xác thực” đều là dữ liệu minh hoạ.
- Font Inter, Cormorant Garamond và Dancing Script tải từ Google Fonts; nếu không có internet,
  trình duyệt sẽ dùng font hệ thống thay thế (Arial/Segoe UI, Georgia, Segoe Script).
