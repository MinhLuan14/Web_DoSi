package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "CHITIETGIOHANG", uniqueConstraints = {
        @UniqueConstraint(name = "UQ_CTGIOHANG_SANPHAM", columnNames = {"maGioHang", "maSanPham"})
})
@Getter
@Setter
@NoArgsConstructor
public class ChiTietGioHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maChiTietGH")
    private Integer maChiTietGH;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maGioHang", nullable = false)
    private GioHang gioHang;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maSanPham", nullable = false)
    private SanPham sanPham;

    @Column(name = "soLuong", nullable = false)
    private Integer soLuong;
}
