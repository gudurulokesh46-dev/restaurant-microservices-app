import api from "./api";

/**
 * Check table availability for a specific date, time slot, and guest count
 * @param {string} date - Date string in YYYY-MM-DD format
 * @param {string} time - Time string in HH:mm format
 * @param {number} [partySize] - Number of guests (optional)
 */
export const checkAvailability = async (date, time, partySize) => {
  const params = { date, time };
  if (partySize) params.partySize = partySize;

  const response = await api.get("/bookings/availability", { params });
  return response.data;
};

/**
 * Create a new table reservation booking
 * @param {Object} bookingData - { date, time, partySize, specialRequests, customerName, phone }
 */
export const createBooking = async (bookingData) => {
  const response = await api.post("/bookings", bookingData);
  return response.data;
};

/**
 * Fetch booking history for a specific customer
 * @param {string|number} userId - User ID or customer identifier
 */
export const getMyBookings = async (userId) => {
  const response = await api.get(`/bookings/user/${userId}`);
  return Array.isArray(response.data)
    ? response.data
    : response.data?.content || response.data?.data || [];
};

/**
 * Fetch all bookings across the restaurant (Admin / Staff view)
 */
export const getAllBookings = async () => {
  const response = await api.get("/bookings");
  return Array.isArray(response.data)
    ? response.data
    : response.data?.content || response.data?.data || [];
};

/**
 * Update reservation status (e.g., CONFIRMED, CANCELLED, COMPLETED)
 * @param {string|number} bookingId - Reservation ID
 * @param {string} status - New status string
 */
export const updateBookingStatus = async (bookingId, status) => {
  const response = await api.put(`/bookings/${bookingId}/status`, { status });
  return response.data;
};

/**
 * Cancel a user booking
 * @param {string|number} bookingId - Reservation ID
 */
export const cancelBooking = async (bookingId) => {
  const response = await api.delete(`/bookings/${bookingId}`);
  return response.data;
};