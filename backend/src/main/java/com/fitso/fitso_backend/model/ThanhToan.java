package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "THANHTOAN")
@Getter
@Setter
@NoArgsConstructor
public class ThanhToan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maThanhToan")
    private Integer maThanhToan;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maDonHang", nullable = false)
    private DonHang donHang;

    @Column(name = "phuongThuc", nullable = false, length = 30)
    private String phuongThuc;

    @Column(name = "soTien", nullable = false, precision = 18, scale = 2)
    private BigDecimal soTien;

    @Column(name = "maGiaoDich", length = 100)
    private String maGiaoDich;

    @Column(name = "ngayThanhToan")
    private LocalDateTime ngayThanhToan;

    @Column(name = "trangThai", nullable = false, length = 30)
    private String trangThai = "Chờ thanh toán";
}
