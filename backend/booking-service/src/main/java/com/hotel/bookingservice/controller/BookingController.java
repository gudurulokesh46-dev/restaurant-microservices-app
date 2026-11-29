package com.hotel.bookingservice.controller;

import com.hotel.bookingservice.dto.BookingRequest;
import com.hotel.bookingservice.model.Booking;
import com.hotel.bookingservice.service.BookingService;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    @Autowired
    private BookingService bookingService;

    // ✅ CREATE BOOKING
    @PostMapping
    public ResponseEntity<Booking> createBooking(
            @Valid @RequestBody BookingRequest request,
            Authentication authentication) {

        String userEmail = authentication.getName();
        Booking booking = bookingService.createBooking(request, userEmail);
        return ResponseEntity.ok(booking);
    }

    // ✅ GET MY BOOKINGS
    @GetMapping("/my")
    public ResponseEntity<List<Booking>> getMyBookings(Authentication authentication) {

        String userEmail = authentication.getName();
        return ResponseEntity.ok(bookingService.getMyBookings(userEmail));
    }

    // ✅ GET ALL BOOKINGS (ADMIN USE)
    @GetMapping
    public ResponseEntity<List<Booking>> getAllBookings() {

        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    // ✅ UPDATE STATUS
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long id,
            @RequestParam String status) {

        try {
            return ResponseEntity.ok(bookingService.updateStatus(id, status));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}