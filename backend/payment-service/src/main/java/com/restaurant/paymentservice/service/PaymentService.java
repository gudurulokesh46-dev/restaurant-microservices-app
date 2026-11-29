package com.restaurant.paymentservice.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import com.restaurant.paymentservice.dto.CreatePaymentResponse;
import com.restaurant.paymentservice.dto.OrderResponse;
import com.restaurant.paymentservice.dto.UpiPaymentResponse;
import com.restaurant.paymentservice.dto.VerifyPaymentRequest;
import com.restaurant.paymentservice.exception.PaymentException;
import com.restaurant.paymentservice.model.Payment;
import com.restaurant.paymentservice.repository.PaymentRepository;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private static final Pattern UPI_REFERENCE = Pattern.compile("^[A-Za-z0-9]{8,30}$");

    private final PaymentRepository paymentRepository;
    private final RazorpayService razorpayService;
    private final RestTemplate restTemplate;
    private final String orderServiceUrl;
    private final String upiId;
    private final String upiPayeeName;
    private final String internalApiKey;

    public PaymentService(PaymentRepository paymentRepository,
                          RazorpayService razorpayService,
                          RestTemplate restTemplate,
                          @Value("${order.service.url}") String orderServiceUrl,
                          @Value("${upi.id}") String upiId,
                          @Value("${upi.payee-name}") String upiPayeeName,
                          @Value("${internal.api-key}") String internalApiKey) {
        this.paymentRepository = paymentRepository;
        this.razorpayService = razorpayService;
        this.restTemplate = restTemplate;
        this.orderServiceUrl = orderServiceUrl;
        this.upiId = upiId;
        this.upiPayeeName = upiPayeeName;
        this.internalApiKey = internalApiKey;
    }

    // ======================= Razorpay =======================

    /** Step 1: frontend calls this, then opens Razorpay Checkout with the response. */
    @Transactional
    public CreatePaymentResponse createPayment(Long orderId, Long userId, String bearerToken) {
        OrderResponse order = fetchOrder(orderId, bearerToken);
        checkOrderPayable(order, orderId, userId);

        long paise = razorpayService.toPaise(order.getTotalAmount());
        String razorpayOrderId = razorpayService.createOrder(paise, "order_" + orderId);

        Payment payment = new Payment();
        payment.setOrderId(orderId);
        payment.setUserId(userId);
        payment.setAmount(order.getTotalAmount());
        payment.setCurrency(razorpayService.getCurrency());
        payment.setMethod(Payment.Method.RAZORPAY);
        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setStatus(Payment.Status.CREATED);
        payment = paymentRepository.save(payment);

        return new CreatePaymentResponse(payment.getId(), orderId, razorpayOrderId,
                paise, payment.getCurrency(), razorpayService.getKeyId());
    }

    /** Step 2: after Razorpay Checkout succeeds, frontend sends the 3 values back here. */
    @Transactional
    public Payment verifyPayment(VerifyPaymentRequest req, Long userId, String bearerToken) {
        Payment payment = paymentRepository.findByRazorpayOrderId(req.getRazorpayOrderId())
                .orElseThrow(() -> new PaymentException("Payment not found", HttpStatus.NOT_FOUND));

        if (!payment.getUserId().equals(userId)) {
            throw new PaymentException("This payment does not belong to you", HttpStatus.FORBIDDEN);
        }
        if (payment.getStatus() == Payment.Status.PAID) {
            markOrderPaid(payment.getOrderId()); // retry in case the first call failed
            return payment; // idempotent
        }

        boolean ok = razorpayService.verifySignature(
                req.getRazorpayOrderId(), req.getRazorpayPaymentId(), req.getRazorpaySignature());

        payment.setRazorpayPaymentId(req.getRazorpayPaymentId());
        payment.setRazorpaySignature(req.getRazorpaySignature());

        if (!ok) {
            payment.setStatus(Payment.Status.FAILED);
            paymentRepository.save(payment);
            throw new PaymentException("Payment verification failed");
        }

        payment.setStatus(Payment.Status.PAID);
        Payment saved = paymentRepository.save(payment);

        // Tell order-service so the kitchen can see the order.
        markOrderPaid(saved.getOrderId());
        return saved;
    }

    // ======================= UPI QR =======================

    /** Customer picks "Pay by QR": create (or reuse) a pending UPI payment and return the UPI link. */
    @Transactional
    public UpiPaymentResponse startUpiPayment(Long orderId, Long userId, String bearerToken) {
        OrderResponse order = fetchOrder(orderId, bearerToken);
        checkOrderPayable(order, orderId, userId);

        Payment payment = paymentRepository
                .findFirstByOrderIdAndMethodAndStatusOrderByIdDesc(
                        orderId, Payment.Method.UPI_QR, Payment.Status.CREATED)
                .orElseGet(Payment::new);

        // The amount always comes from the order, never from the browser.
        BigDecimal amount = order.getTotalAmount().setScale(2, RoundingMode.HALF_UP);

        payment.setOrderId(orderId);
        payment.setUserId(userId);
        payment.setAmount(amount);
        payment.setCurrency("INR");
        payment.setMethod(Payment.Method.UPI_QR);
        payment.setStatus(Payment.Status.CREATED);
        payment = paymentRepository.save(payment);

        return new UpiPaymentResponse(payment.getId(), orderId, amount, "INR",
                upiId, upiPayeeName, buildUpiUrl(amount, orderId));
    }

    /** Customer says "I have paid" and gives the UPI transaction id. Admin must still confirm. */
    @Transactional
    public Payment submitUpiReference(Long paymentId, String reference, Long userId) {
        Payment payment = findOrThrow(paymentId);
        requireUpi(payment);

        if (!payment.getUserId().equals(userId)) {
            throw new PaymentException("This payment does not belong to you", HttpStatus.FORBIDDEN);
        }
        if (payment.getStatus() != Payment.Status.CREATED) {
            throw new PaymentException("This payment was already submitted", HttpStatus.CONFLICT);
        }

        String ref = reference == null ? "" : reference.trim().toUpperCase();
        if (!UPI_REFERENCE.matcher(ref).matches()) {
            throw new PaymentException("Enter a valid UPI transaction ID (letters and numbers only)");
        }
        if (paymentRepository.existsByUpiReference(ref)) {
            throw new PaymentException("This transaction ID was already used", HttpStatus.CONFLICT);
        }

        payment.setUpiReference(ref);
        payment.setStatus(Payment.Status.VERIFYING);
        return paymentRepository.save(payment);
    }

    // ======================= Admin =======================

    public List<Payment> getAllPayments() {
        return paymentRepository.findAllByOrderByCreatedAtDesc();
    }

    /** Admin has checked the bank / UPI app and found the money. */
    @Transactional
    public Payment confirmUpiPayment(Long paymentId) {
        Payment payment = findOrThrow(paymentId);
        requireUpi(payment);

        if (payment.getStatus() == Payment.Status.PAID) {
            markOrderPaid(payment.getOrderId()); // retry in case the first call failed
            return payment; // idempotent
        }
        if (payment.getStatus() == Payment.Status.FAILED) {
            throw new PaymentException("This payment was rejected", HttpStatus.CONFLICT);
        }
        if (paymentRepository.existsByOrderIdAndStatus(payment.getOrderId(), Payment.Status.PAID)) {
            throw new PaymentException("This order is already paid", HttpStatus.CONFLICT);
        }

        payment.setStatus(Payment.Status.PAID);
        Payment saved = paymentRepository.save(payment);

        // Tell order-service so the kitchen can see the order.
        markOrderPaid(saved.getOrderId());
        return saved;
    }

    /** Admin did not find the money. */
    @Transactional
    public Payment rejectUpiPayment(Long paymentId) {
        Payment payment = findOrThrow(paymentId);
        requireUpi(payment);

        if (payment.getStatus() == Payment.Status.PAID) {
            throw new PaymentException("This payment is already confirmed", HttpStatus.CONFLICT);
        }

        payment.setStatus(Payment.Status.FAILED);
        return paymentRepository.save(payment);
    }

    // ======================= Shared =======================

    public List<Payment> getPaymentsForOrder(Long orderId) {
        return paymentRepository.findByOrderId(orderId);
    }

    private void checkOrderPayable(OrderResponse order, Long orderId, Long userId) {
        if (order.getUserId() != null && !order.getUserId().equals(userId)) {
            throw new PaymentException("This order does not belong to you", HttpStatus.FORBIDDEN);
        }
        if (paymentRepository.existsByOrderIdAndStatus(orderId, Payment.Status.PAID)) {
            throw new PaymentException("This order is already paid", HttpStatus.CONFLICT);
        }
        if (paymentRepository.existsByOrderIdAndStatus(orderId, Payment.Status.VERIFYING)) {
            throw new PaymentException("A payment for this order is waiting for confirmation", HttpStatus.CONFLICT);
        }
        if (order.getTotalAmount() == null || order.getTotalAmount().signum() <= 0) {
            throw new PaymentException("Order amount is invalid");
        }
    }

    private Payment findOrThrow(Long paymentId) {
        return paymentRepository.findById(paymentId)
                .orElseThrow(() -> new PaymentException("Payment not found", HttpStatus.NOT_FOUND));
    }

    private void requireUpi(Payment payment) {
        if (payment.getMethod() != Payment.Method.UPI_QR) {
            throw new PaymentException("This is not a UPI QR payment");
        }
    }

    private String buildUpiUrl(BigDecimal amount, Long orderId) {
        return "upi://pay?pa=" + upiId
                + "&pn=" + encode(upiPayeeName)
                + "&am=" + amount.setScale(2, RoundingMode.HALF_UP).toPlainString()
                + "&cu=INR"
                + "&tn=" + encode("Order " + orderId);
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    // ---- calls to order-service ----

    private OrderResponse fetchOrder(Long orderId, String bearerToken) {
        try {
            var res = restTemplate.exchange(
                    orderServiceUrl + "/api/orders/" + orderId,
                    HttpMethod.GET,
                    new HttpEntity<>(authHeaders(bearerToken)),
                    OrderResponse.class);
            if (res.getBody() == null) {
                throw new PaymentException("Order not found", HttpStatus.NOT_FOUND);
            }
            return res.getBody();
        } catch (HttpClientErrorException.NotFound e) {
            throw new PaymentException("Order not found", HttpStatus.NOT_FOUND);
        } catch (HttpClientErrorException e) {
            throw new PaymentException("Could not read order: " + e.getStatusCode(), HttpStatus.BAD_GATEWAY);
        } catch (RestClientException e) {
            throw new PaymentException("Order service is not reachable", HttpStatus.BAD_GATEWAY);
        }
    }

    /**
     * Marks the order as paid in order-service. The money is already recorded as PAID here,
     * so a failure is logged and not thrown; the next verify/confirm call retries it.
     */
    private void markOrderPaid(Long orderId) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("X-Internal-Key", internalApiKey);
            restTemplate.exchange(
                    orderServiceUrl + "/api/orders/" + orderId + "/mark-paid",
                    HttpMethod.POST,
                    new HttpEntity<>(headers),
                    Void.class);
        } catch (RestClientException e) {
            log.error("Payment saved but order {} could not be marked paid: {}", orderId, e.getMessage());
        }
    }

    private HttpHeaders authHeaders(String bearerToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.AUTHORIZATION, "Bearer " + bearerToken);
        return headers;
    }
}