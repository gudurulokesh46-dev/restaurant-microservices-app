import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { ROLES } from '../../utils/constants';
import { disconnectSocket } from '../../services/socketService';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, clearCart } = useCart();
  const navigate = useNavigate();

  const userRole = user?.role ? String(user.role).toUpperCase() : null;

  const handleLogout = () => {
    clearCart();        // don't leave this customer's cart for the next login
    disconnectSocket(); // close the live-update connection
    logout();
    navigate('/login');
  };

  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        padding: '14px 28px',
        borderBottom: '1px solid #eaeaea',
        backgroundColor: '#ffffff',
        boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
      }}
    >
      <Link
        to="/"
        style={{
          fontSize: '1.25rem',
          fontWeight: '700',
          color: '#333',
          textDecoration: 'none',
          letterSpacing: '1px',
        }}
      >
        Sai Ram Krishna Restaurant
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
        <Link to="/menu" style={linkStyle}>
          Menu
        </Link>

        {userRole === ROLES.CUSTOMER && (
          <>
            <Link to="/cart" style={linkStyle}>
              Cart {cartCount > 0 && <span style={badgeStyle}>{cartCount}</span>}
            </Link>
            <Link to="/orders" style={linkStyle}>
              My Orders
            </Link>
            <Link to="/booking" style={linkStyle}>
              Book a Table
            </Link>
          </>
        )}

        {userRole === ROLES.KITCHEN && (
          <Link to="/kitchen" style={linkStyle}>
            Kitchen
          </Link>
        )}

        {userRole === ROLES.ADMIN && (
          <>
            <Link to="/kitchen" style={linkStyle}>
              Kitchen
            </Link>
            <Link to="/admin" style={linkStyle}>
              Admin
            </Link>
          </>
        )}

        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '0.9rem', color: '#666', fontWeight: '500' }}>
              Hi, {user.name || user.username || 'User'}
            </span>
            <button onClick={handleLogout} style={logoutButtonStyle}>
              Logout
            </button>
          </div>
        ) : (
          <Link to="/login" style={loginButtonStyle}>
            Login
          </Link>
        )}
      </div>
    </nav>
  );
}

// Inline Styles
const linkStyle = {
  textDecoration: 'none',
  color: '#444',
  fontWeight: '500',
  fontSize: '0.95rem',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
};

const badgeStyle = {
  backgroundColor: '#ff4d4f',
  color: '#fff',
  borderRadius: '10px',
  padding: '2px 8px',
  fontSize: '0.75rem',
  fontWeight: 'bold',
};

const logoutButtonStyle = {
  padding: '6px 14px',
  borderRadius: '4px',
  border: '1px solid #dc3545',
  backgroundColor: 'transparent',
  color: '#dc3545',
  cursor: 'pointer',
  fontSize: '0.85rem',
  fontWeight: '600',
};

const loginButtonStyle = {
  ...linkStyle,
  padding: '6px 16px',
  borderRadius: '4px',
  backgroundColor: '#007bff',
  color: '#fff',
};