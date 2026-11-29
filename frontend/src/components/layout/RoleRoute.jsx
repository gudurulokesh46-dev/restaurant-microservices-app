import React from 'react';
import ProtectedRoute from './ProtectedRoute';

// Usage: <RoleRoute allowedRoles={["ADMIN"]}><AdminDashboard /></RoleRoute>
// Alternative Usage (Route Element): <Route element={<RoleRoute allowedRoles={["ADMIN"]} />}> ... </Route>
export default function RoleRoute({ children, allowedRoles = [] }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      {children}
    </ProtectedRoute>
  );
}