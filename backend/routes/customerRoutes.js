// CUSTOMERS (admin only)    mounted at /api/customers
//
//   GET    /api/customers        Admin > Customers -> list
//   GET    /api/customers/:id    one customer
//   PATCH  /api/customers/:id    change name / phone / status (Active or Inactive)
//   DELETE /api/customers/:id    delete
//
// React side: frontend/src/services/customerService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import Customer from "../models/Customer.js";
import { HttpError } from "../middleware/errors.js";
import { pick } from "../utils/validate.js";



// ---- Inline controller logic: customerController ----
// CUSTOMERS (admin only). Customers are CREATED by signing up: see routes/auth.
const ADMIN_FIELDS = ["name", "phone", "status"];

export async function listCustomers(req, res) {
  res.json(await Customer.find().sort({ createdAt: -1 }));
}

export async function getCustomer(req, res) {
  const customer = await Customer.findOne({ id: req.params.id });
  if (!customer) throw new HttpError(404, "Not found");
  res.json(customer);
}

export async function updateCustomer(req, res) {
  const customer = await Customer.findOneAndUpdate(
    { id: req.params.id },
    { $set: pick(req.body, ADMIN_FIELDS) },
    { new: true, runValidators: true }
  );
  if (!customer) throw new HttpError(404, "This record no longer exists.");
  res.json(customer);
}

export async function deleteCustomer(req, res) {
  await Customer.deleteOne({ id: req.params.id });
  res.json({ ok: true });
}


const router = Router();

router.get("/", adminOnly, wrap(listCustomers));
router.get("/:id", adminOnly, wrap(getCustomer));
router.patch("/:id", adminOnly, wrap(updateCustomer));
router.delete("/:id", adminOnly, wrap(deleteCustomer));

export default router;
