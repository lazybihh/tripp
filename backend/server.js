// Builds the Express app and starts it when this file is run directly.
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config/env.js";
import { pathToFileURL } from "node:url";
import { connectDB } from "./config/db.js";
import { createDefaultData } from "./config/defaultData.js";
import { ensureFirstAdmin } from "./services/adminSeed.js";
import MediaAsset from "./models/MediaAsset.js";
import Customer from "./models/Customer.js";
import TripDraft from "./models/TripDraft.js";
import WishlistItem from "./models/WishlistItem.js";
import { generalLimit } from "./middleware/limits.js";
import { requestLogger } from "./middleware/logger.js";
import { notFound, errorHandler } from "./middleware/errors.js";

import homeRoutes from "./routes/homeRoutes.js";
import exploreRoutes from "./routes/exploreRoutes.js";
import destinationRoutes from "./routes/destinationRoutes.js";
import aboutRoutes from "./routes/aboutRoutes.js";
import faqRoutes from "./routes/faqRoutes.js";
import guidesRoutes from "./routes/guidesRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import tripFormRoutes from "./routes/tripFormRoutes.js";
import policyRoutes from "./routes/policyRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import accountRoutes from "./routes/accountRoutes.js";
import bookingChatRoutes from "./routes/bookingChatRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import tripRoutes from "./routes/tripRoutes.js";
import tripDraftRoutes from "./routes/tripDraftRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { UPLOAD_DIR } from "./routes/uploadRoutes.js";

const app = express();

// ---------- middleware (runs on every request, in this order) ----------
app.set("trust proxy", 1); // we may be behind a host's proxy
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // safer headers
app.use(cors({ origin: config.clientOrigin, credentials: true })); // only the React site may call us
app.use(requestLogger); // one terminal line per request

// Saving the destinations list can take a big body (saved destinations can contain embedded images)
app.use("/api/destinations", express.json({ limit: "50mb" }));
// the payment gateway signs the EXACT bytes it sends, so its webhook body must stay raw
app.use("/api/payments/webhook", express.raw({ type: "*/*", limit: "1mb" }));
app.use(express.json({ limit: "5mb" })); // everything else
app.use(cookieParser()); // reads the login cookie
app.use("/api", generalLimit);

// uploaded images and videos are shown at /uploads/<file>
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d" }));

// ---------- routes: URL -> feature folder ----------
app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/home", homeRoutes);                 // routes/home
app.use("/api/explore", exploreRoutes);           // routes/explore
app.use("/api/destinations", destinationRoutes);  // routes/destinations (list + Destinations page texts)
app.use("/api/about", aboutRoutes);               // routes/about
app.use("/api/faq", faqRoutes);                   // routes/faq
app.use("/api/guides", guidesRoutes);             // routes/guides
app.use("/api/contact", contactRoutes);           // routes/contact (Contact page texts)
app.use("/api/messages", messageRoutes);          // routes/messages (messages sent from the Contact page)
app.use("/api/wishlist", wishlistRoutes);         // routes/wishlist (drawer texts + saved destinations)
app.use("/api/trip-form", tripFormRoutes);        // routes/tripForm (Plan Trip banner per destination)
app.use("/api/policies", policyRoutes);           // routes/policy (privacy, terms, refund policies)
app.use("/api/auth", authRoutes);                 // routes/auth
app.use("/api/customers", customerRoutes);        // routes/customers
app.use("/api/bookings", bookingRoutes);          // routes/bookings
app.use("/api/payments", paymentRoutes);          // routes/payments (advance, balance, webhook)
app.use("/api/account", accountRoutes);           // routes/account (dashboard data, support)
app.use("/api/booking-chat", bookingChatRoutes);  // routes/bookings (chat)
app.use("/api/reviews", reviewRoutes);            // routes/reviews
app.use("/api/trips", tripRoutes);                // routes/trips
app.use("/api/trip-drafts", tripDraftRoutes);     // routes/tripDrafts
app.use("/api/settings", settingsRoutes);         // routes/settings
app.use("/api/uploads", uploadRoutes);            // routes/uploads
app.use("/api/admin", adminRoutes);               // routes/admin

// ---------- errors (must be last) ----------
app.use(notFound);
app.use(errorHandler);

export default app;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await connectDB();
    await createDefaultData();
    await ensureFirstAdmin();
    await Promise.all([WishlistItem.init(), TripDraft.init(), MediaAsset.init()]);
    // the email index became partial (accounts can start without an email), so refresh it
    await Customer.syncIndexes();

    app.listen(config.port, function () {
      console.log("Server running on port " + config.port);
      console.log("Health check: http://localhost:" + config.port + "/api/health");
    });
  } catch (error) {
    console.error("Could not connect to or initialize MongoDB:", error.message);
    process.exit(1);
  }
}
