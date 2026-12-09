// Purpose: Authentication and sessions - customer register/login/logout/profile and the admin login session.
import { storage } from "./storage";
import { API_MODE, api } from "./api";
import { customersService } from "./customerService";

/* ---------------------------------------------------------
   CUSTOMER AUTH
   Server mode: /api/auth/* (phone + OTP, login cookie, no passwords).
   Local mode: the customer id is kept in the browser; passwords are never stored.
--------------------------------------------------------- */
const SESSION_KEY = "siteCustomerSession_v1";

export const authService = {
  // ---- phone OTP (login, register, guest checkout, phone change) ----
  // The code itself never reaches the browser: the server texts it and only checks what the person types.
  async sendOtp(phone, purpose) {
    // BACKEND CALL: POST /api/auth/otp/send  -> server/routes/authRoutes.js
    requireServer();
    return api("/auth/otp/send", { method: "POST", body: { phone, purpose } });
  },
  async verifyOtp(phone, purpose, code) {
    // BACKEND CALL: POST /api/auth/otp/verify  -> server/routes/authRoutes.js
    requireServer();
    return api("/auth/otp/verify", { method: "POST", body: { phone, purpose, code } });
  },
  // after a verified "register" (or fresh guest) phone: create the account (no password)
  async register({ name, email, phone }) {
    // BACKEND CALL: POST /api/auth/register  -> server/routes/authRoutes.js
    requireServer();
    return api("/auth/register", { method: "POST", body: { name, email, phone } });
  },
  // guest checkout: after a verified "guest" phone, make the account and log in (no second code)
  async guestSignup({ name, email, phone }) {
    // BACKEND CALL: POST /api/auth/guest-signup  -> server/routes/authRoutes.js
    requireServer();
    return api("/auth/guest-signup", { method: "POST", body: { name, email, phone } });
  },
  async signOut() {
    // BACKEND CALL: POST /api/auth/logout  -> server/routes/authRoutes.js
    if (API_MODE) return api("/auth/logout", { method: "POST" });
    storage.remove(SESSION_KEY);
  },
  async getSession() {
    if (API_MODE) {
      try {
        // BACKEND CALL: GET /api/auth/me  -> server/routes/authRoutes.js (who is logged in? 401 = nobody)
        return await api("/auth/me");
      } catch (error) {
        if (error.status === 401) return null;
        throw error;
      }
    }
    const id = storage.getJSON(SESSION_KEY, null);
    return id ? customersService.get(id) : null;
  },
  async updateProfile({ name, email }) {
    // BACKEND CALL: PATCH /api/auth/me  -> server/routes/authRoutes.js (the phone changes only through OTP)
    requireServer();
    return api("/auth/me", { method: "PATCH", body: { name: String(name || "").trim(), email: String(email || "").trim() } });
  },
};

function requireServer() {
  if (!API_MODE) throw new Error("Phone verification needs the server. Set VITE_API_URL and start the backend.");
}

/* ---------------------------------------------------------
   ADMIN SESSION
   The server decides who is an administrator (POST /api/admin/login sets an httpOnly cookie).
   Nothing about admin access is stored or checked in the browser.
--------------------------------------------------------- */
export const adminAuthService = {
  async login(email, password) {
    // BACKEND CALL: POST /api/admin/login  -> server/routes/adminRoutes.js
    requireAdminServer();
    try {
      const { admin } = await api("/admin/login", { method: "POST", body: { email, password } });
      return admin;
    } catch (error) {
      if (error.status === 401) return null;
      throw error;
    }
  },
  async logout() {
    // BACKEND CALL: POST /api/admin/logout
    try { await api("/admin/logout", { method: "POST" }); } catch { /* the cookie is cleared by the server when it can be reached */ }
  },
  async me() {
    // BACKEND CALL: GET /api/admin/me  (401 = not logged in as administrator)
    if (!API_MODE) return null;
    try {
      return (await api("/admin/me")).admin;
    } catch (error) {
      if (error.status === 401) return null;
      throw error;
    }
  },
  changePassword: (current, next) => api("/admin/password", { method: "POST", body: { current, next } }),
  listAdmins: () => api("/admin/users"),
  createAdmin: (data) => api("/admin/users", { method: "POST", body: data }),
  setAdminStatus: (id, status) => api(`/admin/users/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } }),
};

function requireAdminServer() {
  if (!API_MODE) throw new Error("Admin login needs the server. Set VITE_API_URL and start the backend.");
}
