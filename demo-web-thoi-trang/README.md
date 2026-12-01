# Cửu Thiên Shop – Website thời trang nam

Website bán hàng thời trang nam (áo sơ mi 2 hand, quần, áo, hàng hiệu đã xác thực) với giao diện Cửu Thiên Shop (đen/kem/vàng), font Playfair Display + Inter.

## Chạy nhanh

1. Cài Node.js (v18+).
2. Chạy server:
   - Windows: double-click `KHOI_DONG.bat`
   - hoặc terminal: `node server.js`
3. Mở trình duyệt: http://localhost:5500

## Cấu trúc

- `index.html` – trang chủ (banner, sào đồ bán chạy, đăng nhập thành viên, danh mục, hãng hiệu)
- `category.html` – danh mục & lọc sản phẩm
- `product.html` – chi tiết sản phẩm
- `thong-tin.html` – giới thiệu, style, chính sách
- `admin-dang-nhap.html` – chuyển hướng về đăng nhập quản trị tại trang chủ
- `dang-ban.html` – khu quản trị: đăng sản phẩm lẻ, đăng cả lô, quản lý đơn
- `css/` – `style.css` (base) + `cuu-thien-theme.css` (brand)
- `js/app.js` – render, lọc, giỏ hàng, đặt hàng, upload, sào đồ tương tác, đăng nhập và chỉnh sửa trực tiếp
- `server.js` – server Node + API + xác thực admin
- `data/products.js` – dữ liệu sản phẩm mẫu
- `data/catalog-edits.js` – phần chỉnh sửa/xóa sản phẩm mẫu do server tạo
- `assets/img/` – ảnh
- `uploads/` – ảnh & JSON sản phẩm đăng
- `store/` – đơn hàng, tồn kho và phần chỉnh sửa sản phẩm mẫu

## Sào đồ bán chạy

- Sào treo kim loại với móc áo, thẻ thứ hạng và huy hiệu “Bán chạy”; kéo ngang hoặc dùng nút mũi tên để xem thêm.
- Chạm vào ảnh để lật mặt sau; nhấp vào tên món để mở khung xem chi tiết, lật mặt và xoay 360°.
- Món admin đăng được ưu tiên; nếu chưa đủ 12 món, hệ thống bổ sung từ bộ sưu tập.
- Món đã giữ hoặc đã bán tự động biến khỏi sào; món bị admin xóa cũng biến khỏi mọi trang.

## Đăng nhập trên trang chủ

- Khung “Thành viên Cửu Thiên” ngay dưới banner có hai lựa chọn: **Khách hàng** và **Quản trị**.
- Khách hàng đăng nhập nhanh bằng họ tên + số điện thoại; phiên lưu trên trình duyệt hiện tại, dùng để điền sẵn thông tin giao hàng và xem đơn đã đặt.
- Quản trị đăng nhập bằng tài khoản server; sau khi đăng nhập, thanh công cụ quản trị xuất hiện và admin có thể sửa trực tiếp trên cửa hàng.
- Nút “Tài khoản” trên header cũng mở cùng khung đăng nhập.

## Khu quản trị

- Đăng nhập ngay trên trang chủ: khung “Thành viên Cửu Thiên” → **Quản trị**, hoặc nút “Tài khoản” trên header.
- Mở trực tiếp `http://localhost:5500/dang-ban.html` khi chưa đăng nhập sẽ được chuyển về trang chủ và tự mở tab đăng nhập quản trị.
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

Phiên đăng nhập dùng cookie HttpOnly, hết hạn sau 12 giờ. API đăng/gỡ/sửa sản phẩm, xem đơn admin và cập nhật đơn đều yêu cầu đăng nhập. `admin-dang-nhap.html` chỉ còn là trang chuyển hướng dự phòng.

## Chỉnh sửa trực tiếp trên cửa hàng

- Sau khi đăng nhập admin, thanh công cụ ở cuối trang cho phép bật/tắt chế độ chỉnh sửa hoặc xem như khách.
- Ở chế độ chỉnh sửa, nút bút chì xuất hiện trên ảnh sản phẩm, thẻ sào đồ và trang chi tiết.
- Admin sửa được tên, giá, ảnh chính và xóa sản phẩm ngay trong khung chỉnh sửa.
- Sản phẩm mẫu (`sp001`…) được lưu phần chỉnh sửa vào `store/catalog-overrides.json` và sinh ra `data/catalog-edits.js`; sản phẩm admin đăng cập nhật trực tiếp trong `uploads/uploads.json`.
- Xóa sản phẩm mẫu là ẩn mềm (đơn hàng cũ vẫn giữ nguyên). Món đang giữ hoặc đã bán không thể xóa.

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
- `PATCH /api/catalog/:id`, `DELETE /api/catalog/:id` (admin) – sửa/xóa sản phẩm mẫu và sản phẩm đăng
- `GET /api/inventory`
- `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id`
- `POST /api/orders/:id/pay`

## Dữ liệu

- Sản phẩm đăng: `uploads/uploads.json` + ảnh trong `uploads/`.
- Chỉnh sửa sản phẩm mẫu: `store/catalog-overrides.json` + `data/catalog-edits.js`.
- Đơn hàng: `store/orders.json`.
- Tồn kho: `store/inventory.json`.
- Reset: đặt các file JSON về `[]` / `{}` và xóa ảnh trong `uploads/` (giữ `.gitkeep`).

## Lưu ý

- Đổi `ADMIN_PASSWORD` và `ADMIN_SECRET` trước khi đưa website lên mạng.
- Khi vận hành quy mô lớn, nên thay JSON bằng database, thêm backup và cổng thanh toán thật.
- Code chạy không cần build; dữ liệu lưu bằng JSON + localStorage.
