// Phone numbers are stored in one format so "98173 39938", "+91 9817339938" and "09817339938" match.
// Indian 10-digit numbers get +91. Other countries must start with "+".
export function normalizePhone(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const plus = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (!plus) {
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
    if (digits.length !== 10) return "";
    return "+91" + digits;
  }
  if (digits.length < 8 || digits.length > 15) return "";
  return "+" + digits;
}

export function isValidIndianMobile(phone) {
  return /^\+91[6-9]\d{9}$/.test(phone);
}

// "+919817339938" -> "+91 ••••• •9938" for messages and screens
export function maskPhone(phone) {
  const p = String(phone || "");
  return p.length > 4 ? p.slice(0, 3) + " ••••• •" + p.slice(-4) : p;
}
