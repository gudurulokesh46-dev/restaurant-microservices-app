import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { getAllBookings, updateBookingStatus } from '../../services/bookingService';
import { BOOKING_STATUS } from '../../utils/constants';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUSES = Object.values(BOOKING_STATUS);

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchBookings = useCallback(async () => {
    try {
      const data = await getAllBookings();
      const list = Array.isArray(data) ? data : [];

      // Newest bookings first
      list.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

      setBookings(list);
      setError('');
    } catch (err) {
      console.error('Failed to load bookings:', err);
      setError('Could not load bookings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = async (bookingId, status) => {
    setUpdatingId(bookingId);
    try {
      await updateBookingStatus(bookingId, status);
      toast.success(`Booking #${bookingId} marked ${status}`);
    } catch (err) {
      console.error('Failed to update booking status:', err);
      toast.error(err?.message || 'Failed to update booking status.');
    } finally {
      await fetchBookings(); // show the real state from the server
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingSpinner text="Loading table bookings..." />;

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ margin: 0, color: '#222' }}>Table Bookings ({bookings.length})</h2>
        <button onClick={fetchBookings} style={refreshButtonStyle}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div style={{ color: '#dc3545', backgroundColor: '#f8d7da', padding: '12px 16px', borderRadius: 6, marginBottom: 20 }}>
          {error}
        </div>
      )}

      {bookings.length === 0 && !error ? (
        <p style={{ color: '#666', fontStyle: 'italic' }}>No table bookings found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              backgroundColor: '#fff',
              borderRadius: 8,
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
            }}
          >
            <thead>
              <tr style={{ textAlign: 'left', backgroundColor: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
                <th style={thStyle}>ID</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Time</th>
                <th style={thStyle}>Guests</th>
                <th style={thStyle}>Customer</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Change Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b, idx) => {
                const bookingDate = b.date || b.bookingDate || 'N/A';
                const bookingTime = b.time || b.bookingTime || 'N/A';
                const guests = b.partySize ?? b.guests ?? b.guestCount ?? b.numberOfGuests ?? '-';
                const customer = b.customerName || b.userName || b.userEmail || b.userId || 'Guest';
                const status = String(b.status || 'UNKNOWN').toUpperCase();
                const isUpdating = updatingId === b.id;

                return (
                  <tr key={b.id ?? idx} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={tdStyle}>#{b.id}</td>
                    <td style={tdStyle}>{bookingDate}</td>
                    <td style={tdStyle}>{bookingTime}</td>
                    <td style={tdStyle}>{guests}</td>
                    <td style={tdStyle}>
                      <div>{customer}</div>
                      {b.phone && <div style={subTextStyle}>📞 {b.phone}</div>}
                      {b.specialRequests && <div style={subTextStyle}>💬 {b.specialRequests}</div>}
                    </td>
                    <td style={tdStyle}>
                      <span style={getStatusBadgeStyle(status)}>{status}</span>
                    </td>
                    <td style={tdStyle}>
                      <select
                        value={STATUSES.includes(status) ? status : ''}
                        disabled={isUpdating}
                        onChange={(e) => handleStatusChange(b.id, e.target.value)}
                        style={selectStyle}
                      >
                        {!STATUSES.includes(status) && (
                          <option value="" disabled>
                            Select...
                          </option>
                        )}
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const thStyle = {
  padding: '12px 16px',
  fontSize: '0.9rem',
  color: '#444',
  fontWeight: '600',
};

const tdStyle = {
  padding: '12px 16px',
  fontSize: '0.9rem',
  color: '#333',
  verticalAlign: 'top',
};

const subTextStyle = {
  fontSize: '0.78rem',
  color: '#777',
  marginTop: 2,
};

const refreshButtonStyle = {
  padding: '8px 14px',
  backgroundColor: '#f8f9fa',
  border: '1px solid #ced4da',
  borderRadius: 6,
  cursor: 'pointer',
  fontWeight: '600',
  fontSize: '0.85rem',
};

const selectStyle = {
  padding: '6px 10px',
  borderRadius: 4,
  border: '1px solid #ccc',
  fontSize: '0.85rem',
  cursor: 'pointer',
};

const getStatusBadgeStyle = (status) => {
  let bg = '#e2e3e5';
  let color = '#383d41';

  if (status === 'CONFIRMED' || status === 'COMPLETED') {
    bg = '#d4edda';
    color = '#155724';
  } else if (status === 'CANCELLED') {
    bg = '#f8d7da';
    color = '#721c24';
  } else if (status === 'PENDING') {
    bg = '#fff3cd';
    color = '#856404';
  }

  return {
    backgroundColor: bg,
    color,
    padding: '4px 8px',
    borderRadius: 4,
    fontSize: '0.75rem',
    fontWeight: 'bold',
  };
};