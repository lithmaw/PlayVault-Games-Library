package com.example.playvault.service;

import com.example.playvault.model.CouponModel;
import com.example.playvault.repository.CouponRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class CouponService {

    @Autowired
    private CouponRepository repository;

    // ── GET all ─────────────────────────────────────────────────────────
    public List<CouponModel> getAllCoupons() {
        return repository.findAll();
    }

    // ── GET by code (used by checkout to validate a coupon) ─────────────
    public Optional<CouponModel> getCouponByCode(String code) {
        return repository.findByCode(code.toUpperCase());
    }

    // ── POST ────────────────────────────────────────────────────────────
    public CouponModel addCoupon(CouponModel coupon) {
        coupon.setCode(coupon.getCode().toUpperCase().trim());

        if (repository.existsByCode(coupon.getCode())) {
            throw new IllegalArgumentException(
                    "Coupon code \"" + coupon.getCode() + "\" already exists.");
        }

        if (coupon.getDiscount() <= 0 || coupon.getDiscount() > 100) {
            throw new IllegalArgumentException("Discount must be between 1 and 100.");
        }

        return repository.save(coupon);
    }

    // ── PUT ─────────────────────────────────────────────────────────────
    public Optional<CouponModel> updateCoupon(Integer id, CouponModel updated) {
        return repository.findById(id).map(existing -> {
            String newCode = updated.getCode().toUpperCase().trim();

            // Allow same code on same record; reject if another record owns it
            if (!existing.getCode().equals(newCode) && repository.existsByCode(newCode)) {
                throw new IllegalArgumentException(
                        "Coupon code \"" + newCode + "\" already exists.");
            }

            existing.setCode(newCode);
            existing.setDiscount(updated.getDiscount());
            existing.setScope(updated.getScope());
            existing.setScopeValue(updated.getScopeValue());
            existing.setExpiresAt(updated.getExpiresAt());
            existing.setMaxUses(updated.getMaxUses());
            existing.setDescription(updated.getDescription());

            return repository.save(existing);
        });
    }

    // ── DELETE ──────────────────────────────────────────────────────────
    public boolean deleteCoupon(Integer id) {
        if (!repository.existsById(id)) return false;
        repository.deleteById(id);
        return true;
    }
}
