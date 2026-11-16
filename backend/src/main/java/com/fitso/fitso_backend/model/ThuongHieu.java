package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "THUONGHIEU")
@Getter
@Setter
@NoArgsConstructor
public class ThuongHieu {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maThuongHieu")
    private Integer maThuongHieu;

    @Column(name = "tenThuongHieu", nullable = false, unique = true, length = 100)
    private String tenThuongHieu;

    @Column(name = "quocGia", length = 100)
    private String quocGia;

    @Column(name = "logo", length = 500)
    private String logo;

    @Column(name = "gioiThieu", length = 500)
    private String gioiThieu;

    @Column(name = "phongCach", length = 500)
    private String phongCach;

    @Column(name = "trangThai", nullable = false)
    private Boolean trangThai = true;

    @OneToMany(mappedBy = "thuongHieu")
    private List<HinhAnhThuongHieu> hinhAnhs = new ArrayList<>();

    @OneToMany(mappedBy = "thuongHieu")
    private List<BaiVietThuongHieu> baiViets = new ArrayList<>();

    @OneToMany(mappedBy = "thuongHieu")
    private List<SanPham> sanPhams = new ArrayList<>();
}
