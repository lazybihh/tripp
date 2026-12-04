// Purpose: Customer records (admin list, lookup by email). Login/session/profile live in authService.js.
import { createCollection } from "./storage";
/* ---------------------------------------------------------
   CUSTOMERS  (registered through Signup)
   { id, name, email, phone, status: Active | Inactive, createdAt }
   Passwords are NOT stored in the browser - real accounts need the backend.
--------------------------------------------------------- */
const customerStore = createCollection("siteCustomers_v1", { idPrefix: "CU", endpoint: "/customers" });

export const customersService = {
  ...customerStore,
  async findByEmail(email) {
    const wanted = String(email || "").trim().toLowerCase();
    if (!wanted) return null;
    return (await customerStore.list()).find((c) => String(c.email || "").toLowerCase() === wanted) || null;
  },
};
