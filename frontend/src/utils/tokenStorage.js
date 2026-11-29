const TOKEN_KEY = "auth_token";

/**
 * Retrieve the raw JWT token string from local storage
 * @returns {string|null}
 */
export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (e) {
    console.error("Error accessing localStorage:", e);
    return null;
  }
};

/**
 * Save the JWT token to local storage
 * @param {string} token
 */
export const setToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
  } catch (e) {
    console.error("Error setting token in localStorage:", e);
  }
};

/**
 * Remove the JWT token from local storage
 */
export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (e) {
    console.error("Error clearing token from localStorage:", e);
  }
};

/**
 * Decode the JWT payload (Base64-URL, UTF-8 safe) without external dependencies
 * @param {string} [token] - uses the stored token if omitted
 * @returns {Object|null}
 */
export const decodeToken = (token = getToken()) => {
  if (!token || typeof token !== "string") return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");

    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    return JSON.parse(jsonPayload);
  } catch (err) {
    console.error("Failed to decode JWT token:", err);
    return null;
  }
};

/**
 * True if the token is invalid or past its expiry.
 * A token with no "exp" claim is treated as not expired.
 * @param {string} [token]
 * @returns {boolean}
 */
export const isTokenExpired = (token = getToken()) => {
  const decoded = decodeToken(token);
  if (!decoded) return true;
  if (!decoded.exp) return false;

  // exp is in seconds; Date.now() is in milliseconds
  return decoded.exp < Math.floor(Date.now() / 1000);
};

/**
 * Return the stored token, or null (and clear it) if it has expired
 * @returns {string|null}
 */
export const getValidToken = () => {
  const token = getToken();
  if (!token) return null;

  if (isTokenExpired(token)) {
    clearToken();
    return null;
  }

  return token;
};

/**
 * Pull one clean role (CUSTOMER / KITCHEN / ADMIN) out of the JWT claims.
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
    .map((r) => String(r).trim().replace(/^ROLE_/i, "").toUpperCase());

  if (roles.includes("ADMIN")) return "ADMIN";
  if (roles.includes("KITCHEN")) return "KITCHEN";
  return roles[0] || "CUSTOMER";
};

/**
 * Normalized user info from the stored JWT, or null if missing/expired/invalid
 * @returns {Object|null} { email, role, id, userId, ...claims }
 */
export const getUserFromToken = () => {
  const token = getValidToken();
  if (!token) return null;

  const decoded = decodeToken(token);
  if (!decoded) return null;

  const id = decoded.id ?? decoded.userId;

  // Spread first so the cleaned fields below are not overwritten
  return {
    ...decoded,
    email: decoded.sub || decoded.email || decoded.username,
    role: extractRole(decoded),
    id,
    userId: id,
  };
};