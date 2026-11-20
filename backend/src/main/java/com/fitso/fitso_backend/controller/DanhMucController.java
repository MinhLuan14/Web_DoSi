package com.fitso.fitso_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fitso.fitso_backend.model.DanhMuc;
import com.fitso.fitso_backend.service.DanhMucService;

import com.fitso.fitso_backend.dto.DanhMucResponse;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/danh-muc")
public class DanhMucController {
    private final DanhMucService danhMucService;

    public DanhMucController(DanhMucService danhMucService) {
        this.danhMucService = danhMucService;
    }

    @GetMapping
    public List<DanhMucResponse> layTatCaDanhMuc() {
        return danhMucService.layTatCaDanhMuc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @PostMapping
    public ResponseEntity<DanhMucResponse> themDanhMuc(
            @RequestBody DanhMuc danhMuc) {

        DanhMuc danhMucDaLuu = danhMucService.themDanhMuc(danhMuc);

        Integer maDanhMucCha = danhMucDaLuu.getDanhMucCha() == null
                ? null
                : danhMucDaLuu.getDanhMucCha().getMaDanhMuc();

        DanhMucResponse response = new DanhMucResponse(
                danhMucDaLuu.getMaDanhMuc(),
                danhMucDaLuu.getTenDanhMuc(),
                danhMucDaLuu.getCapDanhMuc(),
                maDanhMucCha,
                danhMucDaLuu.getMoTa(),
                danhMucDaLuu.getTrangThai());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{maDanhMuc}")
    public ResponseEntity<DanhMucResponse> suaDanhMuc(
            @PathVariable Integer maDanhMuc,
            @RequestBody DanhMuc danhMuc) {

        DanhMuc ketQua = danhMucService.suaDanhMuc(maDanhMuc, danhMuc);

        DanhMucResponse response = new DanhMucResponse(
                ketQua.getMaDanhMuc(),
                ketQua.getTenDanhMuc(),
                ketQua.getCapDanhMuc(),
                ketQua.getDanhMucCha() != null
                        ? ketQua.getDanhMucCha().getMaDanhMuc()
                        : null,
                ketQua.getMoTa(),
                ketQua.getTrangThai());

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{maDanhMuc}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void xoaDanhMuc(@PathVariable Integer maDanhMuc) {
        danhMucService.xoaDanhMuc(maDanhMuc);
    }

    private DanhMucResponse toResponse(DanhMuc dm) {
        Integer maDanhMucCha = dm.getDanhMucCha() == null
                ? null
                : dm.getDanhMucCha().getMaDanhMuc();

        return new DanhMucResponse(
                dm.getMaDanhMuc(),
                dm.getTenDanhMuc(),
                dm.getCapDanhMuc(),
                maDanhMucCha,
                dm.getMoTa(),
                dm.getTrangThai());
    }
}
