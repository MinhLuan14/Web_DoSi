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
@Table(name = "DIACHI")
@Getter
@Setter
@NoArgsConstructor
public class DiaChi {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maDiaChi")
    private Integer maDiaChi;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maThongTinKH", nullable = false)
    private ThongTinKhachHang thongTinKhachHang;

    @Column(name = "nguoiNhan", nullable = false, length = 100)
    private String nguoiNhan;

    @Column(name = "soDienThoai", nullable = false, length = 15)
    private String soDienThoai;

    @Column(name = "tinhThanh", nullable = false, length = 100)
    private String tinhThanh;

    @Column(name = "xaPhuong", nullable = false, length = 100)
    private String xaPhuong;

    @Column(name = "diaChiChiTiet", nullable = false, length = 255)
    private String diaChiChiTiet;

    @Column(name = "macDinh", nullable = false)
    private Boolean macDinh = false;
}
