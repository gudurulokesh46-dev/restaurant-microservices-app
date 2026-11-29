import React, { useEffect, useState, useCallback, useRef } from "react";
import { getAllMenuItems } from "../../services/menuService";
import { useCart } from "../../hooks/useCart";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../utils/constants";
import LoadingSpinner from "../../components/common/LoadingSpinner";

// Inline placeholder: works offline, no external image service needed
const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180">' +
      '<rect width="100%" height="100%" fill="#f1f3f5"/>' +
      '<text x="50%" y="50%" fill="#adb5bd" font-family="Arial" font-size="18" ' +
      'text-anchor="middle" dominant-baseline="middle">No image</text></svg>'
  );

// "MAIN_COURSE" -> "Main Course"
const formatCategory = (cat) =>
  cat === "ALL"
    ? "All"
    : String(cat)
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());

export default function Menu() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [addedItemIds, setAddedItemIds] = useState({});

  const { addToCart } = useCart();
  const { user } = useAuth();
  const timersRef = useRef([]);

  // Only visitors and customers can order (the cart page is customer-only)
  const role = user?.role ? String(user.role).toUpperCase() : null;
  const canOrder = !user || role === ROLES.CUSTOMER;

  const fetchMenu = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllMenuItems();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load menu items:", err);
      setError(err?.message || "Could not load the menu. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  // Clear any pending "Added!" timers when leaving the page
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  const handleAddToCart = (item) => {
    addToCart(item);
    const itemId = item.menuItemId ?? item.id;

    setAddedItemIds((prev) => ({ ...prev, [itemId]: true }));
    const timer = setTimeout(() => {
      setAddedItemIds((prev) => ({ ...prev, [itemId]: false }));
    }, 1200);
    timersRef.current.push(timer);
  };

  // Categories come from the real menu data, so they always match
  const categories = ["ALL", ...new Set(items.map((i) => i.category).filter(Boolean))];

  const query = searchQuery.trim().toLowerCase();

  const filteredItems = items.filter((item) => {
    const matchesCategory =
      selectedCategory === "ALL" ||
      String(item.category || "").toUpperCase() === selectedCategory.toUpperCase();

    const matchesSearch =
      !query ||
      String(item.name || "").toLowerCase().includes(query) ||
      String(item.description || "").toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  if (loading) return <LoadingSpinner text="Loading menu..." />;

  if (error) {
    return (
      <div style={{ maxWidth: "500px", margin: "60px auto", textAlign: "center", padding: "20px" }}>
        <p style={{ color: "#dc3545", fontSize: "1rem" }}>{error}</p>
        <button
          onClick={fetchMenu}
          style={{
            padding: "8px 18px",
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "20px 0" }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "28px" }}>
        <h2 style={{ fontSize: "2rem", color: "#222", margin: "0 0 8px 0" }}>Our Menu</h2>
        <p style={{ color: "#666", margin: 0 }}>Freshly prepared dishes crafted for your palate</p>
      </div>

      {/* Search Bar & Category Filters */}
      <div style={{ marginBottom: "28px" }}>
        <input
          type="text"
          placeholder="Search menu dishes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: "100%",
            padding: "12px 16px",
            borderRadius: "8px",
            border: "1px solid #ced4da",
            fontSize: "0.95rem",
            marginBottom: "16px",
            boxSizing: "border-box",
          }}
        />

        {categories.length > 1 && (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: "6px 16px",
                  borderRadius: "20px",
                  border: "1px solid",
                  borderColor: selectedCategory === cat ? "#007bff" : "#dee2e6",
                  backgroundColor: selectedCategory === cat ? "#007bff" : "#f8f9fa",
                  color: selectedCategory === cat ? "#fff" : "#495057",
                  fontWeight: "600",
                  fontSize: "0.85rem",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {formatCategory(cat)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Menu Item Grid */}
      {filteredItems.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
          No menu items found matching your selection.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: "24px",
          }}
        >
          {filteredItems.map((item, idx) => {
            const itemId = item.menuItemId ?? item.id;
            const isAvailable = item.available !== false;
            const isAdded = addedItemIds[itemId];

            return (
              <div
                key={itemId ?? idx}
                style={{
                  border: "1px solid #f0f0f0",
                  borderRadius: "12px",
                  overflow: "hidden",
                  backgroundColor: "#ffffff",
                  boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Item Image or Fallback */}
                <div style={{ height: "150px", backgroundColor: "#f8f9fa", overflow: "hidden" }}>
                  <img
                    src={item.imageUrl || PLACEHOLDER_IMG}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PLACEHOLDER_IMG;
                    }}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>

                {/* Card Content */}
                <div style={{ padding: "16px", display: "flex", flexDirection: "column", flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 8,
                      marginBottom: "6px",
                    }}
                  >
                    <h4 style={{ margin: 0, fontSize: "1.05rem", color: "#222", fontWeight: "600" }}>
                      {item.name}
                    </h4>
                    <span style={{ fontWeight: "700", color: "#28a745", fontSize: "1rem", whiteSpace: "nowrap" }}>
                      ₹{(Number(item.price) || 0).toFixed(2)}
                    </span>
                  </div>

                  {item.description && (
                    <p
                      style={{
                        color: "#666",
                        fontSize: "0.85rem",
                        lineHeight: "1.4",
                        margin: "0 0 16px 0",
                        flex: 1,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {item.description}
                    </p>
                  )}

                  {canOrder ? (
                    <button
                      disabled={!isAvailable}
                      onClick={() => handleAddToCart(item)}
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: !isAvailable ? "#e0e0e0" : isAdded ? "#28a745" : "#007bff",
                        color: !isAvailable ? "#888" : "#ffffff",
                        fontWeight: "600",
                        fontSize: "0.9rem",
                        cursor: isAvailable ? "pointer" : "not-allowed",
                        transition: "background-color 0.2s ease",
                        marginTop: "auto",
                      }}
                    >
                      {!isAvailable ? "Unavailable" : isAdded ? "✓ Added to Cart" : "Add to Cart"}
                    </button>
                  ) : (
                    !isAvailable && (
                      <div style={{ marginTop: "auto", color: "#888", fontSize: "0.85rem", fontWeight: "600" }}>
                        Unavailable
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}