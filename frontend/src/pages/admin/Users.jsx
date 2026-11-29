import React, { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { getAllUsers, updateUserRole, deleteUser } from "../../services/userService";
import { ROLES, normalizeRole } from "../../utils/constants";
import { useAuth } from "../../hooks/useAuth";
import ConfirmModal from "../../components/common/ConfirmModal";
import LoadingSpinner from "../../components/common/LoadingSpinner";

const ALL_ROLES = Object.values(ROLES);

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const isSelf = (u) =>
    (currentUser?.id != null && String(u.id) === String(currentUser.id)) ||
    (currentUser?.email && u.email === currentUser.email);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await getAllUsers();
      setUsers(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      console.error("Failed to load users:", err);
      setError(err?.message || "Failed to fetch users. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId, newRole) => {
    setActionLoading(true);
    try {
      await updateUserRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      toast.success("Role updated");
    } catch (err) {
      console.error("Failed to update user role:", err);
      toast.error(err?.message || "Failed to update role.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (deleteTarget == null) return;
    setActionLoading(true);
    try {
      await deleteUser(deleteTarget);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget));
      toast.success("User deleted");
    } catch (err) {
      console.error("Failed to delete user:", err);
      toast.error(err?.message || "Failed to delete user.");
    } finally {
      setDeleteTarget(null);
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading users..." />;

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0, color: "#222" }}>User Management</h2>
        <span style={{ fontSize: "0.9rem", color: "#666" }}>Total Users: {users.length}</span>
      </div>

      {error && (
        <div style={{ color: "#dc3545", backgroundColor: "#f8d7da", padding: "10px 14px", borderRadius: "6px", marginBottom: "16px" }}>
          {error}
        </div>
      )}

      {users.length === 0 && !error ? (
        <p style={{ color: "#666", fontStyle: "italic" }}>No registered users found.</p>
      ) : (
        <div style={{ overflowX: "auto", border: "1px solid #eee", borderRadius: "8px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "600px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #dee2e6", textAlign: "left" }}>
                <th style={{ padding: "12px 16px" }}>Name</th>
                <th style={{ padding: "12px 16px" }}>Email</th>
                <th style={{ padding: "12px 16px" }}>Role</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = isSelf(u);
                const roleValue = String(normalizeRole(u.role)).toUpperCase();

                return (
                  <tr key={u.id} style={{ borderBottom: "1px solid #e9ecef" }}>
                    <td style={{ padding: "12px 16px", fontWeight: "500" }}>
                      {u.name || "N/A"}
                      {self && <span style={{ marginLeft: 8, fontSize: "0.75rem", color: "#007bff" }}>(you)</span>}
                    </td>
                    <td style={{ padding: "12px 16px", color: "#555" }}>{u.email}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <select
                        value={ALL_ROLES.includes(roleValue) ? roleValue : ""}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        disabled={actionLoading || self}
                        title={self ? "You can't change your own role" : ""}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "4px",
                          border: "1px solid #ced4da",
                          backgroundColor: "#fff",
                          cursor: self ? "not-allowed" : "pointer",
                        }}
                      >
                        {!ALL_ROLES.includes(roleValue) && (
                          <option value="" disabled>
                            Select role...
                          </option>
                        )}
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <button
                        onClick={() => setDeleteTarget(u.id)}
                        disabled={actionLoading || self}
                        title={self ? "You can't delete your own account" : ""}
                        style={{
                          backgroundColor: "#dc3545",
                          color: "#fff",
                          border: "none",
                          padding: "6px 12px",
                          borderRadius: "4px",
                          cursor: self ? "not-allowed" : "pointer",
                          opacity: self ? 0.5 : 1,
                          fontWeight: "500",
                          fontSize: "0.85rem",
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        message="Are you sure you want to delete this user? This action cannot be undone."
        confirmText="Delete"
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}