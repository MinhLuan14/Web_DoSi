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

import java.math.BigDecimal;

@Entity
@Table(name = "THONGSOKICHTHUOC")
@Getter
@Setter
@NoArgsConstructor
public class ThongSoKichThuoc {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maThongSo")
    private Integer maThongSo;

    @OneToOne(optional = false)
    @JoinColumn(name = "maSanPham", nullable = false, unique = true)
    private SanPham sanPham;

    @Column(name = "ngangNguc", precision = 6, scale = 2)
    private BigDecimal ngangNguc;

    @Column(name = "daiAo", precision = 6, scale = 2)
    private BigDecimal daiAo;

    @Column(name = "rongVai", precision = 6, scale = 2)
    private BigDecimal rongVai;

    @Column(name = "daiTay", precision = 6, scale = 2)
    private BigDecimal daiTay;

    @Column(name = "vongEo", precision = 6, scale = 2)
    private BigDecimal vongEo;

    @Column(name = "vongMong", precision = 6, scale = 2)
    private BigDecimal vongMong;

    @Column(name = "daiQuan", precision = 6, scale = 2)
    private BigDecimal daiQuan;

    @Column(name = "rongOngQuan", precision = 6, scale = 2)
    private BigDecimal rongOngQuan;

    @Column(name = "nguonDo", nullable = false, length = 20)
    private String nguonDo;

    @Column(name = "daXacNhan", nullable = false)
    private Boolean daXacNhan = false;
}
