package com.restaurant.paymentservice.dto;

public class CreatePaymentResponse {

    private Long paymentId;
    private Long orderId;
    private String razorpayOrderId;
    private Long amount;        // in paise, as Razorpay Checkout expects
    private String currency;
    private String keyId;       // public key id, safe to send to the frontend

    public CreatePaymentResponse() {}

    public CreatePaymentResponse(Long paymentId, Long orderId, String razorpayOrderId,
                                 Long amount, String currency, String keyId) {
        this.paymentId = paymentId;
        this.orderId = orderId;
        this.razorpayOrderId = razorpayOrderId;
        this.amount = amount;
        this.currency = currency;
        this.keyId = keyId;
    }

    public Long getPaymentId() { return paymentId; }
    public void setPaymentId(Long paymentId) { this.paymentId = paymentId; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public void setRazorpayOrderId(String razorpayOrderId) { this.razorpayOrderId = razorpayOrderId; }
    public Long getAmount() { return amount; }
    public void setAmount(Long amount) { this.amount = amount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getKeyId() { return keyId; }
    public void setKeyId(String keyId) { this.keyId = keyId; }
}