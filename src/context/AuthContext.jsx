// AuthContext: Application module for context/AuthContext.jsx.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logoutLocationKey, setLogoutLocationKey] = useState(null);
  const loggingOut = logoutLocationKey === location.key &&
    (location.pathname.startsWith("/account") || location.pathname === "/booking");

  const refresh = useCallback(async () => {
    try {
      const current = await authService.getSession();
      setCustomer(current);
      return current;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLogoutLocationKey(location.key);
    try {
      await authService.signOut();
      setCustomer(null);
      navigate("/", { replace: true });
    } catch (error) {
      setLogoutLocationKey(null);
      throw error;
    }
  }, [location.key, navigate]);

  useEffect(() => {
    authService.getSession()
      .then(setCustomer)
      .catch((error) => {
        console.error("Could not load customer session:", error);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthContext.Provider value={{ customer, loading, loggingOut, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
