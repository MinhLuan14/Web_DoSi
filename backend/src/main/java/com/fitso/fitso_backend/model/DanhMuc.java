package com.fitso.fitso_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "DANHMUC")
@Getter
@Setter
@NoArgsConstructor
public class DanhMuc {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "maDanhMuc")
    private Integer maDanhMuc;

    @Column(name = "tenDanhMuc", nullable = false, length = 100)
    private String tenDanhMuc;

    @ManyToOne
    @JoinColumn(name = "maDanhMucCha")
    private DanhMuc danhMucCha;

    @OneToMany(mappedBy = "danhMucCha")
    private List<DanhMuc> danhMucCon = new ArrayList<>();

    @Column(name = "capDanhMuc", nullable = false)
    private Integer capDanhMuc;

    @Column(name = "moTa", length = 255)
    private String moTa;

    @Column(name = "trangThai", nullable = false)
    private Boolean trangThai = true;

    @OneToMany(mappedBy = "danhMuc")
    private List<SanPham> sanPhams = new ArrayList<>();
}
