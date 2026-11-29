import React from 'react';

export default function LoadingSpinner({ text = 'Loading...', size = 36 }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 0',
        gap: 12,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          border: '4px solid #e0e0e0',
          borderTopColor: '#007bff',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      {text && <p style={{ color: '#666', fontSize: '0.9rem', margin: 0 }}>{text}</p>}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}