import React from 'react';
import StatusBadge from '../common/StatusBadge';

// Reusable order summary card, used in OrderHistory, KitchenDashboard and Admin Orders
export default function OrderCard({ order, action }) {
  if (!order) return null;

  const total = Number(order.totalAmount ?? order.total) || 0;
  const items = Array.isArray(order.items) ? order.items : [];

  // Backend sends orderDate (order_date column); fall back to createdAt
  const rawDate = order.orderDate || order.createdAt;
  const parsedDate = rawDate ? new Date(rawDate) : null;
  const formattedDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleString()
      : null;

  return (
    <div
      style={{
        border: '1px solid #e0e0e0',
        borderRadius: 8,
        padding: 16,
        backgroundColor: '#fff',
        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong style={{ fontSize: '1rem', color: '#333' }}>
            Order #{order.id ?? order.orderId}
          </strong>
          {formattedDate && (
            <div style={{ fontSize: '0.75rem', color: '#888', marginTop: 2 }}>
              {formattedDate}
            </div>
          )}
        </div>
        <StatusBadge status={order.status} />
      </div>

      {items.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: 20, color: '#555', fontSize: '0.9rem' }}>
          {items.map((item, idx) => {
            const itemName =
              item.name ||
              item.menuItem?.name ||
              `Item #${item.menuItemId || idx + 1}`;
            const quantity = Number(item.quantity) || 1;
            const price = Number(item.price ?? item.menuItem?.price) || 0;

            return (
              <li key={item.id ?? idx} style={{ marginBottom: 4 }}>
                {itemName} × {quantity}
                {price > 0 && (
                  <span style={{ color: '#888', fontSize: '0.85rem', marginLeft: 6 }}>
                    (₹{(price * quantity).toFixed(2)})
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {total > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 'bold',
            borderTop: '1px solid #f0f0f0',
            paddingTop: 8,
          }}
        >
          <span>Total:</span>
          <span>₹{total.toFixed(2)}</span>
        </div>
      )}

      {action && <div style={{ marginTop: 4 }}>{action}</div>}
    </div>
  );
}