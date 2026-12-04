// CONTACT MESSAGES          mounted at /api/messages
//
//   POST   /api/messages/submit   Contact page -> visitor sends a message
//   Admin (Admin > Messages): GET /, GET /:id, PATCH /:id (status Unread/Read), DELETE /:id
//
// React side: frontend/src/services/contactService.js
import { Router } from "express";
import { wrap } from "../middleware/errors.js";
import { adminOnly } from "../middleware/adminAuth.js";
import { submitLimit } from "../middleware/limits.js";
import Message from "../models/Message.js";
import { HttpError } from "../middleware/errors.js";
import { requireText, isEmail, pick } from "../utils/validate.js";
import { newId } from "../utils/ids.js";



// ---- Inline controller logic: messageController ----
// CONTACT MESSAGES (sent from the Contact page, read in Admin > Messages)
// ---------- A VISITOR SENDS A MESSAGE ----------
export async function submitMessage(req, res) {
  if (!isEmail(req.body?.email)) throw new HttpError(400, "Enter a valid email address.");

  const message = await Message.create({
    id: newId("MSG"),
    name: requireText(req.body?.name, "Name", { max: 80 }),
    email: req.body.email.trim(),
    subject: String(req.body?.subject || "").trim().slice(0, 150),
    message: requireText(req.body?.message, "Message", { max: 3000 }),
    status: "Unread",
  });
  res.status(201).json(message);
}

// ---------- ADMIN ----------
export async function listMessages(req, res) {
  res.json(await Message.find().sort({ createdAt: -1 }));
}

export async function getMessage(req, res) {
  const message = await Message.findOne({ id: req.params.id });
  if (!message) throw new HttpError(404, "Not found");
  res.json(message);
}

export async function updateMessage(req, res) {
  const message = await Message.findOneAndUpdate(
    { id: req.params.id },
    { $set: pick(req.body, ["status"]) },
    { new: true, runValidators: true }
  );
  if (!message) throw new HttpError(404, "This record no longer exists.");
  res.json(message);
}

export async function deleteMessage(req, res) {
  await Message.deleteOne({ id: req.params.id });
  res.json({ ok: true });
}


const router = Router();

router.post("/submit", submitLimit, wrap(submitMessage));

router.get("/", adminOnly, wrap(listMessages));
router.get("/:id", adminOnly, wrap(getMessage));
router.patch("/:id", adminOnly, wrap(updateMessage));
router.delete("/:id", adminOnly, wrap(deleteMessage));

export default router;
