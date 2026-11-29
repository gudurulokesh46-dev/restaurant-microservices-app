import React, { useEffect, useState, useCallback } from 'react';
import {
  getAllMenuItems,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../../services/menuService';
import { MENU_CATEGORIES } from '../../utils/constants';
import ConfirmModal from '../../components/common/ConfirmModal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const CATEGORY_OPTIONS = MENU_CATEGORIES.filter((c) => c !== 'ALL');
const emptyForm = { name: '', price: '', imageUrl: '', category: CATEGORY_OPTIONS[0], available: true };

export default function MenuManagement() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState('');

  const fetchItems = useCallback(async () => {
    try {
      const data = await getAllMenuItems();
      setItems(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      console.error('Failed to load menu items:', err);
      setError(err?.message || 'Could not load menu items. Please refresh or try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedPrice = parseFloat(form.price);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError('Please enter a valid price greater than 0.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      price: parsedPrice,
      imageUrl: form.imageUrl.trim(),
      category: form.category,
      available: Boolean(form.available),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateMenuItem(editingId, payload);
      } else {
        await addMenuItem(payload);
      }
      resetForm();
      await fetchItems();
    } catch (err) {
      console.error('Failed to save menu item:', err);
      setError(err?.message || 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name || '',
      price: item.price ?? '',
      imageUrl: item.imageUrl || '',
      category: item.category || CATEGORY_OPTIONS[0],
      available: item.available !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteConfirmed = async () => {
    if (deleteTarget == null) return;
    try {
      await deleteMenuItem(deleteTarget);
      await fetchItems();
    } catch (err) {
      console.error('Failed to delete menu item:', err);
      setError(err?.message || 'Failed to delete menu item.');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingSpinner text="Loading menu management..." />;

  // Keep an existing item's category selectable even if it isn't in the standard list
  const categoryChoices = CATEGORY_OPTIONS.includes(form.category)
    ? CATEGORY_OPTIONS
    : [...CATEGORY_OPTIONS, form.category];

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: 20, color: '#222' }}>Menu Management</h2>

      {error && (
        <div style={{ color: '#dc3545', backgroundColor: '#f8d7da', border: '1px solid #f5c6cb', padding: '10px 14px', borderRadius: 6, marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Form Card */}
      <div style={{ backgroundColor: '#fff', border: '1px solid #e0e0e0', borderRadius: 8, padding: 20, marginBottom: 28, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <h4 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', color: '#333' }}>
          {editingId ? 'Edit Menu Item' : 'Add New Menu Item'}
        </h4>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={labelStyle}>
            Name
            <input
              required
              placeholder="Item name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Price (₹)
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="0.00"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              style={{ ...inputStyle, width: 100 }}
            />
          </label>

          <label style={labelStyle}>
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              style={inputStyle}
            >
              {categoryChoices.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Image URL
            <input
              placeholder="https://..."
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              style={{ ...inputStyle, width: 220 }}
            />
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer', paddingBottom: 8 }}>
            <input
              type="checkbox"
              checked={form.available}
              onChange={(e) => setForm({ ...form, available: e.target.checked })}
            />
            Available
          </label>

          <div style={{ display: 'flex', gap: 8, paddingBottom: 2 }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                backgroundColor: editingId ? '#28a745' : '#007bff',
                color: '#fff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: 4,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
                fontWeight: '600',
              }}
            >
              {saving ? 'Saving...' : editingId ? 'Update Item' : 'Add Item'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                style={{
                  backgroundColor: '#6c757d',
                  color: '#fff',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: 4,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Menu Items Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <thead>
            <tr style={{ textAlign: 'left', backgroundColor: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
              <th style={thStyle}>Preview</th>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Category</th>
              <th style={thStyle}>Price</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={tdStyle}>
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div style={{ width: 40, height: 40, backgroundColor: '#f0f0f0', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: '#888' }}>
                      N/A
                    </div>
                  )}
                </td>
                <td style={{ ...tdStyle, fontWeight: '500' }}>{item.name}</td>
                <td style={tdStyle}>{item.category || '—'}</td>
                <td style={tdStyle}>₹{(Number(item.price) || 0).toFixed(2)}</td>
                <td style={tdStyle}>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 4,
                      fontSize: '0.75rem',
                      fontWeight: 'bold',
                      backgroundColor: item.available !== false ? '#d4edda' : '#f8d7da',
                      color: item.available !== false ? '#155724' : '#721c24',
                    }}
                  >
                    {item.available !== false ? 'AVAILABLE' : 'UNAVAILABLE'}
                  </span>
                </td>
                <td style={{ ...tdStyle, textAlign: 'right' }}>
                  <button
                    onClick={() => handleEdit(item)}
                    style={{
                      backgroundColor: '#e6f0ff',
                      color: '#007bff',
                      border: '1px solid #b8daff',
                      padding: '4px 10px',
                      borderRadius: 4,
                      marginRight: 6,
                      cursor: 'pointer',
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setDeleteTarget(item.id)}
                    style={{
                      backgroundColor: '#f8d7da',
                      color: '#dc3545',
                      border: '1px solid #f5c6cb',
                      padding: '4px 10px',
                      borderRadius: 4,
                      cursor: 'pointer',
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: 24, color: '#888' }}>
                  No menu items found. Add one above to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={deleteTarget !== null}
        message="Are you sure you want to delete this menu item?"
        confirmText="Delete"
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

const labelStyle = {
  display: 'flex',
  flexDirection: 'column',
  fontSize: '0.85rem',
  color: '#555',
  gap: 4,
};

const inputStyle = {
  padding: '6px 10px',
  borderRadius: 4,
  border: '1px solid #ccc',
  fontSize: '0.9rem',
};

const thStyle = {
  padding: '12px 16px',
  fontSize: '0.85rem',
  color: '#444',
  fontWeight: '600',
};

const tdStyle = {
  padding: '12px 16px',
  fontSize: '0.9rem',
  color: '#333',
  verticalAlign: 'middle',
};