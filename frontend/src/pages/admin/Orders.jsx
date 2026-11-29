import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { getAllOrders, updateOrderStatus } from '../../services/orderService';
import { ORDER_STATUS } from '../../utils/constants';
import OrderCard from '../../components/layout/OrderCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useSocket } from '../../hooks/useSocket';

const ALL_STATUSES = Object.values(ORDER_STATUS);

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  const fetchOrders = useCallback(async () => {
    try {
      const data = await getAllOrders();
      const list = Array.isArray(data) ? data : [];

      // Newest orders first
      list.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

      setOrders(list);
      setError('');
    } catch (err) {
      console.error('Failed to load orders:', err);
      setError(err?.message || 'Failed to fetch orders. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Real-time refresh on WebSocket updates
  useSocket('/topic/orders', fetchOrders);

  const handleStatusChange = async (orderId, status) => {
    try {
      await updateOrderStatus(orderId, status);
      toast.success(`Order #${orderId} marked ${status}`);
    } catch (err) {
      console.error('Failed to update order status:', err);
      toast.error(err?.message || 'Failed to update order status.');
    } finally {
      await fetchOrders();
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (filter === 'ALL') return true;
    return String(o.status).toUpperCase() === filter;
  });

  if (loading) return <LoadingSpinner text="Loading orders..." />;

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <h2 style={{ margin: 0, color: '#222' }}>Order Management</h2>

        <label style={{ fontSize: '0.9rem', color: '#555' }}>
          Filter by Status:{' '}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{
              padding: '6px 12px',
              borderRadius: 4,
              border: '1px solid #ccc',
              marginLeft: 8,
              fontSize: '0.9rem',
            }}
          >
            <option value="ALL">All Statuses ({orders.length})</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div
          style={{
            color: '#dc3545',
            backgroundColor: '#f8d7da',
            padding: '10px 14px',
            borderRadius: 6,
            marginBottom: 16,
          }}
        >
          {error}
        </div>
      )}

      {filteredOrders.length === 0 && !error ? (
        <p style={{ color: '#666', fontStyle: 'italic', marginTop: 20 }}>
          No orders found matching status &quot;{filter}&quot;.
        </p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 20,
          }}
        >
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              action={
                <div style={{ marginTop: 8 }}>
                  <label
                    style={{
                      fontSize: '0.8rem',
                      color: '#666',
                      display: 'block',
                      marginBottom: 4,
                    }}
                  >
                    Change Status:
                  </label>
                  <select
                    value={String(order.status || '').toUpperCase()}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: 4,
                      border: '1px solid #007bff',
                      backgroundColor: '#f4f8ff',
                      fontWeight: '600',
                      color: '#0056b3',
                      cursor: 'pointer',
                    }}
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}