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

import java.time.LocalDateTime;

@Entity
@Table(name = "BAIVIETTHUONGHIEU")
@Getter
@Setter
@NoArgsConstructor
public class BaiVietThuongHieu {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maBaiViet")
    private Integer maBaiViet;

    @ManyToOne(optional = false)
    @JoinColumn(name = "maThuongHieu", nullable = false)
    private ThuongHieu thuongHieu;

    @Column(name = "tieuDe", nullable = false, length = 200)
    private String tieuDe;

    @Column(name = "anhDaiDien", length = 500)
    private String anhDaiDien;

    @Column(name = "noiDung", nullable = false, columnDefinition = "nvarchar(max)")
    private String noiDung;

    @Column(name = "ngayDang", nullable = false)
    private LocalDateTime ngayDang = LocalDateTime.now();

    @Column(name = "trangThai", nullable = false)
    private Boolean trangThai = false;
}
