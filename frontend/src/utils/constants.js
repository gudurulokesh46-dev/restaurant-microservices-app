// User Roles (aligned with Spring Security GrantedAuthorities)
export const ROLES = {
  CUSTOMER: "CUSTOMER",
  KITCHEN: "KITCHEN",
  ADMIN: "ADMIN",
};

// Role List for select options and mapping
export const ROLE_OPTIONS = [
  { value: ROLES.CUSTOMER, label: "Customer" },
  { value: ROLES.KITCHEN, label: "Kitchen Staff" },
  { value: ROLES.ADMIN, label: "Admin" },
];

// Base API Gateway Endpoint (Vite env aware)
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

// WebSocket (SockJS/STOMP) endpoint. Falls back to the API host + /ws
export const WS_URL =
  import.meta.env.VITE_WS_URL ||
  `${API_BASE_URL.replace(/\/api\/?$/, "")}/ws`;

// Order Lifecycle Statuses
export const ORDER_STATUS = {
  PENDING: "PENDING",
  PREPARING: "PREPARING",
  READY: "READY",
  SERVED: "SERVED",
  CANCELLED: "CANCELLED",
};

// Order Status Display Labels and Color Badges
export const ORDER_STATUS_CONFIG = {
  [ORDER_STATUS.PENDING]: { label: "Pending", color: "#fd7e14", bg: "#fff3cd" },
  [ORDER_STATUS.PREPARING]: { label: "Preparing", color: "#007bff", bg: "#cce5ff" },
  [ORDER_STATUS.READY]: { label: "Ready", color: "#28a745", bg: "#d4edda" },
  [ORDER_STATUS.SERVED]: { label: "Served", color: "#6c757d", bg: "#e2e3e5" },
  [ORDER_STATUS.CANCELLED]: { label: "Cancelled", color: "#dc3545", bg: "#f8d7da" },
};

// Reservation / Booking Statuses
export const BOOKING_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  CANCELLED: "CANCELLED",
  COMPLETED: "COMPLETED",
};

// Menu Item Categories
export const MENU_CATEGORIES = [
  "ALL",
  "STARTERS",
  "MAIN_COURSE",
  "DESSERTS",
  "BEVERAGES",
  "SPECIALS",
];

// Normalize role strings from Spring Security ("ROLE_ADMIN" / "admin" -> "ADMIN")
export const normalizeRole = (role) => {
  if (!role) return ROLES.CUSTOMER;
  const cleanRole =
    typeof role === "string" ? role.replace(/^ROLE_/i, "").toUpperCase() : role;
  return ROLES[cleanRole] || cleanRole;
};