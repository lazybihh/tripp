// TripPlan.jsx - The trip-planning form and itinerary selection page.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FiCalendar,
  FiCheck,
  FiHeart,
  FiHome,
  FiMapPin,
  FiNavigation,
  FiSmile,
  FiTag,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { SearchSelect } from "../components/SharedUi";
import { useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { pickupCityStorage, tripDraftService } from "../services/tripService";
import { createEmptyPickup } from "../services/createTripModel.js";
import {
  DEFAULT_PLANNER_RULES,
  checkTrip,
  getBudgetCap,
  getMaxDate,
  getMinDate,
  isPlannable,
  getTripCostBreakdown,
  getBestMatchTripSelection,
  getHotelRoomTypes,
  getPackageEstimate,
  hotelImages,
  hotelMealMenu,
  hotelStars,
  mealPlanOf,
  mealsCoveredOf,
  transportOptionKey,
  transportOptions,
} from "../services/plannerService.js";
import "./TripPlan.css";

// Banner of the page: the chosen destination's own banner (Admin > Content > Form), otherwise this default.
const DEFAULT_BANNER = "/trip1-small.mp4";
const isVideoUrl = (value) => /\.(mp4|webm|ogg)(\?|$)/i.test(value) || value.startsWith("data:video");
const DEFAULT_BUDGET = "₹10,000 – ₹25,000";
const MAX_CUSTOM_TRIP_DAYS = 365;
const MAX_CUSTOM_TRAVELLERS = 100;
const DEFAULT_TRIP = {
  date: "",
  days: "",
  adults: "1",
  kids: "0",
  kidAges: [],
  travelType: "Solo",
  timeOfDay: "",
  budget: DEFAULT_BUDGET,
  interests: [],
  activities: [],
};
const activityKey = (place) => String(place?.id || place?.name || "");
const TRAVEL_TYPES = [
  ["Solo", "Just me", FiUser],
  ["Couple", "Romantic escape", FiHeart],
  ["Family", "For everyone", FiHome],
  ["Friends", "Fun together", FiSmile],
];
const formatDateInput = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  return match ? `${match[3]}/${match[2]}/${match[1].slice(-2)}` : "";
};
const formatDateDigits = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 6);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};
const parseDateInput = (value) => {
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
const formatCurrency = (amount) =>
  Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(amount)
    : "Unavailable";

const travelTypeForAdultCount = (count, options, kids = 0) => {
  const preferredName = kids > 0 ? "Family" : count === 1 ? "Solo" : count === 2 ? "Couple" : "Family";
  return options.find((item) => item.name.toLowerCase() === preferredName.toLowerCase() &&
    (!kids || item.allowsKids)) || options.find((item) => item.name === "Friends" &&
    (!kids || item.allowsKids)) || options[0];
};
const defaultAdultCountForTravelType = (type) => {
  switch (String(type || "").toLowerCase()) {
    case "solo": return 1;
    case "couple": return 2;
    case "family":
    case "friends": return 3;
    default: return 1;
  }
};

// Names of the package's activities (stored as place keys or place:activity keys).
const packageActivityNames = (planner, keys = []) => {
  const places = Array.isArray(planner?.places) ? planner.places : [];
  return keys.map((key) => {
    const [placeId, activityId = ""] = String(key).split(":");
    const place = places.find((item) => String(item.id || item.name || "") === placeId);
    if (!place) return "";
    if (!activityId) return place.name || "";
    const activity = (place.activities || []).find((item) => String(item.id) === activityId);
    return activity?.name || place.name || "";
  }).filter(Boolean);
};

// Read-only preview of the destination's recommended package. Nothing on the form changes
// until the customer presses one of its buttons.
function RecommendedPackageCard({ destination, estimate, rules, busy, onBook, onCustomise }) {
  const { trip, breakdown, total } = estimate;
  const planner = destination?.planner || {};
  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  const hotel = hotels.find((item) => item.id === trip.hotel?.id) || null;
  const hotelRooms = hotel ? getHotelRoomTypes(hotel) : [];
  const room = hotelRooms.find((item) => item.id === trip.roomTypeId) || hotelRooms[0] || null;
  const options = (Array.isArray(planner.transport) ? planner.transport : [])
    .filter((item) => item && item.active !== false)
    .flatMap(transportOptions);
  const outbound = options.find((option) => transportOptionKey(option) === trip.outbound?.transportOption) || null;
  const returnLeg = options.find((option) => transportOptionKey(option) === trip.return?.transportOption) || null;
  const mealPlan = mealPlanOf(hotel);
  const mealsCovered = mealsCoveredOf(hotel);
  const menu = hotelMealMenu(hotel, rules);
  const diet = menu.find((item) => item.diet === "veg") || menu[0] || null;
  const activityNames = packageActivityNames(planner, trip.activities || []);
  const inclusions = Array.isArray(hotel?.inclusions) ? hotel.inclusions : [];
  const rooms = Number(breakdown?.rooms) || 0;
  const adults = Number(trip.adults) || 1;
  const days = Number(trip.days) || 1;
  const transportLabel = (option) => (option
    ? [option.name, option.className].filter(Boolean).join(" · ")
    : "");
  const photo = hotel ? hotelImages(hotel)[0] : "";

  return (
    <aside className="trip-package-card" aria-label="Recommended package">
      <div className="trip-package-media">
        {photo
          ? <img src={photo} alt="" />
          : <span aria-hidden="true"><FiMapPin /></span>}
        <span className="trip-package-tag"><FiCheck aria-hidden="true" /> Recommended</span>
      </div>
      <div className="trip-package-body">
        <h3>{destination.name} · {days} day{days === 1 ? "" : "s"}</h3>
        <p className="trip-package-lede">A ready-made trip. Book it exactly as configured, or customise the details.</p>

        <dl className="trip-package-facts">
          {hotel && (
            <div>
              <dt>Hotel</dt>
              <dd>{hotel.name}<span> · {hotelStars(hotel)}-star {hotel.type || "Hotel"}</span></dd>
            </div>
          )}
          {room && (
            <div>
              <dt>Room</dt>
              <dd>{room.label} · {rooms} room{rooms === 1 ? "" : "s"} · up to {room.capacity} guests</dd>
            </div>
          )}
          <div>
            <dt>Meals</dt>
            <dd>
              {mealPlan}
              {mealsCovered && mealsCovered.toLowerCase() !== mealPlan.toLowerCase() ? ` · ${mealsCovered}` : ""}
              {diet ? ` · ${diet.name} (${formatCurrency(diet.pricePerPersonPerDay)} / person / day)` : ""}
            </dd>
          </div>
          {outbound && <div><dt>Going</dt><dd>{transportLabel(outbound)}</dd></div>}
          {returnLeg && <div><dt>Return</dt><dd>{transportLabel(returnLeg)}</dd></div>}
          {activityNames.length > 0 && (
            <div>
              <dt>Activities</dt>
              <dd>
                <ul className="trip-package-list">
                  {activityNames.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}
                </ul>
              </dd>
            </div>
          )}
          {inclusions.length > 0 && <div><dt>Includes</dt><dd>{inclusions.join(" · ")}</dd></div>}
        </dl>

        <div className="trip-package-price">
          <strong>{formatCurrency(total)}</strong>
          <small>for {adults} adult{adults === 1 ? "" : "s"} · {days} day{days === 1 ? "" : "s"}</small>
        </div>

        {breakdown && (
          <ul className="trip-package-breakdown">
            <li><span>Stay</span><b>{formatCurrency(breakdown.stay)}</b></li>
            <li><span>Food</span><b>{formatCurrency(breakdown.food)}</b></li>
            <li><span>Transport</span><b>{formatCurrency(breakdown.transport)}</b></li>
            {breakdown.doorPickup > 0 && <li><span>Door pickup</span><b>{formatCurrency(breakdown.doorPickup)}</b></li>}
            <li><span>Activities</span><b>{formatCurrency(breakdown.activities)}</b></li>
          </ul>
        )}

        <div className="trip-package-actions">
          <button type="button" className="trip-package-book" disabled={busy} onClick={onBook}>
            {busy ? "Opening…" : "Book this package"}
          </button>
          <button type="button" className="trip-package-customise" disabled={busy} onClick={onCustomise}>
            Customise
          </button>
        </div>
      </div>
    </aside>
  );
}

function getTripSelection({ destination, planner, selection, rules }) {
  if (!planner) return null;
  return getBestMatchTripSelection(destination, selection, getBudgetCap(selection.budget, rules), rules);
}

const TripPlan = () => {
  const navigate = useNavigate();
  const calendarInputRef = useRef(null);
  const [searchParams] = useSearchParams();
  const { customer, loading: authLoading } = useAuth();
  const { destinations } = useDestinations();
  const { rules, error: rulesError } = usePlannerRules();
  const rulesRef = useRef(rules);
  useEffect(() => {
    rulesRef.current = rules;
  }, [rules]);
  const requestedSlug = searchParams.get("destination") || "";
  const isEditReturn = searchParams.get("edit") === "1";
  const requestedDestination = destinations.find(
    (item) => item.slug === requestedSlug && item.published !== false
  );
  const publishedDestinations = useMemo(
    () => destinations.filter((item) => item.published !== false),
    [destinations]
  );
  const destinationOptions = useMemo(
    () =>
      publishedDestinations.map((item) => ({
        value: item.id,
        label: `${item.name}${isPlannable(item) ? "" : " (coming soon)"}`,
        disabled: !isPlannable(item),
      })),
    [publishedDestinations]
  );

  const [destinationId, setDestinationId] = useState("");
  const [date, setDate] = useState(DEFAULT_TRIP.date);
  const [dateInput, setDateInput] = useState("");
  const [days, setDays] = useState(DEFAULT_TRIP.days);
  const [adults, setAdults] = useState(DEFAULT_TRIP.adults);
  const [kids, setKids] = useState(DEFAULT_TRIP.kids);
  const [kidAges, setKidAges] = useState([]);
  const [travelType, setTravelType] = useState(DEFAULT_TRIP.travelType);
  const [budget, setBudget] = useState(DEFAULT_TRIP.budget);
  const [activities, setActivities] = useState(DEFAULT_TRIP.activities);
  const [pickupCityId, setPickupCityId] = useState("");
  const [ownTransport, setOwnTransport] = useState(false);
  const [pickupDetails, setPickupDetails] = useState(() => createEmptyPickup());
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadedCustomerId, setLoadedCustomerId] = useState(null);
  const [draftError, setDraftError] = useState("");
  const [partyNotice, setPartyNotice] = useState("");
  const [bookingPackage, setBookingPackage] = useState(false);
  const bookingPackageRef = useRef(false);
  const isLoaded =
    !authLoading && hasLoaded && loadedCustomerId === (customer?.id || null);
  const destination = publishedDestinations.find(
    (item) => item.id === destinationId
  );
  const planner = isPlannable(destination) ? destination.planner : null;
  // The card is only shown when the package still points at offered hotels, transport and activities.
  const packageEstimate = useMemo(
    () => (planner && destination ? getPackageEstimate(destination, rules) : null),
    [destination, planner, rules]
  );
  // the banner follows the chosen destination (set in Admin > Content > Form)
  const bannerUrl = destination?.tripBanner || DEFAULT_BANNER;
  const banner = { url: bannerUrl, isVideo: isVideoUrl(bannerUrl) };

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    const accountId = customer?.id || null;

    const resetEmpty = () => {
      if (!active) return;
      setDestinationId(requestedDestination?.id || "");
      setDate("");
      setDateInput("");
      setDays("");
      setAdults(DEFAULT_TRIP.adults);
      setKids(DEFAULT_TRIP.kids);
      setKidAges([]);
      setTravelType(DEFAULT_TRIP.travelType);
      setBudget(DEFAULT_TRIP.budget);
      setActivities([]);
      setOwnTransport(false);
      setPickupCityId("");
      setPickupDetails(createEmptyPickup());
    };

    const restore = (savedTrip) => {
      if (!active) return;
      if (!isEditReturn || !savedTrip) {
        resetEmpty();
        return;
      }
      const availableCities = Array.isArray(rulesRef.current.pickupCities) && rulesRef.current.pickupCities.length
        ? rulesRef.current.pickupCities
        : DEFAULT_PLANNER_RULES.pickupCities;
      const savedPickup = savedTrip?.pickup;
      const restoredOwn = Boolean(savedPickup?.ownTransport);
      const restoredCityId = !restoredOwn && savedPickup?.cityId && availableCities.some((city) => city.id === savedPickup.cityId)
        ? savedPickup.cityId
        : "";
      setOwnTransport(restoredOwn);
      setPickupCityId(restoredCityId);
      setPickupDetails(createEmptyPickup(savedPickup));

      const savedDestination = publishedDestinations.find(
        (item) =>
          item.id === savedTrip.destinationId ||
          item.slug === savedTrip.destination ||
          item.name.toLowerCase() === String(savedTrip.destination || "").toLowerCase()
      );
      const selectedDestination = requestedDestination || savedDestination;
      setDestinationId(selectedDestination?.id || "");
      const savedDate = typeof savedTrip.date === "string" ? savedTrip.date : "";
      setDate(savedDate);
      setDateInput(formatDateInput(savedDate));
      setDays(savedTrip.days ? String(savedTrip.days) : "");
      const savedAdults = Math.min(MAX_CUSTOM_TRAVELLERS, Math.max(1, Number(savedTrip.adults ?? savedTrip.travellers ?? 1) || 1));
      setAdults(String(savedAdults));
      setKids(String(savedTrip.kids ?? 0));
      setKidAges(Array.isArray(savedTrip.kidAges) ? savedTrip.kidAges.map(String) : []);
      const savedKids = Math.max(0, Number(savedTrip.kids) || 0);
      setTravelType(travelTypeForAdultCount(savedAdults, rulesRef.current.travelTypes || DEFAULT_PLANNER_RULES.travelTypes, savedKids)?.name || DEFAULT_TRIP.travelType);
      setBudget(savedTrip.budgetPreference || DEFAULT_TRIP.budget);
      setActivities(Array.isArray(savedTrip.activities) ? savedTrip.activities.map(String) : []);
    };

    if (!isEditReturn) {
      resetEmpty();
      setLoadedCustomerId(accountId);
      setHasLoaded(true);
      return () => { active = false; };
    }

    tripDraftService
      .get(customer?.id)
      .then(restore)
      .catch((cause) => {
        if (!active) return;
        setDraftError(cause.message || "Could not load your saved trip.");
        restore(tripDraftService.getLocal(customer?.id));
      })
      .finally(() => {
        if (active) {
          setLoadedCustomerId(accountId);
          setHasLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, [
    authLoading,
    customer?.id,
    isEditReturn,
    publishedDestinations,
    requestedDestination,
  ]);

  const budgetOptions = Array.isArray(rules.budgetTiers)
    ? rules.budgetTiers
    : DEFAULT_PLANNER_RULES.budgetTiers;
  const selectedBudget = budgetOptions.some((tier) => tier.label === budget)
    ? budget
    : budgetOptions.find((tier) => tier.label === DEFAULT_BUDGET)?.label ||
    budgetOptions[0]?.label ||
    "";
  const minDays = 1;
  const maxDays = Math.max(minDays, Number(planner?.maxDays) || minDays);
  const parsedDays = Number(days);
  const hasDays = days !== "" && Number.isInteger(parsedDays) && parsedDays >= minDays && parsedDays <= MAX_CUSTOM_TRIP_DAYS;
  const effectiveDays = hasDays ? String(parsedDays) : "";
  const travelTypeOptions = rules.travelTypes || DEFAULT_PLANNER_RULES.travelTypes;
  const kidsLimit = Math.max(0, Number(rules.maxKids) || 0);
  const effectiveKids = Math.min(MAX_CUSTOM_TRAVELLERS, Math.max(0, Number(kids) || 0));
  const requestedAdults = Math.max(1, Number(adults) || 1);
  const requestedType = travelTypeOptions.find((item) => item.name === travelType) ||
    travelTypeOptions[0];
  const familyType = travelTypeOptions.find((item) => item.name === "Family" && item.allowsKids) ||
    travelTypeOptions.find((item) => item.allowsKids);
  let effectiveType = requestedType;
  if (effectiveKids > 0 && !effectiveType?.allowsKids) effectiveType = familyType;
  const effectiveTravelType = effectiveType?.name || travelType;
  const effectiveAdults = Math.min(MAX_CUSTOM_TRAVELLERS, requestedAdults);
  const effectiveKidAges = Array.from({ length: effectiveKids }, (_, index) => {
    const age = kidAges[index] ?? "";
    return (rules.kidAgeBands || []).some((band) =>
      String(age).trim() !== "" && Number.isInteger(Number(age)) &&
      Number(age) >= band.minAge && Number(age) <= band.maxAge
    ) ? String(age) : "";
  });
  const enabledTimeSlots = (rules.timeSlots || []).filter((slot) => slot.enabled);
  const effectiveTimeSlot = enabledTimeSlots[0];
  const effectiveTimeOfDay = effectiveTimeSlot?.id || "";
  const pickupCities = useMemo(
    () => (Array.isArray(rules.pickupCities) && rules.pickupCities.length
      ? rules.pickupCities
      : DEFAULT_PLANNER_RULES.pickupCities),
    [rules.pickupCities]
  );
  const selectedPickupCity = pickupCities.find((city) => city.id === pickupCityId) || null;
  const pickup = useMemo(() => createEmptyPickup({
    ...pickupDetails,
    ownTransport,
    cityId: ownTransport ? "" : (selectedPickupCity?.id || ""),
    cityName: ownTransport ? "" : (selectedPickupCity?.name || ""),
  }), [pickupDetails, ownTransport, selectedPickupCity]);
  const pickupReady = ownTransport || Boolean(selectedPickupCity);
  const pickupCityOptions = useMemo(
    () => pickupCities.map((city) => ({
      value: city.id,
      label: city.state ? `${city.name}, ${city.state}` : city.name,
    })),
    [pickupCities]
  );
  const cityTransportCount = useMemo(() => {
    if (!planner || !selectedPickupCity || ownTransport) return null;
    const routes = (planner.transport || []).filter(
      (item) => item && item.active !== false && item.pickupId === selectedPickupCity.id
    );
    return routes.flatMap(transportOptions).length;
  }, [planner, selectedPickupCity, ownTransport]);

  const effectiveTravellers = effectiveAdults + effectiveKids;
  const choiceSelection = useMemo(() => ({
    budget: selectedBudget,
    days: hasDays ? Number(effectiveDays) : undefined,
    adults: effectiveAdults,
    kids: effectiveKids,
    kidAges: effectiveKidAges,
    travellers: effectiveTravellers,
    travelType: effectiveTravelType,
    timeOfDay: effectiveTimeOfDay,
    rooms: hasDays && Number(effectiveDays) === 1 ? 0 : undefined,
    interests: [],
    hotel: null,
    transportOption: undefined,
    pickup,
  }), [selectedBudget, hasDays, effectiveDays, effectiveAdults, effectiveKids, effectiveKidAges, effectiveTravellers, effectiveTravelType, effectiveTimeOfDay, pickup]);
  const places = Array.isArray(planner?.places) ? planner.places : [];
  const availableActivityKeys = new Set(places.flatMap((place) => [activityKey(place),
    ...(place.activities || []).map((activity) => `${activityKey(place)}:${activity.id}`)]));
  const effectiveActivities = activities.filter((item) => availableActivityKeys.has(item));
  const selectedPlaces = places.filter((place) => effectiveActivities.includes(activityKey(place)) ||
    (place.activities || []).some((activity) => effectiveActivities.includes(`${activityKey(place)}:${activity.id}`)));
  const effectiveInterests = [...new Set(selectedPlaces.map((place) => place.interest).filter(Boolean))];
  const plannerSelection = useMemo(() => ({ ...choiceSelection, interests: effectiveInterests, activities: effectiveActivities }),
    [choiceSelection, effectiveInterests, effectiveActivities]);
  const costSelection = useMemo(() => (planner && hasDays) ? getTripSelection({ destination, planner, selection: plannerSelection, rules }) : null,
    [destination, planner, hasDays, plannerSelection, rules]);
  const effectiveBudget = selectedBudget;
  const budgetCap = getBudgetCap(effectiveBudget, rules);
  const minimumRooms = !hasDays || Number(effectiveDays) === 1 ? 0 : costSelection?.rooms || 1;
  const effectiveRooms = minimumRooms;
  const actualBreakdown = (costSelection && hasDays) ? getTripCostBreakdown(destination, {
    ...plannerSelection,
    hotel: costSelection.hotel.id,
    roomTypeId: costSelection.room.id,
    rooms: effectiveRooms,
    ...(costSelection.outbound ? { outbound: { transportOption: transportOptionKey(costSelection.outbound) } } : {}),
    ...(costSelection.returnLeg ? { return: { transportOption: transportOptionKey(costSelection.returnLeg) } } : {}),
  }, rules) : null;
  const finalEstimatedCost = actualBreakdown?.total ?? Infinity;
  const trip = {
    destinationId,
    destination: destination?.name || "",
    date,
    days: hasDays ? Number(effectiveDays) : undefined,
    travellers: effectiveTravellers,
    adults: effectiveAdults,
    kids: effectiveKids,
    kidAges: effectiveKidAges,
    travelType: effectiveTravelType,
    timeOfDay: effectiveTimeOfDay,
    budget: effectiveBudget,
    budgetPreference: effectiveBudget,
    rooms: effectiveRooms,
    roomTypeId: costSelection?.room?.id || "",
    stay: costSelection?.hotel?.type || "Hotel",
    transport: ownTransport ? "Any" : (costSelection?.outbound?.mode || "Any"),
    pickup,
    ...(costSelection ? {
      ...(costSelection.outbound ? { outbound: { transportOption: transportOptionKey(costSelection.outbound) } } : {}),
      ...(costSelection.returnLeg ? { return: { transportOption: transportOptionKey(costSelection.returnLeg) } } : {}),
      mealPlan: costSelection.hotel.mealPlan || "",
      foodSelections: [],
    } : {}),
    interests: effectiveInterests,
    activities: effectiveActivities,
    ...(costSelection ? { hotel: { id: costSelection.hotel.id } } : {}),
  };
  const tripSignature = JSON.stringify(trip);
  const hasRequiredFields = Boolean(planner && pickupReady && date && hasDays);
  const validation = hasRequiredFields
    ? checkTrip(destination, trip, rules)
    : { ok: false, message: destination ? "" : "Choose a destination to see available options." };
  const hasAffordableOptions =
    Boolean(planner) &&
    hasDays &&
    Boolean(costSelection) &&
    Number.isFinite(finalEstimatedCost) &&
    finalEstimatedCost <= budgetCap;
  const canSubmit = hasRequiredFields && hasAffordableOptions && validation.ok;
  const minDate = getMinDate(rules);
  const maxDate = getMaxDate(rules);
  const adultNumbers = Array.from({ length: 10 }, (_, index) => index + 1);
  const adultsOptions = adultNumbers.map((number) => ({
    value: String(number),
    label: `${number} Adult${number === 1 ? "" : "s"}`,
  }));
  const chooseAdults = (value) => {
    if (value !== "" && !/^\d+$/.test(String(value))) return;
    const count = Number(value);
    if (count > MAX_CUSTOM_TRAVELLERS) return;
    const keepsPartyType = ["Family", "Friends"].includes(travelType);
    const nextType = keepsPartyType ? null : travelTypeForAdultCount(count, travelTypeOptions, effectiveKids);
    if (!keepsPartyType && !nextType) return;
    setAdults(String(count));
    if (nextType && nextType.name !== effectiveTravelType) setTravelType(nextType.name);
  };
  const chooseDays = (value) => {
    if (value === "" || /^\d+$/.test(String(value))) {
      const count = Number(value);
      if (value === "" || (count >= minDays && count <= MAX_CUSTOM_TRIP_DAYS)) setDays(String(value));
    }
  };
  const chooseKids = (value) => {
    if (value !== "" && !/^\d+$/.test(String(value))) return;
    const count = Number(value || 0);
    if (count > MAX_CUSTOM_TRAVELLERS) return;
    setKids(String(value || 0));
    if (count > 0 && !effectiveType?.allowsKids) {
      const kidType = familyType || travelTypeOptions.find((type) => type.allowsKids);
      if (kidType) {
        setTravelType(kidType.name);
        setPartyNotice(rules.plannerMessages?.typeSwitch || "Travel type changed to a kid-friendly option.");
      }
    }
  };
  // The package buttons fill the form from packageToTrip; nothing is filled automatically.
  const applyPackageToForm = (packageTrip) => {
    if (!packageTrip) return;
    setDestinationId(packageTrip.destinationId || destination?.id || "");
    setDate(packageTrip.date || "");
    setDateInput(formatDateInput(packageTrip.date || ""));
    setDays(packageTrip.days ? String(packageTrip.days) : "");
    setAdults(String(packageTrip.adults || 1));
    setKids(String(packageTrip.kids || 0));
    setKidAges([]);
    setTravelType(packageTrip.travelType || DEFAULT_TRIP.travelType);
    setBudget(packageTrip.budgetPreference || DEFAULT_TRIP.budget);
    setActivities(Array.isArray(packageTrip.activities) ? packageTrip.activities : []);
    setPartyNotice("");
  };

  const bookPackage = async () => {
    if (!packageEstimate?.ok || bookingPackage) return;
    applyPackageToForm(packageEstimate.trip);
    bookingPackageRef.current = true;
    setBookingPackage(true);
    try {
      await tripDraftService.set({
        ...packageEstimate.trip,
        rooms: packageEstimate.breakdown?.rooms ?? 0,
        totalBudget: packageEstimate.total,
      }, customer?.id);
      setDraftError("");
      navigate("/trip-options");
    } catch (cause) {
      bookingPackageRef.current = false;
      setDraftError(cause.message || "Could not open the package.");
    } finally {
      setBookingPackage(false);
    }
  };

  useEffect(() => {
    if (!isLoaded) return undefined;
    if (bookingPackageRef.current) return undefined;
    if (!isEditReturn && !destinationId && !date && !hasDays && !pickupCityId && !ownTransport) return undefined;
    const draft = JSON.parse(tripSignature);
    const savedDraft = tripDraftService.saveLocal(draft, customer?.id);
    const timer = window.setTimeout(() => {
      tripDraftService
        .sync(savedDraft, customer?.id)
        .then(() => setDraftError(""))
        .catch((cause) =>
          setDraftError(cause.message || "Could not save your trip draft.")
        );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [customer?.id, isLoaded, isEditReturn, destinationId, date, hasDays, pickupCityId, ownTransport, tripSignature]);

  // how complete the form is (drives the progress bar and the banner tags)
  const progressSteps = [Boolean(destination), pickupReady, Boolean(date), hasDays, canSubmit];
  const progress = Math.round((progressSteps.filter(Boolean).length / progressSteps.length) * 100);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    if (!ownTransport && selectedPickupCity) {
      pickupCityStorage.set(selectedPickupCity.id, customer?.id);
    }
    const result = checkTrip(destination, trip, rules);
    if (!result.ok) {
      setDraftError(result.message);
      return;
    }
    try {
      await tripDraftService.set(
        { ...trip, totalBudget: finalEstimatedCost },
        customer?.id
      );
      setDraftError("");
      navigate("/trip-options");
    } catch (cause) {
      setDraftError(cause.message || "Could not save your trip draft.");
    }
  };

  if (!isLoaded) {
    return (
      <main className="trip-plan-page">
        <p role="status">Loading your saved trip...</p>
      </main>
    );
  }

  return (
    <main className="trip-plan-page">
      {draftError && (
        <p role="alert" className="trip-draft-error">
          {draftError}
        </p>
      )}
      {rulesError && <p role="alert">{rulesError}</p>}

      <section className="trip-banner">
        {banner.isVideo ? (
          <video
            key={banner.url}
            className="trip-banner-media"
            src={banner.url}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
          />
        ) : (
          <img key={banner.url} className="trip-banner-media" src={banner.url} alt="" />
        )}
        <div className="trip-banner-shade" aria-hidden="true" />
        <div className="trip-banner-copy">
          <span className="trip-banner-kicker"><FiNavigation aria-hidden="true" /> YOUR PERSONAL TRAVEL PLANNER</span>
          <h1>{destination ? `${destination.name}, your way.` : "Your next great trip starts here."}</h1>
          <p>Choose the essentials. We’ll shape the journey around your dates, travel style and budget.</p>
        </div>
        <div className="trip-banner-stats" aria-label="Current trip overview">
          <span className="trip-tag"><FiMapPin />{destination?.name || "Choose a destination"}</span>
          <span className="trip-tag"><FiCalendar />{hasDays ? `${effectiveDays} day${effectiveDays === "1" ? "" : "s"}` : "Duration not set"} · {effectiveTravellers} traveller{effectiveTravellers === 1 ? "" : "s"}</span>
          <span className="trip-tag trip-tag-price"><FiTag />{hasRequiredFields && hasAffordableOptions ? `From ${formatCurrency(finalEstimatedCost)}` : "Built around your budget"}</span>
        </div>
      </section>

      <section className="trip-planner-section">
        <div className={`trip-planner-layout${packageEstimate?.ok ? " has-package" : ""}`}>
          {packageEstimate?.ok && (
            <RecommendedPackageCard
              destination={destination}
              estimate={packageEstimate}
              rules={rules}
              busy={bookingPackage}
              onBook={bookPackage}
              onCustomise={() => applyPackageToForm(packageEstimate.trip)}
            />
          )}
          <form className="trip-planner-card" onSubmit={handleSubmit}>
            <div className="planner-heading">
              <div>
                <span>01 — YOUR TRIP</span>
                <h2>Where do you want to go?</h2>
              </div>
              <p>Give us the basics and we'll handle the planning.</p>
            </div>
            <div className="planner-progress" aria-label={`Trip details ${progress}% complete`}>
              <div className="planner-progress-top">
                <span>{progress === 100 ? "All set — your trip is ready to build" : "Your trip is taking shape"}</span>
                <strong>{progress}%</strong>
              </div>
              <div className="planner-progress-bar"><span style={{ width: `${progress}%` }} /></div>
            </div>

            <div className="planner-grid">
              <label className="planner-field field-large">
                <span>Destination</span>
                <div className="input-wrap">
                  <FiMapPin />
                  <SearchSelect
                    value={destinationId}
                    onChange={(value) => {
                      setDestinationId(value);
                      setActivities([]);
                    }}
                    options={destinationOptions}
                    placeholder="Choose a destination"
                    className="trip-ss"
                  />
                </div>
              </label>

              <div className="planner-field field-large">
                <span>Starting from</span>
                <div className="pickup-mode-row" role="radiogroup" aria-label="Travel arrangement">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!ownTransport}
                    className={`option-pill ${!ownTransport ? "active" : ""}`}
                    onClick={() => {
                      setOwnTransport(false);
                      setPickupDetails((prev) => ({ ...prev, pointId: "" }));
                    }}
                  >
                    Include transport from my city
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={ownTransport}
                    className={`option-pill ${ownTransport ? "active" : ""}`}
                    onClick={() => {
                      setOwnTransport(true);
                      setPickupDetails((prev) => ({ ...prev, pointId: "" }));
                    }}
                  >
                    I&apos;ll arrange my own travel
                  </button>
                </div>
                {ownTransport ? (
                  <small className="pickup-mode-note">
                    Stay and activities unchanged. Local transport at the destination stays available.
                  </small>
                ) : (
                  <>
                    <div className="input-wrap">
                      <FiMapPin />
                      <SearchSelect
                        value={pickupCityId}
                        onChange={(value) => {
                          setPickupCityId(value);
                          setOwnTransport(false);
                          setPickupDetails((prev) => ({ ...prev, pointId: "" }));
                          pickupCityStorage.set(value, customer?.id);
                        }}
                        options={pickupCityOptions}
                        placeholder="Choose starting city"
                        className="trip-ss"
                      />
                    </div>
                    {cityTransportCount !== null && selectedPickupCity && (
                      <small className={`pickup-availability-hint${cityTransportCount === 0 ? " is-empty" : ""}`}>
                        {cityTransportCount > 0
                          ? `${cityTransportCount} option${cityTransportCount === 1 ? "" : "s"} from ${selectedPickupCity.name}`
                          : `No transport from ${selectedPickupCity.name} yet, you can still choose your own travel`}
                      </small>
                    )}
                  </>
                )}
              </div>

              <div className="planner-field">
                <span>Travel date</span>
                <div className="input-wrap">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="DD/MM/YY"
                    maxLength={8}
                    aria-label="Travel date, day/month/year"
                    value={dateInput}
                    onChange={(event) => {
                      const value = formatDateDigits(event.target.value);
                      setDateInput(value);
                      setDate(parseDateInput(value));
                    }}
                  />
                  <button
                    type="button"
                    className="planner-date-picker-button"
                    aria-label="Open calendar"
                    title="Open calendar"
                    onClick={() => {
                      const picker = calendarInputRef.current;
                      if (typeof picker?.showPicker === "function") picker.showPicker();
                      else picker?.click();
                    }}
                  >
                    <FiCalendar />
                  </button>
                  <input
                    ref={calendarInputRef}
                    className="planner-date-picker-native"
                    type="date"
                    value={date}
                    min={minDate}
                    max={maxDate}
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(event) => {
                      setDate(event.target.value);
                      setDateInput(formatDateInput(event.target.value));
                    }}
                  />
                </div>
                <small className="planner-date-format">Date format: DD / MM / YY</small>
              </div>

              <label className="planner-field">
                <span>Duration</span>
                <div className="input-wrap">
                  <FiCalendar />
                  <SearchSelect
                    value={effectiveDays}
                    onChange={chooseDays}
                    options={Array.from(
                      { length: Math.max(0, maxDays - minDays + 1) },
                      (_, index) => minDays + index
                    ).map((value) => ({
                      value: String(value),
                      label: `${value} Days`,
                    }))}
                    disabled={!planner}
                    placeholder="Duration or type 1–365 days"
                    allowCustom
                    inputMode="numeric"
                    className="trip-ss"
                  />
                </div>
              </label>

              <label className="planner-field">
                <span>Adults</span>
                <div className="input-wrap">
                  <FiUsers />
                  <SearchSelect
                    value={String(effectiveAdults)}
                    onChange={chooseAdults}
                    options={adultsOptions}
                    disabled={!planner || !adultsOptions.length}
                    placeholder="Adults or type 1–100"
                    allowCustom
                    inputMode="numeric"
                    className="trip-ss"
                  />
                </div>
              </label>
              <label className="planner-field">
                <span>Kids</span>
                <div className="input-wrap">
                  <FiUsers />
                  <SearchSelect
                    value={String(effectiveKids)}
                    onChange={chooseKids}
                    options={Array.from({ length: kidsLimit + 1 }, (_, count) => ({
                      value: String(count),
                      label: `${count} Kid${count === 1 ? "" : "s"}`,
                    }))}
                    disabled={!planner}
                    placeholder="Kids or type 0–100"
                    allowCustom
                    inputMode="numeric"
                    className="trip-ss"
                  />
                </div>
              </label>
              {effectiveKidAges.map((age, index) => (
                <label className="planner-field" key={`kid-age-${index}`}>
                  <span>Kid {index + 1} age</span>
                  <div className="input-wrap">
                    <FiUsers />
                    <SearchSelect
                      value={age}
                      onChange={(value) => setKidAges((current) => {
                        const next = [...current];
                        next[index] = value;
                        return next;
                      })}
                      options={(rules.kidAgeBands || []).flatMap((band) =>
                        Array.from({ length: band.maxAge - band.minAge + 1 }, (_, offset) => {
                          const childAge = band.minAge + offset;
                          return {
                            value: String(childAge),
                            label: `${childAge} years (${band.label})`,
                          };
                        })
                      )}
                      placeholder="Choose age"
                      className="trip-ss"
                    />
                  </div>
                </label>
              ))}
            </div>

            <div className="planner-divider" />
            <div className="planner-section-block">
              <span className="section-label">02 — WHO IS TRAVELLING?</span>
              <div className="travel-type-grid">
                {TRAVEL_TYPES.map(([type, text, TypeIcon]) => {
                  const typeRules = travelTypeOptions.find((item) => item.name === type);
                  const disabled = !typeRules ||
                    (effectiveKids > 0 && !typeRules.allowsKids);
                  return (
                  <button
                    type="button"
                    key={type}
                    className={`travel-type ${effectiveTravelType === type ? "active" : ""}`}
                    disabled={disabled}
                    title={effectiveKids > 0 && !typeRules?.allowsKids
                      ? rules.plannerMessages?.kidsType
                      : undefined}
                    onClick={() => {
                      setTravelType(type);
                      if (type === "Solo" || type === "Couple") setAdults(String(defaultAdultCountForTravelType(type)));
                      setPartyNotice("");
                    }}
                  >
                    <TypeIcon />
                    <strong>{type}</strong>
                    <span>{text}</span>
                  </button>
                  );
                })}
              </div>
            </div>

            <div className="planner-divider" />
            <div className="planner-section-block planner-budget-sticky">
              <span className="section-label">03 — YOUR BUDGET</span>
              <div className="option-row">
                {budgetOptions.map((item) => {
                  return (
                  <button
                    type="button"
                    key={item.label}
                    className={`option-pill ${effectiveBudget === item.label ? "active" : ""}`}
                    onClick={() => setBudget(item.label)}
                  >
                    {item.label}
                  </button>
                  );
                })}
              </div>
            </div>

            <div className="planner-divider" />

            {destination && !planner && (
              <p role="status" className="planner-message">
                Trip planning for {destination.name} is coming soon.
              </p>
            )}
            {partyNotice && <p role="status" className="planner-message">{partyNotice}</p>}
            {planner && !pickupReady && (
              <p role="status" className="planner-message">
                Choose your starting city or select &ldquo;I&apos;ll arrange my own travel&rdquo;.
              </p>
            )}
            {planner && hasDays && !hasAffordableOptions && (
              <p role="status" className="planner-message">
                This budget is too low for these trip details. Choose a higher budget.
              </p>
            )}
            {planner && hasRequiredFields && !validation.ok && validation.message && (
              <p role="status" className="planner-message">{validation.message}</p>
            )}

            <div className="trip-selection-summary">
              <div><small>Destination</small><strong>{destination?.name || "Not selected"}</strong></div>
              <div><small>Starting from</small><strong>{ownTransport ? "Own travel" : (selectedPickupCity?.name || "Not selected")}</strong></div>
              <div><small>Duration</small><strong>{hasDays ? `${effectiveDays} Days` : "Not selected"}</strong></div>
              <div><small>Travellers</small><strong>{effectiveAdults} adult{effectiveAdults === 1 ? "" : "s"}{effectiveKids > 0 ? ` + ${effectiveKids} kid${effectiveKids === 1 ? "" : "s"} (age${effectiveKids === 1 ? "" : "s"} ${effectiveKidAges.map((age) => age || "not selected").join(", ")})` : ""}</strong></div>
            </div>

            <button type="submit" className="create-trip-button" disabled={!canSubmit}>
              <span>Continue</span>
              <FiNavigation />
            </button>
          </form>
        </div>
      </section>
    </main>
  );
};

export default TripPlan;
