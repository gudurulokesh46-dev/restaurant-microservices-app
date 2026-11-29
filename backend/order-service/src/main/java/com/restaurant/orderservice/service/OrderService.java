package com.restaurant.orderservice.service;

import com.restaurant.orderservice.dto.*;
import com.restaurant.orderservice.entity.Order;
import com.restaurant.orderservice.entity.OrderItem;
import com.restaurant.orderservice.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private RestTemplate restTemplate;

    private static final String MENU_SERVICE_URL = "http://menu-service/api/menu";

    private static final String UNPAID = "UNPAID";
    private static final String PAID = "PAID";

    // Statuses that only make sense after the customer has paid.
    private static final List<String> KITCHEN_STATUSES =
            Arrays.asList("PREPARING", "READY", "SERVED", "COMPLETED");

    /** userId comes from the login token, never from the request body. */
    public OrderResponse createOrder(OrderRequest request, Long userId) {
        Order order = new Order();
        order.setUserId(userId);
        order.setStatus("PENDING");
        order.setPaymentStatus(UNPAID);

        double total = 0.0;
        for (OrderItemRequest itemReq : request.getItems()) {
            MenuItemDTO menuItem = restTemplate.getForObject(
                    MENU_SERVICE_URL + "/" + itemReq.getMenuItemId(), MenuItemDTO.class);

            if (menuItem == null) continue;

            OrderItem orderItem = new OrderItem(
                    order, menuItem.getId(), menuItem.getName(), menuItem.getPrice(), itemReq.getQuantity());
            order.addItem(orderItem);

            total += menuItem.getPrice() * itemReq.getQuantity();
        }
        order.setTotalAmount(total);

        Order saved = orderRepository.save(order);
        return new OrderResponse(saved);
    }

    /** Owner or staff only. */
    public OrderResponse getOrderById(Long orderId, Long requesterId, boolean staff) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found: " + orderId));

        if (!staff && !requesterId.equals(order.getUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This order does not belong to you");
        }
        return new OrderResponse(order);
    }

    public List<OrderResponse> getOrdersByUser(Long userId) {
        return orderRepository.findByUserId(userId).stream()
                .map(OrderResponse::new)
                .collect(Collectors.toList());
    }

    /** Admin overview: every order, newest first. */
    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAll().stream()
                .sorted((a, b) -> b.getId().compareTo(a.getId()))
                .map(OrderResponse::new)
                .collect(Collectors.toList());
    }

    /** Kitchen queue: only orders that are paid and not finished. */
    public List<OrderResponse> getActiveOrders() {
        List<String> activeStatuses = Arrays.asList("PENDING", "PREPARING", "READY");
        return orderRepository.findByStatusIn(activeStatuses).stream()
                .filter(o -> PAID.equals(o.getPaymentStatus()))
                .map(OrderResponse::new)
                .collect(Collectors.toList());
    }

    /** Called by payment-service once a payment is confirmed. Safe to call twice. */
    public OrderResponse markPaid(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found: " + orderId));
        order.setPaymentStatus(PAID);
        return new OrderResponse(orderRepository.save(order));
    }

    public OrderResponse updateStatus(Long orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found: " + orderId));

        if (KITCHEN_STATUSES.contains(status) && !PAID.equals(order.getPaymentStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is not paid yet");
        }

        order.setStatus(status);
        return new OrderResponse(orderRepository.save(order));
    }
}