package com.restaurant.paymentservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class SubmitUpiRequest {

    @NotNull(message = "paymentId is required")
    private Long paymentId;

    @NotBlank(message = "Transaction ID is required")
    private String upiReference;

    public Long getPaymentId() { return paymentId; }
    public void setPaymentId(Long paymentId) { this.paymentId = paymentId; }
    public String getUpiReference() { return upiReference; }
    public void setUpiReference(String upiReference) { this.upiReference = upiReference; }
}