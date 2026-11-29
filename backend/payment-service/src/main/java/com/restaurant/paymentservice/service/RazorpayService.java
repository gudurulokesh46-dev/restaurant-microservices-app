package com.restaurant.paymentservice.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import com.restaurant.paymentservice.exception.PaymentException;

@Service
public class RazorpayService {

    public static final String MOCK_ORDER_PREFIX = "order_mock_";

    private final boolean mock;
    private final String keyId;
    private final String keySecret;
    private final String currency;
    private final RazorpayClient client;

    public RazorpayService(@Value("${razorpay.mock:false}") boolean mock,
                           @Value("${razorpay.key-id}") String keyId,
                           @Value("${razorpay.key-secret}") String keySecret,
                           @Value("${razorpay.currency:INR}") String currency) throws RazorpayException {
        this.mock = mock;
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.currency = currency;
        // In mock mode no Razorpay account is needed, so no client is created.
        this.client = mock ? null : new RazorpayClient(keyId, keySecret);
    }

    public boolean isMock() { return mock; }

    public String getKeyId() { return mock ? "rzp_test_mock" : keyId; }

    public String getCurrency() { return currency; }

    /** Razorpay works in the smallest currency unit (paise). */
    public long toPaise(BigDecimal rupees) {
        return rupees.multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).longValue();
    }

    /** Creates an order on Razorpay (or a fake one in mock mode) and returns its id. */
    public String createOrder(long amountInPaise, String receipt) {
        if (mock) {
            return MOCK_ORDER_PREFIX + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        }
        try {
            JSONObject req = new JSONObject();
            req.put("amount", amountInPaise);
            req.put("currency", currency);
            req.put("receipt", receipt);
            Order order = client.orders.create(req);
            return order.get("id");
        } catch (RazorpayException e) {
            throw new PaymentException("Razorpay order creation failed: " + e.getMessage(),
                    HttpStatus.BAD_GATEWAY);
        }
    }

    public boolean verifySignature(String razorpayOrderId, String razorpayPaymentId, String signature) {
        if (mock) {
            // Only fake orders created by this service in mock mode are accepted.
            return razorpayOrderId != null && razorpayOrderId.startsWith(MOCK_ORDER_PREFIX);
        }
        try {
            JSONObject options = new JSONObject();
            options.put("razorpay_order_id", razorpayOrderId);
            options.put("razorpay_payment_id", razorpayPaymentId);
            options.put("razorpay_signature", signature);
            return Utils.verifyPaymentSignature(options, keySecret);
        } catch (RazorpayException e) {
            return false;
        }
    }
}