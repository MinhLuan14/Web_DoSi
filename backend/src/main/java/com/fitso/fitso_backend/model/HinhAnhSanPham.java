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

@Entity
@Table(name = "HINHANHSANPHAM")
@Getter
@Setter
@NoArgsConstructor
public class HinhAnhSanPham {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maHinhAnhSP")
    private Integer maHinhAnhSP;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maSanPham", nullable = false)
    private SanPham sanPham;

    @Column(name = "duongDanHinhAnh", nullable = false, length = 500)
    private String duongDanHinhAnh;

    @Column(name = "laAnhDaiDien", nullable = false)
    private Boolean laAnhDaiDien = false;

    @Column(name = "thuTuHienThi", nullable = false)
    private Integer thuTuHienThi = 0;
}
