package com.restaurant.orderservice.dto;

import com.restaurant.orderservice.entity.OrderItem;

public class OrderItemResponse {
    private Long menuItemId;
    private String name;
    private Double price;
    private Integer quantity;

    public OrderItemResponse(OrderItem item) {
        this.menuItemId = item.getMenuItemId();
        this.name = item.getName();
        this.price = item.getPrice();
        this.quantity = item.getQuantity();
    }

    public Long getMenuItemId() { return menuItemId; }
    public String getName() { return name; }
    public Double getPrice() { return price; }
    public Integer getQuantity() { return quantity; }
}