CREATE DATABASE WEB_BANDOSI_DOHIEU
go

USE WEB_BANDOSI_DOHIEU
Go

-- Bảng Tài Khoản
CREATE TABLE TAIKHOAN (
    maTaiKhoan INT IDENTITY(1,1) PRIMARY KEY,
    tenDangNhap VARCHAR(50) NOT NULL UNIQUE,
    matKhau VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    vaiTro VARCHAR(20) NOT NULL,
    trangThai BIT NOT NULL DEFAULT 1,
    ngayTao DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT CK_TAIKHOAN_VAITRO
        CHECK (vaiTro IN ('ADMIN', 'KHACHHANG'))
);
-- Thong Tin Khách hàng
CREATE TABLE THONGTINKHACHHANG (
    maThongTinKH INT IDENTITY(1,1) PRIMARY KEY,
    maTaiKhoan INT NOT NULL UNIQUE,
    hoTen NVARCHAR(100) NOT NULL,
    soDienThoai VARCHAR(15) NULL,
    gioiTinh NVARCHAR(10) NULL,
    ngaySinh DATE NULL,
    anhDaiDien VARCHAR(500) NULL,

    CONSTRAINT FK_THONGTINKHACHHANG_TAIKHOAN
        FOREIGN KEY (maTaiKhoan)
        REFERENCES TAIKHOAN(maTaiKhoan)
);
-- Bảng Địa Chỉ khách hàng
CREATE TABLE DIACHI (
    maDiaChi INT IDENTITY(1,1) PRIMARY KEY,
    maThongTinKH INT NOT NULL,
    nguoiNhan NVARCHAR(100) NOT NULL,
    soDienThoai VARCHAR(15) NOT NULL,
    tinhThanh NVARCHAR(100) NOT NULL,
    xaPhuong NVARCHAR(100) NOT NULL,
    diaChiChiTiet NVARCHAR(255) NOT NULL,
    macDinh BIT NOT NULL DEFAULT 0,

    CONSTRAINT FK_DIACHI_THONGTINKHACHHANG
        FOREIGN KEY (maThongTinKH)
        REFERENCES THONGTINKHACHHANG(maThongTinKH)
);
--- Bảng Danh mỤc
CREATE TABLE DANHMUC (
    maDanhMuc INT IDENTITY(1,1) PRIMARY KEY,
    tenDanhMuc NVARCHAR(100) NOT NULL,
    maDanhMucCha INT NULL,
    capDanhMuc INT NOT NULL,
    moTa NVARCHAR(255) NULL,
    trangThai BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_DANHMUC_DANHMUCCHA
        FOREIGN KEY (maDanhMucCha)
        REFERENCES DANHMUC(maDanhMuc),

    CONSTRAINT CK_DANHMUC_CAP
        CHECK (capDanhMuc IN (1, 2, 3))
);
--Bảng thương hiệu
CREATE TABLE THUONGHIEU (
    maThuongHieu INT IDENTITY(1,1) PRIMARY KEY,
    tenThuongHieu NVARCHAR(100) NOT NULL UNIQUE,
    quocGia NVARCHAR(100) NULL,
    logo VARCHAR(500) NULL,
    gioiThieu NVARCHAR(500) NULL,
    phongCach NVARCHAR(500) NULL,
    trangThai BIT NOT NULL DEFAULT 1
);
--Bảng Hình ảnh Thương Hiệu
CREATE TABLE HINHANHTHUONGHIEU (
    maHinhAnhTH INT IDENTITY(1,1) PRIMARY KEY,
    maThuongHieu INT NOT NULL,
    duongDanHinhAnh VARCHAR(500) NOT NULL,
    moTa NVARCHAR(255) NULL,
    loaiHinhAnh NVARCHAR(30) NOT NULL,
    thuTuHienThi INT NOT NULL DEFAULT 0,

    CONSTRAINT FK_HINHANHTHUONGHIEU_THUONGHIEU
        FOREIGN KEY (maThuongHieu)
        REFERENCES THUONGHIEU(maThuongHieu)
);
-- Bài đăng về thương hiệu
CREATE TABLE BAIVIETTHUONGHIEU (
    maBaiViet INT IDENTITY(1,1) PRIMARY KEY,
    maThuongHieu INT NOT NULL,
    tieuDe NVARCHAR(200) NOT NULL,
    anhDaiDien VARCHAR(500) NULL,
    noiDung NVARCHAR(MAX) NOT NULL,
    ngayDang DATETIME NOT NULL DEFAULT GETDATE(),
    trangThai BIT NOT NULL DEFAULT 0,

    CONSTRAINT FK_BAIVIETTHUONGHIEU_THUONGHIEU
        FOREIGN KEY (maThuongHieu)
        REFERENCES THUONGHIEU(maThuongHieu)
);
-- Bảng sản phẩm 

CREATE TABLE SANPHAM (
    maSanPham INT IDENTITY(1,1) PRIMARY KEY,
    maDanhMuc INT NOT NULL,
    maThuongHieu INT NULL,
    tenSanPham NVARCHAR(200) NOT NULL,
    moTa NVARCHAR(MAX) NULL,
    giaBan DECIMAL(18,2) NOT NULL,
    soLuongTon INT NOT NULL DEFAULT 1,
    tinhTrangSanPham NVARCHAR(30) NOT NULL,
    trangThai NVARCHAR(30) NOT NULL DEFAULT N'Ẩn',
    ngayDang DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_SANPHAM_DANHMUC
        FOREIGN KEY (maDanhMuc)
        REFERENCES DANHMUC(maDanhMuc),

    CONSTRAINT FK_SANPHAM_THUONGHIEU
        FOREIGN KEY (maThuongHieu)
        REFERENCES THUONGHIEU(maThuongHieu),

    CONSTRAINT CK_SANPHAM_GIABAN
        CHECK (giaBan >= 0),

    CONSTRAINT CK_SANPHAM_SOLUONG
        CHECK (soLuongTon >= 0),

    CONSTRAINT CK_SANPHAM_TINHTRANG
        CHECK (tinhTrangSanPham IN (N'Mới', N'Đã qua sử dụng')),

    CONSTRAINT CK_SANPHAM_TRANGTHAI
        CHECK (trangThai IN (N'Ẩn', N'Đang bán', N'Ngừng bán', N'Hết hàng'))
);
-- Bang hinh ảnh sản phẩm

CREATE TABLE HINHANHSANPHAM (
    maHinhAnhSP INT IDENTITY(1,1) PRIMARY KEY,
    maSanPham INT NOT NULL,
    duongDanHinhAnh VARCHAR(500) NOT NULL,
    laAnhDaiDien BIT NOT NULL DEFAULT 0,
    thuTuHienThi INT NOT NULL DEFAULT 0,

    CONSTRAINT FK_HINHANHSANPHAM_SANPHAM
        FOREIGN KEY (maSanPham)
        REFERENCES SANPHAM(maSanPham)
);
--- Thông số sản phẩm 

CREATE TABLE THONGSOKICHTHUOC (
    maThongSo INT IDENTITY(1,1) PRIMARY KEY,
    maSanPham INT NOT NULL UNIQUE,
    ngangNguc DECIMAL(6,2) NULL,
    daiAo DECIMAL(6,2) NULL,
    rongVai DECIMAL(6,2) NULL,
    daiTay DECIMAL(6,2) NULL,
    vongEo DECIMAL(6,2) NULL,
    vongMong DECIMAL(6,2) NULL,
    daiQuan DECIMAL(6,2) NULL,
    rongOngQuan DECIMAL(6,2) NULL,
    nguonDo NVARCHAR(20) NOT NULL,
    daXacNhan BIT NOT NULL DEFAULT 0,

    CONSTRAINT FK_THONGSO_SANPHAM
        FOREIGN KEY (maSanPham)
        REFERENCES SANPHAM(maSanPham),

    CONSTRAINT CK_THONGSO_NGUONDO
        CHECK (nguonDo IN (N'AI', N'Thủ công')),
    CONSTRAINT CK_THONGSO_KICHTHUOC
    CHECK (
        (ngangNguc IS NULL OR ngangNguc >= 0)
        AND (daiAo IS NULL OR daiAo >= 0)
        AND (rongVai IS NULL OR rongVai >= 0)
        AND (daiTay IS NULL OR daiTay >= 0)
        AND (vongEo IS NULL OR vongEo >= 0)
        AND (vongMong IS NULL OR vongMong >= 0)
        AND (daiQuan IS NULL OR daiQuan >= 0)
        AND (rongOngQuan IS NULL OR rongOngQuan >= 0)
    )
);
-- Giỏ hàng 

CREATE TABLE GIOHANG (
    maGioHang INT IDENTITY(1,1) PRIMARY KEY,
    maThongTinKH INT NOT NULL UNIQUE,
    ngayCapNhat DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_GIOHANG_KHACHHANG
        FOREIGN KEY (maThongTinKH)
        REFERENCES THONGTINKHACHHANG(maThongTinKH)
);
--- CHi Tiết giỏ hàng

CREATE TABLE CHITIETGIOHANG (
    maChiTietGH INT IDENTITY(1,1) PRIMARY KEY,
    maGioHang INT NOT NULL,
    maSanPham INT NOT NULL,
    soLuong INT NOT NULL,

    CONSTRAINT FK_CTGIOHANG_GIOHANG
        FOREIGN KEY (maGioHang)
        REFERENCES GIOHANG(maGioHang),

    CONSTRAINT FK_CTGIOHANG_SANPHAM
        FOREIGN KEY (maSanPham)
        REFERENCES SANPHAM(maSanPham),

    CONSTRAINT UQ_CTGIOHANG_SANPHAM
        UNIQUE (maGioHang, maSanPham),

    CONSTRAINT CK_CTGIOHANG_SOLUONG
        CHECK (soLuong > 0)
);
-- Bảng đơn hàng
CREATE TABLE DONHANG (
    maDonHang INT IDENTITY(1,1) PRIMARY KEY,
    maThongTinKH INT NOT NULL,

    nguoiNhan NVARCHAR(100) NULL,
    soDienThoaiNhan VARCHAR(15) NULL,

    tinhThanh NVARCHAR(100) NULL,
    xaPhuong NVARCHAR(100) NULL,
    diaChiChiTiet NVARCHAR(255) NULL,

    tongTienHang DECIMAL(18,2) NOT NULL,
    phiVanChuyen DECIMAL(18,2) NOT NULL DEFAULT 0,
    tongThanhToan DECIMAL(18,2) NOT NULL,

    phuongThucNhanHang NVARCHAR(30) NOT NULL,

    trangThai NVARCHAR(30) NOT NULL DEFAULT N'Chờ xác nhận',
    ngayDat DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_DONHANG_KHACHHANG
        FOREIGN KEY (maThongTinKH)
        REFERENCES THONGTINKHACHHANG(maThongTinKH),

    CONSTRAINT CK_DONHANG_TIEN
        CHECK (
            tongTienHang >= 0
            AND phiVanChuyen >= 0
            AND tongThanhToan >= 0
        ),

    CONSTRAINT CK_DONHANG_PHUONGTHUC
        CHECK (phuongThucNhanHang IN (
            N'Giao hàng',
            N'Mua tại chỗ'
        )),

    CONSTRAINT CK_DONHANG_DIACHI
    CHECK (
        (
            phuongThucNhanHang = N'Giao hàng'
            AND nguoiNhan IS NOT NULL
            AND soDienThoaiNhan IS NOT NULL
            AND tinhThanh IS NOT NULL
            AND xaPhuong IS NOT NULL
            AND diaChiChiTiet IS NOT NULL
        )
        OR
        (
            phuongThucNhanHang = N'Mua tại chỗ'
            AND tinhThanh IS NULL
            AND xaPhuong IS NULL
            AND diaChiChiTiet IS NULL
            AND phiVanChuyen = 0
        )
    ),
    CONSTRAINT CK_DONHANG_TRANGTHAI
        CHECK (trangThai IN (
            N'Chờ xác nhận',
            N'Đã xác nhận',
            N'Chờ nhận tại cửa hàng',
            N'Đang giao',
            N'Hoàn thành',
            N'Đã hủy'
        ))
);
-- Bnagr chi tiết đơn hàng 

CREATE TABLE CHITIETDONHANG (
    maChiTietDH INT IDENTITY(1,1) PRIMARY KEY,
    maDonHang INT NOT NULL,
    maSanPham INT NOT NULL,
    tenSanPham NVARCHAR(200) NOT NULL,
    donGia DECIMAL(18,2) NOT NULL,
    soLuong INT NOT NULL,
    thanhTien DECIMAL(18,2) NOT NULL,

    CONSTRAINT FK_CTDONHANG_DONHANG
        FOREIGN KEY (maDonHang)
        REFERENCES DONHANG(maDonHang),

    CONSTRAINT FK_CTDONHANG_SANPHAM
        FOREIGN KEY (maSanPham)
        REFERENCES SANPHAM(maSanPham),

    CONSTRAINT CK_CTDONHANG_SOLUONG
        CHECK (soLuong > 0),

    CONSTRAINT CK_CTDONHANG_GIA
    CHECK (
        donGia >= 0
        AND soLuong > 0
        AND thanhTien = donGia * soLuong
    )
);
-- Bảng Thanh Toán
CREATE TABLE THANHTOAN (
    maThanhToan INT IDENTITY(1,1) PRIMARY KEY,
    maDonHang INT NOT NULL,
    phuongThuc NVARCHAR(30) NOT NULL,
    soTien DECIMAL(18,2) NOT NULL,
    maGiaoDich VARCHAR(100) NULL,
    ngayThanhToan DATETIME NULL,
    trangThai NVARCHAR(30) NOT NULL DEFAULT N'Chờ thanh toán',

    CONSTRAINT FK_THANHTOAN_DONHANG
        FOREIGN KEY (maDonHang)
        REFERENCES DONHANG(maDonHang),

    CONSTRAINT CK_THANHTOAN_PHUONGTHUC
        CHECK (phuongThuc IN (
            N'Chuyển khoản',
            N'Tiền mặt'
        )),

    CONSTRAINT CK_THANHTOAN_SOTIEN
        CHECK (soTien >= 0),

    CONSTRAINT CK_THANHTOAN_TRANGTHAI
        CHECK (trangThai IN (
            N'Chờ thanh toán',
            N'Thành công',
            N'Thất bại',
            N'Đã hoàn tiền'
        ))
);
-- Bnagr vận chuyển

CREATE TABLE VANCHUYEN (
    maVanChuyen INT IDENTITY(1,1) PRIMARY KEY,
    maDonHang INT NOT NULL UNIQUE,
    donViVanChuyen NVARCHAR(100) NULL,
    maVanDon VARCHAR(100) NULL,
    ngayGuiHang DATETIME NULL,
    ngayGiaoDuKien DATETIME NULL,
    ngayGiaoThanhCong DATETIME NULL,
    trangThai NVARCHAR(30) NOT NULL DEFAULT N'Chờ gửi hàng',

    CONSTRAINT FK_VANCHUYEN_DONHANG
        FOREIGN KEY (maDonHang)
        REFERENCES DONHANG(maDonHang)
);
-- Bảng đánh giá 
CREATE TABLE DANHGIA (
    maDanhGia INT IDENTITY(1,1) PRIMARY KEY,
    maChiTietDH INT NOT NULL UNIQUE,
    soSao INT NOT NULL,
    noiDung NVARCHAR(1000) NULL,
    ngayDanhGia DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_DANHGIA_CHITIETDONHANG
        FOREIGN KEY (maChiTietDH)
        REFERENCES CHITIETDONHANG(maChiTietDH),

    CONSTRAINT CK_DANHGIA_SOSAO
        CHECK (soSao BETWEEN 1 AND 5)
);
-- Thông báo
CREATE TABLE THONGBAO (
    maThongBao INT IDENTITY(1,1) PRIMARY KEY,
    maTaiKhoan INT NOT NULL,
    tieuDe NVARCHAR(200) NOT NULL,
    noiDung NVARCHAR(1000) NOT NULL,
    loaiThongBao NVARCHAR(50) NOT NULL,
    daDoc BIT NOT NULL DEFAULT 0,
    ngayTao DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_THONGBAO_TAIKHOAN
        FOREIGN KEY (maTaiKhoan)
        REFERENCES TAIKHOAN(maTaiKhoan)
);
-- Đảm bảo khách hàng có tối đã một địa chỉ mặc định
CREATE UNIQUE INDEX UX_DIACHI_MACDINH
ON DIACHI(maThongTinKH)
WHERE macDinh = 1;
CREATE UNIQUE INDEX UX_HINHANHSANPHAM_ANHDAIDIEN
ON HINHANHSANPHAM(maSanPham)
WHERE laAnhDaiDien = 1;