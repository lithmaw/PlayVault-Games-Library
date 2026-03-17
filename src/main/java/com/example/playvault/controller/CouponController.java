package com.example.playvault.controller;

import com.example.playvault.model.CouponModel;
import com.example.playvault.service.CouponService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/coupons")
@CrossOrigin(origins = "http://localhost:3000")
public class CouponController {

    @Autowired
    private CouponService service;

    // ── GET /api/coupons/getCoupons ──────────────────────────────────────
    @GetMapping("/getCoupons")
    public List<CouponModel> getCoupons() {
        return service.getAllCoupons();
    }

    // ── GET /api/coupons/validate/{code} ────────────────────────────────
    // Handy for the checkout flow: returns the coupon if valid, 404 if not.
    @GetMapping("/validate/{code}")
    public ResponseEntity<CouponModel> validate(@PathVariable String code) {
        return service.getCouponByCode(code)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ── POST /api/coupons/addCoupon ──────────────────────────────────────
    @PostMapping("/addCoupon")
    public ResponseEntity<?> addCoupon(@RequestBody CouponModel coupon) {
        try {
            CouponModel created = service.addCoupon(coupon);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", ex.getMessage()));
        }
    }

    // ── PUT /api/coupons/updateCoupon/{id} ───────────────────────────────
    @PutMapping("/updateCoupon/{id}")
    public ResponseEntity<?> updateCoupon(
            @PathVariable Integer id,
            @RequestBody CouponModel coupon) {
        try {
            return service.updateCoupon(id, coupon)
                    .map(ResponseEntity::ok)
                    .orElse(ResponseEntity.notFound().build());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", ex.getMessage()));
        }
    }

    // ── DELETE /api/coupons/deleteCoupon/{id} ────────────────────────────
    @DeleteMapping("/deleteCoupon/{id}")
    public ResponseEntity<Void> deleteCoupon(@PathVariable Integer id) {
        boolean deleted = service.deleteCoupon(id);
        return deleted
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
