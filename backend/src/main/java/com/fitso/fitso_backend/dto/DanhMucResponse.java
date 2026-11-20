package com.fitso.fitso_backend.dto;

public record DanhMucResponse(
        Integer maDanhMuc,
        String tenDanhMuc,
        Integer capDanhMuc,
        Integer maDanhMucCha,
        String moTa,
        Boolean trangThai) {
}