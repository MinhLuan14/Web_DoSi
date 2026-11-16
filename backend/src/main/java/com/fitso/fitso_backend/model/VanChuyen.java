package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "VANCHUYEN")
@Getter
@Setter
@NoArgsConstructor
public class VanChuyen {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maVanChuyen")
    private Integer maVanChuyen;

    @OneToOne(optional = false)
    @JoinColumn(name = "maDonHang", nullable = false, unique = true)
    private DonHang donHang;

    @Column(name = "donViVanChuyen", length = 100)
    private String donViVanChuyen;

    @Column(name = "maVanDon", length = 100)
    private String maVanDon;

    @Column(name = "ngayGuiHang")
    private LocalDateTime ngayGuiHang;

    @Column(name = "ngayGiaoDuKien")
    private LocalDateTime ngayGiaoDuKien;

    @Column(name = "ngayGiaoThanhCong")
    private LocalDateTime ngayGiaoThanhCong;

    @Column(name = "trangThai", nullable = false, length = 30)
    private String trangThai = "Chờ gửi hàng";
}
