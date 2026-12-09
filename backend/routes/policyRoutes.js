// POLICIES                    mounted at /api/policies
//
//   GET  /api/policies        all policies (privacy-policy, terms-and-conditions, refund-policy)
//   GET  /api/policies/:slug  single policy by slug
//   PUT  /api/policies/:slug  admin updates a policy
//
// React side: src/services/policyService.js
import { Router } from "express";
import { wrap, HttpError } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import Policy, { defaultPolicies } from "../models/Policy.js";

async function ensurePoliciesSeeded() {
  const existing = await Policy.find().lean();
  const existingSlugs = new Set(existing.map((item) => item.slug));
  const missing = defaultPolicies.filter((item) => !existingSlugs.has(item.slug));
  if (missing.length) {
    await Policy.insertMany(missing);
  }
}

export async function listPolicies(req, res) {
  await ensurePoliciesSeeded();
  const policies = await Policy.find().sort({ slug: 1 }).lean();
  res.json({ policies });
}

export async function getPolicyBySlug(req, res) {
  const slug = String(req.params.slug || "").trim().toLowerCase();
  await ensurePoliciesSeeded();
  const policy = await Policy.findOne({ slug }).lean();
  if (!policy) throw new HttpError(404, "Policy not found.");
  res.json({ policy });
}

export async function updatePolicyBySlug(req, res) {
  const slug = String(req.params.slug || "").trim().toLowerCase();
  await ensurePoliciesSeeded();
  const policy = await Policy.findOne({ slug });
  if (!policy) throw new HttpError(404, "Policy not found.");

  const { title, subtitle, lastUpdated, summary, sections, contactEmail } = req.body || {};
  if (typeof title === "string" && title.trim()) policy.title = title.trim();
  if (typeof subtitle === "string") policy.subtitle = subtitle.trim();
  if (typeof lastUpdated === "string") policy.lastUpdated = lastUpdated.trim();
  if (typeof summary === "string") policy.summary = summary.trim();
  if (typeof contactEmail === "string") policy.contactEmail = contactEmail.trim();
  if (Array.isArray(sections)) {
    policy.sections = sections
      .filter((section) => section && typeof section.heading === "string" && section.heading.trim())
      .map((section) => ({
        heading: section.heading.trim(),
        body: typeof section.body === "string" ? section.body.trim() : "",
        points: Array.isArray(section.points)
          ? section.points.map((point) => String(point || "").trim()).filter(Boolean)
          : [],
      }));
  }

  await policy.save();
  res.json({ policy });
}

const router = Router();
router.get("/", wrap(listPolicies));
router.get("/:slug", wrap(getPolicyBySlug));
router.put("/:slug", adminOnly, wrap(updatePolicyBySlug));

export default router;
