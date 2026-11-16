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
@Table(name = "HINHANHTHUONGHIEU")
@Getter
@Setter
@NoArgsConstructor
public class HinhAnhThuongHieu {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maHinhAnhTH")
    private Integer maHinhAnhTH;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maThuongHieu", nullable = false)
    private ThuongHieu thuongHieu;

    @Column(name = "duongDanHinhAnh", nullable = false, length = 500)
    private String duongDanHinhAnh;

    @Column(name = "moTa", length = 255)
    private String moTa;

    @Column(name = "loaiHinhAnh", nullable = false, length = 30)
    private String loaiHinhAnh;

    @Column(name = "thuTuHienThi", nullable = false)
    private Integer thuTuHienThi = 0;
}
