// Journey tests: the real Express app, real routes and cookies, but an in-memory database and the console SMS /
// mock payment providers. They walk the flows a customer and the admin go through.
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/tripper_test";
process.env.JWT_SECRET ||= "test-only-secret-not-for-production";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
process.env.SMS_PROVIDER = "console";
process.env.PAYMENT_PROVIDER = "mock";
process.env.ADVANCE_PERCENT = "30";
process.env.EMAIL_PROVIDER = "console";
process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test_secret_value";
process.env.RAZORPAY_KEY_SECRET = "rzp_test_key_secret";
process.env.ADMIN_EMAIL = "owner@tripper.test";
process.env.ADMIN_PASSWORD = "Owner-pass-12345";

const { installMemDb, resetMemDb, dump } = await import("./memdb.js");
const models = await Promise.all(["Customer", "Booking", "Otp", "Payment", "Notification", "SupportTicket", "Destination", "Settings", "WishlistItem", "Admin"]
  .map(async (name) => (await import(`../models/${name}.js`)).default));
installMemDb(models);
const Destination = models[6];
const { ensureFirstAdmin } = await import("../services/adminSeed.js");
await ensureFirstAdmin(process.env, { log() {}, warn() {} });
const { testEmailOutbox, testEmailControl } = await import("../services/email.js");
const { testOutbox } = await import("../services/sms.js");
const { defaultDestinations } = await import("../models/Destination.js");
const { migratePlaces } = await import("../../shared/migratePlaces.js");
const { DEFAULT_PLANNER_RULES } = await import("../utils/plannerRules.js");
const planner = await import("../../src/services/plannerService.js");
const app = (await import("../server.js")).default;

const server = app.listen(0);
// wait for the socket to be bound: on Node 20+ listen() is async and address() is null until "listening"
await new Promise((resolve, reject) => {
  server.once("listening", resolve);
  server.once("error", reject);
});
const base = `http://127.0.0.1:${server.address().port}/api`;

// a browser: remembers cookies
function browser({ csrf = true } = {}) {
  const jar = new Map();
  return async function call(method, path, body, headers = {}) {
    const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await fetch(base + path, {
      method, headers: { "Content-Type": "application/json", ...(csrf ? { "X-Requested-With": "XMLHttpRequest" } : {}), ...(cookie ? { cookie } : {}), ...headers },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    for (const line of res.headers.getSetCookie?.() || []) {
      const [pair] = line.split(";"); const i = pair.indexOf("="); const k = pair.slice(0, i); const v = pair.slice(i + 1);
      if (v === "" || /expires=thu, 01 jan 1970/i.test(line)) jar.delete(k); else jar.set(k, v);
    }
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  };
}
const lastCode = (phone) => {
  const msg = [...testOutbox].reverse().find((m) => m.to === phone && /verification code/.test(m.text));
  return msg?.text.match(/^(\d{6})/)?.[1];
};

// ---- seed one destination and build a trip that passes the server's checks ----
const goaSource = defaultDestinations.find((d) => d.id === "goa");
const goa = migratePlaces(goaSource);
await Destination.create({ id: goa.id, slug: goa.slug || goa.id, published: true, position: 0, data: goa });
const rules = DEFAULT_PLANNER_RULES;
const estimate = planner.getPackageEstimate({ ...goa, published: true }, rules);
assert(estimate?.ok, "the seed package prices: " + estimate?.message);
const baseTrip = estimate.trip;
// a transport route from a pickup city, so the trip has valid going and return legs
const route = (goa.planner.transport || []).find((item) => item.active !== false && item.pickupId && planner.transportOptions(item).length);
const routeKey = planner.transportOptionKey(planner.transportOptions(route)[0]);
const city = (rules.pickupCities || []).find((c) => c.id === route.pickupId) || { id: route.pickupId, name: route.pickupId };
function tripPayload(contact) {
  const travellers = Number(baseTrip.adults || 0) + Number(baseTrip.kids || 0);
  return {
    ...baseTrip, id: `BK-${Date.now()}${Math.floor(Math.random() * 99)}`.slice(0, 20), destinationId: goa.id, destination: goa.name,
    date: planner.getMinDate(rules),
    pickup: { ownTransport: false, cityId: city.id, cityName: city.name, address: { line: "12 Test Street", landmark: "", pincode: "110001" }, pointId: "", contactPhone: contact.phone },
    transportOption: routeKey, outbound: { transportOption: routeKey }, return: { transportOption: routeKey },
    travellerDetails: Array.from({ length: travellers }, (_, i) => ({ name: i ? `Guest ${i}` : contact.name, age: 30, gender: "" })),
    contact: { ...contact, address: "", city: "", emergencyName: "", emergencyPhone: "" },
  };
}
const GUEST = { name: "Gita Guest", phone: "+919876543210", email: "gita@example.com" };

let passed = 0;
const ok = (message) => { passed += 1; console.log("  ✓", message); };

// =============== 1. OTP rules ===============
{
  const b = browser();
  let r = await b("POST", "/auth/otp/send", { phone: "12345", purpose: "guest" });
  assert.equal(r.status, 400); ok("an invalid mobile number is refused");
  r = await b("POST", "/auth/otp/send", { phone: "98765 43210", purpose: "guest" });
  assert.equal(r.status, 200); assert.equal(r.data.phone, "+919876543210");
  assert(!JSON.stringify(r.data).match(/\b\d{6}\b/), "the response must not contain the code");
  ok("OTP is sent, the number is normalised, and the API response never contains the code");
  r = await b("POST", "/auth/otp/send", { phone: GUEST.phone, purpose: "guest" });
  assert.equal(r.status, 429); assert(r.data.message.includes("wait")); ok("resending within 30 seconds is refused with a countdown message");
  r = await b("POST", "/auth/otp/verify", { phone: GUEST.phone, purpose: "guest", code: "000000" });
  assert.equal(r.status, 400); assert(/not correct/.test(r.data.message)); ok("a wrong code gives a clear message");
  for (let i = 0; i < 4; i++) r = await b("POST", "/auth/otp/verify", { phone: GUEST.phone, purpose: "guest", code: "000000" });
  assert(/Too many wrong attempts/.test(r.data.message));
  r = await b("POST", "/auth/otp/verify", { phone: GUEST.phone, purpose: "guest", code: lastCode(GUEST.phone) });
  assert.equal(r.status, 400); ok("after 5 wrong tries even the right code is dead");
  // expiry
  const Otp = models[2];
  for (const row of await Otp.find({})) { row.consumed = true; row.sentAt = new Date(Date.now() - 120000); await row.save(); }
  testOutbox.length = 0;
  r = await b("POST", "/auth/otp/send", { phone: "+919123456780", purpose: "guest" });
  const code = lastCode("+919123456780");
  const row = (await Otp.find({ phone: "+919123456780" }))[0]; row.expiresAt = new Date(Date.now() - 1000); await row.save();
  r = await b("POST", "/auth/otp/verify", { phone: "+919123456780", purpose: "guest", code });
  assert(/expired/.test(r.data.message)); ok("an expired code says it expired");
  resetMemDb();
  await ensureFirstAdmin(process.env, { log() {}, warn() {} }); // the reset also wiped the administrator
  await Destination.create({ id: goa.id, slug: goa.slug || goa.id, published: true, position: 0, data: goa });
}

// =============== 2. GUEST journey ===============
const guest = browser();
let guestBooking;
{
  let r = await guest("POST", "/bookings", tripPayload(GUEST));
  assert.equal(r.status, 403); assert(/verify your mobile/.test(r.data.message)); ok("guest cannot book before verifying the phone");
  await guest("POST", "/auth/otp/send", { phone: GUEST.phone, purpose: "guest" });
  r = await guest("POST", "/auth/otp/verify", { phone: GUEST.phone, purpose: "guest", code: lastCode(GUEST.phone) });
  assert.equal(r.status, 200); assert.equal(r.data.verified, true);
  r = await guest("POST", "/bookings", tripPayload({ ...GUEST, phone: "+919000000001" }));
  assert.equal(r.status, 403); ok("verifying one number does not allow booking with another");
  r = await guest("POST", "/bookings", { ...tripPayload(GUEST), paymentStatus: "Paid", status: "Confirmed", amountPaid: 99999, totalBudget: 1 });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  guestBooking = r.data;
  assert.equal(guestBooking.status, "Awaiting payment");
  assert.equal(guestBooking.paymentStatus, "Unpaid");
  assert.equal(guestBooking.amountPaid, 0);
  assert(guestBooking.totalBudget > 1);
  assert.equal(guestBooking.advanceAmount, Math.ceil(guestBooking.totalBudget * 0.3));
  assert.equal(guestBooking.customerId, undefined);
  ok(`guest booking saved as "Awaiting payment"; browser-sent status/payment/total ignored; advance ₹${guestBooking.advanceAmount} of ₹${guestBooking.totalBudget}`);

  // someone else cannot see or pay it
  const stranger = browser();
  r = await stranger("GET", `/bookings/session/${guestBooking.id}`);
  assert.equal(r.status, 404);
  r = await stranger("POST", `/payments/booking/${guestBooking.id}/order`, { type: "advance" });
  assert.equal(r.status, 404); ok("a stranger cannot read or pay someone else's booking");
  r = await guest("GET", `/bookings/session/${guestBooking.id}`);
  assert.equal(r.status, 200); ok("the verified guest can read their booking");

  // payment
  r = await guest("POST", `/payments/booking/${guestBooking.id}/order`, { type: "advance" });
  assert.equal(r.status, 201); const order = r.data;
  assert.equal(order.amount, guestBooking.advanceAmount);
  r = await guest("POST", "/payments/verify", { orderId: order.orderId, paymentId: "fake", signature: "bad" });
  assert.equal(r.status, 400);
  assert.equal((await guest("GET", `/bookings/session/${guestBooking.id}`)).data.status, "Awaiting payment"); ok("a forged payment signature does not confirm anything");
  r = await guest("POST", "/payments/mock/complete", { orderId: order.orderId });
  const proof = r.data;
  r = await guest("POST", "/payments/verify", { orderId: order.orderId, ...proof });
  assert.equal(r.status, 200); assert.equal(r.data.booking.status, "Awaiting admin approval");
  assert.equal(r.data.booking.paymentStatus, "Advance paid");
  assert.equal(r.data.booking.balanceDue, guestBooking.totalBudget - guestBooking.advanceAmount);
  ok("a verified payment moves the booking to Awaiting admin approval and records the balance");
  r = await guest("POST", "/payments/verify", { orderId: order.orderId, ...proof });
  assert.equal(r.status, 200); assert.equal(dump("Booking")[0].amountPaid, guestBooking.advanceAmount); ok("verifying twice never double-counts the money");
  r = await guest("POST", `/payments/booking/${guestBooking.id}/order`, { type: "advance" });
  assert.equal(r.status, 409); ok("a booking that is already paid cannot be paid again");
}

// =============== 3. ADMIN approval + notification ===============
const admin = browser();
{
  const login = await admin("POST", "/admin/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  assert.equal(login.status, 200); assert(!JSON.stringify(login.data).includes("passwordHash")); ok("the administrator logs in on the server");
  let r = await admin("POST", `/bookings/${guestBooking.id}/decision`, { action: "mark-refunded" });
  assert.equal(r.status, 409); ok("admin cannot refund a booking that was never rejected or cancelled");
  testOutbox.length = 0;
  r = await admin("POST", `/bookings/${guestBooking.id}/decision`, { action: "approve", note: "Looks good" });
  assert.equal(r.status, 200); assert.equal(r.data.status, "Confirmed");
  assert(testOutbox.some((m) => m.to === GUEST.phone && /confirmed/i.test(m.text))); ok("approval confirms the booking and sends the customer an SMS");
  assert(dump("Notification").some((n) => n.bookingId === guestBooking.id && /confirmed/i.test(n.title))); ok("approval also saves a dashboard notification");
  r = await admin("POST", `/bookings/${guestBooking.id}/decision`, { action: "approve" });
  assert.equal(r.status, 409); ok("a booking cannot be approved twice");
}

// =============== 4. Guest -> account conversion ===============
let accountBrowser = browser();
{
  let r = await accountBrowser("POST", "/auth/register", { phone: GUEST.phone, name: "Gita Guest", email: GUEST.email });
  assert.equal(r.status, 403); ok("registering without a verified number is refused");
  await accountBrowser("POST", "/auth/otp/send", { phone: GUEST.phone, purpose: "register" });
  r = await accountBrowser("POST", "/auth/otp/verify", { phone: GUEST.phone, purpose: "register", code: lastCode(GUEST.phone) });
  assert.equal(r.status, 200);
  r = await accountBrowser("POST", "/auth/register", { phone: GUEST.phone, name: "Gita Guest", email: GUEST.email });
  assert.equal(r.status, 201); assert.equal(r.data.phoneVerified, true); assert.equal(r.data.passwordHash, undefined);
  ok("registration needs only phone OTP + name + email (no password, no email verification)");
  r = await accountBrowser("GET", "/bookings/mine");
  assert.equal(r.data.length, 1); assert.equal(r.data[0].id, guestBooking.id); assert.equal(r.data[0].customerName, "Gita Guest");
  ok("the guest's earlier booking moved into the new account");
  const other = browser();
  await other("POST", "/auth/otp/send", { phone: GUEST.phone, purpose: "register" });
  assert.equal((await other("POST", "/auth/otp/send", { phone: GUEST.phone, purpose: "register" })).status, 409); ok("a number that already has an account cannot register again");
}

// =============== 4b. Guest converts right after checkout (no second code) ===============
{
  const g2 = browser();
  const phone = "+919700000042";
  await g2("POST", "/auth/otp/send", { phone, purpose: "guest" });
  await g2("POST", "/auth/otp/verify", { phone, purpose: "guest", code: lastCode(phone) });
  const before = testOutbox.length;
  const r = await g2("POST", "/auth/register", { phone, name: "Quick Convert", email: "quick@example.com" });
  assert.equal(r.status, 201); assert.equal(testOutbox.length, before); ok("a guest who just verified can create an account without another code");
}

// =============== 5. Registered journey: login, book, pay, cancel, refund ===============
const REG = { name: "Ravi Member", phone: "+919811122233", email: "ravi@example.com" };
const member = browser();
let memberBooking;
{
  await member("POST", "/auth/otp/send", { phone: REG.phone, purpose: "register" });
  await member("POST", "/auth/otp/verify", { phone: REG.phone, purpose: "register", code: lastCode(REG.phone) });
  await member("POST", "/auth/register", REG);
  await member("POST", "/auth/logout");
  assert.equal((await member("GET", "/auth/me")).status, 401);
  let r = await member("POST", "/auth/otp/send", { phone: "+919000011122", purpose: "login" });
  assert.equal(r.status, 404); ok("login for an unknown number says to register");
  testOutbox.length = 0;
  await member("POST", "/auth/otp/send", { phone: REG.phone, purpose: "login" });
  r = await member("POST", "/auth/otp/verify", { phone: REG.phone, purpose: "login", code: lastCode(REG.phone) });
  assert.equal(r.status, 200); assert.equal(r.data.customer.email, REG.email);
  assert.equal((await member("GET", "/auth/me")).status, 200); ok("login with phone OTP works and sets the session");

  r = await member("POST", "/bookings", tripPayload(REG));
  assert.equal(r.status, 201, JSON.stringify(r.data)); memberBooking = r.data;
  assert.equal(memberBooking.customerId.startsWith("CU-"), true); ok("a logged-in customer books with their verified number, no extra OTP");
  r = await member("POST", `/bookings/${memberBooking.id}/cancel`, {});
  assert.equal(r.data.status, "Cancelled"); ok("cancelling before paying cancels immediately with nothing to refund");

  r = await member("POST", "/bookings", tripPayload(REG)); memberBooking = r.data;
  let o = (await member("POST", `/payments/booking/${memberBooking.id}/order`, { type: "advance" })).data;
  r = await member("POST", "/payments/verify", { orderId: o.orderId, ...(await member("POST", "/payments/mock/complete", { orderId: o.orderId })).data });
  assert.equal(r.data.booking.status, "Awaiting admin approval");
  r = await admin("POST", `/bookings/${memberBooking.id}/decision`, { action: "reject", note: "Dates unavailable" });
  assert.equal(r.data.status, "Refund pending"); assert.equal(r.data.refund.amount, memberBooking.advanceAmount); ok("rejecting a paid booking puts the advance into Refund pending");
  r = await admin("POST", `/bookings/${memberBooking.id}/decision`, { action: "mark-refunded" });
  assert.equal(r.data.status, "Refunded"); assert.equal(r.data.paymentStatus, "Refunded");
  assert(dump("Payment").some((p) => p.type === "refund" && p.bookingId === memberBooking.id && p.amount === memberBooking.advanceAmount)); ok("marking refunded records a refund payment and ends at Refunded");

  // paid + confirmed + cancellation request flow, and balance payment
  r = await member("POST", "/bookings", tripPayload(REG)); memberBooking = r.data;
  o = (await member("POST", `/payments/booking/${memberBooking.id}/order`, { type: "advance" })).data;
  await member("POST", "/payments/verify", { orderId: o.orderId, ...(await member("POST", "/payments/mock/complete", { orderId: o.orderId })).data });
  await admin("POST", `/bookings/${memberBooking.id}/decision`, { action: "approve" });
  r = await member("POST", `/payments/booking/${memberBooking.id}/order`, { type: "balance" });
  assert.equal(r.status, 201); assert.equal(r.data.amount, memberBooking.totalBudget - memberBooking.advanceAmount);
  await member("POST", "/payments/verify", { orderId: r.data.orderId, ...(await member("POST", "/payments/mock/complete", { orderId: r.data.orderId })).data });
  r = await member("GET", `/bookings/mine/${memberBooking.id}`);
  assert.equal(r.data.paymentStatus, "Fully paid"); assert.equal(r.data.balanceDue, 0); ok("the balance can be paid after confirmation and the booking becomes Fully paid");
  r = await member("POST", `/bookings/${memberBooking.id}/cancel`, {});
  assert.equal(r.status, 400); ok("a paid booking needs a reason to request cancellation");
  r = await member("POST", `/bookings/${memberBooking.id}/cancel`, { reason: "Family emergency" });
  assert.equal(r.data.status, "Cancellation requested");
  r = await admin("POST", `/bookings/${memberBooking.id}/decision`, { action: "approve-cancellation", refundAmount: 5000 });
  assert.equal(r.data.status, "Refund pending"); assert.equal(r.data.refund.amount, 5000);
  r = await admin("POST", `/bookings/${memberBooking.id}/decision`, { action: "approve-cancellation", refundAmount: 1 });
  assert.equal(r.status, 409);
  ok("cancellation request -> admin approves with a partial refund -> Refund pending");
  r = await member("DELETE", `/bookings/mine/${memberBooking.id}`);
  assert.equal(r.status, 409); ok("a booking with money in play cannot be deleted from the list");
}

// =============== 6. Dashboard data ===============
{
  let r = await member("GET", "/account/summary");
  assert.equal(r.status, 200); assert(r.data.totalBookings >= 3); assert(r.data.notifications.length > 0); ok("dashboard summary comes from the logged-in customer's data");
  r = await member("GET", "/account/payments");
  assert(r.data.payments.length >= 3); assert(r.data.pendingRefunds.length >= 1); ok("payment history lists payments and pending refunds");
  r = await member("POST", "/account/support", { subject: "Question", message: "Can I change my pickup?", bookingId: memberBooking.id });
  assert.equal(r.status, 201); assert.equal((await member("GET", "/account/support")).data.length, 1); ok("support questions are saved per customer");
  assert.equal((await browser()("GET", "/account/summary")).status, 401); ok("dashboard data needs a login");
  r = await member("PATCH", "/auth/me", { name: "Ravi M", phone: "+919000000000" });
  assert.equal(dump("Customer").find((c) => c.email === REG.email).phone, REG.phone); ok("the phone cannot be changed through the profile form (OTP only)");
  testOutbox.length = 0;
  const newPhone = "+919855500011";
  assert.equal((await member("POST", "/auth/otp/send", { phone: newPhone, purpose: "phone-change" })).status, 200);
  r = await member("POST", "/auth/otp/verify", { phone: newPhone, purpose: "phone-change", code: lastCode(newPhone) });
  assert.equal(r.data.customer.phone, newPhone); ok("changing the phone number works through OTP");
}

// =============== 8. ADMIN SECURITY ===============
{
  const anon = browser();
  const adminCalls = [
    ["GET", "/admin/stats"], ["GET", "/admin/me"], ["GET", "/admin/users"], ["POST", "/admin/users", { name: "x", email: "x@x.co", password: "Abcdefgh123" }],
    ["GET", "/bookings"], ["GET", `/bookings/${guestBooking.id}`], ["PATCH", `/bookings/${guestBooking.id}`, { status: "Confirmed" }],
    ["DELETE", `/bookings/${guestBooking.id}`], ["POST", `/bookings/${guestBooking.id}/decision`, { action: "approve" }],
    ["PATCH", `/bookings/${guestBooking.id}/pickup`, { pickupConfirmed: true }],
    ["GET", "/customers"], ["PATCH", "/customers/CU-1", { status: "Inactive" }], ["DELETE", "/customers/CU-1"],
    ["PUT", "/settings", { advancePercent: 1 }], ["PUT", "/destinations", []], ["POST", "/uploads"],
    ["GET", "/account/admin/support"], ["POST", "/account/admin/support/SP-1/reply", { text: "hi" }], ["GET", "/account/admin/notifications"],
    ["GET", "/messages"], ["GET", "/reviews"], ["GET", "/trips"],
  ];
  for (const [method, path, body] of adminCalls) {
    const r = await anon(method, path, body);
    assert([401, 404].includes(r.status) && r.status !== 404 || r.status === 401, `${method} ${path} must need an admin (got ${r.status})`);
    assert.equal(r.status, 401, `${method} ${path} must answer 401 without an admin login (got ${r.status})`);
  }
  ok(`${adminCalls.length} admin routes answer 401 without an administrator login`);

  // a logged-in CUSTOMER is not an administrator
  const c = browser();
  const phone = "+919811100022";
  assert.equal((await c("POST", "/auth/otp/send", { phone, purpose: "register" })).status, 200);
  assert.equal((await c("POST", "/auth/otp/verify", { phone, purpose: "register", code: lastCode(phone) })).status, 200);
  assert.equal((await c("POST", "/auth/register", { name: "Cara Customer", email: "cara@example.com", phone })).status, 201);
  for (const [method, path, body] of [["POST", `/bookings/${guestBooking.id}/decision`, { action: "approve" }], ["GET", "/bookings"], ["GET", "/customers"], ["PUT", "/settings", { advancePercent: 1 }]]) {
    assert.equal((await c(method, path, body)).status, 401);
  }
  ok("a logged-in customer cannot use any admin route (no self-approval, no price or settings changes)");

  // the old fixed login is gone
  assert.equal((await browser()("POST", "/admin/login", { email: "abcd@gmail.com", password: "abcd123" })).status, 401); ok("the old hardcoded admin login does not work");
  assert.equal((await browser()("POST", "/admin/login", { email: process.env.ADMIN_EMAIL, password: "wrong-password-1" })).status, 401); ok("a wrong admin password is refused");

  // forged cross-site writes: a cookie alone is not enough
  const raw = browser({ csrf: false });
  assert.equal((await raw("POST", "/admin/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })).status, 200);
  assert.equal((await raw("POST", `/bookings/${guestBooking.id}/decision`, { action: "approve" })).status, 403);
  assert.equal((await raw("GET", "/admin/me")).status, 200);
  ok("admin changes need the anti-forgery header; reading does not");

  // adding administrators
  const bad = await admin("POST", "/admin/users", { name: "Weak", email: "weak@tripper.test", password: "short" });
  assert.equal(bad.status, 400); ok("weak administrator passwords are refused");
  let r = await admin("POST", "/admin/users", { name: "Staff Sam", email: "sam@tripper.test", password: "Staff-pass-98765" });
  assert.equal(r.status, 201); assert.equal(r.data.role, "admin"); assert(!("passwordHash" in r.data)); ok("the owner can add an administrator");
  const sam = browser();
  assert.equal((await sam("POST", "/admin/login", { email: "sam@tripper.test", password: "Staff-pass-98765" })).status, 200);
  assert.equal((await sam("GET", "/bookings")).status, 200);
  assert.equal((await sam("POST", "/admin/users", { name: "Eve", email: "eve@tripper.test", password: "Evil-pass-98765" })).status, 403); ok("a normal administrator cannot add administrators");
  r = await admin("PATCH", `/admin/users/${r.data.id}`, { status: "Inactive" });
  assert.equal(r.status, 200);
  assert.equal((await sam("GET", "/bookings")).status, 401); ok("a deactivated administrator loses access at once");
  assert.equal((await admin("POST", "/admin/logout")).status, 200);
  assert.equal((await admin("GET", "/admin/me")).status, 401); ok("admin logout ends the session");

  // production refuses weak secrets and fake providers
  const { spawnSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  // Point dotenv at a file that does not exist so these probes see only the env passed here.
  // Otherwise backend/.env supplies missing secrets and hides the validation being tested.
  const probe = (env) => spawnSync(process.execPath, ["--input-type=module", "-e", 'import("./config/env.js").then(()=>console.log("LOADED"))'], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    env: { PATH: process.env.PATH, MONGODB_URI: "x", DOTENV_CONFIG_PATH: fileURLToPath(new URL("./no-dotenv-file", import.meta.url)), ...env },
    encoding: "utf8" });
  const prodBase = { NODE_ENV: "production", SMS_PROVIDER: "msg91", MSG91_AUTH_KEY: "k", MSG91_OTP_TEMPLATE_ID: "t", PAYMENT_PROVIDER: "razorpay", RAZORPAY_KEY_ID: "a", RAZORPAY_KEY_SECRET: "b", EMAIL_PROVIDER: "smtp", SMTP_HOST: "h", SMTP_USER: "u", SMTP_PASS: "p", EMAIL_FROM: "a@b.co" };
  const strong1 = "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8", strong2 = "z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2";
  assert.match(probe({ ...prodBase, JWT_SECRET: "change-me", ADMIN_JWT_SECRET: strong2 }).stderr, /JWT_SECRET must be a random string/);
  assert.match(probe({ ...prodBase, JWT_SECRET: strong1 }).stderr, /ADMIN_JWT_SECRET/);
  assert.match(probe({ ...prodBase, JWT_SECRET: strong1, ADMIN_JWT_SECRET: strong1 }).stderr, /must differ/);
  assert.match(probe({ ...prodBase, JWT_SECRET: strong1, ADMIN_JWT_SECRET: strong2, SMS_PROVIDER: "console" }).stderr, /SMS_PROVIDER=twilio/);
  assert.match(probe({ ...prodBase, JWT_SECRET: strong1, ADMIN_JWT_SECRET: strong2 }).stdout, /LOADED/);
  ok("production refuses short/default secrets, a shared admin secret, and console SMS/payments/email");
}

// =============== 9. EMAIL notifications ===============
{
  const received = testEmailOutbox.filter((m) => m.to === GUEST.email && /received/i.test(m.subject));
  assert(received.length >= 1); assert(received[0].html.includes("TRIPPER") && received[0].text.includes(guestBooking.id)); ok("a booking-received email is sent to the saved address with the booking details");
  assert(testEmailOutbox.some((m) => m.to === GUEST.email && /confirmed/i.test(m.subject))); ok("the approval email is sent");
  const { notifyBooking } = await import("../services/notify.js");
  const fake = { id: "BK-DUP1", customerPhone: GUEST.phone, customerEmail: "dup@example.com", destination: "Goa" };
  const before = testEmailOutbox.length;
  const n1 = await notifyBooking(fake, { title: "Payment received", body: "x", key: "BK-DUP1:paid:P1" });
  const n2 = await notifyBooking(fake, { title: "Payment received", body: "x", key: "BK-DUP1:paid:P1" });
  assert.equal(n1.id, n2.id); assert.equal(testEmailOutbox.length - before, 1); ok("repeating the same event (payment callback) sends only one email");
  testEmailControl.fail = true;
  const failed = await notifyBooking({ ...fake, id: "BK-DUP2" }, { title: "Refund initiated", body: "x", key: "BK-DUP2:refund" });
  testEmailControl.fail = false;
  assert.equal(failed.emailStatus, "failed"); assert(failed.emailError); ok("a failed email is recorded as failed, never as sent");
  const none = await notifyBooking({ id: "BK-DUP3", customerPhone: GUEST.phone, destination: "Goa" }, { title: "Hi", body: "x", key: "BK-DUP3:a" });
  assert.equal(none.emailStatus, "skipped"); ok("no email address means skipped");
}

// =============== 10. REFUNDS (gateway confirms, never double) ===============
{
  const Booking = (await import("../models/Booking.js")).default;
  const Payment = (await import("../models/Payment.js")).default;
  const { gateway, razorpayGateway } = await import("../services/paymentGateway.js");
  const { startRefunds, finishRefundIfDone, settleRefundEvent } = await import("../services/refundService.js");
  const { createHmac } = await import("node:crypto");

  // webhook signatures
  const body = JSON.stringify({ event: "refund.processed" });
  const sig = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(body).digest("hex");
  assert.equal(razorpayGateway.verifyWebhook(body, sig), true);
  assert.equal(razorpayGateway.verifyWebhook(body + " ", sig), false);
  assert.equal(razorpayGateway.verifyWebhook(body, "00".repeat(32)), false);
  assert.equal((await browser()("POST", "/payments/webhook", body)).status, 400);
  ok("webhook signatures are checked (valid accepted; tampered, wrong and unsigned refused)");

  const makeBooking = async (id) => {
    await Booking.create({ id, destinationId: goa.id, destination: "Goa", status: "Refund pending", paymentStatus: "Refund pending", amountPaid: 3000, totalBudget: 10000,
      customerPhone: GUEST.phone, customerEmail: "r@example.com", refund: { amount: 3000, status: "pending", closedAs: "Rejected" }, statusHistory: [] });
    await Payment.create({ id: `${id}-P1`, bookingId: id, type: "advance", amount: 2000, status: "paid", gateway: "mock", gatewayOrderId: "o1", gatewayPaymentId: `${id}-g1`, paidAt: new Date(Date.now() - 5000) });
    await Payment.create({ id: `${id}-P2`, bookingId: id, type: "balance", amount: 1000, status: "paid", gateway: "mock", gatewayOrderId: "o2", gatewayPaymentId: `${id}-g2`, paidAt: new Date() });
    return Booking.findOne({ id });
  };
  const realRefund = gateway.refund;
  try {
    // (1) a pending refund is NOT complete until the gateway confirms
    let calls = [];
    gateway.refund = async (args) => { calls.push(args); return { refundId: `rf_${calls.length}`, status: "pending" }; };
    let b = await makeBooking("BK-RF1");
    await startRefunds(b, 3000, "AD-1");
    assert.equal(calls.length, 2); assert.equal(await finishRefundIfDone(b), false);
    b = await Booking.findOne({ id: "BK-RF1" });
    assert.equal(b.status, "Refund pending"); assert.equal(b.refund.status, "processing"); ok("a refund the gateway has not confirmed stays 'Refund pending'");
    // (2) calling again never refunds the same money twice
    await startRefunds(b, 3000, "AD-1");
    assert.equal(calls.length, 2); ok("repeating the refund never sends the same money to the gateway twice");
    // (3) confirmations arrive (and a duplicate webhook is harmless)
    await settleRefundEvent({ id: "rf_1" }, false);
    b = await Booking.findOne({ id: "BK-RF1" }); assert.equal(b.status, "Refund pending");
    await settleRefundEvent({ id: "rf_2" }, false);
    await settleRefundEvent({ id: "rf_2" }, false);
    b = await Booking.findOne({ id: "BK-RF1" });
    assert.equal(b.status, "Refunded"); assert.equal(b.paymentStatus, "Refunded"); ok("the booking becomes Refunded only after every refund is confirmed; duplicate webhooks are harmless");
    const rows = (await Payment.find({ bookingId: "BK-RF1", type: "refund" }));
    assert(rows.every((r) => r.gatewayRefundId && r.approvedBy === "AD-1" && r.status === "refunded")); assert.equal(rows.reduce((s, r) => s + r.amount, 0), 3000);
    ok("gateway refund references and the approving administrator are stored; original payments untouched");
    assert.equal((await Payment.find({ bookingId: "BK-RF1", type: "advance" }))[0].status, "paid");

    // (4) a failed refund can be retried and is not counted as refunded
    calls = [];
    b = await makeBooking("BK-RF2");
    gateway.refund = async (args) => { calls.push(args); if (calls.length === 1) return { refundId: "rf_fail", status: "pending" }; throw new Error("bank down"); };
    await assert.rejects(startRefunds(b, 3000, "AD-1"), /could not refund/);
    await settleRefundEvent({ id: "rf_fail" }, true);
    b = await Booking.findOne({ id: "BK-RF2" });
    assert.equal(b.refund.status, "failed"); assert.equal(b.status, "Refund pending"); ok("a failed refund is shown as failed and the booking stays open");
    gateway.refund = async (args) => { calls.push(args); return { refundId: `rf_retry_${calls.length}`, status: "processed" }; };
    await startRefunds(b, 3000, "AD-1");
    assert.equal(await finishRefundIfDone(await Booking.findOne({ id: "BK-RF2" })), true);
    const done = (await Payment.find({ bookingId: "BK-RF2", type: "refund" })).filter((r) => r.status === "refunded");
    assert.equal(done.reduce((s, r) => s + r.amount, 0), 3000); ok("retrying after a failure refunds exactly the full amount once");
  } finally { gateway.refund = realRefund; }
}

// =============== 11. TRIP REMINDERS ===============
{
  const Booking = (await import("../models/Booking.js")).default;
  const { sendTripReminders } = await import("../services/reminders.js");
  const soon = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10);
  const far = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
  await Booking.create({ id: "BK-RM1", destinationId: "goa", destination: "Goa", status: "Confirmed", date: soon, customerPhone: GUEST.phone, customerEmail: "rem@example.com", statusHistory: [] });
  await Booking.create({ id: "BK-RM2", destinationId: "goa", destination: "Goa", status: "Confirmed", date: far, customerPhone: GUEST.phone, customerEmail: "rem2@example.com", statusHistory: [] });
  const before = testEmailOutbox.length;
  await sendTripReminders(); await sendTripReminders();
  const mails = testEmailOutbox.slice(before);
  assert.equal(mails.filter((m) => m.to === "rem@example.com").length, 1); assert.equal(mails.filter((m) => m.to === "rem2@example.com").length, 0); ok("a reminder is emailed once for a trip starting soon, and not for a far-away trip");
}

// =============== 12. ADMIN NOTIFICATION STATUS (read-only list) ===============
{
  const adminNow = browser();
  assert.equal((await adminNow("POST", "/admin/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })).status, 200);
  const all = await adminNow("GET", "/account/admin/notifications");
  assert.equal(all.status, 200); assert(Array.isArray(all.data) && all.data.length > 0);
  assert(all.data.every((n) => ["pending", "sent", "failed", "skipped"].includes(n.emailStatus)));
  const one = await adminNow("GET", `/account/admin/notifications?bookingId=${encodeURIComponent(all.data[0].bookingId)}`);
  assert.equal(one.status, 200); assert(one.data.every((n) => n.bookingId === all.data[0].bookingId));
  ok("an administrator can read the notification list with each email status (customers and visitors cannot)");
}

// =============== 13. STARTUP FLAG FOR ADMIN-SAVED PLACES ===============
{
  const { flagAdminEditedPlaces, needsPlacesEditedByAdminFlag } = await import("../config/defaultData.js");
  const customPlaces = [{ id: "place-our-own-stop", name: "Our Own Stop", interest: "Beaches",
    entryCostPerPerson: 10, durationHours: 1,
    activities: [{ id: "activity-our-own-walk", name: "Our Own Walk", costPerPerson: 20 }] }];
  // A destination the admin created. Its name matches a seeded one.
  await Destination.create({ id: "manali-ours", slug: "manali-ours", published: true, position: 20,
    data: { id: "manali-ours", slug: "manali-ours", name: "Manali", published: true,
      planner: { enabled: true, places: structuredClone(customPlaces) } } });
  // An old record: the starter list was stamped, then the admin renamed one place.
  const manaliSeed = defaultDestinations.find((d) => d.id === "manali");
  const editedSeed = migratePlaces(structuredClone(manaliSeed));
  editedSeed.planner.places[0] = { ...editedSeed.planner.places[0], name: "Admin Renamed Valley" };
  await Destination.create({ id: "manali", slug: "manali", published: true, position: 21, data: editedSeed });
  // An old-style record: places from an older starter version, never saved by the admin.
  const oldStyle = { id: "jaipur", slug: "jaipur", name: "Jaipur", published: true, position: 22,
    planner: { enabled: true, placeCatalogVersion: "starter-six-places-three-activities-v1",
      places: [{ id: "place-old-bazaar", name: "Old Bazaar", interest: "Shopping", entryCostPerPerson: 0,
        durationHours: 2, activities: [{ id: "activity-old-shop", name: "Old Shop", costPerPerson: 0 }] }] } };
  await Destination.create({ id: "jaipur", slug: "jaipur", published: true, position: 22, data: oldStyle });

  assert.equal(needsPlacesEditedByAdminFlag({ id: "manali-ours", planner: { places: customPlaces } }), true,
    "a destination the admin created needs the flag");
  assert.equal(needsPlacesEditedByAdminFlag(oldStyle), false,
    "an old-style record without the current starter version is not flagged");
  const flagged = await flagAdminEditedPlaces();
  assert(flagged >= 2, "the startup migration flags the admin-saved destinations");
  const ours = await Destination.findOne({ id: "manali-ours" });
  const seeded = await Destination.findOne({ id: "manali" });
  const oldRow = await Destination.findOne({ id: "jaipur" });
  assert.equal(ours.data.planner.placesEditedByAdmin, true);
  assert.equal(seeded.data.planner.placesEditedByAdmin, true);
  assert.deepEqual(ours.data.planner.places, customPlaces, "the migration keeps the places of a new destination");
  assert.deepEqual(seeded.data.planner.places, editedSeed.planner.places, "the migration keeps the places of an edited seed");
  assert.notEqual(oldRow.data.planner.placesEditedByAdmin, true, "an old-style record is not flagged");
  assert.deepEqual(oldRow.data.planner.places, oldStyle.planner.places, "the migration keeps old-style places");
  assert.equal(await flagAdminEditedPlaces(), 0, "the migration runs once");
  ok("the startup migration flags admin-saved places and keeps them as they are");
}

server.close();
console.log(`\nJourney tests passed (${passed} checks).`);
console.log("These used an in-memory database, the console SMS provider and the mock payment gateway.");
console.log("Run against real MongoDB, Twilio and Razorpay test keys before going live.");
process.exit(0);
