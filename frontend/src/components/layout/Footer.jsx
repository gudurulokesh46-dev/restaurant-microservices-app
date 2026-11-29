import React from 'react';

export default function Footer() {
  return (
    <footer
      style={{
        textAlign: 'center',
        padding: '20px 16px',
        marginTop: 'auto',
        borderTop: '1px solid #eaeaea',
        color: '#666',
        fontSize: '0.85rem',
        background: '#fafafa',
      }}
    >
      <p style={{ margin: 0 }}>
        © {new Date().getFullYear()} Sai Ram Krishna Restaurant. All rights reserved.
      </p>
    </footer>
  );
}