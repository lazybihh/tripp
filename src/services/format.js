// format.js — shared money and date formatters used by public and admin pages.
import { currencyCode, currencySymbol } from "./siteSettings.js";

// Parses "₹45,000" / 45000 / "45000.5" into a number (0 when it is not a number).
export const parseMoney = (value) => {
  const number = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(number) ? number : 0;
};

export const formatMoney = (value) => `${currencySymbol()}${Math.round(parseMoney(value)).toLocaleString("en-IN")}`;

export const formatShortMoney = (value) => {
  const n = parseMoney(value);
  if (n >= 10000000) return `${currencySymbol()}${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `${currencySymbol()}${(n / 100000).toFixed(1)}L`;
  return formatMoney(n);
};

export const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

// Whole rupees like "₹12,500", or "Unavailable" when the amount is not a finite number.
export const formatCurrency = (amount) =>
  Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currencyCode(),
        maximumFractionDigits: 0,
      }).format(amount)
    : "Unavailable";

// The trip planner's date box shows DD/MM/YY, while the app stores YYYY-MM-DD.
export const formatDateInput = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  return match ? `${match[3]}/${match[2]}/${match[1].slice(-2)}` : "";
};

// Adds the "/" while typing: "150" becomes "15/0", "151227" becomes "15/12/27".
export const formatDateDigits = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 6);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

// "15/12/27" becomes "2027-12-15". Returns "" for anything that is not a real date.
export const parseDateInput = (value) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = 2000 + Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

// Trip pages: "6 Nov 2026", or "Date not selected" when empty. Unparseable text is shown as typed.
export const formatTripDate = (value) => {
  if (!value) return "Date not selected";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// "2 adults + 1 kid (age 6)" as shown on the review and booking pages.
export const describePartyText = (adults, kids, kidAges) =>
  `${adults} adult${adults === 1 ? "" : "s"}` +
  (kids ? ` + ${kids} kid${kids === 1 ? "" : "s"} (age${kids === 1 ? "" : "s"} ${kidAges.join(", ")})` : "");
