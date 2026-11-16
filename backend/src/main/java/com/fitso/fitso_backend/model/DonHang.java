package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "DONHANG")
@Getter
@Setter
@NoArgsConstructor
public class DonHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maDonHang")
    private Integer maDonHang;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maThongTinKH", nullable = false)
    private ThongTinKhachHang thongTinKhachHang;

    @Column(name = "nguoiNhan", length = 100)
    private String nguoiNhan;

    @Column(name = "soDienThoaiNhan", length = 15)
    private String soDienThoaiNhan;

    @Column(name = "tinhThanh", length = 100)
    private String tinhThanh;

    @Column(name = "xaPhuong", length = 100)
    private String xaPhuong;

    @Column(name = "diaChiChiTiet", length = 255)
    private String diaChiChiTiet;

    @Column(name = "tongTienHang", nullable = false, precision = 18, scale = 2)
    private BigDecimal tongTienHang;

    @Column(name = "phiVanChuyen", nullable = false, precision = 18, scale = 2)
    private BigDecimal phiVanChuyen = BigDecimal.ZERO;

    @Column(name = "tongThanhToan", nullable = false, precision = 18, scale = 2)
    private BigDecimal tongThanhToan;

    @Column(name = "phuongThucNhanHang", nullable = false, length = 30)
    private String phuongThucNhanHang;

    @Column(name = "trangThai", nullable = false, length = 30)
    private String trangThai = "Chờ xác nhận";

    @Column(name = "ngayDat", nullable = false)
    private LocalDateTime ngayDat = LocalDateTime.now();

    @OneToMany(mappedBy = "donHang")
    private List<ChiTietDonHang> chiTietDonHangs = new ArrayList<>();

    @OneToMany(mappedBy = "donHang")
    private List<ThanhToan> thanhToans = new ArrayList<>();

    @OneToOne(mappedBy = "donHang")
    private VanChuyen vanChuyen;
}
