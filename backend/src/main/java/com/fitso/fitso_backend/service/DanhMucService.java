package com.fitso.fitso_backend.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.fitso.fitso_backend.model.DanhMuc;
import com.fitso.fitso_backend.repository.DanhMucRepository;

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
}
