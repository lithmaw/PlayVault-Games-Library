package com.example.playvault.repository;

import com.example.playvault.model.CouponModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CouponRepository extends JpaRepository<CouponModel, Integer> {

    boolean existsByCode(String code);

    Optional<CouponModel> findByCode(String code);
}
