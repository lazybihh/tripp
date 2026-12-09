// =====================================================
// API CLIENT  –  the ONLY place that calls fetch()
// =====================================================
//
// HOW THE FRONTEND TALKS TO THE BACKEND
//
//   Page / component           (never calls fetch itself)
//        |
//        v
//   Feature service             src/services/*Service.js
//        |                     (look for the lines marked "BACKEND CALL")
//        v
//   api("/bookings", ...)      THIS FILE: adds the server address, sends the login
//        |                     cookie, turns errors into readable messages
//        v
//   Express server             my-project/server/routes/<file>.js
//
// TWO MODES
//   Server mode : VITE_API_URL is set in the .env file next to package.json
//                 (for example VITE_API_URL=http://localhost:5000/api).
//                 Every call goes to the Node/Express/MongoDB server.
//   Local mode  : VITE_API_URL is NOT set. The site uses the browser's
//                 localStorage instead (src/services/storage.js).
//
// WATCH IT WORK
//   While you run `npm run dev` (in development only) open the browser console (F12).
//   Every server call prints two lines:
//       [API →] POST /bookings            -> server file: routes/bookings.js
//       [API ✓] POST /bookings  201  (14ms)
//   and the terminal where the server runs prints the matching line:
//       [API] POST /api/bookings -> 201 (14ms)
//
// =====================================================

const BASE = String(import.meta.env?.VITE_API_URL || "").replace(/\/$/, "");

// true when the site is connected to the server
export const API_MODE = BASE !== "";

// Which server file answers which address. Used only for the console messages.
// (The real list is in backend/server.js.)
const SERVER_FILE_FOR = {
  "/home": "routes/homeRoutes.js",
  "/explore": "routes/exploreRoutes.js",
  "/about": "routes/aboutRoutes.js",
  "/faq": "routes/faqRoutes.js",
  "/guides": "routes/guidesRoutes.js",
  "/contact": "routes/contactRoutes.js",
  "/destinations": "routes/destinationRoutes.js",
  "/wishlist": "routes/wishlistRoutes.js",
  "/policies": "routes/policyRoutes.js",
  "/auth": "routes/authRoutes.js",
  "/bookings": "routes/bookingRoutes.js",
  "/booking-chat": "routes/bookingChatRoutes.js",
  "/customers": "routes/customerRoutes.js",
  "/reviews": "routes/reviewRoutes.js",
  "/messages": "routes/messageRoutes.js",
  "/trips": "routes/tripRoutes.js",
  "/trip-drafts": "routes/tripDraftRoutes.js",
  "/settings": "routes/settingsRoutes.js",
  "/uploads": "routes/uploadRoutes.js",
  "/admin": "routes/adminRoutes.js",
  "/account": "routes/accountRoutes.js",
  "/payments": "routes/paymentRoutes.js",
};

// show the console messages only while developing (npm run dev), never in the built site
const SHOW_LOGS = API_MODE && Boolean(import.meta.env?.DEV);

function serverFileFor(path) {
  const start = "/" + path.split("/")[1].split("?")[0]; // "/bookings/mine" -> "/bookings"
  return SERVER_FILE_FOR[start] || "unknown";
}

if (SHOW_LOGS) {
  console.info(`[API] Server mode. Sending requests to ${BASE}`);
} else if (import.meta.env?.DEV) {
  console.info("[API] Local mode. Using browser storage. Set VITE_API_URL to use the server.");
}

// Sends one request to the server and returns the answer as an object.
//
//   api("/bookings/mine")                                    GET
//   api("/auth/login", { method: "POST", body: { email } })  POST with JSON
//   api("/uploads", { method: "POST", formData })            POST with a file
//
// If the server answers with an error, this throws an Error with the server's message
// (error.message) and the HTTP status (error.status, for example 401 or 404).
export async function api(path, { method = "GET", body, formData } = {}) {
  // include = send the login cookie. X-Requested-With proves the call comes from this site (the server needs it for admin changes).
  const options = { method, credentials: "include", headers: { "X-Requested-With": "XMLHttpRequest" } };
  if (formData) {
    options.body = formData; // the browser sets the multipart header
  } else if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const startedAt = Date.now();
  if (SHOW_LOGS) console.log(`[API →] ${method} ${path}   -> server file: ${serverFileFor(path)}`);

  let response;
  try {
    response = await fetch(`${BASE}${path}`, options);
  } catch (cause) {
    if (SHOW_LOGS) console.error(`[API ✗] ${method} ${path}  could not reach ${BASE} (is the server running?)`);
    throw new Error("Cannot reach the server. Check your connection and try again.", { cause });
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (SHOW_LOGS) {
    const took = Date.now() - startedAt;
    if (response.ok) console.log(`[API ✓] ${method} ${path}  ${response.status}  (${took}ms)`);
    else console.warn(`[API ✗] ${method} ${path}  ${response.status}  "${data?.message || "no message"}"  (${took}ms)`);
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}
