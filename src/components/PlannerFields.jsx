import { useEffect, useMemo, useState } from "react";
import { FaBed, FaBus, FaCar, FaPlane, FaTrain } from "react-icons/fa";
import { FiNavigation } from "react-icons/fi";
import uploadService from "../services/uploadService";
import { DEFAULT_MEALS_COVERED, DEFAULT_PLANNER_RULES, MEAL_PLANS, defaultMealPrice, estimateTripCost, generateTripSchedule, getMaxDate, getMinDate, getPackageEstimate, getHotelRoomTypes, mealPlanOf } from "../services/plannerService.js";
import { validatePlannerData } from "../services/plannerService.js";
import ScheduleFields from "./ScheduleFields";
import TicketPricingFields from "./TicketPricingFields";
import { SearchSelect } from "./SharedUi";
import { optionalNumber, resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";
import {
  BED_TYPES, DEFAULT_FREE_BED_AGE, MAX_BEDS_PER_TYPE, MAX_EXTRA_BEDS, MAX_FREE_BED_AGE,
  bedPlaces, defaultBeds, describeBeds, extraBedPriceOf, extraBedsOf, freeBedAgeOf, roomBeds, roomGuestLimit, roomQuote, roomsForParty,
} from "../../shared/planner/beds.js";
import "./PlannerFields.css";

import { PROPERTY_TYPES as STAY_TYPES, STAR_LEVELS, SUGGESTED_INTERESTS, MAX_INTEREST_NAME, TRANSPORT_CLASS_PRESETS, TRANSPORT_MODES, hotelImages, hotelStars, transportOptionKey, transportOptions } from "../services/plannerService.js";

// The trip planner editor is split into blocks so each admin page can show only its own part:
//   RecommendedPackageEditor -> Destination > Content
//   StaysEditor              -> Destination > Stays
//   TransportEditor          -> Destination > Transport
//   InterestsEditor          -> Destination > Places & Activities (before ScheduleFields)
// Every block receives the whole planner and calls onChange(nextPlanner); the page decides which keys it saves.
// The default export still renders all blocks together.
export const DEFAULT_PLANNER = {
  enabled: false,
  minDays: 2,
  maxDays: 15,
  hotels: [],
  transport: [],
  interests: [],
  places: [],
  itinerary: [],
};

const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const numberInput = (value) => optionalNumber(value) ?? "";
const packagePrice = (value) => `₹${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;
const placeKey = (place) => String(place?.id || place?.name || "");
const expandPackageKeys = (planner, keys) => resolvePlaceActivityKeys({ planner }, keys);
const keysForPackage = (planner, recommended) => {
  const places = Array.isArray(planner?.places) ? planner.places : [];
  if (Array.isArray(recommended?.activities)) return expandPackageKeys(planner, recommended.activities);
  const categories = Array.isArray(recommended?.interests) ? recommended.interests : [];
  return places.filter((place) => categories.includes(place.interest)).flatMap((place) =>
    (place.activities || []).length ? place.activities.map((activity) => `${placeKey(place)}:${activity.id}`) : [placeKey(place)]);
};
const packageActivitiesThatFit = (planner, activityKeys, days, rules) => {
  const places = Array.isArray(planner?.places) ? planner.places : [];
  const resolved = expandPackageKeys(planner, activityKeys);
  const selected = places.filter((place) => resolved.includes(placeKey(place)) ||
    (place.activities || []).some((activity) => resolved.includes(`${placeKey(place)}:${activity.id}`)));
  const categories = [...new Set(selected.map((place) => place.interest).filter(Boolean))];
  const schedule = generateTripSchedule(
    { planner }, Number(days) || 1, categories, rules, resolved
  ).days;
  const scheduledNames = new Set((schedule || []).flatMap((day) =>
    (day.schedule || []).map((activity) => String(activity.title || "").trim().toLowerCase())
  ));
  return selected.filter((place) => scheduledNames.has(String(place.name || "").trim().toLowerCase()))
    .flatMap((place) => resolved.filter((key) => key === placeKey(place) || key.startsWith(`${placeKey(place)}:`)));
};

// Warnings for a SAVED recommended package that points at a hotel, transport option or
// activity that no longer exists (for example after a hotel was removed on the Stays page).
export function getPackageWarnings(planner, rules = DEFAULT_PLANNER_RULES) {
  const recommended = planner?.recommendedPackage;
  if (!recommended || typeof recommended !== "object" || Array.isArray(recommended)) return [];
  const warnings = [];
  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  const options = (Array.isArray(planner.transport) ? planner.transport : []).flatMap(transportOptions);
  const outboundOptions = options.filter((option) => !option.direction || ["both", "checkin"].includes(option.direction));
  const returnOptions = options.filter((option) => !option.direction || ["both", "checkout"].includes(option.direction));
  const interests = Array.isArray(planner.interests) ? planner.interests : [];
  if (recommended.hotelId && !hotels.some((hotel) => hotel.id === recommended.hotelId)) {
    warnings.push("The recommended package uses a hotel that no longer exists.");
  }
  if (recommended.transportOption && !outboundOptions.some((option) => transportOptionKey(option) === recommended.transportOption)) {
    warnings.push("The recommended package uses a transport option that no longer exists.");
  }
  if (recommended.returnTransportOption && !returnOptions.some((option) => transportOptionKey(option) === recommended.returnTransportOption)) {
    warnings.push("The recommended package uses a return transport option that no longer exists.");
  }
  if (Array.isArray(recommended.activities)) {
    const missing = recommended.activities.length - resolvePlaceActivityKeys({ planner }, recommended.activities).length;
    if (missing > 0) warnings.push(`${missing} activit${missing === 1 ? "y" : "ies"} in the recommended package no longer exist${missing === 1 ? "s" : ""}.`);
  } else if (Array.isArray(recommended.interests)) {
    const missing = recommended.interests.filter((name) => !interests.some((interest) => interest.name === name));
    if (missing.length) warnings.push(`The recommended package uses interests that no longer exist: ${missing.join(", ")}.`);
  }
  const minDays = Number(planner.minDays);
  const maxDays = Number(planner.maxDays);
  if (Number.isInteger(recommended.days) && Number.isFinite(minDays) && Number.isFinite(maxDays) &&
    (recommended.days < minDays || recommended.days > maxDays)) {
    warnings.push(`The package length (${recommended.days} days) is outside the planner limits (${minDays} to ${maxDays} days).`);
  }
  return warnings;
}

const plannerOf = (value) => (value && typeof value === "object" ? value : DEFAULT_PLANNER);

/* ---------------- RECOMMENDED PACKAGE ---------------- */
// Hotels, transport and activities are picked from the planner data saved by the other pages.
// onChange(nextPlanner, { auto: true }) is used when the editor tidies the package itself (not a user edit).
export function RecommendedPackageEditor({ value, onChange, rules = DEFAULT_PLANNER_RULES }) {
  const planner = plannerOf(value);
  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  const transport = Array.isArray(planner.transport) ? planner.transport : [];
  const interests = Array.isArray(planner.interests) ? planner.interests : [];
  const recommendedPackage = planner.recommendedPackage || {};
  const [packageActivitySearch, setPackageActivitySearch] = useState("");
  const [packageActivityFilter, setPackageActivityFilter] = useState("All");
  const packagePlaces = Array.isArray(planner.places) ? planner.places : [];
  const packageDays = Number(recommendedPackage.days) || Number(planner.minDays) || 1;
  const selectedPackageActivityKeys = useMemo(() => packageActivitiesThatFit(
    planner,
    keysForPackage(planner, recommendedPackage),
    packageDays,
    rules || DEFAULT_PLANNER_RULES
  ), [planner, recommendedPackage.activities, recommendedPackage.interests, packageDays, rules]);
  const selectedPackageActivities = packagePlaces.filter((place) => selectedPackageActivityKeys.includes(placeKey(place)) ||
    (place.activities || []).some((activity) => selectedPackageActivityKeys.includes(`${placeKey(place)}:${activity.id}`)));
  const selectedPackageInterests = [...new Set(selectedPackageActivities.map((place) => place.interest).filter(Boolean))];
  const visiblePackageActivities = packagePlaces.filter((place) => (place.activities || []).length
    ? place.activities.some((activity) => (packageActivityFilter === "All" || activity.interest === packageActivityFilter) &&
      `${place.name || ""} ${place.description || ""} ${activity.name || ""} ${activity.description || ""}`.toLowerCase().includes(packageActivitySearch.trim().toLowerCase()))
    : (packageActivityFilter === "All" || place.interest === packageActivityFilter) &&
      `${place.name || ""} ${place.description || ""}`.toLowerCase().includes(packageActivitySearch.trim().toLowerCase()));
  const packageActivityKeys = packagePlaces.flatMap((place) => [
    placeKey(place),
    ...(place.activities || []).map((activity) => `${placeKey(place)}:${activity.id}`),
  ]);
  const addablePackageActivityKeys = useMemo(() => new Set(packageActivityKeys.filter((key) => {
    if (selectedPackageActivityKeys.includes(key) || selectedPackageActivityKeys.includes(key.split(":")[0])) return false;
    const proposed = [...selectedPackageActivityKeys, key];
    const fit = packageActivitiesThatFit(
      planner, proposed, packageDays,
      rules || DEFAULT_PLANNER_RULES
    );
    return proposed.every((activityKey) => fit.includes(activityKey));
  })), [packageActivityKeys.join("|"), selectedPackageActivityKeys, planner, packageDays, rules]);
  const transportChoices = transport.flatMap(transportOptions);
  const outboundChoices = transportChoices.filter((option) => !option.direction || ["both", "checkin"].includes(option.direction));
  const returnChoices = transportChoices.filter((option) => !option.direction || ["both", "checkout"].includes(option.direction));
  const update = (patch, meta) => onChange({ ...planner, ...patch }, meta);
  const updatePackage = (patch, meta) => {
    const next = {
        days: Number(planner.minDays) || 1,
        hotelId: "",
        transportOption: "",
        interests: [],
        ...recommendedPackage,
        ...patch,
      };
    const keys = Array.isArray(patch.activities)
      ? patch.activities
      : Array.isArray(next.activities)
        ? next.activities
        : keysForPackage(planner, next);
    const activities = packageActivitiesThatFit(
      planner, keys, next.days,
      rules || DEFAULT_PLANNER_RULES
    );
    const categories = [...new Set(packagePlaces
      .filter((place) => activities.includes(placeKey(place)) ||
        (place.activities || []).some((activity) => activities.includes(`${placeKey(place)}:${activity.id}`)))
      .map((place) => place.interest).filter(Boolean))];
    update({ recommendedPackage: { ...next, activities, interests: categories } }, meta);
  };
  useEffect(() => {
    if (!planner.recommendedPackage) return;
    const currentKeys = resolvePlaceActivityKeys({ planner }, recommendedPackage.activities || []);
    const alreadyNormalized = Array.isArray(recommendedPackage.activities) &&
      currentKeys.length === selectedPackageActivityKeys.length &&
      currentKeys.every((key, index) => key === selectedPackageActivityKeys[index]);
    if (alreadyNormalized) return;
    updatePackage({ activities: selectedPackageActivityKeys }, { auto: true });
  }, [planner.recommendedPackage, recommendedPackage.activities, selectedPackageActivityKeys]);
  const packageForEstimate = {
    ...planner,
    recommendedPackage: {
      ...recommendedPackage,
      activities: selectedPackageActivityKeys,
      interests: selectedPackageInterests,
    },
  };
  const packageEstimate = getPackageEstimate({ published: true, planner: packageForEstimate }, rules || DEFAULT_PLANNER_RULES);
  const packageMinDays = Math.max(1, Number(planner.minDays) || 1);
  const packageMaxDays = Math.max(packageMinDays, Number(planner.maxDays) || packageMinDays);
  const packageDayOptions = Array.from(
    { length: packageMaxDays - packageMinDays + 1 },
    (_, index) => packageMinDays + index
  );

  const pickupCities = Array.isArray(rules?.pickupCities) && rules.pickupCities.length
    ? rules.pickupCities
    : DEFAULT_PLANNER_RULES.pickupCities;
  const packagePickupCityId = recommendedPackage.pickupCityId || "";
  const packageOutboundChoices = packagePickupCityId
    ? outboundChoices.filter((option) => option.pickupId === packagePickupCityId)
    : outboundChoices;
  const packageReturnChoices = packagePickupCityId
    ? returnChoices.filter((option) => option.pickupId === packagePickupCityId)
    : returnChoices;

  const suggestPackage = () => {
    const minDays = Math.max(1, Number(planner.minDays) || 1);
    const maxDays = Math.max(minDays, Number(planner.maxDays) || minDays);
    const sortedHotels = [...hotels].sort((first, second) =>
      (optionalNumber(first.pricePerPersonPerDay ?? first.pricePerNight) ?? Infinity) -
      (optionalNumber(second.pricePerPersonPerDay ?? second.pricePerNight) ?? Infinity)
    );
    const middleHotel = sortedHotels[Math.floor(sortedHotels.length / 2)];
    // Keep the saved pickup city. If it has no transport, pick a city that does, so the
    // suggested legs never come from an unrelated city.
    const pickupWithRoutes = packagePickupCityId && outboundChoices.some((option) => option.pickupId === packagePickupCityId)
      ? packagePickupCityId
      : pickupCities.find((city) => outboundChoices.some((option) => option.pickupId === city.id))?.id || "";
    const cityOutbound = pickupWithRoutes
      ? outboundChoices.filter((option) => option.pickupId === pickupWithRoutes)
      : outboundChoices;
    const intercityOutbound = cityOutbound.filter((option) => Boolean(option.pickupId));
    const outboundPool = intercityOutbound.length ? intercityOutbound : cityOutbound;
    const cheapestTransport = outboundPool.reduce(
      (cheapest, option) => !cheapest || (optionalNumber(option.price) ?? Infinity) < (optionalNumber(cheapest.price) ?? Infinity) ? option : cheapest,
      null
    );
    const sameReturn = cheapestTransport && returnChoices.find((option) => transportOptionKey(option) === transportOptionKey(cheapestTransport));
    const matchingCityReturn = cheapestTransport?.pickupId
      ? returnChoices.filter((option) => option.pickupId === cheapestTransport.pickupId)
      : returnChoices;
    const returnPool = matchingCityReturn.length ? matchingCityReturn : returnChoices;
    const cheapestReturn = sameReturn || returnPool.reduce(
      (cheapest, option) => !cheapest || (optionalNumber(option.returnPrice) ?? optionalNumber(option.price) ?? 0) < (optionalNumber(cheapest.returnPrice) ?? optionalNumber(cheapest.price) ?? 0) ? option : cheapest,
      null
    );
    const suggestedActivities = interests.slice(0, 3).map((interest) =>
      packagePlaces.find((place) => place.interest === interest.name)
    ).filter(Boolean).map((place) =>
      (place.activities || []).length ? `${placeKey(place)}:${place.activities[0].id}` : placeKey(place)
    );
    updatePackage({
      days: Math.min(maxDays, Math.max(minDays, Number(recommendedPackage.days) || minDays)),
      hotelId: middleHotel?.id || "",
      pickupCityId: pickupWithRoutes,
      transportOption: cheapestTransport ? transportOptionKey(cheapestTransport) : "",
      returnTransportOption: cheapestReturn ? transportOptionKey(cheapestReturn) : "",
      activities: suggestedActivities,
    });
  };

  const cityLabelFor = (option) => {
    if (!option?.pickupId) return "Local at destination";
    const city = pickupCities.find((item) => item.id === option.pickupId);
    if (!city) return option.pickupId;
    return city.state && city.state.toLowerCase() !== city.name.toLowerCase()
      ? `${city.name}, ${city.state}`
      : city.name;
  };
  const selectedOutboundOption = outboundChoices.find((option) => transportOptionKey(option) === recommendedPackage.transportOption) || null;
  const selectedRouteOrigin = selectedOutboundOption?.pickupId ? cityLabelFor(selectedOutboundOption) : "";

  return (
    <div className="planner-fields-group planner-recommended-package">
      <div className="planner-fields-group-title">
        <div>
          <h4>Recommended package (for 1 person)</h4>
          <p className="planner-fields-hint">The estimate includes rooms, selected meals, both transport legs and the selected activities. Saving updates this destination's starting price.</p>
        </div>
        <button type="button" onClick={suggestPackage}>Suggest package</button>
      </div>
      <div className="planner-package-grid">
        <label>
          Package duration
          <select
            value={recommendedPackage.days ?? packageMinDays}
            onChange={(event) => updatePackage({ days: Number(event.target.value) })}
          >
            {packageDayOptions.map((days) => (
              <option key={days} value={days}>{days} Days / {Math.max(0, days - 1)} Nights</option>
            ))}
          </select>
        </label>
        <label>
          Going date
          <input
            type="date"
            required
            value={recommendedPackage.date || ""}
            min={getMinDate(rules)}
            max={getMaxDate(rules)}
            onChange={(event) => updatePackage({ date: event.target.value })}
          />
        </label>
        <label>
          Pickup city
          <select
            value={packagePickupCityId}
            onChange={(event) => {
              const pickupCityId = event.target.value;
              const keepsTransport = !pickupCityId || outboundChoices.some((option) =>
                transportOptionKey(option) === recommendedPackage.transportOption && option.pickupId === pickupCityId);
              updatePackage({
                pickupCityId,
                ...(keepsTransport ? {} : { transportOption: "", returnTransportOption: "" }),
              });
            }}
          >
            <option value="">Any pickup city</option>
            {pickupCities.map((city) => (
              <option key={city.id} value={city.id}>{city.name}{city.state && city.state.toLowerCase() !== city.name.toLowerCase() ? `, ${city.state}` : ""}</option>
            ))}
          </select>
        </label>
        <label>
          Hotel
          <select
            value={recommendedPackage.hotelId || ""}
            onChange={(event) => updatePackage({ hotelId: event.target.value })}
          >
            <option value="">Select a hotel</option>
            {recommendedPackage.hotelId && !hotels.some((hotel) => hotel.id === recommendedPackage.hotelId) &&
              <option value={recommendedPackage.hotelId}>Unavailable hotel</option>}
            {hotels.map((hotel) => (
              <option key={hotel.id} value={hotel.id}>
                {hotel.name} · {hotel.type} · {getHotelRoomTypes(hotel)[0]?.label || "Room"} · {packagePrice(getHotelRoomTypes(hotel)[0]?.pricePerRoomPerNight)}/room/night
              </option>
            ))}
          </select>
        </label>
        <label>
          Transport{selectedRouteOrigin ? ` (From ${selectedRouteOrigin})` : ""}
          <select
            value={recommendedPackage.transportOption || ""}
            onChange={(event) => updatePackage({ transportOption: event.target.value })}
          >
            <option value="">Select transport</option>
            {recommendedPackage.transportOption &&
            !outboundChoices.some((option) => transportOptionKey(option) === recommendedPackage.transportOption) &&
              <option value={recommendedPackage.transportOption}>Unavailable transport option</option>}
            {packageOutboundChoices.map((option) => {
              const key = transportOptionKey(option);
              return (
                <option key={key} value={key}>
                  {option.mode} · {option.name}{option.className ? ` · ${option.className}` : ""} · {cityLabelFor(option)} · {packagePrice(option.price)}
                </option>
              );
            })}
          </select>
        </label>
        <label>
          Return transport
          <select value={recommendedPackage.returnTransportOption || ""} onChange={(event) => updatePackage({ returnTransportOption: event.target.value })}>
            <option value="">Same as going (when available)</option>
            {packageReturnChoices.map((option) => {
              const key = transportOptionKey(option);
              return <option key={key} value={key}>{option.mode} · {option.name}{option.className ? ` · ${option.className}` : ""} · {cityLabelFor(option)} · {packagePrice(optionalNumber(option.returnPrice) ?? optionalNumber(option.price) ?? 0)}</option>;
            })}
          </select>
        </label>
        <fieldset className="planner-package-activities">
          <legend>Activities</legend>
          {packagePlaces.length > 0 ? (
            <details className="planner-package-picker">
              <summary>
                {selectedPackageActivityKeys.length
                  ? `${selectedPackageActivityKeys.length} activities selected`
                  : "Choose activities for this package"}
                <span aria-hidden="true">⌄</span>
              </summary>
              <div className="planner-package-picker-panel">
                <input
                  type="search"
                  value={packageActivitySearch}
                  onChange={(event) => setPackageActivitySearch(event.target.value)}
                  placeholder="Search activities..."
                  aria-label="Search package activities"
                />
                <div className="planner-package-filters" aria-label="Filter package activities by interest">
                  {["All", ...interests.map((item) => item.name).filter((name) => name !== "All")].map((name) => (
                    <button
                      type="button"
                      key={name}
                      className={packageActivityFilter === name ? "active" : ""}
                      aria-pressed={packageActivityFilter === name}
                      onClick={() => setPackageActivityFilter(name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="planner-package-activity-list">
                  {visiblePackageActivities.length ? visiblePackageActivities.map((place) => {
                    const key = placeKey(place);
                    const visitOnlySelected = selectedPackageActivityKeys.includes(key);
                    const visitOnlyAddable = visitOnlySelected || addablePackageActivityKeys.has(key);
                    const filteredActivities = (place.activities || []).filter((activity) => (packageActivityFilter === "All" || activity.interest === packageActivityFilter) &&
                      `${place.name || ""} ${activity.name || ""} ${activity.description || ""}`.toLowerCase().includes(packageActivitySearch.trim().toLowerCase()));
                    const hasEntryFee = Number(place.entryCostPerPerson) > 0;
                    const visitLabel = hasEntryFee ? "Entry fee" : "Visit only";
                    return <div key={key} className="planner-package-place"><strong>{place.name}</strong>
                      <label className={`planner-package-activity${visitOnlySelected ? " is-selected" : ""}${!visitOnlySelected && !visitOnlyAddable ? " is-disabled" : ""}`}>
                        <input
                          type="checkbox"
                          checked={visitOnlySelected}
                          disabled={!visitOnlyAddable}
                          title={!visitOnlyAddable ? "This place does not fit the package schedule." : undefined}
                          onChange={() => updatePackage({
                            activities: visitOnlySelected
                              ? selectedPackageActivityKeys.filter((activityKey) => activityKey !== key)
                              : [...selectedPackageActivityKeys.filter((activityKey) => activityKey !== key && !activityKey.startsWith(`${key}:`)), key],
                          })}
                        />
                        <span><strong>{visitLabel}</strong><small>{place.interest}{hasEntryFee ? ` · ₹${Number(place.entryCostPerPerson)}/person` : " · Free"}</small></span>
                      </label>
                      {filteredActivities.map((activity) => {
                        const childKey = `${key}:${activity.id}`;
                        const selected = selectedPackageActivityKeys.includes(childKey);
                        const addable = !visitOnlySelected && (selected || addablePackageActivityKeys.has(childKey));
                        return <label className={`planner-package-activity${selected ? " is-selected" : ""}${!selected && !addable ? " is-disabled" : ""}`} key={childKey}>
                          <input type="checkbox" checked={selected} disabled={!addable}
                            title={visitOnlySelected ? `${visitLabel} is selected for this place.` : !addable ? "This activity does not fit the package schedule." : undefined}
                            onChange={() => {
                              if (visitOnlySelected) return;
                              updatePackage({ activities: selected
                                ? selectedPackageActivityKeys.filter((activityKey) => activityKey !== childKey)
                                : [...selectedPackageActivityKeys, childKey] });
                            }} />
                          <span><strong>{activity.name}</strong><small>{place.interest} · ₹{Number(activity.costPerPerson) || 0}/person</small></span>
                        </label>;
                      })}
                    </div>;
                  }) : <p className="planner-fields-hint">No activities match this search.</p>}
                </div>
              </div>
            </details>
          ) : (
            <p className="planner-fields-hint">Add activities to the planner inventory to choose them for this package.</p>
          )}
          {selectedPackageActivities.length > 0 && (
            <p className="planner-fields-hint planner-package-selected">
              Selected: {packagePlaces.flatMap((place) => selectedPackageActivityKeys.includes(placeKey(place))
                ? [`${place.name} (${Number(place.entryCostPerPerson) > 0 ? "Entry fee" : "Visit only"})`]
                : (place.activities || []).filter((activity) => selectedPackageActivityKeys.includes(`${placeKey(place)}:${activity.id}`))
                  .map((activity) => activity.name)).join(", ")}
            </p>
          )}
          {selectedPackageActivityKeys.length > 0 && addablePackageActivityKeys.size === 0 && (
            <p className="planner-fields-hint planner-package-selected" role="status">
              The package schedule is full. Add a day or remove an activity to choose another.
            </p>
          )}
        </fieldset>
      </div>
      <div className="planner-package-estimate">
        <strong>Estimated price per person</strong>
        <b>{packageEstimate.ok ? packagePrice(packageEstimate.total) : "Not available"}</b>
        <p className="planner-fields-hint">This package price becomes the destination’s starting price after you update the destination.</p>
        {packageEstimate.breakdown && (
          <dl>
            {["stay", "transport", "food", "activities"].map((item) => (
              <div key={item}>
                <dt>{item[0].toUpperCase() + item.slice(1)}</dt>
                <dd>{packagePrice(packageEstimate.breakdown[item])}</dd>
              </div>
            ))}
          </dl>
        )}
        {packageEstimate.issues.length > 0 && (
          <ul role="alert">
            {packageEstimate.issues.map((issue) => <li key={issue}>{issue}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------------- HOTELS BY STAR ---------------- */
const HOTEL_TABS = [["details", "Details"], ["rooms", "Rooms"], ["meals", "Meals"], ["photos", "Photos"]];
const DIET_FIELDS = [["veg", "Veg", "vegPricePerPersonPerDay"], ["nonveg", "Non-veg", "nonVegPricePerPersonPerDay"]];

const newRoom = (label = "Standard room", capacity = 2, price = 0) => ({
  id: newId("room"), label, capacity, pricePerRoomPerNight: price, available: true, beds: defaultBeds(capacity),
});

const newHotel = (stars) => ({
  id: newId("hotel"), name: "", type: "Hotel", stars, pricePerPersonPerDay: 0,
  rooms: [newRoom()],
  inclusions: [], mealPlan: "Room only", mealsCovered: "",
  vegPricePerPersonPerDay: "", nonVegPricePerPersonPerDay: "",
  freeBedAge: DEFAULT_FREE_BED_AGE, extraBedsPerRoom: 1, extraBedPricePerNight: 0,
  rating: stars, image: "", images: [],
});

// Bed steppers for one room row: double, single and sofa beds, with the sleeping places they give.
function BedSteppers({ room, onChange }) {
  const beds = roomBeds(room);
  const places = bedPlaces(beds);
  return (
    <div className="sf-bed-cell">
      <div className="sf-bed-steps">
        {BED_TYPES.map((type) => (
          <div className={`sf-bed-step${beds[type.key] > 0 ? " is-on" : ""}`} key={type.key}>
            <span className="sf-bed-step-name">{type.short}</span>
            <div className="sf-bed-step-control">
              <button
                type="button"
                aria-label={`One less ${type.label}`}
                disabled={!beds[type.key]}
                onClick={() => onChange({ ...beds, [type.key]: beds[type.key] - 1 })}
              >−</button>
              <output>{beds[type.key]}</output>
              <button
                type="button"
                aria-label={`One more ${type.label}`}
                disabled={beds[type.key] >= MAX_BEDS_PER_TYPE}
                onClick={() => onChange({ ...beds, [type.key]: beds[type.key] + 1 })}
              >+</button>
            </div>
          </div>
        ))}
      </div>
      <p className={`sf-bed-places${places ? "" : " is-warning"}`}>
        {places ? <>Sleeps <b>{places}</b> · {describeBeds(beds)}</> : "Add at least one bed."}
      </p>
    </div>
  );
}

function RoomFamilyPreview({ hotel, room, onChange }) {
  const [scenario, setScenario] = useState("8");
  const party = scenario === "adults" ? { adults: 3, kidAges: [] } : { adults: 2, kidAges: [Number(scenario)] };
  const rooms = roomsForParty(hotel, room, party).rooms;
  const quote = roomQuote(hotel, room, party, rooms);
  const places = Math.min(bedPlaces(roomBeds(room)), roomGuestLimit(hotel, room));
  const rates = [
    ...(extraBedsOf(hotel, room) > 0 ? [["extraBedPricePerNight", "Standard extra bed"], ["childExtraBedPricePerNight", "Child extra bed"]] : []),
    ...(room.includedGuests != null ? [["additionalGuestPrice", "Extra adult in existing bed"], ["additionalChildPrice", "Extra child in existing bed"]] : []),
  ];
  const numberOrDefault = (key, value) => onChange({ [key]: value === "" ? null : Number(value) });
  return (<>
    <details className="sf-room-preview">
      <summary>Preview a family</summary>
      <select aria-label="Preview group" value={scenario} onChange={(event) => setScenario(event.target.value)}>
        <option value="4">2 adults + age 4</option>
        <option value="8">2 adults + age 8</option>
        <option value="adults">3 adults</option>
      </select>
      <output aria-live="polite">{rooms > 50 || !quote ? "Group cannot fit" :
        `₹${quote.nightly.toLocaleString("en-IN")} / night · ${rooms} room(s) · ${quote.extras} extra bed(s)`}</output>
    </details>
    <details className="sf-room-preview">
      <summary>Room pricing overrides</summary>
      <div className="sf-room-rates">
        <label>Extra beds allowed
          <select value={room.extraBedsPerRoom ?? ""} onChange={(event) => numberOrDefault("extraBedsPerRoom", event.target.value)}>
            <option value="">Hotel default</option>
            {[0, 1, 2].map((count) => <option key={count} value={count}>{count}</option>)}
          </select>
        </label>
        {places > 1 && <label>Guests included in rate
          <select value={room.includedGuests ?? ""} onChange={(event) => numberOrDefault("includedGuests", event.target.value)}>
            <option value="">All existing beds</option>
            {Array.from({ length: places - 1 }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
          </select>
        </label>}
        {rates.map(([key, label]) => (
          <label key={key}>{label} (₹)<input type="number" min="0" step="0.01" value={room[key] ?? ""}
            placeholder={key.includes("ExtraBed") || key === "extraBedPricePerNight" ? "Hotel default" : key === "additionalChildPrice" ? "Same as adult" : "0"}
            onChange={(event) => numberOrDefault(key, event.target.value)} />
          </label>
        ))}
      </div>
    </details>
  </>);
}

export function StaysEditor({ value, onChange, rules = DEFAULT_PLANNER_RULES }) {
  const planner = plannerOf(value);
  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  const recommendedHotelId = planner.recommendedPackage?.hotelId || "";
  const [tabFor, setTabFor] = useState({});
  const update = (patch) => onChange({ ...planner, ...patch });
  const updateRow = (field, id, patch) =>
    update({ [field]: (planner[field] || []).map((row) => row.id === id ? { ...row, ...patch } : row) });
  const removeRow = (field, id) =>
    update({ [field]: planner[field].filter((row) => row.id !== id) });
  const addRow = (field, row) => update({ [field]: [...(planner[field] || []), row] });

  const tabOf = (hotelId) => (HOTEL_TABS.some(([key]) => key === tabFor[hotelId]) ? tabFor[hotelId] : "details");
  const setTab = (hotelId, tab) => setTabFor((current) => ({ ...current, [hotelId]: tab }));
  const updateHotel = (hotelId, patch) => updateRow("hotels", hotelId, patch);
  const patchRoom = (hotelId, roomId, patch) => {
    const hotel = hotels.find((item) => item.id === hotelId);
    if (!hotel) return;
    updateHotel(hotelId, { rooms: (hotel.rooms || []).map((room) => room.id === roomId ? { ...room, ...patch } : room) });
  };

  // Removing a hotel used by the recommended package hides the package, so warn first.
  const removeHotel = (hotel) => {
    const usedByPackage = recommendedHotelId && String(recommendedHotelId) === String(hotel.id);
    const message = usedByPackage
      ? `"${hotel.name || "This hotel"}" is used by the recommended package. The package will be hidden until you pick another hotel. Remove it anyway?`
      : `Remove "${hotel.name || "this hotel"}"?`;
    if (!window.confirm(message)) return;
    removeRow("hotels", hotel.id);
  };

  const makeCover = (hotel, src) => {
    const gallery = Array.isArray(hotel.images) ? hotel.images : [];
    const rest = [...new Set([...(hotel.image ? [hotel.image] : []), ...gallery])]
      .filter((item) => item !== src);
    updateHotel(hotel.id, { image: src, images: rest });
  };

  const removePhoto = (hotel, src) => {
    const gallery = Array.isArray(hotel.images) ? hotel.images : [];
    const rest = gallery.filter((item) => item !== src);
    const cover = hotel.image === src ? (rest[0] || "") : hotel.image;
    updateHotel(hotel.id, { image: cover || "", images: rest.filter((item) => item !== cover) });
  };

  const uploadGallery = async (hotel, event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadService.uploadFile(file));
      const current = Array.isArray(hotel.images) ? hotel.images : [];
      updateRow("hotels", hotel.id, {
        image: hotel.image || urls[0],
        images: [...current, ...urls.filter((url) => url !== (hotel.image || urls[0]))],
      });
    } catch (error) {
      window.alert(error.message || "Could not upload these photos.");
    }
  };

  return (
    <div className="planner-fields-group stays-editor">
      <div className="planner-fields-group-title">
        <h4>Hotels by star rating</h4>
      </div>
      <p className="planner-fields-hint">
        Add hotels under 1 to 5 stars. Customers pick a star level in the trip form, then see these hotels
        (with all their photos) on the next page.
      </p>
      {STAR_LEVELS.map((stars) => {
        const list = hotels.filter((hotel) => hotelStars(hotel) === stars);
        return (
          <details className="planner-star-block sf-star-group" key={stars} open>
            <summary className="sf-star-summary">
              <span className="sf-star-summary-text">
                <span aria-hidden="true">{"★".repeat(stars)}</span>
                <b>{stars} Star</b>
                <small>{list.length} hotel{list.length === 1 ? "" : "s"}</small>
              </span>
              <button
                type="button"
                className="sf-btn sf-btn-primary"
                onClick={(event) => { event.preventDefault(); event.stopPropagation(); addRow("hotels", newHotel(stars)); }}
              >
                + Add {stars}-star hotel
              </button>
            </summary>
            {list.length === 0 && (
              <div className="sf-empty-state">
                <p>No {stars}-star hotels yet.</p>
                <button type="button" className="sf-btn sf-btn-primary" onClick={() => addRow("hotels", newHotel(stars))}>
                  Add the first {stars}-star hotel
                </button>
              </div>
            )}
            {list.map((hotel) => {
              const photos = hotelImages(hotel);
              const stars = hotelStars(hotel);
              const rooms = Array.isArray(hotel.rooms) ? hotel.rooms : [];
              const plan = mealPlanOf(hotel);
              const rating = Number(hotel.rating) > 0 ? Number(hotel.rating).toFixed(1) : "";
              const isRecommended = Boolean(recommendedHotelId) && String(recommendedHotelId) === String(hotel.id);
              const activeTab = tabOf(hotel.id);
              return (
                <div className="planner-hotel-card sf-hotel-card" key={hotel.id}>
                  <div className="sf-hotel-head">
                    <span className="sf-hotel-thumb">
                      {photos[0]
                        ? <img src={photos[0]} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                        : <span aria-hidden="true">🏨</span>}
                    </span>
                    <div className="sf-hotel-identity">
                      <input
                        className="sf-hotel-name"
                        aria-label="Hotel name"
                        placeholder="Hotel name"
                        value={hotel.name || ""}
                        onChange={(event) => updateHotel(hotel.id, { name: event.target.value })}
                      />
                      <div className="sf-hotel-badges">
                        <span className="sf-badge sf-badge-star" aria-label={`${stars} stars`}>{"★".repeat(stars)} {stars}-star</span>
                        <span className="sf-badge">{hotel.type || "Hotel"}</span>
                        {rating && <span className="sf-badge sf-badge-rating">{rating} guest rating</span>}
                        {isRecommended && <span className="sf-badge sf-badge-rec">Recommended</span>}
                      </div>
                      <p className="sf-hotel-meta">
                        {rooms.length ? `${rooms.length} room type${rooms.length === 1 ? "" : "s"}` : "No room types yet"}
                        {" · "}
                        {plan === "Room only" ? "No meals set" : `Meals set · ${plan}`}
                      </p>
                      {!String(hotel.name || "").trim() && <small className="sf-field-error">Name is required.</small>}
                    </div>
                    <button
                      type="button"
                      className="sf-btn sf-btn-danger sf-hotel-remove"
                      aria-label={`Remove ${hotel.name || "this hotel"}`}
                      onClick={() => removeHotel(hotel)}
                    >
                      Remove hotel
                    </button>
                  </div>
                  <div className="sf-tabs" role="tablist" aria-label={`${hotel.name || "Hotel"} sections`}>
                    {HOTEL_TABS.map(([key, label]) => (
                      <button
                        type="button"
                        role="tab"
                        key={key}
                        aria-selected={activeTab === key}
                        className={`sf-tab${activeTab === key ? " is-on" : ""}`}
                        onClick={() => setTab(hotel.id, key)}
                      >{label}</button>
                    ))}
                  </div>

                  {activeTab === "details" && (
                    <div className="sf-hotel-panel">
                      <div className="sf-form-grid">
                        <label className="sf-field">
                          <span>Stars</span>
                          <select value={stars} onChange={(event) => updateHotel(hotel.id, { stars: Number(event.target.value) })}>
                            {STAR_LEVELS.map((n) => <option key={n} value={n}>{n} Star</option>)}
                          </select>
                        </label>
                        <label className="sf-field">
                          <span>Property type</span>
                          <select value={hotel.type || "Hotel"} onChange={(event) => updateHotel(hotel.id, { type: event.target.value })}>
                            {STAY_TYPES.map((type) => <option key={type}>{type}</option>)}
                          </select>
                        </label>
                        <label className="sf-field">
                          <span>Guest rating (0–5)</span>
                          <input
                            type="number" min="0" max="5" step="0.1"
                            value={numberInput(hotel.rating)} placeholder="4.5"
                            onChange={(event) => updateHotel(hotel.id, { rating: event.target.value === "" ? "" : Number(event.target.value) })}
                          />
                        </label>
                      </div>
                      <label className="sf-field sf-field-wide">
                        <span>Hotel inclusions (one per line)</span>
                        <textarea
                          rows="3"
                          value={(hotel.inclusions || []).join("\n")}
                          placeholder={"Wi-Fi\nPool\nAC"}
                          onChange={(event) => updateHotel(hotel.id, { inclusions: event.target.value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean) })}
                        />
                      </label>
                    <div className="sf-bed-policy">
                      <div className="sf-bed-policy-head">
                        <span className="sf-bed-policy-icon" aria-hidden="true"><FaBed /></span>
                        <div>
                          <h5>Family beds</h5>
                          <p>All guests count toward the room limit. Young children may share within the room allowance.</p>
                        </div>
                      </div>
                      <div className="sf-bed-policy-grid">
                        <label className="sf-field">
                          <span>Free bed age (up to)</span>
                          <input
                            type="number" min="0" max={MAX_FREE_BED_AGE} step="1"
                            value={numberInput(freeBedAgeOf(hotel))}
                            onChange={(event) => updateHotel(hotel.id, { freeBedAge: event.target.value === "" ? DEFAULT_FREE_BED_AGE : Number(event.target.value) })}
                          />
                          <small>Kids older than this need a bed.</small>
                        </label>
                        <label className="sf-field">
                          <span>Extra beds per room</span>
                          <select
                            value={extraBedsOf(hotel)}
                            onChange={(event) => updateHotel(hotel.id, { extraBedsPerRoom: Number(event.target.value) })}
                          >
                            {Array.from({ length: MAX_EXTRA_BEDS + 1 }, (_, count) => count).map((count) => (
                              <option key={count} value={count}>{count === 0 ? "None" : `${count} bed${count === 1 ? "" : "s"}`}</option>
                            ))}
                          </select>
                          <small>Each bed adds one sleeping place.</small>
                        </label>
                        <label className="sf-field">
                          <span>Standard extra bed / night (₹)</span>
                          <input
                            type="number" min="0" step="1"
                            value={numberInput(extraBedPriceOf(hotel))}
                            onChange={(event) => updateHotel(hotel.id, { extraBedPricePerNight: event.target.value === "" ? 0 : Number(event.target.value) })}
                          />
                          <small>0 means a free extra bed.</small>
                        </label>
                        <label className="sf-field">
                          <span>Children who can share per room</span>
                          <select value={hotel.sharingChildrenPerRoom ?? 1}
                            onChange={(event) => updateHotel(hotel.id, { sharingChildrenPerRoom: Number(event.target.value) })}>
                            {[0, 1, 2, 3, 4].map((count) => <option key={count} value={count}>{count}</option>)}
                          </select>
                        </label>
                        {extraBedsOf(hotel) > 0 && <label className="sf-field">
                          <span>Child extra bed / night (₹)</span>
                          <input type="number" min="0" step="0.01" value={hotel.childExtraBedPricePerNight ?? ""}
                            placeholder="Same as standard rate"
                            onChange={(event) => updateHotel(hotel.id, { childExtraBedPricePerNight: event.target.value === "" ? null : Number(event.target.value) })} />
                        </label>}
                      </div>
                    </div>
                    </div>
                  )}

                  {activeTab === "rooms" && (
                    <div className="sf-hotel-panel">
                      <div className="sf-panel-head">
                        <h5 className="sf-panel-title">Room types</h5>
                        <p className="sf-hint">Set the total guest limit, including children who share. A double bed sleeps two. A single or sofa bed sleeps one.</p>
                      </div>
                      {rooms.length === 0 ? (
                        <div className="sf-empty-state">
                          <p>Every hotel needs at least one room type.</p>
                          <div className="sf-empty-actions">
                            <button type="button" className="sf-btn sf-btn-primary" onClick={() => updateHotel(hotel.id, { rooms: [newRoom()] })}>
                              Add room type
                            </button>
                            {(optionalNumber(hotel.pricePerPersonPerDay ?? hotel.pricePerNight) ?? 0) > 0 && (
                              <button
                                type="button"
                                className="sf-btn"
                                onClick={() => updateHotel(hotel.id, { rooms: [{ id: "legacy-room", label: "Standard room", capacity: 2, pricePerRoomPerNight: (optionalNumber(hotel.pricePerPersonPerDay ?? hotel.pricePerNight) ?? 0) * 2, available: true }] })}
                              >
                                Set room prices from old rate
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="sf-table-wrap">
                          <table className="sf-table">
                            <thead>
                              <tr><th>Room type</th><th>Capacity</th><th>Beds</th><th>Price / night</th><th>Available</th><th><span className="sf-sr-only">Actions</span></th></tr>
                            </thead>
                            <tbody>
                              {rooms.map((room) => (
                                <tr key={room.id}>
                                  <td>
                                    <input
                                      aria-label="Room type"
                                      value={room.label || ""}
                                      onChange={(event) => updateHotel(hotel.id, { rooms: rooms.map((item) => item.id === room.id ? { ...item, label: event.target.value } : item) })}
                                    />
                                    {!String(room.label || "").trim() && <small className="sf-field-error">Label is required.</small>}
                                  </td>
                                  <td>
                                    <select
                                      aria-label="Maximum guests including children"
                                      value={roomGuestLimit(hotel, room)}
                                      onChange={(event) => updateHotel(hotel.id, { rooms: rooms.map((item) => item.id === room.id ? { ...item, maxGuests: Number(event.target.value) } : item) })}
                                    >
                                      {Array.from({ length: Math.max(12, roomGuestLimit(hotel, room)) }, (_, index) => index + 1).map((capacity) => <option key={capacity} value={capacity}>{capacity} guests</option>)}
                                    </select>
                                  </td>
                                  <td>
                                    <BedSteppers room={room} onChange={(beds) => patchRoom(hotel.id, room.id, { beds })} />
                                    <RoomFamilyPreview hotel={hotel} room={room} onChange={(patch) => patchRoom(hotel.id, room.id, patch)} />
                                  </td>
                                  <td>
                                    <input
                                      aria-label="Price per night"
                                      type="number" min="0" step="1"
                                      value={numberInput(room.pricePerRoomPerNight)}
                                      onChange={(event) => updateHotel(hotel.id, { rooms: rooms.map((item) => item.id === room.id ? { ...item, pricePerRoomPerNight: event.target.value === "" ? "" : Number(event.target.value) } : item) })}
                                    />
                                  </td>
                                  <td className="sf-center">
                                    <input
                                      type="checkbox"
                                      aria-label={`${room.label || "Room"} available`}
                                      checked={room.available !== false}
                                      onChange={(event) => updateHotel(hotel.id, { rooms: rooms.map((item) => item.id === room.id ? { ...item, available: event.target.checked } : item) })}
                                    />
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      className="sf-btn sf-btn-quiet"
                                      disabled={rooms.length <= 1}
                                      title={rooms.length <= 1 ? "Every hotel must have at least one room type" : "Remove room type"}
                                      onClick={() => updateHotel(hotel.id, { rooms: rooms.filter((item) => item.id !== room.id) })}
                                    >
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              ))}
                              <tr className="sf-table-add">
                                <td colSpan={6}>
                                  <button
                                    type="button"
                                    className="sf-btn"
                                    onClick={() => updateHotel(hotel.id, { rooms: [...rooms, newRoom("New room")] })}
                                  >
                                    + Add room type
                                  </button>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "meals" && (
                    <div className="sf-hotel-panel">
                      <div className="sf-form-grid">
                        <label className="sf-field">
                          <span>Meal plan</span>
                          <select value={plan} onChange={(event) => updateHotel(hotel.id, { mealPlan: event.target.value })}>
                            {MEAL_PLANS.map((item) => <option key={item}>{item}</option>)}
                          </select>
                        </label>
                        <label className="sf-field">
                          <span>Meals covered</span>
                          <input
                            value={hotel.mealsCovered ?? ""}
                            placeholder={DEFAULT_MEALS_COVERED[plan] || "No meals included"}
                            onChange={(event) => updateHotel(hotel.id, { mealsCovered: event.target.value })}
                          />
                          <small className="sf-hint">Shown to customers next to the plan.</small>
                        </label>
                      </div>
                      {plan === "Room only" ? (
                        <p className="sf-note">Room only has no meal price. Pick Breakfast, Half board or Full board to set veg and non-veg prices.</p>
                      ) : (
                        <div className="sf-diet-cards">
                          {DIET_FIELDS.map(([diet, label, field]) => {
                            const fallback = defaultMealPrice(plan, diet, rules) ?? 0;
                            return (
                              <label className="sf-diet-card" key={diet}>
                                <span className="sf-diet-name">{label}</span>
                                <span className="sf-diet-input">
                                  <em aria-hidden="true">₹</em>
                                  <input
                                    type="number" min="0" step="1"
                                    aria-label={`${label} price per person per day`}
                                    value={numberInput(hotel[field])}
                                    placeholder={String(fallback)}
                                    onChange={(event) => updateHotel(hotel.id, { [field]: event.target.value === "" ? "" : Number(event.target.value) })} />
                                </span>
                                <small>Per person / day. Leave blank to use the default ₹{fallback}; 0 means free or included.</small>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "photos" && (
                    <div className="sf-hotel-panel">
                      <div className="sf-photo-grid">
                        {photos.map((src) => (
                          <figure className={`sf-photo${src === hotel.image ? " is-cover" : ""}`} key={src}>
                            <img src={src} alt="" />
                            {src === hotel.image && <figcaption className="sf-cover-badge">Cover</figcaption>}
                            {src !== hotel.image && (
                              <button type="button" className="sf-photo-cover" onClick={() => makeCover(hotel, src)}>Make cover</button>
                            )}
                            <button type="button" className="sf-photo-remove" aria-label="Remove photo" onClick={() => removePhoto(hotel, src)}>×</button>
                          </figure>
                        ))}
                        <label className="sf-photo-add">
                          <span>+ Add photos</span>
                          <input type="file" accept="image/*" multiple onChange={(event) => uploadGallery(hotel, event)} />
                        </label>
                      </div>
                      <label className="sf-field sf-field-wide">
                        <span>Cover image link</span>
                        <input value={hotel.image || ""} placeholder="https://…" onChange={(event) => updateHotel(hotel.id, { image: event.target.value })} />
                        {hotel.image && <img className="sf-cover-preview" src={hotel.image} alt="" />}
                      </label>
                      <p className="sf-hint">The cover image is shown first on the stay cards. Hover a photo to remove it.</p>
                    </div>
                  )}
                </div>
              );
            })}
          </details>
        );
      })}
    </div>
  );
}

/* ---------------- TRANSPORT + TICKET CLASSES ---------------- */
const transportModeIcon = (mode = "") => {
  const value = String(mode).toLowerCase();
  if (/flight|air/.test(value)) return FaPlane;
  if (/train|rail/.test(value)) return FaTrain;
  if (/bus/.test(value)) return FaBus;
  if (/car|cab/.test(value)) return FaCar;
  return FiNavigation;
};

const formatRupees = (value) => `₹${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;

function transportPriceRange(item) {
  const classes = Array.isArray(item?.classes) ? item.classes : [];
  if (classes.length) {
    const prices = classes.map((c) => optionalNumber(c.price)).filter((n) => n !== undefined && n >= 0);
    if (!prices.length) return "Not priced";
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? formatRupees(min) : `${formatRupees(min)} – ${formatRupees(max)}`;
  }
  const price = optionalNumber(item?.price);
  return price !== undefined && price >= 0 ? formatRupees(price) : "Not priced";
}

// Weekday order for the "Runs on" control. 0 is Sunday, as in JavaScript Date.getDay().
const RUN_DAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

// Short text for the route row: "Mon, Wed", "5 dates", or empty when the ticket runs every day.
function runOnLabel(item) {
  const dates = Array.isArray(item?.availableDates) ? item.availableDates.filter(Boolean) : [];
  if (dates.length) return `${dates.length} date${dates.length === 1 ? "" : "s"}`;
  const days = Array.isArray(item?.daysOfWeek) ? item.daysOfWeek : [];
  const labels = RUN_DAYS.filter((day) => days.includes(day.value)).map((day) => day.label);
  if (!labels.length || labels.length === RUN_DAYS.length) return "";
  return labels.join(", ");
}

const runDateLabel = (isoDate) => {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// "Runs on" control: weekdays (daysOfWeek) or exact tour dates (availableDates).
// Exact dates win in the traveller view, so the help text says that.
function RunsOnEditor({ item, onChange }) {
  const days = Array.isArray(item.daysOfWeek) ? item.daysOfWeek : [];
  const dates = (Array.isArray(item.availableDates) ? item.availableDates : []).filter(Boolean);
  const [newDate, setNewDate] = useState("");

  const toggleDay = (day) => onChange({
    daysOfWeek: days.includes(day) ? days.filter((value) => value !== day) : [...days, day].sort((a, b) => a - b),
  });
  const addDate = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || dates.includes(newDate)) return;
    onChange({ availableDates: [...dates, newDate].sort() });
    setNewDate("");
  };

  return (
    <div className="tp-run-on">
      <div className="tp-two-col">
        <div>
          <span className="tp-field-label">Runs on — weekdays</span>
          <div className="tp-day-row">
            {RUN_DAYS.map((day) => (
              <button
                type="button"
                key={day.value}
                className={`tp-btn tp-day${days.includes(day.value) ? " is-on" : ""}`}
                aria-pressed={days.includes(day.value)}
                onClick={() => toggleDay(day.value)}
              >
                {day.label}
              </button>
            ))}
          </div>
          <small className="tp-helper">No days and no dates means this ticket runs every day.</small>
        </div>
        <div>
          <span className="tp-field-label">Runs on — exact dates</span>
          <div className="tp-day-row">
            <input
              type="date"
              aria-label="New ticket date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
            <button type="button" className="tp-btn tp-btn-primary" onClick={addDate}>Add date</button>
          </div>
          {dates.length > 0 ? (
            <ul className="tp-date-list">
              {dates.map((date) => (
                <li key={date}>
                  <span>{runDateLabel(date)}</span>
                  <button
                    type="button"
                    className="tp-btn tp-btn-danger tp-date-remove"
                    aria-label={`Remove ${date}`}
                    onClick={() => onChange({ availableDates: dates.filter((value) => value !== date) })}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <small className="tp-helper">Exact dates replace the weekday rule. Travellers see only these dates.</small>
          )}
        </div>
      </div>
    </div>
  );
}

export function TransportEditor({ value, onChange, rules = DEFAULT_PLANNER_RULES, initialCityFilter = "all" }) {
  const planner = plannerOf(value);
  const transport = Array.isArray(planner.transport) ? planner.transport : [];
  const pickupCities = useMemo(
    () => (Array.isArray(rules?.pickupCities) ? rules.pickupCities : DEFAULT_PLANNER_RULES.pickupCities),
    [rules?.pickupCities]
  );
  const cityMap = useMemo(() => new Map(pickupCities.map((c) => [c.id, c.name])), [pickupCities]);

  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState(initialCityFilter || "all");
  const [modeFilter, setModeFilter] = useState("All");
  const [pickupTypeFilter, setPickupTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [problemsOnly, setProblemsOnly] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [duplicatingId, setDuplicatingId] = useState(null);
  const [dupTargetCity, setDupTargetCity] = useState("");

  const update = (patch) => onChange({ ...planner, ...patch });
  const updateRow = (id, patch) =>
    update({ transport: transport.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
  const removeRow = (id) => {
    const target = transport.find((r) => r.id === id);
    if (!window.confirm(`Delete "${target?.name || "this transport item"}"?`)) return;
    if (expandedId === id) setExpandedId(null);
    update({ transport: transport.filter((row) => row.id !== id) });
  };
  const addRow = () => {
    const id = newId("transport");
    const defaultCity = cityFilter !== "all" && cityFilter !== "__any__" && cityMap.has(cityFilter) ? cityFilter : "";
    const created = {
      id,
      mode: modeFilter !== "All" ? modeFilter : "Train",
      name: "",
      price: 0,
      priceType: "perPerson",
      direction: "both",
      pickupId: defaultCity,
      pickupType: "none",
      pickupPoints: [],
      doorPickupFee: 0,
      active: true,
      classes: [],
    };
    update({ transport: [...transport, created] });
    setExpandedId(id);
  };

  const duplicateItem = (item, targetCityId) => {
    const id = newId("transport");
    const targetCityName = cityMap.get(targetCityId) || "Any city";
    const baseName = String(item.name || item.mode || "Transport").replace(/\s*\(.*?\)\s*$/, "");
    const copy = {
      ...item,
      id,
      name: targetCityId ? `${baseName} (${targetCityName})` : `${baseName} (Copy)`,
      pickupId: targetCityId,
      active: false,
      needsPriceReview: true,
      price: 0,
      returnPrice: undefined,
      classes: (item.classes || []).map((cls) => ({
        ...cls,
        id: newId("class"),
        price: 0,
        returnPrice: undefined,
      })),
    };
    update({ transport: [...transport, copy] });
    setDuplicatingId(null);
    setDupTargetCity("");
    setExpandedId(id);
  };

  const updateClass = (item, classId, patch) =>
    updateRow(item.id, {
      classes: (item.classes || []).map((cls) => (cls.id === classId ? { ...cls, ...patch } : cls)),
    });
  const addClass = (item, name) =>
    updateRow(item.id, {
      classes: [
        ...(item.classes || []),
        { id: newId("class"), name, price: optionalNumber(item.price) ?? 0, priceType: item.priceType || "perPerson" },
      ],
    });

  const itemIssues = (item) => {
    const classes = Array.isArray(item.classes) ? item.classes : [];
    const missingClasses = classes.length === 0;
    const missingPrice = classes.length
      ? classes.some((c) => optionalNumber(c.price) === undefined || Number(c.price) < 0)
      : optionalNumber(item.price) === undefined || Number(item.price) < 0;
    const deletedCity = Boolean(item.pickupId) && !cityMap.has(item.pickupId);
    return {
      missingClasses,
      missingPrice,
      deletedCity,
      any: missingClasses || missingPrice || deletedCity,
    };
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transport.filter((item) => {
      if (q && !`${item.name || ""} ${item.mode || ""}`.toLowerCase().includes(q)) return false;
      const pid = item.pickupId || "";
      if (cityFilter === "__any__" && pid !== "") return false;
      if (cityFilter !== "all" && cityFilter !== "__any__" && pid !== cityFilter) return false;
      if (modeFilter !== "All" && item.mode !== modeFilter) return false;
      const pType = item.pickupType || "none";
      if (pickupTypeFilter !== "all" && pType !== pickupTypeFilter) return false;
      const isActive = item.active !== false;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "draft" && isActive) return false;
      if (problemsOnly && !itemIssues(item).any) return false;
      return true;
    });
  }, [transport, search, cityFilter, modeFilter, pickupTypeFilter, statusFilter, problemsOnly, cityMap]);

  const groups = useMemo(() => {
    const bucket = new Map();
    filtered.forEach((item) => {
      const key = item.pickupId || "";
      if (!bucket.has(key)) bucket.set(key, []);
      bucket.get(key).push(item);
    });
    const ordered = [];
    if (bucket.has("")) ordered.push({ key: "", label: "Any city", items: bucket.get("") });
    pickupCities.forEach((city) => {
      if (bucket.has(city.id)) ordered.push({ key: city.id, label: city.name, items: bucket.get(city.id) });
    });
    for (const [key, items] of bucket.entries()) {
      if (key !== "" && !cityMap.has(key)) {
        ordered.push({ key, label: `Deleted city (${key})`, items });
      }
    }
    return ordered;
  }, [filtered, pickupCities, cityMap]);

  const hasActiveFilter = Boolean(search || cityFilter !== "all" || modeFilter !== "All" || pickupTypeFilter !== "all" || statusFilter !== "all" || problemsOnly);
  const activeCount = transport.filter((t) => t.active !== false).length;
  const citySelectOptions = useMemo(
    () => [{ value: "", label: "Any city (local / all origins)" }, ...pickupCities.map((c) => ({ value: c.id, label: c.state ? `${c.name}, ${c.state}` : c.name }))],
    [pickupCities]
  );

  return (
    <div className="planner-fields-group">
      <div className="planner-fields-group-title">
        <h4>Transport routes</h4>
        <button type="button" className="tp-btn tp-btn-primary" onClick={addRow}>+ Add transport</button>
      </div>

      {/* Collapsible coverage grid */}
      <details className="tp-coverage-details">
        <summary>
          <span>Coverage grid · {activeCount} active route{activeCount === 1 ? "" : "s"}</span>
          <small>Click a cell to filter</small>
        </summary>
        <div className="tp-coverage-wrap">
          <table className="tp-coverage-table">
            <thead>
              <tr>
                <th>Pickup city</th>
                {TRANSPORT_MODES.map((m) => <th key={m}>{m}</th>)}
              </tr>
            </thead>
            <tbody>
              {[{ id: "", name: "Any city" }, ...pickupCities].map((city) => (
                <tr key={city.id || "__any__"}>
                  <th>{city.name}</th>
                  {TRANSPORT_MODES.map((mode) => {
                    const matches = transport.filter((t) => (t.pickupId || "") === city.id && t.mode === mode);
                    const act = matches.filter((t) => t.active !== false).length;
                    const draft = matches.filter((t) => t.active === false).length;
                    const cls = act > 0 ? "is-ok" : draft > 0 ? "is-draft" : "is-missing";
                    return (
                      <td key={mode}>
                        <button
                          type="button"
                          className={`tp-cov-cell ${cls}`}
                          onClick={() => {
                            setCityFilter(city.id === "" ? "__any__" : city.id);
                            setModeFilter(mode);
                          }}
                        >
                          {act > 0 ? act : draft > 0 ? "Draft" : "0"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {/* Sticky filter bar */}
      <div className="tp-filter-bar">
        <div className="tp-filter-controls">
          <input
            type="search"
            value={search}
            placeholder="Search route name..."
            aria-label="Search transport"
            onChange={(e) => setSearch(e.target.value)}
          />
          <select aria-label="Filter by pickup city" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
            <option value="all">All cities</option>
            <option value="__any__">Any city</option>
            {pickupCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select aria-label="Filter by mode" value={modeFilter} onChange={(e) => setModeFilter(e.target.value)}>
            <option value="All">All modes</option>
            {TRANSPORT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select aria-label="Filter by pickup type" value={pickupTypeFilter} onChange={(e) => setPickupTypeFilter(e.target.value)}>
            <option value="all">All pickup types</option>
            <option value="none">None</option>
            <option value="door">Door</option>
            <option value="point">Point</option>
          </select>
          <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
          </select>
          <label className="tp-problems-toggle">
            <input type="checkbox" checked={problemsOnly} onChange={(e) => setProblemsOnly(e.target.checked)} />
            <span>Problems only</span>
          </label>
        </div>
        <div className="tp-filter-meta">
          <span>Showing {filtered.length} of {transport.length}</span>
          {hasActiveFilter && (
            <button
              type="button"
              className="tp-btn tp-clear-filters"
              onClick={() => {
                setSearch("");
                setCityFilter("all");
                setModeFilter("All");
                setPickupTypeFilter("all");
                setStatusFilter("all");
                setProblemsOnly(false);
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {groups.length === 0 ? (
        <div className="tp-empty-state">
          {cityFilter !== "all" && cityFilter !== "__any__" && cityMap.has(cityFilter)
            ? `No transport from ${cityMap.get(cityFilter)} yet. Add one.`
            : "No transport routes match these filters."}
        </div>
      ) : (
        <div className="tp-groups">
          {groups.map((group) => (
            <details className="tp-group" key={group.key || "__any__"} open>
              <summary className="tp-group-head">
                <strong>{group.label}</strong>
                <span>{group.items.length}</span>
              </summary>
              <div className="tp-group-list">
                {group.items.map((item) => {
                  const classes = Array.isArray(item.classes) ? item.classes : [];
                  const presets = (TRANSPORT_CLASS_PRESETS[item.mode] || []).filter((name) => !classes.some((cls) => cls.name === name));
                  const Icon = transportModeIcon(item.mode);
                  const issues = itemIssues(item);
                  const isExpanded = expandedId === item.id;
                  const fromLabel = item.pickupId ? `from ${cityMap.get(item.pickupId) || item.pickupId}` : "Any city";
                  const goingArrivalError = item.departTime && item.arriveTime && (optionalNumber(item.arriveDayOffset) ?? 0) === 0 && item.arriveTime < item.departTime;
                  const returnArrivalError = item.returnDepartTime && item.returnArriveTime && (optionalNumber(item.returnArriveDayOffset) ?? 0) === 0 && item.returnArriveTime < item.returnDepartTime;
                  const needsGoing = !item.direction || item.direction !== "checkout";
                  const needsReturn = !item.direction || item.direction !== "checkin";
                  const missingTimes = (needsGoing && (!item.departTime || !item.arriveTime)) ||
                    (needsReturn && (!item.returnDepartTime || !item.returnArriveTime));

                  return (
                    <div className={`tp-item-card${isExpanded ? " is-expanded" : ""}`} key={item.id}>
                      <div className="tp-row">
                        <button
                          type="button"
                          className="tp-row-main"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        >
                          <span className="tp-row-icon"><Icon aria-hidden="true" /></span>
                          <span className="tp-row-title">
                            <strong>{item.name || "Untitled route"}</strong>
                            <small>{item.mode} · {fromLabel}</small>
                          </span>
                          <span className="tp-row-price">{transportPriceRange(item)}</span>
                          <span className="tp-row-badges">
                            {item.pickupType === "door" && <em className="tp-badge is-info">Door pickup</em>}
                            {item.pickupType === "door" && Number(item.doorPickupFee) > 0 && <em className="tp-badge is-warn">Fee {formatRupees(item.doorPickupFee)}</em>}
                            {item.pickupType === "point" && <em className="tp-badge is-info">Point</em>}
                            {item.active === false && <em className="tp-badge is-muted">Draft</em>}
                            {item.needsPriceReview && <em className="tp-badge is-warn">Needs price review</em>}
                            {missingTimes && <em className="tp-badge is-warn">Add ticket times</em>}
                            {runOnLabel(item) && <em className="tp-badge is-info">Runs: {runOnLabel(item)}</em>}
                            {issues.missingPrice && <em className="tp-badge is-bad">Not priced</em>}
                            {issues.deletedCity && <em className="tp-badge is-bad">Deleted city</em>}
                          </span>
                        </button>
                        <div className="tp-row-actions">
                          <button type="button" className={`tp-btn ${isExpanded ? "" : "tp-btn-primary"}`} onClick={() => setExpandedId(isExpanded ? null : item.id)}>
                            {isExpanded ? "Close" : "Edit"}
                          </button>
                          <button
                            type="button"
                            className="tp-btn"
                            onClick={() => {
                              if (duplicatingId === item.id) {
                                setDuplicatingId(null);
                              } else {
                                setDuplicatingId(item.id);
                                setDupTargetCity(pickupCities.find((c) => c.id !== item.pickupId)?.id || "");
                              }
                            }}
                          >
                            Duplicate
                          </button>
                          <button type="button" className="tp-btn tp-btn-danger" onClick={() => removeRow(item.id)}>
                            Delete
                          </button>
                        </div>
                      </div>

                      {duplicatingId === item.id && (
                        <div className="tp-dup-bar">
                          <span>Duplicate to city:</span>
                          <select value={dupTargetCity} onChange={(e) => setDupTargetCity(e.target.value)}>
                            <option value="">Any city</option>
                            {pickupCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                          <button type="button" className="tp-btn tp-btn-primary" onClick={() => duplicateItem(item, dupTargetCity)}>Create draft copy</button>
                          <button type="button" className="tp-btn" onClick={() => setDuplicatingId(null)}>Cancel</button>
                        </div>
                      )}

                      {isExpanded && (
                        <div className="tp-expand-panel">
                          <div className="tp-expand-section">
                            <h5>Pickup city &amp; route</h5>
                            <p className="tp-helper">Route name, transport mode and the pickup city this route leaves from.</p>
                            <div className="tp-two-col">
                              <label>
                                Name
                                <input value={item.name || ""} onChange={(e) => updateRow(item.id, { name: e.target.value })} />
                              </label>
                              <label>
                                Mode
                                <select value={item.mode || "Bus"} onChange={(e) => updateRow(item.id, { mode: e.target.value })}>
                                  {TRANSPORT_MODES.map((mode) => <option key={mode}>{mode}</option>)}
                                </select>
                              </label>
                              <label>
                                From city
                                <SearchSelect
                                  value={item.pickupId || ""}
                                  onChange={(val) => updateRow(item.id, { pickupId: val })}
                                  options={citySelectOptions}
                                  placeholder="Choose pickup city"
                                />
                              </label>
                              <label>
                                Direction
                                <select value={item.direction || "both"} onChange={(e) => updateRow(item.id, { direction: e.target.value })}>
                                  <option value="both">Both directions</option>
                                  <option value="checkin">Going only</option>
                                  <option value="checkout">Return only</option>
                                </select>
                              </label>
                            </div>
                          </div>

                          <div className="tp-expand-section">
                            <h5>Pickup type &amp; report points</h5>
                            <p className="tp-helper">How travellers reach the vehicle (none, door or point), where they report, and the door-pickup fee.</p>
                            <div className="tp-two-col">
                              <label>
                                Pickup type
                                <select value={item.pickupType || "none"} onChange={(e) => updateRow(item.id, { pickupType: e.target.value })}>
                                  <option value="none">None</option>
                                  <option value="door">Door</option>
                                  <option value="point">Point</option>
                                </select>
                              </label>
                              <label>
                                Report at — going (airport / stand / cab point)
                                <input
                                  maxLength={160}
                                  placeholder="e.g. IGI Airport, Terminal 3 – Gate 4"
                                  value={item.reportPoint || ""}
                                  onChange={(e) => updateRow(item.id, { reportPoint: e.target.value })}
                                />
                              </label>
                              <label>
                                Report at — return (airport / stand / cab point)
                                <input
                                  maxLength={160}
                                  placeholder="e.g. Mopa Airport, Arrivals Gate 2"
                                  value={item.returnReportPoint || ""}
                                  onChange={(e) => updateRow(item.id, { returnReportPoint: e.target.value })}
                                />
                              </label>
                              {item.pickupType === "door" && (
                                <label>
                                  Door pickup fee (₹ per leg)
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={numberInput(item.doorPickupFee ?? 0)}
                                    onChange={(e) => updateRow(item.id, { doorPickupFee: e.target.value === "" ? 0 : Number(e.target.value) })}
                                  />
                                </label>
                              )}
                            </div>
                          </div>

                          <div className="tp-expand-section">
                            <h5>Outbound &amp; return pricing</h5>
                            <p className="tp-helper">Price for the going leg and, when no ticket class is used, for the return leg. Blank return means the same price.</p>
                            <div className="tp-two-col">
                              <label className={item.needsPriceReview ? "tp-price-review" : ""}>
                                Going price (₹ / traveller)
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={numberInput(item.price)}
                                  onChange={(e) => updateRow(item.id, { price: e.target.value === "" ? "" : Number(e.target.value), needsPriceReview: false })}
                                />
                              </label>
                              {!classes.length && (
                                <label className={item.needsPriceReview ? "tp-price-review" : ""}>
                                  Return price (blank = going)
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={numberInput(item.returnPrice)}
                                    onChange={(e) => updateRow(item.id, { returnPrice: e.target.value === "" ? "" : Number(e.target.value), needsPriceReview: false })}
                                  />
                                </label>
                              )}
                            </div>

                            <details className="planner-transport-panel">
                              <summary>Adult and child fares</summary>
                              {[
                                { key: item.id, name: "Route fare", data: item, change: (patch) => updateRow(item.id, patch) },
                                ...classes.map((cls) => ({ key: cls.id, name: cls.name || "Class fare", data: cls,
                                  change: (patch) => updateClass(item, cls.id, patch) })),
                              ].map(({ key, name, data, change }) => (
                                <div className="tp-two-col" key={key}>
                                  <TicketPricingFields fare label={name} pricing={data.pricing ?? item.pricing} price={data.price}
                                    onPricing={(pricing) => change({ pricing })} />
                                  {needsReturn && <TicketPricingFields fare label={`${name} · return`}
                                    pricing={data.returnPricing ?? item.returnPricing ?? data.pricing ?? item.pricing}
                                    price={data.returnPrice ?? data.price} onPricing={(returnPricing) => change({ returnPricing })} />}
                                </div>
                              ))}
                            </details>

                            <details className="planner-transport-panel">
                              <summary>Schedule times (going &amp; return)</summary>
                              <p className="tp-helper">{needsGoing && needsReturn ? "Departure and arrival times are required for both the going and the return leg." : needsGoing ? "Going only: set the going departure and arrival times. Return times are hidden." : "Return only: set the return departure and arrival times. Going times are hidden."}</p>
                              {missingTimes && <p className="tp-ticket-warning" role="status">Add ticket times for this route.</p>}
                              <div className="tp-two-col">
                                {needsGoing && (
                                  <>
                                  <label>Outbound departure<input type="time" required={needsGoing} value={item.departTime || ""} onChange={(e) => updateRow(item.id, { departTime: e.target.value })} /></label>
                                  <label>Outbound arrival<input type="time" required={needsGoing} aria-invalid={Boolean(goingArrivalError)} value={item.arriveTime || ""} onChange={(e) => updateRow(item.id, { arriveTime: e.target.value })} />{goingArrivalError && <small role="alert">Arrival before departure.</small>}</label>
                                  <label>Going +N days<input type="number" min="0" max="7" step="1" value={numberInput(item.arriveDayOffset ?? 0)} onChange={(e) => updateRow(item.id, { arriveDayOffset: e.target.value === "" ? 0 : Number(e.target.value) })} /></label>
                                  </>
                                )}
                                {needsReturn && (
                                  <>
                                  <label>Return departure<input type="time" required={needsReturn} value={item.returnDepartTime || ""} onChange={(e) => updateRow(item.id, { returnDepartTime: e.target.value })} /></label>
                                  <label>Return arrival<input type="time" required={needsReturn} aria-invalid={Boolean(returnArrivalError)} value={item.returnArriveTime || ""} onChange={(e) => updateRow(item.id, { returnArriveTime: e.target.value })} />{returnArrivalError && <small role="alert">Arrival before departure.</small>}</label>
                                  <label>Return +N days<input type="number" min="0" max="7" step="1" value={numberInput(item.returnArriveDayOffset ?? 0)} onChange={(e) => updateRow(item.id, { returnArriveDayOffset: e.target.value === "" ? 0 : Number(e.target.value) })} /></label>
                                  </>
                                )}
                            </div>
                            </details>
                          </div>

                          <div className="tp-expand-section">
                            <h5>Availability</h5>
                            <p className="tp-helper">Inactive routes stay saved as drafts and are hidden from travellers and the plan.</p>
                            <div className="tp-two-col">
                              <label className="tp-active-toggle">
                                <input
                                  type="checkbox"
                                  checked={item.active !== false}
                                  onChange={(e) => updateRow(item.id, { active: e.target.checked, ...(e.target.checked ? { needsPriceReview: false } : {}) })}
                                />
                                <span>Active (visible to travellers)</span>
                              </label>
                            </div>
                            <RunsOnEditor item={item} onChange={(patch) => updateRow(item.id, patch)} />
                          </div>

                          <div className="tp-expand-section">
                            <h5>Ticket classes &amp; pricing</h5>
                            <p className="tp-helper">Add the ticket classes (sleeper, AC, …) with their price per person, trip or day. A class price replaces the route price above.</p>
                            {classes.length > 0 && (
                              <table className="tp-class-table">
                                <thead>
                                  <tr>
                                    <th>Class name</th>
                                    <th>Price (₹)</th>
                                    <th>Price type</th>
                                    <th>Return price (₹)</th>
                                    <th />
                                  </tr>
                                </thead>
                                <tbody>
                                  {classes.map((cls) => (
                                    <tr key={cls.id}>
                                      <td>
                                        <input
                                          aria-label="Class name"
                                          value={cls.name || ""}
                                          onChange={(e) => updateClass(item, cls.id, { name: e.target.value })}
                                        />
                                      </td>
                                      <td className={item.needsPriceReview ? "tp-price-review" : ""}>
                                        <input
                                          aria-label="Price"
                                          type="number"
                                          min="0"
                                          step="1"
                                          value={numberInput(cls.price)}
                                          onChange={(e) => {
                                            updateRow(item.id, {
                                              needsPriceReview: false,
                                              classes: classes.map((c) => (c.id === cls.id ? { ...c, price: e.target.value === "" ? "" : Number(e.target.value) } : c)),
                                            });
                                          }}
                                        />
                                      </td>
                                      <td>
                                        <select
                                          aria-label="Price type"
                                          value={cls.priceType || item.priceType || "perPerson"}
                                          onChange={(e) => updateClass(item, cls.id, { priceType: e.target.value })}
                                        >
                                          <option value="perPerson">perPerson</option>
                                          <option value="perTrip">perTrip</option>
                                          <option value="perDay">perDay</option>
                                        </select>
                                      </td>
                                      <td className={item.needsPriceReview ? "tp-price-review" : ""}>
                                        <input
                                          aria-label="Return price"
                                          type="number"
                                          min="0"
                                          step="1"
                                          placeholder="Same"
                                          value={numberInput(cls.returnPrice)}
                                          onChange={(e) => updateClass(item, cls.id, { returnPrice: e.target.value === "" ? "" : Number(e.target.value) })}
                                        />
                                      </td>
                                      <td>
                                        <button
                                          type="button"
                                          className="tp-btn tp-btn-danger tp-btn-icon"
                                          aria-label="Remove ticket class"
                                          title="Remove ticket class"
                                          onClick={() => updateRow(item.id, { classes: classes.filter((c) => c.id !== cls.id) })}
                                        >
                                          ×
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                            <div className="planner-class-actions">
                              <button type="button" className="tp-btn tp-btn-primary" onClick={() => addClass(item, "")}>+ Add ticket class</button>
                              {presets.map((name) => (
                                <button type="button" className="tp-btn tp-btn-soft planner-preset" key={name} onClick={() => addClass(item, name)}>+ {name}</button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- THINGS YOU LOVE (interests / categories that group places) ---------------- */
export function InterestsEditor({ value, onChange }) {
  const planner = plannerOf(value);
  const interests = Array.isArray(planner.interests) ? planner.interests : [];
  const update = (patch) => onChange({ ...planner, ...patch });

  const updateInterest = (index, patch) => {
    const oldName = interests[index]?.name;
    update({
      interests: interests.map((item, i) => i === index ? { ...item, ...patch } : item),
      // Places follow their interest when it is renamed, so they are never orphaned.
      ...(patch.name !== undefined && oldName !== undefined && patch.name !== oldName && Array.isArray(planner.places)
        ? { places: planner.places.map((place) => place.interest === oldName ? { ...place, interest: patch.name } : place) }
        : {}),
    });
  };
  const placeCount = (interest) => (planner.places || []).filter((place) => place.interest === interest.name).length;
  const removeInterest = (index) => {
    const name = interests[index]?.name;
    const owned = (planner.places || []).filter((place) => place.interest === name).length;
    if (owned && !window.confirm(`Remove "${name}" and its ${owned} place(s)?`)) return;
    update({
      interests: interests.filter((_, i) => i !== index),
      ...(owned ? { places: planner.places.filter((place) => place.interest !== name) } : {}),
    });
  };
  const addInterest = (name = "") =>
    update({ interests: [...interests, { id: newId("interest"), name }] });
  const unusedSuggestions = SUGGESTED_INTERESTS.filter((name) =>
    !interests.some((item) => String(item.name || "").trim().toLowerCase() === name.toLowerCase()));


  return (
    <div className="planner-fields-group">
      <div className="planner-fields-group-title">
        <h4>Things you love</h4>
        <button type="button" onClick={() => addInterest()}>+ Add interest</button>
      </div>
      <p className="planner-fields-hint">
        Travellers pick these when planning. Set any entry cost on its place below, rename an interest, or remove it.
      </p>
      {interests.length > 0 && (
        <div className="planner-fields-interest-grid">
          {interests.map((interest, index) => (
            <div className="planner-fields-interest" key={`${interest.id || "interest"}-${index}`}>
              <input
                className="planner-interest-name"
                aria-label="Interest name"
                placeholder="Interest name"
                maxLength={MAX_INTEREST_NAME}
                value={interest.name || ""}
                onChange={(event) => updateInterest(index, { name: event.target.value })}
                onBlur={(event) => updateInterest(index, { name: event.target.value.trim() })}
              />
              <span className="planner-interest-count" title="Places in this interest">
                {placeCount(interest)} {placeCount(interest) === 1 ? "place" : "places"}
              </span>
              <button type="button" className="planner-fields-remove" aria-label={`Remove ${interest.name || "interest"}`} title="Remove interest" onClick={() => removeInterest(index)}>×</button>
            </div>
          ))}
        </div>
      )}
      {unusedSuggestions.length > 0 && (
        <div className="planner-class-actions">
          <span className="planner-fields-hint">Quick add:</span>
          {unusedSuggestions.map((name) => (
            <button type="button" className="planner-preset" key={name} onClick={() => addInterest(name)}>+ {name}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- CHEAPEST-TRIP NOTE + LIVE VALIDATION ---------------- */
export function PlannerStatusNote({ value, rules = DEFAULT_PLANNER_RULES }) {
  const planner = plannerOf(value);
  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  const cheapestHotel = hotels.reduce((cheapest, hotel) =>
    !cheapest ||
    (optionalNumber(hotel.pricePerPersonPerDay ?? hotel.pricePerNight) ?? Infinity) <
      (optionalNumber(cheapest.pricePerPersonPerDay ?? cheapest.pricePerNight) ?? Infinity)
      ? hotel
      : cheapest, null);
  const estimatedCost = cheapestHotel
    ? estimateTripCost(planner, {
        days: Number(planner.minDays) || 2,
        travellers: 1,
        stay: `${hotelStars(cheapestHotel)} Star`,
        transport: "Any",
        interests: [],
      }, rules || DEFAULT_PLANNER_RULES)
    : null;
  const validation = validatePlannerData(planner);
  return (
    <>
      <p className="planner-fields-estimate">
        {estimatedCost === null || !Number.isFinite(estimatedCost)
          ? "Add a hotel and transport option to see the cheapest trip estimate."
          : `Cheapest possible trip: ${planner.minDays || 2} days for 1 person = ₹${Math.round(estimatedCost).toLocaleString("en-IN")}`}
      </p>
      {planner.enabled && validation && <p className="planner-fields-error" role="alert">{validation}</p>}
    </>
  );
}

/* ---------------- ALL BLOCKS TOGETHER ---------------- */
export default function PlannerFields({ value, onChange, rules = DEFAULT_PLANNER_RULES, destinationName = "", destinationSlug = "" }) {
  const planner = plannerOf(value);
  const update = (patch) => onChange({ ...planner, ...patch });

  return (
    <section className="planner-fields">
      <div className="planner-fields-heading">
        <div>
          <h3>Trip planner</h3>
          <p>Manage stays, transport and interests used to build trips here.</p>
        </div>
        <label className="destination-checkbox-option">
          <input
            type="checkbox"
            checked={planner.enabled === true}
            onChange={(event) => update({ enabled: event.target.checked })}
          />
          <span>Allow trip planning for this destination</span>
        </label>
      </div>

      <RecommendedPackageEditor value={planner} onChange={onChange} rules={rules} />
      <StaysEditor value={planner} onChange={onChange} rules={rules} />
      <TransportEditor value={planner} onChange={onChange} />
      <InterestsEditor value={planner} onChange={onChange} />

      <ScheduleFields
        planner={planner}
        rules={rules}
        destinationName={destinationName}
        destinationSlug={destinationSlug}
        onChange={update}
      />

      <PlannerStatusNote value={planner} rules={rules} />
    </section>
  );
}
