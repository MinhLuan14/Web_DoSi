package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "THONGTINKHACHHANG")
@Getter
@Setter
@NoArgsConstructor
public class ThongTinKhachHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maThongTinKH")
    private Integer maThongTinKH;

    @OneToOne(optional = false)
    @JoinColumn(name = "maTaiKhoan", nullable = false, unique = true)
    private TaiKhoan taiKhoan;

    @Column(name = "hoTen", nullable = false, length = 100)
    private String hoTen;

    @Column(name = "soDienThoai", length = 15)
    private String soDienThoai;

    @Column(name = "gioiTinh", length = 10)
    private String gioiTinh;

    @Column(name = "ngaySinh")
    private LocalDate ngaySinh;

    @Column(name = "anhDaiDien", length = 500)
    private String anhDaiDien;

    @OneToMany(mappedBy = "thongTinKhachHang")
    private List<DiaChi> diaChis = new ArrayList<>();

    @OneToOne(mappedBy = "thongTinKhachHang")
    private GioHang gioHang;

    @OneToMany(mappedBy = "thongTinKhachHang")
    private List<DonHang> donHangs = new ArrayList<>();
}
