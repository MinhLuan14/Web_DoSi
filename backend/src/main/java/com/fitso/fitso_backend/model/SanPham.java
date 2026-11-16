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
@Table(name = "SANPHAM")
@Getter
@Setter
@NoArgsConstructor
public class SanPham {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maSanPham")
    private Integer maSanPham;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maDanhMuc", nullable = false)
    private DanhMuc danhMuc;

    @ManyToOne
    @JoinColumn(name = "maThuongHieu")
    private ThuongHieu thuongHieu;

    @Column(name = "tenSanPham", nullable = false, length = 200)
    private String tenSanPham;

    @Column(name = "moTa", columnDefinition = "nvarchar(max)")
    private String moTa;

    @Column(name = "giaBan", nullable = false, precision = 18, scale = 2)
    private BigDecimal giaBan;

    @Column(name = "soLuongTon", nullable = false)
    private Integer soLuongTon = 1;

    @Column(name = "tinhTrangSanPham", nullable = false, length = 30)
    private String tinhTrangSanPham;

    @Column(name = "trangThai", nullable = false, length = 30)
    private String trangThai = "Ẩn";

    @Column(name = "ngayDang", nullable = false)
    private LocalDateTime ngayDang = LocalDateTime.now();

    @OneToMany(mappedBy = "sanPham")
    private List<HinhAnhSanPham> hinhAnhs = new ArrayList<>();

    @OneToOne(mappedBy = "sanPham")
    private ThongSoKichThuoc thongSoKichThuoc;

    @OneToMany(mappedBy = "sanPham")
    private List<ChiTietGioHang> chiTietGioHangs = new ArrayList<>();

    @OneToMany(mappedBy = "sanPham")
    private List<ChiTietDonHang> chiTietDonHangs = new ArrayList<>();
}
