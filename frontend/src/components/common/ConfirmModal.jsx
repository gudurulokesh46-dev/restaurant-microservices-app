import React, { useEffect } from 'react';

// Usage: <ConfirmModal open={open} message="Delete this item?" onConfirm={...} onCancel={...} />
// Optional: confirmText="Delete" cancelText="Keep"
export default function ConfirmModal({
  open,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
}) {
  // Close modal when pressing the Escape key
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && onCancel) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      onClick={() => onCancel && onCancel()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside the box
        style={{
          background: '#fff',
          padding: 24,
          borderRadius: 8,
          minWidth: 280,
          textAlign: 'center',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}
      >
        <p style={{ marginBottom: 20, fontSize: '1rem', color: '#333' }}>{message}</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button
            onClick={() => onCancel && onCancel()}
            style={{
              padding: '8px 16px',
              borderRadius: 4,
              border: '1px solid #ccc',
              background: '#f5f5f5',
              cursor: 'pointer',
            }}
          >
            {cancelText}
          </button>
          <button
            onClick={() => onConfirm && onConfirm()}
            style={{
              padding: '8px 16px',
              borderRadius: 4,
              border: 'none',
              background: '#dc3545',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}