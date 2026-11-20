# FITSO Admin - Quản lý danh mục

Trang quản lý nằm tại `/` trong ứng dụng hiện tại (ứng dụng chưa sử dụng React Router). Danh sách và bộ lọc hoạt động từ dữ liệu thực do `GET /api/danh-muc` trả về; phân trang và tìm kiếm được xử lý tại trình duyệt. Tạo danh mục gửi `POST /api/danh-muc`.

## Cấu hình API

- Mặc định, Axios gọi `/api` cùng origin. Vite dev server proxy đường dẫn này tới `http://localhost:8080`.
- Có thể đặt `VITE_API_BASE_URL` trong môi trường build để thay đổi base URL (ví dụ `https://api.example.com/api`).

## API cần Backend bổ sung

Backend hiện chỉ có GET và POST danh mục. Giao diện không gửi request tới endpoint chưa được xác nhận:

- `PUT /api/danh-muc/{maDanhMuc}` để cập nhật tên, cấp, danh mục cha, mô tả và trạng thái. Backend cần kiểm tra trùng tên, cấp cha hợp lệ và quan hệ vòng lặp.
- `DELETE /api/danh-muc/{maDanhMuc}` để xóa danh mục. Backend cần từ chối xóa khi danh mục đang có danh mục con hoặc sản phẩm liên kết và trả lỗi có thông điệp phù hợp.

Nút chỉnh sửa mở biểu mẫu nhưng thao tác lưu báo rõ API cập nhật chưa có. Hộp thoại xóa hiển thị cảnh báo và không xóa dữ liệu khi Backend chưa có API.
