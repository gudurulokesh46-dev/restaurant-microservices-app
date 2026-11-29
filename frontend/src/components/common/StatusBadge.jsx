import React from 'react';

const STATUS_CONFIG = {
  PENDING: { bg: '#6c757d', color: '#fff' },
  PREPARING: { bg: '#ffc107', color: '#212529' },
  READY: { bg: '#28a745', color: '#fff' },
  DELIVERED: { bg: '#17a2b8', color: '#fff' },
  SERVED: { bg: '#007bff', color: '#fff' },
  CONFIRMED: { bg: '#28a745', color: '#fff' },
  CANCELLED: { bg: '#dc3545', color: '#fff' },
  COMPLETED: { bg: '#28a745', color: '#fff' },
};

const DEFAULT_CONFIG = { bg: '#6c757d', color: '#fff' };

export default function StatusBadge({ status }) {
  const normalizedStatus = status ? String(status).toUpperCase() : 'UNKNOWN';
  const config = STATUS_CONFIG[normalizedStatus] || DEFAULT_CONFIG;

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: '600',
        color: config.color,
        background: config.bg,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
      }}
    >
      {normalizedStatus}
    </span>
  );
}