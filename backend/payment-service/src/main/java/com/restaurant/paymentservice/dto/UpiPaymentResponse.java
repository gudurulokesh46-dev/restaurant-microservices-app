package com.restaurant.paymentservice.dto;

import java.math.BigDecimal;

public class UpiPaymentResponse {

    private Long paymentId;
    private Long orderId;
    private BigDecimal amount;   // in rupees
    private String currency;
    private String upiId;
    private String payeeName;
    private String upiUrl;       // the text encoded inside the QR code

    public UpiPaymentResponse() {}

    public UpiPaymentResponse(Long paymentId, Long orderId, BigDecimal amount, String currency,
                              String upiId, String payeeName, String upiUrl) {
        this.paymentId = paymentId;
        this.orderId = orderId;
        this.amount = amount;
        this.currency = currency;
        this.upiId = upiId;
        this.payeeName = payeeName;
        this.upiUrl = upiUrl;
    }

    public Long getPaymentId() { return paymentId; }
    public void setPaymentId(Long paymentId) { this.paymentId = paymentId; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }
    public String getPayeeName() { return payeeName; }
    public void setPayeeName(String payeeName) { this.payeeName = payeeName; }
    public String getUpiUrl() { return upiUrl; }
    public void setUpiUrl(String upiUrl) { this.upiUrl = upiUrl; }
}