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
@Table(name = "DANHGIA")
@Getter
@Setter
@NoArgsConstructor
public class DanhGia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maDanhGia")
    private Integer maDanhGia;

    @OneToOne(optional = false)
    @JoinColumn(name = "maChiTietDH", nullable = false, unique = true)
    private ChiTietDonHang chiTietDonHang;

    @Column(name = "soSao", nullable = false)
    private Integer soSao;

    @Column(name = "noiDung", length = 1000)
    private String noiDung;

    @Column(name = "ngayDanhGia", nullable = false)
    private LocalDateTime ngayDanhGia = LocalDateTime.now();
}
