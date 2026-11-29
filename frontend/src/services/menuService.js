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
 * Fetch all available menu items
 */
export const getAllMenuItems = async () => {
  const response = await api.get("/menu");
  return toArray(response);
};

/**
 * Fetch a single menu item by ID
 * @param {string|number} id - Menu item ID
 */
export const getMenuItemById = async (id) => {
  const response = await api.get(`/menu/${id}`);
  return response.data;
};

/**
 * Fetch menu items filtered by category ("ALL" or empty returns everything)
 * @param {string} category - Category name
 */
export const getMenuItemsByCategory = async (category) => {
  if (!category || category === "ALL") {
    return getAllMenuItems();
  }
  const response = await api.get("/menu", { params: { category } });
  return toArray(response);
};

/**
 * Add a new menu item
 * @param {Object|FormData} itemData - Menu item details (FormData if uploading an image)
 */
export const addMenuItem = async (itemData) => {
  const response = await api.post("/menu", itemData);
  return response.data;
};

/**
 * Update an existing menu item
 * @param {string|number} id - Menu item ID
 * @param {Object|FormData} itemData - Updated menu item details
 */
export const updateMenuItem = async (id, itemData) => {
  const response = await api.put(`/menu/${id}`, itemData);
  return response.data;
};

/**
 * Toggle availability of a menu item (In Stock / Out of Stock)
 * @param {string|number} id - Menu item ID
 * @param {boolean} available - Availability flag
 */
export const toggleMenuItemAvailability = async (id, available) => {
  const response = await api.patch(`/menu/${id}/availability`, { available });
  return response.data;
};

/**
 * Delete a menu item by ID
 * @param {string|number} id - Menu item ID
 */
export const deleteMenuItem = async (id) => {
  const response = await api.delete(`/menu/${id}`);
  return response.data;
};