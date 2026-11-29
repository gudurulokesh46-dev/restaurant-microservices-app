package com.restaurant.orderservice.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    /** Errors the controllers and services throw on purpose (401, 403, 404, 409...). */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatus(ResponseStatusException ex,
                                                            HttpServletRequest request) {
        String reason = ex.getReason() == null ? "" : ex.getReason();
        log.warn("{} {} -> {} {}", request.getMethod(), request.getRequestURI(),
                ex.getStatusCode().value(), reason);
        return build(ex.getStatusCode(), reason, request);
    }

    /** A call to another service (for example menu-service) came back with an error. */
    @ExceptionHandler(RestClientResponseException.class)
    public ResponseEntity<Map<String, Object>> handleUpstream(RestClientResponseException ex,
                                                              HttpServletRequest request) {
        log.error("{} {} -> another service answered {} ({})", request.getMethod(),
                request.getRequestURI(), ex.getStatusCode().value(), ex.getMessage());
        return build(HttpStatus.BAD_GATEWAY,
                "A required service rejected the request (status " + ex.getStatusCode().value() + ").",
                request);
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatusCode status, String message,
                                                      HttpServletRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status.value());
        body.put("message", message);
        body.put("path", request.getRequestURI());
        return ResponseEntity.status(status).body(body);
    }
}