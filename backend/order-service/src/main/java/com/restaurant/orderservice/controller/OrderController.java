package com.restaurant.orderservice.controller;

import com.restaurant.orderservice.dto.*;
import com.restaurant.orderservice.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    // Shared secret between payment-service and order-service (never sent to the browser).
    @Value("${internal.api-key}")
    private String internalApiKey;

    @PostMapping
    public OrderResponse createOrder(@RequestBody OrderRequest request, Authentication auth) {
        return orderService.createOrder(request, currentUserId(auth));
    }

    /** All orders: staff only (admin dashboard). */
    @GetMapping
    public List<OrderResponse> getAllOrders(Authentication auth) {
        requireStaff(auth);
        return orderService.getAllOrders();
    }

    @GetMapping("/{orderId}")
    public OrderResponse getOrder(@PathVariable Long orderId, Authentication auth) {
        return orderService.getOrderById(orderId, currentUserId(auth), isStaff(auth));
    }

    @GetMapping("/user/{userId}")
    public List<OrderResponse> getMyOrders(@PathVariable Long userId, Authentication auth) {
        if (!isStaff(auth) && !currentUserId(auth).equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed");
        }
        return orderService.getOrdersByUser(userId);
    }

    /** Kitchen queue: staff only. */
    @GetMapping("/active")
    public List<OrderResponse> getActiveOrders(Authentication auth) {
        requireStaff(auth);
        return orderService.getActiveOrders();
    }

    /** Changing an order's status: staff only. */
    @PutMapping("/{orderId}/status")
    public OrderResponse updateStatus(@PathVariable Long orderId,
                                      @RequestBody UpdateStatusRequest request,
                                      Authentication auth) {
        requireStaff(auth);
        return orderService.updateStatus(orderId, request.getStatus());
    }

    /** Only payment-service can call this: it must send the X-Internal-Key header. */
    @PostMapping("/{orderId}/mark-paid")
    public OrderResponse markPaid(@PathVariable Long orderId,
                                  @RequestHeader(value = "X-Internal-Key", required = false) String key) {
        boolean allowed = key != null && MessageDigest.isEqual(
                key.getBytes(StandardCharsets.UTF_8),
                internalApiKey.getBytes(StandardCharsets.UTF_8));
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed");
        }
        return orderService.markPaid(orderId);
    }

    // ---------------- helpers ----------------

    private Long currentUserId(Authentication auth) {
        if (auth != null && auth.getDetails() instanceof Long id) {
            return id;
        }
        // Token without a userId (an old login): ask the user to log in again.
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in again");
    }

    private boolean isStaff(Authentication auth) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")
                        || a.getAuthority().equals("ROLE_KITCHEN"));
    }

    private void requireStaff(Authentication auth) {
        if (!isStaff(auth)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Staff only");
        }
    }
}