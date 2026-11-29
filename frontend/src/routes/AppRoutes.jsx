import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "../components/layout/ProtectedRoute";
import RoleRoute from "../components/layout/RoleRoute";
import { ROLES } from "../utils/constants";

// Layouts
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import AdminLayout from "../layouts/AdminLayout";

// Customer Pages
import Home from "../pages/customer/Home";
import Login from "../pages/customer/Login";
import Register from "../pages/customer/Register";
import Menu from "../pages/customer/Menu";
import Cart from "../pages/customer/Cart";
import Checkout from "../pages/customer/Checkout";
import OrderHistory from "../pages/customer/OrderHistory";
import Booking from "../pages/customer/Booking";

// Kitchen Pages
import KitchenDashboard from "../pages/kitchen/KitchenDashboard";

// Admin Pages
import AdminDashboard from "../pages/admin/AdminDashboard";
import MenuManagement from "../pages/admin/MenuManagement";
import Orders from "../pages/admin/Orders";
import Payments from "../pages/admin/Payments";
import Bookings from "../pages/admin/Bookings";
import Users from "../pages/admin/Users";

// Common Pages
import NotFound from "../pages/common/NotFound";
import Unauthorized from "../pages/common/Unauthorized";

// Fallback role constants if utility import is missing
const CUSTOMER_ROLE = ROLES?.CUSTOMER || "CUSTOMER";
const KITCHEN_ROLE = ROLES?.KITCHEN || "KITCHEN";
const ADMIN_ROLE = ROLES?.ADMIN || "ADMIN";

export default function AppRoutes() {
  return (
    <Routes>
      {/* ---------------- Auth Pages (Clean layout without header/footer) ---------------- */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* ---------------- Customer & Public Pages (Main Navbar + Footer) ---------------- */}
      <Route element={<MainLayout />}>
        {/* Public Browsing Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />

        {/* Protected Customer Routes */}
        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={[CUSTOMER_ROLE]}>
                <Cart />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        {/* Old /checkout (no order id) goes back to the cart */}
        <Route path="/checkout" element={<Navigate to="/cart" replace />} />
        <Route
          path="/checkout/:orderId"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={[CUSTOMER_ROLE]}>
                <Checkout />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={[CUSTOMER_ROLE]}>
                <OrderHistory />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/booking"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={[CUSTOMER_ROLE]}>
                <Booking />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        {/* Kitchen Staff Route */}
        <Route
          path="/kitchen"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={[KITCHEN_ROLE, ADMIN_ROLE]}>
                <KitchenDashboard />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        {/* Common Status Pages */}
        <Route path="/unauthorized" element={<Unauthorized />} />
      </Route>

      {/* ---------------- Admin Dashboard Pages (Sidebar Layout) ---------------- */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={[ADMIN_ROLE]}>
              <AdminLayout />
            </RoleRoute>
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="menu" element={<MenuManagement />} />
        <Route path="orders" element={<Orders />} />
        <Route path="payments" element={<Payments />} />
        <Route path="bookings" element={<Bookings />} />
        <Route path="users" element={<Users />} />
      </Route>

      {/* ---------------- Fallback Route ---------------- */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}