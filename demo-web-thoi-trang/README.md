# Cửu Thiên Shop – Website thời trang nam

Website bán hàng thời trang nam (áo sơ mi 2 hand, quần, áo, hàng hiệu đã xác thực) với giao diện Cửu Thiên Shop (đen/kem/vàng), font Playfair Display + Inter.

## Chạy nhanh

1. Cài Node.js (v18+).
2. Chạy server:
   - Windows: double-click `KHOI_DONG.bat`
   - hoặc terminal: `node server.js`
3. Mở trình duyệt: http://localhost:5500

## Cấu trúc

- `index.html` – trang chủ (banner, sản phẩm bán chạy, danh mục, hàng hiệu)
- `category.html` – danh mục & lọc sản phẩm
- `product.html` – chi tiết sản phẩm
- `thong-tin.html` – giới thiệu, style, chính sách
- `dang-ban.html` – khu admin up đồ bằng ảnh
- `css/` – `style.css` (base) + `cuu-thien-theme.css` (brand)
- `js/app.js` – render, lọc, giỏ hàng, đặt hàng, upload
- `server.js` – server Node + API
- `data/products.js` – dữ liệu sản phẩm mẫu
- `assets/img/` – ảnh
- `uploads/` – ảnh & JSON món admin đăng
- `store/` – đơn hàng

## Tính năng

- Giỏ hàng, đặt hàng (COD, chuyển khoản, thẻ mô phỏng).
- Admin up đồ bằng ảnh, AI gợi ý số đo, đăng lên sào đồ/sàn.
- Quản lý đơn hàng (admin).
- Mã giảm giá, yêu thích, tài khoản khách.

## Dữ liệu

- Món admin đăng: `uploads/uploads.json` + ảnh trong `uploads/`.
- Đơn hàng: `store/orders.json`.
- Reset: đặt các file JSON về `[]` và xóa ảnh trong `uploads/`.

## API server

- `GET /api/uploads`, `POST /api/uploads`, `DELETE /api/uploads/:id`
- `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id`
- `POST /api/orders/:id/pay`

## Lưu ý

- Đây là bản giao diện để trình diễn/kiểm thử. Khi vận hành thật, cần thêm xác thực admin, thanh toán thật, database và backup.
- Code chạy không cần build, dữ liệu lưu bằng JSON + localStorage.