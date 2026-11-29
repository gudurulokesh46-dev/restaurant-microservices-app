import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import AppRoutes from "./routes/AppRoutes";
import "./App.css";

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          {/* Global notification toasts */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: "#333",
                color: "#fff",
                borderRadius: "8px",
                fontSize: "14px",
              },
              success: { style: { background: "#2e7d32" } },
              error: { style: { background: "#d32f2f" } },
            }}
          />

          {/* Navbar and Footer are rendered by MainLayout, not here */}
          <AppRoutes />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}