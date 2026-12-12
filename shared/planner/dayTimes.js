const DAY_TIME_LABELS = {
  dayStart: "Day starts",
  morningEndsAt: "Morning ends",
  eveningStartsAt: "Evening starts",
  nightStartsAt: "Night starts",
  eveningEndsAt: "Evening and night end",
  dayEnd: "Day ends",
  latestFirstActivity: "Latest first activity",
  breakfastStartsAt: "Breakfast starts",
  lunchStartsAt: "Lunch starts",
  dinnerStartsAt: "Dinner starts",
};

const STRICT_TIME = /^(0[1-9]|1[0-2]):[0-5]\d\s(AM|PM)$/;

function parseStrictTime(value) {
  if (typeof value !== "string" || !STRICT_TIME.test(value)) return null;
  const [clock, meridiem] = value.split(" ");
  const [hour, minute] = clock.split(":").map(Number);
  return (hour % 12 + (meridiem === "PM" ? 12 : 0)) * 60 + minute;
}

// Pure validation shared by the admin form and backend settings endpoint.
export function dayTimesError(dayTimes = {}) {
  const times = {};
  for (const [field, label] of Object.entries(DAY_TIME_LABELS)) {
    times[field] = parseStrictTime(dayTimes[field]);
    if (times[field] === null) return `${label} must be a valid time in hh:mm AM/PM format.`;
  }

  if (times.dayStart >= times.morningEndsAt) return "Day starts must be before Morning ends.";
  if (times.morningEndsAt >= times.eveningStartsAt) return "Morning ends must be before Evening starts.";
  if (times.eveningStartsAt > times.nightStartsAt) return "Evening starts must be at or before Night starts.";
  if (times.nightStartsAt >= times.eveningEndsAt) return "Night starts must be before Evening and night end.";
  if (times.dayStart >= times.dayEnd) return "Day starts must be before Day ends.";
  if (times.latestFirstActivity <= times.dayStart || times.latestFirstActivity > times.eveningEndsAt) {
    return "Latest first activity must be after Day starts and no later than Evening and night end.";
  }
  return "";
}
