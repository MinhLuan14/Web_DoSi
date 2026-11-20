package com.fitso.fitso_backend.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.fitso.fitso_backend.model.DanhMuc;
import com.fitso.fitso_backend.repository.DanhMucRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import jakarta.transaction.Transactional;

@Service
public class DanhMucService {
    private final DanhMucRepository danhMucRepository;

    public DanhMucService(DanhMucRepository danhMucRepository) {
        this.danhMucRepository = danhMucRepository;
    }

    public List<DanhMuc> layTatCaDanhMuc() {
        return danhMucRepository.findAll();
    }

    // Thêm danh mục
    @Transactional
    public DanhMuc themDanhMuc(DanhMuc danhMuc) {

        // 1. Kiểm tra đối tượng danh mục
        if (danhMuc == null) {
            throw new IllegalArgumentException(
                    "Danh mục không được để trống");
        }

        // 2. Kiểm tra tên danh mục
        if (danhMuc.getTenDanhMuc() == null
                || danhMuc.getTenDanhMuc().isBlank()) {
            throw new IllegalArgumentException(
                    "Tên danh mục không được để trống");
        }

        // 3. Chuẩn hóa tên danh mục
        String tenDanhMuc = danhMuc.getTenDanhMuc()
                .strip()
                .replaceAll("\\s+", " ");

        danhMuc.setTenDanhMuc(tenDanhMuc);

        // 4. Kiểm tra cấp danh mục
        Integer capDanhMuc = danhMuc.getCapDanhMuc();

        if (capDanhMuc == null || capDanhMuc < 1 || capDanhMuc > 3) {
            throw new IllegalArgumentException(
                    "Cấp danh mục không hợp lệ");
        }

        // 5. Kiểm tra danh mục cha
        DanhMuc danhMucCha = danhMuc.getDanhMucCha();

        if (capDanhMuc == 1) {

            // Cấp 1: Không được có danh mục cha
            if (danhMucCha != null) {
                throw new IllegalArgumentException(
                        "Danh mục cấp 1 không được có danh mục cha");
            }

            // 6. Kiểm tra trùng tên danh mục gốc
            boolean daTonTai = danhMucRepository
                    .existsByTenDanhMucIgnoreCaseAndDanhMucChaIsNull(
                            tenDanhMuc);

            if (daTonTai) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Tên danh mục cấp 1 đã tồn tại");
            }

        } else {

            // Cấp 2 và cấp 3: Bắt buộc có danh mục cha
            if (danhMucCha == null
                    || danhMucCha.getMaDanhMuc() == null) {
                throw new IllegalArgumentException(
                        "Vui lòng chọn danh mục cha");
            }

            // 7. Kiểm tra danh mục cha có tồn tại trong database
            DanhMuc danhMucChaDB = danhMucRepository
                    .findById(danhMucCha.getMaDanhMuc())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Danh mục cha không tồn tại"));

            // 8. Kiểm tra cấp của danh mục cha
            Integer capCha = danhMucChaDB.getCapDanhMuc();

            if (capCha == null || capCha != capDanhMuc - 1) {
                throw new IllegalArgumentException(
                        "Cấp danh mục cha không hợp lệ");
            }

            // 9. Kiểm tra trùng tên trong cùng danh mục cha
            boolean daTonTai = danhMucRepository
                    .existsByTenDanhMucIgnoreCaseAndDanhMucCha_MaDanhMuc(
                            tenDanhMuc,
                            danhMucChaDB.getMaDanhMuc());

            if (daTonTai) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Tên danh mục đã tồn tại trong danh mục cha này");
            }

            // Gán đối tượng danh mục cha lấy từ database
            danhMuc.setDanhMucCha(danhMucChaDB);
        }

        // 10. Lưu danh mục vào database
        return danhMucRepository.save(danhMuc);
    }

    // sửa danh mục
    @Transactional
    public DanhMuc suaDanhMuc(Integer maDanhMuc, DanhMuc danhMuc) {
        // kiem tra du lieu dau vào
        if (danhMuc == null) {
            throw new IllegalArgumentException("Dữ liệu danh mục không được để trống");
        }
        if (danhMuc.getTenDanhMuc() == null || danhMuc.getTenDanhMuc().isBlank()) {
            throw new IllegalArgumentException("Tên danh mục không được để trống");
        }
        // tim danh muc can sua
        DanhMuc danhMucDB = danhMucRepository.findById(maDanhMuc)
                .orElseThrow(() -> new RuntimeException("Danh mục không tồn tại"));
        String tenDanhMuc = danhMuc.getTenDanhMuc().strip().replaceAll("\\s+", " ");
        Integer capDanhMuc = danhMuc.getCapDanhMuc();
        if (capDanhMuc == null || capDanhMuc < 1 || capDanhMuc > 3) {
            throw new RuntimeException("Cấp danh mục chỉ được từ 1 đến 3");
        }
        // 5. Kiểm tra danh mục cha
        DanhMuc danhMucChaDB = null;

        if (capDanhMuc == 1) {
            if (danhMuc.getDanhMucCha() != null) {
                throw new RuntimeException("Danh mục cấp 1 không được có danh mục cha");
            }
        } else {
            if (danhMuc.getDanhMucCha() == null ||
                    danhMuc.getDanhMucCha().getMaDanhMuc() == null) {
                throw new RuntimeException("Danh mục cấp 2 và 3 phải có danh mục cha");
            }

            Integer maCha = danhMuc.getDanhMucCha().getMaDanhMuc();

            // Không cho danh mục làm cha của chính nó
            if (maCha.equals(maDanhMuc)) {
                throw new RuntimeException("Danh mục không thể là cha của chính nó");
            }

            danhMucChaDB = danhMucRepository.findById(maCha)
                    .orElseThrow(() -> new RuntimeException("Danh mục cha không tồn tại"));

            // Kiểm tra cấp cha
            if (danhMucChaDB.getCapDanhMuc() != capDanhMuc - 1) {
                throw new RuntimeException("Cấp danh mục cha không hợp lệ");
            }
        }

        // 6. Kiểm tra trùng tên (loại trừ chính danh mục đang sửa)
        boolean trungTen;

        if (capDanhMuc == 1) {
            trungTen = danhMucRepository
                    .existsByTenDanhMucIgnoreCaseAndDanhMucChaIsNullAndMaDanhMucNot(
                            tenDanhMuc, maDanhMuc);
        } else {
            trungTen = danhMucRepository
                    .existsByTenDanhMucIgnoreCaseAndDanhMucCha_MaDanhMucAndMaDanhMucNot(
                            tenDanhMuc, danhMucChaDB.getMaDanhMuc(), maDanhMuc);
        }

        if (trungTen) {
            throw new RuntimeException("Tên danh mục đã tồn tại trong cùng cấp");
        }

        // 7. Cập nhật thông tin
        danhMucDB.setTenDanhMuc(tenDanhMuc);
        danhMucDB.setCapDanhMuc(capDanhMuc);
        danhMucDB.setDanhMucCha(danhMucChaDB);
        danhMucDB.setMoTa(danhMuc.getMoTa());
        danhMucDB.setTrangThai(danhMuc.getTrangThai());

        // 8. Lưu thay đổi
        return danhMucRepository.save(danhMucDB);
    }

    @Transactional
    public void xoaDanhMuc(Integer maDanhMuc) {
        DanhMuc danhMucDB = danhMucRepository.findById(maDanhMuc)
                .orElseThrow(() -> new RuntimeException("Danh mục không tồn tại"));
        if (!danhMucDB.getDanhMucCon().isEmpty()) {
            throw new RuntimeException(
                    "Không thể xóa danh mục đang có danh mục con");
        }
        if (!danhMucDB.getSanPhams().isEmpty()) {
            throw new RuntimeException(
                    "Không thể xóa danh mục đang chứa sản phẩm");
        }
        danhMucRepository.delete(danhMucDB);
    }
}
