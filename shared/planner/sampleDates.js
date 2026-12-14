// Sample run dates for the starter tickets and recommendations.
// Dates are always generated from today, so the samples stay bookable without a code change.
export const SAMPLE_LEAD_DAYS = 25;
export const SAMPLE_WINDOW_DAYS = 45;
export const SAMPLE_DATES_VERSION = "sample-ticket-dates-v1";

export const localDateString = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const parseLocalDate = (value) => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function addDays(date, offset) {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + offset);
  return next;
}

export const datePlusDays = (value, offset) => {
  if (!value) return "";
  const date = parseLocalDate(value);
  return date ? localDateString(addDays(date, Number(offset) || 0)) : value;
};

// A ticket with saved dates runs only on them. A ticket with weekdays runs on those days.
export const ticketMatchesDate = (ticket, isoDate) => {
  if (!isoDate) return true;
  if (Array.isArray(ticket?.availableDates) && ticket.availableDates.length > 0) {
    return ticket.availableDates.includes(isoDate);
  }
  if (Array.isArray(ticket?.daysOfWeek) && ticket.daysOfWeek.length > 0) {
    const parsed = parseLocalDate(isoDate);
    return parsed ? ticket.daysOfWeek.includes(parsed.getDay()) : true;
  }
  return true;
};

// Keep the weekday pattern of the old sample dates, but move them to the next weeks.
export function sampleAvailableDates(seedDates = [], today = new Date()) {
  const weekdays = [...new Set((Array.isArray(seedDates) ? seedDates : [])
    .map((value) => parseLocalDate(value)?.getDay())
    .filter((day) => Number.isInteger(day)))].sort();
  if (!weekdays.length) return [];
  const dates = [];
  for (let offset = SAMPLE_LEAD_DAYS; offset <= SAMPLE_WINDOW_DAYS && dates.length < 5; offset += 1) {
    const date = addDays(today, offset);
    if (weekdays.includes(date.getDay())) dates.push(localDateString(date));
  }
  return dates;
}

// The first round trip inside the sample window that both legs can run.
export function sampleDepartureDate(outbound, returnTransport, days, today = new Date()) {
  const nights = Math.max(0, (Number(days) || 2) - 1);
  for (let offset = SAMPLE_LEAD_DAYS; offset <= SAMPLE_WINDOW_DAYS; offset += 1) {
    const date = localDateString(addDays(today, offset));
    if (ticketMatchesDate(outbound, date) && ticketMatchesDate(returnTransport, datePlusDays(date, nights))) return date;
  }
  return localDateString(addDays(today, SAMPLE_LEAD_DAYS));
}
