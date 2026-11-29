package com.restaurant.paymentservice.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.restaurant.paymentservice.model.Payment;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);

    List<Payment> findByOrderId(Long orderId);

    boolean existsByOrderIdAndStatus(Long orderId, Payment.Status status);

    boolean existsByUpiReference(String upiReference);

    Optional<Payment> findFirstByOrderIdAndMethodAndStatusOrderByIdDesc(
            Long orderId, Payment.Method method, Payment.Status status);

    List<Payment> findAllByOrderByCreatedAtDesc();
}