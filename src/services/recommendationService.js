import { resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";
import { datePlusDays, ticketMatchesDate, sampleDepartureDate } from "../../shared/planner/sampleDates.js";
import { getMinDate, getMaxDate, getPackageEstimate, transportOptions, transportOptionKey } from "./plannerService.js";

export { datePlusDays, ticketMatchesDate };

export function reviewRecommendation(destination, item, rules) {
  const { planner } = destination;
  const routes = (planner.transport || []).filter(t => t.active !== false).flatMap(transportOptions);
  const outbound = routes.find(t => transportOptionKey(t) === item.transportOption);
  const cityId = item.pickupCityId || outbound?.pickupId;
  const city = rules.pickupCities?.find(c => c.id === cityId);
  const inbound = routes.find(t => transportOptionKey(t) === (item.returnTransportOption || item.transportOption));
  const hotel = planner.hotels?.find(h => h.id === item.hotelId);
  const issue = !city ? "Choose a starting city with round-trip transport."
    : !hotel ? "Choose an available hotel."
    : !outbound || outbound.pickupId !== cityId || outbound.direction === "checkout" ? "Choose transport from " + city.name + "."
    : !inbound || inbound.pickupId !== cityId || inbound.direction === "checkin" ? "Choose return transport to " + city.name + "."
    : !(item.activities ?? item.interests)?.length ? "Select at least one place or activity."
    : item.activities && resolvePlaceActivityKeys(destination, item.activities).length !== item.activities.length ? "Replace unavailable activities."
    : item.days < planner.minDays || item.days > planner.maxDays ? "Choose a duration within the planner limits."
    : "";
  if (issue) return { city, hotel, issue };
  const min = getMinDate(rules);
  const max = getMaxDate(rules);
  const valid = date => ticketMatchesDate(outbound, date) &&
    ticketMatchesDate(inbound, datePlusDays(date, (item.days || planner.minDays) - 1));
  const days = item.days || planner.minDays;
  let date = item.date || sampleDepartureDate(outbound, inbound, days);
  if (date < min || date > max || !valid(date)) {
    date = sampleDepartureDate(outbound, inbound, days);
    if (date < min) date = min;
    while (date <= max && !valid(date)) date = datePlusDays(date, 1);
  }
  if (date > max) {
    return { city, hotel, issue: "Choose a date and duration with available transport both ways." };
  }
  const estimate = getPackageEstimate({ ...destination, planner: { ...planner, recommendedPackage: { ...item, date } } }, rules);
  const alternateDate = item.date && item.date !== date ? date : null;
  return { city, hotel, estimate, alternateDate, issue: estimate.ok ? "" : estimate.issues[0] };
}
