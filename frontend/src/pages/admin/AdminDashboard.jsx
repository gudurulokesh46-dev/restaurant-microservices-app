import React, { useEffect, useState } from 'react';
import { getAllOrders } from '../../services/orderService';
import { getAllMenuItems } from '../../services/menuService';
import { getAllBookings } from '../../services/bookingService';
import { ORDER_STATUS } from '../../utils/constants';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ACTIVE_STATUSES = [ORDER_STATUS.PENDING, ORDER_STATUS.PREPARING, ORDER_STATUS.READY];

// Value of one order: use the stored total, otherwise sum its items
const getOrderValue = (order) => {
  const stored = Number(order.totalAmount ?? order.total);
  if (Number.isFinite(stored) && stored > 0) return stored;

  const items = Array.isArray(order.items) ? order.items : [];
  return items.reduce((sum, item) => {
    const price = Number(item.price ?? item.menuItem?.price) || 0;
    const quantity = Number(item.quantity) || 1;
    return sum + price * quantity;
  }, 0);
};

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeOrders: 0,
    revenue: 0,
    menuItemCount: 0,
    bookingCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    Promise.allSettled([getAllOrders(), getAllMenuItems(), getAllBookings()]).then(
      ([ordersResult, menuResult, bookingsResult]) => {
        if (!isMounted) return;

        const toList = (result) =>
          result.status === 'fulfilled' && Array.isArray(result.value) ? result.value : [];

        const orders = toList(ordersResult);
        const menuItems = toList(menuResult);
        const bookings = toList(bookingsResult);

        // Cancelled orders don't count as revenue
        const revenue = orders
          .filter((o) => String(o.status).toUpperCase() !== ORDER_STATUS.CANCELLED)
          .reduce((sum, o) => sum + getOrderValue(o), 0);

        const activeOrders = orders.filter((o) =>
          ACTIVE_STATUSES.includes(String(o.status).toUpperCase())
        ).length;

        setStats({
          totalOrders: orders.length,
          activeOrders,
          revenue,
          menuItemCount: menuItems.length,
          bookingCount: bookings.length,
        });

        // Tell the admin which sections failed instead of silently showing 0
        const failed = [];
        if (ordersResult.status === 'rejected') failed.push('orders');
        if (menuResult.status === 'rejected') failed.push('menu');
        if (bookingsResult.status === 'rejected') failed.push('bookings');

        if (failed.length > 0) {
          console.error('Dashboard load failures:', { ordersResult, menuResult, bookingsResult });
          setError(`Could not load: ${failed.join(', ')}. Those numbers show 0. Please refresh.`);
        }

        setLoading(false);
      }
    );

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard metrics..." />;

  const cards = [
    { label: 'Total Orders', value: stats.totalOrders, color: '#6f42c1' },
    { label: 'Active Orders', value: stats.activeOrders, color: '#007bff' },
    { label: 'Revenue', value: `₹${stats.revenue.toFixed(2)}`, color: '#28a745' },
    { label: 'Menu Items', value: stats.menuItemCount, color: '#17a2b8' },
    { label: 'Bookings', value: stats.bookingCount, color: '#ffc107' },
  ];

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: 24, fontSize: '1.6rem', color: '#222' }}>
        Dashboard Overview
      </h2>

      {error && (
        <div
          style={{
            color: '#dc3545',
            backgroundColor: '#f8d7da',
            border: '1px solid #f5c6cb',
            padding: '12px 16px',
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 20,
        }}
      >
        {cards.map((c) => (
          <div
            key={c.label}
            style={{
              border: '1px solid #e0e0e0',
              borderRadius: 8,
              padding: '20px 16px',
              backgroundColor: '#fff',
              boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
              borderLeft: `4px solid ${c.color}`,
            }}
          >
            <div style={{ fontSize: 26, fontWeight: '700', color: '#111', marginBottom: 4 }}>
              {c.value}
            </div>
            <div style={{ color: '#666', fontSize: '0.9rem', fontWeight: '500' }}>
              {c.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}