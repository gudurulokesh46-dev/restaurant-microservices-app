package com.restaurant.paymentservice.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.restaurant.paymentservice.dto.CreatePaymentRequest;
import com.restaurant.paymentservice.dto.CreatePaymentResponse;
import com.restaurant.paymentservice.dto.SubmitUpiRequest;
import com.restaurant.paymentservice.dto.UpiPaymentResponse;
import com.restaurant.paymentservice.dto.VerifyPaymentRequest;
import com.restaurant.paymentservice.model.Payment;
import com.restaurant.paymentservice.security.JwtUtil;
import com.restaurant.paymentservice.service.PaymentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final JwtUtil jwtUtil;

    public PaymentController(PaymentService paymentService, JwtUtil jwtUtil) {
        this.paymentService = paymentService;
        this.jwtUtil = jwtUtil;
    }

    // ---------------- Razorpay ----------------

    @PostMapping("/create")
    public ResponseEntity<CreatePaymentResponse> create(
            @Valid @RequestBody CreatePaymentRequest request,
            @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.substring(7);
        Long userId = jwtUtil.getUserId(token);
        return ResponseEntity.ok(paymentService.createPayment(request.getOrderId(), userId, token));
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verify(
            @Valid @RequestBody VerifyPaymentRequest request,
            @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.substring(7);
        Long userId = jwtUtil.getUserId(token);
        Payment p = paymentService.verifyPayment(request, userId, token);
        return ResponseEntity.ok(Map.of(
                "status", p.getStatus().name(),
                "orderId", p.getOrderId(),
                "paymentId", p.getRazorpayPaymentId()));
    }

    // ---------------- UPI QR (customer) ----------------

    /** Step 1: customer picks "Pay by QR". Returns the UPI link to draw as a QR code. */
    @PostMapping("/upi/start")
    public ResponseEntity<UpiPaymentResponse> startUpi(
            @Valid @RequestBody CreatePaymentRequest request,
            @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.substring(7);
        Long userId = jwtUtil.getUserId(token);
        return ResponseEntity.ok(paymentService.startUpiPayment(request.getOrderId(), userId, token));
    }

    /** Step 2: customer types the UPI transaction id; payment waits for admin confirmation. */
    @PostMapping("/upi/submit")
    public ResponseEntity<Map<String, Object>> submitUpi(
            @Valid @RequestBody SubmitUpiRequest request,
            @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.substring(7);
        Long userId = jwtUtil.getUserId(token);
        Payment p = paymentService.submitUpiReference(request.getPaymentId(), request.getUpiReference(), userId);
        return ResponseEntity.ok(Map.of(
                "status", p.getStatus().name(),
                "orderId", p.getOrderId()));
    }

    /** Customers see only their own payments; admins see all payments for the order. */
    @GetMapping("/order/{orderId}")
    public ResponseEntity<List<Payment>> byOrder(
            @PathVariable Long orderId,
            @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.substring(7);
        List<Payment> payments = paymentService.getPaymentsForOrder(orderId);
        if (!isAdmin(token)) {
            Long userId = jwtUtil.getUserId(token);
            payments = payments.stream().filter(p -> p.getUserId().equals(userId)).toList();
        }
        return ResponseEntity.ok(payments);
    }

    // ---------------- Admin only (see SecurityConfig) ----------------

    @GetMapping("/admin")
    public ResponseEntity<List<Payment>> adminList() {
        return ResponseEntity.ok(paymentService.getAllPayments());
    }

    @PostMapping("/admin/{paymentId}/confirm")
    public ResponseEntity<Payment> confirm(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.confirmUpiPayment(paymentId));
    }

    @PostMapping("/admin/{paymentId}/reject")
    public ResponseEntity<Payment> reject(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.rejectUpiPayment(paymentId));
    }

    private boolean isAdmin(String token) {
        return jwtUtil.getRole(token).toUpperCase().endsWith("ADMIN");
    }
}