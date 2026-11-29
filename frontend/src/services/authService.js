import api from "./api";
import { setToken, getToken, clearToken } from "../utils/tokenStorage";

/**
 * Register a new user account
 * @param {Object} userData - { name, email, password, ... } (must match the backend register request)
 */
export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

/**
 * Log in an existing user and store their JWT token
 * @param {Object} credentials - { email, password }
 */
export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  const data = response.data;

  // Token may come as { token }, { jwt } or { data: { token } }
  const token = data?.token || data?.jwt || data?.data?.token;

  if (token) {
    setToken(token);
  }

  return data;
};

/**
 * Log out current user and purge token from storage
 */
export const logoutUser = () => {
  clearToken();
  window.location.href = "/login";
};

/**
 * Pull a single clean role (CUSTOMER / KITCHEN / ADMIN) out of the JWT claims.
 * Handles: "ROLE_ADMIN", "ADMIN,KITCHEN", ["ROLE_ADMIN"], [{ authority: "ROLE_ADMIN" }]
 */
const extractRole = (decoded) => {
  const raw =
    decoded.role ??
    decoded.roles ??
    decoded.authorities ??
    decoded.auth ??
    "CUSTOMER";

  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
    ? raw.split(",")
    : [raw];

  const roles = list
    .map((r) =>
      r && typeof r === "object" ? r.authority || r.role || r.name : r
    )
    .filter(Boolean)
    .map((r) => String(r).trim().replace(/^ROLE_/, "").toUpperCase());

  if (roles.includes("ADMIN")) return "ADMIN";
  if (roles.includes("KITCHEN")) return "KITCHEN";
  return roles[0] || "CUSTOMER";
};

/**
 * Decodes the stored JWT payload without external dependencies
 * @returns {Object|null} user claims or null if missing/invalid/expired
 */
export const getUserFromToken = () => {
  const token = getToken();
  if (!token) return null;

  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;

    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    const decoded = JSON.parse(jsonPayload);

    // Check expiration (exp is in seconds)
    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      clearToken();
      return null;
    }

    // Spread first so our cleaned fields are not overwritten
    return {
      ...decoded,
      email: decoded.sub || decoded.email || decoded.username,
      role: extractRole(decoded),
      id: decoded.id || decoded.userId,
    };
  } catch (err) {
    console.error("Error decoding JWT token:", err);
    return null;
  }
};

/**
 * Check if a user is currently authenticated
 * @returns {boolean}
 */
export const isAuthenticated = () => {
  return !!getUserFromToken();
};