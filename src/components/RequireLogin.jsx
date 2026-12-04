// RequireLogin: Application module for components/RequireLogin.jsx.
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RequireLogin() {
  const { customer, loading, loggingOut } = useAuth();
  const location = useLocation();

  if (loggingOut) {
    return <div role="status" className="account-loading">Signing out...</div>;
  }

  if (loading) {
    return <div role="status" className="account-loading">Checking your account...</div>;
  }

  if (!customer) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
