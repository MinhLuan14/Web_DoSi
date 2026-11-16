package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "CHITIETDONHANG")
@Getter
@Setter
@NoArgsConstructor
public class ChiTietDonHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maChiTietDH")
    private Integer maChiTietDH;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maDonHang", nullable = false)
    private DonHang donHang;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maSanPham", nullable = false)
    private SanPham sanPham;

    @Column(name = "tenSanPham", nullable = false, length = 200)
    private String tenSanPham;

    @Column(name = "donGia", nullable = false, precision = 18, scale = 2)
    private BigDecimal donGia;

    @Column(name = "soLuong", nullable = false)
    private Integer soLuong;

    @Column(name = "thanhTien", nullable = false, precision = 18, scale = 2)
    private BigDecimal thanhTien;

    @OneToOne(mappedBy = "chiTietDonHang")
    private DanhGia danhGia;
}
