import React from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';

const links = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/menu', label: 'Menu Management' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/users', label: 'Users' },
];

export default function AdminLayout() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f9f9f9' }}>
      <aside
        style={{
          width: 220,
          borderRight: '1px solid #e0e0e0',
          padding: 20,
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '1.2rem', color: '#111' }}>
            Admin Portal
          </h3>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                style={({ isActive }) => ({
                  padding: '10px 12px',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  fontSize: '0.9rem',
                  fontWeight: isActive ? '600' : '400',
                  color: isActive ? '#007bff' : '#444',
                  backgroundColor: isActive ? '#e6f0ff' : 'transparent',
                  transition: 'background-color 0.2s',
                })}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div style={{ borderTop: '1px solid #eee', paddingTop: 16 }}>
          <Link
            to="/"
            style={{
              textDecoration: 'none',
              color: '#666',
              fontSize: '0.85rem',
              display: 'inline-block',
            }}
          >
            ← Back to Main Site
          </Link>
        </div>
      </aside>

      <main style={{ flex: 1, padding: 28, backgroundColor: '#ffffff', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}