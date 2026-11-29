package com.hotel.bookingservice.service;

import com.hotel.bookingservice.dto.BookingRequest;
import com.hotel.bookingservice.model.Booking;
import com.hotel.bookingservice.repository.BookingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class BookingService {

    @Autowired
    private BookingRepository bookingRepository;

    public Booking createBooking(BookingRequest request, String userEmail) {
        Booking booking = new Booking();
        booking.setUserEmail(userEmail);
        booking.setCustomerName(request.getCustomerName());
        booking.setNumberOfGuests(request.getNumberOfGuests());
        booking.setBookingDate(request.getBookingDate());
        booking.setBookingTime(request.getBookingTime());
        booking.setStatus("PENDING");
        return bookingRepository.save(booking);
    }

    public List<Booking> getMyBookings(String userEmail) {
        return bookingRepository.findByUserEmail(userEmail);
    }

    public List<Booking> getAllBookings() {
        return bookingRepository.findAll();
    }

    public Booking updateStatus(Long id, String status) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        booking.setStatus(status);
        return bookingRepository.save(booking);
    }
}