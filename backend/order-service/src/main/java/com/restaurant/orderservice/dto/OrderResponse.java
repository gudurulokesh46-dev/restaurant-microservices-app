package com.restaurant.orderservice.dto;

import com.restaurant.orderservice.entity.Order;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

public class OrderResponse {
    private Long id;
    private LocalDateTime orderDate;
    private String status;
    private Double totalAmount;
    private Long userId;
    private List<OrderItemResponse> items;

    public OrderResponse(Order order) {
        this.id = order.getId();
        this.orderDate = order.getOrderDate();
        this.status = order.getStatus();
        this.totalAmount = order.getTotalAmount();
        this.userId = order.getUserId();
        this.items = order.getItems().stream()
                .map(OrderItemResponse::new)
                .collect(Collectors.toList());
    }

    public Long getId() { return id; }
    public LocalDateTime getOrderDate() { return orderDate; }
    public String getStatus() { return status; }
    public Double getTotalAmount() { return totalAmount; }
    public Long getUserId() { return userId; }
    public List<OrderItemResponse> getItems() { return items; }
}