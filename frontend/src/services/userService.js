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
 * Fetch all registered users (Admin view)
 */
export const getAllUsers = async () => {
  const response = await api.get("/users");
  return toArray(response);
};

/**
 * Fetch profile details for a specific user or the current user
 * @param {string|number} [userId] - fetches current user profile if omitted
 */
export const getUserProfile = async (userId) => {
  const endpoint = userId ? `/users/${userId}` : "/users/profile";
  const response = await api.get(endpoint);
  return response.data;
};

/**
 * Update a user's role (Admin functionality)
 * @param {string|number} userId
 * @param {string} role - "CUSTOMER", "KITCHEN" or "ADMIN"
 */
export const updateUserRole = async (userId, role) => {
  if (!role) throw new Error("A role is required.");
  const cleanRole = String(role).replace(/^ROLE_/, "").toUpperCase();
  const response = await api.put(`/users/${userId}/role`, { role: cleanRole });
  return response.data;
};

/**
 * Update user account details (e.g. name, phone)
 * @param {string|number} userId
 * @param {Object} profileData
 */
export const updateUserProfile = async (userId, profileData) => {
  const response = await api.put(`/users/${userId}`, profileData);
  return response.data;
};

/**
 * Change account password
 * @param {Object} passwordData - { oldPassword, newPassword }
 */
export const changePassword = async (passwordData) => {
  const response = await api.put("/users/change-password", passwordData);
  return response.data;
};

/**
 * Delete or deactivate a user account by ID (Admin view)
 * @param {string|number} userId
 */
export const deleteUser = async (userId) => {
  const response = await api.delete(`/users/${userId}`);
  return response.data;
};