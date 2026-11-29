import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { setToken, clearToken, getUserFromToken } from '../utils/tokenStorage';

export const AuthContext = createContext(null);

// Read the stored token and build the user object (null if missing/expired/invalid)
function loadUser() {
  const tokenUser = getUserFromToken();
  if (!tokenUser) return null;

  return {
    ...tokenUser,
    username: tokenUser.username ?? tokenUser.name ?? tokenUser.email,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on page load
  useEffect(() => {
    const restored = loadUser();
    if (!restored) clearToken(); // remove an expired or invalid token
    setUser(restored);
    setLoading(false);
  }, []);

  // Call with the JWT string. Returns the user, or null if the token is invalid.
  const login = useCallback((token) => {
    setToken(token);
    const parsedUser = loadUser();
    if (!parsedUser) clearToken();
    setUser(parsedUser);
    return parsedUser;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}