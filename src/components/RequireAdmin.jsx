// RequireAdmin: only lets a logged-in administrator see the admin pages. The check is made by the server.
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { adminAuthService } from "../services/authService";

export default function RequireAdmin() {
  const [state, setState] = useState("checking"); // checking | in | out | error
  const [admin, setAdmin] = useState(null);
  useEffect(() => {
    let active = true;
    adminAuthService.me()
      .then((found) => { if (active) { setAdmin(found); setState(found ? "in" : "out"); } })
      .catch(() => { if (active) setState("error"); });
    return () => { active = false; };
  }, []);
  if (state === "checking") return <div role="status" style={{ padding: "80px 20px", textAlign: "center" }}>Checking administrator login...</div>;
  if (state === "error") return <div role="alert" style={{ padding: "80px 20px", textAlign: "center" }}>Could not reach the server.</div>;
  if (state === "out") return <Navigate to="/admin-secret" replace />;
  return <Outlet context={{ admin }} />;
}
