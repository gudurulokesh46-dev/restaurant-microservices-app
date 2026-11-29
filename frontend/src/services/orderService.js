import api from "./api";

/**
 * Unwrap Spring Boot payloads and always return an array for list endpoints
 */
const toArray = (response) => {
  const data = response.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

/**
 * Create a new customer order
 * @param {Object} orderData - must match the backend OrderRequest DTO
 */
export const createOrder = async (orderData) => {
  const response = await api.post("/orders", orderData);
  return response.data;
};

/**
 * Fetch order history for a specific customer
 * @param {string|number} userId
 */
export const getMyOrders = async (userId) => {
  const response = await api.get(`/orders/user/${userId}`);
  return toArray(response);
};

/**
 * Fetch active orders in the kitchen queue (PENDING, PREPARING, READY)
 */
export const getActiveOrders = async () => {
  const response = await api.get("/orders/active");
  return toArray(response);
};

/**
 * Update order status (PENDING -> PREPARING -> READY -> SERVED)
 * @param {string|number} orderId
 * @param {string} status
 */
export const updateOrderStatus = async (orderId, status) => {
  const response = await api.put(`/orders/${orderId}/status`, { status });
  return response.data;
};

/**
 * Fetch a single order by ID
 * @param {string|number} orderId
 */
export const getOrderById = async (orderId) => {
  const response = await api.get(`/orders/${orderId}`);
  return response.data;
};

/**
 * Fetch all orders (Admin view)
 */
export const getAllOrders = async () => {
  const response = await api.get("/orders");
  return toArray(response);
};

/**
 * Cancel an order that has not yet entered preparation
 * @param {string|number} orderId
 */
export const cancelOrder = async (orderId) => {
  const response = await api.put(`/orders/${orderId}/cancel`);
  return response.data;
};