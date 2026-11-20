package com.fitso.fitso_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fitso.fitso_backend.model.DanhMuc;

public interface DanhMucRepository extends JpaRepository<DanhMuc, Integer> {
        // lấy danh mục cha_ Cap 1
        List<DanhMuc> findByDanhMucChaIsNull();

        // Lấy mục con_Cấp 2-3
        List<DanhMuc> findByDanhMucCha_MaDanhMuc(Integer maDanhMucCha);

        // Tìm tên danh mục ko phân biệt chữ hoa chữ thường
        List<DanhMuc> findByTenDanhMucContainingIgnoreCase(String tenDanhMuc);

        // Kiểm tra danh mục nó null ko
        boolean existsByTenDanhMucIgnoreCase(String tenDanhMuc);

        // Kiểm tra trùng tên trong cùng danh mục cha
        boolean existsByTenDanhMucIgnoreCaseAndDanhMucCha_MaDanhMuc(
                        String tenDanhMuc,
                        Integer maDanhMucCha);

        boolean existsByTenDanhMucIgnoreCaseAndDanhMucChaIsNull(
                        String tenDanhMuc);

        boolean existsByTenDanhMucIgnoreCaseAndDanhMucChaIsNullAndMaDanhMucNot(
                        String tenDanhMuc, Integer maDanhMuc);

        boolean existsByTenDanhMucIgnoreCaseAndDanhMucCha_MaDanhMucAndMaDanhMucNot(
                        String tenDanhMuc, Integer maDanhMucCha, Integer maDanhMuc);
}