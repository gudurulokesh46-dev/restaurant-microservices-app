import axios from "axios";
import { API_BASE_URL } from "../utils/constants";
import { getToken, clearToken } from "../utils/tokenStorage";

// Pages that anyone can open without logging in
const PUBLIC_PATHS = ["/", "/menu", "/login", "/register"];

// Create Axios instance with default configurations
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // 15-second timeout for slow backend responses
});

// Request Interceptor: attach JWT token to outgoing requests
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Always return a plain string so the UI can safely render it
const extractMessage = (error) => {
  // Backend not reachable (service down, CORS, wrong URL, timeout)
  if (!error.response) {
    return error.code === "ECONNABORTED"
      ? "Request timed out. Please try again."
      : "Cannot reach the server. Please check that the backend is running.";
  }

  const data = error.response.data;

  if (typeof data === "string" && data.trim() && !data.trim().startsWith("<")) {
    return data;
  }
  if (data && typeof data === "object") {
    if (typeof data.message === "string" && data.message) return data.message;
    if (typeof data.error === "string" && data.error) return data.error;
  }

  return `Request failed with status ${error.response.status}`;
};

// Response Interceptor: global 401 handling + error normalization
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const currentPath = window.location.pathname;

    // 401 = expired or invalid JWT
    if (status === 401) {
      clearToken();

      // Only force a login redirect on protected pages
      if (!PUBLIC_PATHS.includes(currentPath)) {
        window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`;
      }
    }

    const customError = {
      status: status || 0,
      message: extractMessage(error),
      data: error.response?.data,
      originalError: error,
    };

    return Promise.reject(customError);
  }
);

export default api;