# Cửu Thiên Shop – Website thời trang nam

Website bán hàng thời trang nam (áo sơ mi 2 hand, quần, áo, hàng hiệu đã xác thực) với giao diện Cửu Thiên Shop (đen/kem/vàng), font Playfair Display + Inter.

## Chạy nhanh

1. Cài Node.js (v18+).
2. Chạy server:
   - Windows: double-click `KHOI_DONG.bat`
   - hoặc terminal: `node server.js`
3. Mở trình duyệt: http://localhost:5500

## Cấu trúc

- `index.html` – trang chủ (banner, “Hàng đẹp mỗi ngày”, danh mục, hãng hiệu)
- `category.html` – danh mục & lọc sản phẩm
- `product.html` – chi tiết sản phẩm
- `thong-tin.html` – giới thiệu, style, chính sách
- `admin-dang-nhap.html` – đăng nhập khu quản trị
- `dang-ban.html` – khu quản trị: đăng sản phẩm lẻ, đăng cả lô, quản lý đơn
- `css/` – `style.css` (base) + `cuu-thien-theme.css` (brand)
- `js/app.js` – render, lọc, giỏ hàng, đặt hàng, upload, sào đồ tương tác
- `js/admin-login.js` – đăng nhập quản trị
- `server.js` – server Node + API + xác thực admin
- `data/products.js` – dữ liệu sản phẩm mẫu
- `assets/img/` – ảnh
- `uploads/` – ảnh & JSON sản phẩm đăng
- `store/` – đơn hàng và tồn kho

## Khu “Hàng đẹp mỗi ngày”

- 8 món được tuyển chọn trên một thanh treo; kéo ngang hoặc dùng nút mũi tên để xem thêm.
- Chạm vào một món để mở khung cận cảnh: thông tin biên tập bên trái, món đồ treo bên phải.
- Trong khung cận cảnh có nút thêm giỏ, mở trang chi tiết, chuyển món trước/sau; đóng bằng X, phím Esc hoặc phím mũi tên trái/phải.
- Sản phẩm admin đăng được ưu tiên; nếu chưa đủ 8 món, hệ thống bổ sung từ bộ sưu tập. Khi kho trống, sào dùng danh sách tuyển chọn mặc định.
- Món đã giữ hoặc đã bán tự động biến khỏi sào.

## Khu quản trị

- Vào bằng biểu tượng ổ khóa nhỏ ở góc dưới bên phải trang khách hàng, hoặc mở trực tiếp `http://localhost:5500/dang-ban.html` (tự chuyển đến trang đăng nhập).
- Tài khoản mặc định:
  - Tên đăng nhập: `admin`
  - Mật khẩu: `cuuthien2026`
- Đổi thông tin đăng nhập bằng biến môi trường trước khi chạy:

```bat
set ADMIN_USER=ten_moi
set ADMIN_PASSWORD=mat_khau_manh
set ADMIN_SECRET=chuoi_bi_mat_ngau_nhien
node server.js
```

Phiên đăng nhập dùng cookie HttpOnly, hết hạn sau 12 giờ. API đăng/gỡ sản phẩm, xem đơn admin và cập nhật đơn đều yêu cầu đăng nhập.

## Đăng sản phẩm

- **Lẻ:** chụp/chọn ảnh, kiểm tra phần tách nền và gợi ý số đo, chỉnh thông tin rồi duyệt đăng.
- **Cả lô:** chọn mã A–E theo khoảng giá, nhập một giá bán cho cả lô, chọn tối đa 100 ảnh.
  - A: 100.000 – 200.000 đ
  - B: 200.000 – 300.000 đ
  - C: 300.000 – 400.000 đ
  - D: 400.000 – 700.000 đ
  - E: 700.000 – 2.000.000 đ
- Giá là giá từng món trong lô. Hệ thống tự tách nền, đặt nền kem, đổ bóng nhẹ, tự tạo mã `A-0001`, `A-0002`… và đăng ngay.
- Chọn “Trang chủ + Danh mục” hoặc “Chỉ danh mục” cho từng lần đăng.

## Kho & giao hàng

- Khách đặt hàng: món được giữ (reserved) và tạm ẩn khỏi sàn.
- Giao thành công: món chuyển “Đã bán” và ẩn vĩnh viễn.
- Giao thất bại: món trở lại sàn để bán tiếp; không cần nhập lý do.
- Trạng thái tồn kho lưu trong `store/inventory.json`.

## Tính năng khác

- Giỏ hàng, đặt hàng (COD, chuyển khoản, thẻ).
- Mã giảm giá, yêu thích, tài khoản khách.
- Quản lý đơn hàng trong khu quản trị.

## API server

- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/session`
- `GET /api/uploads` (công khai), `POST /api/uploads`, `POST /api/uploads/bulk`, `DELETE /api/uploads/:id` (admin)
- `GET /api/inventory`
- `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id`
- `POST /api/orders/:id/pay`

## Dữ liệu

- Sản phẩm đăng: `uploads/uploads.json` + ảnh trong `uploads/`.
- Đơn hàng: `store/orders.json`.
- Tồn kho: `store/inventory.json`.
- Reset: đặt các file JSON về `[]` / `{}` và xóa ảnh trong `uploads/` (giữ `.gitkeep`).

## Lưu ý

- Đổi `ADMIN_PASSWORD` và `ADMIN_SECRET` trước khi đưa website lên mạng.
- Khi vận hành quy mô lớn, nên thay JSON bằng database, thêm backup và cổng thanh toán thật.
- Code chạy không cần build; dữ liệu lưu bằng JSON + localStorage.
